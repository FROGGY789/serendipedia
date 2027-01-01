#!/usr/bin/env python3
"""제작 도우미 「분해 가이드」 자료 → data/craft/desy.json (길) · data/craft/desyd.json (사전) — craft-desy.js 가 읽음

  python3 -I tools/desy-build.py <게임 표 폴더: Item.csv · Recipe.csv> <분해 결과 표: desynth.json {나오는 것: [분해한 것…]}>
  앞서 tools/wiki-build 를 돌려 둘 것 (상점 값 · 파는 곳 = data/wiki)

  규칙 (지어내지 않음): 분해 레벨 = 아이템 레벨 · 내 레벨보다 50 넘게 낮은 템은 안 오름 · 비슷하거나 높은 템일수록 많이 오름 · 5.2 부터 늘 성공
  길: 지금 레벨에서 「내 레벨 이상인 템 가운데 조건 없이 길로 파는 제일 싼 것」. 너무 짧은 칸은 다음 칸과 합침
  desy.json  { v, J:{직업 8~15: { m 제일 높은 템렙, r:[[부터, 까지, [[아이템, 템렙, 값, [P…]]…(첫째가 고른 것)], 1 = 물고기(값은 장터)?]…] }},
              P:[[상인 · 낚시터, Z, x, y]…], Z:[[지역, 지도, 배율, [[에테라이트, x, y]…]]…], N:{아이템:[이름, 아이콘]} }
  desyd.json { v, i:[아이템(차이)…], j:직업 글자(0~7), l:[템렙(차이)…], t:장터에 올릴 수 있으면 1, O:{분해한 것:[나온 것…]}, R:{만드는 것:[재료…]}, X:{검색 목차에 없는 템:[이름, 아이콘]}, s:{분해하는 것: 조건 없이 파는 상점 값} }
"""
import csv, json, os, sys, bisect, collections
csv.field_size_limit(10 ** 9); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
T, DS = sys.argv[1:3]; rows = lambda f: list(csv.reader(open(os.path.join(T, f), encoding='utf-8-sig')))
def head(R): return next(i for i, r in enumerate(R[:4]) if r and r[0] == '#')
R = rows('Item.csv'); h = R[head(R)]; c = {k: i for i, k in reversed(list(enumerate(h))) if k}; I = {int(r[0]): r for r in R if r[0].isdigit()}
g = lambda i, k: I[i][c[k]]; nm = lambda i: g(i, 'Name') if i in I else ''
DSY = {i for i in I if g(i, 'Desynth') not in ('0', '') and nm(i) and 8 <= int(g(i, 'ClassJob{Repair}')) <= 15}
lv = lambda i: int(g(i, 'Level{Item}')); jb = lambda i: int(g(i, 'ClassJob{Repair}'))
ix = json.load(open(ROOT + 'data/wiki/ix.json')); W = {}
def wiki(i):
    k = bisect.bisect_right(ix['w'], i) - 1
    if k < 0: return {}
    if k not in W: W[k] = json.load(open(ROOT + f'data/wiki/w-{k}.json'))
    return W[k].get(str(i)) or {}
P, PI, Z, ZI, N = [], {}, [], {}, {}
def spot(who, z, x, y):
    if z not in ZI: a = ix['Z'][str(z)]; ZI[z] = len(Z); Z.append([a[0], a[1], a[2], [q[:3] for q in a[3]]])
    v = [who, ZI[z], x, y]; k = json.dumps(v)
    if k not in PI: PI[k] = len(P); P.append(v)
    return PI[k]
place = lambda n: spot(*ix['P'][n][:4])
def it(i): N[i] = [nm(i), int(g(i, 'Icon'))]; return i
# 요리사: 상점에서 파는 것이 65 까지뿐 → 그 위는 장터에 올릴 수 있는 물고기 (낚는 자리를 아는 것 · 어느 것이 싼지는 화면이 장터 값으로 고름)
def easy(i): return next((f for f in wiki(i).get('g', []) if f[0] == 'f'), None)
fish = sorted((lv(i), i, easy(i)) for i in DSY if jb(i) == 15 and g(i, 'ItemSearchCategory') != '0' and easy(i))
def fishroad(s, top):
    o = []
    while s < fish[-1][0]:
        t = next((t for t in range(s + 50, top + 1, 5) if sum(t <= x[0] <= t + 60 for x in fish) >= 12), None)
        L = [x for x in fish if (t <= x[0] <= t + 60 if t else x[0] >= s)]
        if not L: break
        L = sorted(L, key=lambda x: (x[2][7] != -1 or x[2][9], x[2][4], x[0], x[1]))[:40]; b = top if not t or L[0][0] + 60 > top else min(x[0] for x in L)
        o.append([s, b, [[it(x[1]), x[0], 0, [spot(x[2][5], x[2][1], x[2][2], x[2][3])]] for x in L], 1]); s = b
        if b == top: break
    return o
shop = collections.defaultdict(list)  # 직업 → [(템렙, 값, 아이템, [곳])] · 조건 없는 곳만
for i in DSY:
    w = wiki(i)
    if not w.get('p') or not w.get('s'): continue
    free = [s[0] for s in w['s'] if len(s) < 2]
    if free: shop[jb(i)].append((lv(i), w['p'], i, free))
J = {}
for j in range(8, 16):
    L = sorted(shop[j]); top = max(lv(i) for i in DSY if jb(i) == j); road, s = [], 1
    while L:
        C = [x for x in L if x[0] >= min(s + (20 if s < 50 else 50), L[-1][0])]
        b = min(C, key=lambda x: (x[1], -x[0], x[2]))
        if s >= L[-1][0]: break
        alt = sorted((x for x in C if x[2] != b[2] and x[0] <= b[0] + 60), key=lambda x: (x[1], abs(x[0] - b[0]), x[2]))[:3]
        road.append([s, b[0], [[it(x[2]), x[0], x[1], [place(n) for n in x[3][:4]]] for x in [b] + alt]]); s = b[0]
    if road: road[-1][1] = min(top, road[-1][1] + 50)  # 마지막 템은 레벨이 50 높아질 때까지 오름
    if j == 15: road[-1][1] = road[-1][2][0][1] + 50; road += fishroad(road[-1][1], top)
    J[j] = {'m': top, 'r': road}
dif = lambda A: [a - b for a, b in zip(A, [0] + A[:-1])]
ids = sorted(DSY); O = collections.defaultdict(list)
for o, S in json.load(open(DS)).items():
    for x in S:
        if x in DSY and nm(int(o)): O[x].append(int(o))
q = rows('Recipe.csv'); qh = q[head(q)]; ir = qh.index('Item{Result}'); iv = [i for i, x in enumerate(qh) if x.startswith('Item{Ingredient}')]; RC = {}
for r in q:
    if r[0].isdigit() and int(r[ir]) in DSY: RC.setdefault(int(r[ir]), list(dict.fromkeys(int(r[i]) for i in iv if int(r[i]) > 0 and nm(int(r[i])))))
FI = set()
for f in 'ab':
    a = 0
    for x in json.load(open(ROOT + f'data/find/{f}.json'))['it']['i']: a += x; FI.add(a)
X = {i: [nm(i), int(g(i, 'Icon'))] for i in sorted((set(O) | set(RC) | {v for L in (*O.values(), *RC.values()) for v in L}) - FI)}
SP = {i: wiki(i)['p'] for i in sorted(O) if wiki(i).get('p') and any(len(q) < 2 for q in wiki(i).get('s', []))}
w = lambda f, d: open(ROOT + 'data/craft/' + f, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
a = w('desy.json', {'v': 1, 'J': J, 'P': P, 'Z': Z, 'N': N}); b = w('desyd.json', {'v': 1, 'i': dif(ids), 'j': ''.join(str(jb(i) - 8) for i in ids), 'l': dif([lv(i) for i in ids]), 't': ''.join('0' if g(i, 'ItemSearchCategory') == '0' else '1' for i in ids), 'O': {k: sorted(O[k]) for k in sorted(O)}, 'R': {k: RC[k] for k in sorted(RC)}, 'X': X, 's': SP})
print('분해되는 것', len(ids), '· 나온 것이 적힌 것', len(O), '· 재료를 아는 것', len(RC), '· 둘 중 하나라도', len(set(O) | set(RC)), '· 글자', a, b)
for j in J: print(j, J[j]['m'], [(x[0], x[1], nm(x[2][0][0]), x[2][0][1], x[2][0][2]) for x in J[j]['r']])
