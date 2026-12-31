/* alarm-map.js — 🔔 알람의 「지도 보기」 팝업 (보던 화면은 그대로 · 처음 울릴 때 gath-alarm.js 가 받음)
 *   window.JamAlarmMap = { open(a, o), close(), warm() }
 *   a = 알람 { id, n:{nm, ic, z:'지역 이름', x, y, k, f, cd} } · o = { s, e: 창 시작 · 끝(ms), snz, done, more: 버튼을 눌렀을 때 (없으면 버튼도 없음), doneT: 버튼 글 }
 *   지역 지도 · 에테라이트 · 캘 것 목록: data/gather/nodes.json (알람 엔진의 data()) · 물고기 지역은 fish.json · 확대는 mapzoom.js (data-pz)
 *   채집수첩에서 쓸 때 더 주는 것: zone(지역 자료) · sub(이름 밑 글) · any(시간 대신 적을 글) · alt([{ t, on, fn }] 다른 캐는 자리) · bell·bellT(알람 버튼) · moreT(자세히 버튼 글) */
(() => {
  if (window.JamAlarmMap) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), F1 = v => (+v).toFixed(1);
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; }, MAP = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const KIND = { legendary: '전설', ephemeral: '환상', unspoiled: '미지', fish: '물고기', big: '터주', king: '터줏대감' };
  let DL = null, cur = null, tick = 0, css = null, ZN = null, ND = null, FZ = null;

  async function zone(nm) {
    nm = String(nm || '').split(' · ')[0]; // 물고기 알람은 「지역 · 낚시터」
    if (!ZN) { const d = await window.JamGathAlarm.data(); ZN = new Map(Object.values(d.zones || {}).map(z => [z.ko, z])); ND = new Map((d.nodes || []).map(n => [n.id, n])); }
    if (ZN.has(nm)) return ZN.get(nm);
    if (!FZ) FZ = fetch('./data/gather/fish.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => new Map(Object.values(d.zones).map(z => [z.ko, z]))).catch(() => { FZ = null; return new Map(); });
    return (await FZ).get(nm);
  }
  const left = ms => { const n = Math.max(1, Math.ceil(ms / 60000)); return n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}` : n + '분'; };
  const hm = t => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  function when() { const e = DL && DL.querySelector('[data-w]'); if (!e || !cur) return; const { s, e: f, any } = cur.o, now = Date.now(); if (any) { e.className = 'jam-w on'; e.textContent = any; return; } if (!s) { e.hidden = true; return; } const on = now >= s && now < f, t = now >= f ? '이번 시간은 끝났어요' : on ? `지금 ${cur.a.n.f ? '낚을' : '캘'} 수 있어요 · ${left(f - now)} 남음 (${hm(f)}까지)` : `${left(s - now)} 뒤에 열려요 (${hm(s)}부터)`; e.className = 'jam-w' + (on ? ' on' : ''); if (e.textContent !== t) e.textContent = t; const z = DL.querySelector('[data-k=snz]'); if (z) z.hidden = now + 300000 >= f; }

  // 텔레포 이름표는 채집 자리와 안 겹치는 쪽으로 (위 · 아래 · 옆)
  function lab() {
    const m = DL && DL.querySelector('.jam-m'), a = m && m.querySelector('.jam-a'), p = m && m.querySelector('.jam-p'); if (!a || !p) return; const M = m.getBoundingClientRect(), k = parseFloat(m.style.getPropertyValue('--pz')) || 1, W = m.clientWidth * k, at = e => [parseFloat(e.style.left) * W / 100, parseFloat(e.style.top) * W / 100], [x, y] = at(a), q = at(p), e = a.querySelector('em'), w = e.offsetWidth; let b = null; if (!M.width) return;
    [['', -w / 2, 13], ['u', -w / 2, -39], ['r', 16, -13], ['l', -16 - w, -13]].forEach(([c, dx, dy], i) => { const r = [x + dx, y + dy, x + dx + w, y + dy + 26]; let v = i * 3 + Math.max(0, Math.min(r[2], q[0] + 26) - Math.max(r[0], q[0] - 26)) * Math.max(0, Math.min(r[3], q[1] + 26) - Math.max(r[1], q[1] - 26)); v += (Math.max(0, 6 - r[0]) + Math.max(0, r[2] - W + 6) + Math.max(0, 6 - r[1]) + Math.max(0, r[3] - W + 6)) * 50; if (!b || v < b[0]) b = [v, c]; }); e.className = b[1];
  }
  async function draw(me) {
    const n = me.a.n; let z = null, bad = false; try { z = me.o.zone || await zone(n.z); } catch (e) { bad = true; } if (cur !== me) return; const box = DL.querySelector('.jam-b');
    if (!z || !z.map) { box.innerHTML = `<p class="jam-e">${bad ? '지도를 못 불러왔어요' : '이 지역은 지도 자료가 없어요'}</p>`; return; }
    const nd = ND && ND.get(me.a.id); let ae = nd && nd.ae && nd.ae.x != null ? nd.ae : null, bd = Infinity; if (!ae) (z.ae || []).forEach(a => { const d = Math.hypot(a.x - n.x, a.y - n.y); if (d < bd) { bd = d; ae = a; } });
    const f = v => (v - 1) * (z.sf || 100) / 41, X = f(n.x), Y = f(n.y), A = ae ? [f(ae.x), f(ae.y)] : null, L = A ? `M${A[0]} ${A[1]}L${X} ${Y}` : '';
    box.innerHTML = `<div class="jam-m" data-pz><div data-pz-layer><img src="${MAP(z.map)}" alt="${esc(n.z)} 지도" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${A ? `<path d="${L}" class="w"/><path d="${L}" class="d"/>` : ''}</svg>${A ? `<span class="jam-a" style="left:${A[0]}%;top:${A[1]}%"><i></i><em>${esc(ae.ko)}</em></span>` : ''}<span class="jam-p" style="left:${X}%;top:${Y}%"><img src="${ICO(n.ic)}" alt=""></span></div></div>`;
    const im = box.querySelector('[data-pz-layer]>img'); im.onerror = () => { if (cur === me) box.innerHTML = '<p class="jam-e">지도를 못 불러왔어요</p>'; }; lab();
    const nm = me.o.zone ? n.pl || '' : nd && nd.name && nd.name.ko || (n.f ? n.z.split(' · ')[1] || '' : ''), g = DL.querySelector('[data-g]'); g.textContent = `${ae ? `「${ae.ko}」 텔레포` : n.z.startsWith('저지 드라바니아') ? '「이딜샤이어」 텔레포 후 이동' : '가까운 에테라이트 없음'}${nm ? ' → ' + nm : ''}${n.f && n.cd ? ` · ${n.cd}` : ''}`;
    const I = nd && !me.o.zone ? (nd.items || []).filter(i => i.id >= 20) : []; if (I.length > 1) DL.querySelector('.jam-i').innerHTML = I.map(i => `<span><img src="${ICO(i.icon)}" alt="">${esc(i.ko)}</span>`).join('');
  }
  function open(a, o) {
    addCss(); close(); const n = a.n, me = cur = { a, o: o || {} }; DL = document.createElement('dialog'); DL.className = 'jam-dl'; DL.setAttribute('aria-label', n.nm + ' 지도');
    const B = (k, t, c) => me.o[k] ? `<button type="button" data-k="${k}"${c ? ` class="${c}"` : ''}>${t}</button>` : '';
    DL.innerHTML = `<div class="jam-c"><header><img src="${ICO(n.ic)}" alt=""><div><h2><b>${esc(n.nm)}</b>${KIND[n.k] ? `<span class="jam-t ${n.k}">${KIND[n.k]}</span>` : ''}</h2><p${me.o.sub ? ' class="w2"' : ''}>${me.o.sub ? esc(me.o.sub) : `${esc(n.z)} · X ${F1(n.x)} Y ${F1(n.y)}`}</p></div><button type="button" class="jam-x" data-k="x" aria-label="닫기"></button></header><p class="jam-w" data-w></p>${me.o.alt && me.o.alt.length > 1 ? `<div class="jam-o" role="group" aria-label="캐는 자리">${me.o.alt.map((x, i) => `<button type="button" data-o="${i}" aria-pressed="${!!x.on}"${x.on ? ' class="on"' : ''}>${esc(x.t)}</button>`).join('')}</div>` : ''}<div class="jam-b"><p class="jam-e">지도 불러오는 중이에요</p></div><p class="jam-g" data-g></p><div class="jam-i"></div><footer>${B('more', me.o.moreT || '자세히 보기')}${B('bell', me.o.bellT || '알람 켜기')}${B('snz', '5분 미루기')}${B('done', me.o.doneT || '캤어요', 'p')}</footer></div>`;
    DL.addEventListener('click', e => { const q = e.target.closest('[data-o]'); if (q) { me.o.alt[+q.dataset.o].fn(); return; } const b = e.target.closest('[data-k]'); if (b) { const k = b.dataset.k, fn = me.o[k]; close(); if (k !== 'x' && fn) fn(); } else if (e.target === DL) close(); });
    DL.addEventListener('close', () => { if (cur === me) close(); }); DL.addEventListener('jampz', lab);
    // 열쇠 입력이 뒤 화면(넘기기 · 닫기)으로 안 새게
    DL.addEventListener('keydown', e => e.stopPropagation()); DL.addEventListener('wheel', e => { const c = e.target.closest('.jam-c'); if (!e.target.closest('.jam-m') && (!c || c.scrollHeight <= c.clientHeight + 1)) e.preventDefault(); }, { passive: false }); // 뒤 화면이 안 내려가게 (지도 위 휠은 mapzoom.js 가 확대)
    document.body.appendChild(DL); DL.showModal(); when(); clearInterval(tick); tick = setInterval(when, 1000); draw(me); const x = DL.querySelector('footer .p') || DL.querySelector('.jam-x'); if (x) x.focus({ preventScroll: true });
  }
  function close() { clearInterval(tick); cur = null; if (DL) { const d = DL; DL = null; try { d.close(); } catch (e) {} d.remove(); } }
  addEventListener('resize', () => lab());

  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jam-map-css'; css.textContent = `
.jam-dl{--ink:#221d3d;--sub:#6b6585;--line:#e9e5f4;--card:#fff;--soft:#f4f2fa;--pri:#6d4fe0;--dk:#221d3d;border:0;padding:0;background:none;color:var(--ink);width:min(720px,calc(100vw - 24px));max-width:none;max-height:none;margin:auto;overflow:visible;font:500 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all}
.jam-dl::backdrop{background:#1a16305c}.jam-dl *{box-sizing:border-box}.jam-dl p,.jam-dl h2{margin:0}
.jam-c{display:flex;flex-direction:column;background:var(--card);border-radius:26px;padding:18px;box-shadow:0 34px 80px -24px #1a163099;max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;animation:jamIn .22s cubic-bezier(.3,.8,.3,1)}@keyframes jamIn{from{opacity:0;transform:translateY(12px)}}
.jam-c header{display:flex;align-items:center;gap:14px;padding:2px 4px 0}.jam-c header>img{flex:none;width:52px;height:52px;border-radius:12px;background:#2a2740}.jam-c header>div{flex:1;min-width:0}.jam-c h2{display:flex;align-items:center;gap:8px;font-size:21px;line-height:29px;font-weight:800;letter-spacing:-.02em}.jam-c h2 b{font-weight:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jam-c header p{font-size:14.5px;line-height:21px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jam-t{flex:none;height:24px;line-height:24px;padding:.5px 10px 0;border-radius:99px;font-size:12.5px;font-weight:700;letter-spacing:0;background:#efeaff;color:#5b3fd0}.jam-t.legendary{background:#fff1d6;color:#8f5300}.jam-t.ephemeral{background:#e2f1fc;color:#1b639f}.jam-t.big,.jam-t.king{background:#fde7ec;color:#b81038}
.jam-x{all:unset;box-sizing:border-box;flex:none;align-self:flex-start;width:38px;height:38px;border-radius:50%;cursor:pointer;background:linear-gradient(currentColor,currentColor) 50%/16px 2px no-repeat,linear-gradient(currentColor,currentColor) 50%/2px 16px no-repeat;transform:rotate(45deg);color:var(--sub)}.jam-x:hover{color:var(--ink);background-color:var(--soft)}
.jam-w{padding:10px 4px 12px;font-size:15px;line-height:22px;font-weight:700;color:#a35f00}.jam-w.on{color:#0e7f52}
.jam-c header p.w2{white-space:normal}
.jam-o{display:flex;gap:6px;overflow-x:auto;flex:none;padding:0 2px 12px;scrollbar-width:thin}.jam-c .jam-o button{all:unset;box-sizing:border-box;flex:none;cursor:pointer;height:34px;line-height:34px;padding:.5px 14px 0;border-radius:99px;background:var(--soft);font-size:13.5px;font-weight:700;white-space:nowrap}.jam-c .jam-o .on{background:var(--dk);color:#fff}.jam-c .jam-o button:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.jam-b{border-radius:18px;background:var(--soft);overflow:hidden;flex:none;width:min(100%,max(260px,calc(100dvh - 340px)));margin:0 auto}.jam-e{height:220px;display:grid;place-items:center;color:var(--sub)}
.jam-m{position:relative;overflow:hidden;aspect-ratio:1;border-radius:18px}.jam-m [data-pz-layer]>img,.jam-m svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block}.jam-m path{fill:none;stroke-linecap:round;vector-effect:non-scaling-stroke}.jam-m .w{stroke:#fff;stroke-width:6}.jam-m .d{stroke:var(--pri);stroke-width:3.500;stroke-dasharray:1 8}
.jam-a,.jam-p{position:absolute;width:0;height:0}.jam-a i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:#2f7fe4;border:3px solid #fff;box-shadow:0 2px 6px #0005}.jam-a em{position:absolute;left:0;top:13px;transform:translateX(-50%);height:26px;line-height:26px;padding:.5px 11px 0;border-radius:99px;background:#1d5fa8;color:#fff;font-style:normal;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px #0004}.jam-a .u{top:-39px}.jam-a .r{left:16px;top:-13px;transform:none}.jam-a .l{left:auto;right:16px;top:-13px;transform:none}
.jam-p{z-index:2}.jam-p img{position:absolute;left:-21px;top:-21px;width:42px;height:42px;border-radius:50%;border:3px solid #fff;background:#2a2740;box-shadow:0 0 0 4px var(--pri),0 6px 16px #0007;max-width:none}.jam-p::before{content:'';position:absolute;left:-25px;top:-25px;width:50px;height:50px;border-radius:50%;background:var(--pri);animation:jamPu 1.8s ease-out infinite}@keyframes jamPu{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(1.9)}}
.jam-g{padding:12px 4px 0;font-size:15.5px;line-height:23px;font-weight:700}.jam-i{display:flex;flex-wrap:wrap;gap:6px;padding-top:10px}.jam-i:empty{display:none}.jam-i span{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 13px 0 5px;border-radius:99px;background:var(--soft);font-size:13.5px;line-height:32px;font-weight:600;white-space:nowrap}.jam-i img{width:24px;height:24px;border-radius:6px;display:block}
.jam-c footer{display:flex;gap:8px;padding-top:14px}.jam-c footer button{all:unset;box-sizing:border-box;flex:1;height:48px;line-height:48px;border-radius:14px;text-align:center;font-size:15px;font-weight:700;white-space:nowrap;cursor:pointer;background:var(--soft)}.jam-c footer button[hidden]{display:none}.jam-c footer .p{background:var(--dk);color:#fff}.jam-c footer button:hover{filter:brightness(.96)}.jam-c button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
@media(max-width:560px){.jam-c{padding:14px;border-radius:22px}.jam-c h2{font-size:18.5px;line-height:26px}.jam-c header{gap:11px}.jam-c header>img{width:46px;height:46px}.jam-i span{height:30px;line-height:30px;font-size:13px}.jam-c footer button{font-size:14.5px}}
@media(prefers-reduced-motion:reduce){.jam-c,.jam-p::before{animation:none}.jam-p::before{opacity:0}}
@media(prefers-color-scheme:dark){.jam-dl{--ink:#eceaf3;--sub:#a9a5ba;--line:#34313f;--card:#1f1d28;--soft:#2a2734;--pri:#8a6ff5;--dk:#6a55d6}.jam-w{color:#f5c97a}.jam-w.on{color:#7fdcab}.jam-t{background:#2e2950;color:#cfc6ff}.jam-t.legendary{background:#3a2d14;color:#f0b455}.jam-t.ephemeral{background:#17324a;color:#8cc8f5}.jam-t.big,.jam-t.king{background:#46213a;color:#ff8fb8}}`; document.head.appendChild(css);
  }
  window.JamAlarmMap = { open, close, warm: () => { try { window.JamGathAlarm.data().catch(() => {}); } catch (e) {} } };
})();
