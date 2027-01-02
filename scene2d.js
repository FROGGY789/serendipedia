/* scene2d.js — 공략 카드의 2D 그림을 장면마다 한 장씩 그림 (글 한 줄 = 그림 한 장)
 *
 * - 3D(arena3d.js)와 같은 카드 자료(d · seq · sq/gq)를 읽어서, n번째 장면에 깔린 장판과 그때 사람 · 보스 자리를 그림.
 * - <jam-scene i="__arena 번호" s="장면" p="앞에 보여 준 장면">  화면 가까이 왔을 때만 그림(공략 하나에 그림이 200장 넘음)
 * - <jam-seat i="__arena 번호">  「내 자리」 고르기 · 고른 자리는 이 브라우저에 저장하고 모든 카드가 같이 바뀜
 * - 자리 셈(걷기 · 넉백 · 돌진 · 따라가기)은 arena3d.js 의 재생 타임라인과 같은 식. 한쪽을 고치면 다른 쪽도 고칠 것 (tools/scene2d-check.js 로 대조)
 */
(function () {
  'use strict';
  if (window.JamScene) return;
  const RN = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  const WM = { A: '#e8474d', B: '#c98f12', C: '#3d8fe0', D: '#a65ee0', 1: '#e8474d', 2: '#c98f12', 3: '#3d8fe0', 4: '#a65ee0' };
  // 장판 종류: [채움, 테두리, 점선, 이름]
  const ZK = { bad: ['#e24034', '#cf3a2c', '', '위험'], warn: ['#f0a028', '#d0831a', '5 3.5', '곧 터짐'], buf: ['#2f8cdc', '#2b7fd0', '', '들어가는 곳'], safe: ['#28aa5a', '#1f8c49', '', '안전'], shade: ['#4a4760', '#6b6880', '', ''], lit: ['#f4e7a0', '#c9b65a', '', ''] };
  const KEY = 'jamkeon.seat';
  const P = (a, d) => { const r = a * Math.PI / 180; return [Math.sin(r) * d, -Math.cos(r) * d]; };
  const xy = v => (v.length === 2 && v.pol ? P(v[0], v[1]) : v);
  const ptOf = v => (v && !Array.isArray(v) ? (v.at ? P(v.at[0], v.at[1]) : v.xy || [0, 0]) : xy(v));
  const isPath = v => Array.isArray(v) && v.length > 1 && (Array.isArray(v[0]) || (v[0] && v[0].at));
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const f1 = v => Math.round(v * 10) / 10;
  const hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  /* ---------- 장면마다 사람 · 보스 자리 ---------- */
  function build(items) {
    const Q = items.find(o => o && o.seq) || {}, seq = Q.seq || [], n = seq.length;
    const pawns = {}, units = [];
    const on0 = k => (pawns[k] ? pawns[k][0] : [0, 0]);
    const at = o => (o.xy ? xy(o.xy) : o.at ? P(o.at[0], o.at[1]) : typeof o.on === 'string' ? on0(o.on) : typeof o.chase === 'string' ? on0(o.chase) : [0, 0]);
    const home = {};
    items.forEach(o => { if (o && o.p) { home[o.p] = at(o); pawns[o.p] = [home[o.p]]; } });
    items.forEach((o, i) => { if (o && (o.b != null || o.m) && !o.z && !o.p) units.push({ o, i, home: at(o), pos: [at(o)], up: 0 }); });
    const unitBy = key => { const ex = units.find(u => u.o.b === String(key)); if (ex) return ex; const m = String(key).match(/^(.*?)(?:#(\d+))?$/), k = +(m[2] || 1); return units.filter(u => u.o.b === m[1] || u.o.m === m[1])[k - 1]; };
    Object.entries(Q.start || {}).forEach(([k, v]) => { const q = ptOf(v); if (pawns[k]) pawns[k][0] = q; else { const u = unitBy(k); if (u) u.pos[0] = q; } });
    const AR = items.filter(o => o && o.arena).sort((a, b) => (+a.sq || 0) - (+b.sq || 0));
    const arAt = k => { let a = null; AR.forEach(x => { if (!(+x.sq > 0) || +x.sq <= k) a = x; }); return a; };
    const arPts = a => a.pts ? a.pts.map(xy) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const g = (a.rot || 0) * Math.PI / 180, x = i * (a.w || 64), y = j * (a.h || 96); return [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)]; });
    // 넉백 가장자리: s 에서 (ux,uy) 쪽으로 경기장 끝까지 갈 수 있는 거리
    const edge = (k, s, ux, uy, lim) => {
      const A = arAt(k);
      if (lim == null && A && A.arena === 'none' && !A.wall) return 1e6;
      if (lim == null && A && (A.arena === 'rect' || A.arena === 'poly' || A.arena === 'none')) { const Z = arPts(A); let t = Infinity; Z.forEach((a, i) => { const b = Z[(i + 1) % Z.length], ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez) || 1, sg = Math.sign(ex * -a[1] + ez * a[0]) || 1, nx = -ez / L * sg, nz = ex / L * sg, d = (s[0] - a[0]) * nx + (s[1] - a[1]) * nz - 5, v = ux * nx + uy * nz; if (v < -1e-6) t = Math.min(t, d / -v); }); return Math.max(0, t); }
      const R = lim != null ? lim : A && /^(circle|round)$/.test(A.arena) ? (A.r || 100) - 5 : 95, b = s[0] * ux + s[1] * uy, c = s[0] * s[0] + s[1] * s[1] - R * R, dd = b * b - c; return dd < 0 ? 0 : Math.max(0, -b + Math.sqrt(dd));
    };
    const boss = (items.find(o => o && o.b && (o.r || 11) >= 9) || {}).b || '';
    const ON = units.filter(u => typeof u.o.on === 'string' && pawns[u.o.on]).map(u => ({ u, r: u.o.on, off: u.o.off ? ptOf(u.o.off) : [0, 0] }));
    ON.forEach(c => { const q = pawns[c.r][0]; c.u.pos[0] = [q[0] + c.off[0], q[1] + c.off[1]]; });
    let carry = new Map(ON.map(c => [c.u, c])); const ride = new Map();
    const via = {}; // 걸은 길: via[장면][사람] = 거쳐 간 점들
    const kbs = {}; // 밀려난 사람
    seq.forEach((f, si) => {
      const k = si + 1, roles = Object.keys(pawns); via[k] = {};
      roles.forEach(r => pawns[r].push(pawns[r][k - 1])); units.forEach(u => u.pos.push(u.pos[k - 1]));
      if (f.mv && f.mv['*'] === 'home') roles.forEach(r => { pawns[r][k] = home[r]; });
      if (f.bm && f.bm['*'] === 'home') units.forEach(u => { u.pos[k] = u.home; });
      const val = v => (v && typeof v === 'object' && !Array.isArray(v) && v.to !== undefined ? v.to : v);
      const ends = v => (isPath(v) ? v.map(ptOf) : [ptOf(v)]);
      Object.entries(f.mv || {}).forEach(([r, v0]) => { const v = val(v0); if (!pawns[r] || v == null || v === 'home') return; const q = ends(v); pawns[r][k] = q[q.length - 1]; via[k][r] = q; });
      Object.entries(f.bm || {}).forEach(([b, v0]) => { const u = b !== '*' && unitBy(b), v = val(v0); if (!u || v == null) return; if (v === 'home') u.pos[k] = u.home; else { const q = ends(v); u.pos[k] = q[q.length - 1]; } });
      const spot = x => (x == null ? null : typeof x === 'string' ? (pawns[x] ? pawns[x][k] : (unitBy(x) || { pos: [] }).pos[k]) : ptOf(x));
      Object.entries(f.chase || {}).forEach(([b, v]) => { const u = unitBy(b), c = v && typeof v === 'object' && !Array.isArray(v) ? v : { to: v }; if (!u || !c.to) return; const q = spot(c.to); if (!q) return; const a = u.pos[k - 1], L = hyp(a, q), t = Math.max(0, Math.min(L * (c.k != null ? clamp01(+c.k) : 1), L - (c.gap != null ? +c.gap : 4))); u.pos[k] = L > 1e-6 ? [a[0] + (q[0] - a[0]) / L * t, a[1] + (q[1] - a[1]) / L * t] : a; });
      Object.entries(f.fly || {}).forEach(([b, v]) => { const u = unitBy(b); if (!u) return; const c = v && typeof v === 'object' && !Array.isArray(v) ? v : { m: v }, m = String(c.m || (c.to != null ? 'jump' : 'down'));
        if (c.to != null) { const q = spot(c.to); if (q) { const a = u.pos[k - 1], L = hyp(a, q), g = Math.min(L, +c.gap || 0); u.pos[k] = L > 1e-6 ? [q[0] - (q[0] - a[0]) / L * g, q[1] - (q[1] - a[1]) / L * g] : q; } }
        (u.fly = u.fly || {})[k] = m; });
      if (f.kb) [].concat(f.kb).forEach(K => { if (!K || typeof K !== 'object') return;
        const no = new Set([].concat(K.resist || [])), W0 = K.who && K.who !== '*' ? [].concat(K.who) : null, fr = K.from !== undefined ? K.from : (f.by || boss);
        let src = typeof fr === 'string' ? spot(fr) : fr != null ? ptOf(fr) : null; if (!src && K.dir == null) src = [0, 0];
        const push = (s, rr, min) => { const L = src ? hyp(src, s) : 0; if (K.r != null && src && L > +K.r) return s; let ux, uy; if (K.dir != null) [ux, uy] = P(+K.dir, 1); else if (L > 0.5) { ux = (s[0] - src[0]) / L; uy = (s[1] - src[1]) / L; } else { const l = Math.hypot(s[0], s[1]); [ux, uy] = l > 0.5 ? [s[0] / l, s[1] / l] : [0, 1]; }
          let d = K.d != null ? +K.d : 20; if (d < 0 && src && K.dir == null) d = -Math.min(-d, Math.max(0, L - 4)); if (d > 0 && K.wall !== false) d = Math.min(d, Math.max(0, edge(k, s, ux, uy, typeof K.wall === 'number' ? K.wall : null) - min)); return [s[0] + ux * d, s[1] + uy * d]; };
        if (W0) W0.filter(r => r !== fr && r !== '*' && !pawns[r]).forEach(r => { const u = unitBy(r); if (u) u.pos[k] = push(u.pos[k], 0, Math.max(0, (u.o.r || 6) - 5)); });
        (W0 && !W0.includes('*') ? W0.filter(r => pawns[r]) : roles).filter(r => r !== fr && !no.has(r)).forEach(r => { const q = push(pawns[r][k], 0, 0); if (hyp(q, pawns[r][k]) > 1) { const b = via[k][r] || []; via[k][r] = [...(b.length ? b : []), q]; (kbs[k] = kbs[k] || {})[r] = 1; } pawns[r][k] = q; });
      });
      Object.entries(f.dash || {}).forEach(([b, v]) => { const u = unitBy(b); if (!u) return; const legs = Array.isArray(v) && v.length && v.every(x => x && typeof x === 'object' && !Array.isArray(x) && x.to != null) ? v : [v && typeof v === 'object' && !Array.isArray(v) && !v.at && !v.xy ? v : { to: v }];
        let A0 = u.pos[k - 1], ok = 0; legs.forEach(c => { const A = c.from != null ? spot(c.from) : A0, q = spot(c.to); if (!A || !q) return; const L = hyp(A, q); if (L < 1e-6) return; const d = Math.max(0, L - (+c.gap || 0) + (+c.over || 0)); A0 = [A[0] + (q[0] - A[0]) / L * d, A[1] + (q[1] - A[1]) / L * d]; ok = 1; }); if (ok) u.pos[k] = A0; });
      // 사람에게 붙은 것 · 탈것 (올라탄 동안 따로 걷지 않으면 유닛이 움직인 만큼 같이)
      if (f.ride) { const all = f.ride['*'], put = (x, v) => { const on = v && typeof v === 'object' ? v.on : v, u = on ? unitBy(on) : null; if (u !== x) ride.set(x, u && ride.get(x) && ride.get(x).u === u ? ride.get(x) : u ? { u } : null); };
        roles.forEach(r => { const v = f.ride[r] !== undefined ? f.ride[r] : all; if (v !== undefined) put(r, v); }); Object.entries(f.ride).forEach(([b, v]) => { if (b === '*' || pawns[b]) return; const u = unitBy(b); if (u) put(u, v); }); }
      ride.forEach((R, x) => { if (!R) return; const A = typeof x === 'string' ? pawns[x] : x.pos, q = R.u.pos[k], own = typeof x === 'string' ? f.mv && f.mv[x] != null && f.mv[x] !== 'home' : f.bm && f.bm[x.o.b] != null; if (R.off && !own) A[k] = [q[0] + R.off[0], q[1] + R.off[1]]; else R.off = [A[k][0] - q[0], A[k][1] - q[1]]; });
      // 들고 옮기기: carry:{ 사람: 물건 | {on:물건, off} } · drop: 물건 | '*' (놓는 장면에서는 그 사람 자리에 놓임)
      const held = new Map(carry);
      if (f.drop) (f.drop === '*' || f.drop === true ? [...held.keys()] : [].concat(f.drop).map(unitBy).filter(Boolean)).forEach(u => held.delete(u));
      Object.entries(f.carry || {}).forEach(([r, v]) => { if (!pawns[r]) return; if (v == null || v === '') { [...held].forEach(([u, c]) => { if (c.r === r) held.delete(u); }); return; } [].concat(v).forEach(x => { const c = x && typeof x === 'object' ? x : { on: x }, u = c.on != null && unitBy(c.on); if (u) held.set(u, { u, r, off: c.off ? ptOf(c.off) : [0, 0] }); }); });
      const put2 = c => { const q = pawns[c.r][k]; c.u.pos[k] = [q[0] + c.off[0], q[1] + c.off[1]]; };
      held.forEach(put2); carry.forEach((c, u) => { if (!held.has(u)) put2(c); }); carry = held;
    });
    // 안 보이는 유닛: 날아올라 떠남 · hide
    units.forEach(u => { let gone = 0, down = 0; u.gone = [0]; u.down = [+!!u.o.dead]; seq.forEach((f, si) => { const k = si + 1, m = u.fly && u.fly[k]; if (m === 'up') gone = 1; else if (m) gone = 0; const has = v => v && (v === true || [].concat(typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : v).some(x => unitBy(x) === u));
      if (has(f.hide)) gone = 1; if (has(f.show)) gone = 0; if (has(f.down)) down = 1; if (has(f.up)) down = 0; u.gone.push(gone); u.down.push(down || u.down[0] && !has(f.up) ? 1 : 0); }); });
    return { items, seq, n, pawns, units, unitBy, via, kbs, arAt, arPts, at, boss, aggro: Q.aggro || (items.find(o => o && o.aggro) || {}).aggro || 'T1' };
  }
  let CACHE = new WeakMap();
  const state = items => { let s = CACHE.get(items); if (!s) CACHE.set(items, s = build(items)); return s; };
  const thin = o => (o.z === 'band' && (o.w || 10) <= 5) || (o.z === 'donut' && o.r2 - o.r1 <= 6);
  const sqOf = o => (+o.sq > 0 ? +o.sq : +o.step > 2 ? +o.step - 2 : 0);
  const vis = (o, k) => { const s = sqOf(o); return k >= s && (o.gq == null || o.gq === false || o.env || k <= +o.gq); };

  /* ---------- 그리기 ---------- */
  let UID = 0;
  function zonePath(o, p) {
    const c = p || (o.a ? null : [0, 0]);
    if (o.z === 'c') return `M${f1(c[0] - o.r)} ${f1(c[1])}a${o.r} ${o.r} 0 1 0 ${o.r * 2} 0a${o.r} ${o.r} 0 1 0 ${-o.r * 2} 0z`;
    if (o.z === 'donut') return [o.r2, o.r1].map(r => `M${f1(c[0] - r)} ${f1(c[1])}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`).join('');
    if (o.z === 'cone') { const w = Math.min(359.9, o.w), a = P(o.dir - w / 2, o.len), b = P(o.dir + w / 2, o.len); return `M${f1(c[0])} ${f1(c[1])}L${f1(c[0] + a[0])} ${f1(c[1] + a[1])}A${o.len} ${o.len} 0 ${w > 180 ? 1 : 0} 1 ${f1(c[0] + b[0])} ${f1(c[1] + b[1])}Z`; }
    if (o.z === 'band') { const a = p || xy(o.a), b0 = xy(o.b), a0 = xy(o.a), b = [b0[0] + a[0] - a0[0], b0[1] + a[1] - a0[1]], L = hyp(a, b) || 1, nx = -(b[1] - a[1]) / L * (o.w || 10) / 2, ny = (b[0] - a[0]) / L * (o.w || 10) / 2; return `M${f1(a[0] + nx)} ${f1(a[1] + ny)}L${f1(b[0] + nx)} ${f1(b[1] + ny)}L${f1(b[0] - nx)} ${f1(b[1] - ny)}L${f1(a[0] - nx)} ${f1(a[1] - ny)}Z`; }
    if (o.z === 'poly') return 'M' + o.pts.map(v => xy(v).map(f1).join(' ')).join('L') + 'Z';
    return '';
  }
  const platPath = o => { if (o.plat === 'path') { const a = xy(o.from), b = xy(o.to); return zonePath({ z: 'band', a, b, w: o.w || 12 }); } if (o.plat === 'poly') return 'M' + o.pts.map(v => xy(v).map(f1).join(' ')).join('L') + 'Z';
    const c = o.xy ? xy(o.xy) : o.at ? P(o.at[0], o.at[1]) : [0, 0];
    if (o.plat === 'box') { const g = (o.rot || 0) * Math.PI / 180; return 'M' + [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * o.w / 2, y = j * o.d / 2; return `${f1(c[0] + x * Math.cos(g) - y * Math.sin(g))} ${f1(c[1] + x * Math.sin(g) + y * Math.cos(g))}`; }).join('L') + 'Z'; }
    const r = o.r || 20; if (o.plat === 'hex') return 'M' + [0, 1, 2, 3, 4, 5].map(i => `${f1(c[0] + Math.cos(Math.PI / 3 * i) * r)} ${f1(c[1] + Math.sin(Math.PI / 3 * i) * r)}`).join('L') + 'Z';
    return zonePath({ z: 'c', r }, c); };
  // 겹친 사람을 살짝 벌림 (이름이 가려지지 않게) · 내 자리는 제자리에 둠
  function spread(o, min, me, lim) {
    const K = Object.keys(o), q = {}; K.forEach(k => { q[k] = [...o[k]]; });
    for (let t = 0; t < 60; t++) { let mv = 0; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = q[K[i]], b = q[K[j]]; let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d >= min) continue; if (d < .05) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; } mv = 1; const g = (min - Math.min(d, min)) / 2 / d + .002, wa = K[i] === me ? 0 : K[j] === me ? 2 : 1, wb = 2 - wa; a[0] -= dx * g * wa; a[1] -= dy * g * wa; b[0] += dx * g * wb; b[1] += dy * g * wb; } if (!mv) break; }
    K.forEach(k => { q[k] = q[k].map(v => Math.max(-lim, Math.min(lim, v))); }); return q;
  }
  // 그림 크기: 전장과 그 카드에 나오는 사람 · 보스가 모두 들어가게 (카드 안에서는 장면마다 같은 크기)
  function viewR(S) {
    if (S.R) return S.R; let r = 0; const A = S.items.filter(o => o && o.arena && o.arena !== 'none');
    if (!S.items.some(o => o && o.arena)) r = 100;
    A.forEach(a => { if (/^(circle|round)$/.test(a.arena)) r = Math.max(r, a.r || 100); else S.arPts(a).forEach(q => { r = Math.max(r, Math.abs(q[0]), Math.abs(q[1])); }); });
    if (!r) { S.items.forEach(o => { if (o && o.plat && !(o.plat === 'box' && o.w * o.d > 9e4)) { const m = platPath(o).match(/-?\d+(\.\d+)?/g) || []; if (o.plat === 'round' || (o.plat !== 'path' && o.plat !== 'poly' && o.plat !== 'box' && o.plat !== 'hex')) { const c = o.xy ? xy(o.xy) : o.at ? P(o.at[0], o.at[1]) : [0, 0]; r = Math.max(r, Math.abs(c[0]) + (o.r || 20), Math.abs(c[1]) + (o.r || 20)); } else m.forEach(v => { r = Math.max(r, Math.abs(+v)); }); } }); r = r || 100; }
    Object.values(S.pawns).forEach(a => a.forEach(q => { r = Math.max(r, Math.min(150, Math.max(Math.abs(q[0]), Math.abs(q[1])) + 6)); }));
    S.units.forEach(u => { if (u.o.m) return; u.pos.forEach((q, k) => { if (vis(u.o, k) && !u.gone[k]) r = Math.max(r, Math.min(138, Math.max(Math.abs(q[0]), Math.abs(q[1])) + 8)); }); });
    return (S.R = Math.min(175, r) + 10);
  }
  function frame(items, k, prev, me) {
    const S = state(items), id = 'js' + (UID++), R = viewR(S), u = R / 112; k = Math.max(0, Math.min(S.n, k)); prev = Math.max(0, Math.min(k, prev == null ? k - 1 : prev));
    if (me && !S.pawns[me]) me = null;
    const tr = 8.9 * u, P0 = {}, Q0 = {}; Object.keys(S.pawns).forEach(r => { P0[r] = S.pawns[r][k]; Q0[r] = S.pawns[r][prev]; });
    const PX = spread(P0, tr * 1.82, me, R - tr), QX = spread(Q0, tr * 1.1, me, R - 4);
    const upos = b => { const x = S.unitBy(b); return x ? x.pos[k] : null; };
    const AR = S.arAt(k), none = AR && AR.arena === 'none', plats = items.filter(o => o && o.plat && !o.only3d && vis(o, k));
    const floor = none ? '' : AR && AR.arena !== 'circle' && AR.arena !== 'round' ? 'M' + S.arPts(AR).map(q => q.map(f1).join(' ')).join('L') + 'Z' : zonePath({ z: 'c', r: (AR && AR.r) || 100 }, [0, 0]);
    const plat = plats.map(platPath).join('');
    let s = `<svg viewBox="${f1(-R)} ${f1(-R)} ${f1(R * 2)} ${f1(R * 2)}" role="img" aria-label="${E((S.seq[k - 1] || {}).s || '')}"><defs>${Object.keys(RC).map(c => `<marker id="${id}${c}" viewBox="0 0 10 10" refX="6.5" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${RC[c]}"/></marker>`).join('')}<marker id="${id}a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><clipPath id="${id}c"><path d="${floor + plat}"/></clipPath></defs>`;
    if (floor) s += `<path class="fl" d="${floor}" stroke-width="${f1(1.6 * u)}"/>`;
    if (!none && !(AR && AR.pts)) { const w = AR && AR.w ? AR.w : 100, h = AR && AR.h ? AR.h : 100; if (!(AR && AR.rot)) s += `<path class="gr" d="M0 ${-h}V${h}M${-w} 0H${w}" stroke-width="${f1(u)}"/>`; }
    plats.forEach(o => { s += `<path class="pt" d="${platPath(o)}" stroke-width="${f1(u)}"/>`; });
    // 바닥 징
    S.units.filter(x => x.o.m && vis(x.o, k)).forEach(x => { const q = x.pos[k], m = String(x.o.m), c = WM[m] || '#8a8698', r = 7.6 * u; s += (/^[1-4]$/.test(m) ? `<rect x="${f1(q[0] - r)}" y="${f1(q[1] - r)}" width="${f1(r * 2)}" height="${f1(r * 2)}" rx="${f1(2.4 * u)}"` : `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r * 1.06)}"`) + ` fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".5" stroke-width="${f1(1.3 * u)}"/><text x="${f1(q[0])}" y="${f1(q[1] + 3 * u)}" text-anchor="middle" font-size="${f1(8.4 * u)}" font-weight="700" fill="${c}" fill-opacity=".75">${E(m)}</text>`; });
    // 장판: 같은 종류는 한 번에 칠함 (겹쳐도 진해지지 않음)
    const Z = items.filter(o => o && o.z && !o.only3d && vis(o, k) && (sqOf(o) || o.env || o.gq == null)), B = {};
    const zpos = o => (typeof o.on === 'string' ? P0[o.on] || upos(o.on) : typeof o.chase === 'string' ? P0[o.chase] || upos(o.chase) : null) || (o.xy || o.at ? S.at(o) : null);
    const aimed = o => { if (o.aim == null) return o; const q = P0[o.aim] || upos(o.aim), a = o.z === 'band' ? zpos(o) || xy(o.a) : zpos(o) || [0, 0]; if (!q || hyp(a, q) < 1) return o; if (o.z === 'cone') return Object.assign({}, o, { dir: Math.atan2(q[0] - a[0], -(q[1] - a[1])) * 180 / Math.PI }); if (o.z === 'band') { const a0 = xy(o.a), L = hyp(a0, xy(o.b)), d = hyp(a, q); return Object.assign({}, o, { a: a, b: [a[0] + (q[0] - a[0]) / d * L, a[1] + (q[1] - a[1]) / d * L], on: undefined }); } return o; };
    // 얇은 띠(벽 · 전장 끝 · 바닥 무늬)는 선처럼 한 번만 칠함
    const flo = o => !sqOf(o) && o.gq == null && o.k && o.k !== 'bad' && o.k !== 'warn'; let ths = '';
    Z.forEach(o => { if (o.only3d || !thin(o)) return; const d = zonePath(o, o.z === 'donut' ? zpos(o) : null), q = o.k === 'shade' || o.k === 'lit'; if (d) ths += `<path d="${d}" fill="${q ? '#8f89a3' : o.k === 'bad' || !o.k ? ZK.bad[0] : E(o.c || ZK[o.k] && ZK[o.k][0] || '#8f89a3')}" fill-rule="evenodd" opacity="${q ? .28 : .6}"${o.clip ? ` clip-path="url(#${id}c)"` : ''}/>`; });
    // 색 맞추기 기믹: 모양 · 크기가 같은데 색이 다른 장판이 같이 깔리면 그 색으로 칠함 (나머지는 종류 색 그대로)
    const ck = o => [o.k || 'bad', o.z, o.r || o.r2 || o.w, o.len].join(), cols = {}; Z.forEach(o => { if (o.c && !o.env && sqOf(o)) (cols[ck(o)] = cols[ck(o)] || new Set()).add(o.c); });
    Z.forEach(o0 => { if (o0.z === 'arrow' || o0.z === 'shadow' || thin(o0)) return; const o = aimed(o0), fl = flo(o0), kd = ZK[o.k] ? o.k : 'bad', col = o.c && (fl || (!o.env && cols[ck(o)] && cols[ck(o)].size > 1)) ? o.c : '', dim = me && typeof o.on === 'string' && P0[o.on] && o.on !== me && !(o.k === 'buf') ? 1 : 0;
      const key = kd + '|' + col + '|' + (o.clip ? 1 : 0) + '|' + dim + '|' + (fl ? 1 : 0); if (o.z === 'curve') { const q = o.pts.map(xy), g = i => q[Math.max(0, Math.min(q.length - 1, i))]; let d = `M${q[0].map(f1).join(' ')}`; for (let i = 0; i < q.length - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(f1).join(' ')}`; } (B[key] = B[key] || { d: '', w: '' }).w += `<path d="${d}" fill="none" stroke="${col || ZK[kd][0]}" stroke-width="${o.w || 20}"/>`; return; }
      const d = zonePath(o, o.z === 'band' ? (typeof o.on === 'string' ? zpos(o) : null) : zpos(o)); if (d) (B[key] = B[key] || { d: '', w: '' }).d += d; (B[key] || {}).fall = (B[key] || {}).fall || o.falloff; });
    const ORD = ['shade', 'lit', 'safe', 'buf', 'warn', 'bad'];
    let zs = ''; Object.keys(B).sort((a, b) => ORD.indexOf(a.split('|')[0]) - ORD.indexOf(b.split('|')[0])).forEach(key => { const [kd, col, cl, dim, fl] = key.split('|'), D = ZK[kd], b = B[key], one = b.d ? b.d.split(/(?<=[zZ])(?=M)/) : [];
      // 도넛은 안쪽 고리를 짝으로 묶어야 구멍이 뚫림 → 조각(원 두 개)째로 칠함
      zs += `<g${cl === '1' ? ` clip-path="url(#${id}c)"` : ''}${dim === '1' ? ' opacity=".4"' : ''}><g opacity="${kd === 'shade' ? .3 : kd === 'bad' ? .2 : .17}">${pieces(Z, one, b.d).map(d => `<path d="${d}" fill="${col || D[0]}" fill-rule="evenodd"/>`).join('')}${b.w}</g>${kd === 'shade' || kd === 'lit' || fl === '1' || !b.d ? '' : `<path d="${b.d}" fill="none" stroke="${D[1]}" stroke-width="${f1(1.7 * u)}"${D[2] ? ` stroke-dasharray="${D[2].split(' ').map(v => f1(v * u)).join(' ')}"` : ''}/>`}</g>`; });
    s += ths + zs;
    const ln = (q, c, w, x) => `<path d="M${q.map(p => p.map(f1).join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${f1(w * u)}" ${x || ''}/>`;
    items.forEach(o => { if (!o || o.only3d || !vis(o, k)) return;
      if (o.z === 'arrow') s += ln([xy(o.a), xy(o.b)], o.c || '#d0831a', 2.6, `stroke-opacity=".8" stroke-linecap="round" marker-end="url(#${id}a)"`);
      else if (o.ring) { const q = xy(o.ring); s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${o.r || 7}" fill="none" stroke="#3d8fe0" stroke-width="${f1(1.8 * u)}"/>`; }
      else if (o.te) { let T = o.teP || []; Object.entries(typeof o.pass === 'object' && o.pass || {}).sort((a, b) => a[0] - b[0]).forEach(([q, v]) => { if (+q > 0 && +q <= k) { const e = Array.isArray(v) ? v : [null, v]; T = [e[0] != null ? e[0] : T[0], e[1] != null ? e[1] : T[1]]; } }); const q = [0, 1].map(i => PX[T[i]] || upos(T[i]) || xy(o.te[i])); const mine = !me || T.includes(me) || !T.some(r => P0[r]); s += ln(q, o.c || '#27a35a', 2, `stroke-dasharray="${f1(5 * u)} ${f1(3 * u)}"${mine ? '' : ' opacity=".25"'}`); }
      else if (o.ar) s += ln(o.ar.map(xy), o.c || '#4a4658', 1.9, `marker-end="url(#${id}a)"${o.dash ? ` stroke-dasharray="${f1(4 * u)} ${f1(3 * u)}"` : ''}`);
      else if (o.arc) { const a = P(o.arc.a1, o.arc.r), b = P(o.arc.a2, o.arc.r); s += `<path d="M${a.map(f1).join(' ')}A${o.arc.r} ${o.arc.r} 0 ${Math.abs(o.arc.a2 - o.arc.a1) > 180 ? 1 : 0} ${o.arc.a2 > o.arc.a1 ? 1 : 0} ${b.map(f1).join(' ')}" fill="none" stroke="${o.c || '#4a4658'}" stroke-width="${f1(1.9 * u)}" marker-end="url(#${id}a)"/>`; } });
    // 보스 · 쫄 · 물건
    const F = S.seq[k - 1] || {}, lab = []; let mainFace = null;
    for (let j = k; j > 0 && mainFace == null; j--) if (S.seq[j - 1].face != null) mainFace = S.seq[j - 1].face;
    S.units.filter(x => !x.o.m && !x.o.only3d && vis(x.o, k) && !x.gone[k]).sort((a, b) => (b.o.r || 11) - (a.o.r || 11)).forEach(x => { const o = x.o, q = x.pos[k], obj = o.sh === 'd', r = Math.max(2.6 * u, Math.min(o.r || (obj ? 5 : 11), 26 * u)), c = o.c || '#5c586b', nm = String(o.b || '').replace(/#\d+$/, ''), big = nm && o.b === S.boss;
      s += `<g${x.down[k] ? ' opacity=".35"' : ''}>`;
      if (obj) s += `<path d="M${f1(q[0])} ${f1(q[1] - r * 1.3)}L${f1(q[0] + r * 1.3)} ${f1(q[1])}L${f1(q[0])} ${f1(q[1] + r * 1.3)}L${f1(q[0] - r * 1.3)} ${f1(q[1])}Z" fill="${E(c)}" stroke="#fff" stroke-width="${f1(1.3 * u)}"/>`;
      else { let fa = null; if (big) { const t = mainFace != null && typeof mainFace !== 'object' ? mainFace : mainFace == null ? F.aggro || S.aggro : null; if (typeof t === 'number') fa = t; else if (t) { const p = P0[t] || upos(t); if (p && hyp(p, q) > 3) fa = Math.atan2(p[0] - q[0], -(p[1] - q[1])) * 180 / Math.PI; } }
        if (fa != null) { const a = P(fa, r + 6.5 * u), b = P(fa - 24, r + .6 * u), d = P(fa + 24, r + .6 * u); s += `<path d="M${f1(q[0] + a[0])} ${f1(q[1] + a[1])}L${f1(q[0] + b[0])} ${f1(q[1] + b[1])}L${f1(q[0] + d[0])} ${f1(q[1] + d[1])}Z" fill="${E(c)}"/>`; }
        s += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(r)}" fill="${E(c)}" stroke="#fff" stroke-width="${f1(1.6 * u)}"/>`;
        if (r > 7 * u) s += `<path d="M${f1(q[0] - r * .32)} ${f1(q[1] - r * .18)}v${f1(r * .32)}M${f1(q[0] + r * .32)} ${f1(q[1] - r * .18)}v${f1(r * .32)}" stroke="#fff" stroke-width="${f1(r * .17)}" stroke-linecap="round"/>`; }
      s += '</g>'; if (nm && !o.nl) lab.push([nm, q, o.up ? -r - 4 * u : r + 9 * u, big]); });
    // 걸은 길: 앞 그림 자리 → 지금 자리
    let tl = ''; Object.keys(P0).forEach(r => { let w = []; for (let j = prev + 1; j <= k; j++) { const v = (S.via[j] || {})[r]; if (v) w.push(...v); } const a = QX[r], e = PX[r]; if (!w.length || (hyp(Q0[r], P0[r]) < 3 && w.length < 2)) return; const pts = [a, ...w.slice(0, -1), e], b = pts[pts.length - 2], L = hyp(b, e); if (L < tr * 1.35 && pts.length < 3) return;
      const t = L > tr + 3 * u ? (L - tr - 2.6 * u) / L : .2, end = [b[0] + (e[0] - b[0]) * t, b[1] + (e[1] - b[1]) * t], c = r[0], push = S.kbs[k] && S.kbs[k][r]; tl += `<g${me && r !== me ? ' opacity=".16"' : ''}><circle cx="${f1(a[0])}" cy="${f1(a[1])}" r="${f1(tr * .48)}" fill="${RC[c]}" fill-opacity=".2" stroke="${RC[c]}" stroke-opacity=".5" stroke-width="${f1(u)}"/>${ln([...pts.slice(0, -1), end], RC[c], r === me ? 2.6 : 1.8, `stroke-opacity=".75" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#${id}${c})" stroke-dasharray="${push ? `${f1(6 * u)} ${f1(4 * u)}` : `${f1(.6 * u)} ${f1(3.9 * u)}`}"`)}</g>`; });
    s += tl;
    // 머리 위 징
    const mk = F.mk, MR = !mk ? [] : Array.isArray(mk) ? mk : typeof mk === 'object' ? Object.keys(mk) : [mk], mkn = r => (mk && !Array.isArray(mk) && typeof mk === 'object' && (typeof mk[r] === 'number' || /^\d$/.test(mk[r])) ? mk[r] : ''), mc = r => { const m = F.mkc; const c = m && typeof m === 'object' ? m[r] || m['*'] : m; return /^#|^rgb|^hsl/.test(c || '') ? c : '#e0a030'; };
    RN.filter(r => PX[r] && r !== me).concat(me ? [me] : []).forEach(r => { const q = PX[r], c = RC[r[0]], mine = r === me, rr = mine ? tr * 1.3 : tr;
      s += `<g data-r="${r}"${me && !mine ? ' opacity=".3"' : ''}>${MR.includes(r) ? `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(rr + 2.9 * u)}" fill="none" stroke="${E(mc(r))}" stroke-width="${f1(2.3 * u)}"/>` : mine ? `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(rr + 3.4 * u)}" fill="none" stroke="${c}" stroke-width="${f1(1.8 * u)}" stroke-opacity=".35"/>` : ''}<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(rr)}" fill="${c}" stroke="#fff" stroke-width="${f1(1.4 * u)}"/><text x="${f1(q[0])}" y="${f1(q[1] + rr * .37)}" text-anchor="middle" font-size="${f1(rr * 1.04)}" font-weight="800" fill="#fff">${r}</text>${mkn(r) !== '' ? `<circle cx="${f1(q[0] + rr * .95)}" cy="${f1(q[1] - rr * .95)}" r="${f1(rr * .62)}" fill="#fff" stroke="${E(mc(r))}" stroke-width="${f1(1.4 * u)}"/><text x="${f1(q[0] + rr * .95)}" y="${f1(q[1] - rr * .69)}" text-anchor="middle" font-size="${f1(rr * .82)}" font-weight="800" fill="#16151a">${E(mkn(r))}</text>` : ''}</g>`; });
    const tx = (t, x, y, f, c) => `<text class="lb" x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-size="${f1(f * u)}" stroke-width="${f1(2.8 * u)}"${c ? ` style="fill:${E(c)}"` : ''}>${E(t)}</text>`;
    // 이름표: 사람 · 다른 이름과 겹치면 위로 옮기고, 그래도 겹치면 작은 것은 뺌
    const put = [], box = (t, x, y, f) => { const w = t.length * f * u * .92; return [x - w / 2, y - f * u * .85, x + w / 2, y + f * u * .2]; }, hit = b => put.some(c => b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1]) || Object.keys(PX).some(r => { const q = PX[r]; return q[0] + tr * .8 > b[0] && q[0] - tr * .8 < b[2] && q[1] + tr * .8 > b[1] && q[1] - tr * .8 < b[3]; });
    lab.sort((a, b) => b[3] - a[3]).forEach(([t, q, dy, big]) => { const f = big ? 9.4 : 8, hw = t.length * f * u * .46, lim = R - hw - 2, D = Math.abs(dy), c = [[0, dy], [0, 6 * u - dy], [D + hw, 3 * u], [-D - hw, 3 * u], [0, D + 11 * u], [0, -D - 5 * u], [D + hw, 14 * u], [-D - hw, 14 * u], [D + hw, -9 * u], [-D - hw, -9 * u]].map(v => [Math.max(-lim, Math.min(lim, q[0] + v[0])), Math.max(-R + f * u, Math.min(R - 3 * u, q[1] + v[1]))]); const g = c.find(v => !hit(box(t, v[0], v[1], f))) || (big ? c[1] : null); if (!g) return; put.push(box(t, g[0], g[1], f)); s += tx(t, g[0], g[1], f); });
    items.forEach(o => { if (o && o.t && !o.z && !o.only3d && vis(o, k)) { const f = Math.min(9, o.fs || 8.4), q = S.at(o), lim = R - String(o.t).length * f * u * .46 - 2; s += tx(o.t, lim > 0 ? Math.max(-lim, Math.min(lim, q[0])) : 0, Math.max(-R + f * u, Math.min(R - 3 * u, q[1])), Math.min(9, o.fs || 8.4), /^#/.test(o.c || '') ? o.c : ''); } });
    return s + '</svg>';
  }
  // 겹쳐 칠할 조각: 도넛(원 두 개)은 한 조각으로 묶음
  function pieces(Z, one, all) { if (!all) return []; const out = []; for (let i = 0; i < one.length; i++) { const a = /^M(-?[\d.]+) (-?[\d.]+)a([\d.]+) /.exec(one[i]), b = one[i + 1] && /^M(-?[\d.]+) (-?[\d.]+)a([\d.]+) /.exec(one[i + 1]);
    if (a && b && +b[3] < +a[3] && Math.abs((+a[1] + +a[3]) - (+b[1] + +b[3])) < .25 && a[2] === b[2] && Z.some(o => o.z === 'donut' && Math.abs(o.r2 - a[3]) < .01 && Math.abs(o.r1 - b[3]) < .01)) { out.push(one[i] + one[i + 1]); i++; } else out.push(one[i]); } return out; }
  // 그 카드에 나오는 장판 종류 (그림 아래 색 설명)
  const kinds = items => { const S = state(items), K = new Set(); items.forEach(o => { if (o && o.z && o.z !== 'arrow' && o.z !== 'shadow' && !o.env && !o.only3d && !thin(o) && (sqOf(o) || (o.gq == null && (o.k === 'bad' || o.k === 'warn')))) K.add(ZK[o.k] ? o.k : 'bad'); }); return ['bad', 'warn', 'buf', 'safe'].filter(k => K.has(k)).map(k => [k, ZK[k][3]]); };

  /* ---------- 내 자리 ---------- */
  let seat = ''; try { seat = localStorage.getItem(KEY) || ''; } catch (e) {}
  if (!RN.includes(seat)) seat = '';
  function setSeat(r) { seat = seat === r ? '' : r; try { seat ? localStorage.setItem(KEY, seat) : localStorage.removeItem(KEY); } catch (e) {} redraw(); document.querySelectorAll('jam-seat').forEach(e => e.paint()); }

  /* ---------- 화면에 붙는 칸 ---------- */
  const css = `
.post-body.jsc{display:block}
.jsc-top{display:flex;align-items:center;flex-wrap:wrap;gap:8px 26px;margin:14px 0 0}
.jsc-top .npt{margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 20px;font-size:14.5px;flex:1 1 340px}
.jsc-b3{all:unset;flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;padding:1.5px 16px 0;box-sizing:border-box;border-radius:999px;border:1.5px solid color-mix(in srgb,var(--ink,#16151a) 28%,transparent);font-size:14px;font-weight:700;line-height:33px;white-space:nowrap;cursor:pointer}.jsc-b3:hover{background:color-mix(in srgb,var(--ink,#16151a) 7%,transparent)}.jsc-b3:focus-visible{outline:2px solid var(--ink,#16151a);outline-offset:2px}.jsc-b3 svg{width:16px;height:16px;margin-top:-1.5px}
jam-seat{display:flex;align-items:center;flex-wrap:wrap;gap:6px;flex:none}
jam-seat>span{font-size:13.5px;font-weight:700;margin-right:3px;white-space:nowrap}
jam-seat button{border:0;min-width:38px;height:32px;padding:1.5px 0 0;border-radius:9px;background:var(--bg,#f6f5f8);color:var(--sub,#6c6975);font-family:inherit;font-size:13.5px;font-weight:700;line-height:30.5px;cursor:pointer;white-space:nowrap;text-align:center;box-sizing:border-box}
jam-seat button:hover{color:var(--ink,#16151a)}
jam-seat button[aria-pressed=true]{background:var(--c);color:#fff}
jam-seat button:focus-visible{outline:2px solid var(--ink,#16151a);outline-offset:2px}
.jsc .jam-fx{margin-top:14px!important}
.jsc-me{margin:12px 0 0;font-size:15px;font-weight:600;line-height:1.5;word-break:keep-all}
.jsc-me b{display:inline-block;min-width:34px;height:24px;line-height:22.5px;padding-top:1.5px;box-sizing:border-box;border-radius:7px;color:#fff;text-align:center;font-size:13px;margin-right:9px}
.jsc-me em{font-style:normal;color:var(--warn,#c0392b);margin-left:12px}
.jsc .jsc-g{margin:16px 0 0!important;padding:0!important;display:grid;grid-template-columns:repeat(auto-fill,minmax(max(270px,calc((100% - (var(--n) - 1)*14px)/var(--n))),1fr));gap:14px!important;max-width:calc(var(--n)*500px);align-content:start}
.jsc .jsc-p{background:var(--bg,#f6f5f8);border-radius:16px;padding:12px 14px 14px;min-width:0;display:block}
.jsc .jsc-p>.t{display:flex;align-items:center;gap:9px;margin-bottom:8px;min-height:30px}
.jsc .jsc-p>.t i{font-style:normal;flex:none;min-width:28px;height:28px;padding:1.5px 7px 0;box-sizing:border-box;border-radius:14px;background:var(--ink,#16151a);color:var(--bg,#fff);font-weight:800;font-size:14px;line-height:26.5px;text-align:center;white-space:nowrap}
.jsc .jsc-p>.t b{font-size:17px;font-weight:700;line-height:1.3;word-break:keep-all}
.jsc .jsc-p ol{list-style:none;margin:0!important;padding:0!important;font-size:14.5px;line-height:1.6}.jsc .jsc-p li[data-why]{display:block;margin-top:12px}
.jsc .jsc-p li[data-why]::marker{content:none!important}
.jsc .jsc-p li.has-why>div:first-child::after{content:'왜?';display:inline-block;margin-left:7px;padding:1.5px 8px 0;height:21px;line-height:19.5px;box-sizing:border-box;border-radius:7px;background:#f6d873;color:#4a3800;font-size:12px;font-weight:700;vertical-align:1px;white-space:nowrap}
jam-scene{display:block;aspect-ratio:1;border-radius:10px;overflow:hidden}
jam-scene svg{display:block;width:100%;height:100%;font-family:inherit}
jam-scene .fl{fill:#fff;fill:color-mix(in srgb,var(--bg,#f6f5f8) 35%,#fff);stroke:#c9c4d4}
jam-scene .gr{stroke:#e4e0ec;fill:none}
jam-scene .pt{fill:#fff;stroke:#bdb8ca}
jam-scene .lb{font-weight:700;fill:#2a2733;stroke:#fff;stroke-opacity:.9;paint-order:stroke;stroke-linejoin:round}
jam-scene [data-r]{cursor:pointer}
.jsc-lg{display:flex;flex-wrap:wrap;gap:6px 18px;margin:12px 2px 0;font-size:13px;color:var(--sub,#6c6975)}
.jsc-lg span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.jsc-lg i{width:12px;height:12px;border-radius:50%;box-sizing:border-box;border:2px solid #cf3a2c;background:rgba(226,64,52,.2)}
.jsc-lg .warn{border:2px dashed #d0831a;background:rgba(240,160,40,.17)}.jsc-lg .buf{border-color:#2b7fd0;background:rgba(47,140,220,.18)}.jsc-lg .safe{border-color:#1f8c49;background:rgba(40,170,90,.18)}
.jsc-lg .mv{width:24px;height:0;border:0;border-top:2.4px dotted #6c6975;border-radius:0;background:none}
@media(max-width:760px){
.jsc .jsc-g{display:flex;max-width:none;overflow-x:auto;gap:10px!important;scroll-snap-type:x proximity;margin:14px -8px 0!important;padding:0 8px 6px!important;scrollbar-width:thin;overscroll-behavior-x:contain}
.jsc .jsc-p{flex:0 0 min(86%,420px);scroll-snap-align:center}.jsc .jsc-p:only-child{flex-basis:100%}
jam-seat{flex:1 1 100%;gap:4px;flex-wrap:nowrap}jam-seat>span{font-size:13px;margin-right:2px}jam-seat button{flex:1 1 0;min-width:0;height:36px;line-height:34.5px}
.jsc-top .npt{flex-basis:100%;display:grid}}
`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  const REG = () => window.__arena || [];
  const live = new Set();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); e.target.draw(); } }), { rootMargin: '900px 600px' }) : null;
  function redraw() { live.forEach(e => { if (!e.ok) return; const r = e.getBoundingClientRect(); if (r.bottom > -900 && r.top < innerHeight + 900) e.draw(); else { e.ok = 0; if (io) io.observe(e); else e.draw(); } }); }
  class Scene extends HTMLElement {
    connectedCallback() { live.add(this); if (this.ok) return; if (io) io.observe(this); else this.draw(); }
    disconnectedCallback() { live.delete(this); if (io) io.unobserve(this); }
    draw() { const it = REG()[+this.getAttribute('i')]; if (!it) return; this.ok = 1; const p = this.getAttribute('p');
      try { this.innerHTML = frame(it, +this.getAttribute('s'), p == null || p === '' ? null : +p, seat); } catch (e) { this.innerHTML = ''; (window.__sceneErr = window.__sceneErr || []).push([this.getAttribute('i'), this.getAttribute('s'), e.message]); } }
  }
  class Seat extends HTMLElement {
    connectedCallback() { this.paint(); }
    paint() { const it = REG()[+this.getAttribute('i')]; if (!it) return; const has = RN.filter(r => it.some(o => o && o.p === r)); this.hidden = has.length < 2; if (this.hidden) return;
      const h = '<span>내 자리</span>' + has.map(r => `<button type="button" data-seat="${r}" aria-pressed="${r === seat}" style="--c:${RC[r[0]]}">${r}</button>`).join(''); if (this._h !== h) { this._h = h; this.innerHTML = h; }
      const me = this.closest('article'), box = me && me.querySelector('.jsc-me'); if (box) { const R = seat && has.includes(seat) && window.JamScene.todo ? window.JamScene.todo(box.dataset.k, seat) : null; box.hidden = !R; if (R) box.innerHTML = `<b style="background:${RC[seat[0]]}">${seat}</b>${E(R[0])}${R[1] ? `<em>${E(R[1])}</em>` : ''}`; } }
  }
  if (!customElements.get('jam-scene')) { customElements.define('jam-scene', Scene); customElements.define('jam-seat', Seat); }
  document.addEventListener('click', e => { const t = e.target.closest && (e.target.closest('jam-seat [data-seat]') || e.target.closest('jam-scene [data-r]')); if (!t) return; e.stopPropagation(); setSeat(t.dataset.seat || t.dataset.r); }, true);

  // 글 줄을 장면마다 묶음: [{ n:'3', s:장면 번호, p:앞 그림 장면, t:장면 이름, i:[줄 번호] }]
  function group(c) {
    const q = (c.d || []).find(o => o && o.seq), seq = (q && q.seq) || [], L = (c.steps || []).length, m = c.seqMap || [], G = [];
    for (let i = 0; i < L; i++) { const s = m[i] != null ? m[i] : Math.min(i + 1, seq.length), g = G[G.length - 1]; if (g && g.s === s) { g.i.push(i); g.n += '·' + (i + 1); } else G.push({ n: String(i + 1), s, p: g ? g.s : 0, t: String((seq[s - 1] || {}).s || '').replace(/<[^>]+>/g, ''), i: [i] }); }
    return G;
  }
  // 한 줄에 몇 장: 여섯 장까지는 한 줄, 넘으면 고르게 나눔
  const cols = n => (n <= 6 ? n : n <= 12 ? Math.ceil(n / 2) : Math.ceil(n / 3));
  // 고른 자리의 할 일 [글, 주의] — 카드의 「역할별 할 일」에서 그 줄만
  const plain = t => String(t || '').replace(/<[^>]+>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
  function todo(key, r) { const U = window.JamNotes && window.JamNotes.all ? window.JamNotes.all() : window.UWU, [ph, ci] = String(key).split(':'), R = U && U.RL && U.RL[ph] && U.RL[ph][ci], x = R && R[RN.indexOf(r)]; return x && plain(x[0]).trim() ? [plain(x[0]), plain(x[1])] : null; }
  window.JamScene = { frame, state, group, cols, kinds, todo, refresh: () => { CACHE = new WeakMap(); redraw(); }, get seat() { return seat; } };
})();
