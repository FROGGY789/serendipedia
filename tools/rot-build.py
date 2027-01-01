# rot-build.py <ko Action.csv> <en Action.csv> [검사만 할 파일] → data/job/guide.json 의 rot (레벨별 오프너 · 기본 콤보)
#   자료: tools/data/rot-src.json  { 직업: { "70": { "src": 주소, "op": [...], "p": 탕약을 먹는 칸(0부터 · -1 = 시작 전), "psrc": "src"(그 레벨 자료에 적힘)|"lv100"(100레벨 오프너 기준), "pre": [...], "loop": [...], "len": 초, "no": "..." } } }
#   순서는 영문 기술 이름: "Gekko" = GCD, ["Kasha", "Ikishoten"] = GCD + 사이에 끼우는 기술. 이름은 게임 데이터 번호로 한섭 이름에 맞춘다.
#   그 레벨에 아직 못 배우는 기술 · 모르는 이름이 있으면 멈춘다 (지어내지 않기)
import csv, json, os, re, sys
csv.field_size_limit(10 ** 9)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: list(csv.reader(open(p, encoding='utf-8-sig')))[3:]
def josa(t):  # <13>…</13> 은 앞 낱말 받침에 따라 고르는 조사(와/과 · 를/을). 끝 두 글자가 [받침 없음, 받침 있음]
    t = re.sub(r'<13>([0-9A-F]+)</13>', lambda m: '\x01' + ''.join(bytes.fromhex(x).decode('utf8', 'ignore') for x in re.findall(r'FF04(E[0-9A-F]{5})', m.group(1))[-2:]) + '\x02', t or '')
    return t
def pick(t): return re.sub('(.)\x01(.)(.)\x02', lambda m: m.group(1) + (m.group(3) if '가' <= m.group(1) <= '힣' and (ord(m.group(1)) - 0xAC00) % 28 else m.group(2)), t)
def clean(t):  # job-build.py 의 clean 과 같은 규칙 (레벨 100 기준 글만 남김)
    t = re.sub(r'<UI(Foreground|Glow)>[^<]*</UI(Foreground|Glow)>', '', josa(t)); out, i, st = [], 0, []
    for m in re.finditer(r'<If\([^>]*\)>|<Else/>|</If>|<[^>]+>', t):
        if all(st): out.append(t[i:m.start()])
        g = m.group(0)
        if g.startswith('<If('): st.append(True)
        elif g == '<Else/>' and st: st[-1] = False
        elif g == '</If>' and st: st.pop()
        i = m.end()
    if all(st): out.append(t[i:])
    return pick(re.sub(r'\n{3,}', '\n\n', ''.join(out).replace('\r', '')).strip())
def main():
    ko = {r[0]: r for r in rd(sys.argv[1])}; DS = {r[0]: clean(r[1]) for r in rd(os.path.join(os.path.dirname(sys.argv[1]), 'ko-ActionTransient.csv')) if len(r) > 1}; en = {}; XT = {}
    # 버튼이 바뀌어 나가는 기술(운증용변 · 염원의 검 …)은 직업 칸이 비어 skills.json 에 없다 → 진짜 이름 · 그림으로 x 에 따로 넣는다
    pve = lambda i: i in ko and ko[i][1] and ko[i][57] != 'True' and ko[i][11] != '36' and ko[i][4] in ('2', '3', '4') and ko[i][13].isdigit() and int(ko[i][13]) > 0 and int(ko[i][3] or 0) not in (0, 405)
    SK = json.load(open(R + '/data/job/skills.json', encoding='utf8')); G = json.load(open(R + '/data/job/guide.json', encoding='utf8'))
    chk = sys.argv[3] if len(sys.argv) > 3 else ''; SRC = json.load(open(chk or R + '/tools/data/rot-src.json', encoding='utf8')); bad = []
    for r in csv.reader(open(sys.argv[2], encoding='utf-8-sig')):
        if r and r[0].isdigit() and len(r) > 1 and r[1]: en.setdefault(r[1].lower(), []).append(r[0])
    for j, L in SRC.items():
        M = {a['i']: a for a in SK['a'][j] + SK['r']}; rot = {}
        def one(n, lv):
            ids = [int(i) for i in en.get(n.lower(), [])]; hit = [M[i] for i in ids if i in M]
            if not hit:
                hit = [{'i': int(i), 'n': ko[i][1], 'ic': int(ko[i][3]), 'lv': int(ko[i][13]), 'k': 'o' if ko[i][4] == '4' else 'g', 'r': int(ko[i][41] or 0) / 10, 'd': DS.get(i, '')} for i in en.get(n.lower(), []) if pve(i)]
                if hit: XT.setdefault(j, {})[hit[0]['i']] = hit[0]
            if not hit: bad.append((j, lv, n, '이름 모름', ids[:4])); return n
            if hit[0]['lv'] > int(lv): bad.append((j, lv, n, hit[0]['n'], 'Lv %d 에 배움' % hit[0]['lv']))
            return hit[0]['n']
        seq = lambda q, lv: [[one(x if isinstance(x, str) else x[0], lv), [one(o, lv) for o in ([] if isinstance(x, str) else x[1:])]] for x in q]
        for lv, d in L.items():
            t = {}
            if d.get('op'): t['op'] = {'seq': seq(d['op'], lv), **({'p': d['p']} if d.get('p') is not None else {}), **({'pi': 1} if d.get('psrc') == 'lv100' else {}), **({'pre': d['pre']} if d.get('pre') else {})}
            if d.get('loop'): t['loop'] = {'seq': seq(d['loop'], lv), **({'len': d['len']} if d.get('len') else {}), **({'pre': d['lpre']} if d.get('lpre') else {})}
            if d.get('no'): t['no'] = d['no']
            rot[lv] = t
        h = rot.pop('100', None)  # 100레벨은 원래 칸(opener · loop)에 — 글(steps)과 원그래프가 같이 쓴다
        if h and 'op' in h: G['j'][j]['opener'] = h['op']
        elif h and h.get('no'): G['j'][j]['opener'] = {'seq': [], 'no': h['no']}  # 원본을 못 본 직업은 옛 순서를 남기지 않는다
        if h and 'loop' in h: G['j'][j]['loop'] = {**{k: v for k, v in G['j'][j]['loop'].items() if k not in ('len', 'pre')}, **h['loop']}
        G['j'][j]['rot'] = rot
    for b in bad: print('✗', *b)
    if bad: sys.exit('멈춤: %d개' % len(bad))
    print('버튼이 바뀐 기술:', {j: ['%s=%s Lv%d' % (x['n'], ko[str(x['i'])][1] and next(n for n, L in en.items() if str(x['i']) in L), x['lv']) for x in L.values()] for j, L in XT.items()})
    if chk: return print('검사만: 문제 없음')
    SK['x'] = {**{j: list(L.values()) for j, L in XT.items()}}; json.dump(SK, open(R + '/data/job/skills.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(G, open(R + '/data/job/guide.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('넣음', {j: [k + ('o' if 'op' in v else '-') + ('l' if 'loop' in v else '-') for k, v in G['j'][j]['rot'].items()] for j in SRC})
if __name__ == '__main__': main()
