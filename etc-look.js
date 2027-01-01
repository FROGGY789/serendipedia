/* 👗 룩템 (기타 게시판의 탭) — 옷 구경
 *   window.JamEtcLook.mount(el) / unmount() / at() — etc.js 가 탭을 처음 누를 때 이 파일을 받아 부름 · 권한 etc.look
 *   자료: data/etc/look.json (tools/look-build.py) · 사진 assets/look · assets/drops (tools/look-photos.py)
 *   주소: #etc/look/<템 번호> = 그 옷
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now()), RM = matchMedia('(prefers-reduced-motion: reduce)'), SM = matchMedia('(max-width:1000px)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PT = ['머리', '몸', '손', '다리', '발'], SRC = [[1, '던전 · 레이드'], [2, '제작'], [4, '교환'], [8, '상점'], [16, '퀘스트'], [32, '보물지도 · 집사'], [64, '상자에서']], STEP = 48;
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...s].map(c => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join(''), norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  let D = null, BY = null, AT = null, root = null, L = [], shown = 0, io = null, back = null, sT = 0;
  // S: 화면 상태 · x 확장팩(-1 전체) · p 부위(1 = 한 벌) · j 직업(-1 전체) · s 얻는 곳 비트 · d 염색만 · q 찾는 말 · i 고른 템(I 번호 · -1 없음)
  const S = { x: 5, p: 1, j: -1, s: 0, d: false, q: '', i: -1 };
  const X = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', HG = '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M24 20v-3a5 5 0 1 0-5-5M24 20 6 32.500c-2 1.400-1 4.500 1.400 4.500h33.200c2.400 0 3.400-3.100 1.400-4.500z" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const src = n => typeof n === 'string' ? n[0] === 'd' ? `./assets/drops/${n.slice(1)}.webp?v=${VER}` : `./assets/look/${n}.webp?v=${VER}` : n < 0 ? `./assets/drops/${-n}.webp?v=${VER}` : `./assets/look/${n}.webp?v=${VER}`;
  const im = (n, a) => n ? `<img src="${src(n)}" alt="${a ? esc(a) : ''}" loading="lazy" decoding="async" draggable="false">` : `<span class="np">${HG}<i>사진 없음</i></span>`;
  const can = k => { const A = window.JamAuth; return !(A && A.active) || A.can(k) !== 'h'; };
  const ids = i => D.I[i][0], jt = x => D.C[x[4]][0], lvt = x => x[2] <= 1 ? '레벨 제한 없음' : x[2] + '레벨', wear = (x, j) => j < 0 || D.C[x[4]][1].includes(j);
  const dt = n => n ? `염색 ${n}칸` : '염색 안 됨';

  /* ---------- 고르기 ---------- */
  function prep() {
    BY = new Map(D.I.map((x, i) => [x[0], i])); AT = []; D.D.forEach((d, a) => d[2].forEach((v, b) => v[1].forEach(i => { AT[i] = [a, b]; }))); D.I.forEach(x => { x.m = norm(x[1]); });
  }
  const setPic = i => { const s = D.S[ids(i)]; return s && s[4] || 0; }, pic = (i, whole) => whole && setPic(i) || D.D[AT[i][0]][2][AT[i][1]][0];
  const ex = l => l <= 1 ? 6 : Math.max(0, Math.ceil(l / 10) - 5);
  const isC = q => /^[ㄱ-ㅎ]+$/.test(q);
  function hit(d, F, n, c) { // 조건에 맞는 첫 템 · 사진 있는 것 먼저 (한 벌 사진 > 부위 사진) · 그 확장팩에서 나온 것 먼저
    let b = -1, bs = -1; for (const v of d[2]) for (const i of v[1]) { const x = D.I[i]; if (!wear(x, F.j) || F.s && !(x[6] & F.s) || F.d && !x[5]) continue; if (n && !(c ? (x.c || (x.c = cho(x.m))).includes(n) : x.m.includes(n))) continue; const s = (F.w && setPic(i) ? 4 : v[0] ? 2 : 0) + (ex(x[2]) === d[1] ? 1 : 0); if (s > bs) { b = i; bs = s; if (s === (F.w ? 5 : 3)) return [b, 1]; } } return b < 0 ? null : [b, bs > 1 ? 1 : 0];
  }
  function find(F) {
    const n = norm(F.q), c = isC(n), R = [], ct = Array(D.X.length).fill(0);
    D.D.forEach((d, a) => { if (d[0] !== F.p) return; const h = hit(d, F, n, c); if (!h) return; ct[d[1]]++; if (F.x < 0 || d[1] === F.x) R.push([a, h[0], h[1], d[1]]); });
    const E = D.X.length - 1; const od = x => x === E ? -1 : x; R.sort((a, b) => (od(b[3]) - od(a[3])) || (!a[2] - !b[2]) || (a[3] === E ? ids(b[1]) - ids(a[1]) : a[0] - b[0])); return { R, ct };
  }
  const F0 = () => ({ x: S.x, p: S.p, j: S.j, s: S.s, d: S.d, q: S.q, w: S.p === 1 });
  const card = r => { const F = F0(), i = r[1], x = D.I[i], n = D.D[r[0]][2].length, on = S.i >= 0 && AT[S.i][0] === r[0]; return `<button type="button" class="c${on ? ' on' : ''}" data-i="${i}" aria-pressed="${on}"><span class="ph${F.w ? '' : ' s' + F.p}">${im(pic(i, F.w))}${n > 1 ? `<em>색 ${n}</em>` : ''}</span><b>${esc(x[1])}</b><small>${esc(lvt(x) + ' · ' + jt(x))}</small></button>`; };
  const jobs = v => { const g = []; D.J.forEach((j, i) => { let a = g.find(q => q[0] === j[1]); if (!a) g.push(a = [j[1], []]); a[1].push(i); }); return `<option value="-1"${v < 0 ? ' selected' : ''}>모든 직업</option>` + g.map(q => `<optgroup label="${q[0]}">${q[1].map(i => `<option value="${i}"${i === v ? ' selected' : ''}>${D.J[i][0]}</option>`).join('')}</optgroup>`).join(''); };
  const sel = (k, t, h, on) => `<label class="sl${on ? ' on' : ''}"><span>${t}</span><select data-f="${k}" aria-label="${t}">${h}</select></label>`;
  function bar() {
    const e = root.querySelector('.fl'); const q = e.querySelector('input'); if (!q) e.innerHTML = '<div class="q"><svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><circle cx="9" cy="9" r="5.600" fill="none" stroke="currentColor" stroke-width="2"/><path d="m13.300 13.300 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" placeholder="옷 이름 · 초성으로 찾기" aria-label="옷 이름으로 찾기" autocomplete="off" spellcheck="false"></div><div class="ps" role="group" aria-label="부위"></div><div class="sx"></div>'; else if (q.value !== S.q && document.activeElement !== q) q.value = S.q;
    const P = [[1, '한 벌'], [0, '머리'], [2, '손'], [3, '다리'], [4, '발']]; e.querySelector('.ps').innerHTML = P.map(([i, t]) => `<button type="button" data-p="${i}" class="${i === S.p ? 'on' : ''}" aria-pressed="${i === S.p}">${t}</button>`).join('');
    e.querySelector('.sx').innerHTML = sel('j', S.j < 0 ? '모든 직업' : D.J[S.j][0], jobs(S.j), S.j >= 0) + sel('s', S.s ? SRC.find(a => a[0] === S.s)[1] : '모든 얻는 곳', `<option value="0">모든 얻는 곳</option>` + SRC.map(a => `<option value="${a[0]}"${a[0] === S.s ? ' selected' : ''}>${a[1]}</option>`).join(''), S.s) + `<button type="button" class="dy${S.d ? ' on' : ''}" data-dy aria-pressed="${S.d}">염색 되는 것만</button>`;
  }
  function grid() {
    if (!root || !D) return; const f = find(F0()); L = f.R; shown = 0; const all = f.ct.reduce((a, b) => a + b, 0);
    root.querySelector('.xs').innerHTML = [[-1, '전체', all], ...D.X.map((t, i) => [i, t, f.ct[i]])].map(([i, t, n]) => `<button type="button" data-x="${i}" class="${i === S.x ? 'on' : ''}${n ? '' : ' z'}" aria-pressed="${i === S.x}"><b>${t}</b><span>${n}</span></button>`).join('');
    const g = root.querySelector('.gr'); g.innerHTML = L.length ? '' : `<p class="no">${S.x >= 0 && all ? `「${D.X[S.x]}」에는 맞는 옷이 없어요.<br><button type="button" class="b" data-x="-1">전체에서 보기 ${all}</button>` : '조건에 맞는 옷이 없어요.'}</p>`; more();
  }
  function more() {
    const g = root.querySelector('.gr'), t = root.querySelector('.mo'); if (shown < L.length) { g.insertAdjacentHTML('beforeend', L.slice(shown, shown + STEP).map(card).join('')); shown = Math.min(L.length, shown + STEP); } t.hidden = shown >= L.length;
  }
  const mark = () => root.querySelectorAll('.gr .c').forEach(c => { const a = AT[+c.dataset.i][0], on = S.i >= 0 && AT[S.i][0] === a; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });

  /* ---------- 고른 옷 ---------- */
  const PR = {}; const avg = l => { const p = (l || []).map(o => o.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const k = p.filter(v => v <= p[p.length >> 1] * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  async function price(id) {
    if (!can('market.price')) return; const show = () => { const e = root && root.querySelector(`[data-pr="${id}"]`); if (e) e.textContent = PR[id] === undefined ? '값을 보는 중이에요' : PR[id] === null ? '장터 매물 없음' : PR[id] < 0 ? '장터 값을 못 받았어요' : PR[id].toLocaleString('ko-KR') + '길'; }; show(); if (PR[id] !== undefined && PR[id] !== -1) return;
    let t = {}; try { t = JSON.parse(localStorage.getItem('jamkeon.mkt.set')) || {}; } catch (e) {} const sc = t.server && t.server !== 'dc' ? String(t.server) : '한국', ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
    try { const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent(sc)}/${id}?listings=20&entries=20`, { signal: ac.signal }); if (r.status === 404) PR[id] = null; else { if (!r.ok) throw 0; const o = await r.json(), h = window.JamFair ? window.JamFair(avg(o.recentHistory), o.listings) : avg(o.recentHistory); PR[id] = h == null ? avg(o.listings) : h; } } catch (e) { PR[id] = -1; } clearTimeout(to); show();
  }
  const line = (i, on) => { const x = D.I[i]; return `<button type="button" class="it${on ? ' on' : ''}" data-v="${i}"><b>${esc(x[1])}</b><small>${esc([lvt(x), jt(x), D.G[x[8]], x[5] ? dt(x[5]) : ''].filter(Boolean).join(' · '))}</small><small class="w">${x[7].length ? esc(x[7].map(w => D.W[w]).join(' / ')) : '얻는 곳 정보 없음'}</small></button>`; };
  let long = false;
  function info() {
    const e = root.querySelector('.dt'); if (S.i < 0) { e.hidden = true; e.innerHTML = ''; lock(false); return; }
    const i = S.i, x = D.I[i], [a, b] = AT[i], d = D.D[a], v = d[2][b], s = d[0], st5 = s === 1 ? D.S[x[0]] : null, ps5 = st5 ? [st5[0], x[0], st5[1], st5[2], st5[3]] : null, same = [i, ...v[1].filter(k => k !== i)], big = pic(i, s === 1), n = same.length, lim = long ? n : 4;
    e.hidden = false; e.innerHTML = `<button type="button" class="xx" data-c aria-label="닫기">${X}</button><div class="hd"><div class="ph${setPic(i) && s === 1 ? '' : ' s' + s}">${im(big, x[1])}</div><div class="tx"><h3>${esc(x[1])}</h3><p>${esc([lvt(x), jt(x), D.G[x[8]]].filter(Boolean).join(' · '))}</p>${ps5 ? `<ul>${ps5.map((id, k) => { const q = BY.get(id); return q == null ? '' : `<li><i>${PT[k]}</i><button type="button" data-v="${q}"${q === i ? ' aria-current="true"' : ''}>${esc(D.I[q][1])}</button><span>${dt(D.I[q][5])}</span></li>`; }).join('')}</ul>` : `<ul><li><i>${PT[s]}</i><button type="button" data-v="${i}" aria-current="true">${esc(x[1])}</button><span>${dt(x[5])}</span></li></ul>`}</div></div>
      ${d[2].length > 1 ? `<h4>같은 옷, 다른 색 <em>${d[2].length}</em></h4><div class="vs">${d[2].map((q, k) => { const r = q[1].includes(i) ? i : q[1].find(j => s === 1 && setPic(j)) || q[1][0]; return `<button type="button" class="vc${k === b ? ' on' : ''}" data-v="${r}" title="${esc(D.I[r][1])}" aria-label="${esc(D.I[r][1])}" aria-pressed="${k === b}"><span class="ph${s === 1 && setPic(r) ? '' : ' s' + s}">${im(pic(r, s === 1))}</span></button>`; }).join('')}</div>` : ''}
      <h4>${n > 1 ? `똑같이 생긴 템 <em>${n}</em>` : '얻는 곳'}</h4><div class="its">${same.slice(0, lim).map(k => line(k, k === i)).join('')}${n > lim ? `<button type="button" class="b w1" data-long>${n - lim}개 더 보기</button>` : ''}</div>
      ${x[9] && can('market.price') ? `<p class="pr"><span>장터 값 (최근 거래 평균)</span><b data-pr="${x[0]}"></b></p>` : ''}
      <div class="ac">${x[10] && can('notes') ? `<button type="button" class="b" data-dz="${esc(x[10])}">공략 드랍템</button>` : ''}${can('find') ? '<button type="button" class="b" data-fi>검색에서 보기</button>' : ''}</div>`;
    if (x[9]) price(x[0]); lock(SM.matches);
  }
  const lock = on => { document.documentElement.classList.toggle('jrk-lock', !!on); };
  function pick(i, from) { const was = S.i; S.i = i; long = false; if (from) back = from; info(); mark(); const e = root.querySelector('.dt'); if (i >= 0) { e.scrollTop = 0; if (was < 0 && SM.matches) e.querySelector('.xx').focus({ preventScroll: true }); } else if (back && back.isConnected) back.focus({ preventScroll: true }); }

  const view = () => { bar(); grid(); info(); };

  function click(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.re) return start();
    if (!D) return;
    if (d.x != null) { S.x = +d.x; grid(); }
    else if (d.p != null) { S.p = +d.p; bar(); grid(); }
    else if (d.dy != null) { S.d = !S.d; bar(); grid(); }
    else if (d.i != null) pick(AT[S.i] && AT[S.i][0] === AT[+d.i][0] ? SM.matches ? +d.i : -1 : +d.i, b);
    else if (d.v != null) pick(+d.v);
    else if (d.c != null) pick(-1);
    else if (d.long != null) { long = true; info(); }
    else if (d.dz) window.JamHub.open('notes', { raid: d.dz, drop: D.I[S.i][0] });
    else if (d.fi != null) window.JamHub.open('find', { item: D.I[S.i][0] });
  }
  function input(e) { const t = e.target; if (t.type === 'search') { clearTimeout(sT); sT = setTimeout(() => { if (!root || !D) return; const was = S.q; S.q = t.value; if (norm(S.q) && !norm(was)) { S.bx = S.x; S.x = -1; } else if (!norm(S.q) && norm(was) && S.x < 0 && S.bx != null) S.x = S.bx; grid(); }, 140); } }
  function change(e) { const t = e.target, f = t.dataset && t.dataset.f; if (!f) return; const v = +t.value; if (f === 'j') S.j = v; else if (f === 's') S.s = v; bar(); grid(); }
  function keydown(e) { if (e.key === 'Escape' && S.i >= 0 && root && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); pick(-1); } }
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'etc' || o.tab !== 'look' || !D || !root) return; window.JamOpenAt = null; if (!o.id) return;
    const i = BY.get(+o.id); if (i == null) return; const a = D.D[AT[i][0]]; S.x = a[1]; S.p = a[0]; S.j = -1; S.s = 0; S.d = false; S.q = ''; S.i = i; view(); requestAnimationFrame(() => { const k = L.findIndex(r => r[0] === AT[i][0]); while (k >= shown && shown < L.length) more(); const q = root && root.querySelector('.gr .c.on'); if (q && !SM.matches) q.scrollIntoView({ block: 'center' }); });
  }
  function start() {
    const go = () => { if (!root) return; root.innerHTML = `<div class="ly"><div class="rt"><div class="fl"></div><div class="xs" role="group" aria-label="확장팩"></div><div class="gr"></div><div class="mo" hidden></div><p class="cr">© SQUARE ENIX</p></div><aside class="dt" aria-label="고른 옷" hidden></aside></div>`; view(); io = new IntersectionObserver(E => { if (E.some(x => x.isIntersecting)) more(); }, { rootMargin: '900px' }); io.observe(root.querySelector('.mo')); openAt(); };
    if (D) return go(); root.innerHTML = '<p class="no">옷장을 여는 중이에요…</p>';
    fetch('./data/etc/look.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { D = d; prep(); go(); }).catch(() => { if (root) root.innerHTML = '<p class="no">옷장을 열지 못했어요.<br><button type="button" class="b" data-re="1">다시 받기</button></p>'; });
  }
  function mount(el) { css(); el.innerHTML = '<div class="jrk"></div>'; root = el.firstChild; S.i = -1; root.addEventListener('click', click); root.addEventListener('input', input); root.addEventListener('change', change); addEventListener('keydown', keydown); addEventListener('jam:openat', openAt); start(); }
  function unmount() { lock(false); if (io) io.disconnect(); io = null; removeEventListener('keydown', keydown); removeEventListener('jam:openat', openAt); if (root && root.parentNode) root.parentNode.innerHTML = ''; root = null; }
  function css() {
    if (document.getElementById('jrk-css')) return; const s = document.createElement('style'); s.id = 'jrk-css';
    s.textContent = `
.jet:has(+.jet-b .jrk),.jet-b:has(.jrk){max-width:2360px}html.jrk-lock{overflow:hidden}
.jrk{--ink:#221d3d;--sub:#6b6585;--pri:#6d4fe0;--card:#fff;--soft:#efedf7;--line:#e5e1f2;--ph:#767573;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:15px;line-height:22px;word-break:keep-all}.jrk *{box-sizing:border-box}.jrk [hidden]{display:none!important}
.jrk button{all:unset;box-sizing:border-box;cursor:pointer}.jrk :is(button,select,input):focus-visible{outline:2px solid var(--pri);outline-offset:2px}.jrk :is(h3,h4,p,ul){margin:0;padding:0}.jrk :is(i,em){font-style:normal}
.jrk .b.b{height:40px;line-height:40px;padding:.5px 16px 0;border-radius:12px;background:var(--soft);font-weight:700;font-size:14.5px;white-space:nowrap;text-align:center}
.jrk .fl{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.jrk .q{position:relative;flex:1 1 240px;max-width:380px}.jrk .q svg{position:absolute;left:14px;top:12px;color:var(--sub);pointer-events:none}.jrk .q input{all:unset;box-sizing:border-box;width:100%;height:42px;line-height:42px;padding:.5px 14px 0 41px;border-radius:13px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-size:15px}.jrk .q input:focus{box-shadow:inset 0 0 0 2px var(--pri)}.jrk .q input::placeholder{color:#8f8aa6}
.jrk .ps,.jrk .sx{display:flex;gap:6px}.jrk .ps button,.jrk .sx button{height:38px;line-height:38px;padding:.5px 15px 0;border-radius:99px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-weight:650;font-size:14.5px;white-space:nowrap}.jrk .ps button.on,.jrk .sx button.on{background:var(--pri);color:#fff;box-shadow:none}
.jrk .sl{position:relative;display:inline-flex;height:38px;border-radius:99px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-weight:650;font-size:14.5px}.jrk .sl span{height:38px;line-height:38px;padding:.5px 34px 0 15px;white-space:nowrap}.jrk .sl::after{content:"";position:absolute;right:15px;top:13px;width:7px;height:7px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);pointer-events:none;opacity:.6}.jrk .sl.on{background:var(--pri);color:#fff;box-shadow:none}.jrk .sl select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px;color:#221d3d;background:#fff}.jrk .sl:focus-within{outline:2px solid var(--pri);outline-offset:2px}
.jrk .xs{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;margin:14px 0 18px}.jrk .xs button{display:flex;align-items:center;justify-content:space-between;gap:8px;height:56px;padding:0 18px;border-radius:15px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);white-space:nowrap}.jrk .xs b{font-size:17px;font-weight:750}.jrk .xs span{color:var(--sub);font-size:14px;font-variant-numeric:tabular-nums}.jrk .xs .on{background:var(--ink);color:#fff;box-shadow:none}.jrk .xs .on span{color:#ffffffb0}.jrk .xs .z:not(.on){opacity:.45}
.jrk .ly{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;align-items:start}.jrk .ly:has(.dt:not([hidden])){grid-template-columns:minmax(0,1fr) 500px}
.jrk .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(196px,10.5vw,236px),1fr));gap:14px}
.jrk .ph{position:relative;display:block;overflow:hidden;background:var(--ph);aspect-ratio:236/330}.jrk .ph img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 2%}.jrk .ph.s0,.jrk .ph.s2{aspect-ratio:1}.jrk .ph:is(.s3,.s4){aspect-ratio:236/290}.jrk .ph.s1 img{object-position:50% 0}.jrk .np{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;color:#ffffffb8;font-size:13px}
.jrk .c.c{display:block;min-width:0;border-radius:17px;overflow:hidden;background:var(--card);box-shadow:0 0 0 1px var(--line);transition:box-shadow .15s,transform .15s}.jrk .c.on{box-shadow:0 0 0 3px var(--pri)}@media(hover:hover){.jrk .c:hover{transform:translateY(-2px)}.jrk .c:not(.on):hover{box-shadow:0 0 0 2px #b9abef}}.jrk .ph em{position:absolute;right:9px;top:9px;height:25px;line-height:25px;padding:.5px 10px 0;border-radius:99px;background:#15121fc4;color:#fff;font-size:13px;font-weight:650;white-space:nowrap}
.jrk .c>b,.jrk .c>small{display:block;padding:0 13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jrk .c>b{padding-top:9px;font-size:15px;line-height:22px;font-weight:700}.jrk .c>small{padding-bottom:10px;font-size:13px;line-height:19px;color:var(--sub)}
.jrk .no{grid-column:1/-1;padding:70px 20px;text-align:center;color:var(--sub);line-height:26px}.jrk .no .b{display:inline-block;margin-top:12px;color:var(--ink)}.jrk .mo{height:40px}.jrk .cr{margin-top:20px;text-align:right;font-size:12px;color:var(--sub)}
.jrk .dt{position:sticky;top:76px;max-height:calc(100vh - 92px);overflow:hidden auto;overscroll-behavior:contain;border-radius:22px;background:var(--card);padding:22px;box-shadow:0 0 0 1px var(--line),0 24px 50px -40px #2a2a6a}.jrk .xx{position:absolute;z-index:2;right:12px;top:12px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--soft)}
.jrk .hd{display:grid;grid-template-columns:172px minmax(0,1fr);gap:18px}.jrk .hd .ph{border-radius:15px;aspect-ratio:236/400}.jrk .hd .ph:is(.s0,.s2){aspect-ratio:1}.jrk .hd .ph:is(.s3,.s4){aspect-ratio:236/320}.jrk .hd h3{font-size:20px;line-height:27px;font-weight:800;padding-right:34px}.jrk .hd p{margin:3px 0 10px;color:var(--sub);font-size:14px;line-height:20px}.jrk .hd ul{list-style:none}.jrk .hd li{display:flex;gap:9px;align-items:center;min-height:35px;border-bottom:1px solid var(--line);font-size:14px}.jrk .hd li i{flex:none;width:29px;color:var(--sub)}.jrk .hd li button{flex:1;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jrk .hd li button:hover{color:var(--pri)}.jrk .hd li [aria-current]{color:var(--pri)}.jrk .hd li span{flex:none;color:var(--sub);font-size:13px;white-space:nowrap}
.jrk h4{margin:18px 0 9px;font-size:15px;line-height:22px;font-weight:750}.jrk h4 em{color:var(--pri);margin-left:3px}.jrk .vs{display:flex;flex-wrap:wrap;gap:8px}.jrk .vc.vc{width:66px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px var(--line)}.jrk .vc.on{box-shadow:0 0 0 3px var(--pri)}.jrk .vc .ph{aspect-ratio:236/350}.jrk .vc .ph:is(.s0,.s2){aspect-ratio:1}.jrk .vc .ph:is(.s3,.s4){aspect-ratio:236/290}.jrk .vc svg{width:24px;height:24px}.jrk .vc .np i{display:none}
.jrk .its{display:grid;gap:6px}.jrk .it.it{display:block;padding:9px 13px;border-radius:12px;background:var(--soft)}.jrk .it.on{box-shadow:inset 0 0 0 2px var(--pri)}.jrk .it b{display:block;font-size:14.5px;line-height:21px;font-weight:700}.jrk .it small{display:block;font-size:13px;line-height:19px;color:var(--sub)}.jrk .it .w{color:var(--ink)}.jrk .w1.w1{background:none;box-shadow:inset 0 0 0 1px var(--line)}.jrk .pr{display:flex;justify-content:space-between;gap:10px;margin-top:14px;font-size:14px;color:var(--sub)}.jrk .pr b{color:var(--ink);font-size:15px;white-space:nowrap}.jrk .ac{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
@media(max-width:1500px){.jrk .xs button{padding:0 13px}.jrk .xs b{font-size:15.5px}.jrk .ly:has(.dt:not([hidden])){grid-template-columns:minmax(0,1fr) 430px}}
@media(max-width:1000px){.jrk .ly:has(.dt:not([hidden])){grid-template-columns:minmax(0,1fr)}.jrk .xs.xs.xs{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:12px -16px 14px;padding:1px 16px}.jrk .xs::-webkit-scrollbar,.jrk .ps::-webkit-scrollbar,.jrk .sx::-webkit-scrollbar{display:none}.jrk .xs.xs button{flex:none;height:44px;gap:7px}.jrk .q{flex:1 0 100%;max-width:none}.jrk .ps,.jrk .sx{width:calc(100% + 32px);margin:0 -16px;padding:1px 16px;overflow-x:auto;scrollbar-width:none}.jrk :is(.ps,.sx)>*{flex:none}.jrk .gr{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:11px}
.jrk .dt{position:fixed;z-index:2147483100;inset:0;max-height:none;border-radius:0;padding:78px 18px 40px;box-shadow:none}.jrk .xx{position:fixed;right:14px;top:76px;width:40px;height:40px;box-shadow:0 4px 14px #0002}.jrk .hd{grid-template-columns:132px minmax(0,1fr);gap:14px;align-items:start}.jrk .hd h3{font-size:18px;line-height:25px;padding-right:44px}.jrk .hd li span{display:none}.jrk .ac .b{flex:1}}
@media(prefers-reduced-motion:reduce){.jrk *{transition:none!important}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jrk{--ink:#eceaf3;--sub:#a39fb8;--card:#1f1d28;--soft:#2b2836;--line:#34313f;--pri:#7b5fea;--ph:#5c5b5a}:root:not([data-theme="light"]) .jrk .xs button.on{color:#15141b}:root:not([data-theme="light"]) .jrk .xs .on span{color:#15141bb0}:root:not([data-theme="light"]) .jrk :is(h4 em,.hd li [aria-current]){color:#b5a3ff}}`;
    document.head.appendChild(s);
  }
  window.JamEtcLook = { mount, unmount, at: () => !root || !D ? [] : S.i >= 0 ? [String(ids(S.i))] : [] };
})();
