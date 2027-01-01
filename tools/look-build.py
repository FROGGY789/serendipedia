#!/usr/bin/env python3
"""기타 「룩템」 자료 → data/etc/look.json (etc-look.js 가 읽음)

  python3 -I tools/look-build.py <한섭 CSV 폴더>     (Item · ClassJobCategory · EquipSlotCategory · EquipRaceCategory · MirageStoreSetItem)
  앞서: tools/look-photos.py (착용 사진) · node tools/craftall-build.js … --wiki (얻는 곳 = data/wiki)

  묶는 기준 = 게임 데이터의 모델 번호 (이름으로 짐작하지 않음)
    디자인 = 부위 + 모델 번호 · 색 = 그 안의 변형 번호 · 똑같이 생긴 템 = 둘 다 같은 템
    확장팩 = 그 디자인이 처음 나온 템(번호가 가장 작은 것)의 착용 레벨 · 레벨 1 은 「멋내기 옷」(X 의 마지막)
  { X:[확장팩…, 멋내기 옷], J:[[직업, 무리]…], C:[[직업 글, 입는 직업(J 번호 …)]…], W:[얻는 곳 글…], G:[종족 · 성별 글…],
    I:[[번호, 이름, 착용 레벨, 템 레벨, C, 염색 칸, 얻는 곳 비트, [W…], G, 장터 거래 1, 가리는 부위 비트, 공략 열쇠?]…] (번호 순),
    D:[[부위 0~4, 확장팩, [[사진, [I 번호…]]…]]…], S:{ 몸 템 번호: [머리, 손, 다리, 발 템 번호(0 = 없음), 한 벌 사진] } }
  사진: 1234 = assets/look/1234.webp · -1234 = assets/drops/1234.webp · 's…' 는 한 벌 (d 로 시작 = drops) · 0 = 없음
  얻는 곳 비트: 1 던전·레이드 2 제작 4 교환 8 상점 16 퀘스트 32 보물지도·집사 64 상자 · 0 = 모름
"""
import csv, json, glob, os, sys, collections, re
csv.field_size_limit(10 ** 9); KO = sys.argv[1]; R0 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = lambda *a: os.path.join(R0, *a)
jl = lambda p: json.load(open(p, encoding='utf8'))


def sheet(n):
    with open(f'{KO}/{n}.csv', encoding='utf-8-sig', newline='') as f: r = list(csv.reader(f))
    return r[1], r[3:]


X = ['신생', '창천', '홍련', '칠흑', '효월', '황금', '멋내기 옷']
JN = [('PLD', '나이트', '탱커'), ('WAR', '전사', '탱커'), ('DRK', '암흑기사', '탱커'), ('GNB', '건브레이커', '탱커'), ('WHM', '백마도사', '힐러'), ('SCH', '학자', '힐러'), ('AST', '점성술사', '힐러'), ('SGE', '현자', '힐러'),
      ('MNK', '몽크', '근거리'), ('DRG', '용기사', '근거리'), ('NIN', '닌자', '근거리'), ('SAM', '사무라이', '근거리'), ('RPR', '리퍼', '근거리'), ('VPR', '바이퍼', '근거리'), ('BRD', '음유시인', '원거리'), ('MCH', '기공사', '원거리'), ('DNC', '무도가', '원거리'),
      ('BLM', '흑마도사', '마법'), ('SMN', '소환사', '마법'), ('RDM', '적마도사', '마법'), ('PCT', '픽토맨서', '마법'), ('BLU', '청마도사', '마법'),
      ('CRP', '목수', '제작'), ('BSM', '대장장이', '제작'), ('ARM', '갑주제작사', '제작'), ('GSM', '보석공예가', '제작'), ('LTW', '가죽공예가', '제작'), ('WVR', '재봉사', '제작'), ('ALC', '연금술사', '제작'), ('CUL', '요리사', '제작'), ('MIN', '광부', '채집'), ('BTN', '원예가', '채집'), ('FSH', '어부', '채집')]
h, R = sheet('ClassJobCategory'); CAT = {r[0]: [i for i, j in enumerate(JN) if r[h.index(j[0])] == 'True'] for r in R}
RK = [('탱커', 4), ('힐러', 4), ('근거리', 6), ('원거리', 3), ('마법', 5), ('제작', 8), ('채집', 3)]
def jtxt(s):  # 카드에 쓸 짧은 직업 글: 무리가 통째로 들어 있으면 무리 이름
    s = set(s)
    if len(s) == len(JN): return '누구나'
    o = []; g = {k: [i for i, j in enumerate(JN) if j[2] == k] for k, _ in RK}; fight = [i for k in ('탱커', '힐러', '근거리', '원거리', '마법') for i in g[k]]
    if s >= set(fight) - {21} and not s & set(g['제작'] + g['채집']): return '전투 직업 모두'
    for k, _ in RK:
        a = [i for i in g[k] if i in s]; full = [i for i in g[k] if i != 21]  # 청마도사는 빠져도 「마법」
        if a and set(a) >= set(full): o.append({'제작': '제작 직업', '채집': '채집 직업', '마법': '캐스터', '근거리': '근거리 딜러', '원거리': '원거리 딜러'}.get(k, k))
        else: o += [JN[i][1] for i in a]
    return ' · '.join(o) or '정보 없음'
h, R = sheet('EquipSlotCategory'); SC = {}
for r in R:
    v = dict(zip(h, r)); s = next((i for i, k in enumerate(('Head', 'Body', 'Gloves', 'Legs', 'Feet')) if v[k] == '1'), None)
    if s is not None: SC[r[0]] = (s, sum(1 << i for i, k in enumerate(('Head', 'Body', 'Gloves', 'Legs', 'Feet')) if v[k] == '-1'))
h, R = sheet('EquipRaceCategory'); RN = ['휴런', '엘레젠', '라라펠', '미코테', '루가딘', '아우라', '비에라', '로스가르']; GT = {}
for r in R:
    a = [RN[i] for i in range(8) if r[i + 1] == 'True']; m, f = r[9] == 'True', r[10] == 'True'
    if not a: continue
    GT[r[0]] = '' if len(a) == 8 and m and f else (('' if len(a) == 8 else ' · '.join(a) + ' ') + ('남성 전용' if m and not f else '여성 전용' if f and not m else '전용')).strip()
w = {}
for f in glob.glob(P('data', 'wiki', 'w-*.json')): w.update(jl(f))
CR = jl(P('data', 'wiki', 'ix.json'))['J']
h, R = sheet('Item'); c = {n: i for i, n in enumerate(h) if n}; NAME = {int(r[0]): r[c['Name']] for r in R}
Ws, Wi = [], {}; Cs, Ci = [], {}; Gs, Gi = [''], {'': 0}
def wt(s):
    if s not in Wi: Wi[s] = len(Ws); Ws.append(s)
    return Wi[s]
def src(i):
    o = w.get(str(i)) or {}; b = 0; t = []; dk = ''
    for g in o.get('g', []):
        if g[0] == 'd':
            b |= 1; t.append(f'「{g[1]}」에서 나옴'); dk = dk or (g[3] if len(g) > 3 and g[3] else '')
        elif g[0] == 'o':
            k = g[1]; d = g[2] if len(g) > 2 and isinstance(g[2], dict) else {}
            if k == '퀘스트': b |= 16; t += [f'퀘스트 「{q[1]}」' for q in d.get('q', [])[:1]]
            elif k in ('보물지도', '집사'): b |= 32; t.append(k + '에서 나옴' if k == '보물지도' else '집사가 가져옴')
            elif k == '상자': b |= 64; t += [f'「{NAME.get(x, "")}」을 열면' for x in d.get('i', [])[:1] if NAME.get(x)]
            elif isinstance(k, str) and k: t.append(k)
    if o.get('r'): b |= 2; x = o['r'][0]; t.append(f'제작 {CR[x["j"]]} {x["l"]}레벨')
    for x in o.get('x', [])[:1]: b |= 4; t.append(f'교환 {NAME.get(x[0], "")} {x[1]}개' if NAME.get(x[0]) else '교환')
    if o.get('s'): b |= 8; t.append(f'상점 {o["p"]:,}길' if o.get('p') else '상점')
    return b, [wt(s) for s in dict.fromkeys(t)][:3], dk, 0 if o.get('t') or not o else 1
IT = []; PO = {}; LK = collections.OrderedDict()
for r in R:
    s = SC.get(r[c['EquipSlotCategory']]); m = [x.strip() for x in r[c['Model{Main}']].split(',')]
    if not r[c['Name']] or not s or m[0] == '0': continue
    i = int(r[0]); js = CAT.get(r[c['ClassJobCategory']], []); k = tuple(js)
    if not js: continue
    if k not in Ci: Ci[k] = len(Cs); Cs.append([jtxt(js), js])
    g = GT.get(r[c['EquipRestriction']], '')
    if g not in Gi: Gi[g] = len(Gs); Gs.append(g)
    b, t, dk, mk = src(i); PO[i] = len(IT)
    IT.append([i, r[c['Name']], int(r[c['Level{Equip}']]), int(r[c['Level{Item}']]), Ci[k], int(r[c['DyeCount']] or 0), b, t, Gi[g], mk, s[1]] + ([dk] if dk else []))
    LK.setdefault((s[0], m[0]), collections.OrderedDict()).setdefault(m[1], []).append(i)
LP, DP = jl(P('tools', 'data', 'look', 'photos.json')) if os.path.exists(P('tools', 'data', 'look', 'photos.json')) else {'it': {}, 'set': {}}, jl(P('tools', 'data', 'drops', 'photos.json'))
def pic(L):
    for i in L:
        if str(i) in DP['it']: return -int(DP['it'][str(i)])
    for i in L:
        if str(i) in LP['it']: n = LP['it'][str(i)]; return n if isinstance(n, str) else int(n)
    return 0
ex = lambda l: 6 if l <= 1 else 0 if l <= 50 else 1 if l <= 60 else 2 if l <= 70 else 3 if l <= 80 else 4 if l <= 90 else 5
D = []
for (s, e), V in LK.items():
    f = IT[PO[min(i for L in V.values() for i in L)]]; D.append([s, ex(f[2]), [[pic(L), [PO[i] for i in L]] for L in V.values()], f[0]])
D.sort(key=lambda d: (d[1], IT[PO[d[3]]][2], d[3])); [d.pop() for d in D]
# ---------- 한 벌: 의상 세트 → 없으면 이름 앞부분 · 템 레벨 · 직업이 같고 번호가 가까운 부위 ----------
SL = {i: s for (s, e), V in LK.items() for L in V.values() for i in L}; MV = {i: (e, v) for (s, e), V in LK.items() for v, L in V.items() for i in L}
SET = {}; MP = {}
h, R = sheet('MirageStoreSetItem')
for r in R:
    p = [int(x) for x in r[1:] if x not in ('', '0', '1') and int(x) in SL]; b = next((i for i in p if SL[i] == 1), 0)
    if b and b not in SET: SET[b] = {SL[i]: i for i in p if SL[i] != 1}; MP[b] = r[0]
BY = collections.defaultdict(list)
for x in IT: BY[(x[3], x[4], x[1].split(' ')[0])].append(x[0])
for x in IT:
    b = x[0]
    if SL[b] != 1 or b in SET: continue
    a = x[1].split(' '); q = {}
    for i in BY[(x[3], x[4], a[0])]:
        n = NAME[i].split(' ')
        if SL[i] != 1 and abs(i - b) <= 40 and len(a) > 1 and n[:len(a) - 1] == a[:-1] and len(n) == len(a): q.setdefault(SL[i], []).append(i)
    q = {s: L[0] for s, L in q.items() if len({MV[i] for i in L}) == 1}
    if q: SET[b] = q
# 겉모습이 같은 몸 옷끼리는 한 벌 사진을 같이 씀 (다섯 부위가 모두 같을 때만)
look = lambda b: (MV[b],) + tuple(MV.get(SET[b].get(s, 0)) for s in (0, 2, 3, 4)); SP = {}
for b in SET:
    n = 'd' + str(DP['set'][str(b)]) if str(b) in DP['set'] else LP['set'].get(MP.get(b, ''), 0)
    if n: SP.setdefault(look(b), n)
S = {}
for b, q in sorted(SET.items()): S[b] = [q.get(s, 0) for s in (0, 2, 3, 4)] + [SP.get(look(b), 0)]
o = {'X': X, 'J': [[j[1], j[2]] for j in JN], 'C': Cs, 'W': Ws, 'G': Gs, 'I': IT, 'D': D, 'S': S}
t = json.dumps(o, ensure_ascii=False, separators=(',', ':')); open(P('data', 'etc', 'look.json'), 'w', encoding='utf8').write(t)
import gzip
bd = [d for d in D if d[0] == 1]
print(f'템 {len(IT)} · 디자인 {len(D)} · 몸 디자인 {len(bd)} {collections.Counter(X[d[1]] for d in bd)} · 사진 없는 몸 {sum(1 for d in bd if not any(v[0] for v in d[2]))} · 한 벌 {len(S)} (다섯 부위 {sum(1 for v in S.values() if all(v[:4]))} · 사진 {sum(1 for v in S.values() if v[4])}) · 얻는 곳 모름 {sum(1 for x in IT if not x[6] and not x[7])} · {len(t) // 1024}KB (압축 {len(gzip.compress(t.encode())) // 1024}KB)')
print(Gs, [c[0] for c in Cs][:60])
