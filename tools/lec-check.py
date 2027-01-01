#!/usr/bin/env python3
"""직업 학개론 자료 검사: python3 -I tools/lec-check.py <직업|all> [ko-Action.csv]
   자료: data/job/lec/<직업>.json (모양은 job-lec.js 맨 위) · CSV 를 주면 자료에 없는 기술 이름의 아이콘을 x 에 채움"""
import json, re, sys, os, csv
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SK = json.load(open(R + '/data/job/skills.json', encoding='utf8')); GD = json.load(open(R + '/data/job/guide.json', encoding='utf8'))['j']
T = {'prof', 'cards', 'skill', 'bars', 'pos', 'time', 'seq', 'try'}
def check(j, K):
    p = f'{R}/data/job/lec/{j}.json'; D = json.load(open(p, encoding='utf8')); bad = []; X = D.setdefault('x', {}); g = GD[j]
    N = {a['n'] for a in SK.get('r', []) + SK.get('x', {}).get(j, []) + SK['a'][j]}
    def sk(n, w):
        if n in N or n in X: return
        if n in K: X[n] = K[n]; return
        bad.append(f'{w}: 없는 기술 이름 「{n}」')
    def tx(t, w, mx):
        if not isinstance(t, str): bad.append(f'{w}: 글이 아님 {t!r}'); return
        for n in re.findall(r'「([^」]+)」', t):
            if n not in N and n not in X and n in K: X[n] = K[n]
        if t.count('**') % 2: bad.append(f'{w}: 굵게 표시 짝 안 맞음 {t[:30]}')
        L = len(re.sub(r'[*「」]', '', t))
        if L > mx: bad.append(f'{w}: 글이 김 {L}>{mx} {t[:34]}')
        if re.search(r'습니다|십시오|합니다', t): bad.append(f'{w}: 말투는 ~해요 {t[:30]}')
    def why(W, w, need=1, mn=3):
        if need and not W: bad.append(f'{w}: 이유(why) 없음')
        if len(W or []) > mn: bad.append(f'{w}: 이유가 {len(W)}개 (최대 {mn})')
        for x in W or []:
            if not x.get('h'): bad.append(f'{w}: 이유 제목 없음')
            tx(x.get('h', ''), w, 24); tx(x.get('t', ''), w, 62)
    def st(s, w):
        for k, v in (s or {}).items():
            if k not in D['gd']: bad.append(f'{w}: 모르는 상태 {k}'); continue
            m = D['gd'][k].get('m')
            if isinstance(v, (int, float)) and not isinstance(v, bool) and (m is None or v < 0 or v > m): bad.append(f'{w}: {k} 값 {v} (최대 {m})')
            if isinstance(v, list) and m and len(v) > m: bad.append(f'{w}: {k} 가 {len(v)}개 (최대 {m})')
    if not 3 <= len(D['lec']) <= 5: bad.append(f'강의 {len(D["lec"])}개 (3~5)')
    for k, v in D['gd'].items():
        if len(v['n']) > 8: bad.append(f'상태 이름 김 {v["n"]}')
    for li, l in enumerate(D['lec'], 1):
        w0 = f'{li}강'; tx(l['t'], w0, 22); tx(l['d'], w0, 48); tx(l['s'], w0, 7)
        if len(l.get('end', [])) != 3: bad.append(w0 + ': end 는 3줄')
        for e in l.get('end', []): tx(e, w0 + ' 끝', 56)
        if not any(s['t'] == 'try' for s in l['sl']): bad.append(w0 + ': 직접 눌러 보기(try) 없음')
        for si, s in enumerate(l['sl']):
            w = f'{li}강 {si}장({s["t"]})'
            if s['t'] not in T: bad.append(w + ': 모르는 모양'); continue
            tx(s['h'], w, 26); tx(s.get('sub', ''), w, 56); tx(s.get('ft', ''), w, 46)
            if s['t'] == 'prof':
                for k in ('good', 'bad'):
                    if not 3 <= len(s[k]) <= 5: bad.append(f'{w}: {k} 3~5줄')
                    for x in s[k]: tx(x, w, 50)
                e = g['stars'].get('easy', 0); want = {**g['stars'], 'easy': 6 - e if e else 0}
                if any(s['st'].get(k) != v for k, v in want.items()): bad.append(f'{w}: 별점이 가이드와 다름 (가이드 {want})')
            elif s['t'] == 'cards':
                if not 2 <= len(s['c']) <= (4 if not s.get('arrow') else 4): bad.append(w + ': 카드 2~4장')
                for c in s['c']:
                    tx(c['h'], w, 18 if len(s['c']) > 3 else 24); tx(c.get('tx', ''), w, 64); [sk(n, w) for n in c.get('sk', [])]
                    if len(c.get('sk', [])) > 3: bad.append(w + ': 카드 기술 3개까지')
                    for o in c.get('opt', []): tx(o.get('tx', ''), w, 22); o.get('sk') and sk(o['sk'], w)
            elif s['t'] == 'skill': sk(s['sk'], w); tx(s.get('what', ''), w, 40); tx(s.get('when', ''), w, 44); why(s.get('why'), w); tx(s.get('tip', ''), w, 60)
            elif s['t'] == 'bars': [r.get('sk') and sk(r['sk'], w) for r in s['r']]; tx(s.get('note', ''), w, 110)
            elif s['t'] == 'pos': [(c.get('sk') and sk(c['sk'], w), tx(c['tx'], w, 46)) for c in s['c']]
            elif s['t'] == 'time':
                for r in s['r']:
                    r.get('sk') and sk(r['sk'], w)
                    for b in r['on']:
                        if b[0] + b[1] > s['sec'] + 60: bad.append(w + ': 시간표 밖')
                tx(s.get('note', ''), w, 110)
            elif s['t'] == 'seq':
                Q = s.get('list') or (g[s['of']] or {}).get('seq') or []
                if not Q: bad.append(w + ': 순서가 비었음'); continue
                if len(s['steps']) != len(Q): bad.append(f'{w}: 칸 {len(Q)}개인데 설명 {len(s["steps"])}개')
                if len(Q) > 24: bad.append(f'{w}: 칸이 너무 많음 {len(Q)}')
                st(s.get('st0'), w)
                for i, (q, e) in enumerate(zip(Q, s['steps'])): [sk(n, f'{w} {i+1}칸') for n in [q[0]] + list(q[1] if len(q) > 1 else [])]; st(e.get('st'), f'{w} {i+1}칸'); why(e.get('why'), f'{w} {i+1}칸'); tx(e.get('no', ''), f'{w} {i+1}칸', 62); tx(e.get('nt', ''), f'{w} {i+1}칸', 30)
            elif s['t'] == 'try':
                if s.get('of') is not None:
                    if not (0 <= s['of'] < len(l['sl']) and l['sl'][s['of']]['t'] == 'seq'): bad.append(w + ': of 가 순서표를 안 가리킴')
                    continue
                for i, q in enumerate(s['q'], 1):
                    v = f'{w} {i}번'; tx(q['ask'], v, 34); tx(q.get('sub', ''), v, 40); st(q.get('st'), v); why(q.get('why'), v, 1, 2)
                    if q.get('on') and q['on'] not in (q.get('st') or {}): bad.append(v + ': on 이 st 에 없음')
                    if q.get('o'):
                        if not 0 <= q['a'] < len(q['o']): bad.append(v + ': 정답 번호')
                        [tx(o, v, 34) for o in q['o']]
                    else:
                        [sk(n, v) for n in q['bar']]
                        if q['a'] not in q['bar']: bad.append(v + ': 정답이 버튼에 없음')
                        if len(q['bar']) > 10: bad.append(v + ': 버튼 10개까지')
                        for n, t in (q.get('bad') or {}).items():
                            if n not in q['bar'] or n == q['a']: bad.append(f'{v}: bad 「{n}」')
                            tx(t, v, 44)
                    if isinstance(q.get('hint'), list): why(q['hint'], v, 0)
    A = [q.get('a') for l in D['lec'] for s in l['sl'] if s['t'] == 'try' for q in s.get('q', []) if q.get('o')]
    if len(A) > 3 and max(A.count(x) for x in set(A)) > len(A) * .7: bad.append('정답 번호가 한쪽으로 쏠림')
    json.dump(D, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    return bad
if __name__ == '__main__':
    K = {}
    if len(sys.argv) > 2:
        csv.field_size_limit(10 ** 9)
        for r in csv.reader(open(sys.argv[2], encoding='utf-8-sig')):
            if r and r[0].isdigit() and len(r) > 57 and r[1] and r[57] != 'True' and r[11] != '36' and r[13].isdigit() and int(r[13]) > 0 and int(r[3] or 0) not in (0, 405): K.setdefault(r[1], [int(r[3]), 'o' if r[4] == '4' else 'g'])
    J = sorted(f[:-5] for f in os.listdir(R + '/data/job/lec')) if sys.argv[1] == 'all' else sys.argv[1].split(','); n = 0
    for j in J:
        b = check(j, K); n += len(b); print(j, '문제 없음' if not b else f'문제 {len(b)}'); [print('  ·', x) for x in b]
    sys.exit(1 if n else 0)
