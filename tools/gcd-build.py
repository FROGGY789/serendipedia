#!/usr/bin/env python3
"""gcd-ids.js 만들기 — 사용: python3 -I tools/gcd-build.py <게임 데이터 폴더(ko-Action.csv)>
공용 재사용 그룹(58)이 본 그룹이거나 추가 그룹인 플레이어 기술 = GCD. 길이가 2.5초가 아닌 것은 따로 적음(초×10)."""
import csv, sys, os
csv.field_size_limit(10 ** 9)
d = sys.argv[1]; rows = [r for r in csv.reader(open(os.path.join(d, 'ko-Action.csv'), encoding='utf-8-sig')) if r and r[0].isdigit()]
old = open('gcd-ids.js', encoding='utf8').read()
ids, rc = [], {}
# 기록에서 잰 실제 길이 (추가 그룹이라 표의 재사용 시간이 글쿨 길이가 아닌 것): 정석·기교 무도 1.5초, 인술 0.5초, 뱀 3초, 나머지는 2.5초
REAL = {15997: 15, 15998: 15, 2259: 5, 2261: 5, 2263: 5, 34620: 30, 34623: 30}
FIX = {**{i: 10 for i in (15999, 16000, 16001, 16002, 24290)}, # 스텝 · 정상건강 1초
       **{i: 15 for i in (16003, 16191, 16192, 16004, 16193, 16194, 16195, 16196, 7410, 16497, 36978)}} # 무도 마무리 · 과충전 사격 1.5초
for r in rows:
    i = int(r[0]); g1, g2 = r[42], r[43]
    if r[57] == 'True' or not r[1] or '58' not in (g1, g2): continue
    if r[51] in ('', '0') : continue
    ids.append(i)
    t = int(r[41]) if g1 == '58' else REAL.get(i, 25)
    t = FIX.get(i, t)
    if t != 25: rc[i] = t
ids.sort(); out, v = [], 0
for i in ids: out.append(i - v); v = i
import re
was = set(); v = 0
for x in re.search(r'\]?\(\[([\d,]+)\]\)', old).group(1).split(','): v += int(x); was.add(v)
print('전', len(was), '후', len(ids), '빠짐', sorted(was - set(ids))[:40], '늘어남', len(set(ids) - was), '길이 다른 것', len(rc))
if was - set(ids): ids = sorted(set(ids) | was); out, v = [], 0; [out.append(i - (ids[k - 1] if k else 0)) for k, i in enumerate(ids)]
open('gcd-ids.js', 'w', encoding='utf8').write('/* gcd-ids.js — tools/gcd-build.py 로 만듦 · 한섭 게임 데이터(Action.csv)에서 공용 재사용 그룹(58)이 본 그룹이거나 추가 그룹인 기술 = GCD. 차이값으로 줄여 적음\n * JAM_GCD_RC: 길이가 2.5초가 아닌 GCD (초 × 10) */\n'
  + 'window.JAM_GCD_IDS=(d=>{const s=new Set();let v=0;d.forEach(x=>{v+=x;s.add(v)});return s})([' + ','.join(map(str, out)) + ']);\n'
  + 'window.JAM_GCD_RC=' + '{' + ','.join(f'{k}:{x}' for k, x in sorted(rc.items())) + '};\n')
N = {int(r[0]): r[1] for r in rows}; L = {}
for k, x in rc.items(): L.setdefault(x, []).append(f'{k}{N[k]}')
for x in sorted(L): print(x, len(L[x]), L[x][:26])
