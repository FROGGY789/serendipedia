/* etc-dye.js — 룩템 「코디 만들기」의 염색 입혀 보기 (그림 계산만 · etc-look.js 가 염색 칸을 처음 열 때 받음)
   ① 맨 마네킹 사진(assets/look/b<부위>.webp · 가로로 여자 | 남자 | 새 자세)과 견줘 옷만 떼고 ② 색이 비슷한 천끼리 나눈 뒤 ③ 고른 천에만 염색약 색을 입힌다.
   어느 천이 물드는지는 게임 파일에만 있어서 처음 자리는 짐작이다 → 사진에서 천을 누르면 그 천으로 바뀐다 (at). 색은 data/etc/dye.json 의 색 곡선 (같은 옷에 실제로 물들인 모습을 잰 값). */
(() => {
  'use strict';
  const IMG = new Map(), CUT = new Map(), N = 6;
  const load = u => { let p = IMG.get(u); if (!p) { p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); IMG.set(u, p); p.catch(() => IMG.delete(u)); } return p; };
  const px = (im, x, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, x, 0, w, h, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  const lab = (r, g, b) => { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, t = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; r = f(r); g = f(g); b = f(b); const x = t((.4124 * r + .3576 * g + .1805 * b) / .9505), y = t(.2126 * r + .7152 * g + .0722 * b), z = t((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  /* 이어진 덩어리에서 작은 것을 지운다 (v 인 자리 가운데 넓이 min 보다 작은 덩어리 → 1 - v) */
  function speck(m, w, h, v, min) {
    const s = new Uint8Array(w * h), q = new Int32Array(w * h);
    for (let i = 0; i < m.length; i++) { if (m[i] !== v || s[i]) continue; let a = 0, b = 0; q[b++] = i; s[i] = 1; while (a < b) { const k = q[a++], x = k % w; for (const n of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (n >= 0 && n < m.length && !s[n] && m[n] === v) { s[n] = 1; q[b++] = n; } } if (b < min) for (a = 0; a < b; a++) m[q[a]] = 1 - v; }
  }
  function slit(m, w, h) { // 옷에 둘러싸인 길쭉하고 얇은 빈틈(맨살과 비슷한 흰 주름)은 메운다
    const s = new Uint8Array(w * h), q = new Int32Array(w * h);
    for (let i = 0; i < m.length; i++) { if (m[i] || s[i]) continue; let a = 0, b = 0, e = 0, out = 0; q[b++] = i; s[i] = 1; while (a < b) { const k = q[a++], x = k % w; if (!x || x === w - 1 || k < w || k >= m.length - w) { out = 1; } for (const n of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) { if (n < 0 || n >= m.length) continue; if (m[n]) e++; else if (!s[n]) { s[n] = 1; q[b++] = n; } } } if (!out && b < 1400 && b / e < 1.7) for (a = 0; a < b; a++) m[q[a]] = 1; }
  }
  function cut(P, B, w, h, skin, foot) { // 옷만: 가장 잘 맞는 마네킹과 다른 자리
    let best = null, bn = -1, all = 1; const L = w * h;
    for (const b of B) { let n = 0, t = 0; for (let i = 0; i < L; i += 3) { const k = i * 4; if (b[k] + b[k + 1] + b[k + 2] < 375) continue; t++; if (Math.abs(P[k] - b[k]) < 14 && Math.abs(P[k + 1] - b[k + 1]) < 14 && Math.abs(P[k + 2] - b[k + 2]) < 14) n++; } if (foot && best ? n / t > Math.max(.2, bn + .05) : n / t > bn) { bn = n / t; best = b; all = bn; } }
    const np = foot && best === B[B.length - 1]; if (np) skin = 1; // 새 자세로 찍힌 신발: 자세가 사진마다 조금 달라 맨다리를 한 번 더 걷어 낸다
    const d = new Float32Array(L), m = new Uint8Array(L), b = best;
    for (let i = 0; i < L; i++) { const k = i * 4; d[i] = b[k] + b[k + 1] + b[k + 2] < 45 ? 60 : Math.max(Math.abs(P[k] - b[k]), Math.abs(P[k + 1] - b[k + 1]), Math.abs(P[k + 2] - b[k + 2])); }
    const bg = i => b[i * 4] + b[i * 4 + 1] + b[i * 4 + 2] < 345; // 배경(어두운 회색)은 사진마다 조금씩 달라 더 넉넉히
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) { s += d[v * w + u]; n++; } m[y * w + x] = s / n > (bg(y * w + x) ? 18 : 11) ? 1 : 0; }
    // 늘 옷이 덮는 자리에 맨살이 보이면(수영복 · 짧은 옷) 둘레 맨살에서 이어지는 데까지 뺀다
    const q = [], sk = (i, j) => { const k = i * 4, n = j * 4, r = P[k], g = P[k + 1], e = P[k + 2]; return r > 150 && Math.max(r, g, e) - Math.min(r, g, e) < 26 && Math.abs(r - P[n]) < 9 && Math.abs(g - P[n + 1]) < 9 && Math.abs(e - P[n + 2]) < 9; };
    for (let i = w; i < L - w; i++) if (!m[i] && !bg(i) && P[i * 4] > 165) q.push(i); const T = m.slice(); let gone = 0; while (q.length) { const i = q.pop(); for (const n of [i - 1, i + 1, i - w, i + w]) if (n > w && n < L - w && T[n] && (skin || d[n] === 60) && sk(n, i)) { T[n] = 0; gone++; q.push(n); } }
    m.set(T); if (np) for (let i = 0; i < L * .6; i++) { const a = P[i * 4], c = P[i * 4 + 1], e = P[i * 4 + 2]; if (Math.min(a, c, e) > 84 && Math.max(a, c, e) - Math.min(a, c, e) < 24) m[i] = 0; } let big = 0; m.forEach(v => { big += v; }); speck(m, w, h, 1, Math.max(60, big * .012)); speck(m, w, h, 0, skin ? 30 : 240); if (!skin) slit(m, w, h); m.fit = all; return m;
  }
  function thin(P, m, w, h, head) { // 머리 · 손: 자세가 조금 달라 생기는 마네킹 테두리(옅은 회색의 얇은 줄)를 뺀다
    const L = w * h, e = new Uint8Array(L), box = (a, r, f) => { const o = new Uint8Array(L); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = f; for (let j = -r; j <= r && v === f; j++) for (let k = -r; k <= r; k++) { const u = Math.min(w - 1, Math.max(0, x + k)), t = Math.min(h - 1, Math.max(0, y + j)); if (a[t * w + u] !== f) { v = 1 - f; break; } } o[y * w + x] = v; } return o; };
    if (head) { const s = new Uint8Array(L), q = []; for (let i = L - 1; i >= 0; i--) { if (!m[i] || s[i]) continue; const c = [i]; let t = h; s[i] = 1; for (let a = 0; a < c.length; a++) { const k = c[a], x = k % w; t = Math.min(t, k / w | 0); for (const n of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (n >= 0 && n < L && m[n] && !s[n]) { s[n] = 1; c.push(n); } } if (t > h * .78) q.push(...c); } q.forEach(i => { m[i] = 0; }); } // 머리 사진 아래쪽에 따로 떨어진 것 = 마네킹 소매 주름
    e.set(box(m, 2, 1)); const g = box(e, 5, 0); for (let i = 0; i < L; i++) if (m[i] && (!g[i] || head && i > L * .8)) { const a = P[i * 4], b = P[i * 4 + 1], c = P[i * 4 + 2]; if (Math.min(a, b, c) > 84 && Math.max(a, b, c) - Math.min(a, b, c) < 22) m[i] = 0; } speck(m, w, h, 1, 40);
  }
  function split(P, m, w, h) { // 천 나누기: 색 + 밝기 조금 (씨앗은 가장 먼 것부터 → 늘 같은 결과)
    const ix = []; for (let i = 0; i < m.length; i++) if (m[i]) ix.push(i); if (ix.length < 60) return null;
    const F = new Float32Array(ix.length * 3); ix.forEach((i, k) => { const l = lab(P[i * 4], P[i * 4 + 1], P[i * 4 + 2]); F[k * 3] = l[0] * .5; F[k * 3 + 1] = l[1] * 1.5; F[k * 3 + 2] = l[2] * 1.5; });
    const n = ix.length, st = Math.max(1, n / 4000 | 0), C = []; let s = [0, 0, 0]; for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) s[c] += F[k * 3 + c] / n; C.push(s);
    const dd = (k, c) => (F[k * 3] - c[0]) ** 2 + (F[k * 3 + 1] - c[1]) ** 2 + (F[k * 3 + 2] - c[2]) ** 2;
    while (C.length < N) { const t = []; for (let k = 0; k < n; k += st) t.push([Math.min(...C.map(c => dd(k, c))), k]); t.sort((a, b) => a[0] - b[0]); const k = t[Math.floor(t.length * .97)][1]; C.push([F[k * 3], F[k * 3 + 1], F[k * 3 + 2]]); }
    const near = k => { let b = 0, v = 1e9; for (let c = 0; c < N; c++) { const d = dd(k, C[c]); if (d < v) { v = d; b = c; } } return b; };
    for (let t = 0; t < 12; t++) { const S = C.map(() => [0, 0, 0, 0]); for (let k = 0; k < n; k += st) { const c = S[near(k)]; c[0] += F[k * 3]; c[1] += F[k * 3 + 1]; c[2] += F[k * 3 + 2]; c[3]++; } S.forEach((c, i) => { if (c[3]) C[i] = [c[0] / c[3], c[1] / c[3], c[2] / c[3]]; }); }
    const R = new Uint8Array(w * h).fill(255); for (let k = 0; k < n; k++) R[ix[k]] = near(k);
    // 같은 천의 그늘 · 밝은 곳은 한 덩어리로: 색기가 있으면 같은 빛깔끼리, 없으면 밝기가 가까운 것끼리
    const to = C.map((_, i) => i), ch = C.map(c => Math.hypot(c[1], c[2])), cnt = new Int32Array(N), sg = new Float32Array(N * N), sn = new Int32Array(N * N); R.forEach(v => { if (v !== 255) cnt[v]++; });
    for (let i = w; i < R.length; i++) { const a = R[i]; if (a === 255) continue; for (const j of [i - 1, i - w]) { const b = R[j]; if (b === 255 || b === a) continue; const t = Math.min(a, b) * N + Math.max(a, b); sg[t] += Math.abs(P[i * 4] - P[j * 4]) + Math.abs(P[i * 4 + 1] - P[j * 4 + 1]) + Math.abs(P[i * 4 + 2] - P[j * 4 + 2]); sn[t]++; } }
    const od = C.map((_, i) => i).sort((a, b) => cnt[b] - cnt[a]), step = (a, b) => { const t = Math.min(a, b) * N + Math.max(a, b); return sn[t] > 12 ? sg[t] / sn[t] / 3 : 99; }; // 맞닿은 곳이 부드러우면 그늘, 뚝 끊기면 다른 천
    od.forEach((a, k) => { for (const b of od.slice(0, k)) { const e = to[b], cos = (C[a][1] * C[b][1] + C[a][2] * C[b][2]) / (ch[a] * ch[b] + 1e-6), dl = Math.abs(C[a][0] - C[b][0]) * 2, dc = Math.hypot(C[a][1] - C[b][1], C[a][2] - C[b][2]), same = ch[a] > 9 && ch[b] > 9 ? cos > .95 : dc < 10; if (same && (dl < 22 || (dl < 46 && step(a, b) < 11))) { to[a] = e; break; } } });
    for (let i = 0; i < R.length; i++) if (R[i] !== 255) R[i] = to[R[i]];
    const O = R.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (R[i] === 255) continue; const c = new Uint8Array(N); let b = R[i], v = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const r = R[i + j * w + k]; if (r !== 255 && ++c[r] > v) { v = c[r]; b = r; } } if (c[R[i]] < 4) O[i] = b; }
    const H = O.slice(), rim = new Uint8Array(w * h); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (O[i] !== 255 && (O[i - 1] === 255 || O[i + 1] === 255 || O[i - w] === 255 || O[i + w] === 255 || O[i - 2] === 255 || O[i + 2] === 255 || O[i - 2 * w] === 255 || O[i + 2 * w] === 255)) rim[i] = 1; }
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const i = y * w + x; if (!rim[i]) continue; const c = new Uint8Array(N); let b = -1, v = 0; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const t = i + j * w + k; if (O[t] !== 255 && !rim[t] && ++c[O[t]] > v) { v = c[O[t]]; b = O[t]; } } if (b >= 0 && v > 3) H[i] = b; }
    H.rim = rim; return H;
  }
  /* 사진 하나 준비 → { w, h, P 원본, R 천 번호, Z [[천 번호, 넓이]] 넓은 순 } · 옷을 못 떼면 null */
  function prep(u, bu, skin) { // skin = 수영복처럼 맨살이 많은 옷
    let p = CUT.get(u); if (p) return p;
    p = Promise.all([load(u), load(bu)]).then(([a, b]) => {
      const w = a.naturalWidth, h = a.naturalHeight; if (b.naturalHeight !== h || b.naturalWidth % w) return null;
      const P = px(a, 0, w, h), B = []; for (let x = 0; x < b.naturalWidth; x += w) B.push(px(b, x, w, h)); const m = cut(P, B, w, h, skin, /b4\./.test(bu)); if (m.fit < .03) return null; if (/b[02]\.webp/.test(bu)) thin(P, m, w, h, /b0/.test(bu)); const R = split(P, m, w, h); if (!R) return null;
      const c = new Int32Array(N), e = new Int32Array(N), y = [...Array(N)].map(() => [0, 0, 0]); let t = 0; R.forEach((v, i) => { if (v !== 255) { c[v]++; t++; e[v] += R.rim[i]; for (let q = 0; q < 3; q++) y[v][q] += P[i * 4 + q]; } });
      const wt = z => { const a = y[z[0]].map(v => v / z[1]); return z[1] * (Math.min(...a) > 120 && Math.max(...a) - Math.min(...a) < 16 && e[z[0]] > z[1] * .42 ? .12 : 1); }; /* 옅은 회색의 얇은 조각들(마네킹 테두리일 수 있음)은 뒤로 */ const Z = [...c].map((v, i) => [i, v]).filter(z => z[1] > Math.max(40, t * .03)).sort((a, b) => wt(b) - wt(a)); return Z.length ? { w, h, P, R, Z, t, fit: m.fit } : null;
    }); CUT.set(u, p); if (CUT.size > 24) CUT.delete(CUT.keys().next().value); return p;
  }
  const at = (o, x, y) => { // 누른 자리(0~1)의 천 · 빈 곳이면 가까운 천
    const X = Math.round(x * (o.w - 1)), Y = Math.round(y * (o.h - 1)); for (let r = 0; r < 9; r++) { const c = new Map(); for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { if (Math.max(Math.abs(j), Math.abs(k)) !== r) continue; const u = X + k, v = Y + j; if (u < 0 || v < 0 || u >= o.w || v >= o.h) continue; const z = o.R[v * o.w + u]; if (z !== 255 && o.Z.some(q => q[0] === z)) c.set(z, (c.get(z) || 0) + 1); } if (c.size) return [...c].sort((a, b) => b[1] - a[1])[0][0]; } return -1;
  };
  const spot = (o, z) => { // 천을 나타내는 한 점 (0~99 칸): 가장자리에서 가장 먼 곳 → 저장 · 링크에 쓴다
    const { w, h, R } = o, d = new Int16Array(w * h); let b = 0, v = -1; for (let i = 0; i < d.length; i++) if (R[i] === z) { const x = i % w; d[i] = x && i >= w ? Math.min(d[i - 1], d[i - w], d[i - w - 1]) + 1 : 1; if (d[i] > v) { v = d[i]; b = i; } } const k = v >> 1; return [Math.round((b % w - k) / (w - 1) * 99), Math.round(((b / w | 0) - k) / (h - 1) * 99)];
  };
  /* 입히기: L = [[천 번호, 색 곡선 [[r,g,b] 그늘 · 보통 · 밝음 · 가장 밝음]], …] → canvas */
  const KX = [.1, .8, 1, 1.12];
  function paint(o, L, cv) {
    const { w, h, P, R } = o, c = cv || document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), Q = I.data; Q.set(P); const Y = i => (.299 * P[i * 4] + .587 * P[i * 4 + 1] + .114 * P[i * 4 + 2]) / 255;
    for (const [z, K] of L) {
      const hs = new Int32Array(256); let n = 0; for (let i = 0; i < R.length; i++) if (R[i] === z) { hs[Math.round(Y(i) * 255)]++; n++; } let a = 0, r = 0; while (r < 255 && (a += hs[r]) < n * .72) r++; r = Math.max(r / 255, .07);
      const M = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let s = 0, t = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const u = x + k, v = y + j; if (u < 0 || v < 0 || u >= w || v >= h) continue; const q = j || k ? 1 : 3; t += q; if (R[v * w + u] === z) s += q; } M[i] = R[i] === z ? Math.max(.5, s / t) : s / t * .5; }
      for (let i = 0; i < M.length; i++) { const m = M[i]; if (m < .05) continue; const k = Math.min(R.rim[i] ? (r < .33 ? .8 : 1.05) : r < .2 ? 1.45 : 1.9, (Y(i) + .025) / (r + .025)); let e = 1; while (e < 3 && k > KX[e]) e++; const f = Math.max(-.14, (k - KX[e - 1]) / (KX[e] - KX[e - 1])), ov = Math.max(0, k - 1.12); for (let q = 0; q < 3; q++) { let v = f <= 1 ? K[e - 1][q] + (K[e][q] - K[e - 1][q]) * f : K[3][q]; if (ov) v += (255 - v) * Math.min(.55, ov * .55); Q[i * 4 + q] = P[i * 4 + q] * (1 - m) + Math.max(0, Math.min(255, v)) * m; } }
    }
    g.putImageData(I, 0, 0); return c;
  }
  const edge = (o, z, cv) => { const { w, h, R } = o; cv.width = w; cv.height = h; const g = cv.getContext('2d'), I = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (R[i] !== z) continue; if (!x || !y || x === w - 1 || y === h - 1 || R[i - 1] !== z || R[i + 1] !== z || R[i - w] !== z || R[i + w] !== z) I.data.set([255, 255, 255, 235], i * 4); } g.putImageData(I, 0, 0); };
  window.JamEtcDye = { prep, at, spot, paint, edge };
})();
