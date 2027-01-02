/* quest-aether.js — 🍃 풍맥 (퀘스트 → 풍맥 탭) : 큰 지도 + 도는 순서 목록
 *   window.JamAether.mount(el) / unmount() · at() → [지역 번호] · name() — quest.js 가 탭을 처음 누를 때 이 파일을 받아 부름 · 권한 quest.aether
 *   자료 data/quest/aether.json (tools/aether-build.py — 좌표 · 이름 · 여는 조건은 한섭 게임 데이터, 자리 도움말은 tools/data/aether-tips.json)
 *     A { t 신생 안내 } · X [[확장팩, [{ k 지역, n 이름, m 지도, s 배율, ae [[에테라이트, x, y, 타는 도시]], c [[샘 번호, x, y, 높이, 가까운 곳, 도움말, [먼저 할 메인 퀘스트]]] (도는 순서), rt [[ae 칸, 샘 수]],
 *       q [{ i, n, t m 메인 · s 잡퀘, l 레벨, w 주는 사람, x, y, p 다른 지도면 그 이름, u 열어 주는 메인 퀘스트 [번호, 이름, 레벨], h 그 전에 할 잡퀘 [[번호, 이름]] }] }]]]
 *     도는 순서는 직선 거리로 가장 짧은 길 (높이 · 막힌 길은 모름)
 *   저장: localStorage 'jamkeon.quest.aether' = [찾은 샘 · 끝낸 퀘스트 번호] · 로그인하면 계정에도 (book.js 의 JamBookSync · 묶음 fm · 권한 book.sync) · 워커가 옛것이면 이 브라우저에만
 *   바로 가기: JamOpenAt = { k: 'quest', tab: 'aether', zone: 지역 번호 } · 주소 #quest/aether/<지역 번호>
 *   지도는 mapzoom.js (휠 · 끌기 · 두 손가락) */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const KEY = 'jamkeon.quest.aether', VK = 'jamkeon.quest.aether.v', XS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; }, MAPU = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const I = { ae: 60453, as: 60430, m: 71201, s: 71221 }, SMALL = () => innerWidth <= 760;
  const short = n => n.replace(/\(.*$/, '').trim(), pc = (z, v) => (v - 1) * (z.s / 100) / 41 * 100, xyT = (a, b) => `${a.toFixed(1)}, ${b.toFixed(1)}`;
  let D = null, dP = null, root = null, SY = null, F = new Set(), zT = 0, clr = 0;
  const S = { x: 5, z: {}, hide: false, sg: 'c' }; // x 확장팩 · z 확장팩마다 고른 지역 · hide 찾은 것 숨기기 · sg 폰에서 보는 쪽
  const Z = () => { const A = S.x ? D.X[S.x - 1][1] : []; return A.find(z => z.k === S.z[S.x]) || A[0] || null; };
  const $ = s => root.querySelector(s), ids = z => z.c.map(c => c[0]).concat(z.q.map(q => q.i)), got = L => L.reduce((n, i) => n + F.has(i), 0);

  function load() { return dP || (dP = fetch('./data/quest/aether.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => D = j, e => { dP = null; throw e; })); }
  function read() {
    try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); F = new Set(Array.isArray(a) ? a.filter(Number.isInteger) : []); } catch (e) { F = new Set(); }
    try { const v = JSON.parse(localStorage.getItem(VK) || 'null') || {}; if (v.x >= 0 && v.x < 6) S.x = v.x | 0; if (v.z && typeof v.z === 'object') S.z = v.z; S.hide = !!v.h; } catch (e) {}
  }
  const keep = () => { try { localStorage.setItem(VK, JSON.stringify({ x: S.x, z: S.z, h: S.hide ? 1 : 0 })); } catch (e) {} };
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify([...F])); } catch (e) {} }, save = () => { write(); if (SY) SY.save(); };

  /* ---------- 계정 저장 (book.js) ---------- */
  let bkP = null; const book = () => window.JamBookSync ? Promise.resolve() : bkP || (bkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = ok; s.onerror = () => { bkP = null; no(new Error('book')); }; document.head.appendChild(s); }));
  function badge() { const e = root && $('.fm-sv'); if (!e) return; const s = SY && SY.knows('fm') ? SY.state() : ''; e.textContent = s === 'ok' ? '내 계정에 저장돼요' : s === 'wt' ? '계정에 저장하는 중이에요' : '이 브라우저에만 저장돼요'; }
  function syncOn() { if (SY || !window.JamBookSync) return; SY = window.JamBookSync('aether', ['fm'], () => ({ fm: [...F] }), o => { F = new Set(o.fm || []); write(); if (root && D) { strip(); parts(); } }, badge, ['fm']); badge(); }

  /* ---------- 지도 ---------- */
  const legs = z => { let i = 0; return z.rt.map(([a, n]) => { const r = { ae: z.ae[a], c: z.c.slice(i, i + n), s: i }; i += n; return r; }); };
  const next = z => z.c.findIndex(c => !F.has(c[0]));
  function pins(z) {
    const w = ($('.fm-map') || {}).clientWidth || 700, sm = SMALL(), put = [], nx = next(z), P = (x, y) => [pc(z, x) * w / 100, pc(z, y) * w / 100];
    const at = (x, y) => `left:${pc(z, x).toFixed(2)}%;top:${pc(z, y).toFixed(2)}%`;
    let svg = '', h = '';
    legs(z).forEach(l => { const dn = l.c.every(c => F.has(c[0])); if (S.hide && dn) return; const p = [l.ae.slice(1, 3), ...l.c.map(c => [c[1], c[2]])].map(a => pc(z, a[0]).toFixed(2) + ',' + pc(z, a[1]).toFixed(2)).join(' '); svg += `<polyline class="o${dn ? ' dn' : ''}" points="${p}"/><polyline class="i${dn ? ' dn' : ''}" points="${p}"/>`; });
    z.ae.forEach(a => { const [x, y] = P(a[1], a[2]), n = short(a[0]).length * 6; put.push([x, y, sm ? 20 : 27]); if (!sm) for (let i = -1; i <= 1; i++) put.push([x + i * Math.max(0, n - 8), y + 22, 22]); }); // 이름 글자도 안 가리게
    z.c.forEach((c, i) => { const ok = F.has(c[0]); if (!(ok && S.hide)) put.push([...P(c[1], c[2]), sm ? 18 : i === nx ? 30 : 25]); });
    z.ae.forEach(a => { h += `<span class="fm-ae" style="${at(a[1], a[2])}"><img src="${IC(a[3] ? I.as : I.ae)}" alt="" width="32" height="32"><b>${esc(short(a[0]))}</b></span>`; });
    z.q.forEach(q => { // 퀘스트 표시: 샘 · 에테라이트와 겹치면 옆으로 비켜 놓음 (확대하면 제자리로)
      const ok = F.has(q.i); if (q.p || ok && S.hide) return; const [x, y] = P(q.x, q.y), r = sm ? 18 : 25; let b = [0, 0], bo = 1e9;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [2, 0], [-2, 0], [0, -2], [2, -1], [-2, -1], [2, 1], [-2, 1], [0, 2]]) { const X = x + dx * r, Y = y + dy * r; if (X < 14 || Y < 14 || X > w - 14 || Y > w - 14) continue; let o = Math.hypot(dx, dy) * 2; for (const a of put) o += Math.max(0, a[2] - Math.hypot(a[0] - X, a[1] - Y)) * 4; if (o < bo - .01) { bo = o; b = [dx * r, dy * r]; } }
      const tw = z.q.some(p => p !== q && !p.p && Math.hypot(p.x - q.x, p.y - q.y) < .4); put.push([x + b[0], y + b[1], r]); // 같은 사람이 주는 퀘스트 둘은 확대해도 나란히
      h += `<button type="button" class="fm-q${ok ? ' ok' : ''}" data-ck="${q.i}" aria-pressed="${ok}" aria-label="${esc(q.n)}" title="${esc(`${q.n} · ${q.w} (${xyT(q.x, q.y)})`)}" style="${at(q.x, q.y)};--dx:${b[0]}px;--dy:${b[1]}px${tw ? ';--pz:1' : ''}"><img src="${IC(I[q.t])}" alt="" width="32" height="32"></button>`;
    });
    z.c.forEach((c, i) => { const ok = F.has(c[0]); if (ok && S.hide) return; h += `<button type="button" class="fm-p${ok ? ' ok' : i === nx ? ' now' : ''}" data-ck="${c[0]}" aria-pressed="${ok}" aria-label="풍맥의 샘 ${i + 1}번 ${esc(c[4])}" title="${esc(`${i + 1}번 ${c[4]}${c[5] ? ' · ' + c[5] : ''} (${xyT(c[1], c[2])})`)}" style="${at(c[1], c[2])}">${ok ? '✓' : i + 1}</button>`; });
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>${h}`;
  }

  /* ---------- 목록 ---------- */
  const xy = (x, y, go) => go ? `<button type="button" class="fm-xy" data-go="${x},${y}" aria-label="지도에서 크게 보기 ${xyT(x, y)}">${xyT(x, y)}</button>` : `<span class="fm-xy no">${xyT(x, y)}</span>`;
  function spring(z) {
    if (!z.c.length) return '<p class="fm-no">이 지역은 샘이 없어요. 퀘스트만 끝내면 돼요.</p>';
    const nx = next(z);
    return `<ol class="fm-cl">${legs(z).map(l => { const C = l.c.map((c, j) => [c, l.s + j]).filter(([c]) => !(S.hide && F.has(c[0]))); if (!C.length) return ''; return `<li class="tp"><img src="${IC(l.ae[3] ? I.as : I.ae)}" alt="" width="24" height="24"><b>${esc(short(l.ae[0]))}</b><small>${l.ae[3] ? esc(l.ae[3]) + '에서 나가기' : '텔레포'}</small></li>${C.map(([c, i]) => { const ok = F.has(c[0]); return `<li class="${ok ? 'ok' : i === nx ? 'now' : ''}" data-id="${c[0]}"><button type="button" class="rw" data-ck="${c[0]}" aria-pressed="${ok}"><i class="n">${ok ? '✓' : i + 1}</i><span><b>${esc(c[4])}</b>${c[5] ? `<small>${esc(c[5])}</small>` : ''}${c[6] ? `<small class="u">메인 ${c[6][2]} 「${esc(c[6][1])}」 뒤</small>` : ''}</span></button>${xy(c[1], c[2], 1)}</li>`; }).join('')}`; }).join('') || '<li class="all">샘을 모두 찾았어요</li>'}</ol>`;
  }
  function quest(z) {
    const Q = z.q.filter(q => !(S.hide && F.has(q.i)));
    return `<ol class="fm-ql">${Q.map(q => { const ok = F.has(q.i); return `<li class="${ok ? 'ok' : ''}" data-ck="${q.i}" data-id="${q.i}"><img src="${IC(I[q.t])}" alt="${q.t === 'm' ? '메인 퀘스트' : '잡퀘'}" width="34" height="34"><div><b>${esc(q.n)}</b><p><small>${esc(q.w)}${q.p ? ` · ${esc(q.p)}` : ''}</small>${xy(q.x, q.y, !q.p)}</p><small>${q.t === 'm' ? `메인 퀘스트 Lv ${q.l}` : q.u ? `메인 ${q.u[2]} 「${esc(q.u[1])}」 뒤` : `Lv ${q.l}`}</small>${(q.h || []).map(a => `<small>먼저 할 퀘스트 「${esc(a[1])}」</small>`).join('')}</div><button type="button" class="ck" data-ck="${q.i}" aria-pressed="${ok}" aria-label="${esc(q.n)} 끝냄">${ok ? '✓' : ''}</button></li>`; }).join('') || '<li class="all">퀘스트를 모두 끝냈어요</li>'}</ol>`;
  }

  /* ---------- 그리기 ---------- */
  function strip() { const A = D.X[S.x - 1], e = $('.fm-zr'); if (!A || !e) return; const cz = Z(); const sl = e.scrollLeft; e.innerHTML = A[1].map(z => { const L = ids(z), n = got(L), f = n === L.length; return `<button type="button" data-z="${z.k}" class="${z === cz ? 'on' : ''}${f ? ' full' : ''}" aria-pressed="${z === cz}"><b>${esc(z.n)}</b><em>${f ? '날 수 있어요' : `${n}/${L.length}`}</em><i style="width:${n / L.length * 100}%"></i></button>`; }).join(''); e.scrollLeft = sl; }
  function parts() {
    const z = Z(); if (!z || !$('.fm-ov')) return; const ae = document.activeElement, k = ae && root.contains(ae) && (ae.dataset.ck || ae.dataset.go), cl = k && '.' + ae.className.split(' ')[0];
    $('.fm-ov').innerHTML = pins(z); const C = z.c.map(c => c[0]), Q = z.q.map(q => q.i), a = got(C), b = got(Q), L = C.length + Q.length, left = L - a - b;
    $('.fm-c').innerHTML = `<div class="sh"><h3>풍맥의 샘</h3>${C.length ? `<em>${a}/${C.length}</em>` : ''}</div>${spring(z)}`; $('.fm-k').innerHTML = `<div class="sh"><h3>퀘스트</h3><em>${b}/${Q.length}</em></div>${quest(z)}`;
    $('.fm-left').textContent = left ? `${left}개 더 모으면 날 수 있어요` : '다 모았어요 · 이제 날 수 있어요'; $('.fm-left').classList.toggle('full', !left);
    $('.fm-sg').innerHTML = [['c', '샘', a, C.length], ['q', '퀘스트', b, Q.length]].map(([k, t, n, m]) => `<button type="button" data-sg="${k}" class="${S.sg === k ? 'on' : ''}" aria-pressed="${S.sg === k}">${t} <em>${n}/${m}</em></button>`).join('');
    $('.fm').dataset.see = S.sg; const h = $('[data-hd]'); h.textContent = S.hide ? '찾은 것 보이기' : '찾은 것 숨기기'; h.setAttribute('aria-pressed', S.hide); const c = $('[data-all]'); clr = 0; c.textContent = left ? '이 지역 전체 체크' : '이 지역 전체 체크 해제';
    if (k) { const f = [...root.querySelectorAll(cl)].find(e => (e.dataset.ck || e.dataset.go) === k); if (f) f.focus({ preventScroll: true }); }
  }
  function draw() {
    if (!root) return; const z = Z();
    root.innerHTML = `<div class="fm"><div class="fm-top"><h2>풍맥</h2><div class="fm-xt" role="group" aria-label="확장팩">${XS.map((x, i) => `<button type="button" data-x="${i}" class="${i === S.x ? 'on' : ''}" aria-pressed="${i === S.x}">${x}</button>`).join('')}</div>${z ? '<div class="fm-tl"><button type="button" data-hd></button><button type="button" data-all></button></div>' : ''}</div>
      ${!z ? `<p class="fm-arr">${esc(D.A.t)}</p>` : `<div class="fm-zr" role="group" aria-label="지역"></div><div class="fm-g"><div class="fm-mw"><div class="fm-map" data-pz="fm-${z.k}"><div data-pz-layer><img class="fm-im" src="${MAPU(z.m)}" alt="${esc(z.n)} 지도" draggable="false"><div class="fm-ov"></div></div></div>
      <p class="fm-lg"><span><i></i>샘</span><span><img src="${IC(I.m)}" alt="" width="20" height="20">메인</span><span><img src="${IC(I.s)}" alt="" width="20" height="20">잡퀘</span><span><img src="${IC(I.ae)}" alt="" width="20" height="20">텔레포</span><small>순서는 직선 거리 기준이에요</small></p></div>
      <div class="fm-sg" role="group" aria-label="목록"></div><div class="fm-ls"><section class="fm-c"></section><section class="fm-k"></section></div></div><p class="fm-left"></p>`}<p class="fm-sv"></p></div>`;
    if (z) { strip(); parts(); const on = $('.fm-zr .on'), e = $('.fm-zr'); if (on && e.scrollWidth > e.clientWidth) e.scrollLeft = on.offsetLeft - (e.clientWidth - on.offsetWidth) / 2; } badge();
  }

  /* ---------- 누르기 ---------- */
  function click(e) {
    const g = s => e.target.closest(s); let b;
    if (g('[data-re]')) { start(); return; } if (!D) return;
    if ((b = g('[data-go]'))) { const [x, y] = b.dataset.go.split(',').map(Number), m = $('.fm-map'), z = Z(), k = 2.8; if (window.JamPZ) window.JamPZ.set(m, k, pc(z, x) / 100 * k - .5, pc(z, y) / 100 * k - .5, true); if (SMALL()) m.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
    if ((b = g('[data-ck]'))) { const i = +b.dataset.ck; if (F.has(i)) F.delete(i); else F.add(i); save(); strip(); parts(); return; }
    if ((b = g('[data-x]'))) { S.x = +b.dataset.x; keep(); draw(); return; }
    if ((b = g('[data-z]'))) { S.z[S.x] = +b.dataset.z; keep(); draw(); return; }
    if ((b = g('[data-sg]'))) { S.sg = b.dataset.sg; parts(); return; }
    if (g('[data-hd]')) { S.hide = !S.hide; keep(); parts(); return; }
    if ((b = g('[data-all]'))) { const L = ids(Z()), full = got(L) === L.length; if (full && !clr) { clr = 1; b.textContent = '한 번 더 누르면 풀려요'; return; } L.forEach(i => full ? F.delete(i) : F.add(i)); save(); strip(); parts(); }
  }
  function over(e) { const b = e.target.closest && e.target.closest('[data-ck],li[data-id]'), k = b && (b.dataset.ck || b.dataset.id); root.querySelectorAll('.hv').forEach(x => x.classList.remove('hv')); if (k && e.type === 'pointerover') root.querySelectorAll(`.fm-ov [data-ck="${k}"],li[data-id="${k}"]`).forEach(x => x.classList.add('hv')); }
  const size = () => { clearTimeout(zT); zT = setTimeout(() => { if (root && D) parts(); }, 150); };
  function zone(k) { const x = D.X.findIndex(a => a[1].some(z => z.k === +k)); if (x < 0) return false; S.x = x + 1; S.z[S.x] = +k; keep(); return true; }
  function openAt() { const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'aether' || !root || !D) return false; window.JamOpenAt = null; return !!o.zone && zone(o.zone); }
  const onOpen = () => { if (openAt()) draw(); };
  function start() { load().then(() => { if (!root) return; read(); openAt(); draw(); book().then(() => { if (root) syncOn(); }, () => {}); }, () => { if (root) root.innerHTML = '<div class="fm"><p class="fm-arr">풍맥 자료를 못 불러왔어요 <button type="button" data-re>다시 받기</button></p></div>'; }); }
  function mount(el) { css(); el.innerHTML = '<div class="jfm"><div class="fm"><p class="fm-arr">불러오는 중이에요…</p></div></div>'; root = el.firstChild; root.addEventListener('click', click); root.addEventListener('pointerover', over); root.addEventListener('pointerout', over); addEventListener('resize', size); addEventListener('jam:openat', onOpen); start(); }
  function unmount() { removeEventListener('resize', size); removeEventListener('jam:openat', onOpen); clearTimeout(zT); if (SY) { SY.stop(); SY = null; } root = null; }

  let st = null;
  function css() {
    if (st) return; st = document.createElement('style');
    const DK = '--ink:#eceaf3;--sub:#aaa5bc;--faint:#8a849e;--line:#3a3550;--off:#2b2739;--cd:#373148;--pri:#b3a3ff;--g:#2fae7c;--gd:#7fdcb2;--gl:#1f3a31;--okc:#55685f;--ck:#5b5573;--ckb:transparent';
    st.textContent = `.jqs-root:has(.jfm){max-width:1744px}.jqs:has(.jfm){max-width:none}.jqs:has(.jfm)>.hd .sv{display:none}
.jfm{--ink:#1b1726;--sub:#6b6580;--faint:#96909f;--line:#e4dfef;--off:#ebe8f2;--cd:#fff;--pri:#5f42d6;--g:#12835a;--gd:#0c6344;--gl:#dff3e9;--okc:#9db0a7;--ck:#cfc9de;--ckb:#fff;color:var(--ink);font-family:"Pretendard Variable",Pretendard,"Noto Sans KR",system-ui,sans-serif;font-size:14.5px;line-height:1.5;word-break:keep-all}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jfm{${DK}}}:root[data-theme=dark] .jfm{${DK}}
.jfm *,.jfm *::before{box-sizing:border-box}.jfm button{all:unset;box-sizing:border-box;cursor:pointer;font-family:inherit}.jfm button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}.jfm img{display:block}.jfm h2,.jfm h3,.jfm p,.jfm ol{margin:0;padding:0}.jfm ol{list-style:none}.jfm em,.jfm i{font-style:normal}
.jfm .fm-top{display:flex;align-items:flex-end;gap:12px 36px;margin:20px 0 14px}.jfm .fm-top h2{font:700 40px/1.1 "Gowun Batang",serif;letter-spacing:-.04em;white-space:nowrap}
.jfm .fm-xt{display:flex;gap:26px}.jfm .fm-xt button{height:36px;line-height:36px;font-size:16px;font-weight:650;color:var(--faint);white-space:nowrap}.jfm .fm-xt button:hover,.jfm .fm-xt .on{color:var(--ink)}.jfm .fm-xt .on{box-shadow:inset 0 -2.5px var(--pri)}
.jfm .fm-tl{display:flex;gap:20px;margin-left:auto}.jfm .fm-tl button{height:36px;line-height:36px;font-size:14px;font-weight:620;color:var(--sub);white-space:nowrap}.jfm .fm-tl button:hover{color:var(--pri)}
.jfm .fm-zr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-bottom:18px}.jfm .fm-zr button{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;height:48px;padding:0 15px 4px;border-radius:14px;background:var(--off);color:var(--sub);overflow:hidden;white-space:nowrap}.jfm .fm-zr b{font-size:14.5px;font-weight:660;overflow:hidden;text-overflow:ellipsis}.jfm .fm-zr em{font-size:13px;font-weight:640;color:var(--faint);font-variant-numeric:tabular-nums}.jfm .fm-zr i{position:absolute;left:0;bottom:0;height:4px;background:var(--g);transition:width .25s}.jfm .fm-zr .on{background:var(--cd);color:var(--ink);box-shadow:0 2px 12px #3c288226}.jfm .fm-zr .on em,.jfm .fm-zr .full em{color:var(--gd)}
.jfm .fm-g{display:grid;grid-template-columns:minmax(0,clamp(560px,calc(100vh - 430px),860px)) minmax(0,1fr);gap:36px;align-items:start}.jfm .fm-mw{position:sticky;top:74px;min-width:0}.jfm .fm-map{position:relative;width:100%;aspect-ratio:1;border-radius:22px;overflow:hidden;background:#e6dcc0}.jfm .fm-im{position:absolute;inset:0;width:100%;height:100%;filter:saturate(.8) brightness(1.03)}.jfm .fm-ov{position:absolute;inset:0}
.jfm svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.jfm polyline{fill:none;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}.jfm .o{stroke:#fff;stroke-width:7;opacity:.85}.jfm .i{stroke:#12835a;stroke-width:3.5}.jfm .i.dn{stroke:#9dafa5}
.jfm .fm-p.fm-p{position:absolute;z-index:4;display:flex;align-items:center;justify-content:center;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:#12835a;border:2px solid #fff;color:#fff;font-size:14px;line-height:24px;font-weight:720;box-shadow:0 1px 4px #0005}.jfm .fm-p.ok{z-index:3;width:22px;height:22px;margin:-11px 0 0 -11px;background:#84998f;font-size:11px;line-height:18px}.jfm .fm-p.now{z-index:6;width:36px;height:36px;margin:-18px 0 0 -18px;background:#0c6344;font-size:18px;line-height:32px;box-shadow:0 0 0 6px #12835a40,0 2px 6px #0005}
.jfm .fm-q{position:absolute;z-index:5;width:32px;height:32px;margin:-16px 0 0 -16px;transform:translate(calc(var(--dx)/var(--pz,1)),calc(var(--dy)/var(--pz,1)));filter:drop-shadow(0 1px 2px #0007)}.jfm .fm-q img{width:100%;height:100%}.jfm .fm-q.ok{opacity:.6;filter:grayscale(1)}.jfm .fm-p:hover,.jfm .fm-p.hv{box-shadow:0 0 0 5px #fff,0 0 0 8px #5f42d6}.jfm .fm-q:hover img,.jfm .fm-q.hv img{transform:scale(1.35)}.jfm .fm-q img{transition:transform .12s}
.jfm .fm-ae{position:absolute;z-index:2;width:0;height:0;pointer-events:none}.jfm .fm-ae img{position:absolute;left:-16px;top:-16px;width:32px;height:32px;max-width:none;object-fit:contain;filter:drop-shadow(0 1px 2px #0007)}.jfm .fm-ae b{position:absolute;top:13px;left:0;transform:translateX(-50%);font-size:12.5px;line-height:18px;font-weight:720;color:#23364a;white-space:nowrap;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff,0 0 5px #fff}
.jfm .fm-lg{display:flex;align-items:center;gap:16px;margin-top:10px;font-size:13px;line-height:22px;font-weight:600;color:var(--sub);white-space:nowrap}.jfm .fm-lg span{display:flex;align-items:center;gap:5px}.jfm .fm-lg img{object-fit:contain}.jfm .fm-lg i{width:14px;height:14px;border-radius:50%;background:#12835a}.jfm .fm-lg small{margin-left:auto;font-size:12.5px;font-weight:500}
.jfm .fm-ls{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px;min-width:0}.jfm .sh{display:flex;align-items:baseline;gap:10px;margin-bottom:6px;white-space:nowrap}.jfm .sh h3{font:700 23px/1.3 "Gowun Batang",serif;letter-spacing:-.03em}.jfm .sh em{font-size:15px;font-weight:660;color:var(--gd)}.jfm .fm-sg{display:none}
.jfm .fm-ls li{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line);border-radius:2px}.jfm .rw{display:flex;align-items:center;gap:11px;flex:1;min-width:0;padding:8px 0}.jfm .rw>span{flex:1;min-width:0}.jfm .rw b{display:block;font-size:14.5px;line-height:20px;font-weight:660;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jfm .rw small{display:block;font-size:13px;line-height:18px;color:var(--sub)}.jfm .fm-cl li:not(.tp){min-height:50px}
.jfm .rw .n{display:flex;align-items:center;justify-content:center;flex:none;width:27px;height:27px;border-radius:50%;border:2px solid var(--g);color:var(--gd);font-size:13px;line-height:23px;font-weight:720}.jfm .fm-xy{flex:none;height:28px;line-height:26px;padding:0 9px 2px;border-radius:9px;color:var(--pri);font-size:13.5px;font-weight:660;font-variant-numeric:tabular-nums;white-space:nowrap}.jfm button.fm-xy{background:color-mix(in srgb,var(--pri) 9%,transparent)}.jfm button.fm-xy:hover{background:color-mix(in srgb,var(--pri) 20%,transparent)}.jfm .fm-xy.no{color:var(--sub)}
.jfm .fm-cl .tp{gap:8px;min-height:40px;padding-top:8px;border:0;white-space:nowrap}.jfm .fm-cl .tp img{object-fit:contain;margin-left:1px}.jfm .fm-cl .tp b{font-size:13.5px;font-weight:700;color:color-mix(in srgb,#2b6fa0 75%,var(--ink))}.jfm .fm-cl .tp small{font-size:12.5px;color:var(--sub)}
.jfm .ok b,.jfm .ok small{color:var(--faint)}.jfm .rw:hover b{color:var(--pri)}.jfm .ok .n,.jfm .ok .ck.ck{background:var(--okc);border-color:var(--okc);color:#fff}.jfm .fm-ls .now{background:var(--gl);margin:0 -10px;padding:0 10px;border-radius:12px;border-color:transparent}.jfm .now .n{background:var(--g);color:#fff}.jfm .fm-ls .hv{background:color-mix(in srgb,var(--pri) 8%,transparent)}
.jfm .ck.ck{display:flex;align-items:center;justify-content:center;flex:none;width:23px;height:23px;border-radius:50%;border:2px solid var(--ck);font-size:12px;line-height:19px;font-weight:700;background:var(--ckb)}.jfm .fm-ql li{align-items:center;gap:11px;padding:10px 0;cursor:pointer}.jfm .fm-ql li>img{flex:none;width:34px;height:34px}.jfm .fm-ql div{flex:1;min-width:0}.jfm .fm-ql b{display:block;font-size:15px;line-height:21px;font-weight:660;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jfm .fm-ql li:hover b{color:var(--pri)}.jfm .fm-ql p{display:flex;align-items:center;gap:6px;white-space:nowrap}.jfm .fm-ql small{display:block;font-size:13px;line-height:19px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jfm .fm-ql .fm-xy{height:22px;line-height:20px;padding:0 7px 2px;border-radius:7px;font-size:13px}.jfm .fm-ql .ok img{filter:grayscale(1);opacity:.5}.jfm .fm-ls .all,.jfm .fm-no{padding:16px 0;border:0;color:var(--sub)}
.jfm .fm-left{margin-top:22px;text-align:right;font:700 19px/1.4 "Gowun Batang",serif;color:var(--gd);white-space:nowrap}.jfm .fm-sv{margin-top:8px;text-align:right;font-size:13px;color:var(--faint)}.jfm .fm-arr{padding:34px 0;font-size:16px}.jfm .fm-arr button{color:var(--pri);font-weight:650}
@media(max-width:1500px){.jfm .fm-ls{grid-template-columns:minmax(0,1fr);gap:26px}.jfm .fm-g{grid-template-columns:minmax(0,clamp(520px,calc(100vh - 430px),760px)) minmax(330px,1fr)}}
@media(max-width:1100px){.jfm .fm-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}.jfm .fm-zr{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:760px){.jfm .fm-top{flex-wrap:wrap;gap:8px 16px;margin:6px 0 12px}.jfm .fm-top h2{font-size:31px}.jfm .fm-tl{order:1;gap:14px}.jfm .fm-tl button{font-size:13px}.jfm .fm-xt{order:2;flex:0 0 100%;gap:18px;justify-content:space-between}.jfm .fm-xt button{font-size:15px}
.jfm .fm-zr{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -2px 12px;padding:2px}.jfm .fm-zr button{flex:none;gap:10px;height:44px;padding:0 13px 4px}.jfm .fm-g{display:block}.jfm .fm-mw{position:static}.jfm .fm-map{border-radius:18px}.jfm .fm-lg{flex-wrap:wrap;gap:0 14px;font-size:12.5px}.jfm .fm-lg small{flex:0 0 100%;margin:0;font-size:12px}.jfm .fm-lg img{width:17px;height:17px}
.jfm .fm-p.fm-p{width:23px;height:23px;margin:-11.5px 0 0 -11.5px;font-size:12px;line-height:19px}.jfm .fm-p.ok{width:18px;height:18px;margin:-9px 0 0 -9px;font-size:9px;line-height:14px}.jfm .fm-p.now{width:29px;height:29px;margin:-14.5px 0 0 -14.5px;font-size:15px;line-height:25px;box-shadow:0 0 0 4px #12835a40}.jfm .fm-q{width:25px;height:25px;margin:-12.5px 0 0 -12.5px}.jfm .fm-ae img{width:24px;height:24px;left:-12px;top:-12px}.jfm .fm-ae b{display:none}.jfm .pz-on .fm-ae b{display:block;top:10px;font-size:12px}
.jfm .fm-sg{display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:14px 0 4px;padding:3px;border-radius:22px;background:var(--off)}.jfm .fm-sg button{height:40px;line-height:40px;text-align:center;border-radius:20px;font-weight:660;color:var(--sub);white-space:nowrap}.jfm .fm-sg .on{background:var(--cd);color:var(--ink);box-shadow:0 1px 5px #3c288224}.jfm .fm-sg em{color:var(--gd)}.jfm [data-see=c] .fm-k,.jfm [data-see=q] .fm-c{display:none}.jfm .fm-ls .sh{display:none}.jfm .fm-left{text-align:center;font-size:18px}.jfm .fm-sv{text-align:center}}
@media(prefers-reduced-motion:reduce){.jfm *{transition:none!important}}`; document.head.appendChild(st);
  }
  window.JamAether = { mount, unmount, at: () => root && D && Z() ? [Z().k] : [], name: () => D && Z() ? Z().n + ' 풍맥' : '', load };
})();
