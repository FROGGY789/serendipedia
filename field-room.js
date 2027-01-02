/* 🤝 특수필드 · 에우레카 「에우레카 레이더」 — 같은 인스턴스에 있는 사람들이 한 방에서 마물 나온 때를 같이 적음. field.js 가 처음 열 때만 받아 부름
 *   window.JamFieldRoom.mount(el, ctx) / off() — ctx = { D, okAt, wAt, isNight, areasOf, hm, mins, pct, patch, can, esc, BASE, VER, MAPURL, again }
 *   실시간: live.js 의 JamRT.open('/eu?r=코드') ↔ live/src/index.js Eu (로그인 표는 안 보냄 · 가입 없이 씀)
 *     → { t:'hi', u, n, p } · { t:'ck', f, m? } · { t:'un', f } · { t:'undo', i } · { t:'at', f } · { t:'rs' } 초기화 · { t:'ex', e } 1시간 연장   ← all · who · op · at · no · gone
 *   시각은 모두 서버 시계(skew) · 방 자료는 서버에만 있고 닫히는 때 지워짐
 *   목록(A): 2시간 + 날씨 + 밤을 합쳐 먼저 부를 수 있는 순서 · 지도(B): 사진 둘레 고리 = 남은 시간. 체크해도 줄은 잠깐 제자리에 있다가 부드럽게 옮겨 감 (레벨 순이면 안 움직임)
 *   저장(이 브라우저): jamkeon.euroom = { r 코드, p 비밀번호, end } · jamkeon.euroom.me = { u 브라우저 번호, n 이름, v 보기, o 순서 }
 *   권한: field.room (없으면 field.eureka 를 따름)
 */
(() => {
  'use strict';
  if (window.JamFieldRoom) return;
  const H = 175000, P = 1400000, CD = 7200000, K1 = 'jamkeon.euroom', K2 = 'jamkeon.euroom.me';
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };
  let C = null, el = null, css = null, rt = null, tm = 0;
  let ph = 'out', R = null, who = [], me = -1, skew = 0, on = false, fails = 0, code = ''; // ph: out 들어가기 · wait 잇는 중 · in 방 안
  let msg = '', F = { z: 0, c: '', jn: 0, busy: 0 }, sel = 0, tb = 0, au = 0; // F = 들어가기 칸
  let ord = [], grp = {}, hold = 0, mv = 0, rows = new Map(), lastV = '', foc = 0, focT = 0, sent = 0;
  const E = s => C.esc(s), now = () => Date.now() + skew;
  const M = (() => { const o = ls(K2) || {}; if (!/^[a-z0-9]{10,24}$/.test(o.u || '')) o.u = [...crypto.getRandomValues(new Uint8Array(14))].map(b => (b % 36).toString(36)).join(''); return Object.assign({ n: '', o: 't' }, o); })();
  const keepM = () => ls(K2, M), COL = ['#6a3fe0', '#e0560a', '#12883c', '#e02c7c', '#1670e0', '#7a4a21', '#0a8c94', '#c41c1c', '#22337e', '#857c00', '#a51cb3', '#3d4250', '#559400', '#2f95cf', '#b0567a', '#6b7a90'], col = k => COL[(k >= 0 ? k : 0) % COL.length]; // 손님마다 다른 체크 색
  const nick = () => M.n || ''; // 안 적으면 로그인한 사람도 서버가 꼬마 친구 이름을 붙임
  const Z = () => C.D.zones[R.z], SHORT = i => C.D.zones[i].short, nmOf = f => Z().nms.find(n => n.fate === f);
  const link = () => location.origin + location.pathname.replace(/index\.html$/, '') + '#eu=' + R.r; // 누르면 바로 그 방 (코드만 알면 누구나 같이 체크)
  const parse = s => { const m = String(s || '').trim().match(/(?:^|#eu=)([a-z0-9]{5})(?:-\d{4})?$/i); return m ? m[1].toUpperCase() : ''; }; // 뒤의 -숫자 = 예전 링크의 열쇠 (이제 안 씀)
  const okR = r => /^[A-HJKMNP-Z2-9]{5}$/.test(r), NOR = '그런 방이 없어요. 방 코드를 다시 확인해 주세요.'; // 코드에는 0 O 1 I L 이 없음
  // 한글로 쳐도 영어 자판 그대로 읽음 (ㄱㅇ38ㅡ → RD38M)
  const J1 = 'r R s e E f a q Q t T d w W c z x v g'.split(' '), J2 = 'k o i O j p u P h hk ho hl y n nj np nl b m ml l'.split(' '), J3 = ' r R rt s sw sg e f fr fa fq ft fx fv fg a q qt t T d w c z x v g'.split(' '), JC = 'r R rt s sw sg e E f fr fa fq ft fx fv fg a q Q qt t T d w W c z x v g'.split(' ').concat(J2);
  const eng = s => [...s].map(c => { const n = c.charCodeAt(0), h = n - 0xac00; return h >= 0 && h < 11172 ? J1[h / 588 | 0] + J2[(h % 588) / 28 | 0] + J3[h % 28] : n >= 0x3131 && n <= 0x3163 ? JC[n - 0x3131] : c; }).join('');
  const toCode = s => /#eu=/i.test(s) ? parse(s) : eng(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  // 방 안에서는 주소창 주소 = 초대 링크 (그대로 복사해서 보내도 됨)
  const bar = h => { try { if (h ? location.hash !== h : /^#(eu=|radar$)/.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search + h); } catch (e) {} };

  /* ---------- 연결 ---------- */
  function join(r) {
    if (!okR(r)) { leave(true); msg = NOR; return draw(); }
    leave(true); code = r; ph = 'wait'; fails = 0; msg = ''; draw();
    if (!window.JamRT) { let i = 0; const t = setInterval(() => { if (window.JamRT) { clearInterval(t); if (ph === 'wait' && code === r) link2(r); } else if (++i > 40) { clearInterval(t); ph = 'out'; msg = '실시간 서버에 연결하지 못했어요. 새로고침 해 주세요.'; draw(); } }, 200); return; }
    link2(r);
  }
  function link2(r) {
    rt = window.JamRT.open('/eu?r=' + r, { anon: 1, up: hi, on: recv, down: b => { on = false; sent = 0; if (ph === 'wait' && !b && ++fails >= 4) { leave(true); msg = '실시간 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.'; draw(); return; } draw(); } });
  }
  const hi = () => rt && rt.send({ t: 'hi', u: M.u, n: nick() });
  function leave(quiet) { bar(''); if (rt) { const x = rt; rt = null; x.close(); } on = false; ph = 'out'; R = null; who = []; me = -1; sel = 0; rq = 0; ord = []; rows.clear(); lastV = ''; sent = 0; if (!quiet) { ls(K1, null); draw(); } }
  function recv(j) {
    if (j.now) skew = j.now - Date.now();
    if (j.t === 'gone') { const was = ph === 'in' || (ls(K1) || {}).r === code; leave(true); ls(K1, null); msg = was ? '방이 닫혔어요. 방은 3시간이 지나면 저절로 닫히고, 「1시간 연장」을 누르면 더 열려 있어요.' : '그런 방이 없어요. 코드를 잘못 쳤거나 이미 닫힌 방이에요.'; return draw(); }
    if (j.t === 'all') { const f = ph !== 'in'; R = j.r; who = j.who; me = j.me; on = true; ph = 'in'; F.jn = 0; F.c = ''; ls(K1, { r: R.r, end: R.end }); bar(link().slice(link().indexOf('#'))); if (f) { ord = []; hold = 0; au = 1; const m = who.find(q => q.k === me); if (m && !M.n) toast(`이 방에서 내 이름은 「${m.n}」`); } if (j.rs) { sel = 0; ord = []; hold = 0; sent = 0; rq = 0; toast(j.rk === me ? '새 인스턴스로 교체했어요. 3시간을 새로 재요.' : `${j.rs} 님이 새 인스턴스로 교체했어요. 3시간을 새로 재요.`); } if (j.ex) toast(`${j.rk === me ? '1시간 늘렸어요.' : j.ex + ' 님이 1시간 늘렸어요.'} ${C.hm(R.end)}에 닫혀요.`); return draw(); }
    if (!R) { if (j.t === 'no') bad(j.e); return; }
    if (j.t === 'who') who = j.who;
    else if (j.t === 'at') { const x = who.find(q => q.k === j.k); if (x) x.f = j.f; }
    else if (j.t === 'op') { if (j.d) R.d[j.f] = j.d; else delete R.d[j.f]; hold = Date.now() + 5000; }
    else if (j.t === 'no') { if (j.d) R.d = j.d; if (j.end) { R.end = j.end; ls(K1, { r: R.r, end: R.end }); draw(); } bad(j.e); }
    draw();
  }
  function bad(e) {
    toast(e === 'max' ? '지금부터 6시간까지만 늘릴 수 있어요.' : e === 'done' ? '다른 사람이 먼저 고쳤어요.' : '다시 해 주세요.');
  }
  function op(o, f, d) {
    if (!on || !rt || !rt.send(o)) return toast('연결이 끊겨서 다시 잇는 중이에요. 이어지면 눌러 주세요.');
    if (f) { if (d) R.d[f] = [d, (who.find(q => q.k === me) || {}).n || nick(), me, 0]; else delete R.d[f]; hold = Date.now() + 5000; draw(); } // 내 화면은 바로 · 서버 답이 오면 그 값으로
  }

  /* ---------- 다음에 부를 수 있는 때 ---------- */
  function nx(n, t) {
    const e = R.d[n.fate], cd = e && t - e[0] < CD ? e[0] + CD : 0, s = Math.max(t, cd), z = Z(); let at = 0;
    if (!n.w.length && !n.night) return { at: s, cd, any: 1, go: !cd };
    if (C.okAt(z, n, s)) at = s; else { const b = Math.floor(s / H) * H; for (let i = 1; i < 2400; i++) if (C.okAt(z, n, b + i * H)) { at = b + i * H; break; } }
    if (!at) return { at: Infinity, cd, go: false };
    let u = Math.floor(at / H) * H + H; for (let i = 0; i < 400 && C.okAt(z, n, u); i++) u += H;
    let f = Math.floor(at / H) * H; for (let i = 0; i < 400 && C.okAt(z, n, f - H); i++) f -= H; // f = 그 날씨 · 밤이 시작한 때
    return { at, until: u, from: f, cd, go: at <= t };
  }
  const left = (ms, t) => { const m = Math.max(1, Math.ceil((ms - t) / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; };
  const lbar = (f, u, t) => { const v = Math.max(3, Math.min(100, Math.round((u - t) / (u - f) * 100))); return `<i class="br${u - t < 6e5 ? ' lo' : ''}" aria-hidden="true"><i style="width:${v}%"></i></i>`; }; // 남은 시간만큼 차 있는 바 (10분 아래면 주황)
  function calc() { // g = 묶음: 0 지금 · 1 날씨나 밤을 기다림 · 2 2시간을 기다림
    const t = now(), L = Z().nms.map(n => { const x = Object.assign({ n }, nx(n, t)); x.g = x.go ? 0 : x.cd ? 2 : 1; return x; });
    const by = M.o === 'lv' ? (a, b) => a.n.lv0 - b.n.lv0 : (a, b) => a.g - b.g || (a.go ? (a.until || 9e15) - (b.until || 9e15) || a.n.lv0 - b.n.lv0 : a.at - b.at || a.n.lv0 - b.n.lv0);
    const Q = [...L].sort((a, b) => by(a, b) || 0).map(x => x.n.fate);
    if (ord.length !== Q.length || M.o === 'lv' || (Date.now() > hold && Date.now() - mv > 3500)) { ord = Q; grp = {}; L.forEach(x => { grp[x.n.fate] = x.g; }); } // 방금 체크했거나 줄 위에서 고르는 중이면 순서와 묶음을 그대로 둠
    else L.forEach(x => { x.g = grp[x.n.fate]; });
    L.sort((a, b) => ord.indexOf(a.n.fate) - ord.indexOf(b.n.fate)); return { t, L, Q };
  }
  const why = (x, t) => {
    const c = x.n.w.length ? `${x.n.w[0]} 날씨` : '밤';
    if (x.go) return ['부를 수 있음', x.until ? `${c} ${left(x.until, t)} 남음` : R.d[x.n.fate] ? '2시간 지났어요' : '아직 기록 없음'];
    return [left(x.at, t) + ' 후', x.cd && x.at === x.cd ? '2시간이 지나면' : c + (x.n.w.length ? '가 되면' : '이 되면')];
  };

  /* ---------- 그리기 ----------
   * 화면: 위 한 줄(방 · 사람 · 초대) + 큰 지도 한 장. 지도 위에 왼쪽 = 목록 · 오른쪽 = 고른 마물 큰 도감 (폰은 지도 → 도감 → 목록)
   * 지도: 틀이 네모반듯하지 않아서 k=1 일 때의 지도 자리(x0, y0, 한 변 S)를 직접 정하고, 확대 · 이동은 mapzoom.js 에 맡김 */
  const SMQ = matchMedia('(max-width:1060px)'), RMQ = matchMedia('(prefers-reduced-motion:reduce)');
  const pic = (n, p, s) => n.ph & (p === 't' ? 2 : 1) ? `<img class="ri" src="${C.BASE}assets/eumob/${p}${n.fate}.webp?v=${C.VER}"${s ? ` width="${s}" height="${s}" loading="lazy"` : ''} alt="" draggable="false">` : `<i class="ri n0"${s ? ` style="width:${s}px;height:${s}px"` : ''}></i>`;
  const CK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 10.300l3.700 3.700 7.300-8"/></svg>', XX = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>';
  const trg = n => n.trig && n.trig.ko ? n.trig : null, xyT = a => `${(+a[0]).toFixed(1)}, ${(+a[1]).toFixed(1)}`;
  const sh = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m + '분'; };
  function tag(f) { // 그 줄을 보고 있는 사람
    const o = who.filter(q => q.f === f && q.k !== me); return o.length ? { k: o[0].k, h: `<em class="tg">${E(o[0].n)}${o.length > 1 ? ` 외 ${o.length - 1}명` : ''}</em>` } : null;
  }
  const GN = ['지금 갈 수 있는 곳', '날씨 · 밤을 기다려요', '2시간 기다려요'];
  const KING = new Set([1329, 1364, 1404, 1423]), CROWN = '<svg class="kg" viewBox="0 0 20 16" role="img" aria-label="지역 왕 마물"><path d="M2.600 14.500 1 4.200l5 3.600L10 1l4 6.800 5-3.600-1.600 10.300z"/></svg>'; // 지역 왕 마물 (고대무기 재료)
  const ems = v => [...v].reduce((a, c) => a + (/[가-힣]/.test(c) ? .9 : .34), 0), nf = (v, k) => { const b = 15 * (1 + (+document.documentElement.dataset.fs || 0) * .13), z = (LW - 146 - (k ? 23 : 0)) / ems(v); return SMQ.matches || z >= b ? '' : ` style="font-size:${z.toFixed(1)}px"`; }; // 긴 이름은 한 줄에 들어오게 살짝 작게
  function rowIn(x, t) {
    const n = x.n, g = tag(n.fate), s = sel === n.fate, q = trg(n), e = R.d[n.fate], d = !!x.cd;
const cdw = x.cd && x.at === x.cd, tm = x.go ? x.until ? `<span class="l3 tn">${lbar(x.from, x.until, t)}<b>${left(x.until, t)} 남음</b></span>` : M.o === 'lv' ? '<span class="l3"><b>지금 가능</b></span>' : '' : `<span class="l3 tn"><b>${left(x.at, t)} 후</b></span>`, wl = (x.go ? x.until : !cdw) ? C.whoL(n).map(w => `<span class="l4">${E(w)}</span>`).join('') : '';
    return { c: `rr${KING.has(n.fate) ? ' kng' : ''} g${x.g}${g ? ' lv' : ''}${s ? ' sel' : ''}`, u: g ? col(g.k) : '', h: `${g ? g.h : ''}<button type="button" class="rb" data-rs="${n.fate}" aria-pressed="${s}"><i class="lvl tn">${n.lv0}</i>${pic(n, 's', 38)}<span class="nm"><b${nf(n.ko, KING.has(n.fate))}>${KING.has(n.fate) ? CROWN : ''}${E(n.ko)}</b>${tm}${wl}</span></button><button type="button" class="rk${d ? ' on' : ''}" data-rk="${n.fate}" aria-pressed="${d}" aria-label="${E(n.ko)} ${d ? '체크 풀기' : '나왔어요'}"${d ? ` style="--u:${col(e[2])}"` : ''}>${d ? CK : ''}</button>` };
  }
  function list(O) {
    const h = el.querySelector('[data-r2="list"]'); if (!h) return; const old = new Map(), I = []; let g = -1;
    O.L.forEach(x => { if (M.o !== 'lv' && x.g !== g) { g = x.g; I.push({ f: 'h' + g, c: 'hh', u: '', h: `<h3>${GN[g]}</h3><span class="sb nw">${O.L.filter(y => y.g === g).length}마리</span>` }); } I.push(Object.assign({ f: x.n.fate }, rowIn(x, O.t))); });
    const cur = [...h.children].map(c => c.dataset.f), nxt = I.map(x => '' + x.f), move = cur.length && cur.join() !== nxt.join();
    if (move && !RMQ.matches) for (const c of h.children) old.set(c, c.getBoundingClientRect().top);
    I.forEach((r, i) => { const key = r.c + r.u + r.h; let e = rows.get(r.f);
      if (!e) { e = document.createElement('div'); e.dataset.f = r.f; rows.set(r.f, e); }
      if (e._k !== key) { e.className = r.c; if (r.u) e.style.setProperty('--u', r.u); else e.style.removeProperty('--u'); if (e.firstChild) C.patch(e, r.h); else e.innerHTML = r.h; e._k = key; }
      if (h.children[i] !== e) h.insertBefore(e, h.children[i] || null); });
    while (h.children.length > I.length) h.lastChild.remove();
    old.forEach((y, c) => { if (!c.isConnected) return; const d = (y - c.getBoundingClientRect().top) / ZM; if (d && c.animate) c.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
  }
  /* 지도 자리: 가장 작게(1배) 하면 지도 그림 한 장이 양옆 칸 사이에 통째로 들어오는 크기 · F = 마물이 있는 곳만 꽉 차게 보는 크기 (도감을 닫아도 그대로) */
  let LW = 290;
  function crop() { const z = Z(), X = [], Y = []; z.nms.forEach(n => { if (n.x) { X.push(C.pct(n.x, z)); Y.push(C.pct(n.y, z)); } C.areasOf(n).forEach(a => { X.push(C.pct(a[0], z)); Y.push(C.pct(a[1], z)); }); }); (z.aetherytes || []).forEach(a => { X.push(C.pct(a.x, z)); Y.push(C.pct(a.y, z)); }); const a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y); return { w: b - a, h: d - c, x: (a + b) / 2, y: (c + d) / 2 }; }
  const side = W => { const f = 1 + (+document.documentElement.dataset.fs || 0) * .06; return [Math.round(Math.max(284, Math.min(300, W * .15)) * f), Math.round(Math.max(264, Math.min(282, W * .14)) * f)]; }; // 왼쪽 목록 · 오른쪽 도감 폭
  function geo() {
    const m = el.querySelector('.rmap'); if (!m || !m.clientWidth) return null; const W = m.clientWidth, H0 = m.clientHeight, s = SMQ.matches, D = el.querySelector('.dg'), c = crop(), [lw, dw] = side(W);
    const l = s ? 0 : lw + 14, r = s || !D || D.hidden ? W : W - dw - 14, r0 = s ? W : W - dw - 14, top = 40, px = s ? 58 : 104, py = s ? 48 : 92; // r = 지금 판에 안 가린 끝 · r0 = 도감 자리까지 뺀 끝 · px, py = 사진과 이름표가 차지하는 자리
    const tp = (c.y - c.h / 2) / 100, S = Math.min(r0 - l - (s ? 4 : 12), H0 - (s ? 4 : 12), s ? 1e9 : (H0 - 122) / (1 - tp)), F = Math.max(S, Math.min((r0 - l - px) / c.w, (H0 - top - py) / c.h) * 100);
    return { m, W, H: H0, S, F, c, s, l, r, r0, top, x: s ? (l + r0 - S) / 2 : Math.max(l + 4, Math.min((l + r0 - S) / 2, r0 - S)), y: s ? (H0 - S) / 2 : Math.max((H0 - S) / 2, Math.min(H0 - S - 6, 116 - tp * S)), // 맨 위 마물이 날씨 줄에 안 가리게
      u: (C.pct(11, Z()) - C.pct(10, Z())) / 100 * S };
  }
  function place() { // 지도 그림 자리 + 판에 안 가린 곳의 끝
    const g = geo(), i = el.querySelector('.mi'); if (!g) return null; const v = `left:${(g.x / g.W * 100).toFixed(3)}%;top:${(g.y / g.H * 100).toFixed(3)}%;width:${(g.S / g.W * 100).toFixed(3)}%;height:${(g.S / g.H * 100).toFixed(3)}%`;
    if (i._v !== v) { i._v = v; i.style.cssText = v + `;background-image:url("${C.BASE}assets/eumap/b${R.z}.webp?v=1"),url("${C.BASE}assets/eumap/${R.z}.webp?v=1")`; }
    const st = el.querySelector('.sg'); st.style.setProperty('--fr', (g.W - g.r) + 'px'); st.style.setProperty('--fl', g.l + 'px'); return g;
  }
  // 처음 · 창 크기가 바뀌면 전체 지도 (마물을 골라도 확대하지 않음)
  function fit(an) { const g = place(); if (g && window.JamPZ) window.JamPZ.set(g.m, 1, 0, 0, an); }
  // 직접 확대해 둔 채 화면 밖에 있는 마물을 고르면 배율은 그대로 두고 그쪽으로 옮기기만
  function see(an) {
    const g = place(), n = sel && nmOf(sel); if (!g || !n || !n.x || !window.JamPZ) return; const q = window.JamPZ.get(g.m); if (q.k <= 1.01) return;
    const X = (g.x + C.pct(n.x, Z()) / 100 * g.S) * q.k, Y = (g.y + C.pct(n.y, Z()) / 100 * g.S) * q.k, x = X - q.ox * g.W, y = Y - q.oy * g.H, m = 50; if (x > g.l + m && x < g.r - m && y > g.top + m && y < g.H - m) return;
    window.JamPZ.set(g.m, q.k, (X - (g.l + g.r) / 2) / g.W, (Y - (g.top + g.H) / 2) / g.H, an);
  }
  function pins(O) {
    const g = place(); if (!g) return ''; const z = Z(), k = (g.m._pz && g.m._pz.k) || 1, W = g.W * k, H1 = g.H * k, sm = g.s, px = v => (g.x + C.pct(v, z) / 100 * g.S) * k, py = v => (g.y + C.pct(v, z) / 100 * g.S) * k;
    const S = sel && O.L.find(x => x.n.fate === sel), A = S ? C.areasOf(S.n) : [], L = [];
    if (S && S.n.x) L.push({ x: S, s: sm ? 50 : 84, w: 0, X: px(S.n.x), Y: py(S.n.y) });
    A.forEach(a => L.push({ z: 1, s: sm ? 40 : 60, w: .35, X: px(a[0]), Y: py(a[1]) }));
    (z.aetherytes || []).forEach(a => L.push({ ae: a, s: sm ? 22 : 30, w: 0, X: px(a.x), Y: py(a.y) })); // 에테라이트: 제자리에 고정
    O.L.forEach(x => { if (x.n.x && x !== S) L.push({ x, s: x.go ? (sm ? 34 : 54) : sm ? 28 : 46, w: 1, X: px(x.n.x), Y: py(x.n.y) }); });
    const ov = sm ? 4 : g.S * k / g.F < .85 ? 0 : 4; el.querySelector('.sg').style.setProperty('--lo', (ov - 22) + 'px'); const sz = Math.max(sm ? .62 : .6, Math.min(1, g.S * k / g.F)); L.forEach(p => { if (!p.ae) p.s = Math.round(p.s * sz); }); // 지도를 줄이면 사진도 같이 작게
    L.forEach(p => { p.a = p.X; p.b = p.Y; });
    for (let i = 0; i < 90; i++) { let any = 0; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], t = p.w + q.w; if (!t) continue; const d0 = (p.s + q.s) / 2 + (sm ? 3 : 6), tall = p.z || q.z ? 0 : sm ? 4 : 13; let dx = q.a - p.a, dy = (q.b - p.b) * d0 / (d0 + tall), d = Math.hypot(dx, dy); if (!d) { dx = 1; dy = .3; d = 1.05; } if (d < d0) { any = 1; const u = (d0 - d) / d / t; p.a -= dx * u * p.w; p.b -= dy * u * p.w; q.a += dx * u * q.w; q.b += dy * u * q.w; } } if (!any) break; }
    const box = L.map(p => [p.a - p.s / 2, p.b - p.s / 2, p.a + p.s / 2, p.b + p.s / 2, p]), hit = (r, p) => box.some(q => q[4] !== p && r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]), wd = s => [...s].reduce((o, c) => o + (/[가-힣]/.test(c) ? 12 : /[ .:,]/.test(c) ? 4 : 8), 0);
    const P = (x, y) => `left:${(x / W * 100).toFixed(3)}%;top:${(y / H1 * 100).toFixed(3)}%`;
    const line = p => { const dx = p.a - p.X, dy = p.b - p.Y, f = Math.hypot(dx, dy); return f > p.s / 2 ? `<span class="pl0${p.z ? ' z' : ''}" style="${P(p.X, p.Y)}"><i style="width:${f.toFixed(1)}px;transform:rotate(${Math.atan2(dy, dx).toFixed(3)}rad)"></i></span>` : ''; };
    const mv = p => `${P(p.X, p.Y)};margin:${(p.b - p.Y).toFixed(1)}px 0 0 ${(p.a - p.X).toFixed(1)}px;--s:${p.s}px`;
    return A.map(a => `<i class="ta" style="${P(px(a[0]), py(a[1]))};width:${(Math.max(1, a[2]) * 2 * g.u * k / W * 100).toFixed(2)}%"></i>`).join('') + L.map(line).join('') + L.map(p => {
      if (p.ae) { // 에테라이트 이름: 아래 → 위 → 오른쪽 → 왼쪽 (폰은 표시만)
        const w = wd(p.ae.ko) + 18, h = 22; let lb = ''; if (!sm) for (const c of ['', 'up', 'sdr', 'sdl']) { const x0 = c === 'sdr' ? p.a + p.s / 2 + 3 : c === 'sdl' ? p.a - p.s / 2 - 3 - w : p.a - w / 2, y0 = c === 'up' ? p.b - p.s / 2 - h - 2 : c ? p.b - h / 2 : p.b + p.s / 2 + 2, q = [x0, y0, x0 + w, y0 + h]; if (hit(q, p) || q[2] > g.r - 4 && p.a < g.r || q[0] < g.l + 4 && p.a > g.l || q[3] > g.H - 4) continue; box.push([...q, p]); lb = `<b class="${c}">${E(p.ae.ko)}</b>`; break; }
        return `<span class="ae0" role="img" aria-label="에테라이트 ${E(p.ae.ko)}" style="${mv(p)}"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.5"/><path d="M15 5l5 6.500v7L15 25l-5-6.500v-7z"/><path class="s" d="M15 5v20M10 11.500l5 2.500 5-2.500"/></svg>${lb}</span>`; }
      if (p.z) return `<span class="zp" style="${mv(p)}">${pic(S.n, 't')}</span>`;
      const x = p.x, n = x.n, t = tag(n.fate), lf = Math.max(0, x.at - O.t), pr = x.go ? 100 : Math.max(3, 100 - Math.min(1, lf / CD) * 100), on = p.w === 0; let lb = '';
      if (!on && !(sm && !x.go)) { // 이름표: 아래 → 위 → 짧게(시간만) → 없음 (다른 사진 · 이름표를 가리면 안 붙임)
        const tm = x.go ? '지금' : left(x.at, O.t) + ' 후', full = sm ? '' : x.go ? n.ko : n.ko + ' ' + tm, h = sm ? 18 : 22, sh1 = x.go ? '' : tm;
        for (const [s, up] of [[full, 0], [full, 1], [sh1, 0], [sh1, 1]]) { if (!s) continue; const w = wd(s) / 2 + 9, y = up ? p.b - p.s / 2 - h + ov : p.b + p.s / 2 - ov, r = [p.a - w, y, p.a + w, y + h]; if (hit(r, p) || (!sm && (r[2] > g.r - 4 && p.a < g.r || r[0] < g.l + 4 && p.a > g.l || r[3] > g.H - 4))) continue; box.push([...r, p]); lb = `<b class="tn${up ? ' up' : ''}">${s !== full ? tm : x.go ? E(n.ko) : `${E(n.ko)} <u>${tm}</u>`}</b>`; break; }
      }
      return `<button type="button" class="pn g${x.g}${x.go ? ' go' : ''}${on ? ' sel' : ''}" data-rs="${n.fate}" aria-label="${E(n.ko)} ${E(why(x, O.t)[0])}" style="${mv(p)};--p:${pr.toFixed(0)}%${t ? ';--u:' + col(t.k) : ''}"><span class="rg">${pic(n, 's')}</span>${KING.has(n.fate) ? CROWN : ''}${lb}${t ? t.h : ''}</button>`; }).join('');
  }
  function wxs(t) { // 지금 날씨 → 다음에 바뀌는 날씨 둘 → 밤
    const z = Z(), s = Math.floor(t / P) * P, L = [], c = C.wAt(z, t); let i = 1; while (i < 60 && C.wAt(z, s + i * P) === c) i++; let a = s; for (let q = 0; q < 60 && C.wAt(z, a - P) === c; q++) a -= P; L.push(`<span class="on"><b>${E(c)}</b>${left(s + i * P, t)} 남음${lbar(a, s + i * P, t)}</span>`);
    for (let j = i, p = c, n = 0; j < i + 40 && n < 2; j++) { const w = C.wAt(z, s + j * P); if (w !== p) { L.push(`<span${n ? ' class="pcx"' : ''}><b>${E(w)}</b>${left(s + j * P, t)} 후</span>`); n++; } p = w; }
    const nt = C.isNight(t); let b = Math.floor(t / H) * H + H; while (C.isNight(b) === nt) b += H; L.push(`<span class="nt${nt ? ' on' : ''}"><b>밤</b>${left(b, t)} ${nt ? '남음' + lbar(b - 11 * H, b, t) : '후'}</span>`); return L.join('');
  }
  function codex(x, t) {
    const n = x.n, q = trg(n), A = C.areasOf(n), T = n.tips || {}, e = R.d[n.fate], pt = tb === 1 || tb === 2 ? tb : 0;
    const st = x.go ? ['ok', '지금 가능'] : ['ac', `${left(x.at, t)} 후`];
    const B = [['부르기', 0], ['기믹', (n.mech || []).length], ['보상', (n.drops || []).length]];
    return `<button type="button" class="x" data-rx aria-label="닫기">${XX}</button><div class="two${q ? '' : ' one'}"><div class="f">${pic(n, '')}<div class="ov"><b class="h1" style="--fz:${Math.min(25, 224 / [...n.ko].reduce((a, c) => a + (/[가-힣]/.test(c) ? .92 : .36), 0)).toFixed(1)}px">${E(n.ko)}</b><small><span class="nw">레벨 ${n.lv0}</span> · <span class="nw">돌발 「${E(n.fk || '')}」</span>${n.x ? ` · <span class="nw tn">${xyT([n.x, n.y])}</span>` : ''}</small></div></div>${q ? `<div class="f f2">${pic(n, 't')}<span class="cp">조건 몬스터${q.n ? ` ${E(q.n)}마리` : ''}</span><div class="ov"><b class="h2 nw">${E(q.ko)}</b><div class="cs">${q.lv ? `<span>레벨 ${q.lv}</span>` : ''}${A.map(a => `<span class="tn">${C.mainOf && a === C.mainOf(A) ? '많이 잡는 곳 ' : ''}${xyT(a)}</span>`).join('')}</div></div></div>` : ''}</div>
      <div class="cb"><div class="cs pi"><span class="${st[0]}">${st[1]}</span>${C.whoL(n, 1).map(w => `<span class="wo">${E(w)}</span>`).join('')}${!n.w.length && !n.night ? '<span>날씨 · 시간 상관없음</span>' : ''}</div>${x.until ? `<div class="bl tn">${x.go ? lbar(x.from, x.until, t) + `<b>${left(x.until, t)} 남음</b><span>${C.hm(x.until)}까지</span>` : `<b>${C.hm(x.at)}부터</b><span>${left(x.until, x.at)} 동안 가능</span>`}</div>` : ''}
      <div class="tb3" role="tablist" aria-label="마물 설명" style="--i:${pt}">${B.map(([a, c], i) => `<button type="button" role="tab" data-rtb="${i}" aria-selected="${i === pt}" class="${i === pt ? 'on' : ''}">${a}${c ? `<em>${c}</em>` : ''}</button>`).join('')}</div>
      <div class="pbd" data-t="${pt}">${pt === 1 ? C.mechHtml(n) + C.tipHtml(T.m) : pt === 2 ? C.dropHtml(n) + C.tipHtml(T.r) : C.callHtml(n, 1) + C.tipHtml(T.c)}</div></div>
      <div class="ac">${x.cd ? leftBox(n.fate, e[0], t) : ''}<button type="button" class="go1${x.cd ? ' un' : ''}" data-rk="${n.fate}">${x.cd ? '체크 풀기' : '나왔어요'}</button></div>`;
  }
  // 체크한 뒤 남은 시간 고치기: 남은 분을 바로 적거나 단추로 (서버에는 「몇 분 전에 나옴」으로 보냄)
  const lm = (a, t) => Math.max(1, Math.min(120, 120 - Math.floor((t - a) / 60000)));
  function leftBox(f, a, t) {
    const v = lm(a, t), b = m => `<button type="button" class="rm" data-rm="${m}" data-f="${f}"${v + m < 1 || v + m > 120 ? ' disabled' : ''} aria-label="남은 시간 ${Math.abs(m)}분 ${m < 0 ? '줄이기' : '늘리기'}">${m < 0 ? '−' : '+'}${Math.abs(m)}</button>`;
    return `<div class="df"><div class="dl"><b class="nw">남은 시간</b><span class="nw tn">${C.hm(a)}에 나옴</span></div>${b(-5)}${b(-1)}<label class="di"><input data-ri="m" data-f="${f}" value="${v}" inputmode="numeric" maxlength="3" autocomplete="off" aria-label="남은 시간 (분)"><i>분</i></label>${b(1)}${b(5)}</div>`;
  }
  const setLeft = (f, v) => { const e = R && R.d[f]; if (!e) return; const m = 120 - Math.max(1, Math.min(120, v)); if (v !== lm(e[0], now())) op({ t: 'ck', f, m }, f, now() - m * 60000); };
  let rq = 0, rqT = 0; // 새 인스턴스로 교체할지 한 번 더 묻는 중
  const top = () => `<h2 class="nw">${E(Z().short)} 방</h2><b class="code">${R.r}</b><span class="sb nw tn">${C.hm(R.end)}에 닫혀요</span><button type="button" class="b ex" data-rex>1시간 연장</button>${on ? '' : '<span class="vo nw">다시 잇는 중</span>'}<button type="button" class="b k bk1" data-rout><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4.500 6.500 10l5.500 5.500"/></svg><span>에우레카 레이더로 돌아가기</span></button><button type="button" class="b" data-rc="code">방 코드 복사</button><button type="button" class="b k" data-rc="link">초대 링크 복사</button>${rq ? '<span class="rq"><b class="nw">체크를 지우고 3시간을 새로 잴까요?</b><button type="button" class="b dg0" data-rrs="1">교체하기</button><button type="button" class="b" data-rrs="">그만두기</button></span>' : '<button type="button" class="b" data-rrs="q">새 인스턴스로 교체하기</button>'}<button type="button" class="b" data-rout>방 나가기</button>`;
  const put = (k, h) => { const e = el.querySelector(`[data-r2="${k}"]`); if (!e || e._h === h) return; const a = document.activeElement, v = a && a.dataset && a.dataset.ri && e.contains(a) ? a.value : null; if (e.firstChild) C.patch(e, h); else e.innerHTML = h; e._h = h; for (const i of e.querySelectorAll('[data-ri="m"]')) if (i !== a) i.value = i.defaultValue; if (v != null) { const i = e.querySelector(`[data-ri="${a.dataset.ri}"]`); if (i && i !== document.activeElement) { i.value = v; i.focus(); } } };
  function draw() {
    if (!el || !el.isConnected) return;
    if (window.JamEuIn && ph !== 'wait') requestAnimationFrame(() => requestAnimationFrame(() => { if (window.JamEuIn) window.JamEuIn(); })); // 링크로 바로 온 사람: 방이 그려진 다음에 덮개를 걷음 (index.html)
    { const q = el.closest('.jfd'); if (q) q.classList.add('land'); }
    if (ph !== 'in') return entry();
    const O = calc(); let nu = 0;
    if (lastV !== R.r) { lastV = R.r; rows.clear(); nu = 1;
      el.innerHTML = `<div class="jfr rd"><div class="rt" data-r2="top"></div><div class="sg"><div class="rmap" data-pz><div data-pz-layer><div class="mi" role="img" aria-label="${E(Z().short)} 지도"></div><div class="pc0" data-r2="pins"></div></div></div><button type="button" class="all" data-rall>전체 지도</button><div class="wx" data-r2="wx"></div>
        <div class="dg" data-r2="dg" hidden></div><div class="lp"><div class="od" data-r2="od"></div><div class="rl" data-r2="list"></div></div></div></div>`; }
    if (au) { au = 0; if (!sel) { const x = O.L.find(y => y.go) || O.L[0]; sel = x ? x.n.fate : 0; } }
    put('top', top()); big();
    put('od', [['t', '먼저 되는 순'], ['lv', '레벨 순']].map(([a, b]) => `<button type="button" data-ro="${a}" aria-pressed="${a === M.o}" class="${a === M.o ? 'on' : ''}">${b}</button>`).join(''));
    const S = sel && O.L.find(x => x.n.fate === sel), d = el.querySelector('.dg'), ch = d._f !== (S ? sel : 0); d.hidden = !S; if (S) put('dg', codex(S, O.t)); d.dataset.t = tb;
    if (ch) { d._f = S ? sel : 0; const b = d.querySelector('.pbd'); if (b) b.scrollTop = 0; }
    el.querySelector('.all').hidden = !sel;
    put('wx', wxs(O.t)); if (nu) fit(0); else if (ch) see(!RMQ.matches);
    put('pins', pins(O)); list(O);
  }
  /* 첫 화면: 네 지역 지도가 문처럼 늘어서 있고 고른 지역만 넓게 펼쳐짐 (주소 /radar = radar.html → #radar · 이 화면만 따로 공유) */
  const ZC = ['#2c7a4b', '#2b6ea6', '#b3431f', '#1f6f86'], LKS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.500 11.500a3.200 3.200 0 0 0 4.500 0l2.700-2.700a3.200 3.200 0 0 0-4.500-4.500l-1 1M11.500 8.500a3.200 3.200 0 0 0-4.500 0l-2.700 2.700a3.200 3.200 0 0 0 4.500 4.500l1-1"/></svg>';
  const landUrl = () => location.origin + location.pathname.replace(/index\.html$/, '') + 'radar', LP = {};
  function lpins(i, sm, W, H1) { // 펼친 지도: 제목과 만들기 칸 사이에 마물이 다 들어오는 크기 S · 사진은 겹치면 서로 밀어냄 (여백 · 사진 크기는 아래 CSS 와 같은 값)
    const k = [i, sm, W, H1].join(); if (LP[k]) return LP[k]; const z = C.D.zones[i], p0 = sm ? 28 : 46, d0 = p0 + 5, N = z.nms.filter(n => n.x && n.ph & 1), xs = N.map(n => C.pct(n.x, z)), ys = N.map(n => C.pct(n.y, z)), ax = Math.min(...xs), bx = Math.max(...xs), ay = Math.min(...ys), by = Math.max(...ys);
    const top = sm ? 74 : 112, bot = sm ? 196 : 138, S = Math.round(Math.min((W - p0 - 24) / (bx - ax), (H1 - top - bot - p0 - 8) / (by - ay)) * 100), L = N.map((n, q) => ({ n, a: xs[q] * S / 100, b: ys[q] * S / 100 }));
    for (let t = 0; t < 60; t++) for (let p = 0; p < L.length; p++) for (let q = 0; q < p; q++) { const A = L[p], B = L[q], dx = A.a - B.a, dy = A.b - B.b, d = Math.hypot(dx, dy) || 1; if (d < d0) { const u = (d0 - d) / 2 / d; A.a += dx * u; A.b += dy * u; B.a -= dx * u; B.b -= dy * u; } }
    for (const p of L) { const x0 = (ax + bx) / 200 * S, y0 = (ay + by) / 200 * S, mx = (W - p0) / 2 - 6, my = (H1 - top - bot - p0) / 2; p.a = Math.max(x0 - mx, Math.min(x0 + mx, p.a)); p.b = Math.max(y0 - my, Math.min(y0 + my, p.b)); }
    return LP[k] = { S, y: Math.round((top + H1 - bot) / 2), cx: (ax + bx) / 2, cy: (ay + by) / 2, L: L.map(p => ({ n: p.n, x: (p.a / S * 100).toFixed(2), y: (p.b / S * 100).toFixed(2) })) };
  }
  function entry() {
    if (lastV !== 'entry') { lastV = 'entry'; el.innerHTML = `<div class="jfr ld0"><header class="lh"><h1 class="nw">에우레카 레이더</h1><button type="button" class="b" data-rback>특수필드로</button><button type="button" class="b lk1" data-rland>${LKS}<span>이 페이지 링크 복사</span></button></header><div data-r2="ent"></div></div>`; }
    const e = el.querySelector('[data-r2="ent"]'); if (ph === 'wait') { e._h = ''; e.innerHTML = `<div class="c wt"><i class="sp"></i><b>${E(code)} 방에 들어가는 중</b><button type="button" class="b" data-rl>그만두기</button></div>`; return; }
    bar('#radar'); const t = Date.now(), end = t + 108e5, sm = SMQ.matches, okc = F.c.length === 5, old = ls(K1), mine = old && old.r && old.end > t, cw = (big(), Math.floor(el.clientWidth / ZM)), H1 = sm ? 466 : Math.max(500, Math.floor((innerHeight - 100) / ZM - (mine ? 246 : 168))), W1 = sm ? cw : Math.round((cw - 9) * 2.6 / 5.6);
    put('ent', `${msg ? `<div class="c ms" role="status">${msg}</div>` : ''}${mine ? `<div class="c bk0"><b class="nw">아직 열려 있는 방이 있어요</b><span class="sb nw"><b class="tn">${E(old.r)}</b> · ${C.hm(old.end)}에 닫혀요</span><button type="button" class="b k" data-rre>돌아가기</button></div>` : ''}<p class="ld">같은 인스턴스 사람들과 마물이 나온 시각을 같이 체크해요. 방을 만들고 방 코드나 링크를 보내면 돼요.</p>
      <div class="hr0"${sm ? '' : ` style="height:${H1}px"`}>${C.D.zones.map((z, i) => { const on = i === F.z, G = lpins(i, sm, W1, H1), c = C.wAt(z, t), s = Math.floor(t / P) * P; let j = 1; while (j < 60 && C.wAt(z, s + j * P) === c) j++; const go = new Set(z.nms.filter(n => C.okAt(z, n, t)).map(n => n.fate));
        return `<section class="dr${on ? ' on' : ''}" style="--c:${ZC[i]};--cx:${G.cx.toFixed(1)};--cy:${G.cy.toFixed(1)}${on ? `;--S:${G.S}px;--y:${G.y}px` : ''}"><div class="vw"><div class="mp" style="background-image:url('${C.BASE}assets/eumap/${i}.webp?v=1')">${G.L.map(p => `<i class="p0${go.has(p.n.fate) ? ' go' : ''}" style="left:${p.x}%;top:${p.y}%" title="${E(p.n.ko)}">${pic(p.n, 's')}</i>`).join('')}</div></div>
          <button type="button" class="dh" data-rz="${i}" aria-pressed="${on}" aria-label="${E(z.short)} 고르기"></button><div class="tt"><h2>${E(z.short)}</h2><span class="nw">레벨 ${z.lv[0]}~${z.lv[1]}</span></div><p class="w0"><span class="nw"><b>${E(c)}</b> ${left(s + j * P, t)} 남음</span><span class="nw n1">지금 나올 수 있는 마물 <b>${go.size}마리</b></span></p>
          ${on ? F.jn ? `<form class="fm jn" data-rf="jn"><label for="jfr-c">방 코드 5자리</label><input id="jfr-c" class="ci0" data-ri="c" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" value="${E(F.c)}" placeholder="예: K7Q2M"><button class="mk0"${okc ? '' : ' disabled'}>들어가기</button><button type="button" class="mk0 in0" data-rjn="0">취소</button></form>` : `<form class="fm" data-rf="mk"><p class="sl0"><b class="tn">3시간 동안 열려 있어요</b><span class="sb tn">${C.hm(end)}에 저절로 닫혀요</span></p><button type="button" class="mk0 in0" data-rjn="1">입장하기</button><button class="mk0"${F.busy ? ' disabled' : ''}>${F.busy ? '만드는 중' : E(z.short) + ' 방 만들기'}</button></form>` : ''}</section>`; }).join('')}</div>
      <div class="bt0"><div class="nr0"><label for="jfr-n" class="nw">방에서 쓸 이름</label><input id="jfr-n" data-ri="n" maxlength="8" autocomplete="off" value="${E(nick())}" placeholder="비우면 꼬마 친구 이름"></div></div>`);
  }
  async function make() {
    if (F.busy) return; const b = window.JamRT && window.JamRT.http; if (!b) { msg = '실시간 서버에 연결하지 못했어요. 새로고침 해 주세요.'; return draw(); }
    F.busy = 1; msg = ''; draw(); const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000); let j = null, s = 0;
    try { const r = await fetch(b + '/eu', { method: 'POST', body: JSON.stringify({ z: F.z, m: 180 }), signal: ac.signal }); s = r.status; j = await r.json(); } catch (e) {} clearTimeout(to); F.busy = 0; if (!el) return;
    if (j && j.r) return join(j.r); msg = s === 429 ? '방을 너무 많이 만들었어요. 10분 뒤에 다시 해 주세요.' : '방을 만들지 못했어요. 잠시 뒤 다시 해 주세요.'; draw();
  }
  function toast(t) { let e = document.querySelector('.jfr-t'); if (!e) { e = document.createElement('div'); e.className = 'jfr-t'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600); }
  async function copy(t, b) { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); } toast(ok ? '복사했어요.' : '복사하지 못했어요.'); if (b) b.focus({ preventScroll: true }); }

  /* ---------- 동작 ---------- */
  function click(e) {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return; const d = b.dataset;
    if (d.rz) { F.z = +d.rz; return draw(); }
    if (d.rland != null) return void copy(landUrl(), b);
    if (d.rback != null) return C.back();
    if (d.rre != null) { const o = ls(K1); if (o && o.r) join(o.r); return; }
    if (d.rjn != null) { F.jn = +d.rjn; F.c = ''; msg = ''; draw(); const i = F.jn && el.querySelector('#jfr-c'); if (i) i.focus(); return; }
    if (d.rl != null) { msg = ''; return leave(); }
    if (!R) return;
    if (d.rout != null) { leave(true); { const q = el.closest('.jb'); if (q) q.scrollTop = 0; } return draw(); } // 방은 그대로 두고 첫 화면으로 (첫 화면에 돌아가기 단추가 남음)
    if (d.rex != null) { op({ t: 'ex', e: R.end }); return; }
    if (d.rrs != null) { clearTimeout(rqT); rq = d.rrs === 'q' ? 1 : 0; if (rq) rqT = setTimeout(() => { rq = 0; draw(); }, 10000); if (d.rrs === '1') op({ t: 'rs' }); draw(); const n = el.querySelector(rq ? '[data-rrs=""]' : '[data-rrs="q"]'); if (n) n.focus({ preventScroll: true }); return; }
    if (d.rk) { const f = +d.rk, x = nx(nmOf(f), now()); if (x.cd) return op({ t: 'un', f }, f, 0); sel = f; return op({ t: 'ck', f }, f, now()); } // 체크하면 오른쪽에 그 마물 → 남은 시간을 바로 고칠 수 있게
    if (d.rm) { const e = R.d[+d.f]; return e ? setLeft(+d.f, lm(e[0], now()) + +d.rm) : 0; }
    if (d.rs) { const f = +d.rs, row = b.closest('.rl'); hold = Math.max(hold, Date.now() + 3000); if (sel === f) see(!RMQ.matches); else { sel = f; draw(); } at(sel); if (row && SMQ.matches) el.querySelector('.sg').scrollIntoView({ block: 'start', behavior: RMQ.matches ? 'auto' : 'smooth' }); return; }
    if (d.rtb) { tb = +d.rtb; draw(); const q = el.querySelector('.dg .pbd'); if (q) q.scrollTop = 0; return; }
    if (d.rall != null) { const m = el.querySelector('.rmap'); if (m && window.JamPZ) window.JamPZ.set(m, 1, 0, 0, true); return; } // 고른 마물은 그대로 두고 지도만 끝까지 축소
    if (d.rx != null) { sel = 0; draw(); return at(0); }
    if (d.ro) { M.o = d.ro; keepM(); hold = 0; mv = 0; ord = []; return draw(); }
    if (d.rc) return copy(d.rc === 'code' ? R.r : link(), b);
  }
  function input(e) {
    const i = e.target, k = i.dataset && i.dataset.ri; if (!k) return; e.stopPropagation(); if (e.isComposing && k !== 'n') return;
    if (k === 'c') { F.c = toCode(i.value); if (i.value !== F.c) i.value = F.c; draw(); }
    else if (k === 'm') { const v = i.value.replace(/\D/g, ''); if (v !== i.value) i.value = v; }
    else if (k === 'n') { M.n = i.value.trim().slice(0, 8); keepM(); }
  }
  function change(e) { const i = e.target; if (!i.dataset || i.dataset.ri !== 'm') return; const e0 = R && R.d[+i.dataset.f]; if (!e0) return; if (i.value) setLeft(+i.dataset.f, +i.value); i.value = lm(R.d[+i.dataset.f][0], now()); }
  function keyd(e) { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.ri === 'm') { e.preventDefault(); e.target.blur(); } }
  function submit(e) {
    e.preventDefault(); e.stopPropagation(); const k = e.target.dataset.rf;
    if (k === 'mk') make();
    else if (k === 'jn') { if (F.c.length === 5) join(F.c); }
  }
  // 내가 보고 있는 줄을 다른 사람에게 (마우스를 올린 줄 · 폰은 누른 줄 · 25초 가만히 있으면 끔)
  function at(f) { clearTimeout(focT); const go = () => { if (sent !== f && on && rt && rt.send({ t: 'at', f })) sent = f; }; f ? go() : (focT = setTimeout(go, 700)); if (f) focT = setTimeout(() => { foc = 0; at(0); }, 25000); }
  function move(e) { if (e.pointerType !== 'mouse') return; const r = e.target.closest('.rl .rr,.pn'), f = r ? +(r.dataset.f || r.dataset.rs) : 0; if (e.target.closest('.rl')) mv = Date.now(); if (f !== foc) { foc = f; clearTimeout(focT); focT = setTimeout(() => at(f || sel), 160); } }
  function out() { foc = 0; mv = 0; at(sel); }
  // 창이 넓으면 화면을 꽉 채우고 글씨 · 사진 · 단추를 통째로 키움 (zoom) · 지도 높이는 창 아래 끝까지 (좁은 화면은 그대로)
  let ZM = 1;
  function big() {
    const j = el && el.querySelector('.jfr'); if (!j) return; ZM = SMQ.matches ? 1 : Math.max(1, Math.min(1.2, Math.round((1 + (Math.min(innerWidth / 1400, (innerHeight - 110) / 700) - 1) * .4) * 20) / 20));
    if (j.style.zoom !== '' + ZM) j.style.zoom = ZM;
    const g = j.querySelector('.sg'); if (g) { const y = g.getBoundingClientRect().top + (el.closest('.jb') || document.documentElement).scrollTop, h = SMQ.matches ? '' : Math.max(560, Math.floor((innerHeight - y - 20) / ZM)) + 'px'; if (g.style.height !== h) g.style.height = h; const [a, b] = side(g.clientWidth); LW = a; g.style.setProperty('--lw', a + 'px'); g.style.setProperty('--dw', b + 'px'); }
  }
  const zoomed = () => { if (ph === 'in') { clearTimeout(zoomed.t); zoomed.t = setTimeout(draw, 60); } };
  const rez = () => { if (ph === 'out') return draw(); const m = ph === 'in' && el.querySelector('.rmap'); if (!m) return; big(); const k = m.clientWidth + '/' + m.clientHeight; if (m._sz === k) return; m._sz = k; fit(0); draw(); }; // 창 크기가 정말 바뀌었을 때만 다시 맞춤 (폰 주소창이 숨는 것은 무시)
  const esc1 = e => { if (e.key === 'Escape' && ph === 'in' && sel) { sel = 0; draw(); } };
  function mount(e, c) {
    C = c; if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    if (el !== e) { el = e; lastV = ''; rows.clear(); el.addEventListener('click', click); el.addEventListener('input', input); el.addEventListener('compositionend', input); el.addEventListener('submit', submit); el.addEventListener('change', change); el.addEventListener('keydown', keyd); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); el.addEventListener('jampz', zoomed); }
    clearInterval(tm); tm = setInterval(() => { if (!document.hidden && ph !== 'wait') draw(); }, 2000); addEventListener('resize', rez); document.addEventListener('keydown', esc1);
    const ld = window.JamEuGo === 'radar', g = ld ? null : parse(window.JamEuGo); window.JamEuGo = '';
    if (ld) { if (ph !== 'out') leave(true); return draw(); } // 공유 주소로 온 사람: 열려 있던 방이 있어도 첫 화면부터 (돌아가기 단추를 보여 줌)
    if (g && (ph !== 'in' || R.r !== g)) return join(g);
    const h = ph === 'out' && !msg && location.hash.match(/^#eu=(.+)$/i), q = h && parse(h[1]); if (q) return join(q); // 뒤로 가기로 그 방 주소에 돌아왔을 때 · 나머지는 늘 첫 화면부터
    draw();
  }
  function off() { if (!el) return; { const q = el.closest('.jfd'); if (q) q.classList.remove('land'); } clearInterval(tm); clearTimeout(focT); removeEventListener('resize', rez); document.removeEventListener('keydown', esc1); leave(true); msg = ''; el = null; }

  const CSS = `
.jfr{--gk:#127a4b;color:var(--tx);font-size:14.5px;line-height:22px;word-break:keep-all}.jfr .nw{white-space:nowrap}.jfr .tn{font-variant-numeric:tabular-nums}.jfr h2{margin:0;font-size:20px;line-height:28px;font-weight:700;letter-spacing:-.01em}.jfr h3{margin:0 0 6px;font-size:16px;line-height:24px;font-weight:700}.jfr p{margin:0}.jfr .sb{color:var(--sub);font-size:13.5px}.jfr small{font-size:13px;line-height:19px}
.jfr button{font-family:inherit}.jfr .c{background:var(--in);border-radius:20px;padding:20px;min-width:0}
.jfr .b{all:unset;box-sizing:border-box;display:inline-block;flex:none;height:36px;line-height:36px;padding:0 15px;border-radius:12px;font-weight:650;font-size:14px;background:var(--soft);color:var(--tx);white-space:nowrap;text-align:center;cursor:pointer;transition:background .15s,transform .12s}.jfr .b:hover{background:var(--acb)}.jfr .b:active{transform:scale(.97)}.jfr .b.k{background:#5b3fd0;color:#fff}.jfr .b.k:hover{background:#4c32b8}.jfr .b.w{display:block;width:100%}.jfr .b:disabled{opacity:.45;cursor:default}
.jfr :is(button,input):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfr .rp{display:inline-block;height:24px;line-height:24px;padding:0 9px;border-radius:8px;font-size:12.5px;font-weight:650;font-style:normal;white-space:nowrap}.jfr .rp+.rp{margin-left:4px}.jfr .rp.wx{background:#dff1ea;color:#0d6646}.jfr .rp.ng{background:#4a4390;color:#fff}
.jfr .av{display:inline-block;width:30px;height:30px;line-height:30px;border-radius:50%;text-align:center;font-size:12.5px;font-weight:700;font-style:normal;color:#fff;flex:none}.jfr .av.mo{background:var(--soft);color:var(--sub)}
.jfr .ri{border-radius:12px;display:block;object-fit:cover;flex:none}.jfr .code{font-size:27px;line-height:36px;font-weight:800;letter-spacing:.1em}
.jfr :is(button,.rr,.pn){-webkit-tap-highlight-color:transparent}.jfr .rt{display:flex;align-items:center;gap:12px;min-height:38px;margin-bottom:12px;font-size:14px;white-space:nowrap}.jfr .rt .code{font-size:20px;line-height:28px;margin-left:4px}.jfr .vo{color:var(--warn);font-size:13.5px;font-weight:650}.jfr .rt .sb{font-size:14px}
.jfr .rt h2{font:700 28px/38px "Gowun Batang",serif;letter-spacing:-.03em}.jfr .rt .b:not(.k){background:var(--in)}.jfr .rt .b:not(.k):hover{background:var(--acb)}
.jfr.rd{position:relative}
.jfr .x{all:unset;cursor:pointer;box-sizing:border-box;width:34px;height:34px;border-radius:50%;flex:none}.jfr .x svg{display:block;width:100%;height:100%;padding:9px;box-sizing:border-box;fill:none;stroke:var(--sub);stroke-width:2;stroke-linecap:round}.jfr .x:hover{background:var(--soft)}
.jfr .sg{position:relative;height:600px;border-radius:24px;overflow:hidden;background:#c8ae6e;isolation:isolate}.jfr .rmap{position:absolute;inset:0;overflow:hidden}.jfr .pc0{position:absolute;inset:0}
.jfr .mi{position:absolute;background-size:100% 100%;-webkit-mask-image:linear-gradient(90deg,#0000 2.2%,#000 9%,#000 91%,#0000 97.8%),linear-gradient(#0000 2.2%,#000 9%,#000 91%,#0000 97.8%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,#0000 2.2%,#000 9%,#000 91%,#0000 97.8%),linear-gradient(#0000 2.2%,#000 9%,#000 91%,#0000 97.8%);mask-composite:intersect}
.jfr .rmap>.pz-rs{display:none}.jfr .rmap>.pz-ct{top:auto;bottom:18px;right:calc(var(--fr,0px) + 18px)}.jfr .all{all:unset;cursor:pointer;box-sizing:border-box;position:absolute;z-index:7;bottom:18px;right:calc(var(--fr,0px) + 122px);height:26px;line-height:26px;padding:0 11px;border-radius:13px;background:#ffffffeb;color:#2a2734;font-size:12.5px;font-weight:750;white-space:nowrap;box-shadow:0 2px 6px rgba(20,16,40,.12)}.jfr .all[hidden]{display:none}.jfr .all:hover{background:#fff}
.jfr .rt .bk1{display:inline-flex;align-items:center;gap:5px;margin:0 auto;padding-left:10px}.jfr .bk1 svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.jfr .wx{position:absolute;z-index:8;top:10px;left:var(--fl,0px);right:var(--fr,0px);margin:0 auto;width:max-content;display:flex;gap:2px;padding:4px;border-radius:14px;background:var(--in);box-shadow:0 4px 16px #2b1e0533}.jfr .wx span{padding:0 12px;height:34px;line-height:34px;border-radius:10px;font-size:14px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}.jfr .wx span{position:relative;display:flex;justify-content:space-between;gap:12px}.jfr .wx .br{position:absolute;left:12px;right:12px;bottom:3px;height:3px}.jfr .wx b{color:var(--tx);font-weight:700}.jfr .wx .on{background:var(--acb)}.jfr .wx .nt b{color:var(--act)}
.jfr .lp{position:absolute;z-index:9;left:14px;top:14px;bottom:14px;width:var(--lw,340px);display:flex;flex-direction:column;background:var(--in);border-radius:18px;overflow:hidden;box-shadow:0 8px 30px #2b1e0540}.jfr .od{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:2px;margin:10px 10px 0;padding:3px;border-radius:11px;background:var(--soft)}.jfr .od button{all:unset;cursor:pointer;box-sizing:border-box;height:30px;line-height:30px;text-align:center;border-radius:9px;font-size:13.5px;font-weight:650;color:var(--sub);white-space:nowrap}.jfr .od .on{background:var(--in);color:var(--tx);box-shadow:0 1px 4px #281e501f}
.jfr .rl{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 6px 14px;scrollbar-width:thin}.jfr .hh{display:flex;align-items:baseline;justify-content:space-between;padding:12px 10px 2px}.jfr .hh h3{margin:0;font:700 19px/28px "Gowun Batang",serif;letter-spacing:-.03em;white-space:nowrap}
.jfr .rr{position:relative;display:flex;align-items:center;gap:8px;min-height:50px;padding:5px 8px;box-sizing:border-box;border-radius:12px;transition:background .15s}.jfr .rr:hover{background:var(--soft)}.jfr .rr.sel{background:var(--okb)}.jfr .rr.lv{z-index:2;box-shadow:inset 0 0 0 2px var(--u)}.jfr .rr.lv .tg{top:auto;bottom:-9px;border-radius:0 6px 6px 6px}.jfr .rb{all:unset;cursor:pointer;flex:1;min-width:0;display:flex;align-items:center;gap:8px}.jfr .rb:focus-visible{outline:2px solid var(--ac);outline-offset:3px;border-radius:10px}
.jfr .ri{display:block;object-fit:cover;flex:none}.jfr i.n0{background:linear-gradient(140deg,#4a4170,#1c1730)}.jfr .rr .ri{width:38px;height:38px;border-radius:10px}.jfr .lvl{flex:none;width:28px;height:22px;line-height:22px;border-radius:7px;background:var(--soft);color:var(--tx);font-size:12.5px;font-weight:750;font-style:normal;text-align:center}.jfr .rr.sel .lvl{background:var(--in)}.jfr .rr :is(b,small){display:block;white-space:nowrap}.jfr .rr .nm{flex:1;min-width:0}.jfr .rr .nm :is(b,small){overflow:hidden;text-overflow:ellipsis}.jfr .rr b{font-size:15px;line-height:22px;font-weight:650}.jfr .rr small{color:var(--sub);letter-spacing:-.035em}.jfr .rr .nm b{letter-spacing:-.025em}.jfr .br.lo+b{color:var(--wt)!important}.jfr .l4{display:block;height:19px;line-height:19px;font-size:13px;color:var(--sub);white-space:nowrap}.jfr .l3{display:flex;align-items:center;gap:7px;height:20px;white-space:nowrap}.jfr .l3 .br{flex:1;max-width:96px}.jfr .rr .l3 b{flex:none;font-size:13px;line-height:20px;font-weight:700;overflow:visible;color:var(--act)}.jfr .rr.g0 .l3 b{color:var(--okt)}.jfr .rr.g2 .l3 b{color:var(--sub)}.jfr .l3 em{font-style:normal;font-size:13px;line-height:20px;color:var(--sub)}
.jfr .br{display:block;height:6px;border-radius:3px;background:#1e8a5a2e;overflow:hidden}.jfr .br i{display:block;height:100%;border-radius:3px;background:#1f9d63;transition:width .6s}.jfr .br.lo{background:#d9770630}.jfr .br.lo i{background:#e08a1e}
.jfr .bl{display:flex;align-items:center;gap:8px;margin-top:9px;height:20px;line-height:20px;font-size:13px;white-space:nowrap}.jfr .bl .br{flex:1}.jfr .bl b{font-weight:700}.jfr .bl span{color:var(--sub)}
.jfr .rr.g2 .ri{filter:grayscale(.6);opacity:.85}.jfr .rr.g2 .rb{opacity:.58;transition:opacity .15s}.jfr .rr.g2 .rb:is(:hover,:focus-visible,[aria-pressed=true]){opacity:1}
.jfr .rk{all:unset;box-sizing:border-box;cursor:pointer;width:28px;height:28px;border-radius:9px;border:2px solid #b9b2d2;display:block;flex:none;position:relative;transition:transform .12s,background .15s}.jfr .rk:after{content:"";position:absolute;inset:-9px}.jfr .rk:not(.on):hover{border-color:var(--ac);background:var(--acb)}.jfr .rk:active{transform:scale(.9)}.jfr .rk.on{background:var(--u);border-color:var(--u)}.jfr .rk svg{display:block;width:100%;height:100%}.jfr .rk path{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:18;animation:jfrc .28s ease-out}@keyframes jfrc{from{stroke-dashoffset:18}}.jfr .rk:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfr .tg{position:absolute;z-index:4;left:8px;top:-8px;height:20px;line-height:20px;padding:0 8px;border-radius:6px 6px 6px 0;background:var(--u);color:#fff;font-style:normal;font-size:12px;font-weight:700;white-space:nowrap;pointer-events:none}
.jfr .dg{position:absolute;z-index:9;right:14px;top:14px;max-height:calc(100% - 28px);width:var(--dw,350px);display:flex;flex-direction:column;background:var(--in);border-radius:18px;overflow:hidden;box-shadow:0 8px 30px #2b1e0540}.jfr .dg[hidden]{display:none}.jfr .dg>.x{position:absolute;z-index:3;right:12px;top:12px;background:#14102299}.jfr .dg>.x svg{stroke:#fff}.jfr .dg>.x:hover{background:#141022e0}
.jfr .two{flex:0 3 310px;min-height:256px;display:grid;grid-template-rows:minmax(0,1.15fr) minmax(0,1fr);gap:3px}.jfr .two.one{flex-basis:180px;min-height:140px;grid-template-rows:minmax(0,1fr)}.jfr .f{position:relative;overflow:hidden;background:#17142b}.jfr .f .ri{position:absolute;inset:0;width:100%;height:100%;object-position:50% 35%}.jfr .ov{position:absolute;left:0;right:0;bottom:0;padding:46px 18px 12px;background:linear-gradient(#0000,#0c0819e6);color:#fff}.jfr .f2 .ov{padding-top:30px}.jfr .ov b,.jfr .ov small{display:block}.jfr .ov small{color:#f1edff}.jfr .h1{font:700 var(--fz,25px)/33px "Gowun Batang",serif;letter-spacing:-.03em;white-space:nowrap}.jfr .h2{font-size:18px;line-height:26px;font-weight:700}
.jfr .cp{position:absolute;z-index:1;left:14px;top:14px;height:26px;line-height:26px;padding:0 10px;border-radius:8px;background:#5a35c9;color:#fff;font-size:13px;font-weight:700;white-space:nowrap}.jfr .cs{display:flex;gap:6px;flex-wrap:wrap}.jfr .cs span{height:26px;line-height:26px;padding:0 10px;border-radius:8px;font-size:13px;font-weight:700;white-space:nowrap}.jfr .ov .cs{margin-top:6px}.jfr .ov .cs span{background:#ffffff33;padding:0 8px;letter-spacing:-.02em}.jfr .pi span{height:28px;line-height:28px;border-radius:14px;padding:0 11px;background:var(--soft);color:var(--tx)}.jfr .pi .ok{background:var(--okb);color:var(--okt)}.jfr .pi .ac{background:var(--acb);color:var(--act)}.jfr .pi .wo{background:var(--wb);color:var(--wt)}
.jfr .cb{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;padding:12px 16px 0}.jfr .tb3{position:relative;flex:none;display:grid;grid-template-columns:repeat(3,1fr);margin:10px 0 4px;padding:4px;border-radius:12px;background:var(--soft)}.jfr .tb3:before{content:"";position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:9px;background:var(--in);box-shadow:0 1px 4px #281e501f;transform:translateX(calc(100% * var(--i)));transition:transform .24s cubic-bezier(.3,.8,.3,1)}.jfr .tb3 button{all:unset;cursor:pointer;position:relative;box-sizing:border-box;height:34px;line-height:34px;text-align:center;font-weight:650;color:var(--sub);font-size:14px;white-space:nowrap}.jfr .tb3 em{font-style:normal;color:var(--act);margin-left:5px;font-weight:750}.jfr .tb3 .on{color:var(--tx)}.jfr .tb3 button:focus-visible{outline:2px solid var(--ac);border-radius:9px}
.jfr .dg .pbd{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 2px 4px;font-size:14.5px;line-height:22px;scrollbar-width:thin}.jfr .dg .pst li{margin-top:8px;grid-template-columns:22px minmax(0,1fr);gap:9px}.jfr .dg .pst li:first-child{margin-top:4px}.jfr .dg .pst u{width:22px;height:22px;line-height:22px;font-size:12.5px;padding-top:0}.jfr .dg .pst li>span{padding-top:0}.jfr .dg .pno{font-size:15px;font-weight:700}.jfr .dg .ptp{margin-top:12px}
.jfr .dg:is([data-t="1"],[data-t="2"]) .two{flex:0 0 170px;min-height:0;grid-template-rows:minmax(0,1fr)}.jfr .dg:is([data-t="1"],[data-t="2"]) .f2{display:none}
.jfr .ac{flex:none}.jfr .dg>.ac{padding:10px 16px 16px}.jfr .go1{all:unset;cursor:pointer;box-sizing:border-box;display:block;width:100%;height:46px;line-height:46px;border-radius:12px;background:#16804f;color:#fff;text-align:center;font-size:15.5px;font-weight:700}.jfr .go1:hover{background:#116a41}.jfr .go1:active{transform:scale(.985)}.jfr .go1.un{background:var(--soft);color:var(--tx)}.jfr .go1.un:hover{background:var(--acb)}.jfr .go1:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfr .df{display:flex;gap:5px;align-items:center;margin-bottom:10px;font-size:14px;font-weight:650}.jfr .df{flex-wrap:wrap}.jfr .dl{flex:0 0 100%;display:flex;justify-content:space-between;align-items:baseline;line-height:22px;margin-bottom:2px}.jfr .dl b{font-size:14.5px}.jfr .df .rm{flex:1;height:36px;line-height:36px;padding:0;text-align:center}.jfr .dl span{color:var(--sub);font-size:13px;font-weight:550}.jfr .di{position:relative;flex:none;display:block;width:82px;height:36px}.jfr .di input{all:unset;box-sizing:border-box;width:100%;height:36px;line-height:36px;padding:.5px 27px 0 6px;border-radius:10px;box-shadow:inset 0 0 0 1.5px var(--ac);color:var(--tx);font-size:16px;font-weight:750;text-align:right;font-variant-numeric:tabular-nums}.jfr .di input:focus{box-shadow:inset 0 0 0 2.5px var(--ac)}.jfr .di i{position:absolute;right:9px;top:0;height:36px;line-height:36px;padding-top:.5px;font-style:normal;font-size:13.5px;color:var(--sub);pointer-events:none}.jfr .rm{all:unset;box-sizing:border-box;cursor:pointer;height:32px;line-height:32px;padding:0 10px;border-radius:9px;background:var(--soft);color:var(--tx);font-size:13.5px;font-weight:650;white-space:nowrap}.jfr .rm:hover{background:var(--acb)}.jfr .rm:disabled{opacity:.4;cursor:default}
.jfr .pn,.jfr .zp{position:absolute;transform:translate(-50%,-50%);width:var(--s);height:var(--s)}.jfr .pn{all:unset;cursor:pointer;position:absolute;transform:translate(-50%,-50%);width:var(--s);height:var(--s);z-index:2}.jfr .rg{display:block;width:100%;height:100%;box-sizing:border-box;border-radius:50%;padding:max(3px,calc(var(--s) * .08));background:conic-gradient(#7d7690 var(--p),#ffffffd0 0);box-shadow:0 3px 10px #2b1e0566}.jfr .rg .ri,.jfr .zp .ri{width:100%;height:100%;border-radius:50%}.jfr .pn.g0 .rg{background:#21b573}.jfr .pn.g1 .rg{background:#7a5be0}.jfr .pn:is(.g2,.g3):not(.sel) .ri{filter:grayscale(.75) brightness(1.06);opacity:.85}.jfr .pn.go{z-index:3}.jfr .pn.sel{z-index:6}.jfr .pn.sel .rg{padding:4px;box-shadow:0 0 0 4px #fff,0 6px 18px #2b1e0590}.jfr .pn:focus-visible .rg{outline:3px solid #6d4fe0;outline-offset:2px}
.jfr .pn b{position:absolute;left:50%;bottom:var(--lo,-18px);transform:translateX(-50%);height:22px;line-height:22px;padding:0 8px;border-radius:7px;background:#fffffff2;color:#1d1930;font-size:12.5px;font-weight:650;white-space:nowrap;box-shadow:0 1px 4px #2b1e0540}.jfr .ae0{position:absolute;transform:translate(-50%,-50%);width:var(--s);height:var(--s);z-index:2;pointer-events:none}.jfr .ae0 svg{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 2px 4px #2b1e0566)}.jfr .ae0 circle{fill:#1f63cf;stroke:#fff;stroke-width:2.4}.jfr .ae0 path{fill:#cfe9ff}.jfr .ae0 .s{fill:none;stroke:#1f63cf;stroke-width:1.1;stroke-linejoin:round}.jfr .ae0 b{position:absolute;left:50%;top:calc(100% + 2px);transform:translateX(-50%);height:22px;line-height:22px;padding:0 8px;border-radius:7px;background:#1f63cf;color:#fff;font-size:12.5px;font-weight:650;white-space:nowrap;box-shadow:0 1px 4px #2b1e0540}.jfr .ae0 b.up{top:auto;bottom:calc(100% + 2px)}.jfr .ae0 b.sdr{top:50%;left:calc(100% + 3px);transform:translateY(-50%)}.jfr .ae0 b.sdl{top:50%;left:auto;right:calc(100% + 3px);transform:translateY(-50%)}
.jfr .kg{fill:#f0b429;stroke:#8a5a00;stroke-width:1.3;stroke-linejoin:round}.jfr .rr .kg{width:18px;height:15px;margin-right:5px;vertical-align:-2px}.jfr .rr.kng .lvl{background:#8a5a00;color:#fff}.jfr .pn .kg{position:absolute;left:50%;top:-11px;width:24px;height:19px;transform:translateX(-50%);filter:drop-shadow(0 1px 2px #2b1e0580)}.jfr .pn.sel .kg{top:-19px;width:32px;height:26px}
.jfr .pn b.up{bottom:auto;top:var(--lo,-18px)}.jfr .pn b u{text-decoration:none;font-weight:750}.jfr .pn.g1 b u{color:#5a35c9}.jfr .pn.go b{background:#16804f;color:#fff}.jfr .pn .tg{left:70%;top:-8px;z-index:5}.jfr .pn:has(.tg){z-index:7}.jfr .pn:has(.tg) .rg{box-shadow:0 0 0 3px var(--u),0 3px 10px #2b1e0566}
.jfr .ta{position:absolute;transform:translate(-50%,-50%);min-width:80px;aspect-ratio:1/1;box-sizing:border-box;border-radius:50%;background:#d8263f3d;border:2.5px dashed #d8263f;pointer-events:none;z-index:1}.jfr .zp{z-index:5;border-radius:50%;box-shadow:0 0 0 3px #d8263f,0 3px 10px #2b1e0570;pointer-events:none}
.jfr .pl0{position:absolute;width:0;height:0;pointer-events:none;z-index:1}.jfr .pl0:before{content:"";position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:var(--q,#221c3c);box-shadow:0 0 0 1.5px #fff}.jfr .pl0 i{position:absolute;left:0;top:-1px;height:2px;background:var(--q,#221c3c);transform-origin:0 1px;box-shadow:0 0 0 .5px #ffffffb0}.jfr .pl0.z{--q:#d8263f}
.jfr .pr input{all:unset;box-sizing:border-box;height:46px;line-height:46px;border-radius:12px;background:var(--soft);padding:0 16px;font-size:16px;color:var(--tx);cursor:text}.jfr ::placeholder{color:var(--sub);opacity:.75}
.jfr .ms{margin-bottom:14px;background:var(--warnb);color:var(--warn);font-weight:650;padding:14px 20px}

.jfr .wt{display:flex;align-items:center;gap:14px}.jfr .wt .b{margin-left:auto}.jfr .sp{width:20px;height:20px;border-radius:50%;border:3px solid var(--soft);border-top-color:#5b3fd0;animation:jfrs .8s linear infinite}@keyframes jfrs{to{transform:rotate(1turn)}}
.jfr-t{position:fixed;left:50%;bottom:34px;transform:translate(-50%,16px);z-index:2147481000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 18px;border-radius:14px;background:#1f1a38;color:#fff;font:650 14.5px/21px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}.jfr-t.on{opacity:1;transform:translate(-50%,0)}
.jfr.jfr :is(.cp,.pi span,.ov .cs span:not(.tn)){padding-top:1px}
@media(min-width:1061px){html[data-fs="1"] .jfr .dg[data-t="0"] .two:not(.one){min-height:290px}html[data-fs="2"] .jfr .dg[data-t="0"] .two:not(.one){min-height:324px;grid-template-rows:minmax(0,1fr) minmax(0,1.1fr)}html[data-fs="2"] .jfr .ov .cs{gap:4px}}
@media(min-width:1061px) and (max-width:1240px){.jfr .wx .pcx{display:none}}
@media(max-width:1060px){.jfr .rt{gap:8px;margin-bottom:10px}.jfr .wx .pcx{display:none}
.jfr .sg{height:auto;overflow:visible;background:none;border-radius:0;scroll-margin-top:84px}.jfr .sg{padding-top:46px}.jfr .rmap{position:relative;inset:auto;margin-bottom:10px;height:350px;border-radius:20px;background:#c8ae6e}.jfr .wx{left:0;right:auto;top:0;margin:0;border-radius:12px;padding:4px}.jfr .wx span{display:block;padding:0 9px;height:30px;line-height:30px;font-size:13px}.jfr .wx b{margin-right:5px}.jfr .all{top:352px;bottom:auto;right:10px;height:34px;line-height:34px;border-radius:12px;padding:0 13px}.jfr .rmap>.pz-ct{display:none}
.jfr .dg,.jfr .lp{position:relative;left:auto;right:auto;top:auto;bottom:auto;width:auto;margin-top:10px;box-shadow:none;border-radius:20px}.jfr .two,.jfr .dg:is([data-t="1"],[data-t="2"]) .two{flex:none;height:400px;min-height:0}.jfr .two.one,.jfr .dg:is([data-t="1"],[data-t="2"]) .two{height:220px}.jfr .dg .pbd,.jfr .dg .cb,.jfr .dg:is([data-t="1"],[data-t="2"]) :is(.cb,.pbd){flex:none;overflow:visible}.jfr .rl{overflow:visible}}
@media(min-width:641px) and (max-width:1060px){.jfr .rmap{height:480px}.jfr .all{top:482px}.jfr .dg[data-t="0"] .two:not(.one){height:280px;grid-template:minmax(0,1fr)/1fr 1fr}.jfr .rl{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.jfr .hh{grid-column:1/-1}}
@media(max-width:640px){.jfr .c{padding:16px;border-radius:18px}.jfr .rt{flex-wrap:wrap}.jfr .rt h2{font-size:24px;line-height:34px;margin-bottom:-4px}.jfr .rt .sb{order:1;flex:1 1 58%;margin-bottom:-4px}.jfr .rt :is(.code,.vo,.b){order:2}.jfr .rt .code{margin-right:auto}.jfr .rt .b.b{order:3;flex:1 1 0;margin:0;padding:0 6px}.jfr .rt .code{margin-left:0;font-size:17px}.jfr .rt .sb{font-size:12.5px}
}
.jfr.ld0{--pg:#efe9da;--fmb:#fffdf6;position:relative;z-index:1;--S:1000px;--p0:46px}@media(prefers-color-scheme:dark){.jfr.ld0{--pg:#17140e;--fmb:var(--in)}}.jfr.ld0:before{content:"";position:fixed;inset:0;background:var(--pg);z-index:-1}
.jfr .lh{display:flex;align-items:center;gap:10px;margin-bottom:10px}.jfr .lh h1{margin:0 auto 0 0;font:700 34px/46px "Gowun Batang",serif;letter-spacing:-.03em;color:var(--tx)}.jfr.ld0 .b:not(.k){background:var(--in)}.jfr.ld0 .b:not(.k):hover{background:var(--acb)}.jfr .lh .b{height:40px;line-height:40px}.jfr .lk1{position:relative}.jfr .lk1.lk1{padding-left:40px}.jfr .lk1 svg{position:absolute;left:13px;top:50%;margin-top:-10px;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}
.jfr .ld{font-size:15.5px;line-height:24px;margin-bottom:16px}.jfr .bk0{display:flex;align-items:center;gap:14px;margin-bottom:14px;padding:12px 14px 12px 20px}.jfr .bk0 .b{margin-left:auto}
.jfr .hr0{display:flex;gap:3px;border-radius:26px;overflow:hidden}.jfr .dr{position:relative;flex:1 1 0;min-width:0;overflow:hidden;background:var(--c);color:#fff;transition:flex-grow .55s cubic-bezier(.3,.8,.3,1)}.jfr .dr.on{flex-grow:2.6}
.jfr .vw{position:absolute;inset:0;overflow:hidden}.jfr .vw:after{content:"";position:absolute;inset:0;background:var(--c);opacity:.7;transition:opacity .45s}.jfr .vw:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(color-mix(in srgb,var(--c) 90%,#000) 0,color-mix(in srgb,var(--c) 60%,#0000) 112px,#0000 190px);opacity:0;transition:opacity .45s;pointer-events:none}.jfr .on .vw:after{opacity:0}.jfr .on .vw:before{opacity:1}.jfr .dr:not(.on):hover .vw:after{opacity:.48}
.jfr .mp{position:absolute;width:var(--S);height:var(--S);left:50%;top:var(--y,50%);transition:width .55s cubic-bezier(.3,.8,.3,1),height .55s cubic-bezier(.3,.8,.3,1),margin .55s cubic-bezier(.3,.8,.3,1),top .55s cubic-bezier(.3,.8,.3,1);margin:calc(var(--cy) * var(--S) / -100) 0 0 calc(var(--cx) * var(--S) / -100);background-size:100% 100%}.jfr .on .vw{background:#c8ae6e}.jfr .on .mp{-webkit-mask-image:linear-gradient(90deg,#0000 1%,#000 9%,#000 91%,#0000 99%),linear-gradient(#0000 1%,#000 9%,#000 91%,#0000 99%);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,#0000 1%,#000 9%,#000 91%,#0000 99%),linear-gradient(#0000 1%,#000 9%,#000 91%,#0000 99%);mask-composite:intersect}.jfr .p0{position:absolute;z-index:2;width:var(--p0);height:var(--p0);box-sizing:border-box;margin:calc(var(--p0) / -2) 0 0 calc(var(--p0) / -2);padding:3px;border-radius:50%;background:#8d8674;opacity:0;transform:scale(.6);transition:opacity .3s,transform .4s cubic-bezier(.3,.8,.3,1)}.jfr .p0 .ri{width:100%;height:100%;border-radius:50%}.jfr .p0:not(.go) .ri{filter:grayscale(1)}.jfr .p0.go{background:#1f9d5c;box-shadow:0 3px 12px #1a120066}.jfr .on .p0{opacity:.75;transform:none;transition-delay:.2s}.jfr .on .p0.go{opacity:1}
.jfr .dh{all:unset;position:absolute;inset:0;z-index:3;cursor:pointer}.jfr .on .dh{pointer-events:none}.jfr .dh:focus-visible{outline:3px solid #fff;outline-offset:-6px;border-radius:20px}.jfr .tt{position:absolute;z-index:4;left:26px;top:22px;pointer-events:none}.jfr .tt h2{font:700 34px/46px "Gowun Batang",serif;letter-spacing:-.03em;white-space:nowrap}.jfr .on .tt h2{font-size:46px;line-height:60px}.jfr .tt span{font-size:15px;font-weight:650}
.jfr .w0{position:absolute;z-index:4;left:26px;bottom:24px;font-size:15px;line-height:25px;pointer-events:none}.jfr .w0 .nw{display:block}.jfr .on .w0{left:auto;right:26px;top:32px;bottom:auto;text-align:right}
.jfr .fm{position:absolute;z-index:5;left:20px;right:20px;bottom:20px;background:var(--fmb);color:var(--tx);border-radius:18px;padding:16px 20px;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;box-shadow:0 10px 30px #1a120040;animation:jfrf .4s .12s both}@keyframes jfrf{from{opacity:0;transform:translateY(14px)}}
.jfr .sl0{display:grid;gap:3px;margin:0;white-space:nowrap}.jfr .sl0 b{font-size:16px}.jfr .mk0{all:unset;box-sizing:border-box;cursor:pointer;height:54px;line-height:54px;padding:0 28px;border-radius:14px;background:var(--c);color:#fff;font-weight:700;font-size:17px;white-space:nowrap;text-align:center;transition:filter .15s,transform .12s}.jfr .mk0.in0{background:var(--soft);color:var(--tx)}.jfr .fm.jn{grid-template-columns:auto minmax(0,1fr) auto auto}.jfr .fm.jn label{font-size:16px;font-weight:700;white-space:nowrap;margin-right:6px}.jfr .ci0{all:unset;box-sizing:border-box;width:100%;min-width:0;height:54px;line-height:54px;padding:0 18px;border-radius:14px;background:var(--soft);color:var(--tx);font-size:22px;font-weight:750;letter-spacing:.18em;cursor:text}.jfr .ci0::placeholder{color:var(--sub);opacity:.7;font-weight:500}.jfr .mk0:hover{filter:brightness(1.12)}.jfr .mk0.in0:hover{filter:brightness(.96)}.jfr .mk0:active{transform:scale(.98)}.jfr .mk0:disabled{opacity:.6;cursor:default}.jfr .mk0:focus-visible{outline:2px solid var(--c);outline-offset:3px}
.jfr .bt0{display:flex;align-items:center;justify-content:flex-end;margin-top:18px}.jfr .nr0{display:flex;align-items:center;gap:12px}.jfr .bt0 input{all:unset;box-sizing:border-box;height:42px;line-height:42px;border-radius:12px;background:var(--in);padding:0 14px;font-size:15px;color:var(--tx);cursor:text}.jfr .nr0 input{width:200px}.jfr .bt0 input:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
@media(min-width:1061px) and (max-width:1300px){.jfr .dr:not(.on) .n1{white-space:normal}.jfr .fm{left:12px;right:12px;bottom:12px;padding:14px 16px;gap:16px}.jfr .mk0{padding:0 16px;font-size:15.5px}.jfr .on .tt h2{font-size:40px;line-height:54px}}
@media(max-width:1060px){.jfr.ld0{--S:480px;--p0:28px}.jfr .hr0{flex-direction:column;height:auto;gap:8px;border-radius:0;overflow:visible}.jfr .dr,.jfr .dr.on{flex:none;height:88px;border-radius:20px;transition:height .5s cubic-bezier(.3,.8,.3,1)}.jfr .dr.on{height:466px}.jfr .p0{padding:2px}.jfr .tt,.jfr .on .tt{left:18px;top:13px}.jfr .tt h2{font-size:26px;line-height:36px}.jfr .on .tt h2{font-size:32px;line-height:42px}.jfr .w0,.jfr .on .w0{left:auto;right:18px;bottom:auto;top:20px;text-align:right;font-size:14px;line-height:24px}.jfr .fm.fm{left:10px;right:10px;bottom:10px;padding:14px 16px;grid-template-columns:auto minmax(0,1fr);gap:10px}.jfr .fm .sl0,.jfr .fm.jn label,.jfr .fm.jn .ci0{grid-column:1/-1}.jfr .fm.jn .in0{order:-1}.jfr .fm.jn label,.jfr .fm.jn .ci0{order:-2}.jfr .fm.jn label{margin-bottom:-4px}.jfr .bt0{flex-direction:column;align-items:stretch;gap:12px}.jfr .nr0 input{flex:1;width:auto;min-width:0}}
@media(max-width:640px){.jfr .lh h1{font-size:26px;line-height:38px}.jfr .lk1.lk1{width:40px;padding:0}.jfr .lk1.lk1 svg{left:10px}.jfr .lk1 span{display:none}.jfr .n1{display:none!important}.jfr .w0{top:31px!important}.jfr .ld{font-size:14.5px;line-height:22px;margin-bottom:12px}.jfr .bk0{flex-wrap:wrap;gap:4px 12px}}
@media(prefers-reduced-motion:reduce){.jfr *{animation:none!important;transition:none!important}}
.jfr .rq{display:inline-flex;align-items:center;gap:8px;padding:0 0 0 12px}.jfr .rq b{font-size:14px;font-weight:700;padding-top:1.5px}.jfr .rt .b.dg0.dg0{background:#c8372d;color:#fff}.jfr .rt .b.dg0.dg0:hover{background:#a92b22}
@media(min-width:1061px) and (max-width:1900px){.jfr .rt:has(.rq) [data-rc]{display:none}}@media(max-width:1060px){.jfr .rt{flex-wrap:wrap}.jfr .rt .b.bk1.bk1{order:-1;flex:1 0 100%;justify-content:center;padding:.8px 14px 0 8px}.jfr .rt .code.code{order:0;flex:none;margin:0 0 0 auto}.jfr .rt .sb.sb{order:1;flex:1 0 100%}.jfr .rt .b.b{order:3;flex:1 1 45%;margin:0}.jfr .rt .vo{order:2}.jfr .rt .rq{order:3;flex:1 0 100%;padding:0;flex-wrap:wrap}.jfr .rt .rq b{flex:1 0 100%;text-align:center}}
@media(min-width:1061px){.jfr .b,.jfr .mk0{padding-top:1.25px}.jfr .rt .bk1,.jfr .rt [data-rrs]{padding-top:.8px}
.jfr .rt .b.ex.ex{height:32px;line-height:32px;border-radius:10px;padding:.8px 12px 0;margin-left:-4px;font-size:13.5px}}@media(max-width:1060px){.jfr .rt .sb.sb.sb{flex:1 1 50%;margin:0}.jfr .rt .b.ex.ex{order:1;flex:none;margin:0;height:34px;line-height:34px;border-radius:11px;padding:0 16px;font-size:13.5px}}@media(max-width:640px){.jfr .rt .sb.sb.sb{flex-basis:60%}}@media(min-width:1061px) and (min-resolution:.86dppx) and (max-resolution:.95dppx){.jfr .mk0{padding-top:.5px}}
`;
  window.JamFieldRoom = { mount, off };
})();
