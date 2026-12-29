#!/usr/bin/env python3
"""보물지도(보물고) 드랍템 자료 만들기 → data/drops/vault-*.json · data/drops/index.json 에 이어 붙임 (화면 = drops.js 「드랍템」)

  python3 -I tools/vault-drops.py <한섭 CSV 폴더[,폴더 …]> [열쇠 …] [--photos <받을 폴더>]

  - 재료는 tools/data/vault/<이름>.json 의 「드랍템」(번호). 이름 · 아이콘 · 부위 · 아이템 레벨 · 염색 칸은 한섭 게임 데이터 번호에서 다시 읽음.
  - 상자 묶음 k 'v' · 어느 상자에서 나오는지 자료가 있으면 w 1(없으면 화면에 「나오는 상자 정보 없음」). 확률은 숫자가 없음(화면 아래 줄에 「확률 공개 안 됨」).
  - 착용 사진은 tools/data/drops/photos.json(던전 드랍템과 같은 사진) · 겉모습(모델 · 부위)이 같은 템의 사진을 같이 씀.
    --photos 를 주면 그래도 없는 장비만 사진 이름(pics.json)으로 받음. 못 구하면 「외형 그림 없음」.
  - tools/drops-build.py 를 다시 돌려도 vault-* 는 지워지지 않음."""
import csv, json, os, re, sys, html, io, time, urllib.parse, urllib.request
csv.field_size_limit(10 ** 9)
A = sys.argv[1:]; W = None
if '--photos' in A: k = A.index('--photos'); W = A[k + 1]; del A[k:k + 2]
if not A: sys.exit(__doc__)
KO, WANT = A[0].split(','), A[1:]  # 폴더가 여럿이면 쉼표로 (앞에서부터 찾음)
HERE = os.path.dirname(os.path.abspath(__file__)); VD = os.path.join(HERE, 'data', 'vault'); TD = os.path.join(HERE, 'data', 'drops'); OUT = os.path.join(HERE, '..', 'data', 'drops')
jload = lambda p: json.load(open(p, encoding='utf8')); dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
clean = lambda s: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>|[\ue000-\uf8ff\u00ad]', '', html.unescape(s or ''))).strip()
num = lambda v: int(v) if re.fullmatch(r'-?\d+', v or '') else 0


def sheet(n):
    with open(next(p for p in (f'{d}/{n}.csv' for d in KO) if os.path.exists(p)), encoding='utf-8-sig', newline='') as f: R = list(csv.reader(f))
    h = next(r for r in R[:4] if 'Name' in r or 'Head' in r); return {c: i for i, c in enumerate(h) if c}, {num(r[0]): r for r in R if r is not h and r and r[0].isdigit()}


IH, ITEM = sheet('Item'); UH, UIC = sheet('ItemUICategory'); JH, CJ = sheet('ClassJobCategory')
ESC = {1: 1, 2: 1, 13: 1, 14: 1, 3: 2, 4: 3, 15: 3, 16: 3, 19: 3, 20: 3, 21: 3, 22: 3, 23: 3, 5: 4, 7: 5, 18: 5, 8: 6, 9: 7, 10: 8, 11: 9, 12: 10}
g = lambda i, c: ITEM[i][IH[c]]; slot = lambda i: ESC.get(num(g(i, 'EquipSlotCategory')), 0); look = lambda i: (slot(i), g(i, 'Model{Main}'), g(i, 'Model{Sub}'))
PF = os.path.join(TD, 'photos.json'); PHO = jload(PF); BYL = {}
for i, n in PHO['it'].items():
    if int(i) in ITEM: BYL.setdefault(look(int(i)), n)
PIC = jload(os.path.join(TD, 'pics.json')); new = {}


def photo(i):
    n = PHO['it'].get(str(i)) or BYL.get(look(i)) or 0
    if n or not W or str(i) not in PIC: return n
    from PIL import Image
    os.makedirs(W, exist_ok=True); api = lambda u, d=None: urllib.request.urlopen(urllib.request.Request(u, data=d, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()
    try:
        d = json.loads(api('https://ffxiv.consolegameswiki.com/mediawiki/api.php', urllib.parse.urlencode({'action': 'query', 'titles': PIC[str(i)], 'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': 300, 'format': 'json'}).encode()))
        ii = (next(iter(d['query']['pages'].values())).get('imageinfo') or [{}])[0]; im = Image.open(io.BytesIO(api(ii.get('thumburl') or ii['url']))).convert('RGB')
    except Exception as e: print('사진 못 받음', i, clean(g(i, 'Name')), e); return 0
    im.thumbnail((280, 420)); im.save(os.path.join(HERE, '..', 'assets', 'drops', f'{i}.webp'), 'WEBP', quality=78, method=6); PHO['it'][str(i)] = i; BYL[look(i)] = i; new[i] = 1; time.sleep(.3); return i


IP = os.path.join(OUT, 'index.json'); IDX = jload(IP)
BOX = {'위키 목록에 없는 보상': '그 밖의 보상'}
for f in WANT or sorted(x[:-5] for x in os.listdir(VD) if x.endswith('.json')):
    rid = 'vault-' + f.replace('vault-', ''); D = jload(os.path.join(VD, f.replace('vault-', '') + '.json'))['드랍템']; it, box, no = {}, [], []
    for k, L in D.items():
        if not isinstance(L, list): continue
        for x in L:
            i = x.get('번호'); src = x.get('나오는 곳') or ''
            if i not in ITEM or not clean(g(i, 'Name')): no.append(x.get('한섭') or x.get('영어') or i); continue
            w = src and not src.startswith('못 찾음'); n = src if w else BOX.get(k, k)
            b = next((b for b in box if b['n'] == n), None)
            if not b: b = {'n': n, 'k': 'v', **({'w': 1} if w else {}), 'it': []}; box.append(b)
            if i in b['it']: continue
            b['it'].append(i); s = slot(i); dye = 'DyeCount'
            it[str(i)] = [clean(g(i, 'Name')), num(g(i, 'Icon')), s, num(g(i, 'Level{Item}')) if s else 0, num(g(i, dye)), photo(i) if s else 0, clean(CJ.get(num(g(i, 'ClassJobCategory')), [''] * 99)[JH['Name']]) if s else clean(UIC[num(g(i, 'ItemUICategory'))][UH['Name']])]
    for b in box: b['it'].sort(key=lambda i: (it[str(i)][2] or 99, num(g(i, 'ItemUICategory')), i))
    box.sort(key=lambda b: ('흔한' in b['n'], '그 밖' in b['n']))
    if not it: print(rid, '드랍템 없음'); continue
    open(os.path.join(OUT, rid + '.json'), 'w', encoding='utf8').write(dump({'v': 1, 'it': it, 'box': box}))
    if rid not in IDX: IDX.append(rid)
    print(rid, '템', len(it), '상자', [(b['n'], len(b['it'])) for b in box], '장비', sum(1 for v in it.values() if v[2]), '사진 없음', [v[0] for v in it.values() if v[2] and not v[5]], '한섭 이름 없음', no)
open(IP, 'w', encoding='utf8').write(dump(IDX))
if new: open(PF, 'w', encoding='utf8').write(dump(PHO))
