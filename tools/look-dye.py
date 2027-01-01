#!/usr/bin/env python3
"""룩템 「염색 입혀 보기」 자료 만들기 (내부 도구)

  python3 tools/look-dye.py <한섭 Stain.csv>

  - data/etc/dye.json : 게임 염색약 색 전부 [번호, 이름, 게임 색값, 금속질, 염료 이름, [그늘 · 보통 · 밝음 · 가장 밝음]] — 게임 묶음 · 게임 순서 그대로.
    넷은 같은 옷에 그 염색약을 입힌 사진에서 잰 색(tools/data/look/dye-curve.json · 머루색만 사진이 없어 비슷한 보라색의 비율로 냄)
  - assets/look/b<부위>.webp : 옷을 안 입은 마네킹 (사진 수백 장에서 가장 흔한 밝기) — 가로로 체형 수만큼. 화면에서 옷만 떼어 낼 때 쓴다.
"""
import csv, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, cv2
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = {2: '하양 · 검정', 4: '빨강', 5: '갈색', 6: '노랑', 7: '초록', 8: '파랑', 9: '보라', 10: '특별한 색'}
IT = {'52254': '염료: 기본 색상', '52255': '염료: 추가 색상 1', '52256': '염료: 추가 색상 2'}


def dyes(p):
    CV = json.load(open(W + '/tools/data/look/dye-curve.json'))
    R = [r for r in csv.reader(open(p, encoding='utf-8-sig')) if r and r[0].isdigit() and r[6] and int(r[0])]; o = []
    for g in G:
        L = sorted((r for r in R if int(r[2]) == g), key=lambda r: int(r[3])); o.append([G[g], [[int(r[0]), (n := r[6].replace('\xa0', ' ').strip()), '%06x' % int(r[1]), int(r[8] == 'True'), IT.get(r[4], '염료: ' + n), CV[r[0]]] for r in L]])
    assert sum(len(x[1]) for x in o) == len(R) == 125
    json.dump({'g': o}, open(W + '/data/etc/dye.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))


def mode(A, all=False):
    """자리마다 색기 없는 밝기 가운데 가장 흔한 것. 배경색 근처이거나 마네킹만큼 밝은 것만 본다(어두운 천은 안 본다). 맨몸이 거의 안 보이는 자리는 0(= 늘 옷)"""
    L = A.mean(3); neu = A.max(3).astype(int) - A.min(3) < 24; H, X = A.shape[1:3]; b = (L / 4).astype(np.int16); hist = np.stack([((b == k) & neu).sum(0) for k in range(64)])
    s = hist.copy(); s[1:] += hist[:-1]; s[:-1] += hist[1:]; bg = np.median(L[:, :, [2, 3, 4, X - 5, X - 4, X - 3]], axis=(0, 2))[None, :, None]; kk = np.arange(64)[:, None, None] * 4 + 2; s = np.where((kk > (96 if all else 134)) | (np.abs(kk - bg) < 9), s, 0); j = s.argmax(0); near = (np.abs(b - j) <= 1) & neu; n = near.sum(0); out = np.zeros((H, X, 3), np.float32)
    for c in range(3): out[..., c] = (A[..., c] * near).sum(0) / np.maximum(n, 1)
    f = n / len(A); out[f < .035] = 0
    return out.astype(np.uint8), f


def clean(b, f, all=False):
    """외톨이 점은 둘레 색으로 메운다 (큰 빈자리만 「늘 옷」으로 남긴다)"""
    bg = np.median(b[:, [2, 3, 4, -5, -4, -3]].mean(2), 1)[:, None]; n, l = cv2.connectedComponents((np.abs(b.mean(2) - bg) < 16).astype(np.uint8)); out = set(l[0]) | set(l[:, 0]) | set(l[:, -1])
    z = ((b.max(2) < 15) | ((l > 0) & ~np.isin(l, list(out)) & (f < .4) & (not all))).astype(np.uint8); z = cv2.morphologyEx(z, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, l, st, _ = cv2.connectedComponentsWithStats(z); big = np.isin(l, [i for i in range(1, n) if st[i, 4] >= 400])
    o = cv2.medianBlur(cv2.inpaint(b, ((z > 0) & ~big).astype(np.uint8), 4, cv2.INPAINT_TELEA), 3); o[big] = 0; return o


NEW = {2: ('비브라 왕녀 예식장갑', slice(0, 84)), 4: ('팬텀 환영 마술사 뾰족신', slice(0, 90))}   # 새 자세로 찍힌 사진이 섞인 부위: 그 자세의 옷 하나 · 늘 맨몸인 높이


def pose(s, d, A, I, bare):
    """새 자세 마네킹: 본보기 사진과 맨몸 자리가 겹치는 사진끼리 모아 만든다"""
    nm, y = NEW[s]; n = next(v[0] for D in d['D'] if D[0] == s for v in D[2] if any(d['I'][i][1] == nm for i in v[1])); a = A[I.index(n)].astype(np.int16)[y]
    lit = a.mean(2) > 150; g = [(np.abs(A[k:k + 200, y].astype(np.int16) - a).max(3) < 16)[:, lit].mean(1) for k in range(0, len(A), 200)]; g = np.concatenate(g) > .8
    print(s, '새 자세', int(g.sum()), flush=True); return mode(A[g][:400], bare), g


def bases(s):
    cv2.setNumThreads(1); bare = s in (0, 2); md = lambda a: mode(a, bare)   # 머리 · 손 사진은 마네킹 몸이 늘 보인다 (늘 옷인 자리가 없다)
    d = json.load(open(W + '/data/etc/look.json')); A = []; I = []
    for n in sorted({v[0] for D in d['D'] if D[0] == s for v in D[2] if v[0] and v[0] > 0}):
        im = cv2.imread(f'{W}/assets/look/{n}.webp')
        if im is not None and im.shape[1] == 280 and im.shape[0] == (373 if s in (1, 3) else 280): A.append(im); I.append(n)
    A = np.stack(A); X = None
    if s in NEW:
        X, g = pose(s, d, A, I, bare); A = A[~g]
    S = A[:, ::4, ::4].astype(np.int16); b, f = md(A[::max(1, len(A) // 400)]); B = [(b, f)]
    fit = lambda b: (np.abs(S - b[::4, ::4].astype(np.int16)).max(3) < 14)[:, b[::4, ::4].mean(2) > 125].mean(1)
    m = fit(b); N = [(b, f), md(A[np.sort(np.argsort(m)[:max(25, len(A) // 30)])])]   # 체형이 다른 마네킹(남자)은 맨몸 자리가 통째로 안 맞는다 → 안 맞는 사진끼리 새 마네킹
    for _ in range(3):
        g = fit(N[1][0]) > fit(N[0][0]) + .05; c = [int((~g).sum()), int(g.sum())]
        if min(c) < 18: break
        N = [md(A[~g][::max(1, c[0] // 300)]), md(A[g][::max(1, c[1] // 300)])]
    k = [x[0].mean(2) > 150 for x in N]; same = (k[0] & k[1]).sum() / (k[0] | k[1]).sum(); print(s, '겹침', round(float(same), 2), end=' ')
    if min(c) >= 18 and same < .84: B = N
    B = [clean(*b, bare) for b in B + ([X] if X else [])]; print(s, len(A), c, len(B), flush=True); cv2.imwrite(f'{W}/assets/look/b{s}.webp', np.hstack(B), [cv2.IMWRITE_WEBP_QUALITY, 92])


if __name__ == '__main__':
    dyes(sys.argv[1])
    with ProcessPoolExecutor(4) as p: list(p.map(bases, [int(x) for x in sys.argv[2:]] or [1, 3, 0, 2, 4]))
