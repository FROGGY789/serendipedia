#!/usr/bin/env python3
"""「룩템」 착용 사진 받기 → assets/look/*.webp (280px) · tools/data/look/photos.json (내부 도구 · 화면에는 출처 이름을 쓰지 않음)

  python3 -I tools/look-photos.py <한섭 CSV 폴더> <받을 폴더>

  - 드랍템 사진(tools/drops-photos.py)과 같은 곳 · 같은 규칙: 템 번호로만 찾고 이름으로 짐작하지 않는다.
  - 겉모습(부위 · 모델 · 색)이 같은 템은 한 장. 드랍템에 이미 있는 그림은 다시 받지 않고 그 파일을 같이 쓴다.
  - 한 벌 사진: 게임 데이터의 의상 세트(MirageStoreSetItem)에 이름이 있는 것만. 한 번에 하나씩 쉬어 가며, 끊기면 이어 받는다.
"""
import csv, json, os, sys, time, collections, hashlib, io, urllib.parse, urllib.request
from PIL import Image
csv.field_size_limit(10 ** 9)
KO, W = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); TD = os.path.join(HERE, 'data', 'look'); DD = os.path.join(HERE, 'data', 'drops'); OUT = os.path.join(HERE, '..', 'assets', 'look')
API = 'https://ffxiv.consolegameswiki.com/mediawiki/api.php'
for d in (W, TD, OUT): os.makedirs(d, exist_ok=True)
jload = lambda p, d=None: json.load(open(p, encoding='utf8')) if os.path.exists(p) else d
def dump(o, p): open(p, 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))


def get(u, data=None):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=data, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
        except Exception as e:
            if getattr(e, 'code', 0) == 404 or t == 3: raise
            time.sleep(4 * (t + 1))


def api(**p): time.sleep(.3); return json.loads(get(API, urllib.parse.urlencode({**p, 'format': 'json'}).encode()))


def ask(q):
    rs = api(action='ask', query=q).get('query', {}).get('results', {})
    return [{k: [(y['fulltext'] if isinstance(y, dict) else y) for y in v] for k, v in x['printouts'].items()} for x in (rs.values() if isinstance(rs, dict) else [])]


def rows(n):
    with open(f'{KO}/{n}.csv', encoding='utf-8-sig', newline='') as f: r = list(csv.reader(f))
    return {x: i for i, x in enumerate(r[1]) if x}, r[3:]


SL = {'3', '4', '5', '7', '8', '15', '16', '17', '18', '19', '20', '21', '22', '23'}
H, R = rows('Item'); LK = collections.OrderedDict(); NM = {}
for r in R:
    if not r[H['Name']] or r[H['EquipSlotCategory']] not in SL: continue
    m = [x.strip() for x in r[H['Model{Main}']].split(',')]
    if m[0] == '0': continue
    LK.setdefault((r[H['EquipSlotCategory']], m[0], m[1]), []).append(int(r[0]))
D = jload(os.path.join(DD, 'photos.json')); P = {**jload(os.path.join(DD, 'pics.json')), **jload(os.path.join(TD, 'pics.json'), {})}
SEEN = os.path.join(W, 'asked.json'); asked = set(jload(SEEN, []))
# ---------- 사진 이름 ----------
miss = sorted(i for g in LK.values() for i in g if str(i) not in P and i not in asked and not any(str(j) in D['it'] or str(j) in P for j in g)); k = 0
print('겉모습', len(LK), '이름 물어볼 템', len(miss), flush=True)
while k < len(miss):
    a = miss[k]; j = k
    while j + 1 < len(miss) and miss[j + 1] - a < 300: j += 1
    for x in ask(f'[[Has internal ID::≥{a}]][[Has internal ID::≤{miss[j]}]][[Has context::Item]]|?Has internal ID|?Has female appearance|?Has male appearance|?Has appearance|limit=500'):
        f = (x['Has female appearance'] or x['Has male appearance'] or x['Has appearance'] or [None])[0]
        for i in x['Has internal ID']:
            if f and str(i) not in P: P[str(i)] = f
    asked |= set(miss[k:j + 1]); k = j + 1
dump(sorted(asked), SEEN); dump(dict(sorted(P.items(), key=lambda x: int(x[0]))), os.path.join(TD, 'pics.json'))
# ---------- 한 벌 ----------
SF = os.path.join(W, 'outfit.json'); outfit = jload(SF)
if outfit is None:
    outfit = {}
    for off in range(0, 5000, 500):
        X = ask(f'[[Has context::Outfit]][[Has female appearance::+]]|?Has female appearance|?Has internal ID|limit=500|offset={off}')
        for x in X:
            for i in x['Has internal ID']: outfit[str(i)] = x['Has female appearance'][0]
        if len(X) < 500: break
    dump(outfit, SF)
H2, R2 = rows('MirageStoreSetItem'); sets = {r[0]: outfit[r[0]] for r in R2 if r[0] in outfit}
# ---------- 받을 것 ----------
want = collections.OrderedDict(); have = 0
for g in LK.values():
    if any(str(i) in D['it'] for i in g): have += 1; continue
    t = next((P[str(i)] for i in g if str(i) in P), None)
    if t: want.setdefault(t, []).append(g)
T = list(want) + [t for t in dict.fromkeys(sets.values()) if t not in want]; UF = os.path.join(W, 'urls.json'); url = jload(UF, {})
print('드랍템 그림 같이 씀', have, '새로 받을 부위 그림', len(want), '한 벌', len(sets), flush=True)
todo = [t for t in T if t not in url]
for k in range(0, len(todo), 40):
    d = api(action='query', titles='|'.join(todo[k:k + 40]), prop='imageinfo', iiprop='url|size', iiurlwidth=300)['query']; al = {x['to']: x['from'] for x in d.get('normalized', [])}
    for p in d['pages'].values():
        ii = (p.get('imageinfo') or [{}])[0]; url[al.get(p['title'], p['title'])] = ii.get('thumburl') or ii.get('url') or ''
dump(url, UF); t0 = time.time(); bad = []; rawp = lambda t: os.path.join(W, hashlib.md5(t.encode()).hexdigest()[:16])
for n, t in enumerate(T):
    raw = rawp(t)
    if os.path.exists(raw) and os.path.getsize(raw) > 500: continue
    if not url.get(t): bad.append(t); continue
    try: b = get(url[t]); Image.open(io.BytesIO(b)).load(); open(raw, 'wb').write(b)
    except Exception as e: bad.append(t); print('실패', t, e, flush=True)
    time.sleep(.15)
    if n % 200 == 0: print(n, len(T), round(time.time() - t0), '초', flush=True)
# ---------- webp ----------
pho, same, size = {'it': {}, 'set': {}}, {}, 0
def put(t, name):
    global size
    if not os.path.exists(rawp(t)): return 0
    b = open(rawp(t), 'rb').read(); h = hashlib.md5(b).hexdigest()
    if h not in same:
        im = Image.open(io.BytesIO(b)).convert('RGB'); im.thumbnail((280, 420)); p = os.path.join(OUT, f'{name}.webp'); im.save(p, 'WEBP', quality=78, method=6); same[h] = name; size += os.path.getsize(p)
    return same[h]
for t, G in want.items():
    n = put(t, G[0][0])
    if n:
        for g in G: pho['it'][str(g[0])] = n
for i, t in sets.items():
    n = put(t, f's{i}')
    if n: pho['set'][i] = n
dump(pho, os.path.join(TD, 'photos.json')); print(f"끝 · 부위 {len(pho['it'])} · 한 벌 {len(pho['set'])} · 파일 {len(same)} · {size / 1048576:.1f}MB · 못 받음 {len(bad)} {bad[:10]}", flush=True)
