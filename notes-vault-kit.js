/* notes-vault-kit.js — 보물지도(보물고) 공략 공통 도구 · window.JamVA
 * notes-vault-*.js 가 함께 씀 (notes-hw.js 다음, 보물고 공략보다 먼저 받음). 화면에 보이는 것은 만들지 않음.
 *
 * 카드 하나 = card({ h, cast, cap, u:[처음부터 있는 유닛], start, b:[장면 …], kp, sw, more, walkIn })
 * 장면 하나 = 글 한 줄 = { t:'[칩] 머리: 설명', s, cast, by, w:[예고 장판], x:[터지는 장판], ok:[안전 표시], add:[이 장면에 나오는 것], out:['이 장면에 사라지는 이름'],
 *                        go:{ 롤: 자리 }, home:1(제자리로), after:1(터진 뒤 움직임), all:'이름'(모두 그 적을 공격), 그 밖은 3D 장면(seq) 항목 그대로 }
 *   - w 는 그 장면에만, x 는 그 장면에 번쩍. 장판에 till:n 을 주면 n 장면 뒤까지, till:'end' 면 카드 끝까지 남음.
 *   - 자리(go)를 적지 않은 사람도 장판 · 적의 몸 · 서로와 겹치면 가장 가까운 안전한 자리로 저절로 비킴 (여유 3칸 이상).
 * 좌표: 가운데 [0,0] · 북 = -y · 100칸 = 20m → 1m = 5칸. 장판 크기는 게임 데이터의 m 값 그대로 넣음. */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const U = 5, RN = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], rad = a => a * Math.PI / 180, R1 = v => Math.round(v * 10) / 10;
  const P = (deg, d, o = [0, 0]) => [R1(o[0] + Math.sin(rad(deg)) * d), R1(o[1] - Math.cos(rad(deg)) * d)];
  const RED = '#d24545', GOLD = '#e0b030', PURP = '#9a50d8', STACK = '#e0a040', GREEN = '#3f9f6a', BLUE = '#4a90e0', ORNG = '#e08030';

  // ── 장판 (크기는 m) · 자리를 null 로 두면 그 장면 시전자(by)의 자리 ──
  const S = {
    C: (xy, m, o) => Object.assign({ z: 'c', xy, r: m * U }, o),                                         // 원
    D: (xy, m1, m2, o) => Object.assign({ z: 'donut', xy, r1: m1 * U, r2: m2 * U, clip: 1 }, o),         // 도넛
    F: (xy, dir, w, m, o) => Object.assign({ z: 'cone', xy, dir, w, len: Math.min(m * U, 230), clip: 1 }, o), // 부채꼴
    L: (xy, dir, m, w, o) => Object.assign({ z: 'band', _l: [xy, dir, m * U], w: w * U, clip: 1 }, o),   // 앞으로 뻗는 직선
    B: (a, b, w, o) => Object.assign({ z: 'band', a, b, w: w * U, clip: 1 }, o),                         // 두 점을 잇는 직선 띠
    X: (xy, rot, arm, w, o) => [0, 90].map(d => Object.assign({ z: 'band', _x: [xy, rot + d, arm * U], w: w * U, clip: 1 }, o)), // 십자
    T: (pts, o) => Object.assign({ z: 'poly', pts, clip: 1 }, o),                                        // 세모 · 네모
    ON: (roles, m, o) => [].concat(roles).map(r => Object.assign({ z: 'c', xy: [0, 0], r: m * U, on: r }, o)) // 사람을 따라다니는 원
  };
  const flat = L => (L || []).reduce((a, x) => a.concat(Array.isArray(x) ? flat(x) : [x]), []);

  // ── 겹침 셈 ──
  const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  const hit = (z, p, m) => { // 사람 p 가 장판 z 에서 m 칸 안쪽인지
    if (z.z === 'c') return Math.hypot(p[0] - z.xy[0], p[1] - z.xy[1]) < z.r + m;
    if (z.z === 'donut') { const d = Math.hypot(p[0] - z.xy[0], p[1] - z.xy[1]); return d > z.r1 - m && d < z.r2 + m; }
    if (z.z === 'cone') { const dx = p[0] - z.xy[0], dy = p[1] - z.xy[1], d = Math.hypot(dx, dy); if (d > z.len + m) return false; if (d < m) return true; let a = Math.abs(((Math.atan2(dx, -dy) * 180 / Math.PI - z.dir) % 360 + 540) % 360 - 180) - z.w / 2; return a <= 0 || (a < 90 && d * Math.sin(rad(a)) < m); }
    if (z.z === 'band') { const dx = z.b[0] - z.a[0], dy = z.b[1] - z.a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, qx = p[0] - z.a[0], qy = p[1] - z.a[1], t = qx * ux + qy * uy, s = Math.abs(qx * uy - qy * ux); return t > -m && t < L + m && s < z.w / 2 + m; }
    if (z.z === 'poly') { let c = false, n = 1e9; const V = z.pts; V.forEach((a, i) => { const b = V[(i + 1) % V.length]; n = Math.min(n, seg(p, a, b)); if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c || n < m; }
    return false;
  };
  const inside = (p, ar) => ar && ar.arena === 'rect' ? Math.abs(p[0]) <= ar.w - 8 && Math.abs(p[1]) <= ar.h - 8 : Math.hypot(p[0], p[1]) <= 90;

  // 보스를 보고 서는 기본 자리 (북쪽 T1 이 보스를 돌려 잡음 → 나머지는 옆 · 뒤)
  const HOME = { T1: [0, -34], T2: [30, -20], H1: [-28, 52], H2: [28, 52], D1: [-30, 16], D2: [30, 16], D3: [-52, 34], D4: [52, 34] };
  const ENTRY = { T1: [0, 62], T2: [12, 66], H1: [-10, 80], H2: [10, 80], D1: [-12, 66], D2: [-22, 74], D3: [-4, 72], D4: [22, 74] };
  const SPREAD = { T1: [0, -22], T2: P(26, 82), D2: P(77, 82), H2: P(129, 82), D4: P(180, 82), H1: P(231, 82), D1: P(283, 82), D3: P(334, 82) }; // 6m 원 여덟 개가 서로 안 겹치는 자리
  const RING = (d, order = ['T1', 'T2', 'D2', 'H2', 'D4', 'H1', 'D1', 'D3'], from = 0) => Object.fromEntries(order.map((r, i) => [r, P(from + i * 45, d)])); // 둥글게 여덟 방향
  const last = v => Array.isArray(v) && Array.isArray(v[0]) ? v[v.length - 1] : v;

  const PROP = /^(보물상자|큰 문|보물고 열쇠|전송 마법문양|꿈 오락기|마법 소환판|소환 마법진|깨진 보석)/; // 싸우는 적이 아닌 물건
  function card(c) {
    const ar = c.arena || null, d = ar ? [Object.assign({}, ar)] : [], N = c.b.length;
    const units = (c.u || []).map(o => Object.assign({}, o));
    c.b.forEach((b, i) => { flat(b.add).forEach(o => units.push(Object.assign({}, o, { sq: i + 1 }))); });
    c.b.forEach((b, i) => [].concat(b.out || []).forEach(n => { const o = units.find(u => (u.b || u.id) === n && !u.gq && (u.sq || 0) <= i + 1); if (o) o.gq = i + 1; }));
    const at = {}; units.forEach(o => { if (o.b && o.xy) at[o.b] = o.xy.slice(); });
    const cur = {}, start = c.start || HOME; RN.forEach(r => { cur[r] = start[r].slice(); });
    let hadFoe = true; const live = []; // [장판, 시작 장면, 끝 장면]
    const seq = c.b.map((b, i) => {
      const n = i + 1, f = {};
      Object.keys(b).forEach(k => { if (!['t', 'w', 'x', 'ok', 'add', 'out', 'go', 'home', 'after', 'all', 's', 'look'].includes(k)) f[k] = b[k]; });
      f.s = b.s || String(b.t).replace(/^\s*\[[^\]]*\]\s*/, '').split(':')[0];
      if (b.bm) Object.entries(b.bm).forEach(([k, v]) => { const q = last(v && v.to !== undefined ? v.to : v); if (Array.isArray(q)) at[k] = q.slice(); });
      const by = b.by || (c.u && c.u[0] && c.u[0].b), base = at[by] || [0, 0], face = {};
      const put = (L, k) => flat(L).forEach(z0 => { const z = Object.assign({}, z0), till = z.till, fx = z.fc; delete z.till; delete z.fc;
        if (z._l) { const [xy, dir, m] = z._l, a = xy || base; z.a = a; z.b = P(dir, m, a); if (!xy) face[by] = dir; delete z._l; }
        if (z._x) { const [xy, dir, m] = z._x, a = xy || base; z.a = P(dir + 180, m, a); z.b = P(dir, m, a); delete z._x; }
        if (z.xy === null) z.xy = base.slice();
        if (z.z === 'cone' && z0.xy === null) face[by] = z.dir; if (fx) face[fx] = z0._l ? z0._l[1] : z.dir;
        if (z.z === 'c' && !z.on && Math.hypot(z.xy[0], z.xy[1]) + z.r > 104) { z.z = 'donut'; z.r1 = 0.5; z.r2 = z.r; z.clip = 1; delete z.r; } // 바닥 밖으로 나가는 큰 원은 바닥에 맞춰 자름
        if (!z.k) z.k = k; if (z.on && !z.c) z.c = PURP; z.sq = n; const g = till === 'end' ? 0 : n + (till || 0); if (g) z.gq = Math.min(N, g);
        if (b.after && z.k === 'bad' && z.gq === n && z.til == null) z.til = 0.5; d.push(z); live.push([z, n, g || 99]); });
      put(b.w, 'warn'); put(b.x, 'bad'); put(b.ok, 'safe');
      Object.entries(b.look || {}).forEach(([k, v]) => { if (face[k] === undefined) face[k] = v; }); // 장판이 없는 장면에서 보는 쪽
      if (Object.keys(face).length && !b.face) f.face = face;
      // 이 장면이 끝날 때 피해야 할 것
      const hz = live.filter(([z, s, g]) => s <= n && n <= g && (z.k === 'bad' || z.k === 'warn') && !z.free && !(z.k === 'bad' && z.til && z.til <= 0.5 && g === n) && !(b.after && z.k === 'bad' && g === n)).map(x => x[0]);
      const body = units.filter(o => o.b && (o.sq || 0) <= n && !(o.gq && o.gq < n) && !o.pass).map(o => [at[o.b] || o.xy, (o.r || 8)]);
      const lead = hz.filter(z => z.on).map(z => z.on), order = RN.filter(r => lead.includes(r)).concat(RN.filter(r => !lead.includes(r))), done = [], mv = {}, nx = Object.assign({}, cur);
      if (!b.still) order.forEach(r => {
        const want = last((b.go && b.go[r]) || (b.home ? HOME[r] : cur[r])), fixed = b.go && b.go[r] && b.force;
        const bad = (p, gap, m) => !inside(p, ar) || hz.some(z => z.on ? (z.on === r ? done.some(o => Math.hypot(p[0] - nx[o][0], p[1] - nx[o][1]) < z.r + m) : done.includes(z.on) && Math.hypot(p[0] - nx[z.on][0], p[1] - nx[z.on][1]) < z.r + m) : z.aim !== r && hit(z, p, m)) || body.some(([q, R]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < R + 5) || done.some(o => Math.hypot(p[0] - nx[o][0], p[1] - nx[o][1]) < gap);
        let to = want;
        if (!fixed && bad(want, 9, 6)) { out: for (const [gap, m] of [[15, 9], [12, 7], [9, 6], [7, 4], [6, 3]]) for (let e = 3; e <= 200; e += 3) for (let k = 0; k < 24; k++) { const p = P(k * 15 + 180, e, want); if (!bad(p, gap, m)) { to = p; break out; } } }
        to = [R1(to[0]), R1(to[1])]; nx[r] = to; done.push(r);
        const from = cur[r]; if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 2) { nx[r] = from; return; }
        if (b.go && b.go[r] && b.go[r].to !== undefined) { mv[r] = b.go[r]; return; }
        // 적의 몸을 뚫지 않게 비켜 걷기
        const q = body.find(([o, R]) => R >= 9 && seg(o, from, to) < R + 2); let way = null;
        if (q) { const [o, R] = q, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1, sd = ((o[0] - from[0]) * -dy + (o[1] - from[1]) * dx) / L > 0 ? -1 : 1, w = [R1(o[0] - dy / L * sd * (R + 11)), R1(o[1] + dx / L * sd * (R + 11))]; if (inside(w, ar)) way = w; }
        mv[r] = way ? [way, to] : to;
      });
      if (Object.keys(mv).length) f.mv = mv; RN.forEach(r => { cur[r] = nx[r]; });
      if (b.kb || b.end) Object.assign(cur, b.end || {}); // 넉백 뒤 자리
      if (b.after) f.mvAfter = true; if (f.mk === undefined) f.mk = [];
      const foe = units.some(o => o.b && !PROP.test(o.b) && (o.sq || 0) <= n && !(o.gq && o.gq < n)); if (!b.aggro && foe !== hadFoe) f.aggro = foe ? 'T1' : 'none'; if (b.aggro || foe !== hadFoe) hadFoe = foe; // 싸울 적이 없는 장면에는 어그로 별을 끔
      if (b.all) f.tg = Object.fromEntries(RN.filter(r => r[0] !== 'H').map(r => [r, b.all]));
      return f; });
    units.forEach(o => { delete o.pass; delete o.id; });
    const out = { h: c.h, cast: c.cast, cap: c.cap, d: d.concat(units), start, steps: c.b.map(b => b.t), seq, seqMap: c.b.map((_, i) => i + 1), kp: c.kp };
    ['sw', 'fx', 'roles', 'more', 'tip'].forEach(k => { if (c[k]) out[k] = c[k]; }); if (c.walkIn !== undefined) out.walkIn = c.walkIn;
    return out;
  }

  // ── 어느 보물고나 같은 카드 ── (A = 전장 항목 또는 null)
  const COMMON = {
    // 과욕의 함정: 숫자 카드 맞히기 · chest = 상자 자리
    greed: (A, o = {}) => { const box = (i, xy) => ({ b: '보물상자' + (i ? '#' + (i + 1) : ''), xy, r: 9, c: GOLD, ...(i ? { nl: 1 } : {}) }), num = (n, x, id) => ({ plat: 'box', xy: [x, -58], w: 15, d: 20, h: 4, lb: '숫자 ' + n, c: '#2f5c8a', id, in: 'rise' });
      return card({ h: '과욕의 함정 = 다음 숫자가 큰지 작은지 맞히기 → 맞히면 보물이 늘고, 틀리면 그 상자의 보물을 모두 잃음', cast: '과욕의 함정', arena: A, start: o.start || ENTRY, walkIn: false,
        cap: '방 보물상자를 열 때 가끔 시작 → 1~9 숫자 카드의 다음 장이 큰 수인지 작은 수인지 고르기 → ' + (o.gain || '맞힐 때마다 처음 보물의 2배 · 3배 · 4배 · 5배(최대 4번)') + ' → 중간에 멈추면 그때까지의 보물을 받음',
        u: [box(0, [0, 0])],
        b: [
          { t: '[과욕의 함정] 시작: 보물상자를 열면 가끔 숫자 카드가 나타납니다. 고르는 사람은 지도 주인 한 명입니다(예: D1).', s: '숫자 카드 등장', add: [num(3, -40, 'n1')], go: { D1: [-22, -20], T1: [-30, 26], T2: [30, 26], D2: [-46, 40], D4: [46, 40], H1: [-16, 48], H2: [16, 48], D3: [0, 36] }, mk: ['D1'], mkc: GOLD },
          { t: '[큰 수 · 작은 수] 고르기: 카드가 3이면 남은 숫자는 큰 쪽이 많으니 「큰 수」를 고릅니다.', s: '큰 수 고르기', go: { D1: [-40, -36] }, mk: ['D1'], mkc: GOLD },
          { t: '[큰 수 · 작은 수] 맞힘: 다음 카드가 7이면 성공이고, 보물이 처음의 2배가 됩니다.', s: '맞힘 · 2배', add: [num(7, 0, 'n2'), box(1, [22, 0])], go: { D1: [-20, -30] }, mk: ['D1'], mkc: GREEN },
          { t: '[멈추기] 여기서 받기: 불안하면 멈추고 그때까지 늘어난 보물을 받습니다.', s: '멈출지 정하기', go: { D1: [-16, -14], D2: [-30, 24], D4: [44, 24] }, mk: ['D1'], mkc: GOLD },
          { t: '[큰 수 · 작은 수] 틀림: 7 다음에 「작은 수」를 골랐는데 9가 나오면 그 상자의 보물을 모두 잃습니다.', s: '틀림 · 모두 잃음', add: [num(9, 40, 'n3')], out: ['보물상자', '보물상자#2'], go: { D1: [20, -30] }, mk: ['D1'], mkc: RED }],
        sw: { 1: '숫자는 1부터 9까지라서 가운데인 5보다 작으면 큰 수가, 5보다 크면 작은 수가 나올 가능성이 더 큽니다. 같은 숫자가 나오면 보물은 그대로이고 다시 뽑습니다.' },
        kp: ['1~4면 「큰 수」', '6~9면 「작은 수」', '불안하면 멈추기'] }); },
    // 들어가기: 지도 상자 → 전송 마법문양 → 입장 · map = 제목에 쓸 지도 말
    enter: (A, o) => card({ h: `준비 · ${o.map} → 전송 마법문양으로 입장`, cast: '전송 마법문양', walkIn: false, arena: A, cap: o.cap,
      u: [{ b: '보물상자', xy: [0, 0], r: 9, c: GOLD }], start: { T1: [20, 14], T2: [30, 30], H1: [-14, 62], H2: [14, 62], D1: [-18, 38], D2: [-34, 46], D3: [44, 50], D4: [0, 44] },
      b: [
        { t: '[보물상자] 지도 상자 열기: 지도 주인(예: D1)이 표시된 곳에서 상자를 찾아 엽니다.', s: '지도 상자 열기', go: { D1: [-16, 16] }, mk: ['D1'], mkc: GOLD },
        { t: '[전송 마법문양] 나타남: 지도 적을 모두 잡은 뒤 마법문양이 뜨면 보물고로 갈 수 있습니다.', s: '마법문양 등장', out: ['보물상자'], add: [{ b: '전송 마법문양', xy: [0, -40], r: 12, c: '#70c0ff', pass: 1 }], go: { D1: [-22, 6], T1: [0, 14], T2: [22, 10] } },
        { t: '[전송 마법문양] 들어가기: 모두 마법문양 위에 모여 함께 들어갑니다. 오래 두면 사라지니 바로 들어갑니다.', s: '모두 들어가기', go: { T1: [0, -40], T2: [10, -34], H1: [-10, -26], H2: [10, -24], D1: [-10, -36], D2: [-20, -42], D3: [20, -44], D4: [0, -28] } }],
      sw: { 0: o.sw || '문을 고르고 상자를 여는 일은 지도 주인만 할 수 있습니다. 누구 지도인지 알아야 다음 방에서 헤매지 않습니다.' }, kp: ['지도 주인 확인', '마법문양이 뜨면 바로 입장'] }),
    // 문 고르기형 방의 흐름: foe = [방 적 이름, 색] · doors = 문 수(2 | 3) · cap = 뒤에 붙일 말
    rooms: (A, o) => { const [F, fc] = o.foe, n3 = o.doors === 3, dx = n3 ? [-60, 0, 60] : [-44, 44], NM = n3 ? '셋' : '둘', dr = dx.map((x, i) => ({ b: '큰 문' + (i ? '#' + (i + 1) : ''), xy: [x, n3 && !x ? -84 : -72], r: 13, c: '#3a90a0', ...(i ? { nl: 1 } : {}) })), L = dx[0];
      return card({ h: `방의 흐름 = 상자 열기 → 적 처치 → 보물고 열쇠 → 문 ${NM} 가운데 하나 고르기`, cast: '함정 발동', arena: A, walkIn: false, start: ENTRY,
        cap: '방마다 같은 순서 → 상자를 열면 함정이 작동해 적이 나옴 → 모두 잡으면 상자에서 보상과 「보물고 열쇠」 → 열쇠로 문 하나만 열기 → 맞는 문 = 다음 방 · 틀린 문 = 쫓겨남' + (o.cap ? ' → ' + o.cap : ''),
        u: [{ b: '보물상자', xy: [0, 0], r: 9, c: GOLD }].concat(dr),
        b: [
          { t: `[보물상자] 상자 열기: 방 끝에는 닫힌 큰 문이 ${NM} 있습니다. 지도 주인(예: D1)이 가운데 상자를 엽니다.`, s: '상자 열기', go: { D1: [-18, 4], T1: [-36, 6], T2: [22, 8], D2: [-34, 32], D3: [-14, 44], D4: [14, 44], H1: [-28, 56], H2: [28, 56] }, mk: ['D1'], mkc: GOLD },
          { t: `[함정] 적 등장: 함정이 작동해 적이 나옵니다(예: ${F} 셋). T1 · T2가 모읍니다.`, s: '적 등장', add: [[-48, -26], [0, -48], [48, -26]].map((p, i) => ({ b: F + (i ? '#' + (i + 1) : ''), xy: p, r: 9, c: fc, ...(i ? { nl: 1 } : {}) })), go: { T1: [-20, -18], T2: [20, -18], D1: [-34, 4], D2: [34, 4] }, mk: ['T1', 'T2'], mkc: BLUE },
          { t: '[함정] 모두 처치: 한 마리도 남기지 않고 잡습니다. 여기서 전멸하면 쫓겨납니다.', s: '모두 처치', out: [F, F + '#2', F + '#3'], tg: { T1: F, T2: F, D1: F, D2: F, D3: F, D4: F } },
          { t: '[보물고 열쇠] 열쇠 받기: 지도 주인이 상자를 다시 열어 보상과 열쇠를 얻습니다.', s: '열쇠 받기', out: ['보물상자'], add: [{ b: '보물고 열쇠', xy: [0, 0], r: 6, c: GOLD, pass: 1 }], go: { D1: [-14, 10], T1: [-34, -8], T2: [24, -4], D2: [-36, 22] }, mk: ['D1'], mkc: GOLD },
          { t: `[큰 문] 문 고르기: 문 ${NM} 가운데 하나를 고릅니다(예: 왼쪽). ${o.arrow || '바닥에 화살표가 나오면 그쪽이 맞는 문입니다.'}`, s: '문 하나 고르기', out: ['보물고 열쇠'], go: { D1: [L, -46], T1: [L + 18, -34], T2: [L + 34, -26], D2: [L - 10, -26], D3: [L + 8, -14], D4: [L + 30, -4], H1: [L - 2, 4], H2: [L + 18, 14] }, mk: ['D1'], mkc: GOLD },
          { t: '[큰 문] 결과: 맞는 문이면 열려서 다음 방으로 가고, 틀린 문이면 모두 보물고 밖으로 나가게 됩니다.', s: '맞으면 다음 방', out: ['큰 문'], go: { D1: [L, -72], T1: [L + 4, -58], T2: [L + 16, -50], D2: [L - 12, -54], D3: [L - 2, -38], D4: [L + 16, -34], H1: [L - 10, -26], H2: [L + 6, -20] } }],
        sw: { 4: o.sw || '어느 문이 맞는지는 미리 알 수 없습니다. 화살표는 늘 나오는 것이 아니라 가끔 나오는 도움입니다.' }, kp: ['적을 다 잡아야 열쇠', '틀린 문 · 전멸 = 끝'] }); },
    // 추가 보상 적: big = { n, r, cone: [기술, 각도, m], spin: [기술, m] } · small = [이름, 설명]
    bonus: (A, o) => { const B = o.big, Z = o.small, [cn, cw, cm] = B.cone, [sn, sm] = B.spin, at = [0, -20], jo = n => { const c = n.charCodeAt(n.length - 1) - 0xAC00; return c >= 0 && c % 28 ? '을' : '를'; };
      return card({ h: `${B.n} = 앞 ${cw}° 부채꼴 ${cm}m · 둘레 원 ${sm}m → 옆으로, 밖으로 · ${Z.n} = 사라지기 전에 처치`, cast: cn, arena: A, start: ENTRY, walkIn: false, cap: o.cap,
        b: [
          { t: `[${Z.n}] ${Z.n} · ${B.n} 등장: 다른 적보다 먼저 잡습니다. T1이 ${B.n}${jo(B.n)} 맡습니다.`, s: '추가 보상 적 등장', add: [{ b: B.n, xy: at, r: 12, c: B.c }, { b: Z.n, xy: [-56, 6], r: 9, c: Z.c }], go: { T1: [0, 6], T2: [-40, 16], D1: [-40, -6], D2: [22, -20], D3: [-30, 36], D4: [30, 34], H1: [-10, 48], H2: [12, 48] }, mk: [B.n, Z.n], mkc: GOLD, aggro: { [B.n]: 'T1' } },
          { t: `[${Z.n}] ${Z.n}부터 처치: ${o.first || '알려진 공격 기술이 없으니 빠르게 먼저 잡습니다.'}`, s: '작은 적 먼저 처치', out: [Z.n], tg: { T2: Z.n, D1: Z.n, D3: Z.n, D4: Z.n, T1: B.n, D2: B.n } },
          { t: `[${cn}] 앞 부채꼴 예고: ${B.n} 앞 ${cw}° · ${cm}m가 위험합니다. T1도 옆으로 비킵니다.`, s: '앞 비우기', cast: cn, by: B.n, w: [S.F(null, 180, cw, cm)], go: { D1: [-34, -34], T2: [-20, -48] } },
          { t: `[${cn}] 부채꼴 터짐: 옆이나 뒤에서 이어서 공격합니다.`, s: '부채꼴 터짐', by: B.n, x: [S.F(at, 180, cw, cm)], face: { [B.n]: 180 }, all: B.n },
          { t: `[${sn}] 둘레 원 예고: ${B.n} 둘레 ${sm}m 원입니다. 모두 밖으로 나갑니다.`, s: '원 밖으로', cast: sn, by: B.n, w: [S.C(null, sm, { c: ORNG })] },
          { t: `[${sn}] 원 터짐: 터지고 나면 다가가 처치합니다.`, s: '남은 적 처치', by: B.n, x: [S.C(null, sm)], after: 1, go: { T1: [0, 6], T2: [22, -4], D1: [-24, -10], D2: [24, -28], D3: [-26, 34], D4: [26, 34], H1: [-10, 48], H2: [10, 48] }, out: [B.n], all: B.n }],
        kp: ['추가 보상 적 먼저', '앞에는 T1만'], more: o.more }); },
    // 만드라즈 다섯: nm = 양파 · 가지 · 마늘 · 토마토 · 왕비(여왕) 이름, m = 원 크기
    mandra: (A, nm, m, o = {}) => { const at = [[-44, -30], [44, -30], [-56, 26], [56, 26], [0, -56]], sk = ['양파즙', '꼭지따기', '고린내', '절규', '꽃가루'], cl = ['#d8b060', '#6a4aa0', '#e8e0d0', '#d24a3a', '#e070a8'];
      const un = nm.map((n, i) => ({ b: n, xy: at[i], r: 8, c: cl[i] })), b = [{ t: `[${nm[0]}] 다섯 마리 등장: 머리 위 숫자를 봅니다. 양파 1 → 가지 2 → 마늘 3 → 토마토 4 → ${/여왕/.test(nm[4]) ? '여왕' : '왕비'} 5입니다.`, s: '다섯 마리 등장', add: un, mk: Object.fromEntries(nm.map((n, i) => [n, i + 1])), mkc: GOLD, go: { T1: [0, 0], T2: [12, 14], D1: [-14, 12], D2: [-6, 26], D3: [-24, 34], D4: [24, 34], H1: [-10, 48], H2: [10, 48] } }];
      nm.forEach((n, i) => { const p = at[i], a = Math.atan2(-p[0], p[1]) * 180 / Math.PI, q = P(a, m * U + 14, p); // 원 바로 바깥
        const go = {}; RN.forEach((r, k) => { go[r] = P(a + (k - 3.5) * 17, m * U + (r[0] === 'H' || r === 'D3' || r === 'D4' ? 26 : 12), p); });
        b.push({ t: `[${sk[i]}] ${['첫째', '둘째', '셋째', '넷째', '다섯째'][i]} ${n}: 둘레 원 ${o.mt || m + 'm'} 예고가 보이면 모두 밖으로 나가고, 터진 뒤 처치합니다.`, s: `${i + 1} · ${n.split(' ').pop()} 처치`, cast: sk[i], by: n, w: [S.C(p, m, { c: ORNG, til: 0.5 })], x: [S.C(p, m, { dl: 0.5 })], out: [n], go, all: n, mk: Object.fromEntries(nm.slice(i).map((x, k) => [x, i + k + 1])), mkc: GOLD }); });
      return card({ h: `만드라즈 다섯 = 머리 위 숫자대로 양파 → 가지 → 마늘 → 토마토 → ${/여왕/.test(nm[4]) ? '여왕' : '왕비'} 순서로 처치 → 순서를 지켜야 큰 보상`, cast: '양파즙', arena: A, start: ENTRY, walkIn: false,
        cap: `나오면 싸우지 말고 순서부터 정하기 → 다섯 모두 자기 둘레 원 ${o.mt || m + 'm'} 기술 하나씩 → 예고가 보이면 밖으로 → 순서대로 다 잡으면 마지막에 큰 보상`, u: [], b,
        kp: ['숫자 1 → 5 순서', '예고가 보이면 원 밖으로'], more: sk.map((s, i) => [s, `${nm[i]}: 자기 둘레 원 ${o.mt || m + 'm'}. 밖으로 나가면 맞지 않습니다.`]) }); }
  };

  // 보스 첫 카드: 탱커 강공 → 파티 전체 피해 → (바닥 원) → (산개) · 보물고 보스 거의 모두 같은 짜임
  // tb = [기술, 'solo' | 'c' | 'l' | 'f', 크기 …] · rw = [기술 …] · fl = [기술, m, 원 자리들] · sp = [기술, m] · more · adds = 같이 나오는 적(유닛)
  const FLOOR = [[-52, 34], [28, 52], [30, -20]];
  function basic(o) { const B = o.boss, u = [Object.assign({ b: B, xy: [0, 0], r: o.r || 16, c: o.c }, o.uo)].concat(o.adds || []), b = [{ t: `[${(o.tb || o.rw)[0]} 대비] 자리 잡기: ${o.pre || 'T1이 보스를 북쪽으로 돌리고, 나머지는 옆과 뒤에 섭니다.'}`, s: '보스 돌려 잡기', home: 1 }], h = [], cap = [], kp = [];
    if (o.tb) { const [n, k, m, w] = o.tb, z = k === 'c' ? S.ON('T1', m, { c: RED }) : k === 'l' ? S.L(null, 0, m, w, { aim: 'T1' }) : k === 'f' ? S.F(null, 0, m, w, { aim: 'T1' }) : null, wh = k === 'c' ? `T1 둘레 원 ${m}m` : k === 'l' ? `T1 쪽 직선(너비 ${w}m)` : k === 'f' ? `T1 쪽 ${m}° 부채꼴 ${w}m` : '';
      h.push(`${n} = T1 강공${wh ? '(' + wh.replace(/^T1 (쪽 )?/, '').replace(/\((.*)\)$/, ' $1') + ')' : ''} → 방어 기술${wh ? ' · T1 쪽 비우기' : ''}`); cap.push(`${n}: 어그로가 가장 높은 탱커에게 큰 피해${wh ? ' · ' + wh + '에 다른 사람이 있으면 함께 맞음' : ''}`); kp.push(`${n} = T1 방어 기술`);
      b.push({ t: `[${n}] 탱커 강공: T1은 방어 기술로 받고, ${wh ? '나머지는 ' + wh + ' 밖에 섭니다.' : 'H1 · H2는 바로 회복합니다.'}`, s: '탱커 강공', cast: n, mk: ['T1'], mkc: RED, aggro: 'T1', ...(z ? { w: [z], x: [k === 'c' ? S.ON('T1', m, { c: RED, dl: 0.6 }) : Object.assign({}, z, { dl: 0.6 })] } : {}) }); }
    (o.rw || []).slice(0, 1).forEach(n => { const all = o.rw.map(x => x).join(' · '); h.push(`${all} = 파티 전체 피해 → 전체 회복`); cap.push(`${all}: 전원이 맞으니 피해 감소와 전체 회복`); kp.push(`${n} = 전체 회복`);
      b.push({ t: `[${n}] 파티 전체 피해: 피해 감소를 쓰고, 끝나면 H1 · H2가 전체 회복을 합니다.`, s: '전체 피해', cast: n, tint: { c: '#f66', a: 0.16 }, all: B }); });
    if (o.fl) { const [n, m, at = FLOOR] = o.fl; h.push(`${n} = 바닥 원 ${m}m → 밖으로`); cap.push(`${n}: 사람 발밑 원 ${m}m → 밖으로`); kp.push('발밑 원은 바로 밖으로');
      b.push({ t: `[${n}] 발밑 원 예고: 여러 명 발밑에 ${m}m 원이 생깁니다. 원 밖으로 나갑니다.`, s: '원 밖으로', cast: n, w: at.map(p => S.C(p, m, { c: ORNG })) });
      b.push({ t: `[${n}] 원 터짐: 밖에 있으면 맞지 않습니다. 끝나면 제자리로 돌아갑니다.`, s: '원 터짐', after: 1, home: 1, x: at.map(p => S.C(p, m)), all: B }); }
    if (o.sp) { const [n, m] = o.sp; h.push(`${n} = 사람마다 원 ${m}m → 산개`); cap.push(`${n}: 여러 사람에게 ${m}m 원 → 서로 겹치지 않게 벌리기`); kp.push(`원 ${m}m → 서로 떨어지기`);
      b.push({ t: `[${n}] 산개: 사람마다 ${m}m 원이 붙습니다. 서로 원이 겹치지 않게 벌립니다.`, s: '여덟 방향 산개', cast: n, w: [S.ON(RN, m)], go: SPREAD, mk: RN.slice(), mkc: PURP });
      b.push({ t: `[${n}] 원 터짐: 겹치지 않으면 한 번씩만 맞습니다. 끝나면 다시 모여 회복합니다.`, s: '원 터짐', x: [S.ON(RN, m)], still: 1 }); }
    return card({ h: o.h || h.join(' · '), cast: (o.tb || o.rw)[0], cap: (o.cap ? o.cap + ' · ' : '') + cap.join(' → '), arena: o.arena, u, start: o.start || ENTRY, walkIn: false, b, kp: (o.kp || kp).slice(0, 3), more: o.more, sw: o.sw }); }

  // ── 보스 한 마리 = 카드 한 장: 기술 목록(mv)만 적으면 장면 · 글 · 제목 · 요점을 만듦 ──
  // mv 한 칸 = [종류, 기술, 크기 …, {고칠 것}] · 종류: tb 강공(k,크기) · rw 전체 · cone 각도,m · circ m · donut 안,밖 · line m,너비 · cross 팔,너비 · floor m · pud m(남는 원) · gaze (각도,m) · kb m · stack m · sp m · prox m · adds 이름,자리들 · acone/acirc/aline(적이 쓰는 것) 이름,… · raw 장면
  // 고칠 것 = { t: 글 · s: 짧은 말 · h: 제목 말 · add: 뒤에 붙일 글 · go · dir · at: 바닥 원 자리 · who }
  // 터지는 순간은 다음 장면 첫머리에 이어서 그림(글에도 「…이 터진 뒤」) · 마지막 장면에서 제자리로 돌아가 처치
  const jong = s => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28; }, jo = (s, a, b) => s + (jong(s) ? a : b), MM = m => Number.isInteger(m) ? m + 'm' : `약 ${Math.round(m)}m`, FULL = m => m >= 35 ? '방 끝까지' : MM(m);
  const FL = m => m <= 6 ? FLOOR : m <= 8 ? [[-48, 40], [48, 40]] : [[-44, 40]], NUM = ['', '한', '두', '세', '네', '다섯', '여섯'], CNT = ['', '하나', '둘', '셋', '넷', '다섯'];
  const pull = (o, n) => (Array.isArray(o) ? o : [o, n]);
  function foe(o) { const B = o.boss, C0 = [0, 0], b = [], h = [], cap = [], kp = [], more = (o.more || []).slice(), alive = {}, units = [Object.assign({ b: B, xy: C0, r: o.r || 16, c: o.c }, o.uo)].concat(o.u || []); let left = [], lw = '', gone = []; const take = () => { const g = gone; gone = []; return g.length ? { out: g } : {}; };
    let turned = false; const ang = p => Math.round(Math.atan2(p[0], -p[1]) * 180 / Math.PI), look = g => ({ [B]: g && g.T1 ? ang(last(g.T1)) : 0 }), pf = q => { if (q.pface) turned = true; else if (turned) { q.pface = { '*': B }; turned = false; } return q; };
    const beat = (n, head, body, f, z, word) => { const pre = lw ? `${lw} 터진 뒤, ` : '', nw = flat(z || []), fresh = new Set(nw.map(q => q.fc).filter(Boolean)), x = left.map(q => { const c = Object.assign({}, q, { til: 0.4 }); if (fresh.has(c.fc)) delete c.fc; return c; }).concat(f.x || []), w = nw.map(q => left.length ? Object.assign({}, q, { dl: 0.4 }) : q);
      b.push(pf(Object.assign({ look: look(f.o && f.o.go), t: f.t || `[${n}] ${head}: ${pre}${body}${f.add ? ' ' + f.add : ''}`, s: f.s || head, cast: n, home: 1 }, take(), f.o, x.length || w.length ? { x, w: w.concat(f.w || []) } : {}))); left = z && word ? nw.map(q => { const c = Object.assign({}, q); delete c.c; return c; }) : []; lw = left.length ? word : ''; };
    const note = (hh, cc, k) => { if (hh) h.push(hh); if (cc) cap.push(cc); if (k) kp.push(k); };
    o.mv.forEach(m => { const k = m[0], n = m[1], f = (typeof m[m.length - 1] === 'object' && !Array.isArray(m[m.length - 1])) ? m[m.length - 1] : {}, a = m.slice(2).filter(v => v !== f), dir = f.dir || 0, ff = (f0, f1) => Object.assign({}, f, { s: f.s || f0, o: Object.assign({}, f1, f.go ? { go: f.go } : {}, f.force ? { force: 1 } : {}, f.o) }), H = (d, c, kk) => note(f.h === '' ? '' : f.h || `${n} = ${d}`, `${n}: ${f.c || c || d}`, f.kp || kk);
      const side = f.side || (Math.abs(dir) === 180 ? '뒤' : '앞');
      if (k === 'tb') { const [q, r, w] = a, z = q === 'c' ? S.ON('T1', r, { c: RED }) : q === 'l' ? S.L(C0, 0, r, w, { aim: 'T1', fc: B }) : q === 'f' ? S.F(C0, 0, r, w, { aim: 'T1', fc: B }) : null, wh = q === 'c' ? `T1 둘레 원 ${MM(r)}` : q === 'l' ? `T1 쪽 직선(너비 ${w}m)` : q === 'f' ? `T1 쪽 ${r}° 부채꼴` : '';
        H('T1 강공 → 방어 기술', 'T1 강공 → 방어 기술' + (wh ? ' · ' + wh + ' 비우기' : ''), `${n} = T1 방어 기술`);
        beat(n, '탱커 강공', `T1은 방어 기술로 받고, ${wh ? '나머지는 ' + wh + ' 밖에 섭니다.' : 'H1 · H2는 바로 회복합니다.'}`, ff('탱커 강공', { mk: ['T1'], mkc: RED }), z ? [z] : [], z ? (q === 'c' ? '원이' : q === 'l' ? '직선이' : '부채꼴이') : ''); }
      else if (k === 'rw') { H('파티 전체 피해 → 전체 회복', '전원이 맞음 → 피해 감소와 전체 회복', `${n} = 전체 회복`); beat(n, '파티 전체 피해', '피해 감소를 쓰고, 끝나면 H1 · H2가 전체 회복을 합니다.', ff('전체 피해', { tint: { c: '#f66', a: 0.16 }, all: B })); }
      else if (k === 'cone') { const [w, r] = a, half = w === 180, sd = f.sd ? f.sd : side; H(`${sd} ${half ? '절반' : w + '° 부채꼴'} → ${sd === '뒤' ? '옆 · 앞으로' : '옆 · 뒤로'}`, `${sd} ${half ? '절반' : w + '° 부채꼴'}(${FULL(r)}) → 밖으로`, `${n} = ${sd} 비우기`); beat(n, `${sd} ${half ? '절반' : w + '° 부채꼴'} 예고`, `${FULL(r)} 위험합니다. ${side === '앞' ? 'T1도 옆으로 비킵니다.' : '그쪽에 있던 사람이 비킵니다.'}`.replace(/^((?:약 )?\d+m) 위/, '$1 안이 위'), ff(`${sd} 비우기`), [S.F(C0, dir, w, r, Math.abs(dir) > 90 ? {} : { fc: B })], '부채꼴이'); }
      else if (k === 'circ') { const [r] = a; H(`둘레 원 ${MM(r)} → 밖으로`, '', `${n} = 밖으로`); beat(n, '둘레 원 예고', `보스에게서 ${MM(r)} 밖으로 나갑니다.`, ff('밖으로'), [S.C(C0, r, { c: ORNG })], '원이'); }
      else if (k === 'donut') { const [r, R] = a; H(`도넛(${MM(r)} 안이 안전) → 보스 곁으로`, '', `${n} = 안으로`); beat(n, '도넛 예고', `${MM(r)} 밖이 위험합니다. 모두 보스 곁으로 붙습니다.`, ff('안으로', { go: RING(Math.min(r * U - 12, 40)) }), [S.D(C0, r, R, { c: ORNG })], '도넛이'); }
      else if (k === 'line') { const [r, w] = a; H(`${side} 직선(너비 ${w}m) → 옆으로`, `${side} 직선 ${FULL(r)} · 너비 ${w}m → 옆으로`, `${n} = 옆으로`); beat(n, `${side} 직선 예고`, `너비 ${w}m 직선이 ${FULL(r)} 뻗습니다. ${side === '앞' ? 'T1도 ' : ''}옆으로 비킵니다.`, ff('직선 비키기'), [S.L(C0, dir, Math.min(r, 40), w, Math.abs(dir) > 90 ? {} : { fc: B })], '직선이'); }
      else if (k === 'cross') { const [r, w] = a; H(`십자(너비 ${w}m) → 대각선 칸으로`, '', `${n} = 대각선`); beat(n, '십자 예고', `네 방향으로 너비 ${w}m 직선이 뻗습니다. 대각선 칸으로 갑니다.`, ff('대각선 칸으로', { go: { T1: [-32, -34], T2: [36, -30], D1: [-36, 24], D2: [36, 24], D3: [-58, 40], D4: [58, 40], H1: [-34, 54], H2: [34, 54] } }), [S.X(C0, f.rot || 0, Math.min(r, 40), w)], '십자가'); }
      else if (k === 'floor' || k === 'pud') { const [r] = a, at = f.at || (k === 'pud' ? [[-56, 48], [56, 48]] : FL(r)), who = f.by || ''; H(`바닥 원 ${MM(r)} → 밖으로${k === 'pud' ? ' · 자리에 장판이 남음' : ''}`, '', k === 'pud' ? '남는 장판은 가장자리에' : '바닥 원은 밖으로'); beat(n, '바닥 원 예고', `바닥 ${NUM[at.length]} 곳에 ${MM(r)} 원이 생깁니다. 원 밖으로 나갑니다.`, ff('원 밖으로', f.go || at !== FLOOR ? {} : { go: { T2: Object.keys(alive).length ? [16, -62] : [68, -42] } }), at.map(p => S.C(p, r, { c: f.zc || ORNG })), '원이'); if (k === 'pud') left = left.map(z => Object.assign(z, { _pud: 1 })); }
      else if (k === 'gaze') { const [w, r] = a; H(`${w ? `앞 ${w}° ` : ''}시선 → 보스 등지기`, '', `${n} = 등지기`); beat(n, '보스 등지기', '시전이 끝날 때 모두 보스를 등집니다. 보고 있으면 걸립니다.', ff('보스 등지기', Object.assign({ tint: { c: '#a070e0', a: 0.14 }, pface: { '*': 'away:' + B } }, w ? { home: 0, still: 1 } : {})), []); }
      else if (k === 'kb') { const [r] = a, arc = f.arc || [0, 360], ns = RN.length, an = i => arc[1] - arc[0] === 360 ? i * 45 : arc[0] + (arc[1] - arc[0]) * i / (ns - 1), od = ['T1', 'T2', 'D2', 'H2', 'D4', 'H1', 'D1', 'D3'], d0 = f.d0 || 27, d1 = Math.min(d0 + r * U, 86), Z = (f.zone || []); H(`넉백 ${MM(r)} → 보스 곁에서 밀려나기`, `보스에게서 ${MM(r)} 밀려남 → 가까이 붙어서 준비`, `${n} = 보스 곁에서`);
        beat(n, '밀려날 준비', f.pre || `곧 바깥으로 ${MM(r)} 밀려납니다. 모두 보스 곁에 붙습니다.`, { s: '보스 곁으로', o: { go: Object.fromEntries(od.map((q, i) => [q, P(an(i), f.d0 && i % 2 ? d0 + 12 : d0)])), force: 1, w: Z } }, Z, '');
        b.push({ look: { [B]: ang(P(an(0), d1)) }, t: `[${n}] 밀려남: ${f.post || (r * U + d0 > 90 ? '벽 쪽까지 밀려납니다.' : '바깥으로 밀려납니다.')} ${f.postAdd || '밀려난 뒤 H1 · H2가 회복합니다.'}`, s: '밀려남', cast: n, still: 1, w: Z, kb: { from: B, d: d1 - d0, arrow: true }, end: Object.fromEntries(od.map((q, i) => [q, P(an(i), d1)])) }); if (Z.length) { left = Z.map(z => { const c = Object.assign({}, z); delete c.c; return c; }); lw = '원이'; } }
      else if (k === 'stack') { const [r] = a, q = f.who || 'H1', at = f.xy || [0, 54]; H(`한 사람에게 모여 함께 맞기(원 ${MM(r)})`, '', `${n} = 모이기`); beat(n, '모여서 함께 맞기', `대상이 된 사람(예: ${q}) 둘레 ${MM(r)} 안에 모두 모입니다.`, ff('모이기', { mk: [q], mkc: STACK, go: Object.assign({ [q]: at }, Object.fromEntries(['T1', 'T2', 'D2', 'H2', 'D4', 'D3', 'D1', 'H1'].filter(x => x !== q).map((x, i) => [x, P(i * 360 / 7, Math.max(15, Math.min(21, r * U - 9)), at)]))), force: 1 }), [S.ON(q, r, { c: STACK, free: 1 })], '원이'); }
      else if (k === 'sp') { const [r] = a, who = f.who || (r <= 6 ? RN.slice() : ['H1', 'D3', 'D4']), all = who.length === 8, go = all ? SPREAD : { H1: [0, 78], D3: [-76, -10], D4: [76, -10], T1: [0, -34], T2: [18, -30], D1: [-18, 20], D2: [18, 20], H2: [4, 28] }; H(`${all ? '사람마다' : '몇 사람에게'} 원 ${MM(r)} → 산개`, '', `${n} = 산개`); beat(n, '산개', all ? `사람마다 ${MM(r)} 원이 붙습니다. 서로 원이 겹치지 않게 벌립니다.` : `대상이 된 사람(예: ${who.join(' · ')})은 ${MM(r)} 원이 다른 사람에게 닿지 않게 떨어집니다.`, ff(all ? '여덟 방향 산개' : '떨어지기', { mk: who.slice(), mkc: PURP, go, force: 1 }), [S.ON(who, r)], '원이'); }
      else if (k === 'prox') { const [r] = a; H('멀수록 덜 아픔 → 멀리', '가까울수록 큰 피해 → 되도록 멀리', `${n} = 멀리`); beat(n, '멀리 떨어지기', `가까울수록 크게 아픕니다. 모두 ${f.from || '보스'}에게서 되도록 멀리 갑니다.`, ff('멀리 떨어지기', { go: f.go || (Object.keys(alive).length ? { T1: P(-14, 84), T2: P(18, 84), D2: P(104, 84), H2: P(138, 84), D4: P(176, 84), H1: P(224, 84), D1: P(262, 84), D3: P(304, 84) } : RING(84)), force: 1, tint: { c: '#f66', a: 0.12 } }), f.at ? f.at.map(p => S.C(p, 3, { c: RED })) : [S.C(C0, 5, { c: RED })], '충격이'); }
      else if (k === 'adds') { const [L] = a, nm = n, u = L.map((p, i) => Object.assign({ b: nm + (i ? '#' + (i + 1) : ''), xy: p, r: f.r || 9, c: f.col || (o.BC || {})[nm] || '#8a7a6a' }, i ? { nl: 1 } : {}, f.uo)); alive[nm] = u; if (f.free) u._gone = 1; const ag = { [B]: 'T1' }; if (!f.free) Object.values(alive).filter(x => !x._gone).flat().forEach(x => { ag[x.b] = 'T2'; });
        const what = f.cast || nm; if (f.h) h.push(f.h); beat(what, `${nm} ${f.few ? '' : CNT[L.length] || ''} 등장`.replace(/ +/g, ' '), f.free ? f.free : `T2가 맡고, D1 · D3 · D4가 먼저 잡습니다.${f.few ? ' 그림의 수는 예시입니다.' : ''}`, ff(`${nm} 등장`, Object.assign({ add: u, aggro: ag }, f.free ? {} : { go: Object.assign({ T2: f.t2 || [34, -14] }, f.go) }), 1), f.zone || [], f.word || ''); }
      else if (/^a(cone|circ|line)$/.test(k)) { const nm = a.shift(), U0 = (alive[nm] || units.filter(x => String(x.b).replace(/#.*/, '') === nm)), cc = CNT[U0.length], each = U0.length > 1 ? '마다' : ''; let z, word, hd, bd, d; const dr = (u, i) => f.dirs ? f.dirs[i] : Math.round(Math.atan2(-u.xy[0], u.xy[1]) * 180 / Math.PI);
        if (k === 'acone') { const [w, r] = a; z = U0.map((u, i) => S.F(u.xy, dr(u, i), w, r, { fc: u.b })); word = '부채꼴이'; hd = `${w}° 부채꼴 예고`; bd = `${nm}${each} 앞 ${w}° ${FULL(r)}${/m$/.test(FULL(r)) ? '가' : ''} 위험합니다. 옆으로 비킵니다.`; d = `${nm} 앞 ${w}° 부채꼴 → 옆으로`; }
        if (k === 'acirc') { const [r] = a; z = U0.map(u => S.C(u.xy, r, { c: ORNG })); word = '원이'; hd = '둘레 원 예고'; bd = `${nm}${each} 둘레 ${MM(r)}가 위험합니다. 밖으로 나갑니다.`; d = `${nm} 둘레 원 ${MM(r)} → 밖으로`; }
        if (k === 'aline') { const [r, w] = a; z = U0.map((u, i) => S.L(u.xy, dr(u, i), Math.min(r, 40), w, { fc: u.b })); word = '직선이'; hd = '직선 예고'; bd = `${nm}${each} 앞 직선(너비 ${w}m)이 ${FULL(r)} 뻗습니다. 옆으로 비킵니다.`; d = `${nm} 앞 직선 → 옆으로`; }
        H(d, '', ''); beat(n, hd, bd, ff(word === '원이' ? '원 밖으로' : '옆으로 비키기', Object.assign({ by: U0[0] && U0[0].b }, k === 'acirc' && !f.go && U0.every(u => u.xy[0] > 0) ? { go: { T2: [-36, -34] } } : {})), z, word); if (f.gone) gone = U0.map(u => u.b); }
      else if (k === 'raw') { const r = f, z = flat(r.zone || []); note(r.h, r.c, r.kp); const q = Object.assign({}, r); ['zone', 'word', 'h', 'c', 'kp', 'gone', 'face'].forEach(x => delete q[x]); const pre = lw ? `${lw} 터진 뒤, ` : ''; q.t = q.t.replace('~', pre); q.x = left.map(c => Object.assign({}, c, { til: 0.4 })).concat(q.x || []); q.w = z.map(c => left.length ? Object.assign({}, c, { dl: 0.4 }) : c).concat(q.w || []); if (!q.x.length) delete q.x; if (!q.w.length) delete q.w; b.push(pf(Object.assign({ cast: n, look: look(q.go) }, take(), q))); if (r.gone) gone = r.gone === 1 ? (alive[r.by] || []).map(u => u.b) : [r.gone]; left = r.word ? z.map(c => { const e = Object.assign({}, c); delete e.c; return e; }) : []; lw = left.length ? r.word : ''; [].concat(q.add || []).forEach(u => { if (r.foe) (alive[r.foe] = alive[r.foe] || []).push(u); }); }
      left.filter(z => z._pud).forEach(z => { delete z._pud; pud.push([b.length, Object.assign({}, z, { c: o.pc || '#7a5ac0' })]); });
    });
    // 끝: 마지막 장판이 터지고 제자리로 → 남은 적 처치
    const rest = Object.entries(alive).filter(([, u]) => !u._gone), ids = rest.flatMap(([, u]) => u.map(x => x.b)), done = Object.values(alive).filter(u => u._gone).flat().map(x => x.b).concat(o.endOut || []), tail = o.end || (ids.length ? `${rest.map(([n]) => n).join(' · ')}부터 처치하고 보스를 공격합니다.` : '제자리로 돌아가 이어서 공격합니다.');
    if (left.length || ids.length || o.end) { const ln = (o.mv.filter(m => m[0] !== 'raw' || m[1]).pop() || [])[1]; b.push(pf(Object.assign({ look: look(), t: `[${b[b.length - 1].cast || ln}] ${ids.length ? '남은 적 처치' : '터진 뒤'}: ${lw ? lw + ' 터지고 나면 ' : ''}${tail}`, s: ids.length ? '남은 적 처치' : '제자리로', home: 1, cast: b[b.length - 1].cast }, left.length ? { x: left, after: 1 } : {}, ids.length ? { out: ids, tg: { T1: B, T2: ids[0], D1: ids[0], D2: B, D3: ids[ids.length - 1], D4: ids[ids.length - 1] } } : { all: B }, ids.concat(done).length ? { out: ids.concat(done) } : {}))); }
    pud.forEach(([i, z]) => { if (b[i]) (b[i].x = b[i].x || []).push(Object.assign({}, z, { dl: 0.4, till: 'end' })); }); pud.length = 0;
    return card({ h: o.h || h.slice(0, o.hn || 4).join(' · '), cast: o.cast || o.mv.filter(m => m[0] !== 'adds' && m[1])[0][1], arena: o.arena, u: units, start: o.start || ENTRY, walkIn: false, b, cap: (o.cap ? o.cap + ' → ' : '') + cap.join(' · '), kp: [...new Set(o.kp || kp.filter(k => !/T1 방어|전체 회복/.test(k)).concat(kp))].slice(0, 3), more, sw: o.sw }); }
  const pud = [], CLU = a => ({ T1: P(a - 13, 32), T2: P(a + 13, 32), D1: P(a - 17, 48), D2: P(a + 17, 48), D3: P(a - 15, 66), D4: P(a + 15, 66), H1: P(a, 56), H2: P(a, 74) }); // 한 방향(60° 칸)에 모여 서기
  // 도는 부채꼴: 막 터진 칸으로 한 칸씩 따라 돌기 → raw 장면 셋 (n = 기술 · w = 각도 · m = 거리 · num = 모두 몇 번)
  const spinCone = (n, w, m, num, boss) => [0, 1, 2].map(i => ['raw', n, Object.assign({ t: [`[${n}] 앞 ${w}° 부채꼴 예고: ~한쪽 방향으로 ${w}°씩 돌며 ${num}번 이어집니다. 도는 반대쪽 옆에 섭니다(예: 시계 방향이면 서쪽).`, `[${n}] 막 터진 칸으로: ~다음 칸(예: 북동쪽)이 위험합니다. 막 터진 앞쪽 칸으로 들어갑니다.`, `[${n}] 따라 돌기: ~남은 부채꼴도 같은 방향으로 한 칸씩 돕니다. 막 터진 칸을 따라 함께 돕니다.`][i], s: ['도는 방향 보기', '막 터진 칸으로', '따라 돌기'][i], zone: [S.F([0, 0], i * w, w, m, { fc: boss })], word: '부채꼴이', go: CLU((i - 1) * w), force: 1 }, i ? {} : { c: `앞 ${w}° 부채꼴이 한 방향으로 ${w}°씩 ${num}번 → 막 터진 칸을 따라 돌기`, h: `${n} = 도는 부채꼴 → 막 터진 칸을 따라 돌기`, kp: `${n} = 막 터진 칸으로` })]);

  // 소환판형 흐름: board(A, { ex: [예로 나오는 보스, 색, 등급], fail: [퇴장용 적, 색], rows: [[칸, 뜻] …], cap })
  COMMON.board = (A, o) => { const M = '소환 마법진', [X, xc, xk] = o.ex, [F, fc] = o.fail, cells = ['하급 소환', '중급 소환', '상급 소환', '소환 실패'], cl = { '하급 소환': '#3f8f6a', '중급 소환': '#4a70b0', '상급 소환': '#8a5ac0', '소환 실패': '#8a3a3a' }, pl = (k, x, id) => ({ plat: 'box', xy: [x, -52], w: 17, d: 4, h: 11, lb: k, c: cl[k], id, in: 'rise' }), xs = [-66, -22, 22, 66];
    return card({ h: '소환 마법진 = 판이 멈춘 칸의 적이 등장 → 모두 처치 → 보물상자 → 최대 다섯 번', cast: M, arena: A, walkIn: false, start: ENTRY,
      cap: '방 하나에서 소환 다섯 번 → 하급 · 중급 · 상급 소환 = 그 등급의 적 → 적을 모두 잡고 상자를 열어야 다음 소환 → 소환 실패나 전멸이면 쫓겨남' + (o.cap ? ' → ' + o.cap : ''),
      u: [{ b: M, xy: [0, 0], r: 13, c: '#a070e0', pass: 1 }],
      b: [
        { t: `[${M}] 작동하기: 방 가운데 소환 마법진을 지도 주인(예: D1)이 작동합니다.`, s: '소환 마법진 작동', go: { D1: [24, 10], T1: [-26, 14], T2: [44, 18], D2: [-46, 28], D3: [-14, 44], D4: [14, 44], H1: [-30, 58], H2: [30, 58] }, mk: ['D1'], mkc: GOLD },
        { t: `[소환판] 칸 돌리기: 하급 · 중급 · 상급 소환과 소환 실패 칸이 차례로 돌아갑니다.`, s: '소환판 회전', add: cells.map((k, i) => pl(k, xs[i], 'bd' + i)), go: { D1: [28, 16], T2: [50, 22] }, mk: [] },
        { t: `[${xk}] 멈춘 칸의 적 등장: 멈춘 칸(예: ${xk})의 적이 나옵니다. T1이 보스를 잡습니다.`, s: '적 등장', out: ['bd0', 'bd1', 'bd2', 'bd3', M].filter(q => q !== 'bd' + cells.indexOf(xk)), add: [{ b: X, xy: [0, 0], r: 16, c: xc }], go: HOME, all: X },
        { t: '[보물상자] 보상 받기: 적을 모두 잡으면 상자가 나옵니다. 상자를 열어야 다음 소환을 할 수 있습니다.', s: '보상 받기', out: [X, 'bd' + cells.indexOf(xk)], add: [{ b: '보물상자', xy: [0, 0], r: 9, c: GOLD }], aggro: 'none', tg: '', go: { D1: [22, 10], T1: [-30, 0], T2: [44, -4], D2: [-34, 26] }, mk: ['D1'], mkc: GOLD },
        { t: `[소환 실패] ${F} 등장: 다음 소환이 실패하면 ${jo(F, '이', '가')} 나와 모두 밖으로 내보냅니다.`, s: '소환 실패 = 끝', out: ['보물상자'], add: [{ b: F, xy: [0, -20], r: 15, c: fc }], aggro: 'none', go: { D1: [-16, 24], T1: [-34, 0], T2: [34, 0], D2: [30, 26] }, mk: [F], mkc: RED }],
      sw: o.sw, kp: ['상자를 열어야 다음 소환', '소환 실패 · 전멸 = 끝'], more: o.rows }); };

  // 우즈네어 운하 두 곳이 함께 쓰는 카드: cage4 = 넷째 방 적(전갈 · 망령) · abh = 좀도둑 나마즈오 · 아브하람
  const nth = (n, xy, r, c) => xy.map((p, i) => ({ b: n + (i ? '#' + (i + 1) : ''), xy: p, r, c, ...(i ? { nl: 1 } : {}) }));
  COMMON.cage4 = (A, o) => { const X = '운하 용암 전갈', W = '운하 망령', K = '운하 용암 대왕게', Y = '운하 전갈', all = [K, Y].flatMap(n => [n, n + '#2', n + '#3', n + '#4']);
    return foe({ arena: A, boss: X, c: '#c0502a', r: 13, u: nth(K, [[50, -22], [66, 6], [-50, -22], [-66, 6]], 7, '#c0503a').concat(nth(Y, [[62, 34], [42, 58], [-62, 34], [-42, 58]], 6, '#5a4a4a')),
      h: `넷째 방 · ${X} 도약 내리찍기 = T1 강공 → 방어 기술 · ${W} 섀도우 플레어 = 파티 전체 피해 → 전체 회복`, cap: o.cap, more: o.more, kp: ['T1 둘레 비우기', '섀도우 플레어 = 전체 회복'],
      mv: [['raw', '함정 발동', { t: `[함정 발동] 우리 셋이 열림: 가운데 우리에서 ${X}, 양쪽 우리에서 ${K}와 ${Y}이 둘씩 나옵니다. T2가 작은 적을 맡습니다.`, s: '우리 셋이 열림', go: { T1: [0, -34], T2: [22, 30], D1: [-24, 4], D2: [26, 6], D3: [-14, 30], D4: [4, 40], H1: [-14, 60], H2: [14, 60] }, mk: [X], mkc: GOLD }],
        ['raw', '함정 발동', { t: `[함정 발동] 작은 적 처치: ${K} 넷과 ${Y} 넷을 모아서 먼저 잡습니다.`, s: '작은 적 먼저 처치', out: all, go: { T1: [0, -34], T2: [22, 30], D1: [-24, 4], D2: [26, 6], D3: [-14, 30], D4: [4, 40], H1: [-14, 60], H2: [14, 60] }, tg: { T2: K, D1: K, D2: K, D3: Y, D4: Y } }],
        ['tb', '도약 내리찍기', 'c', 6],
        ['raw', '섀도우 플레어', { t: `[섀도우 플레어] ${W}이 나온 방: 다른 조합이면 가운데 우리에서 ${W}이 나옵니다. 전원이 아프니 H1 · H2가 전체 회복을 합니다.`, s: '전체 피해', out: [X], add: [{ b: W, xy: [0, 0], r: 13, c: '#5a4a80' }], tint: { c: '#f66', a: 0.16 }, home: 1, tg: Object.fromEntries(['T1', 'T2', 'D1', 'D2', 'D3', 'D4'].map(r => [r, W])), c: `섀도우 플레어(${W}): 전원이 맞음(25m) → 전체 회복` }]] }); };
  COMMON.abh = (A, o = {}) => { const B = '아브하람', Z = '좀도둑 나마즈오';
    return foe({ arena: A, boss: B, c: '#a07a50', r: 13, u: [{ b: Z, xy: [58, -8], r: 8, c: '#8a7a5a' }], h: `추가 보상 적 · ${Z} = 사라지기 전에 처치 · ${B} 날려버리기 = 앞 120° 부채꼴 → 옆으로 · 내동댕이 = 바닥 원 6m → 밖으로`,
      cap: `${Z} = 길과 크리스탈 · 클러스터 자루 · 제한 시간 안에 처치(시간 값은 정보 없음) → ${B} = 마테리아 상자 · 먼저 때리기 전에는 덤비지 않음`, kp: ['나마즈오 먼저', '앞에는 T1만'], more: [['마구 돌리기', B + ': 예고 없이 앞 120° 약 9m를 때립니다. T1 말고는 앞에 서지 않습니다.'], ['보상', `${Z}는 길과 크리스탈 · 클러스터가 든 자루, ${B}은 마테리아가 든 상자를 남긴다고 알려져 있습니다.`]],
      mv: [['raw', '함정 발동', { t: `[함정 발동] ${Z} · ${B} 등장: 가끔 방의 적과 함께 나옵니다(예: 둘 다). ${B}은 때리기 전에는 덤비지 않습니다.`, s: '추가 보상 적 등장', aggro: 'none', go: { T1: [-10, 34], T2: [30, 24], D1: [26, 6], D2: [40, 16], D3: [-26, 40], D4: [46, 40], H1: [-10, 58], H2: [14, 58] }, mk: [B, Z], mkc: GOLD }],
        ['raw', '함정 발동', { t: `[함정 발동] ${Z}부터 처치: 오래 두면 사라지니 T2 · D1 · D2 · D3 · D4가 바로 잡습니다.`, s: '나마즈오 먼저', aggro: 'none', out: [Z], go: { T1: [-10, 34], T2: [46, 10], D1: [40, -20], D2: [58, 16], D3: [24, 40], D4: [56, 40], H1: [-10, 58], H2: [14, 58] }, tg: { T2: Z, D1: Z, D2: Z, D3: Z, D4: Z } }],
        ['raw', '날려버리기', { t: `[날려버리기 대비] ${B} 잡기: 모두 준비가 되면 T1이 먼저 때려 북쪽으로 돌립니다.`, s: '준비되면 시작', home: 1 }],
        ['cone', '날려버리기', 120, 8.42, { go: { T1: [-46, -4], D1: [-26, 18] } }], ['floor', '내동댕이', 6, { at: [[-40, 26], [26, 48], [34, -18]], go: { T2: [54, -52] } }]] }); };

  const add = def => { const set = H.add(Object.assign({ RN: RN.slice() }, def)); // 카드에 적은 「같이 나오는 기술」을 이어 줌
    def.PH.forEach((ph, i) => ph.cards.forEach((c, k) => { if (c.more && set.PH[i] && set.PH[i].cards[k]) set.PH[i].cards[k].more = c.more.slice(); })); return set; };
  window.JamVA = Object.assign({ U, RN, P, R1, HOME, ENTRY, SPREAD, RING, card, basic, foe, jo, CLU, spinCone, add, chain: H.chain, c: { RED, GOLD, PURP, STACK, GREEN, BLUE, ORNG }, FLASH: { c: '#f66', a: 0.16 }, HIT: { c: RED, a: 0.24 } , S }, COMMON);
})();
