/* link.js — 화면마다 고유 주소 + 오른쪽 위 「링크 복사」
 *   주소 = #게시판/탭/항목 (예: #quest/tribe/12 · #notes/공략 · #gath/ocean · #find/5057)
 *   window.JamLink = { init(hub), start(해시, 새로고침), back(), place(오른쪽), url(), hold(S, 값), mask(S, 저장할 것) }
 *   - 열기: 주소 → JamHub.open 과 같은 약속(window.JamOpenAt + 'jam:openat'). 권한은 아이콘을 눌렀을 때와 같은 검사(hub.js enter → pass)
 *   - 보는 곳: 화면마다 내보낸 at() = [탭, 항목 …] (null = 그 화면이 주소를 스스로 맡음 · 에우레카 레이더 방)
 *   - 여기에 없는 # 주소(#eu= · #radar · #fb= · #survey · #gear=)와 ? 뒤는 읽지도 고치지도 복사하지도 않음 (레이더 방만 방 주소 그대로)
 *   - 공격대(review) 안쪽 주소와 방문 기록은 review.js 의 「세부 화면마다 주소」가 맡음 · 연말 앨범은 게시판 주소까지만
 *   - 링크로 와서 고른 직업 · 레벨은 저장에 안 남김: 화면이 저장할 때 mask() 를 지나감 */
(() => {
  if (window.JamLink) return;
  const M = { quest: 'JamQuest', gear: 'JamGear', field: 'JamField', gath: 'JamGath', mob: 'JamMob', book: 'JamBook', ach: 'JamAch', sub: 'JamSub', hw: 'JamHw', etc: 'JamEtc', market: 'JamMarket', find: 'JamWiki', craft: 'JamCraftHelp' };
  // 탭 → 권한 칸 ('' = 따로 없음)
  const T = {
    quest: { relic: 'quest.relic', tool: 'quest.tool', ult: 'quest.ult', jobgear: 'quest.jobgear', bq: 'quest.bq', unlock: 'quest.unlock', msq: 'quest.msq', tribe: 'quest.tribe', aether: 'quest.aether', dol: 'quest.dol' },
    gear: { guide: '', bis: '', calc: 'gear.calc', cmp: '', lect: '' },
    field: { dd: 'field.dd', eureka: 'field.eureka', bz: 'field.bz', cr: 'field.cr' },
    gath: { now: 'gath.timed', all: 'gath.timed', fav: 'gath.timed', log: 'gath.fish', crystal: 'gath.crystal', dmc: 'gath.dmc', ocean: 'gath.ocean', intu: 'gath.intu' },
    mob: { find: 'mob.find', ab: 'mob.find', s: 'mob.hunt', fate: 'mob.zone' },
    book: { sslog: 'book.sslog', hunt: 'book.hunt', craft: 'book.craft', gather: 'book.gather', coll: 'book.coll', card: 'book.card' },
    craft: { desy: 'gath.desy' },
    sub: { sea: '', route: 'sub.route', price: '', make: 'sub.make' },
    hw: { mine: '', pick: '', fc: 'hw.fc' },
    etc: { macro: 'etc.macro', dye: 'etc.dye', tmap: 'tmap', wx: 'gath.wx', phr: 'etc.phr', spot: 'etc.spot', look: 'etc.look' },
    market: { price: 'market.price', craft: 'market.craft', gather: 'market.gather', exchange: 'market.exchange', track: 'market.track', cart: 'market.favcart', fav: 'market.favcart', fc: 'market.fc', set: 'market.set' }
  };
  const KEYS = ['find', 'notes', 'review', 'market', 'gath', 'craft', 'ach', 'book', 'mob', 'sub', 'quest', 'gear', 'field', 'hw', 'etc', 'album'], EU = ['anemos', 'pagos', 'pyros', 'hydatos'];
  const isEu = h => /^#(eu=[a-z0-9]{5}(-\d{4})?|radar)$/i.test(h);
  const num = v => /^\d{1,8}$/.test(v || '') ? +v : 0, key = v => /^[\w-]{1,40}$/.test(v || '') ? v : '', own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const okTab = p => { const A = window.JamAuth; return !p || !A || !A.active || !A.ready && !A.can || A.can(p) !== 'h'; };

  // #게시판/탭/항목 → { k, seg } (아는 게시판이 아니면 null)
  function parse(h) {
    let a; try { a = String(h || '').slice(1).split('/').slice(0, 5).map(x => decodeURIComponent(x).slice(0, 60)); } catch (e) { a = String(h || '').slice(1).split('/').slice(0, 1); }
    if (h[0] !== '#' || !KEYS.includes(a[0])) return null; while (a.length > 1 && !a[a.length - 1]) a.pop();
    return { k: a[0], seg: a.slice(1) };
  }
  // 주소 조각 → JamHub.open 에 넘길 것 · 모르는 탭 · 못 보는 탭이면 null (= 게시판만 엶)
  function opt(k, s) {
    const a = s[0], b = s[1], c = s[2];
    if (k === 'notes') return key(a) ? { raid: a } : null;
    if (k === 'find') return num(a) ? { item: num(a) } : a === 'q' && b ? { q: b } : null;
    if (k === 'ach') return num(a) ? { id: num(a) } : null;
    if (!T[k] || !own(T[k], a || '') || !okTab(T[k][a])) return null;
    const o = { tab: a };
    if (k === 'market') return { go: a };
    if (k === 'quest') {
      if (a === 'relic' || a === 'tool') o.ser = key(b); else if (a === 'ult') o.ult = key(b); else if (a === 'jobgear') o.job = key(b);
      else if (a === 'bq') o.q = num(b); else if (a === 'msq') o.ch = num(b);
      else if (a === 'unlock') { if (/^q\d{1,8}$/.test(b || '')) o.q = +b.slice(1); else o.duty = num(b); }
      else if (a === 'aether') o.zone = num(b);
      else if (a === 'tribe') { if (b === 'rw') o.rw = 1; else o.tribe = num(b); }
      else if (a === 'dol') { const l = /^(\d{1,3})-(\d{1,3})$/.exec(c || ''); if (/^\d{1,2}(\.\d{1,2}){0,10}$/.test(b || '') && l) { o.js = b.split('.').map(Number); o.a = +l[1]; o.b = +l[2]; } }
    } else if (k === 'gear') { if (key(b)) o.job = b; if (key(c)) o.sub = c; }
    else if (k === 'field') {
      if (a === 'dd') { if (['potd', 'hoh', 'eo', 'pt'].includes(b)) o.dd = b; if (num(c)) o.floor = Math.min(200, num(c)); }
      else if (a === 'eureka') { const z = EU.indexOf(b); if (z >= 0) { o.z = z; o.fate = num(c); } else if (b === 'arm') o.arm = 1; else if (b === 'box') o.box = 1; else if (b === 'logos') o.lgo = 1; }
      else if (b === 'box') o.box = 1; else { const m = /^([cfm])(\d{1,5})$/.exec(c || ''); if (b) o.z = b === '2' ? 1 : 0; if (m) { o.kind = m[1]; o.id = +m[2]; } }
    } else if (k === 'gath') { const n = num(b); if (n) { if (a === 'intu') o.fish = n; else if (n >= 2000000) { o.tab = 'all'; o.item = n - 2000000; } else o.id = n; } }
    else if (k === 'mob') { if (a === 'find' && num(b)) o.mob = num(b); else if (a === 's' && num(b)) o.mob = num(b); else if ((a === 'ab' || a === 'fate') && key(b)) { o.zone = num(b) || b; if (num(c)) o.fate = num(c); } }
    else if (k === 'book') { if (a === 'coll') { const t = { mount: 'm', minion: 'c', orch: 'o' }; if (b && own(t, b)) { o.t = t[b]; if (num(c)) o.id = num(c); } } else if (a === 'sslog' || a === 'card') { if (num(b)) o.id = num(b); } }
    else if (k === 'craft') { const j = ['CRP', 'BSM', 'ARM', 'GSM', 'LTW', 'WVR', 'ALC', 'CUL'].indexOf(b); if (j >= 0) o.job = j; else if (b === 'rank' || b === 'dic') o.sub = b; else if ((b === 'd' || b === 'g') && num(c)) { o.it = num(c); o.get = b === 'g'; } }
    else if (k === 'sub') { if (a === 'sea' && num(b)) o.pt = num(b); }
    else if (k === 'etc') { if ((a === 'spot' || a === 'look') && key(b)) o.id = b; else if (a === 'wx') o.zone = num(b); }
    return o;
  }

  let hub = null, aim = null, btn = null, tst = null, tT = 0;
  // 지금 보는 곳 [탭, 항목 …] · null = 아직 안 그려졌거나 그 화면이 주소를 스스로 맡음
  function at(k) {
    if (k === 'notes') return window.JAM_VIEW ? [window.JAM_VIEW] : [];
    if (k === 'review') return window.JamReview && window.JamReview.at ? window.JamReview.at() : null;
    if (!M[k]) return []; const m = window[M[k]]; if (!m || !m.at) return null;
    try { const a = m.at(); return a && a.filter(x => x || x === 0).map(String); } catch (e) { return null; }
  }
  const hash = (k, a) => '#' + [k].concat(a || []).map(encodeURIComponent).join('/');
  const reach = a => a && aim.seg.every((x, i) => a[i] === x);
  function sync() {
    const k = hub && hub.cur(), st = history.state || {}; if (!k || k === 'hub' || !KEYS.includes(k) || st.rv || st.jh !== k) return;
    const h = location.hash; if (h && !parse(h)) return; // 다른 곳이 맡은 주소는 그대로 둠
    const a = at(k); if (!a) return;
    if (aim) { if (aim.k === k && !reach(a) && Date.now() < aim.t) return; aim = null; }
    const n = hash(k, a); if (n !== h) try { history.replaceState(history.state, '', location.pathname + location.search + n); } catch (e) {}
  }
  const TM = [0, 0, 0, 0]; const soon = () => [60, 400, 1500, 4000].forEach((t, i) => { clearTimeout(TM[i]); TM[i] = setTimeout(sync, t); });
  const off = () => { if (window.JamEuIn) window.JamEuIn(); };
  // 주소가 가리키는 곳 열기 · np: hub.js 의 noPush
  function open(p, np) {
    if (p.k === 'review') { if (hub.cur() === 'review' && window.JamReview && window.JamReview.isOpen()) { window.JamReview.to(p.seg, np !== 2); return true; } window.JamReviewGo = { s: p.seg, t: Date.now() }; const ok = hub.enter('review', null, np); if (!ok) window.JamReviewGo = null; return ok; }
    const o = opt(p.k, p.seg); if (o) o.ln = 1;
    const n = o ? Object.keys(o).filter(x => x !== 'tab' && x !== 'ln' && (o[x] || o[x] === 0)).length : 0; // 알아들은 항목이 없으면 탭까지만 기다림
    aim = { k: p.k, seg: !o ? [] : n ? p.seg : p.seg.slice(0, 1), t: Date.now() + (p.k === 'notes' ? 11000 : 5000) };
    const ok = hub.enter(p.k, o && o.tab && Object.keys(o).length === 2 && p.k === 'etc' ? { tab: o.tab } : o, np); if (!ok) aim = null; else { soon(); setTimeout(sync, aim.t - Date.now() + 60); }
    return ok;
  }
  // 이 주소로 새로 옴 (stay = 새로고침: 방문 기록은 그대로)
  function start(h, stay) {
    const p = parse(h); if (!p) return off();
    if (stay && p.k === 'find' && (history.state || {}).wk) p.seg = [];
    if (!open(p, stay ? 2 : 0)) { // 못 들어감: 안내는 hub.js 가 띄움 · 입구로 · 손님이면 로그인한 뒤 이어서 열리게 주소를 남김
      const A = window.JamAuth; try { history.replaceState({ jh: 'hub' }, '', location.pathname + location.search + (A && A.active && !A.ready ? hash(p.k, p.seg) : '')); } catch (e) {}
      off(); document.documentElement.classList.remove('eu-go'); return;
    }
    // 그 화면이 그려지면 「여는 중」 덮개를 걷음 (늦으면 4초 · 그 항목이 없으면 게시판이 뜬 뒤 1.2초)
    const t0 = Date.now(); let t1 = 0; const iv = setInterval(() => {
      const c = hub.cur(), a = c === p.k ? at(p.k) : null, now = Date.now(); if (a && !t1) t1 = now; sync();
      if (c === p.k && !M[p.k] && p.k !== 'notes' ? now - t0 < 250 : !(a && (!aim || reach(a))) && !(t1 && now - t1 > 1200 && p.k !== 'notes') && now - t0 < 4000) return;
      clearInterval(iv); requestAnimationFrame(() => requestAnimationFrame(off)); setTimeout(off, 300);
    }, 60);
  }
  // 앞뒤로 가기로 돌아옴: 주소에 적힌 탭 · 항목을 다시 엶
  function back() {
    const p = parse(location.hash), k = hub.cur(); if (!p || p.k !== k || !p.seg.length) return soon();
    const a = at(k); if (a && p.seg.length === a.length && p.seg.every((x, i) => x === a[i])) return soon(); if (k !== 'review' && k !== 'album') open(p, 2);
  }
  // 주소창에 직접 침 · 링크를 누름 (앞뒤로 가기는 기록에 게시판이 적혀 있어 hub.js 가 받음)
  addEventListener('hashchange', () => {
    const p = parse(location.hash), st = history.state || {}; if (!hub || !p || st.jh || st.rv) return; const was = hub.cur(), same = was === p.k;
    if (same) try { history.replaceState({ jh: p.k }, '', location.href); } catch (e) {}
    if (!open(p, same ? 2 : 1)) { try { history.replaceState({ jh: was }, '', location.pathname + location.search); } catch (e) {} soon(); }
  });

  /* ---------- 저장 지키기 ---------- */
  const HD = new WeakMap(), pl = v => v instanceof Set ? [...v] : v, eq = (a, b) => JSON.stringify(Array.isArray(a) ? a.slice().sort() : a) === JSON.stringify(Array.isArray(b) ? b.slice().sort() : b);
  // 링크로 잠깐 고르는 값: 원래 값을 기억해 둠 (S 를 바꾸기 직전에 부름)
  function hold(S, v) { const h = HD.get(S) || {}; for (const k in v) { if (h[k]) h[k].v = v[k]; else if (!eq(pl(S[k]), v[k])) h[k] = { was: pl(S[k]), v: v[k] }; } HD.set(S, h); }
  // 저장할 것에서 링크 값을 원래 값으로 되돌림 · 사용자가 직접 다른 것을 고르면 그때부터는 그대로 저장
  function mask(S, out) { out = out || S; const h = S && HD.get(S); if (!h) return out; const r = Object.assign({}, out); for (const k in h) { if (eq(pl(out[k]), h[k].v)) { if (h[k].was === undefined) delete r[k]; else r[k] = h[k].was; } else if (!eq(pl(out[k]), h[k].was)) delete h[k]; } return r; }

  /* ---------- 링크 복사 ---------- */
  function url() {
    const k = hub ? hub.cur() : 'hub', b = location.origin + location.pathname.replace(/index\.html$/, ''); if (!KEYS.includes(k)) return b;
    const a = at(k); if (!a && k === 'field' && isEu(location.hash)) return b + location.hash; // 레이더 방 = 원래 쓰던 초대 주소
    return b + hash(k, a || []);
  }
  function toast(t) {
    if (!tst) { tst = document.createElement('div'); tst.className = 'jlk-t'; tst.setAttribute('role', 'status'); } (btn && btn.parentNode || document.body).appendChild(tst);
    tst.textContent = t; tst.offsetWidth; tst.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tst.classList.remove('on'), 1800);
  }
  function old(u) { const e = document.createElement('textarea'); e.value = u; e.readOnly = true; e.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; btn.parentNode.appendChild(e); e.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} e.remove(); btn.focus({ preventScroll: true }); return ok; }
  function copy() {
    sync(); const u = url(), done = ok => toast(ok ? '링크를 복사했어요' : '복사하지 못했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(() => done(true), () => done(old(u))); else done(old(u));
  }
  function build() {
    const s = document.createElement('style'); s.id = 'jlk-css'; s.textContent = `
.jlk-b{position:fixed;top:14px;z-index:70;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.62);color:#2b2550;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,.18)}
.jlk-b svg{display:block;width:18px;height:18px;flex:none}.jlk-b:hover{background:rgba(255,255,255,.85)}.jlk-b:active{transform:scale(.94)}.jlk-b:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}@media(prefers-color-scheme:dark){.jlk-b{background:rgba(31,29,40,.7);border-color:#3a3650;color:#eceaf3}.jlk-b:hover{background:rgba(42,39,52,.9)}}
body:has(.jal:not([hidden])) .jlk-b,body:has(.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt) .jlk-b{display:none!important}body:has(dialog.rv[open]) .jlk-b{top:12px!important;right:calc(clamp(12px,2vw,24px) + 220px)!important;width:36px;height:36px}body:has(dialog.rv[open]) .jlk-b.np{right:calc(clamp(12px,2vw,24px) + 176px)!important}
.jlk-t{position:fixed;left:50%;bottom:24px;z-index:73;transform:translate(-50%,12px);opacity:0;pointer-events:none;box-sizing:border-box;height:42px;line-height:42px;padding:0 18px;border-radius:14px;background:#2b2550;color:#fff;font:700 14px/42px "Pretendard Variable",Pretendard,system-ui,sans-serif;white-space:nowrap;word-break:keep-all;box-shadow:0 8px 24px rgba(0,0,0,.3);transition:opacity .25s ease,transform .25s ease}.jlk-t.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:560px){.jlk-b.hb{display:none}}@media(max-width:357px){.jlk-b{display:none}}@media(max-width:475px){body:has(dialog.rv[open]) .jnav.jnav .cn{display:none}}@media(max-width:407px){body:has(dialog.rv[open]) .jnav.jnav .cv{display:none}}@media(max-width:388px){body:has(dialog.rv[open]) .jlk-b{display:none}} /* 폰: 입구는 시계와 겹쳐 감춤(입구 주소는 늘 같음) · 아주 좁은 폰은 자리가 없음 */
@media(prefers-reduced-motion:reduce){.jlk-t{transition:none}}
`; document.head.appendChild(s);
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'jlk-b'; btn.title = '링크 복사'; btn.setAttribute('aria-label', '지금 보는 화면의 링크 복사');
    btn.innerHTML = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.6 10.4a3.2 3.2 0 0 0 4.6 0l2.6-2.6a3.25 3.25 0 0 0-4.6-4.6l-.9.9"/><path d="M10.4 7.6a3.2 3.2 0 0 0-4.6 0L3.200 10.200a3.250 3.250 0 0 0 4.600 4.600l.9-.9"/></svg>';
    btn.addEventListener('click', copy); document.body.appendChild(btn);
  }
  function init(h) {
    if (hub) return; hub = h; build();
    ['jam:page', 'jam:openat', 'jam:view', 'jam:where', 'jam:auth', 'jam:review-close', 'popstate', 'click', 'change'].forEach(e => addEventListener(e, soon, true));
    addEventListener('input', soon, true); addEventListener('keyup', e => { if (/^(Escape|Enter|Arrow)/.test(e.key || '')) soon(); }, true);
    const go = e => { if (e.isTrusted) aim = null; }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); soon(); // 사용자가 움직이면 가려던 곳은 잊음
  }
  function place(right, np) { if (btn) { btn.style.right = right + 'px'; btn.classList.toggle('np', !!np); btn.classList.toggle('hb', !hub || hub.cur() === 'hub'); } }
  /* ---------- 즐겨찾기(fav.js)가 쓰는 것 ---------- */
  // 지금 화면의 주소 ('' = 입구 · 아직 안 그려짐) · 레이더 방은 방 코드 없이 #radar
  const here = () => { const k = hub ? hub.cur() : 'hub'; if (!KEYS.includes(k)) return ''; const a = at(k); return a ? hash(k, a) : k === 'field' && isEu(location.hash) ? '#radar' : ''; };
  const ok = h => { if (h === '#radar') return hub.can('field') && okTab('field.eureka'); const p = parse(h); return !!p && hub.can(p.k) && (!T[p.k] || !p.seg[0] || !own(T[p.k], p.seg[0]) || okTab(T[p.k][p.seg[0]])); };
  // 주소창에 친 것과 같은 길로 엶
  const goto = h => { if (h === here()) return; if (h !== '#radar' && !parse(h)) return; if (h === '#notes' && hub.cur() === 'notes' && window.JAM_VIEW) { const b = document.querySelector('.jk-back'); if (b) { b.click(); return; } } if (location.hash === h) { const p = parse(h); if (p) open(p, 0); return; } location.hash = h; };
  window.JamLink = { init, start, back, place, url, hold, mask, copy, here, ok, goto, hub: () => !hub || hub.cur() === 'hub' };
})();
