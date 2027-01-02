/* 🌀 특수필드 — 입구 「특수필드」 아이콘 페이지 (S3)
 *   window.JamField.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: 🏰 딥던전 · 🌀 에우레카 · ⚔️ 보즈야 · 🌙 초승달
 *   딥던전 = field-dd.js (탭 · 에우레카 오르토스를 처음 열 때만 받음 · 데이터 data/field/dd/*.json · 저장은 S.dk · S.df = 이 브라우저에만)
 *   받는 쪽: window.JamOpenAt = { k:'field', tab, dd:'potd'|'hoh'|'eo'|'pt', floor } + 'jam:openat' 이벤트
 *   에우레카 = 지도 우선: 위 띠(에오르제아 시간 · 낮/밤 · 날씨 8칸) → 왼쪽 마물 목록(지금 가능 순) ↔ 큰 지도 · 고른 마물 카드
 *              → 「이 구간에서 할 일」 · 「알아 두기」 · 발데시온 무기고
 *   에우레카 레이더 = field-room.js (에우레카 안 탭 · S.room · 처음 열 때만 받음 · 가입 없이 쓰는 실시간 방 · 저장은 방에만)
 *   보즈야 = field-bz.js (탭을 처음 열 때만 받음 · 데이터 data/field/bozja.json · 저장은 S.bz = 이 브라우저에만)
 *   초승달 = field-cr.js (탭을 처음 열 때만 받음 · 데이터 data/field/cres.json · 저장은 S.cr = 이 브라우저에만)
 *   데이터: data/field/eureka.json (한섭 게임 데이터 번호로 이름 맞춤)
 *   지도 좌표 → 그림 위 위치: (좌표 − 1) × (sf / 100) / 41 — gath.js 와 같음 (게임 좌표는 이미 오프셋이 반영된 값)
 *   날씨: 표준 에오르제아 날씨 계산식 (한 칸 = 8 에오르제아 시 = 실제 23분 20초)
 *   저장: 화면 상태만 이 브라우저(localStorage) · 마물 나온 때 체크는 「에우레카 레이더」에서만
 *   권한: field(입구) · field.eureka(에우레카 탭) · field.bz(보즈야 탭) · field.cr(초승달 탭) · field.dd(딥던전 탭) · field.room(에우레카 레이더)
 */
(() => {
  'use strict';
  if (window.JamField) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.field.v1';
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 미끄러지는 알약 — 묶음 안 선택된 칸 아래로 바탕이 미끄러져 감 (움직임 줄이기 설정이면 바로 · 선택 없으면 숨김)
  const SLM = {};
  function slide(scope, gs, on) {
    if (!scope) return;
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scope.querySelectorAll(gs).forEach((g, gi) => {
      let k = g.querySelector(':scope>.sld'); if (!k) { k = document.createElement('i'); k.className = 'sld'; k.setAttribute('aria-hidden', 'true'); g.prepend(k); }
      const b = g.querySelector(on), key = gs + (g.getAttribute('aria-label') || gi);
      if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete SLM[key]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SLM[key], mv = fr && !rm && fr.join() !== to.join();
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.borderRadius = getComputedStyle(b).borderRadius;
      k.style.transition = 'none'; put(mv ? fr : to); void k.offsetWidth; k.style.transition = ''; if (mv) put(to);
      k.style.opacity = '1'; SLM[key] = to;
      if (mv) { b.classList.remove('sld-go'); void b.offsetWidth; b.classList.add('sld-go'); }
    });
  }
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready || window.JamAuth.can(k) !== 'h';
  const TABS = [['dd', '🏰', '딥던전', 0], ['eureka', '🌀', '에우레카', 0], ['bz', '⚔️', '보즈야', 0], ['cr', '🌙', '초승달', 0]];
  const EL = { 불: 'var(--e-fire)', 얼음: 'var(--e-ice)', 바람: 'var(--e-wind)', 땅: 'var(--e-earth)', 번개: 'var(--e-bolt)', 물: 'var(--e-water)' };
  const WX = { 맑음: '☀️', 쾌청: '☀️', 폭풍: '🌪️', 폭우: '🌧️', 비: '🌧️', 눈: '❄️', 눈보라: '🌨️', 안개: '🌫️', '요마의 안개': '🌫️', 번개: '⚡', 뇌우: '⛈️', 작열파: '🔥', 그림자바람: '🌬️' };
  let D = null, dP = null, host = null, root = null, S = null, tickT = 0, popT = 0;

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, rt{탭: 오른쪽 칸}, cl(설명 닫음), au(저절로 고른 마물), z(지역 순번), sel(고른 마물 돌발 번호), pt(설명 탭 0 부르기 · 1 기믹 · 2 보상), q, ord:'t'|'lv', L:{ae,nm,tr,ar}, ba(무기고 펼침), arm(무기고 탭), box(상자 확률 탭), bxs(상자 확률: 고른 상자 · 순서), lz(로고스 지역) }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'eureka', z: 0, sel: 0, q: '', ord: 't', L: { ae: 1, nm: 1, tr: 1, ar: 1 }, arm: 0, lz: '', dk: 'potd', df: {} }, j && j.v === 1 ? j : {});
    if (!o.L || typeof o.L !== 'object') o.L = { ae: 1, nm: 1, tr: 1, ar: 1 };
    delete o.done; delete o.band; // 예전 체크 · 레벨 구간 (지운 기능)
    if (typeof o.dk !== 'string' || o.dk === 'start') o.dk = 'potd';
    if (!o.df || typeof o.df !== 'object') o.df = {}; delete o.db;
    if (!o.rt || typeof o.rt !== 'object') o.rt = {}; o.cl = 0; if (o.au) o.sel = o.au = 0;
    for (const k of ['bz', 'cr']) { const b = o[k]; if (b && typeof b === 'object') { b.cl = 0; if (b.au) { b.s = ''; b.au = 0; } } }
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { q: '' }))); } catch (e) {} }
  function badge() { const b = root && root.querySelector('.jfd .sv'); if (b) b.textContent = '💾 이 브라우저에만 저장'; } // 보즈야 · 초승달 체크

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(BASE + 'data/field/eureka.json?v=' + VER).then(r => { if (!r.ok) throw new Error('에우레카 자료를 못 받았어요'); return r.json(); }).then(j => { prep(j); return (D = j); }).catch(e => { dP = null; throw e; }));
  }
  const XYR = /\((\d+\.\d), (\d+\.\d)\)/g; // 글 속 좌표
  // 마물마다 조건(날씨 · 밤)을 한 모양으로 모아 둠
  function prep(j) {
    for (const z of j.zones) {
      z.short = (String(z.ko).match(/:\s*(.+?)\s*지대/) || [])[1] || z.ko;
      z.areas = (z.markers || []).filter(m => m.kind === 'area' && m.x);
      for (const n of z.nms) {
        const t = n.trig || {}, c = n.cond || {};
        n.w = [...new Set([].concat(c.weather || [], t.weather || []))];
        n.night = !!(t.night || c.time);
        n.lv0 = Array.isArray(n.lv) ? n.lv[0] : +n.lv;
        n.els = String(n.el || '').split(/\s*·\s*/).filter(Boolean);
      }
      z.bands = (z.level || []).map(b => { const m = String(b.lv).split(/[~\-]/).map(Number); return [m[0], m[1] || m[0]]; });
      z.steps = (z.story || []).map(s => ({ lv: s.elementalLevel != null ? s.elementalLevel : s.level, h: s.h, b: s.b, pts: s.b.flatMap(t => [...t.matchAll(XYR)].map(m => [+m[1], +m[2]])), un: s.unlocks || '', go: s.go || null }));
    }
  }
  const zone = () => D.zones[Math.max(0, Math.min(D.zones.length - 1, S.z | 0))];

  /* ---------- 시간 · 날씨 ---------- */
  const P = 1400000, H = 175000; // 날씨 한 칸 = 8 에오르제아 시 · 에오르제아 1시 = 실제 175초
  function wChance(ms) { const u = Math.floor(ms / 1000), bell = Math.floor(u / 175), inc = (bell + 8 - (bell % 8)) % 24, days = Math.floor(u / 4200) >>> 0, base = (days * 100 + inc) >>> 0, s1 = ((base << 11) ^ base) >>> 0, s2 = ((s1 >>> 8) ^ s1) >>> 0; return s2 % 100; }
  function wAt(z, ms) { const ch = wChance(ms); let a = 0; for (const [n, r] of z.weather) { a += r; if (ch < a) return n; } return z.weather[z.weather.length - 1][0]; }
  const etH = ms => Math.floor(ms / H) % 24, etM = ms => Math.floor((ms % H) / H * 60);
  const isNight = ms => { const h = etH(ms); return h >= 19 || h < 6; };
  const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const mins = (ms, now) => { const m = Math.max(0, Math.round((ms - now) / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; };
  const okAt = (z, n, ms) => (!n.w.length || n.w.includes(wAt(z, ms))) && (!n.night || isNight(ms));
  // 지금 되면 {live, until} · 아니면 {next} · 조건 없으면 {any}
  function stat(z, n, now) {
    if (!n.w.length && !n.night) return { any: true };
    const s = Math.floor(now / H) * H;
    if (okAt(z, n, now)) { let e = s + H; for (let i = 0; i < 400 && okAt(z, n, e); i++) e += H; return { live: true, until: e }; }
    for (let i = 1; i < 2400; i++) { const m = s + i * H; if (okAt(z, n, m)) return { next: m }; }
    return {};
  }
  function stPill(s, now) {
    if (s.any) return '';
    if (s.live) return `<span class="pl ok">지금 가능 · ${mins(s.until, now)} 남음</span>`;
    if (s.next) return `<span class="pl ac">${mins(s.next, now)} 뒤 · ${hm(s.next)}</span>`;
    return '';
  }
  const wxPill = w => `<span class="pl wx">${esc(w)}</span>`;
  // 지역 왕 마물: 고대무기 재료(파주주 깃털 · 로우히의 얼음 조각 · 펜테실레이아의 불씨 · 수정룡의 비늘)를 주는 마물
  const KING = new Set([1329, 1364, 1404, 1423]), CROWN = '<svg class="kg" viewBox="0 0 20 16" role="img" aria-label="지역 왕 마물"><path d="M2.600 14.500 1 4.200l5 3.600L10 1l4 6.800 5-3.600-1.600 10.300z"/></svg>';
  const shortPill = (s, now) => s.any ? '' : s.live ? `<span class="pl ok">${mins(s.until, now)} 남음</span>` : s.next ? `<span class="pl ac" title="${hm(s.next)}">${mins(s.next, now)} 뒤</span>` : ''; // 목록 한 줄용
  // 날씨 · 밤 조건이 누구 것인지: 밤은 늘 조건 몬스터, 날씨는 조건 몬스터에 적힌 것만 그쪽이고 나머지는 마물 자신
  const whoL = (n, full) => { const t = n.trig && n.trig.ko ? n.trig : null, tw = t && t.weather || [], my = n.w.filter(w => !tw.includes(w)), a = [...(t && n.night ? ['밤'] : []), ...n.w.filter(w => tw.includes(w))]; if (!t && n.night) my.push('밤'); return [...(a.length ? [`${full ? `쫄(${t.ko})` : '쫄'}이 ${a.join(' · ')}에만 떠요`] : []), ...(my.length ? [`본몹이 ${my.join(' · ')}에만 떠요`] : [])]; };
  const condPills = n => n.w.map(wxPill).join('') + (n.night ? '<span class="pl warn">밤</span>' : '');
  const xy = (x, y) => x != null && x !== '' ? `<span class="xy">${(+x).toFixed(1)}, ${(+y).toFixed(1)}</span>` : '';
  const dots = n => n.els.map(e => `<i class="el" style="background:${EL[e] || '#888'}"></i>`).join('');
  const chk = '<span class="pl ck2">확인 중</span>';

  /* ---------- 지도 ---------- */
  const pct = (v, z) => (v - 1) * (z.sf || 100) / 100 / 41 * 100;
  const at = (z, x, y) => `left:${pct(x, z).toFixed(3)}%;top:${pct(y, z).toFixed(3)}%`;
  // 조건 몬스터가 모여 있는 곳 [[x, y, 반지름], …] (자료에 폭이 없으면 좌표 둘레 1.2칸)
  const areasOf = n => n.trig && n.trig.x ? n.trig.ar || [[n.trig.x, n.trig.y, 1.2]] : [];
  function mapHtml(z, now) {
    const L = S.L, sel = z.nms.find(n => n.fate === S.sel);
    let h = `<div class="map" data-pz="fd:${esc(z.ko)}"><div class="ml" data-pz-layer><img alt="${esc(z.ko)} 지도" src="${MAPURL(z.img)}" draggable="false"><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">`;
    h += '</svg>';
    if (L.ar) h += z.areas.map(a => `<span class="mk ar" style="${at(z, a.x, a.y)}">${esc(a.ko)}</span>`).join('');
    if (L.tr) h += z.nms.filter(n => n.trig && n.trig.x && n !== sel).map(n => `<span class="mk tr" style="${at(z, n.trig.x, n.trig.y)}" aria-label="조건 몬스터 ${esc(n.trig.ko)}"></span>`).join('');
    const A = sel ? areasOf(sel) : []; // 고른 마물의 조건 몬스터가 모여 있는 곳 = 보라 동그라미 + 몹 사진 이름표
    h += A.map(a => `<span class="mk tga" style="${at(z, a[0], a[1])};width:${(a[2] * 2 * (z.sf || 100) / 100 / 41 * 100).toFixed(2)}%"></span>`).join('');
    if (L.ae) h += (z.aetherytes || []).map(a => `<span class="mk ae" style="${at(z, a.x, a.y)}" aria-label="에테라이트 ${esc(a.ko)}"></span>`).join('');
    if (L.nm || sel) h += z.nms.filter(n => n.x && (L.nm || n === sel)).map(n => { const s = stat(z, n, now);
      return `<button type="button" class="mk nm${KING.has(n.fate) ? ' kng' : ''}${s.live ? ' live' : ''}${n === sel ? ' sel' : ''}" data-sel="${n.fate}" style="${at(z, n.x, n.y)};background:${EL[n.els[0]] || '#777'}" aria-label="${esc(n.ko)} Lv ${n.lv0}">${KING.has(n.fate) ? CROWN : ''}${n.lv0}</button>`; }).join('');
    h += A.map((a, i) => `<span class="mk tgp" style="${at(z, a[0], a[1])}"><i></i><span class="tgb">${sel.ph & 2 ? `<img src="${BASE}assets/eumob/t${sel.fate}.webp?v=${VER}" alt="">` : ''}<span><b>${esc(sel.trig.ko)}</b><small>${A.length > 1 ? `잡을 곳 ${i + 1}` : '여기서 잡기'}</small></span></span></span>`).join('');
    // 「할 일」 탭에서만 보이는 번호 (바로 옆 자리는 하나만) · 누른 좌표
    const sp = []; z.steps.forEach(s => s.pts.forEach(p => { if (!sp.some(o => o[2] === s.lv && Math.hypot(o[0] - p[0], o[1] - p[1]) < 1)) sp.push([p[0], p[1], s.lv]); })); if (z.forge) sp.push([z.forge.x, z.forge.y, z.forge.lv]);
    h += sp.map(p => `<button type="button" class="mk stm${PG && PG.x === p[0] && PG.y === p[1] ? ' on' : ''}" data-goxy="${p[0]},${p[1]}" style="${at(z, p[0], p[1])}" aria-label="레벨 ${p[2]} 할 일 자리">${p[2]}</button>`).join('');
    if (PG && PG.z === z) h += `<span class="mk ping" style="${at(z, PG.x, PG.y)}"></span>${PG.n ? `<span class="mk tl" style="${at(z, PG.x, PG.y)}">${esc(PG.n)}</span>` : ''}`;
    return h + '</div><span class="mmsg">지도 불러오는 중…</span></div>';
  }
  let PG = null; // 할 일 · 좌표를 눌러 지도에 찍은 자리 { z, x, y, n }
  // 조건 몬스터 사진 이름표: 동그라미 밖 빈자리에 두고 가는 선으로 이음 (번호 · 지도 단추 · 다른 이름표를 안 가리게)
  function placeTp(m, R) {
    const T = [...m.querySelectorAll('.mk.tgp')]; if (!T.length) return;
    const C = [...m.querySelectorAll('.mk.tga')], rel = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
    const obs = [...m.querySelectorAll('.mk.nm,.mk.ae,.mk.tga')].map(rel), ui = [...m.querySelectorAll(':scope>.pz-ct,:scope>.pz-rs')].map(rel);
    const over = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
    const N = [...m.querySelectorAll('.mk.nm:not(.sel),.mk.ae')].map(rel); // 가는 선이 다른 번호 위를 지나가는지
    const cross = (x, y, dx, dy, r0, o) => { const L = Math.hypot(dx, dy), ox = o[0] + o[2] / 2 - x, oy = o[1] + o[3] / 2 - y, t = (ox * dx + oy * dy) / L; return t > r0 && t < L && Math.abs(ox * dy - oy * dx) / L < o[2] / 2 + 2; };
    T.forEach((t, i) => {
      const b = t.querySelector('.tgb'), ln = t.querySelector('i'), c = rel(C[i]), cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, w = b.offsetWidth, h = b.offsetHeight, rr = c[2] / 2;
      const off = cx < 0 || cy < 0 || cx > R.width || cy > R.height; t.style.visibility = off ? 'hidden' : ''; if (off) return;
      let best = null;
      for (const g of [12, 30, 50, 75, 105]) for (let k = 0; k < 16; k++) { // 동그라미 밖 16방향 · 가까운 곳부터
        const ux = Math.cos((k - 4) * Math.PI / 8), uy = Math.sin((k - 4) * Math.PI / 8), dx = ux * (rr + g + w / 2 * Math.abs(ux)), dy = uy * (rr + g + h / 2 * Math.abs(uy)), q = [cx + dx - w / 2 - 3, cy + dy - h / 2 - 3, w + 6, h + 6];
        const out = q[0] < 2 || q[1] < 2 || q[0] + q[2] > R.width - 2 || q[1] + q[3] > R.height - 2;
        const sc = (out ? 1e6 : 0) + ui.reduce((s, o) => s + over(q, o) * 8, 0) + obs.reduce((s, o) => s + (over(q, o) ? 120 + over(q, o) : 0), 0) + g * 2 + N.reduce((s, o) => s + (cross(cx, cy, dx, dy, rr, o) ? 70 : 0), 0);
        if (!best || sc < best.sc) best = { sc, dx, dy, q };
      }
      const L = Math.hypot(best.dx, best.dy), a = Math.atan2(best.dy, best.dx);
      b.style.transform = `translate(calc(-50% + ${best.dx.toFixed(1)}px),calc(-50% + ${best.dy.toFixed(1)}px))`;
      ln.style.cssText = `left:${(Math.cos(a) * rr).toFixed(1)}px;top:${(Math.sin(a) * rr).toFixed(1)}px;width:${Math.max(0, L - rr).toFixed(1)}px;transform:rotate(${a.toFixed(3)}rad)`;
      obs.push(best.q);
    });
  }
  // 지역 이름표가 표시 · 다른 이름표와 겹치지 않게 자리를 옮김 (자리가 없으면 숨김)
  function fixLabels() {
    if (!root) return;
    root.querySelectorAll('.jfd .map').forEach(m => {
      if (S.tab === 'bz' && BZ) BZ.spread(m);
      if (S.tab === 'cr' && CR) CR.spread(m);
      const R = m.getBoundingClientRect(); if (!R.width) return;
      const box = e => { const r = e.getBoundingClientRect(); return [r.left - R.left, r.top - R.top, r.width, r.height]; };
      placeTp(m, R);
      const obs = [...m.querySelectorAll('.mk.ae,.mk.nm,.mk.tr,.mk.tl,.tgb,.mk.tga,.mk.bzbig,.mk.crbig')].map(e => { const b = box(e); return [b[0] - 2, b[1] - 2, b[2] + 4, b[3] + 4]; });
      const placed = [], ov = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
      m.querySelectorAll('.mk.ar').forEach(e => {
        e.style.display = ''; e.style.transform = 'translate(-50%,-50%)'; const b = box(e), w = b[2], h = b[3];
        const c = [[0, 0], [0, h + 2], [0, -h - 2], [w / 2 + 14, 0], [-w / 2 - 14, 0], [0, 2 * h + 4], [0, -2 * h - 4], [w / 2 + 14, h + 2], [-w / 2 - 14, h + 2]].find(([dx, dy]) => { const r = [b[0] + dx, b[1] + dy, w, h]; return r[0] >= 0 && r[1] >= 0 && r[0] + w <= R.width && r[1] + h <= R.height && !obs.some(o => ov(r, o)) && !placed.some(o => ov(r, o)); });
        if (!c) { e.style.display = 'none'; return; }
        e.style.transform = `translate(calc(-50% + ${c[0]}px),calc(-50% + ${c[1]}px))`; placed.push([b[0] + c[0], b[1] + c[1], w, h]);
      });
    });
  }
  function wireMap() {
    const mp = root && root.querySelector('.jfd .map'); if (!mp) return;
    if (window.JamPZ) window.JamPZ.restore(mp); // 다시 그려도 확대 상태 그대로
    const im = mp.querySelector('img'), msg = mp.querySelector('.mmsg');
    const ok = () => { mp.classList.add('ok'); if (msg) msg.remove(); fixLabels(); };
    if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    fixLabels();
  }

  /* ---------- 그리기 ---------- */
  const pill = (cls, t) => `<span class="pl ${cls}">${esc(t)}</span>`;
  // 한 줄 날씨 띠 (에우레카 · 보즈야 · 초승달) o = { wx 그림표, nt 밤인지, go 날씨 화면 열쇠, who(날씨) 그때 나오는 마물 }
  function strip1(z, now, o) {
    const s = Math.floor(now / P) * P, W = o.wx || WX; let h = '';
    for (let i = 0; i < 6; i++) { const m = s + i * P, w = wAt(z, m), who = o.who && o.who(w); h += `<span class="wc${i ? '' : ' cur'}" title="${i ? hm(m) + '부터' : '지금'}${who ? ' · ' + esc(who) : ''}"><b class="nw">${W[w] ? W[w] + ' ' : ''}${esc(w)}</b><small class="nw">${i ? mins(m, now) + ' 뒤' : '지금'}</small></span>`; }
    return `<span class="cl" title="에오르제아 시간"><b>${String(etH(now)).padStart(2, '0')}:${String(etM(now)).padStart(2, '0')}</b><i>${o.nt ? '🌙' : '☀️'}</i></span><div class="wl">${h}</div>${o.go ? `<button type="button" class="wxgo" data-wxgo="${o.go}">더 보기</button>` : ''}`;
  }
  function strip(z, now) { // 직접 고른 마물이 있으면 그 마물 조건으로 날씨 화면을 엶
    const sn = S.au ? null : z.nms.find(n => n.fate === S.sel);
    return strip1(z, now, { nt: isNight(now), go: z.territory ? (sn && sn.w.length ? `nm:${sn.fate}:${z.territory}` : `z:${z.territory}`) : '' });
  }
  function sorted(z, now) {
    const L = z.nms.map(n => ({ n, s: stat(z, n, now) }));
    const k = x => x.s.live ? 0 : x.s.next ? 1 : 2;
    if (S.ord === 'lv') return L.sort((a, b) => a.n.lv0 - b.n.lv0);
    return L.sort((a, b) => k(a) - k(b) || (a.s.live ? a.s.until - b.s.until : 0) || (a.s.next || 0) - (b.s.next || 0) || a.n.lv0 - b.n.lv0);
  }
  function listHtml(z, now) {
    const q = S.q.trim();
    const L = sorted(z, now).filter(({ n }) => !q || [n.ko, n.fk, n.trig && n.trig.ko].some(t => t && t.includes(q)));
    const live = z.nms.filter(n => stat(z, n, now).live).length;
    const els = ['불', '얼음', '바람', '땅', '번개', '물'].filter(e => z.nms.some(n => (n.els || []).includes(e)));
    const head = `<div class="lh"><b class="nw">마물 ${z.nms.length}마리</b>${live ? pill('ok', '지금 가능 ' + live) : ''}<span class="elg" aria-label="점 색 = 마물 속성">${els.map(e => `<span class="nw"><i class="el" style="background:${EL[e]}"></i>${e}</span>`).join('')}</span><span class="ord"><button type="button" class="${S.ord !== 'lv' ? 'on' : ''}" data-ord="t">나오는 때</button><button type="button" class="${S.ord === 'lv' ? 'on' : ''}" data-ord="lv">레벨</button></span></div>`;
    if (!L.length) return head + '<div class="none">찾는 마물이 없어요</div>';
    return head + `<div class="its">${L.map(({ n, s }) => `<div class="it${KING.has(n.fate) ? ' kng' : ''}${S.sel === n.fate ? ' sel' : ''}"><button type="button" class="ib" data-sel="${n.fate}"><span class="r1"><span class="lvn">${n.lv0}</span>${dots(n)}${KING.has(n.fate) ? CROWN : ''}<span class="nmn">${esc(n.ko)}</span>${condPills(n)}<span class="r2">${s.any ? '<span class="anyt">언제나</span>' : shortPill(s, now)}</span></span></button></div>`).join('')}</div>`;
  }
  // 기믹 그림 (보라 점 = 보스 · 주황 = 위험한 곳 · 초록 = 안전한 곳)
  const MO = '#ff8a5c', MB = '<circle cx="20" cy="20" r="4.2" fill="#7c5cf0"/>', AR = 'fill="none" stroke="#e8752f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"';
  const MI = {
    fan: `<path d="M20 32 6 12a17 17 0 0 1 28 0z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="32" r="4.2" fill="#7c5cf0"/>`,
    back: `<path d="M20 10 6 30a17 17 0 0 0 28 0z" fill="${MO}" fill-opacity=".85"/><path d="m20 2.5 6.5 8.5h-13z" fill="#7c5cf0"/>`,
    both: `<path d="M20 20 8 7a17 17 0 0 1 24 0zM20 20 8 33a17 17 0 0 0 24 0z" fill="${MO}" fill-opacity=".85"/>${MB}`,
    out: `<circle cx="20" cy="20" r="14" fill="${MO}" fill-opacity=".85"/>${MB}`,
    ring: `<path d="M20 4a16 16 0 1 0 0 32 16 16 0 0 0 0-32zm0 8.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="20" r="7" fill="#22b07d" fill-opacity=".35"/>${MB}`,
    pt: `<circle cx="13" cy="14" r="8" fill="${MO}" fill-opacity=".85"/><circle cx="28" cy="25" r="8" fill="${MO}" fill-opacity=".85"/><circle cx="12" cy="31" r="4" fill="${MO}" fill-opacity=".5"/>`,
    line: `<path d="M14.5 5h11v25h-11z" fill="${MO}" fill-opacity=".85"/><circle cx="20" cy="33" r="4.2" fill="#7c5cf0"/>`,
    eye: `<path d="M4 20q16-19 32 0-16 19-32 0z" fill="${MO}" fill-opacity=".35" stroke="#e8752f" stroke-width="2.6" stroke-linejoin="round"/><circle cx="20" cy="20" r="5.2" fill="#e8752f"/>`,
    stack: `<circle cx="20" cy="20" r="14" fill="#22b07d" fill-opacity=".22" stroke="#22b07d" stroke-width="2" stroke-dasharray="4 3"/><g fill="#1d9c6e"><circle cx="20" cy="14.5" r="3.8"/><circle cx="14.5" cy="23.5" r="3.8"/><circle cx="25.5" cy="23.5" r="3.8"/></g>`,
    pull: `${MB}<path d="M3 20h9M8.5 15.5 13 20l-4.5 4.5M37 20h-9M31.5 15.5 27 20l4.5 4.5M20 3v9M15.5 8.5 20 13l4.5-4.5M20 37v-9M15.5 31.5 20 27l4.5 4.5" ${AR} style="stroke-width:2.6"/>`,
    kb: `${MB}<path d="M12.5 20H4M8 15.5 3.5 20 8 24.5M27.5 20H36M32 15.5l4.5 4.5-4.5 4.5M20 12.5V4M15.5 8 20 3.5 24.5 8M20 27.5V36M15.5 32l4.5 4.5 4.5-4.5" ${AR} style="stroke-width:2.6"/>`,
    up: `<ellipse cx="20" cy="31" rx="12" ry="5" fill="${MO}" fill-opacity=".5"/><path d="M20 28V6M12.5 13 20 5.5 27.5 13" ${AR}/>`,
    walk: `<path d="M9 34V20a8 8 0 0 1 8-8h14M24.5 5 32 12l-7.5 7" ${AR}/>`,
    add: `<circle cx="20" cy="15" r="6.5" fill="${MO}"/><circle cx="10.5" cy="27.5" r="5.2" fill="${MO}" fill-opacity=".75"/><circle cx="29.5" cy="27.5" r="5.2" fill="${MO}" fill-opacity=".75"/><g fill="#3b1c10"><circle cx="17.8" cy="14.5" r="1.2"/><circle cx="22.2" cy="14.5" r="1.2"/></g>`,
    orb: `<circle cx="20" cy="20" r="8" fill="${MO}"/><circle cx="17.5" cy="17.5" r="2.4" fill="#fff" fill-opacity=".75"/><circle cx="20" cy="20" r="14" fill="none" stroke="#e8752f" stroke-width="2.2" stroke-dasharray="4 4"/>`,
    tank: `<path d="M20 4.5 33 9v10.5c0 8-5.5 13-13 16-7.5-3-13-8-13-16V9z" fill="#4b83e8" fill-opacity=".9"/><path d="M20 11.5v16M13.5 18h13" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    buff: `<path d="m10 21 10-10 10 10M10 31l10-10 10 10" ${AR}/>`,
    all: `<rect x="5" y="5" width="30" height="30" rx="8" fill="${MO}" fill-opacity=".5"/><path d="M20 12v16M12 20h16" stroke="#22a06f" stroke-width="4.6" stroke-linecap="round"/>`,
    warn: `<path d="M20 5.5 36 33.5H4z" fill="#ffb84d" stroke="#e8942f" stroke-width="2" stroke-linejoin="round"/><path d="M20 15v8.5" stroke="#5a3208" stroke-width="3.2" stroke-linecap="round"/><circle cx="20" cy="28.6" r="1.9" fill="#5a3208"/>`,
    cross: `<path d="M14.5 4h11v10.5H36v11H25.5V36h-11V25.5H4v-11h10.5z" fill="${MO}" fill-opacity=".85"/>${MB}`,
    half: `<path d="M4 20a16 16 0 0 1 32 0z" fill="${MO}" fill-opacity=".85"/><path d="M4 20a16 16 0 0 0 32 0z" fill="#22b07d" fill-opacity=".3"/>${MB}`,
    far: `${MB.replace('cx="20" cy="20"', 'cx="8" cy="20"')}<path d="M15 20h18M27 13.5l6.5 6.5-6.5 6.5" ${AR}/>`,
    spread: `<g fill="${MO}" fill-opacity=".85"><circle cx="20" cy="9.5" r="6.5"/><circle cx="9.5" cy="28" r="6.5"/><circle cx="30.5" cy="28" r="6.5"/></g><g fill="#3b1c10"><circle cx="20" cy="9.5" r="2"/><circle cx="9.5" cy="28" r="2"/><circle cx="30.5" cy="28" r="2"/></g>`,
    ok: '<circle cx="20" cy="20" r="14" fill="#22b07d" fill-opacity=".22"/><path d="m12.5 20.5 5.2 5.2L28 15" fill="none" stroke="#1a9a6b" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  const miIc = k => `<svg viewBox="0 0 40 40" aria-hidden="true">${MI[k] || MI.warn}</svg>`;
  /* 보즈야 · 초승달 설명 칸 (에우레카와 같은 모양): 사진 위에 이름 → 알약 → 탭 → 글
   *   o = { n 이름, no 앞 번호 html, sub 이름 아래 [글…], ph [[그림 주소, 이름]…], x 닫기 속성, pills html, top 알약 아래 글 html, tabs [[칸 0·1·2, 이름, 개수, html]…] }
   *   칸 번호는 에우레카와 같음 (0 부르는 법 · 1 요령 · 2 받는 것) → 고른 탭을 기억 · 탭이 하나면 탭 없이 글만 */
  function peHtml(o) {
    const T = o.tabs.filter(t => t && t[3]), on = T.find(t => t[0] === S.pt) || T[0], P = o.ph || [];
    const fig = ([u, n]) => `<figure><img class="bg" src="${u}" alt="" aria-hidden="true" draggable="false"><img src="${u}" alt="${esc(n)} 생김새" draggable="false">${P.length > 1 ? `<figcaption>${esc(n)}</figcaption>` : ''}</figure>`;
    return `<div class="pop pe" role="region" aria-label="${esc(o.n)}"><div class="pel"><div class="phr ${P.length ? 'fit' : 'np'}">${P.length ? `<div class="phf">${P.map(fig).join('')}</div>` : ''}<button type="button" class="phx" ${o.x} aria-label="닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><div class="pht"><b class="${o.n.length > 11 ? 'lg' : ''}${o.n.length > 15 ? ' ll' : ''}">${o.no || ''}<span>${esc(o.n)}</span></b>${o.sub && o.sub.length ? `<small>${o.sub.map(t => `<span class="nw">${esc(t)}</span>`).join(' · ')}</small>` : ''}</div></div>
      ${o.pills ? `<div class="pcs">${o.pills}</div>` : ''}${o.top ? `<div class="pin">${o.top}</div>` : ''}</div>${perHtml(T.map(t => [t[0], t[1], t[2], t[3]]), on && on[0])}</div>`;
  }
  // T = [[번호, 이름, 개수, 글]…] · 넓으면 나란히 다 보이고(CSS), 좁으면 탭으로 하나씩
  function perHtml(T, on) {
    if (!T.length) return '';
    return `<div class="per">${T.length > 1 ? `<div class="ptw"><div class="ptb n${T.length}" role="tablist" aria-label="설명"><i class="sld" aria-hidden="true"></i>${T.map(t => `<button type="button" role="tab" class="ptn${t[0] === on ? ' on' : ''}" data-pt="${t[0]}" aria-selected="${t[0] === on}">${t[1]}${t[2] ? `<em>${t[2]}</em>` : ''}</button>`).join('')}</div></div>` : ''}<div class="pbs n${T.length}">${T.map(t => `<div class="pbd${t[0] === on ? ' on' : ''}" data-t="${t[0]}"><h5 class="ph5">${t[1]}</h5>${t[3]}</div>`).join('')}</div></div>`;
  }
  // mech = { ko 기술 이름(없어도 됨), do 할 일, d 설명, k 그림 }
  function mechHtml(n) {
    const M = n.mech || [], un = (n.unverified || []).includes('mech');
    if (!M.length) return '<div class="none">기믹 설명 준비 중</div>';
    return `${un ? `<div class="pun">${chk}<span>이용자 자료로 정리했어요. 실제와 조금 다를 수 있어요.</span></div>` : ''}${M.map(m => `<div class="pm"><svg viewBox="0 0 40 40" aria-hidden="true">${MI[m.k] || MI.warn}</svg><div>${m.ko || m.en || m.unverified ? `<i>${esc(m.ko || m.en || '')}${m.unverified ? chk : ''}</i>` : ''}<b>${esc(m.do)}</b><p>${esc(m.d)}</p></div></div>`).join('')}`;
  }
  const eul = w => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c % 28 ? '을' : '를'); };
  // 부르는 법: 조건 몬스터 → 몇 마리 → 순서 (조건은 자료의 날씨 · 밤에서)
  function callHtml(n, lite) { // lite = 레이더: 사진 · 자리는 따로 보여 주니 순서만
    const t = n.trig && n.trig.ko ? n.trig : null, tw = t && t.weather || [], cw = (n.cond && n.cond.weather || []).filter(w => !tw.includes(w)), st = [];
    if (t) st.push(tw.length ? `<b>${esc(tw.join(' · '))} 날씨</b>에만 나오는 ${esc(eul(t.ko))} 잡으세요` : t.night ? `<b>밤(에오르제아 19시~6시)</b>에만 나오는 ${esc(eul(t.ko))} 잡으세요` : `<b>${esc(eul(t.ko))}</b> 잡으세요. 아무 때나 있어요`);
    if (lite && t && t.n) st.push(`<b>${esc(t.n)}마리</b>쯤 잡으면 나와요 <span class="nw">(이용자 경험)</span>`);
    if (cw.length && t) st.push(`마물은 <b>${esc(cw.join(' · '))} 날씨</b>에만 나와요${n.call ? '' : '. 날씨가 오기 전에 미리 잡아 두세요'}`);
    if (n.call) st.push(esc(n.call));
    if (n.respawnMin) st.push(`한 번 나왔으면 <b>실제 ${Math.round(n.respawnMin / 60)}시간</b> 뒤에 다시 나올 수 있어요. ${lite ? '「나왔어요」를 누르면 모두의 화면에서 시간을 재요' : '「에우레카 레이더」에서 체크하면 시간을 재 드려요'}`);
    if (lite) return `${t ? '' : '<div class="pno">조건 몬스터 없이 조건이 맞으면 나와요</div>'}<ol class="pst">${st.map((x, i) => `<li><u>${i + 1}</u><span>${x}</span></li>`).join('')}</ol>`;
    return `${t ? `<div class="pcl">${n.ph & 2 ? `<img src="${BASE}assets/eumob/t${n.fate}.webp?v=${VER}" alt="${esc(t.ko)} 생김새" draggable="false">` : ''}<div><small class="nw">조건 몬스터</small><b class="nw">${esc(t.ko)}</b><span class="prw">${t.lv ? pill('', '레벨 ' + t.lv) : ''}${areasOf(n).map(a => xy(a[0], a[1])).join('')}</span></div></div><div class="pwh"><i></i><span>지도의 <b class="nw">보라 동그라미</b> ${areasOf(n).length > 1 ? `${areasOf(n).length}곳에 나와요. 가까운 곳에서 잡으세요` : '안에 모여 있어요'}</span></div>${t.n ? `<div class="pbg"><b class="nw">${esc(t.n)}마리</b><span><span class="nw">쯤 잡으면 나와요</span> <span class="nw">(이용자 경험)</span></span></div>` : ''}` : '<div class="pno">조건 몬스터 없이 조건이 맞으면 나와요</div>'}
      <ol class="pst">${st.map((x, i) => `<li><u>${i + 1}</u><span>${x}</span></li>`).join('')}</ol>`;
  }
  const dropHtml = n => n.drops && n.drops.length ? n.drops.map(x => `<div class="pdr"><span>${esc(x.ko)}</span>${x.n ? `<em class="nw">${fmt(x.n)}개</em>` : ''}</div>`).join('') : '<div class="none">보상 자료가 없어요</div>';
  const tipHtml = L => L && L.length ? `<div class="ptp">${L.map(x => `<p>💡 ${esc(x)}</p>`).join('')}</div>` : '';
  function popHtml(z, n, now) {
    const s = stat(z, n, now), pt = S.pt === 1 || S.pt === 2 ? S.pt : 0, T = n.tips || {};
    return `<div class="pop pe" role="region" aria-label="${esc(n.ko)}"><div class="pel"><div class="phr">${n.ph & 1 ? `<img src="${BASE}assets/eumob/${n.fate}.webp?v=${VER}" alt="${esc(n.ko)} 생김새" draggable="false">` : ''}<button type="button" class="phx" data-close aria-label="닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><div class="pht"><b class="${n.ko.length > 11 ? 'lg' : ''}">${dots(n)}${esc(n.ko)}</b><small><span class="nw">레벨 ${n.lv0}</span> · <span class="nw">돌발 「${esc(n.fk || '')}」</span>${n.x ? ` · <span class="nw">${n.x.toFixed(1)}, ${n.y.toFixed(1)}</span>` : ''}</small></div></div>
      <div class="pcs">${stPill(s, now)}${whoL(n, 1).map(w => `<span class="pl wx">${esc(w)}</span>`).join('')}${s.any ? pill('ok', '날씨 · 시간 상관없음') : ''}</div></div>${perHtml([[0, '부르기', 0, callHtml(n) + tipHtml(T.c)], [1, '기믹', (n.mech || []).length, mechHtml(n) + tipHtml(T.m)], [2, '보상', (n.drops || []).length, dropHtml(n) + tipHtml(T.r)]], pt)}</div>`;
  }
  /* ---------- 지도는 늘 보이고 오른쪽만 탭 (에우레카 · 보즈야 · 초승달이 같이 쓰는 틀) ----------
   *   o = { bar 구역 탭 html, strip 날씨 띠, map 지도 칸, T: [[열쇠, 그림, 이름, 글 html]…] } · 첫 칸 'ls' = 목록(.side) + 설명([data-r=dt])
   *   탭은 모두 그려 두고 보이는 것만 바꿈 → 누르면 바로 · 찾아오기(openAt)에서도 그대로 찾음 */
  const paneOf = T => { const k = S.rt[S.tab]; return T.some(t => t[0] === k) ? k : T[0][0]; };
  function shell(o) {
    const k = paneOf(o.T);
    return `<div class="fxt">${o.bar}<div class="card now" data-r="strip">${o.strip}</div></div>
      <div class="fxg" data-on="${k}"><div class="card mapc" data-r="map">${o.map}</div>
      <div class="card fxr"><div class="fxtb" role="tablist" aria-label="정보">${o.T.map(t => `<button type="button" role="tab" class="fxk${t[0] === k ? ' on' : ''}" data-fxk="${t[0]}" aria-selected="${t[0] === k}"><i aria-hidden="true">${t[1]}</i><span>${t[2]}</span></button>`).join('')}</div>
      <div class="fxb">${o.T.map(t => `<div class="fxp" role="tabpanel" data-fxp="${t[0]}"${t[0] === k ? '' : ' hidden'}>${t[3]}</div>`).join('')}</div></div></div>`;
  }
  const lsHtml = (side, dt) => `<div class="side">${side}</div><div class="dt" data-r="dt">${dt}</div>`;
  function slides() { slide(root, '.fxtb', '.fxk.on'); slide(root, '.zbar', '.zt.on'); slide(root, '.bands', '.lvb.on'); slide(root, '.ptb', '.ptn.on'); }
  function pane(k) {
    const g = root && root.querySelector('.fxg'); if (!g || !g.querySelector(`[data-fxp="${k}"]`)) return;
    S.rt[S.tab] = k; save(); if (g.dataset.on === k) return; g.dataset.on = k;
    g.querySelectorAll('.fxk').forEach(b => { const on = b.dataset.fxk === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    g.querySelectorAll('.fxp').forEach(e => { e.hidden = e.dataset.fxp !== k; }); slides();
  }
  // 지도 칸 = 화면에 남은 높이만큼 네모 (넓은 화면)
  function fit() {
    const g = root && root.querySelector('.fxg'); if (!g) return;
    const top = g.getBoundingClientRect().top + (host ? host.scrollTop : 0) + window.scrollY; g.style.setProperty('--fh', Math.max(540, Math.round(innerHeight - top - 20)) + 'px');
  }
  const box = (t, h, c) => `<section class="fxc${c ? ' ' + c : ''}"><h4>${t}</h4>${h}</section>`; // 글 묶음 하나
  const two = h => `<div class="fxk2">${h}</div>`;
  // 글 속 (x, y) → 누르면 지도에 찍히는 좌표 (map=false 면 글자만)
  const txt = (t, map) => esc(t).replace(XYR, (m, x, y) => map === false ? xy(x, y) : `<button type="button" class="xy go" data-goxy="${+x},${+y}">${x}, ${y}</button>`);
  const fu = (a, map) => `<ul class="fxu">${a.map(x => `<li>${txt(x, map)}</li>`).join('')}</ul>`;
  const fk = (a, map) => a.map(([k, v]) => `<div class="fxkv"><b>${esc(k)}</b><span>${txt(v, map)}</span></div>`).join('');

  /* ---------- 에우레카 칸들 ---------- */
  function sideHtml(z, now) {
    return `<input class="srch" type="search" placeholder="마물 · 조건 몬스터 찾기" value="${esc(S.q)}" aria-label="마물 찾기"><div class="lst" data-r="list">${listHtml(z, now)}</div>`;
  }
  function dtHtml(z, now) {
    const sel = z.nms.find(n => n.fate === S.sel);
    return sel ? popHtml(z, sel, now) : '<div class="phint">목록이나 지도에서 마물을 누르면 부르는 법 · 기믹 · 보상이 여기에 나와요</div>';
  }
  // 지도 위 표시 단추 (지도가 작으면 「표시」 하나로 접음)
  let LO = 0; const mlay = h => `<div class="mlay${LO ? ' op' : ''}"><button type="button" class="lay lmo" data-lmo aria-expanded="${!!LO}">${LO ? '접기' : '지도 표시'}</button>${h}</div>`;
  const LAY = [['nm', '마물', '<i class="sw-nm"></i>'], ['tr', '조건 몬스터', '<i class="sw-tr"></i>'], ['ae', '에테라이트', '<i class="sw-ae"></i>'], ['ar', '지역 이름', '<i class="sw-ar">가</i>']];
  function mapCard(z, now) {
    return `<div class="mbox">${mapHtml(z, now)}</div>${mlay(LAY.map(([k, t, i]) => `<button type="button" class="lay${S.L[k] ? '' : ' off'}" data-lay="${k}" aria-pressed="${!!S.L[k]}">${i}<span class="nw">${t}</span></button>`).join('') + `<span class="lgd"><i class="sw-lv"></i>지금 가능</span><span class="lgd">${CROWN}왕 마물</span>`)}`;
  }
  // 가는 길: 순서 + 지도 그림 (assets/eumap)
  const goHtml = (g, to) => `<div class="fgw">${fu(g.steps)}<div class="gfg" data-pz><div data-pz-layer><img src="./assets/eumap/${g.img}.webp" loading="lazy" draggable="false" alt="지열 연구실에서 ${esc(to)}까지 가는 길"></div></div></div><p class="tp">💡 ${esc(g.tip)}</p>`;
  // 할 일: 레벨 번호 순서 (이야기 · 사냥터 · 결정화)
  function stepsHtml(z) {
    const T = z.steps.map(s => ({ lv: s.lv, k: 0, h: esc(s.h), p: s.pts[0], b: fu(s.b) + (s.go ? goHtml(s.go, s.go.to) : '') + (s.un ? `<p class="un">🔓 ${esc(s.un)}</p>` : '') }));
    if (z.forge) { const g = z.forge; T.push({ lv: g.lv, k: 1, h: esc(g.ko), p: [g.x, g.y], b: goHtml(g, g.at) }); }
    z.level.forEach((b, i) => {
      const M = (b.mobs || []).filter(m => m.ko), chip = (m, j) => { const h = `<span class="nw">${esc(m.ko)}</span><em class="nw">Lv ${esc(String(m.lv).replace(/-\?\?$/, '~').replace('-', '~'))}</em>`, c = `mob${j > 3 ? ' mo' : ''}`; return m.x ? `<button type="button" class="${c}" data-goxy="${m.x},${m.y}" data-n="${esc(m.ko)}">${h}</button>` : `<span class="${c}">${h}</span>`; };
      const h = `<div class="hunt"><span class="cap">사냥터 ${esc(String(b.lv).replace('-', '~'))}${b.where && b.where.length ? ` · ${b.where.map(esc).join(' · ')}` : ''}</span><div class="mobs">${M.map(chip).join('')}${M.length > 4 ? `<button type="button" class="mob mr" data-more>+${M.length - 4}</button>` : ''}</div></div>`;
      const lv = z.bands[i][0], o = T.find(t => t.lv === lv && !t.k && !t.m); if (o) { o.m = 1; o.b += h; } else T.push({ lv, k: 2, h: '사냥하기', b: h });
    });
    T.sort((a, b) => a.lv - b.lv || a.k - b.k);
    return `<div class="fxss">${T.map(t => `<div class="fxs">${t.p ? `<button type="button" class="dot" data-goxy="${t.p[0]},${t.p[1]}" aria-label="지도에서 보기">${t.lv}</button>` : `<span class="dot${t.k === 2 ? ' h' : ''}">${t.lv}</span>`}<div><h4>${t.h}</h4>${t.b}</div></div>`).join('')}</div>`;
  }
  function doHtml(z) {
    const sync = (D.systems.overview.zones || []).find(x => x.ko === z.ko);
    return `<div class="fxn"><span>번호 · 좌표 · 몬스터를 누르면 지도에 표시돼요</span>${sync ? pill('ac', `레벨 맞춤 ${sync.syncCap}`) : ''}<button type="button" class="lecz" data-lec="${[12, 34, 37, 38][S.z | 0] || 12}">📖 그림으로 보기</button></div>${stepsHtml(z)}
      ${two(box('📍 에테라이트', `<div class="aes">${(z.aetherytes || []).map(a => `<button type="button" class="ae1" data-goxy="${a.x},${a.y}" data-n="${esc(a.ko)}"><i class="sw-ae"></i><b class="nw">${esc(a.ko)}</b><em class="nw">${a.unlockLv ? '레벨 ' + a.unlockLv : '시작 지점'}</em></button>`).join('')}</div>`) + box('⚔️ 사냥 요령', fu(D.sh.hunt)))}`;
  }
  function elHtml(z) {
    const h = D.sh, mg = D.systems.magia, e1 = (n, c) => `<span class="ec${c || ''}"><i class="el" style="background:${EL[n] || '#888'}"></i>${esc(n)}</span>`, f = (mg.facility.locations || []).find(l => l.zone === z.short);
    return two(box('🔮 속성 맞추기', `<div class="elt"><span>적 속성</span><span>때릴 때</span><span>맞을 때</span>${D.systems.elements.table.map(e => e1(e.enemy, ' me') + e1(e.attack) + e1(e.defense)).join('')}</div>${fu(h.el)}`)
      + box('⌨️ 쓰는 명령어', h.cmd.map(([c, t]) => `<div class="fxkv cmd"><code>${esc(c)}</code><span>${esc(t)}</span></div>`).join(''))
      + box('💠 한 속성에 넣은 마정석', `<div class="pwr">${h.pow.map((v, i) => `<div><b>+${v}%</b><i style="height:${v}%"></i><small class="nw">${i + 1}개</small></div>`).join('')}</div>${fu(h.mg)}`)
      + box('🔓 마정석 칸 여는 법', fk(h.slot, false) + `<p>${esc(h.slotn)}</p>${f ? `<p class="fac">${esc(z.short)} 마정석 배열기 ${txt(`(${f.x.toFixed(1)}, ${f.y.toFixed(1)})`)}</p>` : ''}`));
  }
  function lgHtml() {
    const lg = D.logos, h = D.sh, zs = [...new Set(lg.actions.map(a => a.zone).filter(Boolean))], lz = zs.includes(S.lz) ? S.lz : '', acts = lg.actions.filter(a => !lz || a.zone === lz), rate = lg.successRate || {};
    return `<div class="fxfl">${h.lg.map(([t, d], i) => `<div><u>${i + 1}</u><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}</div>
      ${two(box('📌 알아 둘 것', fu(h.lgn)) + box('🎲 기억을 여러 개 넣으면', `<div class="pwr">${Object.keys(rate).map(k => `<div><b>${rate[k]}%</b><i style="height:${rate[k]}%"></i><small class="nw">${esc(k)}개</small></div>`).join('')}</div><p>성공할 확률이에요. 피로스 · 히다토스 · 무기고에서만 써요.</p>`))}
      <div class="bands lzb"><button type="button" class="lvb${!lz ? ' on' : ''}" data-lz="">전체 ${lg.actions.length}</button>${zs.map(x => `<button type="button" class="lvb${lz === x ? ' on' : ''}" data-lz="${esc(x)}">${esc(x)} ${lg.actions.filter(a => a.zone === x).length}</button>`).join('')}</div>
      ${acts.some(a => a.recipesUnverified) ? '<p>「확인 중」 조합은 게임 안에서 한 번 더 확인해 주세요.</p>' : ''}
      <div class="acts">${acts.map(a => `<div class="act"><div class="ah"><b class="nw">${esc(a.ko)}</b>${pill(a.unlimited ? 'ok' : '', a.unlimited ? '횟수 제한 없음' : a.maxUses ? a.maxUses + '회' : '')}${a.zone ? pill('', a.zone) : ''}</div>
        ${a.jobs ? `<div class="aj">${esc(a.jobs)}</div>` : ''}<div class="ae2">${esc(a.effect || '')}</div>
        ${(a.recipes || []).length ? `<div class="rc">${a.recipes.map(r => `<span class="rcp">${(r.mnemes || []).map(m => `<span class="mn1">${esc(m.ko)}</span>`).join('<i>+</i>')}</span>`).join('<em>또는</em>')}${a.recipesUnverified ? chk : ''}</div>` : ''}</div>`).join('')}</div>`;
  }
  function rwHtml() {
    const kinds = [...new Set((D.rewards || []).map(r => r.kind))];
    return `<h4 class="fxh4">💎 아이템 · 교환</h4><div class="items">${(D.items || []).map(i => `<div class="itm"><div class="ah"><b class="nw">${esc(i.ko)}</b>${i.untradable ? pill('', '거래 불가') : pill('ok', '거래 가능')}</div>${i.use ? `<div class="ae2"><b>쓰는 곳</b> ${esc(i.use)}</div>` : ''}${i.where ? `<div class="ae2"><b>얻는 곳</b> ${esc(i.where)}</div>` : ''}${(i.exchange || []).map(x => `<div class="ae2">🔁 <b class="nw">${esc(x.npc)}</b> <span class="nw">${esc(x.zone || '')}</span> ${xy(x.x, x.y)} ${esc(x.rate || '')}${x.rateUnverified ? chk : ''}</div>`).join('')}</div>`).join('')}</div>
      ${kinds.map(k => `<h4 class="fxh4">${esc(k)}</h4><div class="rws">${D.rewards.filter(r => r.kind === k).map(r => `<div class="rw1"><b class="nw">${esc(r.ko)}</b><span>${esc(r.how || '')}</span></div>`).join('')}</div>`).join('')}`;
  }
  function knHtml() {
    const h = D.sh, ov = D.systems.overview, ent = ov.entry || {}, uq = ov.unlockQuest || {};
    return two(box('🚪 들어가기', `<div class="fxkv"><b>시작 퀘스트</b><span>「${esc(uq.ko)}」 · ${esc(uq.place)} ${esc(uq.npc)} ${xy(uq.x, uq.y)}<br>${esc(uq.req || '')}</span></div><div class="fxkv"><b>들어가는 곳</b><span>${esc(ent.place)} ${esc(ent.npc)} ${xy(ent.x, ent.y)}<br>파티는 파티장이 말을 걸어요. 모두 ${esc(ent.place)}에 있어야 해요</span></div>`)
      + box('📋 안에서의 규칙', fu(h.rule)) + box('💀 쓰러지면', fu(h.dead))
      + box('👑 마물 부르는 순서', `<ol class="pst">${h.call.map((x, i) => `<li><u>${i + 1}</u><span>${esc(x)}</span></li>`).join('')}</ol><div class="cnt">${D.systems.notoriousMonsters.call.count.map(([k, v]) => `<span><small>${esc(k)}</small><b class="nw">${esc(v)}</b></span>`).join('')}</div>${fu(h.calln)}`)
      + box('📜 마물 규칙', fu(h.nm)) + box('🙏 지켜 주세요', fu(h.man)) + box('🐰 행운토끼', fu(h.bun)) + box('🌱 처음 가는 분께', fk(h.tip)));
  }
  const acc = (id, t, body, open) => `<details class="acc" data-acc="${id}"${open ? ' open' : ''}><summary><span class="nw">${t}</span></summary><div class="bd">${body}</div></details>`;
  /* ---------- 무기고 (field-ba.js) — 탭을 처음 열 때만 받아 옴 ---------- */
  let baP = null;
  function bax() {
    const el = root && root.querySelector('[data-bax]'); if (!el) return;
    if (window.JamFieldBa) { window.JamFieldBa.mount(el, { S: () => S, save: () => save(), slide, esc, BASE, VER, MAPURL, ovni: () => { S.arm = 0; S.box = 0; S.z = D.zones.findIndex(z => z.key === 'hydatos'); S.sel = 1424; S.au = S.cl = 0; S.rt.eureka = 'ls'; S.q = ''; aimF = true; save(); draw(); aim(); } }); return; }
    if (!baP) baP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-ba.js?v=' + VER; s.onload = () => (window.JamFieldBa ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => bax()).catch(() => { baP = null; const e = root && root.querySelector('[data-bax] .none'); if (e) e.innerHTML = '무기고 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  /* ---------- 상자 확률 (field-box.js) — 에우레카 · 보즈야 · 초승달 탭이 같이 씀 ---------- */
  let bxP = null;
  function boxx() {
    const el = root && root.querySelector('[data-bxx]'); if (!el) return;
    if (window.JamFieldBox) { window.JamFieldBox.mount(el, el.dataset.bxx, { S: () => S, save: () => save(), esc, BASE, VER }); return; }
    if (!bxP) bxP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-box.js?v=' + VER; s.onload = () => (window.JamFieldBox ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => boxx()).catch(() => { bxP = null; const e = root && root.querySelector('[data-bxx] .none'); if (e) e.innerHTML = '상자 확률 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  /* ---------- 에우레카 레이더 (field-room.js) — 탭을 처음 열 때만 받아 옴 ---------- */
  let rmP = null;
  const inRoom = () => S.tab === 'eureka' && !!S.room && can('field.room');
  function roomx() {
    const el = root && root.querySelector('[data-rmx]'); if (!el) { if (window.JamFieldRoom) window.JamFieldRoom.off(); return; }
    if (window.JamFieldRoom) { window.JamFieldRoom.mount(el, { D, okAt, wAt, isNight, areasOf, hm, pct, patch, esc, BASE, VER, MAPURL, callHtml, whoL, mechHtml, dropHtml, tipHtml, back: () => { S.room = 0; save(); draw(); } }); return; }
    if (!rmP) rmP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-room.js?v=' + VER; s.onload = () => (window.JamFieldRoom ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => roomx()).catch(e => { console.warn(e); rmP = null; const q = root && root.querySelector('[data-rmx] .none'); if (q) q.innerHTML = '레이더를 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  function eureka(now) {
    if (!D) return '<div class="card"><div class="none">에우레카 자료 받는 중…</div></div>';
    const z = zone();
    // 에우레카 오르토스 = 딥던전이지만 에우레카 쪽에 둠 (S.eo)
    const rm = inRoom(), sub = S.eo || S.arm || S.box || rm;
    const bar = `<div class="zbar" role="tablist">${D.zones.map((x, i) => `<button type="button" role="tab" aria-selected="${!sub && i === (S.z | 0)}" class="zt${!sub && i === (S.z | 0) ? ' on' : ''}" data-z="${i}"><span class="nw">${esc(x.short)}</span><i>Lv ${x.lv[0]}–${x.lv[1]}</i></button>`).join('')}<button type="button" role="tab" aria-selected="${!rm && !S.eo && !!S.arm}" class="zt${!rm && !S.eo && S.arm ? ' on' : ''}" data-arm><span class="nw">무기고</span><i>Lv 60</i></button><button type="button" role="tab" aria-selected="${!rm && !!S.eo}" class="zt${!rm && S.eo ? ' on' : ''}" data-zeo><span class="nw">오르토스</span><i>Lv 81–90</i></button><button type="button" role="tab" aria-selected="${!rm && !S.eo && !!S.box}" class="zt${!rm && !S.eo && S.box ? ' on' : ''}" data-boxx><span class="nw">상자 확률</span></button>${rm ? '<button type="button" role="tab" aria-selected="true" class="zt on" data-rmt><span class="nw">레이더</span></button>' : ''}</div>`;
    const top = `<div class="fxt">${bar}</div>`;
    if (rm) return top + '<div data-rmx><div class="card"><div class="none">레이더 받는 중…</div></div></div>';
    if (S.eo) return top + DDX;
    if (S.box && !S.eo) return top + '<div data-bxx="eu"><div class="card"><div class="none">상자 확률 화면 받는 중…</div></div></div>';
    if (S.arm) return top + '<div data-bax><div class="card"><div class="none">무기고 화면 받는 중…</div></div></div>';
    if (!S.sel && !S.cl && innerWidth > 1100) { S.sel = sorted(z, now)[0].n.fate; S.au = 1; } // 넓은 화면: 제일 먼저 되는 마물을 펴 둠
    return shell({ bar, strip: strip(z, now), map: mapCard(z, now), T: [['ls', '👑', '마물', lsHtml(sideHtml(z, now), dtHtml(z, now))], ['do', '📈', '할 일', doHtml(z)], ['el', '🔮', '속성', elHtml(z)], ['lg', '🧩', '로고스', lgHtml()], ['rw', '🎁', '보상', rwHtml()], ['kn', '📘', '알아 두기', knHtml()]] });
  }

  /* ---------- 📖 입문 강의 PPT (54장) — field-eudeck.js 를 누를 때만 받아 옴 · start: 처음 열 장 ---------- */
  let dkP = null;
  function deckJs() {
    if (window.JamEuDeck) return Promise.resolve();
    return dkP || (dkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-eudeck.js?v=' + VER; s.onload = () => (window.JamEuDeck ? ok() : no(new Error('강의를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('강의를 못 받았어요')); }; document.head.appendChild(s); }).catch(e => { dkP = null; throw e; }));
  }
  function lecture(btn) {
    if (!D || document.querySelector('.jlec') || !can('field.eureka')) return;
    const start = +btn.dataset.lec || 1, z = D.zones[0], t0 = btn.textContent;
    if (!window.JamEuDeck) btn.textContent = '강의 여는 중…';
    deckJs().then(() => { btn.textContent = t0; window.JamEuDeck.open({ base: BASE, start, wx: { at: ms => wAt(z, ms), etH, etM, isNight }, go: () => { try { sessionStorage.setItem('jamkeon.quest.go', 'eureka'); } catch (e) {} if (window.JamHub) window.JamHub.go('quest'); } }); })
      .catch(e => { btn.textContent = '못 받았어요 · 다시 누르기'; console.warn(e); });
  }
  // 📖 딥던전 소개 PPT — field-ddeck.js (틀) + field-dd-<키>.js 를 누를 때만 받아 옴
  let ddkP = null;
  function ddLecture(btn) {
    const k = btn.dataset.ddlec, t0 = btn.t0 || (btn.t0 = btn.innerHTML);
    if (ddkP || document.querySelector('.jlec') || !can(k === 'eo' ? 'field.eureka' : 'field.dd')) return;
    btn.textContent = '소개 여는 중…';
    ddkP = (window.JamDDeck ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-ddeck.js?v=' + VER; s.onload = () => (window.JamDDeck ? ok() : no(new Error('소개를 못 열었어요'))); s.onerror = () => { s.remove(); no(new Error('소개를 못 받았어요')); }; document.head.appendChild(s); }))
      .then(() => window.JamDDeck.open(k, { base: BASE, ver: VER })).then(() => { btn.innerHTML = t0; }).catch(e => { btn.textContent = '못 받았어요 · 다시 누르기'; console.warn(e); }).then(() => { ddkP = null; });
  }
  /* ---------- 보즈야 (field-bz.js) · 초승달 (field-cr.js) — 탭을 처음 열 때만 받아 옴 ---------- */
  let BZ = null, CR = null; const xP = {}, xE = {};
  const extCtx = () => ({ S: () => S, root: () => root, save: () => save(), draw, wire: () => { wireMap(); slide(root, '.ptb', '.ptn.on'); }, shell, mlay, lsHtml, box, two, pane, strip1, peHtml, miIc, eul, fmt, slide: slides, patch, esc, pill, xy, pct, at, acc, stat, stPill, wAt, etH, etM, isNight, hm, can, P, BASE, VER, MAPURL });
  function ext(k, now) {
    const M = k === 'bz' ? BZ : CR, nm = k === 'bz' ? '보즈야' : '초승달', G = k === 'bz' ? 'JamFieldBz' : 'JamFieldCr';
    if (M) return M.html(now);
    if (!xP[k]) {
      xE[k] = '';
      xP[k] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-' + k + '.js?v=' + VER; s.onload = () => (window[G] ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
        .then(() => { if (k === 'bz') BZ = window[G]; else CR = window[G]; window[G].init(extCtx()); draw(); })
        .catch(() => { xP[k] = null; xE[k] = nm + ' 화면을 못 받았어요'; if (root && S.tab === k) draw(); });
    }
    return `<div class="card"><div class="none">${xE[k] ? xE[k] + ` <button type="button" class="bt gh" data-ft="${k}">다시 받기</button>` : nm + ' 화면 받는 중…'}</div></div>`;
  }
  /* ---------- 딥던전 · 에우레카 오르토스 (field-dd.js) — 처음 열 때만 받아 옴 ---------- */
  const DDX = '<div data-ddx><div class="card"><div class="none">딥던전 화면 받는 중…</div></div></div>';
  let ddP = null;
  function ddx(fresh) {
    const el = root && root.querySelector('[data-ddx]'); if (!el) return;
    if (window.JamFieldDd) { window.JamFieldDd.mount(el, { eo: S.tab === 'eureka', fresh, S: () => S, save: () => save(), BASE, VER, MAPURL }); return; }
    if (!ddP) ddP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + 'field-dd.js?v=' + VER; s.onload = () => (window.JamFieldDd ? ok() : no()); s.onerror = () => { s.remove(); no(); }; document.head.appendChild(s); })
      .then(() => ddx(fresh)).catch(() => { ddP = null; const e = root && root.querySelector('[data-ddx] .none'); if (e) e.innerHTML = '딥던전 화면을 못 받았어요 <button type="button" class="bt gh" data-ddre>다시 받기</button>'; });
  }
  // 다른 화면에서 바로 오기
  let aimF = false; // 통합검색에서 고른 돌발: 그려진 뒤 그 줄로
  const aim = () => { if (!aimF || !D || !root) return; aimF = false; const e = root.querySelector('.it.sel') || root.querySelector('.mapc'); if (e && window.JamHub) window.JamHub.flash(e); };
  function openAt() {
    const o = window.JamOpenAt; if (!root || !o || o.k !== 'field') return false;
    if (o.tab === 'bz' || o.tab === 'cr') { S.tab = o.tab; if (!S[o.tab] || typeof S[o.tab] !== 'object') S[o.tab] = {}; S[o.tab].bx = o.box ? 1 : 0; if (!o.box && !o.kind && o.z != null) S[o.tab].z = o.z ? 1 : 0; if (o.box) window.JamOpenAt = null; save(); return true; } // 어느 마물 · 기술인지는 field-bz.js · field-cr.js 가 읽고 비움
    window.JamOpenAt = null;
    if (o.tab === 'dd' || o.dd) { const k = ['potd', 'hoh', 'eo', 'pt'].includes(o.dd) ? o.dd : S.dk; if (k === 'eo') { S.tab = 'eureka'; S.eo = 1; S.room = 0; } else { S.tab = 'dd'; S.dk = k; } if (o.floor != null) S.df[k] = Math.max(0, o.floor | 0); }
    else if (TABS.some(t => t[0] === o.tab)) { S.tab = o.tab; if (o.tab === 'eureka') { S.room = o.room ? 1 : 0; if (o.room) window.JamEuGo = typeof o.room === 'string' ? o.room : 'radar'; S.eo = 0; S.box = o.box ? 1 : 0; S.arm = o.arm ? 1 : 0; if (o.arm) S.as = o.as | 0; if (o.z != null) { S.z = +o.z; S.q = ''; S.sel = +o.fate || 0; S.cl = S.au = 0; aimF = !!o.fate; if (o.fate) S.rt.eureka = 'ls'; } } }
    save(); return true;
  }
  function onOpenAt() { if (openAt()) { draw(true); if (host) host.scrollTop = 0; aim(); } }
  function tabs() { return TABS.filter(t => can('field.' + t[0])); }
  const TB = (T, no) => `<div class="tabs">${T.map(t => `<button type="button" class="tab${S.tab === t[0] ? ' on' : ''}" data-ft="${t[0]}">${no ? '' : `<i class="em" aria-hidden="true">${t[1]}</i>`}<span>${esc(t[2])}</span></button>`).join('')}</div>`;
  // 큰 배너: 에우레카 레이더 · 입문 강의
  const LECB = { eureka: ['🌀 에우레카가 처음이라면', '그림으로 따라가는 첫 여행 · 54장'], bz: ['⚔️ 보즈야가 처음이라면', '10부 47장 · 그림을 넘기면서 하나씩 따라가는 첫 전장'], cr: ['🌙 초승달 섬이 처음이라면', '10부 57장 · 그림을 넘기면서 하나씩 따라가는 첫 탐사'] };
  function ban(lc) {
    const rd = S.tab === 'eureka' && can('field.room'), L = lc && LECB[S.tab]; if (!rd && !L) return '';
    return `<div class="lec2${rd && L ? '' : ' one'}">${rd ? '<div class="lecbar rdb"><svg class="rdr" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="9.5"/><path class="sw" d="M20 20V3a17 17 0 0 1 14.7 8.5z"/><circle class="dt1" cx="28" cy="14" r="2.2"/><circle class="dt2" cx="13" cy="26" r="2.2"/></svg><div><b class="nw">에우레카 레이더</b><span class="sub">링크로 모여 같이 시간 재기</span></div><button type="button" class="lecgo" data-rmt>레이더 열기</button></div>' : ''}${L ? `<div class="lecbar"><div><b class="nw">${L[0]}</b><span class="sub">${L[1]}</span></div><button type="button" class="lecgo lcb" ${lc}>강의 시작</button></div>` : ''}</div>`;
  }
  function draw(fresh) {
    if (!root) return;
    const T = tabs(); if (!T.length) { root.innerHTML = '<div class="jfd"><h1 class="nw">특수필드</h1><div class="card"><div class="none">지금 볼 수 있는 탭이 없어요.</div></div></div>'; return; }
    if (!T.some(t => t[0] === S.tab)) S.tab = (T.find(t => !t[3]) || T[0])[0];
    const now = Date.now();
    const body = S.tab === 'eureka' ? eureka(now) : S.tab === 'dd' ? DDX : ext(S.tab, now);
    const y = host ? host.scrollTop : 0, wy = window.scrollY;
    const open = [...root.querySelectorAll('details.acc')].reduce((o, d) => (o[d.dataset.acc] = d.open, o), {});
    const rm = inRoom(), nm = (TABS.find(t => t[0] === S.tab) || [])[2], LC = { eureka: 'data-lec="1"', bz: 'data-bzlec="1"', cr: 'data-crlec="1"' }[S.tab], rdy = S.tab === 'eureka' ? !!D : S.tab === 'bz' ? !!BZ : !!CR;
    root.innerHTML = `<div class="jfd${S.tab === 'dd' ? '' : ' fx'}${rm ? ' inrm' : ''}">${S.tab === 'dd' ? `<div class="top2"><h1 class="nw">특수필드</h1>${TB(T, 1)}<button type="button" class="intro" data-ddlec="${esc(S.dk)}"><svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.6v10.8c0 .5.6.8 1 .5l8-5.4a.6.6 0 0 0 0-1L5 2.1c-.4-.3-1 0-1 .5z" fill="currentColor"/></svg>처음이라면 · 소개 보기</button></div>` : `<div class="fxh"><h1 class="nw">${esc(nm)}</h1>${TB(T)}<div class="fxa">${S.tab === 'bz' || S.tab === 'cr' ? '<span class="pl sv"></span>' : ''}</div></div>${rm ? '' : ban(rdy ? LC : '')}`}${body}</div>`;
    ddx(fresh === true); if (window.JamFieldBa) window.JamFieldBa.off(); bax(); boxx(); roomx();
    for (const k in open) { const d = root.querySelector(`details.acc[data-acc="${k}"]`); if (d) d.open = open[k]; }
    badge(); if (host) host.scrollTop = y; window.scrollTo(0, wy);
    fit(); if (document.fonts) document.fonts.ready.then(fit); wireMap(); slide(root, '.tabs', '.tab.on'); slides();
    const xm = S.tab === 'bz' ? BZ : S.tab === 'cr' ? CR : null; if (xm && window.JamOpenAt && xm.openAt) xm.openAt();
  }
  // 1분마다 시계 · 날씨 · 목록 · 지도만 다시 (검색칸 · 펼친 칸은 그대로)
  // 바뀐 곳만 고침 (지도 그림을 다시 받지 않아 깜빡이지 않음 · 확대 상태 · 스크롤 그대로)
  //   지도 · 말풍선 style 은 건드리지 않음 (목록의 점 색 같은 것은 새로 맞춤 — 안 그러면 순서가 바뀔 때 앞 마물 색이 남음 · 확대 · 이름표 · 말풍선 위치를 스크립트가 잡음) · 확대 버튼(pz-*)은 남김 (확대 중인 지도 틀도 pz-on 이라 data-pz 가 있으면 틀로 봄 — 안 그러면 지도가 하나 더 붙음)
  const PZK = /^pz-/;
  function morph(a, b, top) {
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (!top) {
      for (const at of [...a.attributes]) if (at.name !== 'style' && at.name !== 'class' && !b.hasAttribute(at.name)) a.removeAttribute(at.name);
      if (!b.hasAttribute('class') && a.hasAttribute('class')) { const keep = [...a.classList].filter(c => PZK.test(c) || c === 'ok').join(' '); if (keep) a.setAttribute('class', keep); else a.removeAttribute('class'); }
      for (const at of [...b.attributes]) {
        if (at.name === 'style') { if (!a.hasAttribute('style') || (a.getAttribute('style') !== at.value && !a.closest('.map,.pop,.sld'))) a.setAttribute('style', at.value); continue; }
        if (at.name === 'class') { const keep = [...a.classList].filter(c => PZK.test(c) || c === 'ok'); const v = [...new Set(at.value.split(/\s+/).filter(Boolean).concat(keep))].join(' '); if (a.getAttribute('class') !== v) a.setAttribute('class', v); continue; }
        if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
      }
    }
    const A = [...a.childNodes].filter(n => !(n.nodeType === 1 && !n.hasAttribute('data-pz') && [...n.classList].some(c => PZK.test(c))) && n.nodeType !== 8), B = [...b.childNodes].filter(n => n.nodeType !== 8);
    for (let i = 0; i < B.length; i++) {
      const x = A[i], y = B[i];
      if (!x) { a.appendChild(y.cloneNode(true)); continue; }
      if (x.nodeType !== y.nodeType || (x.nodeType === 1 && (x.tagName !== y.tagName || (x.tagName === 'IMG' && x.getAttribute('src') !== y.getAttribute('src'))))) { a.replaceChild(y.cloneNode(true), x); continue; }
      if (x.nodeType === 1 && x.outerHTML === y.outerHTML) continue;
      if (x.nodeType === 1 && y.classList.contains('mk') && (x.classList[1] !== y.classList[1] || x.style.left !== y.style.left || x.style.top !== y.style.top)) { a.replaceChild(y.cloneNode(true), x); continue; } // 지도 표시: 다른 자리 것이면 통째로 바꿈 (안 그러면 앞 마물 자리에 글자만 바뀜)
      morph(x, y);
    }
    for (let i = B.length; i < A.length; i++) A[i].remove();
  }
  function patch(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t, true); }
  function tick() {
    const xm = S && (S.tab === 'bz' ? BZ : S.tab === 'cr' ? CR : null); if (root && xm) { xm.tick(Date.now()); return; }
    if (!root || !D || S.tab !== 'eureka') return;
    const z = zone(), now = Date.now();
    const st = root.querySelector('[data-r="strip"]'); if (st) patch(st, strip(z, now));
    const ls = root.querySelector('[data-r="list"]'); if (ls) patch(ls, listHtml(z, now));
    const dt = root.querySelector('[data-r="dt"]'); if (dt) patch(dt, dtHtml(z, now));
    const mp = root.querySelector('[data-r="map"]'); if (mp) { patch(mp, mapCard(z, now)); wireMap(); slide(root, '.ptb', '.ptn.on'); }
  }
  function redrawPart() { // 목록 · 지도만 (검색 입력 중)
    const z = zone(), now = Date.now();
    const ls = root.querySelector('[data-r="list"]'); if (ls) ls.innerHTML = listHtml(z, now);
  }

  /* ---------- 동작 ---------- */
  function onClick(e) {
    const lb = e.target.closest('[data-lec]'); if (lb) { lecture(lb); return; }
    const dl = e.target.closest('[data-ddlec]'); if (dl) { ddLecture(dl); return; }
    const b = e.target.closest('button,[data-sel]'); if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (d.ft) { S.tab = d.ft; PG = null; save(); draw(); return; }
    if (d.fxk) { pane(d.fxk); return; }
    if (d.lmo != null) { LO = LO ? 0 : 1; b.parentNode.classList.toggle('op', !!LO); b.textContent = LO ? '접기' : '지도 표시'; return; }
    if (S.tab === 'bz' && BZ && BZ.click(b, e)) return;
    if (S.tab === 'cr' && CR && CR.click(b, e)) return;
    if (d.ddre != null) { draw(); return; }
    if (d.rmt != null) { S.room = 1; S.sel = 0; window.JamEuGo = 'radar'; save(); draw(); return; }
    if (d.arm != null) { S.room = 0; S.arm = 1; S.eo = 0; S.box = 0; S.sel = 0; save(); draw(); return; }
    if (d.boxx != null) { S.room = 0; S.box = 1; S.arm = 0; S.eo = 0; S.sel = 0; save(); draw(); return; }
    if (d.zeo != null) { S.room = 0; S.eo = 1; S.arm = 0; S.box = 0; S.sel = 0; save(); draw(); return; }
    if (d.z != null) { S.room = 0; S.eo = 0; S.arm = 0; S.box = 0; S.z = +d.z; S.sel = S.cl = S.au = 0; S.q = ''; PG = null; save(); draw(); return; }
    if (d.goxy) { const [x, y] = d.goxy.split(',').map(Number); goxy(x, y, d.n || ''); return; }
    if (d.more != null) { b.parentNode.classList.add('all'); return; }
    if (d.sel) { const k = +d.sel, pin = b.classList.contains('nm'); S.sel = S.sel === k && pin ? 0 : k; S.au = 0; S.cl = S.sel ? 0 : 1; PG = null; save(); if (S.sel) pane('ls'); tick();
      const dt = root.querySelector('.dt'); if (dt) dt.scrollTop = 0;
      if (S.sel && pin) { const it = root.querySelector('.it.sel'), sd = root.querySelector('.side'); if (it && sd) { const a = it.getBoundingClientRect(), c = sd.getBoundingClientRect(); if (a.top < c.top + 60 || a.bottom > c.bottom) sd.scrollTop += a.top - c.top - 90; } }
      if (S.sel && !pin) toMap();
      return; }
    if (d.pt != null) { S.pt = +d.pt; save(); tick(); const bd = root.querySelector('.jfd .pbd.on'); if (bd) { bd.classList.remove('go'); void bd.offsetWidth; bd.classList.add('go'); } return; }
    if (d.close != null) { S.sel = S.au = 0; S.cl = 1; save(); tick(); return; }
    if (d.lay) { S.L[d.lay] = S.L[d.lay] ? 0 : 1; save(); tick(); return; }
    if (d.ord) { S.ord = d.ord; save(); redrawPart(); return; }
    if (d.lz != null) { S.lz = d.lz; save(); const e = root.querySelector('[data-fxp="lg"]'); if (e) e.innerHTML = lgHtml(); slides(); return; }
  }
  // 한 줄로 쌓이는 화면(폰): 지도가 안 보이면 지도로
  function toMap() { const g = root.querySelector('.fxg'), m = root.querySelector('.mapc'), q = m && m.getBoundingClientRect(); if (g && q && getComputedStyle(g).gridTemplateColumns.split(' ').length < 2 && (q.top < 0 || q.top > innerHeight * .5)) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function goxy(x, y, n) { // 좌표를 지도에 찍음 · 확대해 둔 지도면 그 자리로
    const z = zone(); PG = { z, x, y, n }; tick(); const m = root.querySelector('.fxg .map'), q = m && window.JamPZ && window.JamPZ.get(m);
    if (q && q.k > 1.01) { const k = q.k; window.JamPZ.set(m, k, pct(x, z) / 100 * k - .5, pct(y, z) / 100 * k - .5); } toMap();
  }
  function onInput(e) {
    const t = e.target;
    if (!t.classList || !t.classList.contains('srch')) return;
    if (S.tab === 'bz' && BZ && BZ.input(t)) return;
    if (S.tab === 'cr' && CR && CR.input(t)) return;
    S.q = t.value; redrawPart();
  }
  function onResize() { clearTimeout(popT); popT = setTimeout(() => { fit(); fixLabels(); slides(); }, 120); }

  /* ---------- CSS ---------- */
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const DARK = '--bg:#17151f;--card:rgba(32,30,42,.88);--ln:rgba(255,255,255,.09);--tx:#eceaf3;--sub:#a09cb0;--in:#25232f;--soft:#2f2c3a;--acb:#2f2850;--act:#c4b5ff;--okb:#183a2b;--okt:#7fdcae;--wb:#3a3120;--wt:#f0d79a;--warnb:#3d261d;--warn:#ffab8a;--badb:#3d1f22;--bad:#ff9b9b';
  const CSS = `
.jfd-host{--bg:#f4f2f8;--card:rgba(255,255,255,.86);--ln:rgba(40,30,80,.09);--tx:#1d1a2b;--sub:#6b6781;--ac:#6d4fe0;--acb:#ece6ff;--act:#5536c9;--ok:#16a36a;--okb:#e3f6ec;--okt:#137a4c;--wb:#fff3d1;--wt:#8f6500;--in:#fff;--soft:#f1eff6;--warnb:#ffeadf;--warn:#c9572f;--badb:#fde8e8;--bad:#b42318;--e-fire:#d9483b;--e-ice:#2f9fd0;--e-wind:#2e9e6a;--e-earth:#a7792b;--e-bolt:#8b55d9;--e-water:#2f6fdb;
  background:radial-gradient(60% 40% at 0% 0%,rgba(109,79,224,.12),transparent 70%),radial-gradient(50% 40% at 100% 5%,rgba(47,159,208,.10),transparent 70%),var(--bg)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .jfd-host{${DARK}}}
:root[data-theme="dark"] .jfd-host{${DARK}}
.jfd{max-width:1400px;margin:0 auto;padding:28px 0 80px;color:var(--tx);font:14px/22px ${F};-webkit-font-smoothing:antialiased}
.jfd *{box-sizing:border-box}
.jfd .nw{white-space:nowrap;word-break:keep-all}.jfd .ka,.jfd p,.jfd li{word-break:keep-all}.jfd .sub{color:var(--sub)}
.jfd h1{font-size:40px;margin:4px 0 2px;letter-spacing:-.02em;font-family:${F};font-weight:800;line-height:1.15}
.jfd .pl,.jfd .tab,.jfd .zt,.jfd .bt,.jfd .xy,.jfd .lvb,.jfd .ord button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;white-space:nowrap;word-break:keep-all;flex:none;font-family:${F}}.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn{padding-top:0;padding-bottom:0}.jfd .ord.ord button{height:24px;line-height:24px;padding:0 8px}@media(max-resolution:.85dppx){.jfd .pl.pl,.jfd .lvb.lvb,.jfd .lvn.lvn,.jfd .ord.ord button{padding-top:0}}.jfd .xy.xy{padding-top:0;padding-bottom:0}.jfd .pl.pl{line-height:22px}.jfd .pl.ck2.ck2{line-height:18px}.jfd .pl.sv.sv{line-height:28px}.jfd .xy.xy{line-height:20px}.jfd .lvb.lvb{line-height:28px}.jfd .lvn.lvn{line-height:22px;padding-top:1.75px}@media(min-resolution:1.9dppx){.jfd .lvn.lvn{padding-top:.5px}}
.jfd .pl{height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:var(--soft);color:var(--sub)}
.jfd.land>:not(:has([data-rmx])):not([data-rmx]),.jfd.land :has(>[data-rmx])>:not([data-rmx]){display:none}.jfd.inrm{max-width:none;padding:0}.jfd-root:has(>.jfd.inrm){max-width:none;padding:70px clamp(14px,1.8vw,48px) 16px}@keyframes rdrS{to{transform:rotate(360deg)}}@keyframes rdrD{0%{opacity:.2}14%{opacity:1}70%,to{opacity:.2}}@media(prefers-reduced-motion:reduce){}@media(max-width:760px){.jfd .lec2{grid-template-columns:minmax(0,1fr);gap:8px}}.jfd .lecbar>div{display:flex;flex-direction:column;gap:4px;min-width:0}.jfd .lecbar .sub{word-break:keep-all}.jfd .lecbar b{font-size:15px}.jfd .lecbar .sub{font-size:12.5px;color:#c9cfe6}.jfd .h3l{display:flex;align-items:center;justify-content:space-between;gap:10px}.jfd .lecz{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;padding:0 13px;border-radius:999px;background:var(--acb);color:var(--act);font-size:12.5px;font-weight:800;white-space:nowrap;flex:none}.jfd .lecz:hover{filter:brightness(1.06)}.jfd .lecz:focus-visible{outline:2px solid var(--act);outline-offset:2px}.jfd .lecgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:38px;line-height:38px;padding:0 18px;border-radius:999px;background:#7dd3fc;color:#0f1426;font-weight:800;font-size:14px;white-space:nowrap;flex:none;transition:transform .15s}.jfd .lecgo:hover{transform:translateY(-1px)}.jfd .lecgo:focus-visible{outline:2px solid #fff;outline-offset:2px}
.jfd .pl.ok{background:var(--okb);color:var(--okt)}.jfd .pl.wx{background:var(--wb);color:var(--wt)}.jfd .pl.ac{background:var(--acb);color:var(--act)}.jfd .pl.warn{background:var(--warnb);color:var(--warn)}
.jfd .pl.ck2{height:18px;line-height:18px;padding:1px 6px 0;font-size:10.5px;background:transparent;box-shadow:inset 0 0 0 1px var(--ln);color:var(--sub);margin-left:6px;font-weight:600}
.jfd .pl.sv{height:28px;line-height:28px;padding:1px 12px 0;font-size:12px;margin-top:14px}
.jfd .xy{height:20px;line-height:20px;padding:0 7px;border-radius:6px;background:var(--soft);color:var(--sub);font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}
.jfd .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jfd .tab{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:36px;padding:0 16px;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 14px/1 ${F};color:var(--tx);gap:6px}
.jfd .tab .em{flex:none;display:flex;justify-content:center;width:1.12em;font-style:normal}.jfd .tab.on{background:var(--tx);color:var(--bg);border-color:var(--tx)}.jfd .tab small{font-size:11px;font-weight:600;opacity:.65}
.jfd .zbar{display:flex;gap:2px;padding:3px;border-radius:13px;background:var(--soft);margin-bottom:14px;max-width:100%;overflow-x:auto;width:max-content}
.jfd .zt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:34px;padding:1.5px 13px 0;border-radius:10px;font:700 13.5px/1 ${F};color:var(--sub);gap:6px}
.jfd .zt.on{background:var(--in);color:var(--tx);box-shadow:0 1px 0 var(--ln),0 4px 14px rgba(40,30,80,.08)}.jfd .zt i{font-style:normal;font-size:11px;font-weight:600;opacity:.75}
.jfd .bt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;line-height:1;height:32px;padding:1.5px 14px 0;border-radius:999px;background:var(--tx);color:var(--bg);font:700 12.5px/1 ${F}}
.jfd .bt.gh{background:var(--in);color:var(--tx);box-shadow:inset 0 0 0 1px var(--ln)}
.jfd .card{background:var(--card);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--in);border-radius:22px;box-shadow:0 10px 30px rgba(40,30,80,.07);padding:18px;min-width:0}
.jfd .card h3{margin:0 0 10px;font-size:16px;display:flex;align-items:center;gap:8px}
.jfd .card p{margin:6px 0 0;color:var(--sub);font-size:13px;line-height:20px}
.jfd .none{color:var(--sub);font-size:13px;padding:8px 0}
.jfd .el{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none}
/* 지금 띠 */
/* 목록 + 지도 */
.jfd .srch{height:38px;border-radius:12px;border:1px solid var(--ln);background:var(--in);padding:0 12px;font:500 13.5px ${F};color:var(--tx);width:100%;outline:0}
.jfd .srch:focus{border-color:var(--ac)}
.jfd .lay{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:8.4px 10px 7.6px;border-radius:12px;background:var(--in);border:1px solid var(--ln);font:700 13px/1.2 ${F};color:var(--tx);min-width:0}
.jfd .lay em{margin-left:auto;font-style:normal;color:var(--sub);font-size:12px;font-weight:600}.jfd .lay.off{opacity:.55}
.jfd .ck{all:unset;cursor:pointer;width:22px;height:22px;border-radius:7px;border:2px solid var(--ln);display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;background:var(--in);color:#fff;font:900 12px/1 ${F};padding:0 0 .5px}
.jfd .ck.on{background:var(--ok);border-color:var(--ok)}
.jfd .cap{font-size:12px;font-weight:700;color:var(--sub);margin-bottom:6px}
.jfd .bands{display:flex;gap:6px;flex-wrap:wrap}
.jfd .lvb{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:0 11px;border-radius:9px;background:var(--soft);color:var(--tx);font:700 12.5px/1 ${F};white-space:nowrap}
.jfd .lvb.on{background:var(--ac);color:#fff}
.jfd .tabs,.jfd .zbar,.jfd .bands{position:relative}
.jfd .tabs>.tab,.jfd .zbar>.zt,.jfd .bands>.lvb{position:relative;z-index:1}
.jfd .tabs>.tab.on,.jfd .zbar>.zt.on,.jfd .bands>.lvb.on{background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.jfd .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;transition:transform .25s ease,width .25s ease,height .25s ease,opacity .2s}
.jfd .sld-go{animation:jfdSlC .25s ease}@keyframes jfdSlC{from{color:var(--sub)}}
@media(prefers-reduced-motion:reduce){.jfd .sld{transition:none}.jfd .sld-go{animation:none}}
@media(min-width:761px){@media(max-resolution:.95dppx){.jfd .tabs>.tab{padding-top:1px}}@media(min-resolution:.88dppx) and (max-resolution:.92dppx){html:not([data-fs]) .jfd .zbar>.zt.zt{padding-top:2.5px}}}html[data-fs="1"] .jfd .tabs>.tab{padding-top:1px}@media(max-width:560px){.jfd .zbar>.zt.zt:has(i){padding-top:.9px}}
.jfd .tabs>.sld{background:var(--tx)}.jfd .zbar>.sld{background:var(--in);box-shadow:0 1px 0 var(--ln),0 4px 14px rgba(40,30,80,.08)}.jfd .bands>.sld{background:var(--ac)}
.jfd .lh{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-bottom:8px}.jfd .elg{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:0 2px 8px;font-size:12px;color:var(--sub)}.jfd .elg span{display:inline-flex;align-items:center;gap:5px}.jfd .elg span:first-child{font-weight:700}.jfd .lh b{font-size:15px;margin-right:2px}
.jfd .ord{margin-left:auto;display:inline-flex;padding:2px;border-radius:9px;background:var(--soft);gap:2px}
.jfd .ord button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;padding:2.5px 8px 0;border-radius:7px;font:700 11.5px/1 ${F};color:var(--sub);white-space:nowrap}
.jfd .ord button.on{background:var(--in);color:var(--tx);box-shadow:0 1px 3px rgba(40,30,80,.1)}
.jfd .it{display:flex;align-items:flex-start;gap:8px;padding:8px 4px;border-top:1px solid var(--ln)}
.jfd .it.sel{background:var(--acb);border-radius:12px;border-top-color:transparent;padding-left:8px;padding-right:8px}.jfd .it.sel+.it{border-top-color:transparent}
.jfd .ib{all:unset;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.jfd .ib:focus-visible,.jfd .ck:focus-visible,.jfd .lay:focus-visible,.jfd .mk.nm:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .r1{display:flex;align-items:center;gap:7px;min-width:0;min-height:28px}
.jfd .lvn{width:28px;height:22px;line-height:22px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border-radius:7px;background:var(--soft);font:800 12px/1 ${F};color:var(--sub);flex:none}
.jfd .nmn{font-weight:700;font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jfd .r2{display:flex;gap:4px;flex:none}.jfd .r1 .r2 .pl.pl{padding-left:7px;padding-right:7px}.jfd .r1 .nmn{flex:0 1 auto}
.jfd .kg{flex:none;width:18px;height:15px;fill:#f0b429;stroke:#8a5a00;stroke-width:1.3;stroke-linejoin:round}.jfd .it.kng{background:linear-gradient(90deg,rgba(240,180,41,.2),rgba(240,180,41,.05));border-radius:12px;border-top-color:transparent}.jfd .it.kng+.it{border-top-color:transparent}.jfd .it.kng .lvn{background:#8a5a00;color:#fff}.jfd .it.kng.sel{box-shadow:inset 0 0 0 2px var(--ac)}.jfd .mk.nm.kng{border-color:#f0b429}.jfd .mk.nm.kng .kg{position:absolute;left:50%;bottom:calc(100% - 1px);width:20px;height:16px;transform:translateX(-50%)}
/* 지도 */
.jfd .mapc{padding:12px;position:relative}
.jfd .pl.wt2{background:var(--in);color:var(--tx);box-shadow:inset 0 0 0 1px var(--ln)}
.jfd .map{position:relative;width:100%;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:#cfc6b0;user-select:none}
.jfd .map .ml{position:absolute;inset:0}
.jfd .map img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.jfd .map.ok img{opacity:1}
.jfd .map .ln{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.jfd .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#5a5040;font-weight:700;font-size:13px}
.jfd .mk{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;box-sizing:border-box;line-height:1;font-weight:800;white-space:nowrap}
.jfd .mk.ae{width:20px;height:20px;border-radius:5px;transform:translate(-50%,-50%) rotate(45deg);background:#2f6fdb;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);pointer-events:none}
.jfd .mk.nm{all:unset;position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;box-sizing:border-box;cursor:pointer;width:24px;height:24px;border-radius:50%;border:2px solid #fff;color:#fff;font:800 10.5px/1 ${F};padding-top:1.5px;box-shadow:0 2px 6px rgba(0,0,0,.35);z-index:2;transition:transform .15s}
@media(min-resolution:1.9dppx){.jfd .mk.nm{padding-top:.5px}}.jfd .mk.nm:hover{transform:translate(-50%,-50%) scale(1.15)}

.jfd .mk.nm.live{box-shadow:0 0 0 4px rgba(22,163,106,.6),0 2px 6px rgba(0,0,0,.35)}
.jfd .mk.nm.sel{width:32px;height:32px;font-size:12.5px;outline:3px solid var(--ac);outline-offset:1px;z-index:3;opacity:1}
.jfd .mk.ar{color:#3d3424;font:700 11px/1 ${F};text-shadow:0 0 3px #f3ecd9,0 0 3px #f3ecd9,0 0 3px #f3ecd9;padding-top:1px;pointer-events:none}
.jfd .mk.tr{width:12px;height:12px;border-radius:3px;background:#fff;border:2px solid #333;opacity:.9;pointer-events:none}
.jfd .mk.tr.on{width:16px;height:16px;border-color:var(--ac);border-width:3px;opacity:1;z-index:2}
.jfd .mk.tga{min-width:54px;aspect-ratio:1/1;border-radius:50%;background:rgba(109,79,224,.2);border:2.5px dashed #6d4fe0;box-shadow:0 0 0 2px rgba(255,255,255,.75),inset 0 0 0 2px rgba(255,255,255,.45);pointer-events:none;z-index:1}
.jfd .mk.tgp{width:0;height:0;overflow:visible;pointer-events:none;z-index:4}.jfd .mk.tgp>i{position:absolute;height:0;border-top:3px solid #6d4fe0;margin-top:-1.5px;transform-origin:0 1.5px;filter:drop-shadow(0 0 1.5px #fff)}
.jfd .tgb{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;box-sizing:border-box;height:50px;padding:4px 13px 4px 5px;border-radius:25px;background:#fff;color:#1d1a2b;border:2.5px solid #6d4fe0;box-shadow:0 6px 16px rgba(20,14,50,.35);white-space:nowrap}
.jfd .map .ml .tgb img{position:static;inset:auto;width:36px;height:36px;border-radius:50%;object-fit:cover;opacity:1;flex:none}.jfd .tgb>span{display:flex;flex-direction:column;gap:3px;padding-top:1px}.jfd .tgb:not(:has(img)){padding-left:14px}
.jfd .tgb b{font:800 13.5px/16px ${F}}.jfd .tgb small{font:700 11.5px/14px ${F};color:#5a3fd0}
.jfd .sw-ta{width:12px;height:12px;border-radius:50%;background:rgba(109,79,224,.2);border:2px dashed #6d4fe0;box-sizing:border-box;display:inline-block;flex:none}
.jfd .pwh{display:flex;align-items:flex-start;gap:8px;margin:12px 0;font-size:14px;line-height:22px;word-break:keep-all}.jfd .pwh i{width:16px;height:16px;margin-top:3px;border-radius:50%;background:rgba(109,79,224,.2);border:2px dashed #7d62ea;box-sizing:border-box;flex:none}
@media(max-width:520px){.jfd .tgb{height:42px;gap:6px;padding:3px 10px 3px 4px}.jfd .map .ml .tgb img{width:30px;height:30px}.jfd .tgb b{font-size:12.5px;line-height:15px}.jfd .tgb small{font-size:11px;line-height:13px}.jfd .mk.tga{min-width:42px}}
.jfd .mk.tl{height:20px;padding:1px 7px 0;border-radius:6px;background:rgba(29,26,43,.82);color:#fff;font:700 11px/1 ${F};transform:translate(-50%,calc(-50% - 20px));pointer-events:none;z-index:3}
.jfd .sw-ae{width:10px;height:10px;background:#2f6fdb;transform:rotate(45deg);border-radius:2px;display:inline-block;flex:none}
.jfd .sw-nm{width:11px;height:11px;border-radius:50%;background:var(--e-fire);display:inline-block}
.jfd .sw-tr{width:9px;height:9px;border:2px solid #333;background:#fff;border-radius:2px;display:inline-block}
.jfd .sw-lv{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 3px rgba(22,163,106,.6);display:inline-block;margin:0 2px}
.jfd .aes{display:flex;gap:6px 14px;flex-wrap:wrap;margin-top:10px;font-size:12.5px}.jfd .ae1{display:inline-flex;align-items:center;gap:6px}
.jfd .phint{border:1.5px dashed var(--ln);border-radius:16px;padding:16px;color:var(--sub);font-size:13px;word-break:keep-all}
.jfd .mph{display:flex;gap:6px;margin:10px 0 4px}.jfd .mph figure{position:relative;margin:0;min-width:0;height:170px;border-radius:12px;overflow:hidden;background:#17151f}.jfd .mph .m{flex:1.7}.jfd .mph .t{flex:1}.jfd .mph img{display:block;width:100%;height:100%;object-fit:cover}.jfd .mph figcaption{position:absolute;left:6px;bottom:6px;height:20px;line-height:20px;padding:1px 8px 0;box-sizing:border-box;border-radius:10px;background:rgba(20,17,30,.72);color:#fff;font-size:11px;font-weight:600}@media(min-resolution:1.9dppx){.jfd .mph figcaption{padding-top:0}}
.jfd .pop{position:static;z-index:5;width:auto;max-height:calc(100vh - 150px);overflow:auto;background:var(--card);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--in);border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.2);padding:12px 14px;font-size:12.5px;left:14px;top:14px}
.jfd .ph1{display:flex;align-items:center;gap:7px}.jfd .ph1 b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis}.jfd .ph1 .pl{margin-left:auto}
.jfd .px{all:unset;cursor:pointer;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;color:var(--sub);font-size:13px;flex:none}.jfd .px:hover{background:var(--soft)}
.jfd .fk{color:var(--sub);margin-top:2px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.jfd .pop .rw{display:flex;align-items:center;gap:6px;margin-top:7px;flex-wrap:wrap}
.jfd .sec{margin-top:10px;padding-top:8px;border-top:1px solid var(--ln)}.jfd .st{font-weight:800;font-size:12.5px;margin-bottom:5px;display:flex;align-items:center}
.jfd .drops{display:flex;gap:5px;flex-wrap:wrap}.jfd .dr{display:inline-flex;align-items:center;gap:4px;padding:3.25px 8px 2.75px;border-radius:8px;background:var(--soft);font-weight:600}.jfd .dr em{font-style:normal;color:var(--sub);font-weight:700}
.jfd .mech{margin:0;padding-left:16px}.jfd .mech li{margin:3px 0;color:var(--sub)}.jfd .mech li b{color:var(--tx)}.jfd .mech li b.en{font-style:italic;font-weight:600}
.jfd .tip,.jfd .tp{margin-top:10px;background:var(--wb);border-radius:12px;padding:8px 11px;font-size:12.5px;color:var(--wt)!important;line-height:20px;word-break:keep-all}
.jfd .pop .bt{margin-top:12px;width:100%}
/* 에우레카 마물 설명 (사진 + 탭 3개) */
.jfd .pop.pe{padding:0;border-radius:18px;font-size:15px;line-height:24px;word-break:keep-all;background:var(--in)}
.jfd .phr{position:relative;height:190px;background:#17151f;border-radius:17px 17px 0 0;overflow:hidden}.jfd .phr img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 30%}.jfd .phr:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,rgba(14,10,26,.88));pointer-events:none}
.jfd .pht{position:absolute;z-index:1;left:18px;right:18px;bottom:13px;color:#fff}.jfd .pht b{display:flex;align-items:center;gap:7px;font-size:24px;line-height:32px;font-weight:800;white-space:nowrap}.jfd .pht b.lg{font-size:20px}.jfd .pht .el{width:11px;height:11px;flex:none}.jfd .pht small{display:block;font-size:14px;line-height:21px;color:#f1edff}
.jfd .phx{all:unset;cursor:pointer;position:absolute;z-index:2;right:12px;top:12px;width:34px;height:34px;border-radius:50%;background:rgba(20,16,34,.62);display:flex;align-items:center;justify-content:center}.jfd .phx:hover{background:rgba(20,16,34,.85)}.jfd .phx:focus-visible{outline:2px solid #fff}.jfd .phx svg{width:16px;height:16px;stroke:#fff;stroke-width:2;stroke-linecap:round;fill:none}
.jfd .pcs{display:flex;gap:6px;flex-wrap:wrap;padding:14px 16px 0}.jfd .pe .pl{height:28px;line-height:28px;padding:0 12px;border-radius:14px;font-size:14px;font-weight:700}
.jfd .ptw{position:sticky;top:0;z-index:2;padding:12px 16px 8px;background:var(--in)}.jfd .ptb{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:5px;border-radius:14px;background:var(--soft)}.jfd .ptb>.sld{background:var(--in);box-shadow:0 2px 6px rgba(40,30,80,.14)}
.jfd .ptn{all:unset;cursor:pointer;position:relative;z-index:1;box-sizing:border-box;height:38px;line-height:38px;display:flex;align-items:center;justify-content:center;gap:5px;border-radius:10px;font-size:15px;font-weight:700;color:var(--sub);white-space:nowrap}.jfd .ptn em{font-style:normal;font-weight:800;color:var(--act)}.jfd .ptn.on{color:var(--tx)}.jfd .ptn:focus-visible{outline:2px solid var(--ac)}
.jfd .ptb.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
.jfd .phr.fit{height:236px}.jfd .phf{display:flex;height:100%;gap:2px}.jfd .phf figure{position:relative;flex:1;min-width:0;margin:0;overflow:hidden}.jfd .phf img{position:relative;width:auto;max-width:100%;margin:0 auto;object-position:50% 30%;height:calc(100% - 22px);-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}.jfd .phf img.bg{max-width:none;margin:0;-webkit-mask-image:none;mask-image:none;position:absolute;inset:-14px;width:calc(100% + 28px);height:calc(100% + 28px);object-fit:cover;filter:blur(12px) brightness(.72)}.jfd .phf figcaption{position:absolute;z-index:2;left:50%;bottom:78px;transform:translateX(-50%);box-sizing:border-box;height:24px;line-height:24px;padding:1px 9px 0;border-radius:12px;background:rgba(20,17,30,.78);color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap}.jfd .phf:has(figure:nth-child(3)) figcaption{padding:1px 5px 0;font-size:11.5px!important}
.jfd .phr.np{height:auto;padding:16px 58px 14px 18px;background:linear-gradient(120deg,#3b2a78,#1d1838)}.jfd .phr.np:after{display:none}.jfd .phr.np .pht{position:static}.jfd .pht b.ll{font-size:18px;line-height:25px;white-space:normal}.jfd .pht .lvn{flex:none}
.jfd .pin{padding:12px 18px 0;color:var(--tx)}.jfd .pe .pin p,.jfd .pe .pbd>p{margin:0;font-size:15px;line-height:24px;color:var(--tx)}.jfd .pin p+p{margin-top:6px}.jfd .pe .pin p.sub{font-size:14px;color:var(--sub)}.jfd .ph5+.pdr{border-top:0}.jfd .pe .pcs .pl.pl,.jfd .pe .pcs .xy.xy{height:28px;line-height:28px;border-radius:14px;font-size:14px;padding:0 12px}.jfd .pdr :is(.crit,.bzfr,.crfr){vertical-align:middle;font-size:15px;margin:0}.jfd .pe .bzfl li{padding:7px 0}.jfd .pe .bzfl li .sub{font-size:14px}.jfd .pe .dr.bzdr{font-size:14px;margin:4px 4px 0 0}.jfd .pbd .ph5{margin:0 0 8px;padding-top:12px;border-top:1px solid var(--ln);font-size:16px;line-height:24px;font-weight:800;color:var(--tx)}.jfd .pbd.one{padding-top:14px}.jfd .pbd .rw:first-child{margin-top:4px}
.jfd .pdr>span:only-child{flex:1;min-width:0}.jfd .pdr .pl{flex:none}
.jfd .pbd{padding:6px 18px 20px}.jfd .pbd.go{animation:jfdPb .22s ease}@keyframes jfdPb{from{opacity:0;transform:translateY(6px)}}@media(prefers-reduced-motion:reduce){.jfd .pbd.go{animation:none}}
.jfd .pcl{display:flex;gap:14px;align-items:center;padding-top:4px}.jfd .pcl img{width:92px;height:92px;border-radius:14px;object-fit:cover;flex:none;background:#17151f}.jfd .pcl>div{min-width:0}.jfd .pcl small{display:block;font-size:13.5px;line-height:20px;color:var(--sub)}.jfd .pcl b{display:block;font-size:18px;line-height:26px;font-weight:800}.jfd .prw{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:5px}.jfd .pe .pl:not(.ok):not(.ac):not(.warn):not(.wx):not(.ck2){background:var(--soft);color:var(--tx)}.jfd .pe .xy{height:28px;line-height:28px;padding:0 11px;border-radius:14px;font-size:14px}
.jfd .pbg{display:flex;align-items:baseline;gap:2px 9px;flex-wrap:wrap;margin:16px 0 2px}.jfd .pbg b{font-size:26px;line-height:34px;font-weight:800;color:var(--act)}.jfd .pbg>span{font-size:14.5px;color:var(--sub)}
.jfd .pno{padding:6px 0 0;font-size:16px;font-weight:800}
.jfd .pst{list-style:none;margin:0;padding:0}.jfd .pst li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;margin-top:12px}.jfd .pst u{text-decoration:none;box-sizing:border-box;width:26px;height:26px;line-height:26px;border-radius:50%;background:var(--ac);color:#fff;font-weight:800;font-size:14px;text-align:center}.jfd .pst li>span{padding-top:1px}
.jfd .pm{display:flex;gap:13px;align-items:flex-start;padding:14px 0;border-top:1px solid var(--ln)}.jfd .pm:first-of-type{border-top:0;padding-top:8px}.jfd .pm svg{width:44px;height:44px;flex:none;border-radius:12px;background:var(--soft)}.jfd .pm>div{min-width:0}.jfd .pm i{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-style:normal;font-size:14px;line-height:21px;font-weight:600;color:var(--sub)}.jfd .pm b{display:block;font-size:16px;line-height:24px;font-weight:800;color:var(--tx)}.jfd .pbd .pm p{margin:2px 0 0;font-size:14px;line-height:22px;color:var(--sub)}
.jfd .pe .pl.ck2{height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:11px;font-size:12px}.jfd .pun{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13.5px;line-height:20px;color:var(--sub);padding:4px 0 6px}
.jfd .pdr{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--ln);font-weight:600}.jfd .pdr:first-child{border-top:0}.jfd .pdr em{font-style:normal;font-weight:800;color:var(--act)}
.jfd .ptp{margin-top:16px;background:var(--wb);border-radius:14px;padding:12px 14px}.jfd .pbd .ptp p{margin:0;font-size:14px;line-height:22px;color:var(--wt)}.jfd .pbd .ptp p+p{margin-top:8px}
@media(max-resolution:.95dppx){.jfd .ptn{padding-top:2px}.jfd .pe .pl.ck2{padding-top:.5px}}@media(max-resolution:.85dppx){.jfd .pe .pcs .pl.pl,.jfd .pe .pcs .xy.xy{padding-top:2px}.jfd .pst u{padding-top:1.5px}.jfd .ptn{padding-top:3.5px}.jfd .pe .pl:not(.ck2){padding-top:2px}}
.jfd .steps{margin-top:6px}
.jfd .step{position:relative;padding:0 0 16px 36px}
.jfd .step:before{content:"";position:absolute;left:11px;top:26px;bottom:0;width:2px;background:var(--ln)}.jfd .step:last-child:before{display:none}
.jfd .step .dot{position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;background:var(--ac);color:#fff;display:inline-flex;align-items:center;justify-content:center;font:800 10.5px/1 ${F};padding-top:1.5px;box-sizing:border-box}
.jfd .step .dot.s{background:var(--wt)}
.jfd .step h4{margin:0;font-size:14.5px;display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;min-height:24px}
.jfd .fgw{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start;margin-top:6px}.jfd .fgw .ol{flex:1 1 210px;min-width:0;margin:0}.jfd .fgw .gfg{flex:0 1 340px;width:340px;max-width:100%;aspect-ratio:4/5;position:relative;overflow:hidden;border-radius:12px}.fgw img{width:100%;height:100%;display:block}
.jfd .step p{margin:3px 0 0;font-size:13px;color:var(--sub)}.jfd .step p.un{color:var(--okt);font-weight:600}
.jfd .step h5,.jfd .bd h5{margin:10px 0 4px;font-size:13px}
.jfd .mobs{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}
.jfd .mob{display:inline-flex;align-items:center;gap:5px;padding:3px 4px 3px 9px;border-radius:9px;background:var(--soft);font-size:12px;font-weight:700}.jfd .mob em{font-style:normal;color:var(--sub);font-weight:600;padding-right:4px}
.jfd .note{font-size:12px!important}
.jfd .ec{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:12.5px;font-weight:600}
.jfd .acc{border-top:1px solid var(--ln)}.jfd .acc:first-of-type{border-top:0}
.jfd .acc summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:11px 0;font-weight:700;font-size:14px}
.jfd .acc summary::-webkit-details-marker{display:none}
.jfd .acc summary:after{content:"+";margin-left:auto;color:var(--sub);font-weight:600;font-size:16px}.jfd .acc[open] summary:after{content:"−"}
.jfd .bd{padding:0 0 14px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .bd p{margin:0 0 8px}
.jfd .ul,.jfd .ol{margin:4px 0 8px;padding-left:18px}.jfd .ul li,.jfd .ol li{margin:3px 0}
.jfd .tw{overflow-x:auto}.jfd .tb{width:100%;border-collapse:collapse;font-size:12.5px;margin:4px 0 8px}
.jfd .tb th,.jfd .tb td{padding:6px 4px;border-bottom:1px solid var(--ln);text-align:left;white-space:nowrap}.jfd .tb th{font-size:11.5px;color:var(--sub);font-weight:700}.jfd .tb td{color:var(--tx)}
.jfd .kv{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid var(--ln)}.jfd .kv>span:last-child{min-width:0;word-break:keep-all}.jfd .kv .pl{margin-top:-1px}
.jfd .kv code{font:700 12px ui-monospace,Menlo,monospace;background:var(--soft);padding:3px 7px;border-radius:6px;white-space:nowrap;color:var(--tx)}
.jfd .rate{display:flex;gap:6px;align-items:flex-end;height:86px;margin:6px 0 10px}
.jfd .rate div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:2px;min-width:0}
.jfd .rate i{width:100%;background:var(--acb);border-radius:6px 6px 0 0;max-height:52px}.jfd .rate b{font-size:11px;color:var(--act);order:-1}.jfd .rate small{font-size:10.5px}
.jfd .lzb{margin:4px 0 6px}
.jfd .acts,.jfd .items{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;margin-top:8px}
.jfd .act,.jfd .itm{background:var(--in);border:1px solid var(--ln);border-radius:12px;padding:9px 11px;min-width:0}
.jfd .ah{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.jfd .ah b{color:var(--tx);font-size:13.5px;margin-right:2px}
.jfd .aj{font-size:11.5px;color:var(--act);font-weight:600;margin-top:3px}.jfd .ae2{font-size:12px;margin-top:4px;line-height:18px}.jfd .ae2 b{color:var(--tx)}
.jfd .rc{display:flex;align-items:center;gap:4px 6px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:var(--tx);font-weight:600}
.jfd .rcp{display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap}.jfd .mn1{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;padding:.5px 8px 0;border-radius:8px;background:var(--soft);line-height:1;white-space:nowrap;word-break:keep-all}.jfd .rcp i{font-style:normal;color:var(--sub)}.jfd .rc em{font-style:normal;color:var(--sub);font-size:11px}
.jfd .rws{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px}
.jfd .rw1{background:var(--in);border:1px solid var(--ln);border-radius:10px;padding:7px 10px;display:flex;flex-direction:column;gap:2px;font-size:12px;min-width:0}.jfd .rw1 b{color:var(--tx);font-size:13px;overflow:hidden;text-overflow:ellipsis}
.jfd .bt4{margin:16px 0 6px;font-size:14px}
/* 칸 (보즈야 큰 전투) */
.jfd .ddi{background:var(--in);border:1px solid var(--ln);border-radius:16px;padding:14px 16px;min-width:0}
.jfd .ddi h4{margin:0;font-size:15px;line-height:22px;word-break:keep-all;color:var(--tx)}
.jfd .card .ddi p{margin:6px 0 0;font-size:13.5px;line-height:21px;color:var(--tx);word-break:keep-all}.jfd .card .ddi p b{color:var(--sub);font-size:12.5px;margin-right:4px;white-space:nowrap}
.jfd .ddt{margin:8px 0 0;padding-left:18px;font-size:13px;line-height:20px;color:var(--sub)}.jfd .ddt li{margin:3px 0;word-break:keep-all}
.jfd .ddw{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px}
/* 딥던전 머리 (나머지는 field-dd.js) */
.jfd .top2{display:flex;align-items:center;gap:14px 26px;flex-wrap:wrap;margin-bottom:20px}.jfd .top2 h1{margin:0;font:700 40px/50px "Gowun Batang",${F};letter-spacing:-.02em}.jfd .top2 .tabs{margin:0}.jfd .top2 .tab{line-height:34px;padding-top:0}@media(max-resolution:.85dppx){.jfd .top2 .tab{padding-top:0}.jfd .top2 .tab{padding-bottom:1px}}
@media(max-width:760px){.jfd .top2 .tab{padding-top:2px}@media(min-resolution:1.9dppx){.jfd .top2 .tab{padding-top:.75px}}.jfd .top2{gap:10px;margin-bottom:14px}.jfd .top2 h1{font-size:30px;line-height:38px}.jfd .top2 .tabs{order:3;width:100%}}
@media(max-width:520px){.jfd .zbar.zbar{grid-template-columns:repeat(4,minmax(0,1fr))}.jfd .zbar .zt{padding-left:0;padding-right:0;width:auto;min-width:0}}
@media(max-width:520px){.jfd{padding:16px 0 60px}.jfd h1{font-size:30px}.jfd .card{padding:14px;border-radius:18px}
  .jfd .zbar{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}.jfd .zt{flex-direction:column;height:44px;gap:3px;padding:3px 2px 0;font-size:13px}.jfd .zt.zt:not(:has(i)){padding-top:0}
  .jfd .mk.ar{font-size:9.5px}.jfd .mk.nm{width:19px;height:19px;font-size:9px}.jfd .mk.nm.sel{width:26px;height:26px;font-size:10.5px}.jfd .mk.ae{width:15px;height:15px}.jfd .mk.tr{width:10px;height:10px}
  .jfd .tab{height:34px;padding:0 12px;font-size:13px}.jfd .acts,.jfd .items,.jfd .rws{grid-template-columns:1fr}}
/* 지도는 늘 보이고 오른쪽만 탭 (에우레카 · 보즈야 · 초승달) */
.jfd-root:has(>.jfd.fx:not(.inrm)){max-width:none;padding:76px clamp(16px,3.4vw,96px) 20px}.jfd.fx{max-width:2300px;padding:0}
.jfd .lecbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-radius:16px;background:linear-gradient(135deg,#1b2444,#3a2a78);color:#fff}.jfd .lec2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:12px}.jfd .lec2.one{grid-template-columns:minmax(0,1fr)}.jfd .rdb{background:linear-gradient(135deg,#0b2b2a,#0f5a48)}.jfd .rdb .lecgo{background:#7ff0bd;color:#06281d}.jfd .rdb .sub.sub{color:#c3e6d8}.jfd .rdb>div{flex:1}.jfd .rdr{width:40px;height:40px;flex:none;fill:none;stroke:#7ff0bd;stroke-opacity:.55;stroke-width:1.5}.jfd .rdr .sw{fill:#7ff0bd;fill-opacity:.38;stroke:none;transform-origin:20px 20px;animation:rdrS 4s linear infinite}.jfd .rdr .dt1,.jfd .rdr .dt2{fill:#d8ffee;stroke:none;animation:rdrD 4s linear infinite}.jfd .rdr .dt2{animation-delay:-1.7s}
@media(prefers-reduced-motion:reduce){.jfd .rdr *{animation:none!important}}@media(max-width:760px){.jfd .lec2{grid-template-columns:minmax(0,1fr);gap:8px}}

.jfd .fxh{display:flex;align-items:center;gap:12px 22px;flex-wrap:wrap;margin-bottom:14px}.jfd .fxh h1{margin:0;font-size:32px;line-height:40px}.jfd .fxh .tabs{margin:0}.jfd .fxa{display:flex;align-items:center;gap:8px;margin-left:auto}.jfd .fxa .pl.sv{margin:0;height:28px;line-height:28px;padding:0 12px}
;white-space:nowrap}.jfd .fxk:focus-visible,.jfd .mob:focus-visible,.jfd .xy.go:focus-visible,.jfd .dot:focus-visible,.jfd .ae1:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfd .fxt{display:flex;align-items:center;justify-content:space-between;gap:12px 18px;flex-wrap:wrap;margin-bottom:14px}.jfd .fxt .zbar{margin:0}
.jfd .card.now{display:flex;align-items:center;gap:10px;padding:5px 8px 5px 18px;border-radius:16px;min-width:0;max-width:100%}.jfd .now .cl{display:flex;align-items:center;gap:7px;flex:none}.jfd .now .cl b{font-size:20px;line-height:36px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}.jfd .now .cl i{font-style:normal;font-size:15px}
.jfd .wl{display:flex;gap:2px;min-width:0;overflow:hidden}.jfd .wc{display:flex;align-items:center;gap:7px;height:36px;line-height:36px;padding:0 11px;border-radius:11px;flex:none}.jfd .wc b{font-size:14px;font-weight:700}.jfd .wc small{font-size:13px;color:var(--sub);font-variant-numeric:tabular-nums}.jfd .wc.cur{background:var(--acb)}.jfd .wc.cur b{color:var(--act)}.jfd .now .wxgo{flex:none}
.jfd .fxg{--fh:800px;display:grid;grid-template-columns:min(var(--fh),54%) minmax(0,1fr);gap:18px;align-items:start}
.jfd .mapc.mapc{padding:0;position:relative;overflow:hidden;border:0;border-radius:22px;background:none}.jfd .mbox{position:relative;width:100%}.jfd .fxg .map{border-radius:22px}
.jfd .mlay{position:absolute;z-index:6;left:10px;right:10px;bottom:10px;display:flex;flex-wrap:wrap;gap:5px;pointer-events:none}.jfd .mtop{position:absolute;z-index:6;left:10px;top:10px}.jfd .mtop .ord{margin:0;background:#ffffffe6;box-shadow:0 2px 8px #0003}.jfd .mtop .ord button{height:30px;line-height:30px;font-size:13.5px;padding:0 12px;color:#5d5870}.jfd .mtop .ord button.on{background:#6d4fe0;color:#fff}
.jfd .mlay>*{all:unset;pointer-events:auto;box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;height:30px;line-height:30px;padding:0 11px 0 9px;border-radius:15px;background:#fffffff0;color:#2a2734;box-shadow:0 2px 8px #0003;font:700 13px/30px ${F};white-space:nowrap}.jfd .mlay>.lay{cursor:pointer}.jfd .mlay>.lay:hover{background:#fff}.jfd .mlay>.lay.off{background:#e9e6f0f0;color:#6b6781;box-shadow:none}.jfd .mlay>.lay.off i{filter:grayscale(1);opacity:.45}.jfd .mlay>.lgd{background:rgba(29,26,43,.78);color:#fff}.jfd .mlay .sw-ar,.jfd .mlay .emo{font-style:normal;font-size:12px;line-height:30px}
.jfd .mapc.mapc{container:mapc/inline-size}.jfd .mlay>.lmo.lmo{display:none}@container mapc (max-width:720px){.jfd .mlay>.lmo.lmo{display:inline-flex;padding:0 12px}.jfd .mlay:not(.op)>:not(.lmo){display:none}}
.jfd .mk.stm{all:unset;position:absolute;transform:translate(-50%,-50%);display:none;box-sizing:border-box;cursor:pointer;width:36px;height:36px;line-height:31px;border-radius:50%;border:2.5px solid #fff;background:#6d4fe0;color:#fff;font:800 15px/31px ${F};text-align:center;box-shadow:0 0 0 5px rgba(109,79,224,.28),0 3px 9px rgba(0,0,0,.4);z-index:4}.jfd .mk.stm.on{background:#e2532f;box-shadow:0 0 0 6px rgba(226,83,47,.32),0 3px 9px rgba(0,0,0,.4);z-index:6}
.jfd .fxg[data-on="do"] .mk.stm{display:block}.jfd .fxg[data-on="do"] .mk.nm.nm{opacity:.34;outline:0}.jfd .fxg[data-on="do"] :is(.mk.tr,.mk.tga,.mk.tgp){display:none}
.jfd .mk.ping{width:30px;height:30px;border-radius:50%;border:4px solid #e2532f;background:rgba(226,83,47,.18);pointer-events:none;z-index:5}.jfd .mk.ping:after{content:"";position:absolute;inset:-4px;border-radius:50%;border:3px solid #e2532f;animation:jfdPg 1.4s ease-out 3}@keyframes jfdPg{from{transform:scale(1);opacity:.9}to{transform:scale(2.4);opacity:0}}@media(prefers-reduced-motion:reduce){.jfd .mk.ping:after{animation:none}}
.jfd .fxr.fxr{padding:0;height:var(--fh);display:flex;flex-direction:column;overflow:hidden;container:fxr/inline-size}
.jfd .fxtb{position:relative;display:flex;flex:none;padding:0 14px;border-bottom:1px solid var(--ln)}.jfd .fxk{all:unset;cursor:pointer;position:relative;z-index:1;box-sizing:border-box;display:flex;align-items:center;gap:6px;height:58px;padding:0 18px;border-radius:12px;font:700 16px/24px ${F};color:var(--sub);white-space:nowrap}.jfd .fxk i{font-style:normal}.jfd .fxk:hover{color:var(--tx)}.jfd .fxk.on{color:var(--act)}.jfd .fxtb>.sld{border-radius:0!important;box-shadow:inset 0 -3px 0 var(--ac)}
.jfd .fxb{flex:1;min-height:0}.jfd .fxp{height:100%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:20px 24px 28px;font-size:15px;line-height:24px}.jfd .fxp[hidden]{display:none}.jfd .fxp>h3:first-child,.jfd .fxp>[data-r]>h3:first-child{margin-top:0}
.jfd .fxp[data-fxp="ls"]:not([hidden]){display:flex;flex-direction:column;padding:0;overflow:hidden}.jfd .side{flex:0 1 auto;min-height:190px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:16px 22px 12px;display:grid;grid-template-columns:230px minmax(0,1fr);gap:8px 14px;align-items:center;align-content:start}
.jfd .side .srch{height:36px}.jfd .lst{display:contents}.jfd .lst>*{grid-column:1/-1}.jfd .lst>.lh{grid-column:2;padding:0;min-width:0}.jfd .side .bzar{grid-column:1/-1}.jfd .side:has(.bzar) .lst>.lh{grid-row:1}.jfd .lh .elg{padding:0;margin-left:10px;gap:4px 10px;font-size:13px}
.jfd .its{columns:2;column-gap:34px}.jfd .its .it{break-inside:avoid}.jfd .its.g2{columns:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 34px;align-items:start}.jfd .its.g2 .cap{grid-column:1/-1}.jfd .its:not(.g2) .it{padding:5px 8px}.jfd .it .ib .r1{min-height:28px}.jfd .r1 .pl{flex:none}.jfd .r1>.r2{margin-left:auto}.jfd .anyt{font-size:13px;color:var(--sub);font-weight:600;padding-right:8px}.jfd .its.g2 .ib>.r2{flex-wrap:wrap}
.jfd .dt{flex:1 0 auto;max-height:57%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;border-top:2px solid var(--ln)}.jfd .dt:has(.phint){flex:none}.jfd .dt .phint{border:0;padding:15px 24px 17px;font-size:14px;text-align:center}
.jfd .dt .pop.pe{position:static;max-height:none;overflow:visible;border:0;border-radius:0;box-shadow:none;background:none;-webkit-backdrop-filter:none;backdrop-filter:none}.jfd .dt .phr{border-radius:0}.jfd .pbs>.pbd:not(.on){display:none}.jfd .pbs:not(.n1)>.pbd>.ph5{display:none}
@container fxr (min-width:600px){.jfd .dt .pop.pe{display:grid;grid-template-columns:clamp(250px,27%,330px) minmax(0,1fr);gap:0 8px;padding:18px 10px 20px 22px;align-items:start}.jfd .dt .phr{border-radius:16px}.jfd .dt .phr:not(.np){height:204px}.jfd .dt .pcs{padding:12px 0 0}.jfd .dt .pin{padding:12px 2px 0}.jfd .dt .ptw{padding-top:0;position:static}.jfd .dt .pbd.one,.jfd .dt .pbs.n1>.pbd{padding-top:0}.jfd .pbs.n1>.pbd>.ph5{border-top:0;padding-top:0}}
@container fxr (min-width:940px){.jfd .dt .ptw{display:none}.jfd .dt .pbs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.jfd .dt .pbs.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.jfd .dt .pbs.n1{grid-template-columns:minmax(0,1fr)}.jfd .dt .pbs>.pbd.pbd{display:block;padding:0 16px 4px}.jfd .dt .pbs>.pbd+.pbd{border-left:1px solid var(--ln)}.jfd .dt .pbs>.pbd>.ph5.ph5{display:block;border-top:0;padding-top:0;margin-bottom:6px;font-size:16px}}
@container fxr (max-width:759px){.jfd .its{columns:1}.jfd .its.g2{grid-template-columns:minmax(0,1fr)}.jfd .side{grid-template-columns:minmax(0,1fr)}.jfd .side .lst>.lh.lh.lh{grid-column:1/-1;grid-row:auto}.jfd .fxk{padding:0 11px;font-size:15px;flex:1 1 auto;justify-content:center}.jfd .fxtb{padding:0 6px}.jfd .fxk i{display:none}}
.jfd .fxk2{columns:2;column-gap:14px}.jfd .fxc{break-inside:avoid;background:var(--in);border:1px solid var(--ln);border-radius:18px;padding:16px 18px;margin:0 0 14px;min-width:0}.jfd .fxc h4,.jfd .fxh4{margin:0 0 8px;font-size:16px;line-height:24px;font-weight:800;color:var(--tx);word-break:keep-all}.jfd .fxh4{margin:20px 0 8px}.jfd .fxh4:first-child{margin-top:0}.jfd .card .fxp p{font-size:14px;line-height:22px}.jfd .fxc+.fxk2{margin-top:14px}@container fxr (max-width:719px){.jfd .fxk2{columns:1}}
.jfd .fxu{list-style:none;margin:6px 0 0;padding:0}.jfd .fxu li{position:relative;margin:5px 0;padding-left:14px;word-break:keep-all;font-size:15px;line-height:24px;color:var(--tx)}.jfd .fxu li:before{content:"";position:absolute;left:1px;top:10px;width:5px;height:5px;border-radius:50%;background:var(--ac);opacity:.55}
.jfd .fxkv{display:grid;grid-template-columns:112px minmax(0,1fr);gap:4px 12px;padding:8px 0;border-top:1px solid var(--ln);font-size:15px;line-height:24px;word-break:keep-all}.jfd h4+.fxkv{border-top:0;padding-top:2px}.jfd .fxkv b{font-weight:700;color:var(--act)}.jfd .fxkv.cmd{display:flex;flex-wrap:wrap;gap:4px 12px}.jfd .fxkv code{font:700 14px/24px ui-monospace,Menlo,monospace;background:var(--soft);padding:0 9px;border-radius:7px;white-space:nowrap}
.jfd .xy.go.go{all:unset;cursor:pointer;display:inline-flex;box-sizing:border-box;height:24px;line-height:24px;padding:0 9px;border-radius:8px;background:var(--acb);color:var(--act);font:700 13.5px/24px ${F};font-variant-numeric:tabular-nums;white-space:nowrap;vertical-align:top}.jfd .xy.go:hover{filter:brightness(.96)}
.jfd .fxn{display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:var(--sub);font-size:14px;margin-bottom:16px}.jfd .fxn .lecz{margin-left:auto}
.jfd .fxs{position:relative;display:grid;grid-template-columns:42px minmax(0,1fr);gap:0 18px;padding-bottom:22px}.jfd .fxs:before{content:"";position:absolute;left:20px;top:46px;bottom:4px;width:2px;background:var(--ln)}.jfd .fxs:last-child:before{display:none}.jfd .fxs .dot{all:unset;box-sizing:border-box;width:42px;height:42px;border-radius:50%;background:var(--ac);color:#fff;font:800 16px/42px ${F};text-align:center}.jfd .fxs button.dot{cursor:pointer}.jfd .fxs button.dot:hover{filter:brightness(1.12)}.jfd .fxs .dot.h{background:var(--soft);color:var(--sub)}.jfd .fxs h4{margin:0;font-size:17px;line-height:28px;padding-top:6px;word-break:keep-all}.jfd .fxs .fxu{margin-top:2px}.jfd .fxs .un{margin:6px 0 0;color:var(--okt);font-weight:700;font-size:15px!important}
.jfd .hunt{margin-top:10px}.jfd .hunt .cap{display:block;margin-bottom:5px;font-size:13px;word-break:keep-all}.jfd .mobs{margin:0}.jfd .mob.mob{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;height:32px;line-height:32px;padding:0 11px;border-radius:10px;background:var(--soft);font:700 14px/32px ${F};color:var(--tx)}.jfd button.mob{cursor:pointer}.jfd button.mob:hover{background:var(--acb)}.jfd .mob em{padding:0;font-size:13px}.jfd .mobs:not(.all) .mo{display:none}.jfd .mobs.all .mr{display:none}.jfd .mob.mr{color:var(--act)}
.jfd .fxs .tp{max-width:640px}.jfd .fxss{margin-bottom:6px}.jfd .aes{display:flex;flex-wrap:wrap;gap:6px;margin:0}.jfd .ae1.ae1{all:unset;cursor:pointer;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;height:36px;line-height:36px;padding:0 12px;border-radius:11px;background:var(--soft);font:600 14px/36px ${F}}.jfd .ae1:hover{background:var(--acb)}.jfd .ae1 em{font-style:normal;color:var(--sub);font-size:13px}
.jfd .elt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;margin-bottom:10px}.jfd .elt>span{display:flex;align-items:center;gap:8px;height:38px;border-top:1px solid var(--ln);font-size:15.5px;font-weight:700}.jfd .elt>span:nth-child(-n+3){height:28px;border:0;font-size:13px;color:var(--sub)}.jfd .elt .el{width:13px;height:13px}.jfd .elt .ec:not(.me){font-weight:600}
.jfd .pwr{display:flex;gap:10px;align-items:flex-end;height:150px;margin:4px 0 12px}.jfd .pwr>div{flex:1;min-width:0;height:100%;display:grid;grid-template-rows:22px minmax(0,1fr) 22px;justify-items:center}.jfd .pwr i{grid-row:2;align-self:end;width:100%;background:linear-gradient(180deg,var(--ac),#9a84ee);border-radius:8px 8px 3px 3px}.jfd .pwr b{font-size:14px;line-height:22px;color:var(--act)}.jfd .pwr small{grid-row:3;font-size:13px;line-height:22px;color:var(--sub)}.jfd .fac{display:flex;align-items:center;gap:8px}
.jfd .fxfl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}.jfd .fxfl>div{display:grid;grid-template-columns:28px minmax(0,1fr);gap:4px 9px;align-content:start;background:var(--acb);border-radius:16px;padding:13px 15px}.jfd .fxfl u{text-decoration:none;width:26px;height:26px;border-radius:50%;background:var(--ac);color:#fff;font:800 14px/26px ${F};text-align:center}.jfd .fxfl b{font-size:16px;line-height:26px}.jfd .fxfl span{grid-column:1/-1;font-size:14px;line-height:22px;word-break:keep-all}@container fxr (max-width:859px){.jfd .fxfl{grid-template-columns:repeat(2,minmax(0,1fr))}}@container fxr (max-width:420px){.jfd .fxfl{grid-template-columns:minmax(0,1fr)}}
.jfd .fxp :is(.acts,.items){grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}.jfd .fxp .rws{grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}.jfd .fxp :is(.act,.itm){border-radius:14px;padding:12px 14px}.jfd .fxp .ah b{font-size:15px}.jfd .fxp .aj{font-size:13px;line-height:19px;word-break:keep-all}.jfd .fxp .ae2{font-size:14px;line-height:21px;word-break:keep-all}.jfd .fxp .rc{font-size:13px}.jfd .fxp .rc em{font-size:13px}.jfd .fxp .mn1{height:24px;font-size:13px}.jfd .fxp .rw1{padding:10px 13px;border-radius:13px;font-size:13.5px;line-height:20px}.jfd .fxp .rw1 b{font-size:14.5px;white-space:normal;word-break:keep-all}.jfd .fxp .lzb{margin:2px 0 12px}
.jfd .fxp .step p{font-size:14.5px;line-height:22px}.jfd .fxp .step h4{font-size:15.5px}
.jfd .cnt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0 8px}.jfd .cnt span{background:var(--soft);border-radius:12px;padding:8px 12px;display:flex;flex-direction:column}.jfd .cnt small{font-size:13px;color:var(--sub);line-height:20px}.jfd .cnt b{font-size:15.5px;line-height:24px}
.jfd .fxp .bzqg,.jfd .fxp .crqg{margin-bottom:14px}@container fxr (max-width:899px){.jfd .fxp .bzqg,.jfd .fxp .crqg,.jfd .fxp .crjw,.jfd .fxp .crrd{grid-template-columns:minmax(0,1fr)}}
@media(max-height:860px){.jfd .dt{max-height:52%}}
@media(max-width:1100px){.jfd .fxg{grid-template-columns:minmax(0,1fr);gap:12px}.jfd .fxr.fxr{height:auto;overflow:visible}.jfd .fxp,.jfd .side,.jfd .dt{height:auto;max-height:none;overflow:visible}.jfd .fxp[data-fxp="ls"]:not([hidden]){overflow:visible}.jfd .dt:has(.phint){display:none}.jfd .dt{order:-1;border-top:0;border-bottom:2px solid var(--ln)}.jfd .mapc{scroll-margin-top:70px}.jfd .card.now{width:100%}.jfd .wl{flex:1;overflow-x:auto;scrollbar-width:none}}
@media(max-width:760px){html .jfd .fxtb.fxtb{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));padding:4px}.jfd .fxk.fxk{height:44px;padding:0 4px;font-size:14.5px}.jfd .fxh{gap:10px}.jfd .fxh h1{font-size:28px;line-height:36px}.jfd .fxh .tabs{order:3;width:100%}.jfd .fxp{padding:16px 14px 20px}.jfd .side{padding:14px}.jfd .card.now{padding:4px 6px 4px 12px}.jfd .cnt b{font-size:15px;letter-spacing:-.3px}.jfd .mlay{left:6px;right:6px;bottom:6px;gap:4px}.jfd .mlay>*{height:26px;line-height:26px;font-size:12px;padding:0 9px 0 7px}.jfd .mk.stm{width:28px;height:28px;font-size:12.5px;line-height:23px}.jfd .fxs{gap:0 12px;grid-template-columns:36px minmax(0,1fr)}.jfd .fxs .dot{width:36px;height:36px;line-height:36px;font-size:14px}.jfd .fxs:before{left:17px;top:40px}.jfd .fxs h4{padding-top:3px}.jfd .fxkv{grid-template-columns:92px minmax(0,1fr)}.jfd .lh .elg{margin-left:0}}
`;
  let css = null;
  function mount(el) {
    host = el; S = load();
    S.room = /^#(eu=|radar$)/.test(location.hash) ? 1 : 0; // 특수필드로 들어오면 늘 세부 페이지부터 · 레이더는 단추 · 링크 · 뒤로 가기로만
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="jb-in jfd-root"></div>'; root = el.firstChild; const at = openAt();
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    root.addEventListener('jampz', onResize); // 지도 확대 · 이동 뒤 이름표 · 창 자리 다시
    addEventListener('resize', onResize); addEventListener('jam:openat', onOpenAt);
    draw(at);
    data().then(() => { draw(); aim(); }).catch(e => { if (root) root.innerHTML = `<div class="jfd"><div class="card"><div class="none">${esc(e.message)} — 새로고침 해 주세요.</div></div></div>`; });
    clearInterval(tickT); tickT = setInterval(tick, 30000);
  }
  function unmount() { clearInterval(tickT); if (window.JamFieldBa) window.JamFieldBa.off(); if (window.JamFieldRoom) window.JamFieldRoom.off(); removeEventListener('resize', onResize); removeEventListener('jam:openat', onOpenAt); host = null; root = null; }
  // 지금 보는 곳 (link.js) · 레이더 방은 field-room.js 가 주소를 따로 맡음
  function atNow() {
    if (!root || inRoom()) return null; const b = S[S.tab], k = S.tab === 'dd' ? S.dk : S.eo ? 'eo' : '', fl = k && S.df[k] ? [S.df[k]] : [];
    if (k) return ['dd', k].concat(fl); if (S.tab === 'eureka') return S.arm || S.box ? ['eureka', S.arm ? 'arm' : 'box'] : !D ? ['eureka'] : ['eureka', zone().key].concat(S.au ? [] : S.sel || []);
    return !b ? [S.tab] : b.bx ? [S.tab, 'box'] : [S.tab, b.z ? 2 : 1].concat(!b.au && /^[cfm]\d+$/.test(b.s || '') ? b.s : []);
  }
  window.JamField = { mount, unmount, at: atNow };
})();
