/* pen.js — Shift + 왼쪽 끌기 = 형광펜 (금세 사라짐 · 저장 안 함)
 *   PPT 화면(종합 피드백 · 1:1 과외 단기/장기 · 심화 피드백 · 입문 강의들)은 저절로 붙음 · 재생기처럼 따로 쓸 곳은 JamPen.on(칸)
 *   Shift 를 누르고 있는 동안은 여러 획이 남아 있고, 떼면 조금 있다가 서서히 사라짐 · 그림판은 그릴 때만 만들고 다 사라지면 치움 */
(function () {
  const PPT = '.tppt,.fbppt,.jdpp,.jlec,.jgl', DECK = new Map();
  const st = document.createElement('style'); st.textContent = '.inkm,.inkm *{cursor:crosshair!important;user-select:none!important;-webkit-user-select:none!important}'; document.head.appendChild(st);
  const over = box => [...document.querySelectorAll(PPT + ',.fbrp')].some(o => o !== box && !o.contains(box) && !box.contains(o)); // 이 칸을 덮은 다른 화면이 있으면 그쪽 차례
  function inkOn(box) {
    const HOLD = 700, FADE = 700; let cv = null, g = null, L = [], cur = null, held = false, raf = 0, ate = 0;
    const clear = () => { cancelAnimationFrame(raf); raf = 0; L = []; cur = null; if (cv) cv.remove(); cv = g = null; };
    const pt = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const make = () => { if (cv) return; const w = box.clientWidth, h = box.clientHeight, d = Math.min(devicePixelRatio || 1, 2); cv = document.createElement('canvas'); cv.className = 'rink'; cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:2147483600;pointer-events:none'; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv._w = w; cv._h = h; box.appendChild(cv); g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = g.lineJoin = 'round'; };
    const line = p => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let k = 1; k < p.length - 1; k++) g.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); const z = p[p.length - 1]; g.lineTo(z[0] + (p.length < 2 ? .01 : 0), z[1]); };
    const draw = now => { raf = 0; if (!cv) return; if (!box.isConnected || box.clientWidth !== cv._w || box.clientHeight !== cv._h) { clear(); return; }
      L = L.filter(q => !q.end || now - q.end < HOLD + FADE); if (!L.length) { clear(); return; } g.clearRect(0, 0, cv._w, cv._h);
      L.forEach(q => { const a = q.end ? Math.min(1, 1 - (now - q.end - HOLD) / FADE) : 1; g.globalAlpha = a * .9; g.shadowColor = 'rgba(255,59,48,.9)'; g.shadowBlur = 14; g.strokeStyle = '#ff3b30'; g.lineWidth = 7; line(q.p); g.stroke(); g.shadowBlur = 0; g.globalAlpha = a; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; line(q.p); g.stroke(); }); g.globalAlpha = 1;
      if (cur || L.some(q => q.end)) go(); };
    const go = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const fade = () => { const n = performance.now(); L.forEach(q => { if (q !== cur && !q.end) q.end = n; }); go(); };
    const hold = v => { if (held === v) return; held = v; box.classList.toggle('inkm', v); if (v) L.forEach(q => { if (q.end && performance.now() - q.end < HOLD) q.end = 0; }); else if (L.length) fade(); };
    const down = e => { if (!e.shiftKey || e.button !== 0 || e.pointerType === 'touch') return; e.stopImmediatePropagation(); hold(true); make(); cur = { p: [pt(e)], end: 0 }; L.push(cur); try { box.setPointerCapture(e.pointerId); } catch (x) {} go(); };
    const move = e => { if (!cur) { if (held && !e.shiftKey) hold(false); return; } e.stopImmediatePropagation(); (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(q => { const a = pt(q), z = cur.p[cur.p.length - 1]; if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 1.5) cur.p.push(a); }); go(); };
    const up = e => { if (!cur) return; e.stopImmediatePropagation(); cur = null; ate = performance.now(); if (!e.shiftKey) hold(false); if (!held) fade(); };
    const eat = e => { if (cur || (e.shiftKey && e.button === 0) || (e.type === 'click' && performance.now() - ate < 60)) { e.preventDefault(); e.stopImmediatePropagation(); } }; // 필기 중에는 버튼 · 재생바 · 글자 고르기가 안 눌리게
    const kd = e => { if (!box.isConnected && DECK.has(box)) { DECK.get(box)(); DECK.delete(box); return; } if (e.key !== 'Shift' || e.repeat) return; const a = document.activeElement || {}; if (/^(TEXTAREA|SELECT|INPUT)$/.test(a.tagName || '') || a.isContentEditable || over(box) || !box.getClientRects().length) return; hold(true); }, ku = e => { if (e.key === 'Shift') hold(false); }, bl = () => { cur = null; hold(false); };
    const B = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['mousedown', eat], ['click', eat], ['dblclick', eat]]; B.forEach(q => box.addEventListener(q[0], q[1], true)); document.addEventListener('keydown', kd, true); document.addEventListener('keyup', ku, true); window.addEventListener('blur', bl);
    return () => { clear(); box.classList.remove('inkm'); B.forEach(q => box.removeEventListener(q[0], q[1], true)); document.removeEventListener('keydown', kd, true); document.removeEventListener('keyup', ku, true); window.removeEventListener('blur', bl); };
  }
  // 열려 있는 PPT 에 저절로: Shift 를 누르거나 Shift + 누르기를 할 때 한 번만 붙임
  const add = o => { if (o && !DECK.has(o)) DECK.set(o, inkOn(o)); };
  addEventListener('keydown', e => { if (e.key !== 'Shift' || e.repeat) return; add([...document.querySelectorAll(PPT)].filter(o => o.getClientRects().length).pop()); }, true);
  addEventListener('pointerdown', e => { if (e.shiftKey && e.target.closest) add(e.target.closest(PPT)); }, true);
  window.JamPen = { on: inkOn };
})();
