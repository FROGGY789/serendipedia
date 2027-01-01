# rot-build.py <ko Action.csv> <en Action.csv> [검사만 할 파일] → data/job/guide.json 의 rot (레벨별 오프너 · 기본 콤보)
#   자료: tools/data/rot-src.json  { 직업: { "70": { "src": 주소, "op": [...], "p": 탕약을 먹는 칸(0부터 · -1 = 시작 전), "psrc": "src"(그 레벨 자료에 적힘)|"lv100"(100레벨 오프너 기준), "pre": [...], "loop": [...], "len": 초, "no": "..." } } }
#   순서는 영문 기술 이름: "Gekko" = GCD, ["Kasha", "Ikishoten"] = GCD + 사이에 끼우는 기술. 이름은 게임 데이터 번호로 한섭 이름에 맞춘다.
#   그 레벨에 아직 못 배우는 기술 · 모르는 이름이 있으면 멈춘다 (지어내지 않기)
import csv, json, os, sys
csv.field_size_limit(10 ** 9)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: list(csv.reader(open(p, encoding='utf-8-sig')))[3:]
def main():
    ko = {r[0]: r for r in rd(sys.argv[1])}; en = {}
    SK = json.load(open(R + '/data/job/skills.json', encoding='utf8')); G = json.load(open(R + '/data/job/guide.json', encoding='utf8'))
    chk = sys.argv[3] if len(sys.argv) > 3 else ''; SRC = json.load(open(chk or R + '/tools/data/rot-src.json', encoding='utf8')); bad = []
    for r in csv.reader(open(sys.argv[2], encoding='utf-8-sig')):
        if r and r[0].isdigit() and len(r) > 1 and r[1]: en.setdefault(r[1].lower(), []).append(r[0])
    for j, L in SRC.items():
        M = {a['i']: a for a in SK['a'][j] + SK['r']}; rot = {}
        def one(n, lv):
            ids = [int(i) for i in en.get(n.lower(), [])]; hit = [M[i] for i in ids if i in M]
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
        G['j'][j]['rot'] = rot
    for b in bad: print('✗', *b)
    if bad: sys.exit('멈춤: %d개' % len(bad))
    if chk: return print('검사만: 문제 없음')
    json.dump(G, open(R + '/data/job/guide.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print('넣음', {j: [k + ('o' if 'op' in v else '-') + ('l' if 'loop' in v else '-') for k, v in G['j'][j]['rot'].items()] for j in SRC})
if __name__ == '__main__': main()
