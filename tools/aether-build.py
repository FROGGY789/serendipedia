#!/usr/bin/env python3
"""풍맥 자료 → aether.json  → data/quest/aether.json
 python3 -I tools/aether-build.py <한섭 csv 폴더> <공개 위키 대조표 json | -> <에테라이트 표 ix.json> <나가는 json>
 한섭 csv: AetherCurrent · AetherCurrentCompFlgSet · EObj · Level · Quest · ENpcResident · TerritoryType · TerritoryTypeTransient · Map · PlaceName · JournalGenre · JournalCategory · EObjName · MapMarker
 좌표는 전부 게임 데이터(Level 표)에서 계산. 이름은 전부 한섭 표에서 번호로 맞춤.
 나가는 모양
  X  [[확장팩, 지역…] …]
  지역 {k 지역 번호, n 이름, m 지도, s 배율, ae [[에테라이트, x, y, (도시 안 작은 에테라이트면 타는 곳)]…],
        c [[풍맥 번호, x, y, 높이, 가까운 지명, 도움말, (먼저 할 메인 퀘스트 [번호, 이름, 레벨])] …]  (도는 순서 = 적힌 순서), rt [[에테라이트 칸, 샘 몇 개] …] (텔레포 묶음), d 도는 거리(좌표 칸, 직선),
        q [{i 번호, n 이름, t m|s, l 레벨, w 주는 사람, x, y, (p 다른 지도면 장소 이름, pm 지도, ps 배율), b [[앞 퀘스트 번호, 이름, m|s] …], u [번호, 이름] = 이 퀘스트를 열어 주는 메인 퀘스트, h [그 사이 먼저 할 잡퀘 …]} …]}"""
import csv, json, sys, math, itertools, re, functools
D, WK, IX, OUT = sys.argv[1:5]; csv.field_size_limit(10**9)
def S(n):
    r = list(csv.reader(open(f'{D}/{n}.csv', encoding='utf-8-sig'))); return r[1], {x[0]: x for x in r[3:]}
sh, sets = S('AetherCurrentCompFlgSet'); _, ac = S('AetherCurrent'); eh, eo = S('EObj'); lh, lv = S('Level'); qh, Q = S('Quest'); _, np = S('ENpcResident'); th, tt = S('TerritoryType'); _, tr = S('TerritoryTypeTransient'); mh, mp = S('Map'); _, pn = S('PlaceName'); jh, jg = S('JournalGenre'); _, on = S('EObjName')
L = {c: lh.index(c) for c in ('X', 'Y', 'Z', 'Object', 'Map', 'Territory')}; M = {c: mh.index(c) for c in ('Id', 'SizeFactor', 'Offset{X}', 'Offset{Y}', 'PlaceName', 'PlaceName{Sub}', 'TerritoryType')}
QC = {c: qh.index(c) for c in ('Name', 'Expansion', 'ClassJobLevel[0]', 'QuestLevelOffset', 'PreviousQuestJoin', 'PreviousQuest[0]', 'Issuer{Start}', 'Issuer{Location}', 'JournalGenre')}
# 한섭 Quest 표는 뒤쪽 칸 이름이 값보다 밀려 있어서, 아는 퀘스트 네 개의 값으로 진짜 칸을 찾음 (3 창천 · 11 효월 메인 · 115 커르다스 잡퀘)
KN = {'67144': '3', '67205': '3', '70000': '11', '67280': '115'}; gc = [j for j in range(1000, len(Q['67144'])) if all(Q[k][j] == v for k, v in KN.items())]; assert len(gc) == 1, gc; QC['JournalGenre'] = gc[0]
IC = [qh.index(f'InstanceContent[{i}]') for i in range(3)]; edata = eh.index('Data')
byobj = {}
for r in lv.values(): byobj.setdefault(r[L['Object']], []).append(r)
bydata = {}
for r in eo.values():
    if r[edata] != '0': bydata.setdefault(r[edata], []).append(r[0])
def pos(l):  # Level 줄 → 지도 줄, x, y, 높이
    m = mp[l[L['Map']]]; s = int(m[M['SizeFactor']]) / 100
    f = lambda v, o: 41 / s * (((v + int(o)) * s + 1024) / 2048) + 1
    oz = int((tr.get(l[L['Territory']]) or [0, 0])[1]); oz = 0 if oz == -10000 else oz
    return m, f(float(l[L['X']]), m[M['Offset{X}']]), f(float(l[L['Z']]), m[M['Offset{Y}']]), (float(l[L['Y']]) - oz) / 100
fl = lambda v: math.floor(v * 10 + 1e-6) / 10   # 게임 화면처럼 소수 둘째 자리 버림
nm = lambda s: re.sub(r'<[^>]*>', '', s).replace('\ue0be', '').strip()
msq = lambda q: 'm' if Q[q][QC['JournalGenre']] in MS else 's'
_, jc = S('JournalCategory'); MS = {k for k, r in jg.items() if jc.get(r[jh.index('JournalCategory')], ['', ''])[1].startswith('주요 퀘스트')}
prev = lambda q: [p for p in Q[q][QC['PreviousQuest[0]']:QC['PreviousQuest[0]'] + 4] if p in Q and Q[p][QC['Name']] and p != '0']
def gate(q):  # 잡퀘 → 처음 만나는 메인 퀘스트들 + 그 사이 잡퀘
    ms, side, todo, seen = [], [], list(prev(q)), set()
    while todo:
        p = todo.pop(0)
        if p in seen: continue
        seen.add(p)
        if msq(p) == 'm': ms.append(p)
        else: side.append(p); todo += prev(p)
    return ms, side
@functools.lru_cache(None)
def depth(q): return 1 + max([depth(p) for p in prev(q)], default=0)
sys.setrecursionlimit(20000)
TJ = json.load(open(re.sub(r'[^/]*$', '', __file__) + 'data/aether-tips.json')); TIP, GT = TJ['T'], TJ['G']   # 손으로 적은 짧은 도움말 (번호 → 글) · 먼저 할 메인 퀘스트 (번호 → 퀘스트)
W = {}
for v in json.load(open(IX))['Z'].values(): W[v[1]] = v[3]
EX = ['', '창천의 이슈가르드', '홍련의 해방자', '칠흑의 반역자', '효월의 종언', '황금의 유산']
kh, mm = S('MapMarker'); kx, ky, kn = kh.index('X'), kh.index('Y'), kh.index('PlaceName{Subtext}'); MK = {}
for k, r in mm.items():
    p = pn.get(r[kn])
    if r[kn] != '0' and p and p[1]: MK.setdefault(k.split('.')[0], []).append((int(r[kx]), int(r[ky]), re.sub(r'\s+', ' ', nm(p[1]).replace('\n', ' ')), 0))
ZNM = {nm(pn[r[th.index('PlaceName')]][1]) for r in tt.values() if r[th.index('PlaceName')] in pn and not r[th.index('ContentFinderCondition')].strip('0')} | {'초코보 대여소', '아마로 정류장', '이슈가르드 상층', '이슈가르드 하층'}
MR = mh.index('MapMarkerRange')
def near(m, a, b, own):  # 지도에 글씨로 적힌 가장 가까운 곳 이름
    s = int(m[M['SizeFactor']]) / 100; l = [(math.hypot(41 / s * x / 2048 + 1 - a, 41 / s * y / 2048 + 1 - b), n) for x, y, n, _ in MK.get(m[MR], []) if n != own and '방면' not in n and n not in ZNM]
    return min(l) if l else (99, '')
TP = 5.0   # 텔레포 한 번 = 걸어서 좌표 5칸쯤으로 침
ix3 = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1]) + 3 * abs(a[2] - b[2]) if a[2] is not None and b[2] is not None else math.hypot(a[0] - b[0], a[1] - b[1])
def route(ae, pts):  # 첫 자리는 반드시 텔레포, 가운데서도 다시 텔레포 가능 · 정확한 최단(작은 수라 전부 따짐)
    n = len(pts)
    if not n: return [], [], 0
    near = [min(((ix3(a, p), i) for i, a in enumerate(ae)), default=(0, -1)) for p in pts]
    best = {(1 << i, i): (near[i][0], None, 1) for i in range(n)}
    for mask in range(1, 1 << n):
        for j in range(n):
            c = best.get((mask, j))
            if not c: continue
            for k in range(n):
                if mask >> k & 1: continue
                w, t = ix3(pts[j], pts[k]), 0
                if near[k][1] >= 0 and near[k][0] + TP < w: w, t = near[k][0] + TP, 1
                key = (mask | 1 << k, k)
                if key not in best or c[0] + w < best[key][0] - 1e-9: best[key] = (c[0] + w, (mask, j), t)
    st = min((((1 << n) - 1, j) for j in range(n)), key=lambda k: best[k][0]); tot = best[st][0]; o = []
    while st: o.append((st[1], best[st][2])); st = best[st][1]
    o.reverse(); rt = []
    for i, t in o:
        if t: rt.append([near[i][1], 1])
        else: rt[-1][1] += 1
    return [i for i, _ in o], rt, tot - TP * (len(rt) - 1)
wk = json.load(open(WK)) if WK != '-' else {}
wpts = [(z, tuple(float(x) for x in m)) for z, t in wk.items() for m in re.findall(r'coords\|\s*([\d.]+),\s*([\d.]+),\s*(-?[\d.]+)\}\}[^|]*\|\|', t.split("'''Quests")[0])]
out, chk, diff, used = [], [], [], set()
for sid, r in sets.items():
    t = r[1]
    if t == '0': continue
    T = tt[t]; m = mp[T[th.index('Map')]]; ex = int(T[th.index('ExVersion')]); name = nm(pn[T[th.index('PlaceName')]][1]); cur = [x for x in r[2:17] if x != '0']
    F = [x for x in cur if ac[x][1] == '0']; qs = [ac[x][1] for x in cur if ac[x][1] != '0']; pts = []
    for x in F:
        ls = [l for o in bydata.get(x, []) for l in byobj.get(o, [])]
        if len(ls) != 1: diff.append((name, x, '자리 수', len(ls)))
        if not ls: pts.append(None); continue
        pm, a, b, h = pos(ls[0]); pts.append((a, b, h)); assert pm[0] == m[0], (name, x)
        names = {on[o][1] for o in bydata[x] if o in on}; used |= names
        if wpts:
            w = min(wpts, key=lambda w: math.hypot(w[1][0] - a, w[1][1] - b) + abs(w[1][2] - h)); e = (abs(w[1][0] - a), abs(w[1][1] - b), abs(w[1][2] - h))
            if max(e[:2]) > .15 or e[2] > .15: diff.append((name, x, '위키와 다름', [round(v, 2) for v in (a, b, h)], w))
    ae = W.get(m[M['Id']], []); good = [p for p in pts if p]; ord_, rt, dist = route([(a[1], a[2], None) for a in ae], good)
    ids = [x for x, p in zip(F, pts) if p]
    c = [[int(ids[i]), fl(good[i][0]), fl(good[i][1]), fl(good[i][2]) if good[i][2] >= 0 else -fl(-good[i][2]), near(m, *good[i][:2], name)[1], TIP.get(ids[i], ''), *([[int(GT[ids[i]]), nm(Q[GT[ids[i]]][QC['Name']]), int(Q[GT[ids[i]]][QC['ClassJobLevel[0]']])]] if ids[i] in GT else [])] for i in ord_] + [[int(x), 0, 0, 0, '', ''] for x, p in zip(F, pts) if not p]
    ql = []
    for q in qs:
        R = Q[q]; l = lv.get(R[QC['Issuer{Location}']]); who = nm(np[R[QC['Issuer{Start}']]][1]) if R[QC['Issuer{Start}']] in np else nm(on[R[QC['Issuer{Start}']]][1]) if R[QC['Issuer{Start}']] in on else ''
        e = {'i': int(q), 'n': nm(R[QC['Name']]), 't': msq(q), 'l': int(R[QC['ClassJobLevel[0]']]) , 'w': who}
        if l:
            pm, a, b, h = pos(l); e['x'], e['y'] = fl(a), fl(b)
            if pm[0] != m[0]: e['p'] = nm(pn[pm[M['PlaceName']]][1]); e['pm'] = pm[M['Id']]; e['ps'] = int(pm[M['SizeFactor']])
        e['b'] = [[int(p), nm(Q[p][QC['Name']]), msq(p)] for p in prev(q)]
        if R[QC['PreviousQuestJoin']] == '2' and len(e['b']) > 1: e['or'] = 1
        if e['t'] == 's':
            g, side = gate(q)
            if g: u = max(g, key=depth); e['u'] = [int(u), nm(Q[u][QC['Name']]), int(Q[u][QC['ClassJobLevel[0]']])]
            if side: e['h'] = [[int(s), nm(Q[s][QC['Name']])] for s in sorted(side, key=depth)]
        ic = [R[i] for i in IC if R[i] != '0']
        if ic: e['ic'] = [int(i) for i in ic]
        e['_d'] = depth(q); ql.append(e)
    dep = lambda e: depth(str(e['u'][0])) if e.get('u') else e['_d']
    ql.sort(key=lambda e: (dep(e), e['_d']))
    for e in ql: del e['_d']
    z = {'k': int(t), 'n': name, 'm': m[M['Id']], 's': int(m[M['SizeFactor']]), 'ae': ae, 'c': c, 'rt': rt, 'd': round(dist, 1), 'q': ql, '_x': ex if t != '156' else 0}
    out.append(z); chk.append((sid, t, name, len(cur), len(c), len(ql), sum(e['t'] == 'm' for e in ql), sum(not x[1] for x in c), sum('x' not in e for e in ql), sum(not e['w'] for e in ql), sum(e['t'] == 's' and 'u' not in e for e in ql)))
X = [[EX[i], [{k: v for k, v in z.items() if k != '_x'} for z in out if z['_x'] == i]] for i in range(1, 6)]
# 그 확장팩 안 지역 순서 = 메인 퀘스트로 가는 순서(풍맥 퀘스트를 여는 메인 퀘스트 번호가 가장 앞선 것)
for _, zs in X: zs.sort(key=lambda z: (min(e['u'][0] if e.get('u') else e['i'] for e in z['q']), z['k']))
mor = next(z for z in out if z['k'] == 156)
arr = {'t': '신생 지역은 샘이 없어요. 메인 퀘스트 「%s」%s 마치면 한 번에 날 수 있어요.' % (mor['q'][0]['n'], '을' if (ord(mor['q'][0]['n'][-1]) - 0xAC00) % 28 else '를'), 'q': mor['q'][0]}
if '--ids' in sys.argv: [print(c[0], z['n'], c[1:5]) for z in out for c in z['c']]
json.dump({'v': 1, 'A': arr, 'X': X}, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('묶음|번호|지역|총|샘|퀘스트|메인|샘 좌표 없음|퀘 좌표 없음|NPC 없음|여는 메인퀘 모름')
for c in chk: print('|'.join(map(str, c)))
print('합계', len(chk), [sum(c[i] for c in chk) for i in range(3, 11)], '물체 이름', used, '대조점', len(wpts))
for d in diff: print('!', d)
import os; print(os.path.getsize(OUT), '바이트', arr['t'])
