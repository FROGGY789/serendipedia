/* 🤝 특수필드 · 에우레카 「같이 체크」 — 같은 인스턴스에 있는 사람들이 한 방에서 마물 나온 때를 같이 적음. field.js 가 처음 열 때만 받아 부름
 *   window.JamFieldRoom.mount(el, ctx) / off() — ctx = { D, okAt, wAt, isNight, areasOf, hm, mins, pct, patch, can, esc, BASE, VER, MAPURL, again }
 *   실시간: live.js 의 JamRT.open('/eu?r=코드') ↔ live/src/index.js Eu (로그인 표는 안 보냄 · 가입 없이 씀)
 *     → { t:'hi', u, n, p } · { t:'ck', f, m? } · { t:'un', f } · { t:'undo', i } · { t:'at', f }   ← all · who · op · at · no · gone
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
  let ph = 'out', R = null, who = [], me = -1, w = 0, skew = 0, on = false, fails = 0, code = '', pass = ''; // ph: out 들어가기 · wait 잇는 중 · in 방 안
  let msg = '', pwMsg = '', F = { z: 0, m: 180, p: '', c: '', q: '', busy: 0 }, ed = 0, sel = 0; // F = 들어가기 칸
  let ord = [], hold = 0, mv = 0, fl = {}, rows = new Map(), lastV = '', foc = 0, focT = 0, sent = 0;
  const E = s => C.esc(s), now = () => Date.now() + skew;
  const M = (() => { const o = ls(K2) || {}; if (!/^[a-z0-9]{10,24}$/.test(o.u || '')) o.u = [...crypto.getRandomValues(new Uint8Array(14))].map(b => (b % 36).toString(36)).join(''); return Object.assign({ n: '', v: 'l', o: 't' }, o); })();
  const keepM = () => ls(K2, M), col = k => window.JamRT ? window.JamRT.color(k) : '#6d4fe0';
  const nick = () => M.n || (window.JamAuth && window.JamAuth.user && window.JamAuth.user.nick || '').slice(0, 8);
  const Z = () => C.D.zones[R.z], SHORT = i => C.D.zones[i].short, nmOf = f => Z().nms.find(n => n.fate === f);
  const link = r => location.origin + location.pathname.replace(/index\.html$/, '') + '#eu=' + r;

  /* ---------- 연결 ---------- */
  function join(r, p) {
    leave(true); code = r; pass = p || ''; ph = 'wait'; fails = 0; msg = ''; pwMsg = ''; draw();
    if (!window.JamRT) { let i = 0; const t = setInterval(() => { if (window.JamRT) { clearInterval(t); if (ph === 'wait' && code === r) link2(r); } else if (++i > 40) { clearInterval(t); ph = 'out'; msg = '실시간 서버에 연결하지 못했어요. 새로고침 해 주세요.'; draw(); } }, 200); return; }
    link2(r);
  }
  function link2(r) {
    rt = window.JamRT.open('/eu?r=' + r, { anon: 1, up: hi, on: recv, down: b => { on = false; sent = 0; if (ph === 'wait' && !b && ++fails >= 4) { leave(true); msg = '실시간 서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.'; draw(); return; } draw(); } });
  }
  const hi = () => rt && rt.send({ t: 'hi', u: M.u, n: nick(), p: pass });
  function leave(quiet) { if (rt) { const x = rt; rt = null; x.close(); } on = false; ph = 'out'; R = null; who = []; w = 0; me = -1; sel = 0; ord = []; rows.clear(); lastV = ''; fl = {}; sent = 0; ed = 0; if (!quiet) { ls(K1, null); draw(); } }
  function recv(j) {
    if (j.now) skew = j.now - Date.now();
    if (j.t === 'gone') { const was = ph === 'in' || (ls(K1) || {}).r === code; leave(true); ls(K1, null); msg = was ? '방이 닫혔어요. 인스턴스 시간이 끝나면 방도 저절로 닫혀요.' : '그런 방이 없어요. 코드가 맞는지, 이미 닫힌 방은 아닌지 확인해 주세요.'; return draw(); }
    if (j.t === 'all') { const f = ph !== 'in'; R = j.r; who = j.who; me = j.me; w = j.w; on = true; ph = 'in'; if (w) pwMsg = ''; else if (!pwMsg) pass = ''; ls(K1, { r: R.r, p: w ? pass : '', end: R.end }); if (f) { ord = []; hold = 0; } return draw(); }
    if (!R) { if (j.t === 'no') bad(j.e); return; }
    if (j.t === 'who') who = j.who;
    else if (j.t === 'at') { const x = who.find(q => q.k === j.k); if (x) x.f = j.f; }
    else if (j.t === 'op') { if (j.d) R.d[j.f] = j.d; else delete R.d[j.f]; R.log = j.log; const x = who.find(q => q.k === j.k); fl[j.f] = { n: x ? x.n : '', k: j.k, a: j.a, t: Date.now() + 5000 }; hold = Date.now() + 5000; }
    else if (j.t === 'no') { if (j.d) R.d = j.d; if (j.log) R.log = j.log; bad(j.e); }
    draw();
  }
  function bad(e) {
    if (e === 'pw') { pass = ''; pwMsg = '비밀번호가 맞지 않아요.'; } else if (e === 'wait') { pass = ''; pwMsg = '여러 번 틀려서 잠시 막혔어요. 10분 뒤에 다시 해 주세요.'; }
    else toast(e === 'done' ? '다른 사람이 먼저 고쳤어요.' : e === 'old' ? '그 뒤에 다시 고친 마물이라 되돌릴 수 없어요.' : e === 'view' ? '보기만 하는 중이에요. 비밀번호를 넣으면 체크할 수 있어요.' : '다시 해 주세요.');
  }
  function op(o, f, d) {
    if (!w) { toast('보기만 하는 중이에요. 비밀번호를 넣으면 체크할 수 있어요.'); const i = el.querySelector('[data-ri="pw"]'); if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus({ preventScroll: true }); } return; }
    if (!on || !rt || !rt.send(o)) return toast('연결이 끊겨서 다시 잇는 중이에요. 이어지면 눌러 주세요.');
    if (f) { if (d) R.d[f] = [d, nick(), me, 0]; else delete R.d[f]; hold = Date.now() + 5000; draw(); } // 내 화면은 바로 · 서버 답이 오면 그 값으로
  }

  /* ---------- 다음에 부를 수 있는 때 ---------- */
  function nx(n, t) {
    const e = R.d[n.fate], cd = e && t - e[0] < CD ? e[0] + CD : 0, s = Math.max(t, cd), z = Z(); let at = 0;
    if (!n.w.length && !n.night) return { at: s, cd, any: 1, go: !cd };
    if (C.okAt(z, n, s)) at = s; else { const b = Math.floor(s / H) * H; for (let i = 1; i < 2400; i++) if (C.okAt(z, n, b + i * H)) { at = b + i * H; break; } }
    if (!at) return { at: Infinity, cd, go: false };
    let u = Math.floor(at / H) * H + H; for (let i = 0; i < 400 && C.okAt(z, n, u); i++) u += H;
    return { at, until: u, cd, go: at <= t };
  }
  const left = (ms, t) => { const m = Math.max(1, Math.ceil((ms - t) / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; };
  function calc() {
    const t = now(), L = Z().nms.map(n => Object.assign({ n }, nx(n, t)));
    const by = M.o === 'lv' ? (a, b) => a.n.lv0 - b.n.lv0 : (a, b) => b.go - a.go || (a.go ? (a.until || Infinity) - (b.until || Infinity) || b.n.lv0 - a.n.lv0 : a.at - b.at || a.n.lv0 - b.n.lv0);
    const Q = [...L].sort((a, b) => by(a, b) || 0).map(x => x.n.fate);
    if (ord.length !== Q.length || M.o === 'lv' || (Date.now() > hold && Date.now() - mv > 3500)) ord = Q; // 방금 체크했거나 줄 위에서 고르는 중이면 순서를 그대로 둠
    L.sort((a, b) => ord.indexOf(a.n.fate) - ord.indexOf(b.n.fate)); return { t, L, Q };
  }
  const why = (x, t) => {
    if (x.at >= R.end) return ['다시 안 나와요', '인스턴스가 먼저 끝나요'];
    const c = x.n.w.length ? `${x.n.w[0]} 날씨` : '밤';
    if (x.go) return ['부를 수 있음', x.until ? `${c} ${left(x.until, t)} 남음` : R.d[x.n.fate] ? '2시간 지났어요' : '아직 기록 없음'];
    return [left(x.at, t) + ' 뒤', x.cd && x.at === x.cd ? '2시간이 지나면' : c + (x.n.w.length ? '가 되면' : '이 되면')];
  };

  /* ---------- 그리기 ---------- */
  const im = (n, s) => `<img class="ri" src="${C.BASE}assets/eumob/s${n.fate}.webp?v=${C.VER}" width="${s}" height="${s}" alt="" loading="lazy" draggable="false">`;
  const tags = n => n.w.map(x => `<i class="rp wx">${E(x)}</i>`).join('') + (n.night ? '<i class="rp ng">밤</i>' : '');
  const av = (n, k) => `<i class="av" style="background:${col(k)}">${E([...n][0] || '?')}</i>`;
  const CK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 10.300l3.700 3.700 7.300-8"/></svg>';
  function tag(f) { // 그 줄을 보고 있는 사람 · 방금 체크한 사람
    const x = fl[f]; if (x && x.t > Date.now() && x.n) return { k: x.k, h: `<em class="tg">${E(x.n)} · ${x.a === 'ck' ? '방금 체크' : x.a === 'un' ? '체크 풂' : '되돌림'}</em>` };
    const o = who.filter(q => q.f === f && q.k !== me); return o.length ? { k: o[0].k, h: `<em class="tg">${E(o[0].n)}${o.length > 1 ? ` 외 ${o.length - 1}명` : ''}</em>` } : null;
  }
  const ckB = (x, n) => { const d = !!x.cd, e = R.d[n.fate]; return `<button type="button" class="rk${d ? ' on' : ''}" data-rk="${n.fate}" aria-pressed="${d}" aria-label="${E(n.ko)} ${d ? '체크 풀기' : '나왔어요'}"${d ? ` style="--u:${col(e[2])}"` : ''}>${d ? CK : ''}</button>`; };
  function detail(x, t) {
    const n = x.n, q = n.trig && n.trig.ko ? n.trig : null, e = R.d[n.fate], A = C.areasOf(n);
    return `<div class="dt">${q ? `<div class="dq">${n.ph & 2 ? `<img class="ri" src="${C.BASE}assets/eumob/t${n.fate}.webp?v=${C.VER}" width="52" height="52" alt="">` : ''}<div><small>이 몹을 잡으면 나와요</small><b class="nw">${E(q.ko)}</b><span>${q.lv ? `<span class="nw">레벨 ${q.lv}</span>` : ''}${A.map(a => `<span class="nw tn">${(+a[0]).toFixed(1)}, ${(+a[1]).toFixed(1)}</span>`).join('')}${q.n ? `<span class="nw">${E(q.n)}마리쯤</span>` : ''}</span></div></div>` : '<div class="dq"><div><b>조건 몬스터 없이 조건이 맞으면 나와요</b></div></div>'}
      ${x.cd && w ? `<div class="df"><span class="nw">${C.hm(e[0])}에 나옴</span>${[-5, -1, 1, 5].map(m => { const a = Math.floor((t - e[0]) / 60000) - m; return `<button type="button" class="rm" data-rm="${m}" data-f="${n.fate}"${a < 0 || a > 119 ? ' disabled' : ''} aria-label="${Math.abs(m)}분 ${m < 0 ? '이르게' : '늦게'}">${m < 0 ? '−' : '+'}${Math.abs(m)}분</button>`; }).join('')}</div>` : ''}
      ${M.v === 'l' ? `<button type="button" class="rm go" data-rgo="${n.fate}">지도에서 보기</button>` : ''}</div>`;
  }
  function rowIn(x, t) {
    const n = x.n, y = why(x, t), g = tag(n.fate), s = sel === n.fate, q = n.trig && n.trig.ko;
    return { c: `rr${x.go ? ' go' : ''}${x.at >= R.end ? ' no' : ''}${g ? ' lv' : ''}${s ? ' sel' : ''}`, u: g ? col(g.k) : '', h: `${g ? g.h : ''}<button type="button" class="rb" data-rs="${n.fate}" aria-expanded="${s}"><b class="tm tn nw">${x.go ? '지금' : x.at >= R.end ? '−' : C.hm(x.at)}</b>${im(n, 44)}<span class="nm"><b class="nw">${E(n.ko)}</b><small class="nw">레벨 ${n.lv0} · <span class="tn">${n.x ? n.x.toFixed(1) + ', ' + n.y.toFixed(1) : ''}</span></small></span><span class="qq"><b class="nw">${q ? E(n.trig.ko) : '−'}</b>${q && n.trig.n ? `<small class="nw">${E(n.trig.n)}마리쯤</small>` : ''}</span><span class="cn">${tags(n)}</span><span class="wy"><b class="nw tn">${x.go || x.at >= R.end ? y[0] : `<span class="lo">${y[0]}</span><span class="sh">${left(x.at, t).replace(/(\d+)시간 (\d+)분/, (m, h, n) => h + ':' + n.padStart(2, '0')) + ' 뒤'}</span>`}</b><small class="nw">${y[1]}</small></span></button>${ckB(x, n)}${s ? detail(x, t) : ''}` };
  }
  function list(O) {
    const h = el.querySelector('[data-r2="list"]'); if (!h) return; const rm = matchMedia('(prefers-reduced-motion:reduce)').matches, old = new Map();
    const cur = [...h.children].map(c => +c.dataset.f), nxt = O.L.map(x => x.n.fate), move = cur.length && cur.join() !== nxt.join();
    if (move && !rm) for (const c of h.children) old.set(c, c.getBoundingClientRect().top);
    O.L.forEach((x, i) => { const f = x.n.fate, r = rowIn(x, O.t), key = r.c + r.u + r.h; let e = rows.get(f);
      if (!e) { e = document.createElement('div'); e.dataset.f = f; rows.set(f, e); }
      if (e._k !== key) { e.className = r.c; if (r.u) e.style.setProperty('--u', r.u); else e.style.removeProperty('--u'); if (e.firstChild) C.patch(e, r.h); else e.innerHTML = r.h; e._k = key; }
      if (h.children[i] !== e) h.insertBefore(e, h.children[i] || null); });
    old.forEach((y, c) => { const d = y - c.getBoundingClientRect().top; if (d && c.animate) c.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
  }
  // 지도: 사진이 겹치면 서로 조금씩 밀어내고, 진짜 자리는 점 + 가는 선으로
  const crop = () => { const z = Z(), X = [], Y = []; z.nms.forEach(n => { if (n.x) { X.push(C.pct(n.x, z)); Y.push(C.pct(n.y, z)); } C.areasOf(n).forEach(a => { X.push(C.pct(a[0], z)); Y.push(C.pct(a[1], z)); }); }); const a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), w = Math.min(100, Math.max(b - a, d - c) + 17), q = (lo, hi) => Math.max(0, Math.min(100 - w, (lo + hi) / 2 - w / 2)); return { k: 100 / w, x: q(a, b), y: q(c, d) }; }; // 빈 가장자리는 잘라 냄
  function pins(O) {
    const m = el.querySelector('.rmap'); if (!m) return ''; const W0 = m.clientWidth || 600, k = (m._pz && m._pz.k) || 1, c0 = crop(), W = W0 * k * c0.k, ox = c0.x / 100 * W, oy = c0.y / 100 * W, V = W0 * k, sm = W0 < 480, z = Z();
    const L = O.L.filter(x => x.n.x).map(x => { const s = (x.go ? (sm ? 38 : 62) : sm ? 29 : 48) + (sel === x.n.fate ? 6 : 0), X = C.pct(x.n.x, z) / 100 * W, Y = C.pct(x.n.y, z) / 100 * W; return { x, s, X, Y, a: X, b: Y }; });
    for (let i = 0; i < 90; i++) { let any = 0; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a], q = L[b], g = (p.s + q.s) / 2 + (sm ? 3 : 6), tall = sm ? ((q.b > p.b ? p : q).x.go ? 9 : 0) : 13; let dx = q.a - p.a, dy = (q.b - p.b) * g / (g + tall); const d = Math.hypot(dx, dy) || (dx = 1, 1); if (d < g) { any = 1; const u = (g - d) / 2 / d; p.a -= dx * u; p.b -= dy * u; q.a += dx * u; q.b += dy * u; } } for (const p of L) { const e = p.s / 2 + 4; p.a = Math.min(ox + V - e, Math.max(ox + e, p.a)); p.b = Math.min(oy + V - e - (sm ? 6 : 14), Math.max(oy + e, p.b)); if (p.a > ox + V - 104 - e && p.b < oy + 50 + e) p.b = oy + 50 + e; } if (!any) break; }
    const S = sel && O.L.find(x => x.n.fate === sel), A = S ? C.areasOf(S.n) : [];
    return A.map(a => `<span class="ta${S && a[1] > S.n.y ? ' dn' : ''}" style="left:${C.pct(a[0], z).toFixed(2)}%;top:${C.pct(a[1], z).toFixed(2)}%;width:${(a[2] * 2 * (z.sf || 100) / 4100 * 100).toFixed(2)}%"><b class="nw">${E(S.n.trig.ko)}</b></span>`).join('') + L.map(p => { const x = p.x, n = x.n, dx = p.a - p.X, dy = p.b - p.Y, far = Math.hypot(dx, dy), g = tag(n.fate), lf = Math.max(0, x.at - O.t), pr = x.go ? 100 : Math.max(3, 100 - Math.min(1, lf / CD) * 100), c = x.at >= R.end ? '#8f88ad' : x.go ? '#1fae6b' : lf <= 15 * 60000 ? '#ffb937' : '#8f88ad';
      return `${far > p.s / 2 ? `<span class="pl0" style="left:${(p.X / W * 100).toFixed(3)}%;top:${(p.Y / W * 100).toFixed(3)}%"><i style="width:${far.toFixed(1)}px;transform:rotate(${Math.atan2(dy, dx).toFixed(3)}rad)"></i></span>` : ''}<button type="button" class="pn${x.go ? ' go' : ''}${sel === n.fate ? ' sel' : ''}${p.a > ox + V * .51 ? ' rt' : ''}" data-rs="${n.fate}" aria-label="${E(n.ko)} ${E(why(x, O.t)[0])}" style="left:${(p.X / W * 100).toFixed(3)}%;top:${(p.Y / W * 100).toFixed(3)}%;margin:${dy.toFixed(1)}px 0 0 ${dx.toFixed(1)}px;--s:${p.s}px;--c:${c};--p:${pr.toFixed(0)}%${g ? ';--u:' + col(g.k) : ''}"><span class="rg">${im(n, 56)}</span><b class="tn">${x.go ? '지금' : x.at >= R.end ? '끝' : lf >= 3600000 ? Math.floor(lf / 3600000) + ':' + String(Math.floor(lf / 60000) % 60).padStart(2, '0') : Math.ceil(lf / 60000) + '분'}</b>${g ? g.h : ''}</button>`; }).join('');
  }
  function mini(x, t) { const n = x.n, y = why(x, t), g = tag(n.fate); return `<div class="mc${x.go ? ' go' : ''}${g ? ' lv' : ''}"${g ? ` style="--u:${col(g.k)}"` : ''}>${g ? g.h : ''}<button type="button" class="mb" data-rs="${n.fate}">${im(n, 46)}<span class="nm"><b class="nw">${E(n.ko)}</b><small class="nw">${n.trig && n.trig.ko ? E(n.trig.ko) + (n.trig.n ? ` ${E(n.trig.n)}마리쯤` : '') : '레벨 ' + n.lv0}</small></span><span class="wy"><b class="nw tn">${x.go ? '지금' : left(x.at, t) + ' 뒤'}</b><small class="nw">${x.go && !x.until ? '&nbsp;' : y[1]}</small></span></button>${ckB(x, n)}</div>`; }
  const chat = O => { const q = O.Q.map(f => O.L.find(x => x.n.fate === f)).filter(x => x.at < R.end), g = q.filter(x => x.go).slice(0, 3).map(x => `${x.n.ko} ${x.n.x.toFixed(1)},${x.n.y.toFixed(1)}`), s = q.filter(x => !x.go).slice(0, 3).map(x => `${x.n.ko} ${left(x.at, O.t)} 뒤`); return [g.length ? '지금: ' + g.join(' / ') : '', s.length ? '곧: ' + s.join(', ') : ''].filter(Boolean).join(' · '); };
  const conn = () => on ? `<span class="on1">${who.length}명 같이 보는 중</span>` : '<span class="on1 off">다시 잇는 중</span>';
  const pwForm = () => `<form class="pf" data-rf="pw"><label for="jfr-pw">비밀번호를 넣으면 같이 체크할 수 있어요</label><div><input id="jfr-pw" data-ri="pw" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="숫자 4자리"><button class="b k">체크하기</button></div>${pwMsg ? `<p class="er">${pwMsg}</p>` : ''}</form>`;
  function head(t) {
    const z = Z(), s = Math.floor(t / P) * P, c = C.wAt(z, t); let i = 1; while (i < 40 && C.wAt(z, s + i * P) === c) i++; const nt = C.isNight(t); let b = Math.floor(t / H) * H + H; while (C.isNight(b) === nt) b += H;
    return `<b class="ck1 tn">${C.hm(t)}</b><div class="tt"><h2>${E(z.short)} · 다음에 갈 곳</h2><span class="sb">${M.v === 'm' ? '고리가 다 차면 부를 수 있어요' : M.o === 'lv' ? '레벨이 낮은 순서' : '먼저 부를 수 있는 순서'}</span></div><div class="wn"><div><span class="sb nw">지금 날씨</span><b class="nw">${E(c)}</b></div><div><span class="sb nw">다음 날씨</span><b class="nw tn">${C.hm(s + i * P)} ${E(C.wAt(z, s + i * P))}</b></div><div><span class="sb nw">${nt ? '밤이 끝나요' : '다음 밤'}</span><b class="nw tn">${C.hm(b)}</b></div></div>`;
  }
  function side(O) {
    const t = O.t, S = M.v === 'm' && sel && O.L.find(x => x.n.fate === sel), G = O.L.filter(x => x.go && x.at < R.end), N = O.L.filter(x => !x.go && x.at < R.end);
    const lg = R.log.slice(0, 5);
    return `${S ? `<div class="c sl"><button type="button" class="x" data-rx aria-label="닫기"><svg viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>${mini(S, t)}<div class="dcn">${tags(S.n)}</div>${detail(S, t)}</div>` : ''}
      ${M.v === 'm' ? `<div class="c"><h3>${G.length ? '지금 부를 수 있어요' : '곧 나와요'}</h3>${(G.length ? G.slice(0, 4) : N.slice(0, 4)).map(x => mini(x, t)).join('')}</div>${G.length && N.length ? `<div class="c"><h3>곧 나와요</h3>${N.slice(0, 3).map(x => mini(x, t)).join('')}</div>` : ''}` : ''}
      <div class="c rmc"><div class="rh"><span class="sb nw">${E(Z().short)} 방</span>${conn()}</div><div class="cr"><b class="code">${R.r}</b><button type="button" class="b" data-rc="link">링크 복사</button></div>
        ${w ? `<div class="cr"><span class="nw">비밀번호 <b class="tn">${E(pass)}</b></span><button type="button" class="b" data-rc="inv">초대 글 복사</button></div>` : pwForm()}
        <div class="ps">${who.map(p => p.k === me && ed ? `<form class="pr" data-rf="nm">${av(p.n, p.k)}<input data-ri="nm" maxlength="8" value="${E(p.n)}" aria-label="방에서 쓸 이름"><button class="b">바꾸기</button></form>` : `<div class="pr">${av(p.n, p.k)}<b class="nw">${E(p.n)}</b>${p.k === me ? '<button type="button" class="ln" data-red>이름 바꾸기</button>' : ''}<span class="sb nw">${p.w ? '체크' : '보기'}</span></div>`).join('')}</div>
        <div class="ft"><span class="sb nw">${C.hm(R.end)}에 닫혀요</span><button type="button" class="ln" data-rl>나가기</button></div></div>
      <div class="c"><h3>게임 채팅에 붙이기</h3><p class="ct">${E(chat(O))}</p><button type="button" class="b w" data-rc="chat">복사</button></div>
      <div class="c"><h3>방금 체크한 것</h3>${lg.length ? lg.map(x => { const n = nmOf(x.f), last = R.log.find(q => q.f === x.f) === x; return `<div class="lg">${av(x.n, x.k)}<div><b class="nw">${E(n ? n.ko : '')}</b><span class="sb nw">${E(x.n)} · <span class="tn">${C.hm(x.t)}</span>${x.a === 'un' ? ' 체크 풂' : ''}</span></div>${w && last ? `<button type="button" class="b" data-ru="${x.i}">되돌리기</button>` : ''}</div>`; }).join('') : '<p class="sb">마물이 나오면 체크해 주세요. 모두의 화면에서 2시간을 바로 재요.</p>'}</div>`;
  }
  function wb(t) { const z = Z(), s = Math.floor(t / P) * P; return [0, 1, 2, 3].map(i => `<div class="${i ? '' : 'on'}"><b class="nw">${E(C.wAt(z, s + i * P))}</b><span class="nw tn">${i ? C.hm(s + i * P) : C.hm(s + P) + '까지'}</span></div>`).join(''); }
  const seg = (k, v, L) => `<div class="sg" role="group">${L.map(([a, b]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === v}" class="${a === v ? 'on' : ''}">${b}</button>`).join('')}</div>`;
  const put = (k, h) => { const e = el.querySelector(`[data-r2="${k}"]`); if (!e || e._h === h) return; const a = document.activeElement, v = a && a.dataset && a.dataset.ri && e.contains(a) ? a.value : null; if (e.firstChild) C.patch(e, h); else e.innerHTML = h; e._h = h; if (v != null) { const i = e.querySelector(`[data-ri="${a.dataset.ri}"]`); if (i && i !== document.activeElement) { i.value = v; i.focus(); } } };
  function draw() {
    if (!el || !el.isConnected) return;
    if (ph !== 'in') return entry();
    if (lastV !== M.v + R.r) { lastV = M.v + R.r; rows.clear();
      el.innerHTML = `<div class="jfr"><div class="c tb"><b class="code">${R.r}</b><div class="avs" data-r2="avs"></div><button type="button" class="b k" data-rc="${'inv'}">초대</button></div>
        <div class="g${M.v === 'm' ? ' m' : ''}"><div class="bd"><div class="bh" data-r2="head"></div><div class="bs" data-r2="sw"></div>${M.v === 'm' ? `<div class="rmap" data-pz="eur:${R.z}"><div class="ml" data-pz-layer><div class="mi" style="${(q => `left:${(-q.x * q.k).toFixed(3)}%;top:${(-q.y * q.k).toFixed(3)}%;width:${(q.k * 100).toFixed(3)}%;height:${(q.k * 100).toFixed(3)}%`)(crop())}"><img alt="${E(Z().short)} 지도" src="${C.MAPURL(Z().img)}" draggable="false"><div class="pc0" data-r2="pins"></div></div></div></div><div class="wb" data-r2="wb"></div>` : '<div class="rl" data-r2="list"></div>'}</div><div class="sd" data-r2="side"></div></div></div>`;
      const m = el.querySelector('.rmap'); if (m && window.JamPZ) window.JamPZ.restore(m); }
    const O = calc();
    put('head', head(O.t)); put('sw', seg('rv', M.v, [['l', '목록'], ['m', '지도']]) + (M.v === 'l' ? seg('ro', M.o, [['t', '먼저 되는 순'], ['lv', '레벨 순']]) : '') + (w ? '' : '<span class="vo nw">보기만 하는 중</span>'));
    put('avs', who.slice(0, 5).map(p => av(p.n, p.k)).join('') + (who.length > 5 ? `<i class="av mo">+${who.length - 5}</i>` : '') + (on ? '' : '<span class="on1 off">다시 잇는 중</span>'));
    if (M.v === 'm') { put('pins', pins(O)); put('wb', wb(O.t)); } else list(O);
    put('side', side(O));
  }
  function entry() {
    if (lastV !== 'entry') { lastV = 'entry'; el.innerHTML = '<div class="jfr"><div data-r2="ent"></div></div>'; }
    const e = el.querySelector('[data-r2="ent"]'); if (ph === 'wait') { e._h = ''; e.innerHTML = `<div class="c wt"><i class="sp"></i><b>${E(code)} 방에 들어가는 중</b><button type="button" class="b" data-rl>그만두기</button></div>`; return; }
    const end = Date.now() + F.m * 60000, tx = F.m >= 60 ? Math.floor(F.m / 60) + '시간' + (F.m % 60 ? ' ' + F.m % 60 + '분' : '') : F.m + '분', okc = F.c.length === 5;
    put('ent', `${msg ? `<div class="c ms" role="status">${msg}</div>` : ''}<div class="c nr"><label for="jfr-n"><b>방에서 쓸 이름</b><span class="sb">안 적으면 「손님」으로 보여요</span></label><input id="jfr-n" data-ri="n" maxlength="8" autocomplete="off" value="${E(nick())}" placeholder="이름"></div>
      <div class="eg"><form class="c" data-rf="mk"><h2>방 만들기</h2><p class="sb">같은 인스턴스에 있는 사람들과 함께 쓰는 방이에요.</p>
        <b class="lb">지역</b><div class="zs">${C.D.zones.map((z, i) => `<button type="button" data-rz="${i}" aria-pressed="${i === F.z}" class="${i === F.z ? 'on' : ''}">${E(z.short)}</button>`).join('')}</div>
        <label class="lb" for="jfr-m"><b>인스턴스 남은 시간</b><span class="tn">${tx}</span></label><input type="range" id="jfr-m" class="rg0" data-ri="m" min="5" max="180" step="5" value="${F.m}" style="--v:${((F.m - 5) / 175 * 100).toFixed(1)}%"><p class="sb tn">${C.hm(end)}에 방이 저절로 닫혀요</p>
        <label class="lb" for="jfr-p"><b>체크 비밀번호</b><span>아는 사람만 체크해요</span></label><input id="jfr-p" class="in tn" data-ri="p" inputmode="numeric" autocomplete="off" maxlength="4" value="${E(F.p)}" placeholder="숫자 4자리">
        <button class="b k big"${F.p.length === 4 && !F.busy ? '' : ' disabled'}>${F.busy ? '만드는 중' : '방 만들기'}</button></form>
      <form class="c" data-rf="jn"><h2>코드로 들어가기</h2><p class="sb">받은 다섯 글자를 넣어 주세요.</p>
        <input class="in cd5" data-ri="c" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${E(F.c)}" placeholder="K7Q2M" aria-label="방 코드 다섯 글자">
        <label class="lb" for="jfr-q"><b>체크 비밀번호</b><span>보기만 할 거면 비워 두세요</span></label><input id="jfr-q" class="in tn" data-ri="q" inputmode="numeric" autocomplete="off" maxlength="4" value="${E(F.q)}" placeholder="숫자 4자리">
        <button class="b k big"${okc && (!F.q || F.q.length === 4) ? '' : ' disabled'}>${F.q ? '같이 체크하기' : '보기만 들어가기'}</button></form></div>`);
  }
  async function make() {
    if (F.busy) return; const b = window.JamRT && window.JamRT.http; if (!b) { msg = '실시간 서버에 연결하지 못했어요. 새로고침 해 주세요.'; return draw(); }
    F.busy = 1; msg = ''; draw(); const ac = new AbortController(), to = setTimeout(() => ac.abort(), 12000); let j = null, s = 0;
    try { const r = await fetch(b + '/eu', { method: 'POST', body: JSON.stringify({ z: F.z, p: F.p, m: F.m }), signal: ac.signal }); s = r.status; j = await r.json(); } catch (e) {} clearTimeout(to); F.busy = 0; if (!el) return;
    if (j && j.r) return join(j.r, F.p); msg = s === 429 ? '방을 너무 많이 만들었어요. 10분 뒤에 다시 해 주세요.' : '방을 만들지 못했어요. 잠시 뒤 다시 해 주세요.'; draw();
  }
  function toast(t) { let e = document.querySelector('.jfr-t'); if (!e) { e = document.createElement('div'); e.className = 'jfr-t'; e.setAttribute('role', 'status'); document.body.appendChild(e); } e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), 2600); }
  async function copy(t, b) { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); } toast(ok ? '복사했어요.' : '복사하지 못했어요.'); if (b) b.focus({ preventScroll: true }); }

  /* ---------- 동작 ---------- */
  function click(e) {
    e.stopPropagation(); const b = e.target.closest('button'); if (!b || !el.contains(b)) return; const d = b.dataset;
    if (d.rz) { F.z = +d.rz; return draw(); }
    if (d.rl != null) { msg = ''; return leave(); }
    if (!R) return;
    if (d.rk) { const f = +d.rk, x = nx(nmOf(f), now()); return x.cd ? op({ t: 'un', f }, f, 0) : op({ t: 'ck', f }, f, now()); }
    if (d.rm) { const f = +d.f, m = Math.floor((now() - R.d[f][0]) / 60000) - +d.rm; return m < 0 || m > 119 ? 0 : op({ t: 'ck', f, m }, f, now() - m * 60000); }
    if (d.ru) return op({ t: 'undo', i: +d.ru });
    if (d.rgo) { M.v = 'm'; sel = +d.rgo; keepM(); draw(); const m = el.querySelector('.rmap'); if (m) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if (d.rs) { const f = +d.rs; sel = sel === f && !b.classList.contains('mb') ? 0 : f; hold = Math.max(hold, Date.now() + 3000); draw(); at(sel); return; }
    if (d.rx != null) { sel = 0; draw(); return at(0); }
    if (d.rv) { M.v = d.rv; keepM(); return draw(); }
    if (d.ro) { M.o = d.ro; keepM(); hold = 0; mv = 0; ord = []; return draw(); }
    if (d.red != null) { ed = 1; draw(); const i = el.querySelector('[data-ri="nm"]'); if (i) { i.focus(); i.select(); } return; }
    if (d.rc) return copy(d.rc === 'link' ? link(R.r) : d.rc === 'chat' ? chat(calc()) : `에우레카 ${Z().short} 같이 체크해요 ${link(R.r)}${w && pass ? ' 비밀번호 ' + pass : ''}`, b);
  }
  function input(e) {
    const i = e.target, k = i.dataset && i.dataset.ri; if (!k) return; e.stopPropagation(); if (e.isComposing && k !== 'n' && k !== 'nm') return;
    if (k === 'p' || k === 'q' || k === 'pw') { const v = i.value.replace(/\D/g, '').slice(0, 4); if (v !== i.value) i.value = v; if (k === 'pw') return; F[k] = v; draw(); }
    else if (k === 'c') { const v = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (v !== i.value) i.value = v; F.c = v; draw(); }
    else if (k === 'm') { F.m = +i.value; draw(); }
    else if (k === 'n') { M.n = i.value.trim().slice(0, 8); keepM(); }
  }
  function submit(e) {
    e.preventDefault(); e.stopPropagation(); const k = e.target.dataset.rf;
    if (k === 'mk') { if (F.p.length === 4) make(); }
    else if (k === 'jn') { if (F.c.length === 5) join(F.c, F.q); }
    else if (k === 'pw') { const v = e.target.querySelector('input').value; if (v.length !== 4) { pwMsg = '숫자 네 자리를 넣어 주세요.'; return draw(); } pwMsg = ''; pass = v; hi(); }
    else if (k === 'nm') { M.n = e.target.querySelector('input').value.trim().slice(0, 8); keepM(); ed = 0; hi(); draw(); }
  }
  // 내가 보고 있는 줄을 다른 사람에게 (마우스를 올린 줄 · 폰은 누른 줄 · 25초 가만히 있으면 끔)
  function at(f) { clearTimeout(focT); const go = () => { if (sent !== f && on && rt && rt.send({ t: 'at', f })) sent = f; }; f ? go() : (focT = setTimeout(go, 700)); if (f) focT = setTimeout(() => { foc = 0; at(0); }, 25000); }
  function move(e) { if (e.pointerType !== 'mouse') return; const r = e.target.closest('.rr,.pn'), f = r ? +(r.dataset.f || r.dataset.rs) : 0; if (e.target.closest('.rl')) mv = Date.now(); if (f !== foc) { foc = f; clearTimeout(focT); focT = setTimeout(() => at(f || sel), 160); } }
  function out() { foc = 0; mv = 0; at(sel); }
  const zoomed = () => { if (ph === 'in' && M.v === 'm') { clearTimeout(zoomed.t); zoomed.t = setTimeout(draw, 60); } };
  function mount(e, c) {
    C = c; if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    if (el !== e) { el = e; lastV = ''; rows.clear(); el.addEventListener('click', click); el.addEventListener('input', input); el.addEventListener('submit', submit); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); el.addEventListener('jampz', zoomed); }
    clearInterval(tm); tm = setInterval(() => { if (!document.hidden && ph === 'in') draw(); }, 2000); addEventListener('resize', zoomed);
    const g = window.JamEuGo; window.JamEuGo = ''; const s = ls(K1);
    if (g && !(s && s.r === g)) { if (ph !== 'in' || R.r !== g) return join(g, ''); }
    if (ph === 'out' && !msg && s && s.r && s.end > Date.now()) return join(s.r, s.p);
    draw();
  }
  function off() { if (!el) return; clearInterval(tm); clearTimeout(focT); removeEventListener('resize', zoomed); leave(true); msg = ''; el = null; }

  const CSS = `
.jfr{--gk:#127a4b;color:var(--tx);font-size:14.5px;line-height:22px;word-break:keep-all}.jfr .nw{white-space:nowrap}.jfr .tn{font-variant-numeric:tabular-nums}.jfr h2{margin:0;font-size:20px;line-height:28px;font-weight:700;letter-spacing:-.01em}.jfr h3{margin:0 0 6px;font-size:16px;line-height:24px;font-weight:700}.jfr p{margin:0}.jfr .sb{color:var(--sub);font-size:13.5px}.jfr small{font-size:13px;line-height:19px}
.jfr button{font-family:inherit}.jfr .c{background:var(--in);border-radius:20px;padding:20px;min-width:0}
.jfr .b{all:unset;box-sizing:border-box;display:inline-block;flex:none;height:36px;line-height:36px;padding:0 15px;border-radius:12px;font-weight:650;font-size:14px;background:var(--soft);color:var(--tx);white-space:nowrap;text-align:center;cursor:pointer;transition:background .15s,transform .12s}.jfr .b:hover{background:var(--acb)}.jfr .b:active{transform:scale(.97)}.jfr .b.k{background:#5b3fd0;color:#fff}.jfr .b.k:hover{background:#4c32b8}.jfr .b.w{display:block;width:100%}.jfr .b:disabled{opacity:.45;cursor:default}
.jfr .ln{all:unset;cursor:pointer;color:var(--sub);font-size:13.5px;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.jfr .ln:hover{color:var(--tx)}.jfr :is(button,input):focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jfr .rp{display:inline-block;height:24px;line-height:24px;padding:0 9px;border-radius:8px;font-size:12.5px;font-weight:650;font-style:normal;white-space:nowrap}.jfr .rp+.rp{margin-left:4px}.jfr .rp.wx{background:#dff1ea;color:#0d6646}.jfr .rp.ng{background:#4a4390;color:#fff}
.jfr .av{display:inline-block;width:30px;height:30px;line-height:30px;border-radius:50%;text-align:center;font-size:12.5px;font-weight:700;font-style:normal;color:#fff;flex:none}.jfr .av.mo{background:var(--soft);color:var(--sub)}
.jfr .ri{border-radius:12px;display:block;object-fit:cover;flex:none}.jfr .code{font-size:27px;line-height:36px;font-weight:800;letter-spacing:.1em}
.jfr .on1{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:650;color:var(--okt);white-space:nowrap}.jfr .on1:before{content:"";width:8px;height:8px;border-radius:50%;background:#1fae6b}.jfr .on1.off{color:var(--warn)}.jfr .on1.off:before{background:var(--warn);animation:jfrb 1s infinite alternate}@keyframes jfrb{to{opacity:.25}}
.jfr .tb{display:none}.jfr .g{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}.jfr .g.m{grid-template-columns:minmax(0,min(100% - 396px,max(520px,100vh - 230px))) minmax(380px,1fr)}
.jfr .bd{font-size:14.5px;line-height:22px;margin:0;background:#17142b;color:#fff;border-radius:22px;padding:20px 22px 10px;min-width:0}.jfr .bd .sb{color:#b9b3d6}.jfr .g.m .bd{padding:18px}.jfr .bh{display:flex;align-items:center;gap:20px}.jfr .ck1{font-size:34px;line-height:40px;font-weight:700}.jfr .tt{min-width:0}.jfr .wn{margin-left:auto;display:flex;gap:24px}.jfr .wn b,.jfr .wn span{display:block}.jfr .wn b{font-size:16.5px;line-height:24px}
.jfr .bs{display:flex;gap:8px;align-items:center;margin:14px 0 12px;flex-wrap:wrap}.jfr .sg{display:flex;background:#2a2547;border-radius:12px;padding:3px}.jfr .sg button{all:unset;box-sizing:border-box;cursor:pointer;height:32px;line-height:32px;padding:0 14px;border-radius:9px;font-size:14px;font-weight:650;color:#c3bde0;white-space:nowrap}.jfr .sg button.on{background:#fff;color:#1b1730}.jfr .vo{margin-left:auto;color:#ffd37a;font-size:13.5px;font-weight:650}
.jfr .rr{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 34px;align-items:center;column-gap:14px;margin:0 -10px;padding:0 10px;border-top:1px solid #302b4d;border-radius:0;transition:background .2s}.jfr .rr.sel{background:#211c3b}.jfr .rr.lv{z-index:2;background:#211c3b;border-radius:10px;border-top-color:transparent;box-shadow:0 0 0 2px var(--u)}
.jfr .tg{position:absolute;z-index:4;left:-2px;top:-13px;height:20px;line-height:20px;padding:0 8px;border-radius:6px 6px 6px 0;background:var(--u);color:#fff;font-style:normal;font-size:12px;font-weight:700;white-space:nowrap;pointer-events:none}
.jfr .rb{all:unset;cursor:pointer;box-sizing:border-box;display:grid;grid-template-columns:70px 44px minmax(150px,1.25fr) minmax(116px,1fr) 104px minmax(128px,1fr);gap:14px;align-items:center;padding:9px 0;min-width:0}.jfr .rr b,.jfr .rr small{display:block}.jfr .rr b{line-height:22px;font-weight:650}.jfr .rr small{color:#b9b3d6}.jfr .rr .tm{font-size:21px;font-weight:700;color:#ffd37a}.jfr .rr .wy{text-align:right}.jfr .rr.go :is(.tm,.wy b){color:#7be8ae}.jfr .rr.no{opacity:.5}.jfr .rb>*{min-width:0}.jfr .nm b{overflow:hidden;text-overflow:ellipsis}
.jfr .rk{all:unset;box-sizing:border-box;cursor:pointer;width:32px;height:32px;border-radius:10px;border:2px solid #8f88b4;display:block;flex:none;position:relative;transition:transform .12s,background .15s}.jfr .rk:after{content:"";position:absolute;inset:-8px}.jfr .rk:hover{border-color:#fff;background:#ffffff1f}.jfr .rk:active{transform:scale(.9)}.jfr .rk.on{background:var(--u);border-color:var(--u)}.jfr .rk svg{display:block;width:100%;height:100%}.jfr .rk path{fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:18;animation:jfrc .28s ease-out}@keyframes jfrc{from{stroke-dashoffset:18}}
.jfr .dt{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;padding:4px 0 14px 84px}.jfr .dq{display:flex;gap:12px;align-items:center}.jfr .dq :is(b,small){display:block}.jfr .dq div>span{display:flex;flex-wrap:wrap;gap:0 10px;font-size:13.5px;color:#cfc9ea}.jfr .df{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:13.5px}.jfr .df>span{margin-right:4px}.jfr .rm{all:unset;box-sizing:border-box;cursor:pointer;height:32px;line-height:32px;padding:0 11px;border-radius:9px;background:#383158;color:#fff;font-size:13.5px;font-weight:650;white-space:nowrap}.jfr .rm:hover{background:#4a4274}.jfr .rm:disabled{opacity:.4;cursor:default}.jfr .rm.go{margin-left:auto}
.jfr .sd{display:grid;gap:14px;min-width:0}.jfr .rh,.jfr .cr,.jfr .ft{display:flex;align-items:center;justify-content:space-between;gap:10px}.jfr .cr{margin-top:8px;min-height:36px}.jfr .ps{margin:12px 0 10px;max-height:240px;overflow:auto}.jfr .pr{display:flex;align-items:center;gap:10px;padding:5px 0}.jfr .pr>.sb{margin-left:auto}.jfr .pr b{overflow:hidden;text-overflow:ellipsis}.jfr .pr input{flex:1;min-width:0}.jfr .ft{border-top:1px solid var(--ln);padding-top:12px}
.jfr .ct{background:var(--soft);border-radius:12px;padding:12px 14px;font-size:14px;margin:4px 0 12px;user-select:text}.jfr .lg{display:flex;gap:11px;align-items:center;padding:8px 0}.jfr .lg>div{min-width:0}.jfr .lg b,.jfr .lg div>.sb{display:block;overflow:hidden;text-overflow:ellipsis}.jfr .lg .b{margin-left:auto;height:32px;line-height:32px;padding:0 12px;font-size:13.5px}
.jfr :is(.in,.nr input,.pf input,.pr input){all:unset;box-sizing:border-box;height:46px;line-height:46px;border-radius:12px;background:var(--soft);padding:0 16px;font-size:16px;color:var(--tx);cursor:text}.jfr ::placeholder{color:var(--sub);opacity:.75}.jfr .pf{margin-top:12px}.jfr .pf label{font-size:13.5px;color:var(--sub)}.jfr .pf div{display:flex;gap:8px;margin-top:6px}.jfr .pf div input,.jfr .pr.pr input{height:36px;line-height:36px;padding:0 12px;flex:1;min-width:0;font-size:15px}.jfr .er{color:var(--bad);font-size:13.5px;margin-top:6px}
.jfr .rmap{position:relative;width:100%;aspect-ratio:1/1;border-radius:16px;overflow:hidden;background:#cfc6b0}.jfr .rmap .ml,.jfr .pc0{position:absolute;inset:0}.jfr .mi{position:absolute}.jfr .mi>img{position:absolute;inset:0;width:100%;height:100%}
.jfr .pn{all:unset;cursor:pointer;position:absolute;transform:translate(-50%,-50%);width:var(--s);height:var(--s)}.jfr .rg{display:block;width:100%;height:100%;box-sizing:border-box;border-radius:50%;padding:max(3px,calc(var(--s) * .085));background:conic-gradient(var(--c) var(--p),#ffffffdb 0);box-shadow:0 3px 10px #2b1e0566}.jfr .rg img{width:100%;height:100%;border-radius:50%}.jfr .pn:not(.go) img{filter:saturate(.55)}.jfr .pn.go{z-index:2}.jfr .pn.sel{z-index:3}.jfr .pn.sel .rg{box-shadow:0 0 0 4px #6d4fe0,0 3px 10px #2b1e0566}
.jfr .pn b{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);height:21px;line-height:21px;padding:0 7px;border-radius:7px;background:#221c3c;color:#fff;font-size:12.5px;font-weight:700;white-space:nowrap}.jfr .pn.go b{background:var(--gk)}.jfr .pn .tg{left:70%;top:-8px;z-index:5}.jfr .pn.rt .tg{left:auto;right:70%;border-radius:6px 6px 0 6px}.jfr .pn:has(.tg){z-index:4}.jfr .pn:has(.tg) .rg{box-shadow:0 0 0 3px var(--u),0 3px 10px #2b1e0566}
.jfr .pl0{position:absolute;width:0;height:0;pointer-events:none}.jfr .pl0:before{content:"";position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#221c3c;box-shadow:0 0 0 1.5px #fff}.jfr .pl0 i{position:absolute;left:0;top:-1px;height:2px;background:#221c3c;transform-origin:0 1px;box-shadow:0 0 0 .5px #ffffffb0}
.jfr .ta{position:absolute;transform:translate(-50%,-50%);min-width:46px;aspect-ratio:1/1;border-radius:50%;box-sizing:border-box;background:#6d4fe033;border:2.5px dashed #6d4fe0;box-shadow:0 0 0 2px #ffffffbf;pointer-events:none;z-index:4}.jfr .ta.dn b{top:auto;bottom:-11px}.jfr .ta b{position:absolute;left:50%;top:-11px;transform:translateX(-50%);height:20px;line-height:20px;padding:0 7px;border-radius:7px;background:#6d4fe0;color:#fff;font-size:12px;font-weight:700}
.jfr .wb{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0 0;color:#cfc9ea}.jfr .wb div{padding:4px 11px;border-radius:9px;font-size:13px;line-height:18px}.jfr .wb :is(b,span){display:block}.jfr .wb .on{background:#383158;color:#fff}
.jfr .mc{position:relative;display:flex;gap:12px;align-items:center;padding:9px 0}.jfr .mc+.mc{border-top:1px solid var(--ln)}.jfr .mc.lv{margin:0 -10px;padding:9px 10px;border-radius:10px;border-top-color:transparent;box-shadow:0 0 0 2px var(--u)}.jfr .mb{all:unset;cursor:pointer;flex:1;min-width:0;display:flex;gap:12px;align-items:center}.jfr .mc :is(b,small){display:block}.jfr .mc small{color:var(--sub);overflow:hidden;text-overflow:ellipsis}.jfr .mc .nm{min-width:0;flex:1}.jfr .mc .wy{text-align:right;flex:none}.jfr .mc .wy b{font-size:16px}.jfr .mc.go .wy b{color:var(--okt)}.jfr .mc .rk{border-color:#b9b2d2}.jfr .mc .rk:not(.on):hover{border-color:var(--ac);background:var(--acb)}.jfr .mc .rk.on{border-color:var(--u)}
.jfr .sl{position:relative;padding-top:14px;box-shadow:inset 0 0 0 2px var(--ac)}.jfr .sl .mc{padding-right:34px}.jfr .sl .x{all:unset;cursor:pointer;position:absolute;right:12px;top:12px;width:28px;height:28px;border-radius:9px;z-index:3}.jfr .sl .x:hover{background:var(--soft)}.jfr .x svg{display:block;width:100%;height:100%;padding:6px;box-sizing:border-box;fill:none;stroke:var(--sub);stroke-width:2;stroke-linecap:round}.jfr .dcn:not(:empty){margin:2px 0 8px}.jfr .sl .dt{padding:8px 0 0;border-top:1px solid var(--ln)}.jfr .sl .dq div>span,.jfr .sl .dq small{color:var(--sub)}.jfr .sl .rm{background:var(--soft);color:var(--tx)}.jfr .sl .rm:hover{background:var(--acb)}
.jfr .ms{margin-bottom:14px;background:var(--warnb);color:var(--warn);font-weight:650;padding:14px 20px}.jfr .nr{display:flex;align-items:center;gap:20px;margin-bottom:14px;padding:14px 20px}.jfr .nr label{flex:1}.jfr .nr :is(b,.sb){display:block}.jfr .nr.nr input{width:220px}.jfr .eg{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch}.jfr .eg .c{padding:26px;display:flex;flex-direction:column}
.jfr .lb{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:20px 0 8px;font-weight:650}.jfr .lb span{color:var(--sub);font-size:13.5px;font-weight:500}.jfr .lb b{white-space:nowrap;font-weight:650}.jfr .zs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.jfr .zs button{all:unset;cursor:pointer;height:44px;line-height:44px;text-align:center;border-radius:12px;background:var(--soft);font-weight:650;white-space:nowrap}.jfr .zs .on{background:#5b3fd0;color:#fff}.jfr .big{height:50px;line-height:50px;font-size:16px;margin-top:auto}.jfr .in:has(+.big){margin-bottom:24px}.jfr .in{width:100%}.jfr .in.cd5.cd5{height:76px;line-height:76px;margin-top:18px;text-align:center;font-size:34px;font-weight:800;letter-spacing:.22em;padding-left:calc(16px + .22em);text-transform:uppercase}.jfr .cd5::placeholder{opacity:.28}
.jfr .rg0{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0 0 4px;background:none;cursor:pointer}.jfr .rg0::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#5b3fd0 var(--v),var(--soft) 0)}.jfr .rg0::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#5b3fd0 var(--v),var(--soft) 0)}.jfr .rg0::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;margin-top:-8px;border-radius:50%;background:#fff;border:3px solid #5b3fd0;box-sizing:border-box}.jfr .rg0::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:3px solid #5b3fd0}
.jfr .wt{display:flex;align-items:center;gap:14px}.jfr .wt .b{margin-left:auto}.jfr .sp{width:20px;height:20px;border-radius:50%;border:3px solid var(--soft);border-top-color:#5b3fd0;animation:jfrs .8s linear infinite}@keyframes jfrs{to{transform:rotate(1turn)}}
.jfr-t{position:fixed;left:50%;bottom:34px;transform:translate(-50%,16px);z-index:2147481000;max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 18px;border-radius:14px;background:#1f1a38;color:#fff;font:650 14.5px/21px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}.jfr-t.on{opacity:1;transform:translate(-50%,0)}
.jfr :is(.zs button,.big,.rp,.tg){box-sizing:border-box;padding-top:1px}.jfr .rm.rm{line-height:31px}.jfr .pn b{line-height:19px}
.jfr .sh{display:none}
@media(max-width:1180px){.jfr .rb{grid-template-columns:62px 44px minmax(140px,1.3fr) minmax(110px,1fr) minmax(120px,1fr)}.jfr .rr .cn{display:none}.jfr .wn>div:first-child{display:none}}
@media(max-width:960px){.jfr .g,.jfr .g.m{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){.jfr .tb{display:flex;align-items:center;gap:10px;margin-bottom:12px;padding:10px 14px;border-radius:18px}.jfr .tb .code{font-size:21px;line-height:28px}.jfr .avs{margin-left:auto;display:flex;align-items:center}.jfr .avs .av+.av{margin-left:-8px}.jfr .avs .av{box-shadow:0 0 0 2px var(--in)}.jfr .avs .on1{margin-left:8px}
.jfr .c{padding:16px;border-radius:18px}.jfr .bd{padding:14px 14px 6px;border-radius:18px}.jfr .g.m .bd{padding:12px}.jfr .bh{gap:12px}.jfr .ck1{font-size:27px;line-height:34px}.jfr .tt{display:none}.jfr .wn{gap:14px}.jfr .wn b{font-size:15px}.jfr .bs{margin:10px 0 8px}.jfr .sg button{padding:0 11px;font-size:13.5px}.jfr .vo{margin-left:0}
.jfr .rr{column-gap:10px;margin:0 -8px;padding:0 8px}.jfr .rb{grid-template-columns:52px 44px minmax(0,1fr) auto;gap:10px}.jfr .rr :is(.qq,.wy small){display:none}.jfr .rr .tm{font-size:17px}.jfr .rr .wy b{font-size:13.5px}.jfr .rr.go .wy,.jfr .lo{display:none}.jfr .sh{display:inline}.jfr .rr .nm small{overflow:hidden;text-overflow:ellipsis}.jfr .rr.go .nm{grid-column:3/-1}.jfr .dt{padding-left:0}.jfr .rm.go{margin-left:0}
.jfr .pn b{font-size:12px;height:18px;line-height:18px;padding:0 5px;bottom:-11px}.jfr .pn:not(.go,.sel) b{display:none}.jfr .wb{gap:4px}.jfr .wb div{padding:4px 7px;font-size:12.5px}.jfr .mc .wy small{display:none}
.jfr .eg{grid-template-columns:minmax(0,1fr);gap:12px}.jfr .eg .c{padding:18px}.jfr .nr{gap:12px;padding:12px 16px}.jfr .nr.nr input{width:130px}.jfr .zs{gap:6px}.jfr .zs button{font-size:14px}.jfr .in.cd5.cd5{height:64px;line-height:64px;font-size:28px}}
@media(prefers-reduced-motion:reduce){.jfr *{animation:none!important;transition:none!important}}
`;
  window.JamFieldRoom = { mount, off };
})();
