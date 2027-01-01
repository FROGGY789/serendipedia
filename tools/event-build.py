#!/usr/bin/env python3
"""숙제에 뜨는 한섭 이벤트 (이틀에 한 번 · data/hw/events.json)
  python3 -I tools/event-build.py <게임 데이터 CSV 폴더>        → 공식 이벤트 목록을 한 번 읽고 새 이벤트를 넣음
  python3 -I tools/event-build.py <폴더> --html <저장해 둔 파일>  → 받지 않고 파일로 시험
· 목록 페이지만 읽음 (글 상세 /news/event/view/ 는 사이트 규칙이 막아 두었으므로 읽지 않음)
· 상품 판매 · 입장권 · 벤치마크처럼 게임에서 할 일이 없는 것은 뺌 (SKIP)
· 시작하는 곳: 계절 이벤트는 그해 퀘스트의 주는 사람(게임 데이터), 되풀이 이벤트는 PLACE 표 — 못 찾으면 넣지 않고 알려만 줌
"""
import csv, json, os, re, sys, html, urllib.request, urllib.parse
csv.field_size_limit(10 ** 9)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = R + '/data/hw/events.json'; K = sys.argv[1]
SKIP = re.compile(r'상품|굿즈|판매|입장권|벤치마크|공식 사이트|콘테스트|이용권|할인|쇼핑|예약|PC방|당첨|설문|사전|코스프레|팬페스티벌|레터라이브|티저|정액|충전|패키지|신규 가입|복귀')
# 되풀이 이벤트: 이름 조각 → 찾아갈 사람 (ENpcResident 번호) · 할 일
PLACE = [(r'모그모그', ['1009434', '1009433', '1009435'], '정해진 던전 · 토벌전 · 레이드에서 희소 석판을 모아 방랑 모그리에게 바꿔요.')]
UA = {'User-Agent': 'Mozilla/5.0'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20).read().decode('utf8', 'replace')
T = lambda f: {r[0]: r for r in csv.reader(open(f'{K}/{f}.csv', encoding='utf-8-sig')) if r}
P = {k: v[1] for k, v in T('PlaceName').items() if len(v) > 1}; N = {k: v[1] for k, v in T('ENpcResident').items() if len(v) > 1}
MF = 'X,Z,Map.SizeFactor,Map.OffsetX,Map.OffsetY,Map.PlaceName@as(raw)'
def xy(f):
    m = f['Map']['fields']; c = m['SizeFactor'] / 100; co = lambda v, o: round(41 / c * ((v + o) * c + 1024) / 2048 + 1, 1)
    return {'z': P.get(str(m['PlaceName@as(raw)']), ''), 'x': co(f['X'], m['OffsetX']), 'y': co(f['Z'], m['OffsetY'])}
def npc(i):
    d = json.loads(get('https://v2.xivapi.com/api/search?sheets=Level&limit=3&fields=' + urllib.parse.quote(MF) + '&query=' + urllib.parse.quote('Object=' + i))); L = d.get('results') or []
    return {**xy(L[0]['fields']), 'npc': N.get(i, '')} if L else None
def season(name, last):  # 이름이 든 퀘스트 가운데 지난번에 쓴 행사 번호보다 새것만 (옛 퀘스트를 올해 것으로 잘못 잇지 않게)
    Q = [r for r in T('Quest').values() if r[0].isdigit() and len(r) > 41 and name in r[1] and r[27].isdigit() and int(r[27]) > last]
    if not Q: return None
    f = min(int(r[27]) for r in Q); q = min((r for r in Q if int(r[27]) == f), key=lambda r: int(r[0]))
    lv = json.loads(get(f'https://v2.xivapi.com/api/sheet/Level/{q[41]}?fields=' + urllib.parse.quote(MF)))
    return f, q, {**xy(lv['fields']), 'npc': N.get(q[40], '')}
old = json.load(open(OUT, encoding='utf8')) if os.path.exists(OUT) else {'f': 166, 'e': []}
src = open(sys.argv[sys.argv.index('--html') + 1], encoding='utf8').read() if '--html' in sys.argv else get('https://www.ff14.co.kr/news/event')
E = re.findall(r'(?s)<p class="desc">(.*?)</p>\s*<strong class="title">(.*?)</strong>(.*?)</li>', src); new, ask, skip = [], [], []
if len(E) < 2: sys.exit('목록을 못 읽었어요 (페이지 모양이 바뀐 듯)')
have = {(x.get('ti') or x['n'], x['s']): x for x in old['e']}
for d, n, rest in E:
    n = re.sub(r'\s+', ' ', html.unescape(n)).strip(); d = html.unescape(d).strip(); t = re.findall(r'datetime="(\d{4}-\d\d-\d\d \d\d:\d\d)"', rest)
    if len(t) < 2 or SKIP.search(n) or SKIP.search(d): skip.append(n); continue
    if (n, t[0]) in have: have[(n, t[0])]['e'] = t[1]; continue   # 기간이 바뀌면 따라감
    x = {'id': 'e' + re.sub(r'\D', '', t[0])[2:10], 'n': n, 's': t[0], 'e': t[1]}
    while any(y['id'] == x['id'] for y in old['e'] + new): x['id'] += 'b'
    m = re.match(r'(.{3,}?)\s*[~～].+', n)
    if m: x['ti'] = n; x['n'] = m.group(1)   # 긴 이름은 앞부분만 줄에 쓰고, 다 적힌 이름은 펼친 칸에
    hit = next((p for p in PLACE if re.search(p[0], n)), None)
    if hit: x['w'] = [w for w in map(npc, hit[1]) if w]; x['tip'] = hit[2]
    else:
        q = season(n, old['f'])
        if q: old['f'] = q[0]; x['w'] = [q[2]]; x['lv'] = f'Lv{q[1][5]}'; x['tip'] = f'퀘스트 「{q[1][1]}」부터 시작해요.'
    (new if x.get('w') else ask).append(x)
old['e'] = [x for x in old['e'] + new if x['e'] >= '2026'][-40:]
json.dump(old, open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('새로 넣음', len(new)); [print(' +', json.dumps(x, ensure_ascii=False)) for x in new]
print('시작하는 곳을 못 찾아 안 넣음', len(ask)); [print(' ?', x['n'], x['s'], '~', x['e']) for x in ask]
print('할 일이 없어 뺌', len(skip), ' / '.join(skip))
