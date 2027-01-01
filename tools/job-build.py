# job-build.py <csv 폴더> → data/job/skills.json  (한섭 게임 데이터: Action · ActionTransient · Trait · TraitTransient)
import csv, json, re, sys
D = sys.argv[1]
def rows(f):
    r = list(csv.reader(open(f'{D}/{f}.csv', encoding='utf-8-sig')))
    return {n: i for i, n in enumerate(r[1]) if n}, r[3:]
JOBS = {'PLD':(19,1),'WAR':(21,3),'DRK':(32,0),'GNB':(37,0),'WHM':(24,6),'SCH':(28,26),'AST':(33,0),'SGE':(40,0),
        'MNK':(20,2),'DRG':(22,4),'NIN':(30,29),'SAM':(34,0),'RPR':(39,0),'VPR':(41,0),'BRD':(23,5),'MCH':(31,0),'DNC':(38,0),
        'BLM':(25,7),'SMN':(27,26),'RDM':(35,0),'PCT':(42,0)}
def josa(t):  # <13>…</13> 은 앞 낱말 받침에 따라 고르는 조사(와/과 · 를/을). 끝 두 글자가 [받침 없음, 받침 있음]
    t = re.sub(r'<13>([0-9A-F]+)</13>', lambda m: '\x01' + ''.join(bytes.fromhex(x).decode('utf8', 'ignore') for x in re.findall(r'FF04(E[0-9A-F]{5})', m.group(1))[-2:]) + '\x02', t or '')
    return t
def pick(t): return re.sub('(.)\x01(.)(.)\x02', lambda m: m.group(1) + (m.group(3) if '가' <= m.group(1) <= '힣' and (ord(m.group(1)) - 0xAC00) % 28 else m.group(2)), t)
def clean(t):
    # 색 태그 내용은 버리고, <If(...)>참<Else/>거짓</If> 은 「레벨 100 · 그 직업」 기준으로 참 쪽만 남김
    t = re.sub(r'<UI(Foreground|Glow)>[^<]*</UI(Foreground|Glow)>', '', josa(t))
    out, i, stack = [], 0, []   # stack: 지금 if 안에서 참 쪽인지
    for m in re.finditer(r'<If\([^>]*\)>|<Else/>|</If>|<[^>]+>', t):
        if all(stack): out.append(t[i:m.start()])
        g = m.group(0)
        if g.startswith('<If('): stack.append(True)
        elif g == '<Else/>' and stack: stack[-1] = False
        elif g == '</If>' and stack: stack.pop()
        i = m.end()
    if all(stack): out.append(t[i:])
    t = ''.join(out).replace('\r', '')
    return pick(re.sub(r'\n{3,}', '\n\n', t).strip())
hT, RT = rows('ActionTransient'); DESC = {r[0]: clean(r[hT['Description']]) for r in RT}
h, R = rows('Action')
# Action.csv 머리줄은 15번째 칸부터 한 칸씩 밀려 있어 번호로 읽음 (스톤·신성한 축복·신속한 마법으로 맞춤)
I_ICON, I_CAT, I_CJ, I_LV, I_ROLE, I_CAST, I_RECAST, I_CH, I_PVP = 3, 4, 11, 13, 14, 39, 41, 44, 57
CAT = {'2': 'g', '3': 'g', '4': 'o'}  # 마법·무기 기술 = GCD, 능력 = oGCD
out = {}
for ab, (jid, pid) in JOBS.items():
    L = []
    for r in R:
        try:
            if r[I_PVP] == 'True' or r[I_ROLE] == 'True': continue
            cj = int(r[I_CJ]); lv = int(r[I_LV] or 0)
        except Exception: continue
        if ab == 'SCH' and r[51] == '69': continue   # 비술사 칸에 있어도 「비술사 · 소환사」만 쓰는 기술 (학자는 못 씀)
        if cj not in (jid, pid or -9) or lv <= 0 or not r[1] or r[I_CAT] not in CAT: continue
        L.append({'i': int(r[0]), 'n': r[1], 'ic': int(r[I_ICON] or 0), 'lv': lv, 'k': CAT[r[I_CAT]],
                  'c': int(r[I_CAST] or 0) / 10, 'r': int(r[I_RECAST] or 0) / 10, 'ch': int(r[I_CH] or 0), 'd': DESC.get(r[0], '')})
    # 같은 이름 중복(업그레이드 전용 숨은 기술) 정리: 레벨 낮은 것 하나만
    seen = {}; 
    for a in sorted(L, key=lambda a: (a['lv'], a['i'])):
        if a['n'] not in seen: seen[a['n']] = a
    out[ab] = sorted(seen.values(), key=lambda a: (a['lv'], a['i']))
hT2, RT2 = rows('TraitTransient'); TD = {r[0]: clean(r[hT2['Description']]) for r in RT2}
h2, R2 = rows('Trait'); TR = {}
# Trait.csv 도 머리줄이 밀려 있어 번호로 읽음: 아이콘 2 · 직업 4 · 레벨 6
for ab, (jid, pid) in JOBS.items():
    TR[ab] = sorted([{'i': int(r[0]), 'n': r[1], 'ic': int(r[2] or 0), 'lv': int(r[6] or 0), 'd': TD.get(r[0], '')}
                     for r in R2 if r[1] and r[4].isdigit() and int(r[4]) in (jid, pid or -9) and r[6].isdigit() and int(r[6]) > 0],
                    key=lambda a: (a['lv'], a['i']))
# 역할 공용 기술(신속한 마법 · 진북 …): 아이콘 800번대만 = 전투 직업 것
ROLE = [{'i': int(r[0]), 'n': r[1], 'ic': int(r[3]), 'lv': int(r[13]), 'k': CAT.get(r[4], 'o'), 'r': int(r[I_RECAST] or 0) / 10, 'd': DESC.get(r[0], '')}
        for r in R if r[I_ROLE] == 'True' and r[I_LV].isdigit() and int(r[I_LV]) > 0 and 800 <= int(r[I_ICON] or 0) < 1000 and r[I_PVP] != 'True']
# 특성으로 재사용이 짧아지는 기술: rl = [[레벨, 초], …] (예: 「신속한 마법」 94 → 40초)
def rl(acts, trs):
    for lv, d in trs:
        for m in re.finditer(r"(?:^|\n)([^\n]+?)의 재사용 대기 시간이 (\d+)초로 단축", d):
            for a in acts:
                if a['n'] in re.split(r', ', m.group(1)): a['rl'] = sorted([x for x in a.get('rl', []) if x[0] != lv] + [[lv, int(m.group(2))]])
for ab in out: rl(out[ab], [(t['lv'], t['d']) for t in TR[ab]])
rl(ROLE, [(int(r[6]), TD.get(r[0], '')) for r in R2 if r[1] and r[6].isdigit() and any(r[1].startswith(a['n']) for a in ROLE)])
json.dump({'v': 1, 'a': out, 't': TR, 'r': ROLE}, open('/home/user/FFXIV_JAMKEON/data/job/skills.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
for ab in out: print(ab, len(out[ab]), len(TR[ab]), [a['n'] for a in out[ab][:5]])
