/* review-deep.js — 「🔬 심화 피드백」 (📈 공대 발전노트 안의 두 번째 보기)
 *   여러 날 같은 곳에서 막힐 때: 그 벽 구간만 떼어 우리 트라이 기록으로 다시 세고(사망 시각 · 원인 · 화염구 같은 핵심 점검),
 *   deep-data.js 에 적은 택틱(초 단위 흐름 · 롤별 자리 · 무늬별 자리)과 함께 페이지 + PPT 로 보여 줌.
 *   레이드를 늘릴 때는 deep-data.js 에 존 하나만 더 적으면 됨. 화면에는 이름을 쓰지 않음(롤만). */
(() => {
  const VER = 1, LS = 'jamkeon.deep.v' + VER;
  // 판마다 계산 방식(타임라인 · 채점)을 바꾸면 올림 → 브라우저에 저장된 예전 계산을 버리고 다시 셈
  const CALC_V = 6;
  // deep-data.js 의 시간표 · 채점 규칙이 바뀌어도 저절로 다시 셈 (손으로 올리는 걸 빠뜨려 「번개」가 한 번만 보이던 것)
  const sigOf = C => { if (C._sig) return C._sig; const t = JSON.stringify([C.mechs, C.fireIn, C.win, C.anchor, C.check, C.cmp], (k, v) => typeof v === 'function' || v instanceof RegExp ? String(v) : v) || ''; let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; Object.defineProperty(C, '_sig', { value: h.toString(36) }); return C._sig; };
  const MEM = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { const ks = Object.keys(MEM); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete MEM[k]); localStorage.setItem(LS, JSON.stringify(MEM)); } catch (e) {} };
  const ROLE = j => /^(PLD|WAR|DRK|GNB|GLA|MRD)$/.test(j) ? '탱' : /^(WHM|SCH|AST|SGE|CNJ)$/.test(j) ? '힐' : /^(MNK|DRG|NIN|SAM|RPR|VPR|PGL|LNC|ROG)$/.test(j) ? '근딜' : j ? '원딜' : '?';
  const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const sec = t => (t < 0 ? '−' : '+') + (Math.round(Math.abs(t) * 10) / 10) + '초';
  const cfgOf = z => (window.JAM_DEEP || {})[z] || null;
  const STATE = new Map();

  /* ---------- 판 하나 세기 ---------- */
  const posAt = (P, s) => { if (!P || !P.length) return null; let i = 0; while (i < P.length && P[i][0] <= s) i++;
    if (i === 0) return P[0]; if (i >= P.length) return P[P.length - 1]; const a = P[i - 1], b = P[i], u = (s - a[0]) / Math.max(.01, b[0] - a[0]); return [s, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, b[3], b[4]]; };
  const r1 = v => Math.round(v * 10) / 10;
  // 기록 속 사람 → 작전판 칸 (MT · OT · H1 · H2 · D1 · D2 근딜 · D3 · D4 원딜) — 이름은 남기지 않음
  function slotMap(sum, T0) {
    const P = sum.players || [], pos = sum.pos || {}, by = { T: [], H: [], M: [], R: [] };
    P.forEach(p => { const r = ROLE(p.job); (r === '탱' ? by.T : r === '힐' ? by.H : r === '근딜' ? by.M : by.R).push(p); });
    const y = p => { const q = posAt(pos[String(p.id)], T0 / 1000 + 4); return q ? q[2] : 0; };
    by.T.sort((a, b) => y(a) - y(b)); // 보스 북쪽(앞)에 선 탱커 = MT
    // 공대에서 정한 자리표(공격대 「⇄ 자리 정하기」)가 있으면 그게 먼저 · 여덟 칸이 다 맞을 때만
    { let S0 = null; try { S0 = window.JamLive && window.JamLive.slotMap ? window.JamLive.slotMap(P.map(p => String(p.name || ''))) : null; } catch (e) {}
      if (S0) { const o = {}, use = new Set(); P.forEach(p => { const k = S0[String(p.name || '')], q = k === 'T1' ? 'MT' : k === 'T2' ? 'OT' : k, r = ROLE(p.job); if (q && !use.has(q) && (q[0] === 'H' ? r === '힐' : q[0] === 'D' ? r === '근딜' || r === '원딜' : r === '탱')) { o[String(p.id)] = q; use.add(q); } }); if (use.size === P.length && P.length === 8) return o; } }
    const out = {}, put = (L, ks) => L.forEach((p, i) => { if (ks[i]) out[String(p.id)] = ks[i]; });
    put(by.T, ['MT', 'OT']); put(by.H, ['H1', 'H2']);
    const D = by.M.concat(by.R); const dk = ['D1', 'D2', 'D3', 'D4']; let mi = 0, ri = 2;
    D.forEach(p => { const isM = by.M.includes(p); let k = isM ? (mi < 2 ? dk[mi++] : dk[ri++]) : (ri < 4 ? dk[ri++] : dk[mi++]); if (k) out[String(p.id)] = k; });
    return out;
  }
  const RR = k => k === 'MT' || k === 'OT' ? 'T' : k[0] === 'H' ? 'H' : 'D';
  function snap(sum, T0, SM, tms, bad, z, k) {
    const has = (p, n, t) => (p.dbf || []).some(b => b.n === n && (b.b || []).some(q => q[0] <= t && t <= q[1]));
    const pl = (sum.players || []).map(p => { const id = String(p.id), s = SM[id]; if (!s) return null; const q = posAt((sum.pos || {})[id], tms / 1000); if (!q) return null;
      const dd = (sum.deaths || []).some(x => String(x.id) === id && x.t <= tms + 50), db = [has(p, '얼음발톱', tms) && '🧊 얼음', has(p, '화염뿔', tms) && '🔥 불', has(p, '번개날개', tms) && '⚡ 번개'].filter(Boolean).join('|');
      return [s, RR(s), r1(q[1]), r1(q[2]), r1(q[3] || 0), dd ? 1 : 0, db, bad.includes(id) ? 1 : 0]; }).filter(Boolean);
    const wm = (sum.wm || []).filter(m => m[0] >= 0 && m[2] != null).slice(0, 8).map(m => ({ i: +m[1], x: m[2], y: m[3] }));
    return { k, rt: r1((tms - T0) / 1000), pl, z: z || [], wm };
  }
  function snaps(sum, T0, C) {
    if (!C.cmp || !sum.pos) return [];
    const SM = slotMap(sum, T0), out = [], seen = new Set(), P = sum.players || [];
    const has = (p, n, t) => (p.dbf || []).some(b => b.n === n && (b.b || []).some(q => q[0] <= t && t <= q[1]));
    const dead = (p, t) => (sum.deaths || []).some(x => String(x.id) === String(p.id) && x.t < t);
    // 화염구: 그때 얼음발톱이 있는데 같이 안 맞은 사람
    let fn = 0;
    (sum.te || []).forEach(q => { if (seen.has('ice') || q[3] !== '0005' || q[0] < T0 + 8000 || q[0] > T0 + 60000) return; fn++;
      if (C.fireIn && !C.fireIn[fn - 1]) return; // Out 불은 얼음 가진 사람이 안 맞는 게 정석
      const hit = q[0] + 5100, miss = P.filter(p => !dead(p, hit) && has(p, '얼음발톱', hit - 300) && !(p.dbf || []).some(b => b.n === '얼음발톱' && (b.b || []).some(x => Math.abs(x[1] - hit) < 1500))).map(p => String(p.id));
      if (!miss.length) return; const tp = posAt((sum.pos || {})[String(q[2])], hit / 1000);
      seen.add('ice'); out.push(snap(sum, T0, SM, hit - 250, miss, tp ? [{ n: '화염구', sh: { k: 'c', r: 4 }, x: r1(tp[1]), y: r1(tp[2]), kind: 'hit', label: '화염구' }] : [], 'ice')); });
    const KD = [['lit', /번개 사슬/], ['beam', /열전자 광선/], ['claw', /발톱/], ['cau', /인두질|유성 폭풍/]];
    (sum.deaths || []).filter(x => x.t >= T0 && x.t <= T0 + C.win[1] * 1000).sort((a, b) => a.t - b.t).forEach(x => {
      const kd = KD.find(([, re]) => re.test(x.by || '')); if (!kd || seen.has(kd[0]) || (kd[0] === 'claw' && x.t < T0 + 50000)) return; seen.add(kd[0]);
      const same = (sum.deaths || []).filter(y => Math.abs(y.t - x.t) < 1500 && kd[1].test(y.by || '')).map(y => String(y.id));
      out.push(snap(sum, T0, SM, x.t - 350, same, [], kd[0])); });
    return out;
  }
  // 우리 플레이 타임라인: 기믹마다 성공/실패 + 칸(MT·OT…)별 디버프 줄 · 사망 — 이름 없음
  function tline(sum, T0, C) {
    const SM = slotMap(sum, T0), P = sum.players || [], last = ((sum.dur || 0) - T0) / 1000, rel = t => r1((t - T0) / 1000);
    const dsAll = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000).map(x => ({ s: SM[String(x.id)], rt: rel(x.t), by: KN(x.by || '') || '?' })).filter(x => x.s);
    const ev = [];
    (C.mechs || []).forEach(([ic, n, t, a, b, re]) => {
      if (last < t - .5) { ev.push([ic, n, t, 'na', []]); return; }
      const who = dsAll.filter(d => d.rt >= a && d.rt <= b && re.test(d.by)).map(d => d.s);
      ev.push([ic, n, t, who.length ? 'bad' : 'ok', [...new Set(who)].map(x => x + ' 💀')]); });
    const has = (p, nm, t) => (p.dbf || []).some(q => q.n === nm && (q.b || []).some(x => x[0] <= t && t <= x[1]));
    const dead = (p, t) => (sum.deaths || []).some(x => String(x.id) === String(p.id) && x.t < t);
    let fk = 0;
    (sum.te || []).filter(q => q[3] === '0005' && q[0] >= T0 && q[0] <= T0 + 60000).forEach(q => {
      const hit = q[0] + 5100, t = rel(hit); fk++;
      if (hit > (sum.dur || 0)) { ev.push(['🔥', '화염구 ' + fk, t, 'na', []]); return; }
      const isIn = !C.fireIn || C.fireIn[fk - 1], tg = SM[String(q[2])];
      const iceN = P.filter(p => SM[String(p.id)] && !dead(p, hit) && has(p, '얼음발톱', hit - 300)).length;
      const miss = isIn ? P.filter(p => SM[String(p.id)] && !dead(p, hit) && has(p, '얼음발톱', hit - 300) && !(p.dbf || []).some(b => b.n === '얼음발톱' && (b.b || []).some(x => Math.abs(x[1] - hit) < 1500))).map(p => SM[String(p.id)] + ' 🧊 남음') : [];
      const fd = dsAll.filter(d => d.rt > t - 1.5 && d.rt < t + 4.5 && /화염/.test(d.by)).map(d => d.s + ' 💀');
      const bad = miss.length || fd.length, tag = C.fireIn ? (isIn ? 'In' : 'Out') : '';
      ev.push(['🔥', '화염구 ' + fk, t, bad ? 'bad' : 'ok', bad ? (tag ? [tag].concat(fd, miss) : fd.concat(miss)) : (tag ? [isIn ? `In · 얼음 ${iceN}명 같이 맞아 지움` : `Out · ${tg ? tg + ' ' : '줄 대상 '}혼자`] : [])]); });
    // 얼음구: 맞은 기록을 2초 넘게 떨어진 묶음으로 나눠 하나씩 (얼음구로 쓰러졌으면 실패)
    const ib = (sum.er || []).filter(r => r[1] === '얼음구' && r[0] >= T0 + C.win[0] * 1000 && r[0] <= T0 + C.win[1] * 1000).sort((x, y) => x[0] - y[0]);
    let ik = 0, prv = -1e9, cur = null;
    ib.forEach(r => { const t = rel(r[0]), who = SM[String(r[6])];
      if (r[0] - prv > 2000) { ik++; cur = ['🧊', '얼음구 ' + ik, t, 'ok', []]; ev.push(cur); }
      prv = r[0];
      const fd = dsAll.filter(d => d.rt > t - 1 && d.rt < t + 4.5 && /얼음구/.test(d.by) && (!who || d.s === who) && !ib.some(q => q[0] > r[0] && q[6] === r[6] && rel(q[0]) <= d.rt)).map(d => d.s + ' 💀');
      if (fd.length) { cur[3] = 'bad'; fd.forEach(x => { if (!cur[4].includes(x)) cur[4].push(x); }); }
      else if (who && !cur[4].includes(who + ' 🧊 받음')) cur[4].push(who + ' 🧊 받음'); });
    if (ik) { const i0 = ev.findIndex(e => e[1] === '얼음구'); if (i0 >= 0) ev.splice(i0, 1); }
    ev.sort((x, y) => x[2] - y[2]);
    const ln = {};
    P.forEach(p => { const k = SM[String(p.id)]; if (!k) return;
      const iv = nm => (p.dbf || []).filter(q => q.n === nm).flatMap(q => (q.b || []).map(x => [rel(x[0]), rel(x[1])])).filter(x => x[1] >= C.win[0] && x[0] <= C.win[1]);
      const d = dsAll.filter(x => x.s === k); ln[k] = { i: iv('얼음발톱'), f: iv('화염뿔'), l: iv('번개날개'), d: d.map(x => [x.rt, x.by]) }; });
    return { ev, ln, end: r1(Math.min(last, C.win[1])) };
  }
  function one(sum, C) {
    const a = (sum.ec || []).find(c => c[1] === C.anchor) || (sum.er || []).find(r => r[1] === C.anchor);
    const dur = (sum.dur || 0) / 1000;
    if (!a) return { r: 0, dur, pct: sum.bossPct };
    const T0 = a[0], J = {}; (sum.players || []).forEach(p => { J[String(p.id)] = p.job; });
    const de = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000 && x.t <= T0 + C.win[1] * 1000)
      .map(x => ({ rt: Math.round((x.t - T0) / 100) / 10, by: KN(x.by || '') || '?', ro: ROLE(J[String(x.id)]) }));
    let ck = null; try { ck = C.check ? C.check.call(C, sum, T0) : null; } catch (e) { console.warn('[deep check]', e); }
    let sn = []; try { sn = snaps(sum, T0, C); sn.forEach(s => { s.pat = ck && ck.pat; }); } catch (e) { console.warn('[deep snap]', e); }
    let tl = null; try { tl = tline(sum, T0, C); } catch (e) { console.warn('[deep tl]', e); }
    return { r: 1, T0s: Math.round(T0 / 100) / 10, dur, last: dur - T0 / 1000, pct: sum.bossPct, de, ck, sn, tl, n8: (sum.players || []).length };
  }
  function load(S, api) {
    const P = S.opt.pick, C = cfgOf(P.zone), key = P.R.map(g => g.list.map(x => x.id).join(',')).join('|') + '|' + (window.JamLive && window.JamLive.slotSig ? window.JamLive.slotSig() : '');
    let st = STATE.get(key); if (st) return st;
    const all = P.R.flatMap((g, ri) => g.list.map((x, k) => Object.assign({}, x, { ri, day: g.day, no: k + 1 })));
    st = { all, k: 0, n: all.length, res: {}, done: 0 }; STATE.set(key, st);
    if (!window.JamLive || !window.JamLive.getSum) { st.done = 1; st.err = 1; return st; }
    const Q = all.slice(), sg = () => window.JamLive.slotSig ? window.JamLive.slotSig() : '', mk = x => `${x.id}|${C.v}|${CALC_V}.${sigOf(C)}|${sg()}`;
    const work = async () => { if (window.JamLive.slReady) await window.JamLive.slReady(); for (;;) { const x = Q.shift(); if (!x) return;
      if (MEM[mk(x)]) { st.res[x.id] = MEM[mk(x)]; st.k++; continue; }
      try { const sum = await window.JamLive.getSum(x.id, x.m); if (sum) { const r = one(sum, C); st.res[x.id] = r; MEM[mk(x)] = r; } } catch (e) { console.warn('[deep]', x.id, e && e.message); }
      st.k++; document.querySelectorAll('.jdp-prog').forEach(n => { n.textContent = `트라이 기록 읽는 중 ${st.k} / ${st.n}…`; }); } };
    st.p = Promise.all([work(), work(), work(), work()]).then(() => { save(); st.done = 1;
      const s = STATE.cur; if (s && s.el && s.el.isConnected && s._pgSub === 'deep' && s._api) s._api.render(s); });
    return st;
  }

  /* ---------- 숫자 모으기 ---------- */
  function model(S, st) {
    const C = cfgOf(S.opt.pick.zone), T = st.all.map(x => Object.assign({}, x, st.res[x.id] || {})).filter(t => t.n8 == null || t.n8 >= 8);
    const R = T.filter(t => t.r), best = R.length ? Math.min(...R.map(t => t.pct).filter(v => v != null)) : null;
    const D = R.flatMap(t => (t.de || []).map(d => Object.assign({ ti: t }, d)));
    const by = new Map(); D.forEach(d => { const g = by.get(d.by) || by.set(d.by, { k: d.by, L: [] }).get(d.by); g.L.push(d); });
    const causes = [...by.values()].sort((a, b) => b.L.length - a.L.length);
    const ice = R.reduce((a, t) => { const c = t.ck && t.ck.ice; if (c) { a.need += c.need; a.took += c.took; } return a; }, { need: 0, took: 0 });
    const pat = {}; R.forEach(t => { const p = t.ck && t.ck.pat; if (p) pat[p] = (pat[p] || 0) + 1; });
    const cau = R.filter(t => t.ck && t.ck.cau).length;
    const t0s = R.map(t => t.T0s).filter(Boolean).sort((a, b) => a - b), t0m = t0s.length ? t0s[Math.floor(t0s.length / 2)] : null;
    // 판마다 「첫 사망」이 벽 구간 몇 초에서 났나 → 어디가 진짜 벽인지
    const fst = R.map(t => (t.de || []).filter(d => d.rt > 0).sort((a, b) => a.rt - b.rt)[0]).filter(Boolean);
    // 한눈에 보기: 실수 종류마다 가장 최근 판의 장면 하나
    const picks = Object.keys(C.cmp || {}).map(k => { const L = R.filter(t => (t.sn || []).some(s => s.k === k)); if (!L.length) return null; const t = L[L.length - 1]; return { k, n: L.length, t, sn: t.sn.find(s => s.k === k) }; }).filter(Boolean).sort((a, b) => a.sn.rt - b.sn.rt);
    const patTop = +(Object.entries(pat).sort((a, b) => b[1] - a[1])[0] || [2])[0] || 2;
    return { C, T, R, best, D, causes, ice, pat, cau, t0m, fst, picks, patTop };
  }

  /* ---------- 그림: 무늬별 경기장 ---------- */
  const clk = (h, r) => { const a = h / 12 * 2 * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  function arena(C, p, big, dk) {
    const K = dk ? ['#1a1d25', '#3a4150', '#a3a9b8', '#fff', '#c9cedb'] : ['#f4f2fb', '#c9c3e0', '#9a95b5', '#3b2e5a', '#6b6480'];
    const R = C.arena || 20, W = C.way || {}, f = v => (+v).toFixed(1);
    const band = (h, g, col, dl) => { const d = clk(h, 29), ux = g[0] - d[0], uy = g[1] - d[1], L = Math.hypot(ux, uy) || 1, u = [ux / L, uy / L], n = [-u[1], u[0]], w = 5, len = 64;
      const pts = [[d[0] + n[0] * w, d[1] + n[1] * w], [d[0] + u[0] * len + n[0] * w, d[1] + u[1] * len + n[1] * w], [d[0] + u[0] * len - n[0] * w, d[1] + u[1] * len - n[1] * w], [d[0] - n[0] * w, d[1] - n[1] * w]];
      return `<polygon class="bd" style="animation-delay:${dl}ms" points="${pts.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${col}" fill-opacity=".34" stroke="${col}" stroke-opacity=".7" stroke-width=".4" clip-path="url(#jdpc${p.n})"/>`; };
    const wm = Object.entries(W).map(([k, v]) => `<g class="wm"><circle cx="${f(v[0])}" cy="${f(v[1])}" r="1.9" fill="none" stroke="#8b86a8" stroke-width=".35"/><text x="${f(v[0])}" y="${f(v[1]) * 1 + .9}" text-anchor="middle" font-size="2.4" font-weight="800" fill="#8b86a8">${k}</text></g>`).join('');
    const drg = p.dr.map(h => { const d = clk(h, 29), k = p.first.includes(h) ? (p.first.indexOf(h) ? '②' : '①') : '③'; const lab = k === '③' ? '마지막' : '먼저';
      return `<g><circle cx="${f(d[0])}" cy="${f(d[1])}" r="3.1" fill="${k === '③' ? '#e0a020' : '#e0602c'}"/><text x="${f(d[0])}" y="${f(d[1] + 1.2)}" text-anchor="middle" font-size="3.4" font-weight="900" fill="#fff">${k}</text><text x="${f(d[0])}" y="${f(d[1] + (d[1] > 0 ? 5.6 : -4.2))}" text-anchor="middle" font-size="2.3" font-weight="800" fill="${K[4]}">${h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시'} · ${lab}</text></g>`; }).join('');
    const spot = (v, t, c, r) => `<g><circle cx="${f(v[0])}" cy="${f(v[1])}" r="${r}" fill="${c}"/><text x="${f(v[0])}" y="${f(v[1] + .9)}" text-anchor="middle" font-size="2.3" font-weight="900" fill="#fff">${t}</text></g>`;
    return `<svg class="ar${big ? ' big' : ''}" viewBox="-36 -36 72 72" role="img" aria-label="${esc(p.name)} 자리 그림"><defs><clipPath id="jdpc${p.n}"><circle r="${R + .5}"/></clipPath></defs>
      <circle r="${R}" fill="${K[0]}" stroke="${K[1]}" stroke-width=".6"/><text y="${-R - 1.4}" text-anchor="middle" font-size="2.6" font-weight="800" fill="${K[2]}">북</text>
      ${p.first.map((h, i) => band(h, p.g1, '#e0602c', i * 120)).join('')}${band(p.last, p.g2, '#e0a020', 360)}
      ${wm}<circle r="2.6" fill="${dk ? '#8a3a44' : '#3b2e5a'}"/><text y="-3.6" text-anchor="middle" font-size="2.2" font-weight="800" fill="${K[3]}">보스</text>
      ${p.pur.map(v => spot(v, '보라', '#8a5cd6', 2.4)).join('')}${spot(p.grp, '무리', '#d0547a', 3.4)}${spot(p.g1, '초록1', '#1f9d55', 3)}${spot(p.g2, '초록2', '#1f9d55', 3)}${drg}</svg>`;
  }

  /* ---------- 3D 장면 (다시보기 3D 엔진 그대로 · replay3d.js) ---------- */
  const SLOTS = C => C.slots || [];
  const RL = { T: 'T', H: 'H', D: 'D' };
  const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  // 이상 동선: 칸마다 [시각, x, y] 목록 (빈 칸 {} = 모두 그 자리에서 대기)
  function track(C, pat) {
    const P = C.plan(pat), T = {}, cur = {};
    SLOTS(C).forEach(s => { T[s[0]] = []; });
    P.pos.forEach(([t, o]) => { const ks = Object.keys(o);
      SLOTS(C).forEach(([k]) => { if (o[k]) { cur[k] = o[k]; T[k].push([t, o[k][0], o[k][1]]); } else if (!ks.length && cur[k]) T[k].push([t, cur[k][0], cur[k][1]]); }); });
    return { P, T };
  }
  const lerpT = (L, t) => { if (!L.length) return [0, 0]; if (t <= L[0][0]) return [L[0][1], L[0][2]]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; if (t <= b[0]) { const u = b[0] > a[0] ? ease((t - a[0]) / (b[0] - a[0])) : 1; return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } } const z = L[L.length - 1]; return [z[1], z[2]]; };
  const wmList = C => Object.entries(C.way || {}).map(([k, v], i) => ({ i: ['A', 'B', 'C', 'D', '1', '2', '3', '4'].indexOf(k) < 0 ? i : ['A', 'B', 'C', 'D', '1', '2', '3', '4'].indexOf(k), x: v[0], y: v[1] }));
  const face = (x, y, bx, by) => Math.atan2(bx - x, by - y);
  function bossEn(C, t, dr) {
    const B = C.boss || { n: '보스', x: 0, y: 0, h: Math.PI }, en = [{ id: 'boss', x: B.x, y: B.y, h: B.h, n: B.n, k: 'boss' }];
    if (t >= 3 && dr) dr.forEach((d, i) => en.push({ id: 'dr' + i, x: d[0], y: d[1], h: face(d[0], d[1], 0, 0), n: '용', k: 'add', lbl: '용' }));
    return en;
  }
  function idealScene(C, TR, t, fo) {
    const P = TR.P, pl = SLOTS(C).map(([k, lab, r]) => { const q = lerpT(TR.T[k], t), db = P.db.filter(d => d[0] === k && d[2] <= t && t < d[3]).map(d => ({ n: d[1].split(' ')[0], r: '' }));
      return { id: k, x: q[0], y: q[1], h: face(q[0], q[1], 0, 0), role: RL[r], slot: lab, name: '', db, fo: fo === k }; });
    const at = id => { const p = pl.find(q => q.id === id); return p ? [p.x, p.y] : [0, 0]; };
    const isBH = q => q[2].label === '블랙홀', bh = P.z.filter(q => isBH(q) && t >= q[0] - .55 && t < q[1] + .65).map(([a, b, o]) => ({ x: o.x, y: o.y, r: o.sh.r, q: t - a, o: t - b, l: b - a })); // 블랙홀은 장판 대신 소용돌이로
    const z = P.z.filter(q => !isBH(q) && q[0] <= t && t <= q[1]).map(([a, b, o]) => Object.assign({}, o, { u: Math.min(1, (t - a) / Math.max(.1, b - a)), a: o.kind === 'hit' ? Math.max(.25, 1 - (t - a) / Math.max(.1, b - a) * .6) : 1 }));
    const mk = P.mk.filter(m => m[3] <= t && t < m[4]).map(m => ({ id: m[0], s: m[1], c: m[2] }));
    const te = P.te.filter(q => q[1] <= t && t < q[2]).map(q => ({ a: [0, 0], b: at(q[0]), f: 1 }));
    const cs = (C.steps || []).filter(s => s.c != null && s.c <= t && t < s.t).map(s => ({ n: s.w.split(' (')[0], s: s.c * 1000, e: s.t * 1000 }));
    const beam = (P.beam || []).filter(b => t >= b[0] - 1.6 && t <= b[0] + .9).map(([a, k, r, n]) => { const q = lerpT(TR.T[k], Math.min(t, a)), pre = t < a; return { x: q[0], y: q[1], r, n, pre, u: pre ? 1 - (a - t) / 1.6 : 1, age: pre ? 0 : (t - a) * 1000 }; }); // 다시보기와 같은 「머리 위로 떨어지는 빔」
    return { t: t * 1000, pl, en: bossEn(C, t, P.dragons), z, bh, beam, wm: wmList(C), mk, te, casts: cs, nm: true, claw: (C.claw || []).filter(c => t > c[0] - .5 && t < c[0] + .62).map(c => { const q = at(c[1]); return { b: 'boss', x: q[0], y: q[1], i: c[2], q: t - c[0] }; }) };
  }
  // 기록 장면 (one() 이 남긴 snaps) — 이름 없이 칸 이름만
  function snapScene(C, sn) {
    const pl = sn.pl.map(q => ({ id: q[0], x: q[2], y: q[3], h: q[4], role: q[1], slot: (SLOTS(C).find(s => s[0] === q[0]) || [0, q[0]])[1], name: '', dd: !!q[5], db: (q[6] ? q[6].split('|') : []).map(n => ({ n, r: '' })), hit: !!q[7], fo: !!q[7] }));
    const z = (sn.z || []).map(o => Object.assign({ u: 1, a: 1 }, o));
    return { t: sn.rt * 1000, pl, en: bossEn(C, sn.rt, ((C.pats || []).find(p => p.n === sn.pat) || { dr: [] }).dr.map(h => clk(h, 29))), z, wm: sn.wm && sn.wm.length ? sn.wm : wmList(C), mk: [], te: [], casts: [], nm: true, claw: (C.claw || []).filter(c => Math.abs(c[0] - sn.rt) < .8).slice(0, 1).map(c => { const q = pl.find(p => p.hit); return q ? { b: 'boss', x: q.x, y: q.y, i: c[2], q: .12 } : null; }).filter(Boolean) };
  }
  // 3D 못 띄울 때: 위에서 본 그림
  function svgScene(C, SC) {
    const R = C.arena || 20, f = v => (+v).toFixed(1), col = { T: '#3d8fe0', H: '#1f9d55', D: '#d24545' };
    const zs = (SC.z || []).map(z => z.sh.k === 'c' ? `<circle cx="${f(z.x)}" cy="${f(z.y)}" r="${z.sh.r}" fill="${z.kind === 'hit' ? '#ff3b30' : '#ff7a1a'}" fill-opacity=".28"/>` : '').join('') + (SC.bh || []).filter(b => b.q >= 0 && b.o < 0).map(b => `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${b.r}" fill="#3b0f78" fill-opacity=".7" stroke="#a78bfa" stroke-width=".3"/>`).join('') + (SC.beam || []).map(b => `<circle cx="${f(b.x)}" cy="${f(b.y)}" r="${b.r}" fill="#7fe3ff" fill-opacity="${b.pre ? .3 : .55}" stroke="#0a6a8a" stroke-width=".3"/>`).join('');
    const pls = (SC.pl || []).map(p => `<g><circle cx="${f(p.x)}" cy="${f(p.y)}" r="1.3" fill="${p.dd ? '#888' : col[p.role] || '#888'}" stroke="${p.hit ? '#ff2030' : '#fff'}" stroke-width="${p.hit ? .6 : .3}"/><text x="${f(p.x)}" y="${f(+p.y - 1.9)}" font-size="1.9" text-anchor="middle" font-weight="800" fill="#fff">${esc(p.slot)}</text></g>`).join('');
    return `<svg viewBox="-32 -32 64 64" style="width:100%;height:100%"><circle r="${R}" fill="#1d3a2e" stroke="#4d8a6c" stroke-width=".5"/>${zs}${(SC.wm || []).map(w => `<text x="${f(w.x)}" y="${f(w.y + .8)}" font-size="2.2" text-anchor="middle" fill="#cfe" font-weight="800">${'ABCD1234'[w.i] || ''}</text>`).join('')}<circle r="2.4" fill="#221d3d" stroke="#fff" stroke-width=".3"/>${pls}</svg>`;
  }
  async function mount3(el, C, zone, close) {
    if (!window.JamReplay3D) throw new Error('3D 없음');
    return window.JamReplay3D.mount(el, { close: !!close, R: C.arena || 20, cx: 0, cy: 0, light: true, boss: (C.boss && C.boss.n) || '', zone, players: SLOTS(C).map(([k, lab, r]) => ({ id: k, name: '', role: RL[r], slot: lab })) });
  }
  /* ---------- 화면 ---------- */
  // 한눈에 보기(밝은 발표 화면) + 페이지(다시보기 재생기)
  const CAST_CSS = `
/* ===== 경기 중계 (시안 C) : 페이지 .jdp.cast · 한눈에 보기 .jdpp.cast ===== */
.cast{--bg:#f4f3f8;--pn:#fff;--ln:#dcd6e8;--rd:#e23d5b;--gn:#1c8a57;--yl:#5b3fd1;--bl:#2f6fc0;--tx:#221c33;--sb:#6b6380;letter-spacing:-.015em;font-variant-numeric:tabular-nums}
.cast .fh{font-weight:850;letter-spacing:-.01em}
/* 어디서 막히나: 전투 전체 → 85초 */
.cast .wm{position:relative;color:var(--tx);font-size:1em}
.cast .wm .wf{position:relative;height:3.9em}
.cast .wm .ph{position:absolute;top:0;bottom:0;box-sizing:border-box;padding-right:3px}
.cast .wm .ph .l{display:block;height:2.7em;white-space:nowrap;line-height:1.3}
.cast .wm .ph b{display:block;font-size:1.06em;font-weight:900;color:var(--gn)}
.cast .wm .ph i{display:block;font-style:normal;font-size:.86em;font-weight:600;color:var(--sb)}
.cast .wm .ph.now b{color:var(--tx)}
.cast .wm .ph em{position:relative;display:block;height:1.05em;background:var(--gn);overflow:hidden}
.cast .wm .ph.now em{background:#cfc8de}
.cast .wm .ph.now em u{position:absolute;left:0;top:0;bottom:0;background:var(--rd)}
.cast .wm .fn{display:block;width:100%;height:3em}
.cast .wm .fn polygon{fill:var(--rd);fill-opacity:.3}
.cast .wm .wz{position:relative;height:5.6em;background:#dfdaea}
.cast .wm .bk{position:absolute;top:0;bottom:0;background:var(--rd);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3em;overflow:hidden;white-space:nowrap;color:#fff}
.cast .wm .bk b{font-weight:850;font-size:1.75em;line-height:1.1}
.cast .wm .bk small{font-size:.92em;font-weight:800;line-height:1.1}
.cast .wm .bk.s b{font-size:1.4em}
.cast .wm .wx{position:relative;height:1.9em}
.cast .wm .wx span{position:absolute;top:.5em;transform:translateX(-50%);font-weight:800;font-size:1.1em;color:var(--sb);white-space:nowrap}
.cast .wm .wx span:first-child{transform:none}
.cast .wm.go .fn{animation:cstF .7s .25s cubic-bezier(.2,.8,.2,1) both;transform-origin:50% 0}
.cast .wm.go .wz{animation:cstW .7s .45s cubic-bezier(.2,.8,.2,1) both}
.cast .wm.go .bk{animation:cstB .5s both}
@keyframes cstF{from{transform:scaleY(0);opacity:0}}
@keyframes cstW{from{opacity:0;transform:translateY(-1.4em)}}
@keyframes cstB{from{opacity:0;transform:scaleX(.2)}}
/* 짧은 줄 */
.cast .okl{list-style:none;margin:0;padding:0;display:grid;gap:.55em}
.cast .okl li{display:grid;grid-template-columns:1.5em minmax(0,1fr);gap:.5em;align-items:start;font-weight:700;line-height:1.4;word-break:keep-all}
.cast .okl svg{width:1.4em;height:1.4em;display:block}
/* 중계 펜 */
.cast svg.pen{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:visible}
.cast svg.pen path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.cast svg.pen text{paint-order:stroke;stroke:#fff;stroke-linejoin:round}

.cast .v3 .hint,.cast .v3 .vw,.cast .b3 .hint,.cast .b3 .vw{display:none}

/* ---------- 페이지 ---------- */
/* 막는 다섯 */
/* 작전판 */
/* 우리 플레이 타임라인 (한눈에 보기 안에서도) */
/* 언제 쓰러졌나 · 무늬 · 마지막 */
.cast .calls li::before{content:counter(b);font-weight:800;font-size:1.6em;line-height:1;color:var(--rd);min-width:.8em;text-align:center}
@media (max-width:860px){.cast .wm .bk b{font-size:1.5em}
.cast .wm .bk.s b{font-size:1.15em}
.cast .wm .ph.n .l b{font-size:.82em;line-height:1.72}
.cast .wm .ph.n .l i{font-size:.8em}}
/* ---------- 한눈에 보기 ---------- */
.jdpp.cast{background:var(--bg);color:var(--tx);--u:min(1vw,calc((100vh - 54px)/56.25))}
.jdpp.cast>.stage{align-self:start}
.jdpp.cast h1,.jdpp.cast h2{color:var(--tx);font-weight:850;letter-spacing:-.01em}
.jdpp.cast h2 u,.jdpp.cast h1 u{background:none;color:var(--yl)}
.jdpp.cast .kk,.jdpp.cast .top .no,.jdpp.cast .top .ts,.jdpp.cast .sub,.jdpp.cast .sub2{color:var(--sb);letter-spacing:0;opacity:1}
.jdpp.cast .top .no{display:none}
.jdpp.cast .top h2{font-size:calc(3.3*var(--u));line-height:1.2}
.jdpp.cast .bar{opacity:.8}
.jdpp.cast .bar button{background:#fff;border:0;color:var(--tx);border-radius:6px}
.jdpp.cast .dots i{background:#cfc8de}
.jdpp.cast .dots i.on{background:var(--rd)}
.jdpp.cast .toc{background:#fffffff5;color:var(--tx)}
.jdpp.cast .toc .tcg{color:var(--sb)}
.jdpp.cast .toc button{color:var(--tx)}
.jdpp.cast .toc button:hover{background:#fff}
.jdpp.cast .toc button.on{background:var(--rd)}
.jdpp.cast .sl.cvS{justify-content:flex-start;padding-top:calc(4*var(--u))}
.jdpp.cast .cbg{position:absolute;inset:0;background-size:cover;background-position:60% 30%;opacity:.45;-webkit-mask:linear-gradient(90deg,transparent,#000 40%,#000 80%,transparent),linear-gradient(0deg,transparent 30%,#000 55%,#000 62%,transparent 88%);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent,#000 40%,#000 80%,transparent),linear-gradient(0deg,transparent 30%,#000 55%,#000 62%,transparent 88%);mask-composite:intersect}
.jdpp.cast .cbg{filter:blur(calc(.18*var(--u)))}
.jdpp.cast .sl.cvS>*{position:relative}
.jdpp.cast .sl.cvS>.cbg{position:absolute}
.jdpp.cast .sl.cvS h1.cvh{font-size:calc(7.6*var(--u));line-height:1.1;margin:calc(1*var(--u)) 0 0;white-space:nowrap}
.jdpp.cast .cvh em{font-style:normal;color:var(--rd)}
.jdpp.cast .sl.cvS .kk{font-size:calc(1.5*var(--u))}
.jdpp.cast .sl.cvS .wm{margin-top:auto;font-size:calc(1.35*var(--u))}
/* 막는 다섯: 85초 위에 */
.jdpp.cast .gant{flex:1;display:grid;grid-template-rows:repeat(auto-fit,minmax(0,1fr));margin-top:calc(1.6*var(--u));min-height:0;border-top:1px solid var(--ln)}
.jdpp.cast .gant button{display:grid;grid-template-columns:calc(21*var(--u)) minmax(0,1fr) calc(8*var(--u));gap:calc(2*var(--u));align-items:center;background:none;border:0;border-bottom:1px solid var(--ln);color:var(--tx);font:inherit;text-align:left;cursor:pointer;padding:0;transition:background .2s}
.jdpp.cast .gant button:hover{background:#fff}
.jdpp.cast .gant b{font-weight:850;font-size:calc(2.7*var(--u));white-space:nowrap}
.jdpp.cast .gant .tk{position:relative;height:calc(3*var(--u));background:#dfdaea}
.jdpp.cast .gant .tk i{position:absolute;top:0;bottom:0;background:var(--rd);animation:cstB .55s cubic-bezier(.2,.8,.2,1) both;transform-origin:0 50%}
.jdpp.cast .gant .tk span{position:absolute;top:0;line-height:calc(3*var(--u));margin-left:calc(.7*var(--u));font-weight:800;font-size:calc(1.7*var(--u));color:#4b4263;white-space:nowrap}
.jdpp.cast .gant em{font-style:normal;font-weight:800;font-size:calc(1.5*var(--u));color:var(--rd);white-space:nowrap;text-align:right}
.jdpp.cast .gant em.z{color:#8a82a0}
.jdpp.cast .gax{position:relative;height:calc(2.6*var(--u));margin:0 calc(10*var(--u)) 0 calc(23*var(--u))}
.jdpp.cast .gax span{position:absolute;top:calc(.6*var(--u));transform:translateX(-50%);font-weight:800;font-size:calc(1.4*var(--u));color:var(--sb);white-space:nowrap}
/* 기믹 장: 3D 를 멈추고 펜으로 */
.jdpp.cast .sl.teS{padding:0}
.jdpp.cast .teS .tv{position:absolute;left:24%;right:calc((100*var(--u) - 100vw)/2);top:0;bottom:calc(6.4*var(--u))}
.jdpp.cast .teS .tv .v3{position:absolute;inset:0;border-radius:0;-webkit-mask:linear-gradient(90deg,transparent,#000 26%);mask:linear-gradient(90deg,transparent,#000 26%)}
.jdpp.cast .teS .tx{position:absolute;left:calc(4.4*var(--u));top:calc(3.6*var(--u));bottom:calc(8.4*var(--u));width:calc(34*var(--u));display:flex;flex-direction:column;pointer-events:none;z-index:7}
.jdpp.cast .teS h1{margin:0;font-size:calc(5.4*var(--u));line-height:1.16;white-space:nowrap;text-shadow:0 .1em .5em #f4f3f8}
.jdpp.cast .rws{list-style:none;margin:auto 0 0;padding:0;display:grid;gap:calc(1.1*var(--u))}
.jdpp.cast .rws li{display:grid;grid-template-columns:calc(8.4*var(--u)) auto;align-items:baseline;justify-content:start;font-size:calc(1.95*var(--u));font-weight:700;color:#8a82a0;white-space:nowrap;transition:color .25s;text-shadow:0 0 .4em #f4f3f8,0 0 .4em #f4f3f8}
.jdpp.cast .rws b{font-weight:800;font-size:1.25em}
.jdpp.cast .rws li.on{color:var(--tx)}
.jdpp.cast .rws li.on b{color:var(--yl)}
.jdpp.cast .rws li.dz.on{color:#c62f4b}
.jdpp.cast .rws li.dz.on b{color:var(--rd)}
.jdpp.cast .mini{position:absolute;left:calc(4.4*var(--u));right:calc(4.4*var(--u));bottom:calc(1.4*var(--u));display:grid;grid-template-columns:calc(24*var(--u)) minmax(0,1fr);gap:calc(2.4*var(--u));align-items:end;font-size:calc(1.15*var(--u));font-weight:700;color:var(--sb);white-space:nowrap}
.jdpp.cast .mini .l{margin-bottom:.45em;line-height:1.2}
.jdpp.cast .mini .l b{color:var(--tx)}
.jdpp.cast .mini .l em{font-style:normal;color:var(--rd);font-weight:800}
.jdpp.cast .mini .a{position:relative;height:calc(1*var(--u))}
.jdpp.cast .mini .a i{position:absolute;top:0;bottom:0;background:var(--gn);border-right:2px solid var(--bg);box-sizing:border-box}
.jdpp.cast .mini .a i.g{background:#cfc8de}
.jdpp.cast .mini .a i.r{background:var(--rd)}
.jdpp.cast .mini .b{position:relative;height:calc(1*var(--u));background:#dfdaea}
.jdpp.cast .mini .b i{position:absolute;top:0;bottom:0;background:#f0b6c1}
.jdpp.cast .mini .b i.m{background:var(--rd)}
.jdpp.cast .mini .b u{position:absolute;top:-.4em;bottom:-.4em;width:3px;margin-left:-1.5px;background:#fff;left:var(--p,0%)}
/* 우리 / 이렇게 */
.jdpp.cast .sl.cmpS{background:var(--bg)}
.jdpp.cast .vs2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:calc(1.6*var(--u));flex:1;min-height:0}
.jdpp.cast .sl.cmpS .pn{position:relative;display:grid;grid-template-rows:minmax(0,1fr) calc(8.4*var(--u));min-height:0}
.rv .jdpp.cast .pn,.jdpp.cast .pn.pn{margin:0}
.jdpp.cast .pn ul.okl{color:var(--tx);padding:0;margin:0}
.jdpp.cast .sl.cmpS .hd h2{color:var(--tx)}
.jdpp.cast .sl.cmpS .pn,.jdpp.cast .sl.cmpS .pn.bad,.jdpp.cast .sl.cmpS .pn.good{background:none;box-shadow:none;border-radius:0;padding:0;border-top:5px solid var(--rd);gap:calc(1.2*var(--u))}
.jdpp.cast .sl.cmpS .pn.good{border-top-color:var(--gn)}
.jdpp.cast .sl.cmpS .pn .v3{border-radius:0}
.jdpp.cast .sl.cmpS .pn>.lb{position:absolute;z-index:8;white-space:nowrap;left:calc(1.6*var(--u));top:calc(1.4*var(--u));height:auto;line-height:1.2;padding:0;background:none;color:var(--tx);font-weight:850;font-size:calc(2.6*var(--u));text-shadow:0 0 .4em #fff}
.jdpp.cast .sl.cmpS .okl{height:auto;min-height:0;font-size:calc(1.65*var(--u));gap:calc(.7*var(--u))}
.jdpp.cast .sl.okS .vs2{align-items:start;flex:none;margin:auto 0}
.jdpp.cast .sl.okS .okl{font-size:calc(2.5*var(--u));gap:calc(1.8*var(--u))}
.jdpp.cast .sl.okS .pn{border:0;background:none;box-shadow:none;border-radius:0;padding:calc(2.2*var(--u)) 0 0;border-top:5px solid var(--gn)}
.jdpp.cast .sl.okS .pn.bad{border-top-color:var(--rd);box-shadow:none}
.jdpp.cast .sl.okS .pn.good{box-shadow:none}
.jdpp.cast .sl.okS .pn>.lb{font-weight:850;font-size:calc(3*var(--u));color:var(--tx);margin-bottom:calc(1.2*var(--u))}
/* 나머지 장 */
.jdpp.cast .gl,.jdpp.cast .row{background:var(--pn);box-shadow:none;border-radius:calc(.8*var(--u))}
.jdpp.cast .v3{border-radius:calc(.8*var(--u))}















.jdpp.cast .bars i{background:var(--rd);border-radius:0;height:calc(3*var(--u))}
.jdpp.cast .bars small{opacity:1;color:var(--sb)}
.jdpp.cast .pg2 .ar{background:none}
.jdpp.cast .pg2 dt{color:var(--yl)}
.jdpp.cast .calls{list-style:none;margin:calc(1*var(--u)) 0 0;padding:0;counter-reset:b;flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(var(--n,4),minmax(0,1fr));gap:0 calc(4*var(--u))}
.jdpp.cast .calls li{counter-increment:b;display:flex;gap:calc(1.6*var(--u));align-items:center;border-top:1px solid var(--ln);font-size:calc(2.2*var(--u));font-weight:700;white-space:nowrap}
@media (max-width:760px) and (orientation:portrait){.jdpp.cast{--u:2vw}
.jdpp.cast>.stage{width:100vw;height:calc(100dvh - 58px);align-self:start}
.jdpp.cast .sl{padding:22px 18px}
.jdpp.cast .sl.cvS h1.cvh{font-size:10.4vw}
.jdpp.cast .sl.cvS .wm{font-size:11px;margin-bottom:8vh}
.jdpp.cast .gant button{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;gap:6px;align-content:center}
.jdpp.cast .gant .tk{grid-row:2;grid-column:1/-1}
.jdpp.cast .gant b{font-size:21px}
.jdpp.cast .gax{margin:0}
.jdpp.cast .teS .tv{left:0;right:0;top:0;bottom:auto;height:52%}
.jdpp.cast .teS .tv .v3{-webkit-mask:linear-gradient(0deg,transparent,#000 14%);mask:linear-gradient(0deg,transparent,#000 14%)}
.jdpp.cast .teS .tx{left:18px;right:18px;top:53%;bottom:74px;width:auto}
.jdpp.cast .teS h1{font-size:34px}
.jdpp.cast .rws li{font-size:17px;grid-template-columns:58px auto}
.jdpp.cast .mini{left:18px;right:18px;bottom:16px;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:14px;font-size:11px}
.jdpp.cast .mini .a,.jdpp.cast .mini .b{height:9px}
.jdpp.cast .sl.cmpS .vs2{grid-template-columns:minmax(0,1fr)}
.jdpp.cast .sl.cmpS .okl{font-size:14.5px;gap:4px}
.jdpp.cast .sl.cmpS .pn{grid-template-rows:minmax(0,1fr) 84px}
.jdpp.cast .sl.cmpS .pn>.lb{font-size:20px}
.jdpp.cast .sl.okS .okl{font-size:17px}
.jdpp.cast .sl.okS .pn>.lb{font-size:24px}
.jdpp.cast .top h2{white-space:normal}










.jdpp.cast .bars>div{grid-template-columns:96px minmax(0,1fr) auto;font-size:14px}
.jdpp.cast .bars small{font-size:12px}
.jdpp.cast .bars i{height:20px}
.jdpp.cast .pg2{grid-template-columns:minmax(0,1fr);align-content:center}
.jdpp.cast .pg2 .ar{max-width:300px;margin:0 auto}
.jdpp.cast .pg2 dl{font-size:15px}
.jdpp.cast .calls{grid-template-columns:minmax(0,1fr);grid-auto-flow:row;grid-template-rows:none;align-content:center;grid-auto-rows:52px}
.jdpp.cast .calls li{font-size:17px}
.jdpp.cast .dots{display:none}}
@media (prefers-reduced-motion:reduce){.cast .wm *,.jdpp.cast .gant i{animation:none!important}}
.cast .v3{background:#f4f3f8!important}
.jdpp.cast .dots i{background:#cfc8de}.jdpp.cast .toc button.on,.jdpp.cast .toc button.on em{color:#fff}.jdpp.cast .toc button:hover:not(.on){background:#efecf8}
.jdpp.cast .bar button{background:#fff;color:var(--tx);box-shadow:0 4px 14px -8px #2a1f5566}


.jdpp.cast .mxS .mx{gap:calc(.6*var(--u));margin:auto 0;grid-template-columns:auto repeat(var(--n),minmax(0,1fr))}.jdpp.cast .mxS .mx i{height:calc(3.1*var(--u));border-radius:calc(.6*var(--u))}.jdpp.cast .mxS .mx .rn,.jdpp.cast .mxS .mx .r0{background:none}.jdpp.cast .mxS .mx .rn{font-size:calc(1.6*var(--u));grid-template-columns:auto auto auto}.jdpp.cast .mxS .mx .rn svg{width:calc(1.9*var(--u));height:calc(1.9*var(--u));fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.jdpp.cast .mxS .mx .rn em{font-size:.88em}
.jdpp.cast .mxS .mx .th{font:inherit;font-weight:700;font-size:calc(1.3*var(--u));line-height:1.35;border:0;background:none;pointer-events:none}.jdpp.cast .mxS .mx .th small{font-size:.9em;height:auto;line-height:1.35;min-height:1.35em}
/* ===== 다시보기 재생기 (시안 1) ===== */
.rpv{--ac:hsl(220 42% 48%);--bad:#c0606d;--bt:#a04450;--gn:#3d7f60;--ink:hsl(220 24% 20%);--sb:hsl(220 10% 44%);--ln:hsl(220 30% 91%);display:grid;gap:14px;grid-template-columns:minmax(0,1fr);color:var(--ink);font-variant-numeric:tabular-nums;word-break:keep-all;letter-spacing:-.01em}
.rpv button{-webkit-appearance:none;font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;letter-spacing:inherit}
.rpv button:focus-visible{outline:3px solid var(--ac);outline-offset:2px}
.rpv h2,.rpv h3,.rpv h4,.rpv p,.rpv ol,.rpv dl,.rpv dd{margin:0;padding:0}.rpv svg{display:block}
.rpv .emp{padding:30px;font-size:16px;color:var(--sb)}
.rpv .pw{display:grid;grid-template:'pt pt' auto 'ps pd' minmax(0,1fr) 'tb pd' auto/minmax(0,1fr) clamp(350px,21vw,500px);gap:12px 16px;height:var(--ph,86vh);min-height:640px}
body:has(dialog.rv.hdh[open] .rpv) :is(.jbell,.jtr-q,.jtr-f,.jhp){opacity:0!important;pointer-events:none!important;transition:opacity .25s}
.rpv .pt{grid-area:pt;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;min-width:0;padding:0 4px 2px;position:relative;z-index:20}
.rpv .pt h2{font-size:26px;font-weight:800;letter-spacing:-.02em;white-space:nowrap;line-height:1.3;color:var(--ink)}
.rpv .pt p{font-size:16px;font-weight:600;color:var(--sb);white-space:nowrap}.rpv .pt p b{color:var(--gn);font-weight:750}
.rpv .ac{margin-left:auto;display:flex;gap:10px}
.rpv .rbt,.rpv .ddb{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:44px;line-height:44px;padding:0 18px;border-radius:14px;background:#fff;box-shadow:0 0 0 1px var(--ln);font-size:15.5px;font-weight:700;white-space:nowrap;transition:background .2s,color .2s}
.rpv .rbt:hover,.rpv .ddb:hover{background:hsl(220 44% 96%);color:var(--ac)}
.rpv .dd{position:relative}.rpv .ddk{display:none}.rpv .ddb{gap:16px;background:var(--ink);color:#fff}.rpv .ddb:hover,.rpv .dd.open .ddb{background:var(--ac);color:#fff}
.rpv .ddl{position:absolute;right:0;top:calc(100% + 8px);z-index:40;width:330px;max-height:min(60vh,560px);overflow:auto;background:#fff;border-radius:16px;padding:8px;box-shadow:0 24px 60px -20px #1f2f5566;opacity:0;visibility:hidden;transform:translateY(-6px);transition:opacity .2s,transform .2s,visibility .2s}.rpv .dd.open .ddl{opacity:1;visibility:visible;transform:none}
.rpv .ddg{padding:10px 12px 6px;font-size:14px;font-weight:700;color:var(--sb);white-space:nowrap}.rpv .ddg small{margin-left:6px;font-size:13px;font-weight:600}
.rpv .ddo{display:grid;grid-template-columns:46px minmax(0,1fr) 56px 16px;gap:10px;align-items:center;width:100%;height:38px;padding:0 12px;border-radius:10px;font-size:15px;white-space:nowrap;text-align:left}.rpv .ddo:hover{background:hsl(220 36% 95%)}.rpv .ddo.on{background:var(--ac);color:#fff}
.rpv .ddo i{height:6px;border-radius:3px;background:hsl(220 30% 92%);overflow:hidden}.rpv .ddo i em{display:block;height:100%;background:hsl(220 40% 66%)}.rpv .ddo .pc{text-align:right;font-weight:650}.rpv .ddo .bs{color:#d79a00}
/* 3D */
.rpv .ps{grid-area:ps;position:relative;background:#f4f3f8;border-radius:22px;overflow:hidden;box-shadow:0 0 0 1px var(--ln);display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-height:0}
.rpv .ps[data-m=c]{grid-template-columns:minmax(0,1fr) minmax(0,1fr);background:hsl(220 30% 92%)}
.rpv .hf{position:relative;min-width:0;min-height:0;overflow:hidden;background:#f4f3f8}.rpv .ps[data-m=a] .hf.b,.rpv .ps[data-m=b] .hf.a,.rpv .ps[data-m=w] .hf{display:none}
.rpv .vw3{position:absolute;inset:0;background:#f4f3f8}.rpv .vw3 .vw,.rpv .vw3 .hint{display:none!important}
.rpv .rlb{display:none;position:absolute;left:24px;bottom:72px;z-index:7;font-size:30px;font-weight:850;letter-spacing:-.03em;line-height:1.2;color:var(--gn);pointer-events:none;text-shadow:0 0 6px #fff,0 0 6px #fff}.rpv .a .rlb{color:var(--bt)}.rpv .ps[data-m=c] .rlb{display:block}
.rpv svg.pen{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:visible}
svg.pen path{fill:none;stroke-linecap:round;stroke-linejoin:round}svg.pen text{font-weight:850;letter-spacing:-.02em;paint-order:stroke;stroke:#fff;stroke-linejoin:round}
.rpv .ld{position:absolute;inset:0;display:grid;place-items:center;margin:0;font-size:18px;font-weight:650;color:var(--sb);text-align:center;padding:20px}
.rpv .rnw{position:absolute;left:20px;top:20px;z-index:8;max-width:calc(100% - 390px);background:#fff;border-radius:16px;padding:12px 20px 14px;box-shadow:0 8px 22px -12px #1f2f5540;pointer-events:none}
.rpv .rnw b{display:block;font-size:30px;font-weight:850;letter-spacing:-.03em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rpv .rnw span{display:block;font-size:17px;font-weight:650;line-height:1.4;color:var(--sb)}.rpv .rnw span.no{color:var(--bt);font-weight:750}
.rpv .rsg{position:absolute;right:20px;top:20px;z-index:8;display:flex;background:#fff;border-radius:14px;padding:5px;box-shadow:0 8px 22px -12px #1f2f5540}
.rpv .rsg button{display:inline-flex;align-items:center;justify-content:center;height:40px;line-height:40px;padding:0 18px;border-radius:10px;font-size:16px;font-weight:700;color:var(--sb);white-space:nowrap;transition:background .25s,color .25s}.rpv .rsg button[aria-pressed=true]{background:var(--ac);color:#fff}
.rpv .rsg{right:78px}.rpv .rfs{position:absolute;right:20px;top:20px;z-index:8;width:50px;height:50px;border-radius:14px;background:#fff;display:grid;place-items:center;box-shadow:0 8px 22px -12px #1f2f5540;transition:color .2s}.rpv .rfs:hover{color:var(--ac)}.rpv .rfs svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.rpv .pw{position:relative}
.rpv .pw.big{position:fixed;inset:0;z-index:9000;width:auto;height:100%!important;min-height:0;box-sizing:border-box;padding:12px;background:hsl(220 30% 92%);grid-template:'ps' minmax(0,1fr) 'tb' auto/minmax(0,1fr)}.rpv .pw.big .pt,.rpv .pw.big .pd{display:none}.rpv .pw.big .tb{order:0}.rpv .pw.big .ps{height:auto;min-height:0}
.rpv .rro{position:absolute;left:20px;bottom:18px;z-index:8;display:flex;align-items:center;gap:4px;background:#fff;border-radius:12px;padding:4px 5px 4px 14px;box-shadow:0 8px 22px -12px #1f2f5540;max-width:calc(100% - 40px);overflow-x:auto;scrollbar-width:none}
.rpv .rro span{font-size:14px;font-weight:700;color:var(--sb);white-space:nowrap;margin-right:6px}.rpv .rro button{flex:none;display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:34px;min-width:42px;padding:0 9px;border-radius:9px;font-size:14.5px;font-weight:750;white-space:nowrap;transition:background .2s,color .2s}
.rpv .rro .rox{min-width:30px;width:30px;padding:0;margin-left:2px;color:var(--sb)}.rpv .rro .rox svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}.rpv .rro .roo{display:none;height:30px;line-height:30px;padding:0 10px;font-size:13.5px;color:var(--sb)}.rpv .rro .roo b{font-weight:800;color:var(--ac);margin-left:5px}.rpv .rro .roo b:empty{display:none}.rpv .rro.shut{padding:0;border-radius:10px;opacity:.72}.rpv .rro.shut:hover{opacity:1}.rpv .rro.shut>*{display:none}.rpv .rro.shut .roo{display:inline-flex}
.rpv .rT{color:#2f6fc0}.rpv .rH{color:#1a7f47}.rpv .rD{color:#b83a3a}.rpv .rro button:hover{background:hsl(220 36% 95%)}.rpv .rT[aria-pressed=true]{background:#2f6fc0;color:#fff}.rpv .rH[aria-pressed=true]{background:#1a7f47;color:#fff}.rpv .rD[aria-pressed=true]{background:#b83a3a;color:#fff}
.rpv .pins{position:absolute;inset:0;z-index:7;pointer-events:none;overflow:hidden}.rpv .pins span{position:absolute;transform:translateX(-50%);height:36px;line-height:36px;padding:0 14px;border-radius:10px;background:var(--bad);color:#fff;font-size:16px;font-weight:750;white-space:nowrap;box-shadow:0 8px 18px -10px #7a3a44}
.rpv .pins span::before{content:"";position:absolute;left:50%;top:-6px;margin-left:-7px;border:7px solid transparent;border-top:0;border-bottom-color:var(--bad)}
/* 다시보기 엔진: 판만 남기고 나머지는 숨김 */
.rpv .jrp.bare{display:block!important;position:absolute;inset:0;padding:0!important;margin:0;background:none;border:0}.rpv .jrp.bare>div:first-child{position:absolute;inset:0;display:block;padding:0;margin:0}
.rpv .jrp.bare .stage{position:absolute!important;inset:0;width:auto!important;height:auto!important;max-height:none!important;aspect-ratio:auto!important;border-radius:0!important;background:#f4f3f8!important;margin:0!important}
.rpv .hf.a{container-type:size}.rpv .jrp.bare .stage>canvas{position:absolute;left:50%;top:50%;width:min(100cqw,100cqh);height:min(100cqw,100cqh);transform:translate(-50%,-50%)}
.rpv .jrp.bare .side,.rpv .jrp.bare .stl,.rpv .jrp.bare .ctl,.rpv .jrp.bare .cban,.rpv .jrp.bare .mbh,.rpv .jrp.bare .cast,.rpv .jrp.bare .dban,.rpv .jrp.bare .bft{display:none!important}
/* 고칠 것: 한 번에 한 장면 */
.rpv .pd{grid-area:pd;display:flex;flex-direction:column;min-height:0;box-sizing:border-box;background:#fff;border-radius:22px;box-shadow:0 0 0 1px var(--ln);padding:24px 26px 0;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:hsl(220 20% 82%) transparent}
.rpv h3{font-size:19px;font-weight:780;letter-spacing:-.02em;line-height:1.35;color:var(--ink)}.rpv h3 small{font-size:14.5px;font-weight:600;color:var(--sb);letter-spacing:0;margin-left:8px}
.rpv .pr{font-size:16px;line-height:1.6;color:var(--sb);margin-top:8px}
.rpv .cst{display:flex;align-items:center;gap:6px;margin-bottom:18px}.rpv .cst button{flex:1;height:22px;position:relative}.rpv .cst button::before{content:"";position:absolute;left:0;right:0;top:8px;height:6px;border-radius:3px;background:hsl(220 30% 91%);transition:background .2s}.rpv .cst button:hover::before{background:hsl(220 34% 78%)}.rpv .cst button.a::before{background:hsl(220 40% 60%)}.rpv .cst b{margin-left:8px;font-size:15px;font-weight:700;color:var(--sb);white-space:nowrap}
.rpv .cht{display:flex;align-items:center;gap:15px;min-width:0}.rpv .cht .ic{flex:none;width:58px;height:58px;border-radius:18px;background:#f7eaec;color:var(--bt);display:grid;place-items:center}.rpv .cht .ic.g{background:#e3f0e9;color:var(--gn)}.rpv .cht .ic svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.rpv .cht small{display:block;font-size:16px;font-weight:700;line-height:1.3;color:var(--ac)}.rpv .cht strong{display:block;font-size:29px;font-weight:800;letter-spacing:-.03em;line-height:1.25;color:var(--ink);white-space:nowrap}
.rpv .csy{margin-top:16px;padding:14px 18px;border-radius:6px 18px 18px 18px;background:hsl(220 40% 96.5%);font-size:16px;line-height:1.55;font-weight:560;color:var(--sb)}.rpv .csy b{display:block;font-size:17.5px;font-weight:740;color:var(--ink)}
.rpv .pd h4{margin:16px 0 8px;font-size:14.5px;font-weight:700;color:var(--sb)}
.rpv .cfx{list-style:none;counter-reset:z;display:grid;gap:9px}.rpv .cfx li{counter-increment:z;display:flex;gap:12px;font-size:17px;font-weight:660;line-height:26px;color:var(--ink)}.rpv .cfx li::before{content:counter(z);flex:none;width:26px;height:26px;line-height:26px;border-radius:9px;text-align:center;font-size:14px;font-weight:760;background:hsl(220 34% 32%);color:#fff}
.rpv .ctr{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.rpv .ctr button{display:flex;flex-direction:column;align-items:center;justify-content:center;height:58px;border-radius:14px;background:#f5e3e6;color:var(--bt);font-size:13px;font-weight:650;line-height:20px;white-space:nowrap;transition:box-shadow .2s}.rpv .ctr .ok{background:#e1efe7;color:var(--gn)}.rpv .ctr .na{background:hsl(220 30% 95%);color:var(--sb)}.rpv .ctr button:hover{box-shadow:0 0 0 2px hsl(220 34% 76%)}.rpv .ctr .on,.rpv .ctr .on:hover{box-shadow:0 0 0 2px hsl(220 34% 40%)}.rpv .ctr i,.rpv .dpt .c i{font-style:normal;display:block;width:15px;height:15px}.rpv .ctr svg,.rpv .dpt .c svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
.rpv .cwh{display:flex;flex-wrap:wrap;gap:7px}.rpv .cwh span{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:32px;line-height:32px;padding:0 12px;border-radius:10px;background:#f5e3e6;color:var(--bt);font-size:14.5px;font-weight:720;white-space:nowrap}.rpv .cwh .co{background:hsl(210 46% 93%);color:hsl(210 44% 38%)}
.rpv .cnb{display:grid;margin:0 -10px 4px}.rpv .cnb button{display:grid;grid-template-columns:44px auto minmax(0,1fr);gap:10px;align-items:baseline;text-align:left;padding:7px 10px;border-radius:11px;font-size:15.5px;line-height:22px;white-space:nowrap;transition:background .2s}.rpv .cnb button:hover{background:hsl(220 40% 97%)}.rpv .cnb .on,.rpv .cnb .on:hover{background:hsl(220 40% 94.5%)}.rpv .cnb time{font-weight:760;color:var(--ac)}.rpv .cnb b{font-weight:720;color:var(--ink)}.rpv .cnb span{font-size:14.5px;color:var(--sb);overflow:hidden;text-overflow:ellipsis}.rpv .cnb span.me{color:var(--ink);font-weight:680}
.rpv .cnv{position:sticky;bottom:0;background:#fff;margin:auto -26px 0;padding:14px 26px 20px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px}.rpv .cnv button{display:block;box-sizing:border-box;height:50px;line-height:50px;padding:0 20px;border-radius:14px;box-shadow:0 0 0 1px var(--ln);background:#fff;font-size:16px;font-weight:720;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background .2s}.rpv .cnv button:hover{background:hsl(220 44% 96%)}.rpv .cnv .n{background:var(--ink);color:#fff;box-shadow:none}.rpv .cnv .n:hover{background:var(--ac)}
.rpv .rdn{margin-top:14px;height:48px;line-height:48px;text-align:center;border-radius:14px;background:#e1efe7;color:var(--gn);font-size:16px;font-weight:700;white-space:nowrap}
/* 재생바 */
.rpv .tb{grid-area:tb;position:relative;min-width:0;background:#fff;border-radius:22px;box-shadow:0 0 0 1px var(--ln);padding:8px 34px 6px 104px}
.rpv .rpl0{position:absolute;left:26px;top:50%;margin-top:-38px;width:54px;height:54px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;transition:background .2s}.rpv .rpl0:hover{background:var(--ac)}.rpv .rpl0 svg{width:20px;height:22px;fill:currentColor;grid-area:1/1}.rpv .rpl0 .ip{margin-left:3px}.rpv .rpl0 .is,.rpv .rpl0.on .ip{display:none}.rpv .rpl0.on .is{display:block}
.rpv .rspd{position:absolute;left:26px;top:50%;margin-top:22px;width:54px;height:26px;line-height:26px;text-align:center;font-size:14.5px;font-weight:750;color:var(--sb);border-radius:8px}.rpv .rspd:hover{background:hsl(220 36% 95%)}
.rpv .tr3{position:relative;height:144px;cursor:pointer;touch-action:pan-x}
.rpv .br{position:absolute;left:0;right:0;top:70px;height:12px;border-radius:6px;background:hsl(220 30% 92%)}.rpv .br .fi{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:var(--ac)}.rpv .br .en{position:absolute;right:0;top:0;bottom:0;border-radius:0 6px 6px 0;background:repeating-linear-gradient(135deg,hsl(220 20% 82%) 0 4px,hsl(220 30% 92%) 4px 8px)}
.rpv .wp{position:absolute;top:66px;margin-left:8px;height:20px;line-height:20px;padding:0 8px;border-radius:10px;background:var(--bt);color:#fff;font-size:12.5px;font-weight:750;white-space:nowrap;z-index:1}
.rpv .tr3 .e{position:absolute;top:25px;width:38px;height:38px;margin-left:-19px;z-index:2}.rpv .e .o{display:grid;place-items:center;width:38px;height:38px;border-radius:13px;background:hsl(220 32% 94%);color:hsl(220 20% 32%);transition:transform .2s,box-shadow .2s}.rpv .e svg,.rpv .rn svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.rpv .e .n{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(100% + 3px);font-size:14px;font-weight:700;line-height:18px;color:var(--sb);white-space:nowrap;background:#fff;padding:0 3px;border-radius:4px}.rpv .tr3 .e.dw{top:87px}.rpv .e.dw .n{bottom:auto;top:calc(100% + 3px)}.rpv .e.nl .n{display:none}
.rpv .e::after{content:"";position:absolute;left:18px;top:38px;width:2px;height:8px;background:hsl(220 24% 86%)}.rpv .e.dw::after{top:-7px;height:7px}
.rpv .e:hover .o{transform:scale(1.07)}.rpv .e.bad .o{background:var(--bad);color:#fff}.rpv .e.bad .n{color:var(--bt)}.rpv .e.na{opacity:.45}.rpv .e.on{z-index:4}.rpv .e.on .o{box-shadow:0 0 0 4px #b0606b40}.rpv .e.on .n{z-index:5}
.rpv .rhd{position:absolute;left:0;top:18px;bottom:2px;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--ink);z-index:5;pointer-events:none}.rpv .rhd span{position:absolute;left:50%;transform:translateX(-50%);top:-20px;height:26px;line-height:26px;min-width:46px;text-align:center;padding:0 7px;box-sizing:border-box;border-radius:8px;background:var(--ink);color:#fff;font-size:14.5px;font-weight:800;white-space:nowrap}
/* 아래 카드 */
.rpv .cd{background:#fff;border-radius:22px;box-shadow:0 0 0 1px var(--ln);padding:22px 26px;min-width:0}.rpv .cd h3{margin-bottom:12px}
.rpv .dpt{overflow-x:auto;scrollbar-width:thin;margin:0 -4px;padding:3px 4px}.rpv .dpg{display:grid;grid-template-columns:auto repeat(var(--n),minmax(70px,1fr));gap:7px;min-width:max-content;width:100%}
.rpv .dpt .h{display:grid;justify-items:center;align-content:center;gap:4px;padding:8px 6px;border-radius:12px;font-size:15px;font-weight:710;line-height:20px;color:var(--ink);white-space:nowrap;transition:background .2s}.rpv .dpt .h:hover{background:hsl(220 40% 96%)}.rpv .dpt .h svg{width:24px;height:24px;fill:none;stroke:hsl(220 20% 32%);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.rpv .dpt .h small{font-size:13.5px;font-weight:620;color:var(--sb)}
.rpv .dpt .l{position:sticky;left:0;z-index:1;display:flex;align-items:center;gap:8px;padding-right:14px;background:#fff;font-size:15px;font-weight:700;color:var(--ink);white-space:nowrap;text-align:left}.rpv .dpt .l small{font-size:14px;font-weight:600;color:var(--sb)}.rpv .dpt button.l:hover,.rpv .dpt .l.on{color:var(--ac)}
.rpv .dpt .c{display:grid;place-items:center;height:40px;border-radius:11px;background:#e1efe7;color:var(--gn);transition:box-shadow .2s}.rpv .dpt .c.bad{background:#f5e3e6;color:var(--bt)}.rpv .dpt .c.na{background:hsl(220 30% 96.5%);color:hsl(220 14% 68%);font-weight:700}.rpv .dpt button.c:hover{box-shadow:0 0 0 2px hsl(220 34% 76%)}.rpv .dpt .c.s,.rpv .dpt button.c.s:hover{box-shadow:0 0 0 2px hsl(220 34% 40%)}.rpv .dpt .d{display:grid;place-items:center;height:34px;font-size:15.5px;font-weight:740;color:var(--bt)}.rpv .dpt .d.o{color:hsl(220 14% 70%);font-weight:600}
.rpv .dpf{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.rpv .dpf .u{border-radius:20px;background:#ffffffa8;box-shadow:0 0 0 1px var(--ln);transition:background .25s}.rpv .dpf .u.on{background:#fff}.rpv .dpf .uh{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;height:58px;padding:0 22px;border-radius:20px;text-align:left}.rpv .dpf .uh:hover{background:#fff}.rpv .dpf .uh b{font-size:16.5px;font-weight:750;white-space:nowrap}.rpv .dpf .uh span{flex:1;min-width:0;font-size:14px;color:var(--sb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rpv .dpf .uh svg{flex:none;width:20px;height:20px;fill:none;stroke:var(--sb);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s}.rpv .dpf .on .uh svg{transform:rotate(180deg)}.rpv .dpf .ub{display:none;padding:4px 24px 22px}.rpv .dpf .on .ub{display:block}
.mxs{overflow-x:auto;padding:4px 5px 4px 0;scrollbar-width:thin}.mx{display:grid;grid-template-columns:auto repeat(var(--n),minmax(46px,1fr));gap:6px;align-items:center;min-width:max-content}
.mx .th{align-self:end;font-size:14.5px;font-weight:700;color:var(--sb);white-space:nowrap;text-align:center;border-radius:8px;padding:2px 0!important;line-height:20px}.mx .th small{display:block;font-size:13px;font-weight:600;line-height:18px;height:18px}.mx .th:hover{background:hsl(220 36% 95%)!important}.mx .th.on{color:var(--ac)}
.mx .rn{position:sticky;left:0;background:#fff;align-self:stretch;box-shadow:0 3px 0 #fff,0 -3px 0 #fff;display:grid;grid-template-columns:24px auto auto;gap:9px;align-items:center;padding-right:16px;white-space:nowrap;font-size:16px;z-index:1}.mx .rn b{font-weight:750}.mx .rn em{font-style:normal;justify-self:end;font-size:14.5px;font-weight:600;color:var(--sb)}.mx .rn svg{color:hsl(220 20% 32%)}
.mx .r0{position:sticky;left:0;background:#fff;z-index:1;align-self:stretch}.mx i{height:34px;border-radius:8px;background:#bfe6cf}.mx i.bad{background:var(--bad)}.mx i.na{background:#f0edf6}.mx i.on{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ac)}
.rpv .ol{display:block;columns:2;column-gap:40px}.rpv .ol .os{width:100%;box-sizing:border-box;break-inside:avoid}.rpv .os{display:grid;grid-template-columns:58px 150px minmax(0,1fr);gap:12px;align-items:baseline;text-align:left;border-radius:10px;padding:8px 10px;transition:background .2s}.rpv .os:hover{background:hsl(220 36% 95%)}
.rpv .os .t{font-size:17px;font-weight:800;color:var(--ac);white-space:nowrap}.rpv .os b{font-size:16.5px;font-weight:750;white-space:nowrap}.rpv .os.hot b{color:var(--bt)}.rpv .os .d{font-size:15.5px;font-weight:550;line-height:1.5;color:var(--sb)}.rpv .os .d.me{color:var(--ink);font-weight:700}
.rpv .cr{display:grid;grid-template-columns:auto 44px minmax(0,1fr);gap:12px;align-items:center;height:38px;font-size:16px}.rpv .cz{display:grid;grid-template-columns:auto 44px minmax(0,1fr);column-gap:12px}.rpv .cz .cr{grid-column:1/4;grid-template-columns:subgrid}.rpv .cr b{font-weight:700;white-space:nowrap}.rpv .cr em{font-style:normal;font-weight:700;color:var(--bt);white-space:nowrap;text-align:right}
.rpv .ct{position:relative;height:12px;border-radius:6px;background:hsl(220 32% 94%);margin-right:12px}.rpv .ct i{position:absolute;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;box-sizing:border-box;border-radius:50%;background:var(--bad);border:2px solid #fff}.rpv .ax{height:24px!important}.rpv .ax .ct{background:none;height:20px}.rpv .ax .ct span{position:absolute;transform:translateX(-50%);font-size:13.5px;font-weight:600;color:var(--sb);white-space:nowrap}.rpv .ax .ct span:first-child{transform:none}
.rpv .cl{list-style:none;counter-reset:c;display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:4px 20px}.rpv .cl li{counter-increment:c;display:flex;gap:12px;align-items:center;min-height:40px;font-size:16.5px;font-weight:650;line-height:1.4}.rpv .cl li::before{content:counter(c);flex:none;width:28px;height:28px;line-height:28px;text-align:center;border-radius:8px;background:hsl(220 36% 94%);color:var(--ac);font-size:15px;font-weight:800}
.rpv .pg3{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px 30px}.rpv .pg3 h4{font-size:18px;font-weight:800;white-space:nowrap}.rpv .pg3 h4 small{font-size:14.5px;font-weight:600;color:var(--sb);margin-left:8px}.rpv .pg3 .ar{width:100%;max-width:420px;margin:0 auto;display:block}
.rpv dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 14px;font-size:15.5px;line-height:1.5}.rpv dt{font-weight:750;white-space:nowrap;color:var(--ac)}.rpv dd{color:hsl(220 18% 30%)}
@media (max-width:1240px){.rpv .ol{columns:1}}
@media (max-width:1000px){.rpv{gap:12px}.rpv .pw{height:auto;min-height:0;grid-template:'pt' auto 'ps' auto 'tb' auto 'pd' auto/minmax(0,1fr);gap:12px}.rpv .pt h2{font-size:22px}.rpv .ac{margin-left:0;width:100%;flex-wrap:wrap}.rpv .rbt,.rpv .ddb{padding:0 14px;font-size:15px}.rpv .ac>*{flex:1 1 auto}.rpv .ac .dd{flex:1 1 100%}.rpv .dd .ddb{width:100%;justify-content:space-between}.rpv .ddl{left:0;right:0;width:auto}
 .rpv .ps{height:min(96vw,62vh);min-height:380px;border-radius:18px}.rpv .ps[data-m=c]{grid-template-columns:minmax(0,1fr);height:min(170vw,110vh)}.rpv .rnw{left:12px;top:66px;right:auto;max-width:calc(100% - 24px);padding:8px 14px 10px;border-radius:13px}.rpv .rnw b{font-size:21px}.rpv .rnw span{font-size:15px}.rpv .rsg{left:12px;right:66px;top:12px;padding:4px}.rpv .rfs{right:12px;top:12px;width:46px;height:46px}.rpv .rsg button{flex:1;height:38px;line-height:38px;padding:0}.rpv .rro{left:12px;bottom:12px;max-width:calc(100% - 24px)}.rpv .rlb{left:16px;bottom:16px;font-size:24px}.rpv .hf.b .rlb{bottom:62px}
 .rpv .pd{overflow:visible;padding:20px 18px 0}.rpv .cnv{position:static;margin:auto 0 0;padding:14px 0 18px}.rpv .dpt .l{font-size:14px;padding-right:10px}.rpv .dpg{grid-template-columns:auto repeat(var(--n),minmax(62px,1fr))}.rpv .dpf .uh{padding:0 18px}.rpv .dpf .ub{padding:4px 16px 18px}.mx .rn em{display:none}.rpv .tb{order:3;padding:12px 14px 10px 70px;border-radius:18px}.rpv .pd{order:4}.rpv .rpl0{left:10px;width:48px;height:48px}.rpv .rspd{left:10px;width:48px}.rpv .tw3{overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:0 26px}.rpv .tr3{min-width:1080px}.rpv .cd .ct{overflow:hidden}.rpv .cd{padding:18px 16px;border-radius:18px}.rpv h3 small{display:block;margin:3px 0 0}.rpv .os{grid-template-columns:52px minmax(0,1fr);gap:0 10px;padding:8px 4px}.rpv .os .d{grid-column:2}.rpv .cr{font-size:15px}}
@media (prefers-reduced-motion:reduce){.rpv *{transition:none!important}}
.rv-bd:has(.jf.aq .jdp.rpv) .af-ft{padding-left:4px}
/* 쭉 보기 */
.jdpp.cast .sl.flS{padding:0}
.jdpp.cast .flS .tv{position:absolute;left:22%;right:calc((100*var(--u) - 100vw)/2);top:0;bottom:calc(13.6*var(--u))}
.jdpp.cast .flS .tv .v3{position:absolute;inset:0;border-radius:0;-webkit-mask:linear-gradient(90deg,transparent,#000 20%);mask:linear-gradient(90deg,transparent,#000 20%)}
.jdpp.cast .flS .tx{position:absolute;left:calc(4.4*var(--u));top:calc(3*var(--u));bottom:calc(14.6*var(--u));width:calc(34*var(--u));display:flex;flex-direction:column;pointer-events:none;z-index:7;text-shadow:0 0 .5em #f4f3f8,0 0 .5em #f4f3f8}
.jdpp.cast .flS .now{margin-top:calc(2*var(--u))}
.jdpp.cast .flS .now .t{font-weight:850;font-size:calc(2.6*var(--u));line-height:1.2;color:var(--yl);font-variant-numeric:tabular-nums;white-space:nowrap}
.jdpp.cast .flS h1{margin:calc(.3*var(--u)) 0 0;font-size:calc(4.6*var(--u));line-height:1.18;white-space:nowrap}.jdpp.cast .flS h1.hot{color:var(--rd)}
.jdpp.cast .flS .now p{margin:calc(.8*var(--u)) 0 0;font-weight:700;font-size:calc(2.1*var(--u));line-height:1.35;white-space:nowrap}
.jdpp.cast .flS .rs{display:grid;gap:calc(.6*var(--u));margin-top:calc(1.8*var(--u))}.jdpp.cast .flS .rs div{display:grid;grid-template-columns:calc(5*var(--u)) auto;gap:calc(1.1*var(--u));justify-content:start;align-items:center;font-weight:650;font-size:calc(1.55*var(--u));white-space:nowrap}
.jdpp.cast .flS .rs b{height:calc(2.5*var(--u));line-height:calc(2.5*var(--u));text-align:center;border-radius:calc(.7*var(--u));background:var(--rc);color:#fff;font-size:calc(1.3*var(--u));font-weight:800;text-shadow:none}
.jdpp.cast .flS .nx{list-style:none;margin:auto 0 0;padding:0;display:grid;gap:calc(.8*var(--u))}.jdpp.cast .flS .nx li{display:grid;grid-template-columns:calc(6*var(--u)) auto;justify-content:start;font-weight:700;font-size:calc(1.6*var(--u));color:#7d7594;white-space:nowrap}.jdpp.cast .flS .nx li:nth-child(2){opacity:.75}.jdpp.cast .flS .nx li:nth-child(3){opacity:.5}
.jdpp.cast .fo{position:absolute;z-index:8;right:calc(4.4*var(--u));top:calc(2.6*var(--u));display:flex;gap:calc(1*var(--u));align-items:center}
.jdpp.cast .fs8{display:flex;gap:2px;background:#fff;border-radius:calc(1.1*var(--u));padding:calc(.4*var(--u));box-shadow:0 8px 24px -14px #2a1f5566}
.jdpp.cast .fs8 button{border:0;background:none;font:inherit;font-weight:750;font-size:calc(1.3*var(--u));height:calc(2.9*var(--u));line-height:calc(2.9*var(--u));padding:0 calc(1*var(--u));border-radius:calc(.8*var(--u));color:var(--rc,var(--tx));cursor:pointer;white-space:nowrap}.jdpp.cast .fs8 button:hover{background:#f1eefa}.jdpp.cast .fs8 button[aria-pressed=true]{background:var(--rc,var(--tx));color:#fff}
.jdpp.cast .fo label{display:flex;align-items:center;gap:calc(.7*var(--u));font-weight:700;font-size:calc(1.3*var(--u));white-space:nowrap;background:#fff;height:calc(3.7*var(--u));padding:0 calc(.5*var(--u)) 0 calc(1.3*var(--u));border-radius:calc(1.1*var(--u));box-shadow:0 8px 24px -14px #2a1f5566}.jdpp.cast .fo select{font:inherit;font-weight:800;border:0;background:#f1eefa;color:var(--tx);height:calc(2.7*var(--u));border-radius:calc(.8*var(--u));padding:0 calc(.6*var(--u));cursor:pointer}
.jdpp.cast .fbr{position:absolute;z-index:8;left:calc(4.4*var(--u));right:calc(4.4*var(--u));bottom:calc(3.4*var(--u));display:flex;align-items:center;gap:calc(1.2*var(--u))}
.jdpp.cast .fbr button{flex:none;border:0;font:inherit;cursor:pointer;display:grid;place-items:center;height:calc(4.2*var(--u));border-radius:calc(1.2*var(--u))}.jdpp.cast .fbr .go{width:calc(4.2*var(--u));background:var(--tx);color:#fff}.jdpp.cast .fbr .go svg{width:46%;height:46%;fill:currentColor}.jdpp.cast .fbr .go .is,.jdpp.cast .fbr .go.on .ip{display:none}.jdpp.cast .fbr .go.on .is{display:block}.jdpp.cast .fbr .sp2{width:calc(4.8*var(--u));background:#fff;color:var(--tx);font-weight:800;font-size:calc(1.4*var(--u))}
.jdpp.cast .fbr .lw{flex:1;min-width:0}.jdpp.cast .fbr .ln{position:relative;height:calc(10.4*var(--u))}
.jdpp.cast .fbr .tk{position:absolute;left:0;right:0;top:calc(4.6*var(--u));height:calc(1.2*var(--u));border-radius:calc(.6*var(--u));background:#dfdaea}.jdpp.cast .fbr .tk .f{position:absolute;left:0;top:0;bottom:0;width:var(--p,0%);background:var(--yl);border-radius:inherit}
.jdpp.cast .fbr .tk input{position:absolute;inset:-8px 0;width:100%;height:calc(100% + 16px);margin:0;opacity:0;cursor:pointer}
.jdpp.cast .fbr .tk:after{content:"";position:absolute;z-index:3;left:var(--p,0%);top:-6px;bottom:-6px;width:4px;margin-left:-2px;border-radius:2px;background:var(--tx);pointer-events:none}
.jdpp.cast .fbr .fm{position:absolute;top:calc(1.7*var(--u));width:calc(2.6*var(--u));height:calc(2.6*var(--u));margin-left:calc(-1.3*var(--u));padding:0;background:none;color:#4b4263;overflow:visible}.jdpp.cast .fbr .fm.dw{top:calc(6.1*var(--u))}
.jdpp.cast .fbr .fm .o{display:grid;place-items:center;width:100%;height:100%;border-radius:calc(.85*var(--u));background:#fff;box-shadow:0 2px 8px #2a1f4d14;transition:background .2s,color .2s,transform .2s}.jdpp.cast .fbr .fm svg{width:62%;height:62%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.jdpp.cast .fbr .fm .n{position:absolute;left:calc(50% + var(--dx,0px));transform:translateX(-50%);bottom:calc(100% + .2*var(--u));font-weight:750;font-size:calc(1.2*var(--u));line-height:calc(1.5*var(--u));color:var(--sb);white-space:nowrap}.jdpp.cast .fbr .fm.dw .n{bottom:auto;top:calc(100% + .2*var(--u))}
.jdpp.cast .fbr .fm.ps .o{color:var(--yl)}.jdpp.cast .fbr .fm.on .o{background:var(--yl);color:#fff;transform:scale(1.12)}.jdpp.cast .fbr .fm.on .n{color:var(--yl);font-weight:850}.jdpp.cast .fbr .fm.nl .n{display:none}.jdpp.cast .fbr .fm.nl.on .n{display:block;z-index:4;background:#f4f3f8;border-radius:4px;padding:0 3px}
@media (max-width:760px){.jdpp.cast .flS .tv{left:0;right:0;top:88px;bottom:auto;height:36%}.jdpp.cast .flS .tv .v3{-webkit-mask:none;mask:none}
.jdpp.cast .flS .tx{left:18px;right:18px;width:auto;top:calc(36% + 92px);bottom:166px;overflow:hidden}.jdpp.cast .flS .kk{display:none}.jdpp.cast .flS .now{margin:0}.jdpp.cast .flS .now .t{font-size:18px}.jdpp.cast .flS h1{font-size:29px;margin:0}.jdpp.cast .flS .now p{font-size:16px;margin-top:3px}
.jdpp.cast .flS .rs{margin-top:10px;gap:5px}.jdpp.cast .flS .rs div{grid-template-columns:42px auto;gap:9px;font-size:14px}.jdpp.cast .flS .rs b{height:22px;line-height:22px;font-size:12px;border-radius:7px}.jdpp.cast .flS .nx{display:none}
.jdpp.cast .fo{left:14px;right:14px;top:12px;flex-wrap:wrap;gap:6px}.jdpp.cast .fs8{width:100%;padding:3px;border-radius:12px;justify-content:space-between;box-sizing:border-box}.jdpp.cast .fs8 button{font-size:12.5px;height:30px;line-height:30px;padding:0 5px;border-radius:9px}.jdpp.cast .fo label{font-size:13px;height:32px;border-radius:10px;padding:0 4px 0 11px;margin-left:auto}.jdpp.cast .fo select{height:25px;border-radius:7px}
.jdpp.cast .fbr{left:16px;right:16px;bottom:58px;gap:8px}.jdpp.cast .fbr button{height:38px;border-radius:11px}.jdpp.cast .fbr .go{width:38px}.jdpp.cast .fbr .sp2{width:42px;font-size:13px}.jdpp.cast .fbr{right:0}.jdpp.cast .fbr .lw{overflow-x:auto;scrollbar-width:none;touch-action:pan-x}.jdpp.cast .fbr .ln{height:104px;width:1000px;margin:0 34px}.jdpp.cast .fbr .tk{top:46px;height:12px}.jdpp.cast .fbr .fm{top:19px;width:24px;height:24px;margin-left:-12px;border-radius:8px}.jdpp.cast .fbr .fm.dw{top:61px}.jdpp.cast .fbr .fm .o{border-radius:8px}.jdpp.cast .fbr .fm .n{font-size:11px;line-height:15px;letter-spacing:-.03em}}
`;
  let cssOn = false;
  function addCss() {
    if (cssOn) return; cssOn = true;
    const st = document.createElement('style'); st.textContent = `@keyframes jdpB{from{opacity:0}to{opacity:1}}
/* PPT */
.jdpp{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(70% 60% at 10% 0%,#3a2f7a,transparent 70%),radial-gradient(60% 60% at 100% 100%,#5a2340,transparent 70%),#120f22;color:#fff;--u:min(1vw,1.78vh);opacity:0;transition:opacity .3s;font-family:inherit}
.jdpp.on{opacity:1}
.jdpp>.stage{position:relative;width:calc(100*var(--u));height:calc(56.25*var(--u))}
.jdpp .sl{position:absolute;inset:0;padding:calc(3.6*var(--u)) calc(5*var(--u));box-sizing:border-box;display:flex;flex-direction:column;opacity:0;transform:translateX(3%);transition:opacity .45s,transform .45s cubic-bezier(.2,.8,.3,1);pointer-events:none}
.jdpp .sl.cur{opacity:1;transform:none;pointer-events:auto}
.jdpp .sl.past{transform:translateX(-3%)}
.jdpp .kk{font-size:calc(1.3*var(--u));font-weight:800;letter-spacing:.14em;opacity:.65}
.jdpp h1{margin:calc(1*var(--u)) 0 0;font-size:calc(4.4*var(--u));line-height:1.18;font-weight:900;letter-spacing:-.03em}
.jdpp h2{margin:calc(.5*var(--u)) 0 calc(1.4*var(--u));font-size:calc(2.8*var(--u));line-height:1.25;font-weight:900;letter-spacing:-.02em}
.jdpp .sub{font-size:calc(1.6*var(--u));opacity:.82;margin-top:calc(1.2*var(--u));line-height:1.6;word-break:keep-all}
.jdpp .gl{border-radius:calc(1.6*var(--u));background:#ffffff12;border:1px solid #ffffff24;padding:calc(1.4*var(--u)) calc(1.8*var(--u))}
.jdpp .kg{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.4*var(--u));flex:1;min-height:0}
.jdpp .kg>div{display:grid;grid-template-columns:calc(4.6*var(--u)) 1fr;gap:calc(.4*var(--u)) calc(1.2*var(--u));align-content:center}
.jdpp .kg i{font-style:normal;font-size:calc(4*var(--u));line-height:1;grid-row:span 2}
.jdpp .kg b{font-size:calc(2.1*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .kg small{font-size:calc(1.45*var(--u));opacity:.8;line-height:1.5;word-break:keep-all}
.jdpp .rows{display:grid;gap:calc(.75*var(--u));flex:1;min-height:0;align-content:start}
.jdpp .row{display:grid;grid-template-columns:calc(8.2*var(--u)) 1fr;gap:calc(1.4*var(--u));align-items:start;padding:calc(.8*var(--u)) calc(1.2*var(--u));border-radius:calc(1.1*var(--u));background:#ffffff0d;border:1px solid #ffffff1a}
.jdpp .row.hot{background:#ff4d6d22;border-color:#ff8aa055}
.jdpp .row .t{font-size:calc(2.1*var(--u));font-weight:900;color:#ffd84d;white-space:nowrap;font-variant-numeric:tabular-nums}
.jdpp .row .t small{display:block;font-size:calc(1.1*var(--u));opacity:.7;font-weight:700;color:#fff}
.jdpp .row b{display:block;font-size:calc(1.75*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .row p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.35*var(--u));line-height:1.5;opacity:.88;word-break:keep-all}
.jdpp .row .nw{color:#c4b5ff}
.jdpp .row .nx{color:#7fd3ff}
.jdpp .row .tp{color:#ff9fb0;font-weight:800}
.jdpp .pg2{display:grid;grid-template-columns:calc(30*var(--u)) 1fr;gap:calc(3*var(--u));align-items:center;flex:1;min-height:0}
.jdpp .pg2 .ar{width:100%;height:auto;background:#fff;border-radius:calc(2*var(--u));padding:calc(.6*var(--u));box-sizing:border-box}
.jdpp .pg2 dl{display:grid;grid-template-columns:auto 1fr;gap:calc(.9*var(--u)) calc(1.6*var(--u));margin:0;font-size:calc(1.8*var(--u))}
.jdpp .pg2 dt{font-weight:900;white-space:nowrap;color:#ffd84d}
.jdpp .pg2 dd{margin:0;word-break:keep-all;line-height:1.45}
.jdpp .bars{display:grid;gap:calc(.9*var(--u));flex:1;align-content:center}
.jdpp .bars>div{display:grid;grid-template-columns:calc(16*var(--u)) 1fr calc(8*var(--u));gap:calc(1.2*var(--u));align-items:center;font-size:calc(1.7*var(--u));font-weight:800}
.jdpp .bars>div>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .bars i{display:block;height:calc(2.2*var(--u));border-radius:999px;background:linear-gradient(90deg,#ff8aa0,#e5484d);transform-origin:left;animation:jdpG .8s cubic-bezier(.2,.8,.3,1) both}
@keyframes jdpG{from{transform:scaleX(0)}}
.jdpp .bars small{font-size:calc(1.3*var(--u));opacity:.75;white-space:nowrap}
.jdpp .bl{margin:0;padding:0;list-style:none;display:grid;gap:calc(1.1*var(--u));counter-reset:b;font-size:calc(2*var(--u));font-weight:800}
.jdpp .bl li{counter-increment:b;display:grid;grid-template-columns:calc(3.6*var(--u)) 1fr;gap:calc(1.2*var(--u));align-items:center;word-break:keep-all}
.jdpp .bl li::before{content:counter(b);display:inline-flex;align-items:center;justify-content:center;width:calc(3.4*var(--u));height:calc(3.4*var(--u));border-radius:50%;background:#7c6cff;font-weight:900;font-size:calc(1.7*var(--u))}
.jdpp .bar{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 16px;font-size:13px;opacity:.55;transition:opacity .3s}
.jdpp .bar:hover{opacity:1}
.jdpp .bar button{display:inline-flex;align-items:center;justify-content:center;height:34px;min-width:34px;padding:0 12px;border-radius:999px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;font:inherit;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap}
.jdpp .dots{display:flex;gap:6px;flex-wrap:wrap}
.jdpp .dots i{width:8px;height:8px;border-radius:50%;background:#ffffff40;cursor:pointer}
.jdpp .dots i.on{background:#fff}
.jdpp .pg{margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}
/* 작전판 (B) */
.jdpp .rl b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:42px;height:22px;line-height:22px;padding:1px 8px 0;border-radius:999px;background:color-mix(in srgb,var(--rc) 24%,#0d1512);color:color-mix(in srgb,var(--rc) 55%,#fff);font-size:12px;font-weight:900;white-space:nowrap;flex:none}
/* 한눈에 보기: 3D */
.jdpp .v3{position:relative;border-radius:calc(1.4*var(--u));overflow:hidden;background:#17161f}
.jdpp .pl3{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:calc(2*var(--u));flex:1;min-height:0}
.jdpp .pl3 .v3{height:100%;min-height:0}
.jdpp .side{display:flex;flex-direction:column;gap:calc(.9*var(--u));min-height:0;overflow:hidden auto;scrollbar-width:none}
.jdpp .side>*{flex:none}
.jdpp .nowc{display:flex;gap:calc(1.4*var(--u));align-items:center;background:#ffffff12;border-radius:calc(1.4*var(--u));padding:calc(1.2*var(--u)) calc(1.4*var(--u))}
.jdpp .nowc .t{font-size:calc(3*var(--u));font-weight:900;color:#a5b4fc;font-variant-numeric:tabular-nums;white-space:nowrap;min-width:calc(8*var(--u))}
.jdpp .nowc b{display:block;font-size:calc(1.7*var(--u));line-height:1.3;word-break:keep-all}
.jdpp .nowc p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.3*var(--u));line-height:1.5;opacity:.85;word-break:keep-all}
.jdpp .nextc{font-size:calc(1.3*var(--u));opacity:.85;word-break:keep-all}
.jdpp .nextc span{color:#7dd3fc;font-weight:900;margin-right:calc(.5*var(--u))}
.jdpp .rl{display:grid;gap:calc(.5*var(--u))}
.jdpp .rl div{display:flex;gap:calc(.8*var(--u));align-items:center;font-size:calc(1.35*var(--u));word-break:keep-all}
.jdpp .opt{display:flex;flex-wrap:wrap;gap:calc(1*var(--u));margin-top:auto;font-size:calc(1.2*var(--u));font-weight:800}
.jdpp .opt select{font:inherit;font-size:calc(1.2*var(--u));margin-left:calc(.5*var(--u));background:#ffffff18;color:#fff;border:1px solid #ffffff30;border-radius:999px;padding:calc(.3*var(--u)) calc(.8*var(--u))}
.jdpp .opt option{color:#111}
.jdpp .ex{font-size:calc(1.1*var(--u));opacity:.6;word-break:keep-all}
.jdpp .ipb{display:flex;align-items:center;gap:calc(1*var(--u));margin-top:calc(1.2*var(--u))}
.jdpp .ipb button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(3.6*var(--u));min-width:calc(3.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;border:0;background:#fff;color:#1a1530;font:inherit;font-size:calc(1.4*var(--u));font-weight:900;cursor:pointer;white-space:nowrap}
.jdpp .ipb .spd{background:#ffffff1c;color:#fff}
.jdpp .trk{position:relative;flex:1;height:calc(3*var(--u));border-radius:calc(.8*var(--u));background:#ffffff0c;overflow:hidden}
.jdpp .trk i{position:absolute;top:0;bottom:0;background:color-mix(in srgb,var(--c) 26%,transparent);border-left:2px solid var(--c)}
.jdpp .trk em{position:absolute;top:30%;width:3px;height:40%;margin-left:-1.5px;border-radius:2px;background:#fff9}
.jdpp .trk em.hot{background:#ff6b81;height:60%;top:20%}
.jdpp .trk input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.jdpp .trk::after{content:"";position:absolute;top:0;bottom:0;left:var(--p,0%);width:3px;background:#fff}
.jdpp .ipb{flex:none}
.jdpp .ipb .tm{min-width:calc(10.5*var(--u));text-align:right;font-size:calc(1.3*var(--u));font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jdpp .sub2{font-size:calc(1.45*var(--u));opacity:.8;margin:calc(-.6*var(--u)) 0 calc(1.2*var(--u));word-break:keep-all}
.jdpp .cmp{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.6*var(--u));flex:1;min-height:0}
.jdpp .pn{display:flex;flex-direction:column;gap:calc(.8*var(--u));border-radius:calc(1.6*var(--u));padding:calc(1.2*var(--u));background:#ffffff0a;border:1px solid #ffffff18;min-height:0}
.jdpp .pn.bad{box-shadow:inset 0 3px 0 #ef4444}
.jdpp .pn.good{box-shadow:inset 0 3px 0 #22c55e}
.jdpp .pn>.lb{font-size:calc(1.6*var(--u));font-weight:900;white-space:nowrap}
.jdpp .pn>.lb small{font-size:calc(1.1*var(--u));opacity:.65;margin-left:calc(.6*var(--u));font-weight:700}
.jdpp .pn .v3{flex:1;min-height:0}
.jdpp .pn ul{margin:0;padding-left:calc(1.6*var(--u));font-size:calc(1.35*var(--u));line-height:1.6;word-break:keep-all}
/* ===== 1번 클린 문서형 (v1) ===== */
/* 작전판 */
/* 우리 플레이 타임라인 */
@keyframes jdpLn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
/* ===== 한눈에 보기: 밝은 문서형 ===== */
.jdpp{background:#f4f5f9;color:#1d2433}
.jdpp .kk{color:#7c5cff;opacity:1;letter-spacing:0}
.jdpp .sub,.jdpp .sub2{color:#667085;opacity:1}
.jdpp .gl{background:#fff;border:1px solid #eceef3;box-shadow:0 10px 28px -22px #1d243366}
.jdpp .row{background:#fff;border:1px solid #eceef3}
.jdpp .row.hot{background:#fff4f4;border-color:#fecaca}
.jdpp .row .t{color:#7c5cff}
.jdpp .row .t small{color:#667085}
.jdpp .row .nw{color:#b45309}
.jdpp .row .nx{color:#0369a1}
.jdpp .row .tp{color:#b91c1c}
.jdpp .pg2 dt{color:#7c5cff}
.jdpp .bars i{background:linear-gradient(90deg,#fca5a5,#ef4444)}
.jdpp .bar button{border:1px solid #d0d5dd;background:#fff;color:#1d2433}
.jdpp .dots i{background:#d0d5dd}
.jdpp .dots i.on{background:#1d2433}
.jdpp .rl b{background:var(--rc);color:#fff}
.jdpp .v3{background:#eef0f5}
.jdpp .nowc{background:#fff;border:1px solid #eceef3}
.jdpp .nowc .t{color:#7c5cff}
.jdpp .nextc span{color:#0369a1}
.jdpp .opt select{background:#fff;color:#1d2433;border:1px solid #d0d5dd}
.jdpp .ipb button{background:#1d2433;color:#fff}
.jdpp .ipb .spd{background:#fff;color:#1d2433;border:1px solid #d0d5dd}
.jdpp .trk{background:#e9ecf2}
.jdpp .trk em{background:#1d243366}
.jdpp .trk::after{background:#1d2433}
.jdpp .cmp{align-items:stretch}
.jdpp .pn{background:#fff;border:1px solid #eceef3;box-shadow:0 12px 30px -22px #1d243366}
.jdpp .pn.bad{box-shadow:inset 0 5px 0 #ef4444,0 12px 30px -22px #1d243366}
.jdpp .pn.good{box-shadow:inset 0 5px 0 #16a34a,0 12px 30px -22px #1d243366}
.jdpp .pn.bad>.lb{color:#dc2626}
.jdpp .pn.good>.lb{color:#16a34a}
.jdpp .pn ul{color:#344054}
.jdpp .sl.cmpS{position:fixed;inset:0 0 54px 0;padding:18px 22px 6px}
.jdpp .sl.cmpS .hd{display:flex;align-items:baseline;gap:calc(1.4*var(--u));min-width:0}
.jdpp .sl.cmpS .hd h2{margin:0;font-size:clamp(18px,calc(2.1*var(--u)),34px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jdpp .sl.cmpS .hd .kk{flex:none;font-size:calc(1.1*var(--u));letter-spacing:.04em;white-space:nowrap}
.jdpp .sl.cmpS .sub2{margin:calc(.3*var(--u)) 0 calc(.8*var(--u));font-size:calc(1.15*var(--u));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .sl.cmpS .cmp{flex:1;min-height:0;width:100%;gap:calc(1*var(--u))}
.jdpp .sl.cmpS .pn{padding:calc(.7*var(--u));gap:calc(.5*var(--u));height:100%;box-sizing:border-box}
.jdpp .sl.cmpS .pn>.lb{font-size:calc(1.3*var(--u))}
.jdpp .sl.cmpS .pn .v3{flex:1;min-height:0;width:100%;border-radius:calc(1*var(--u))}
.jdpp .sl.cmpS .pn ul{font-size:clamp(12px,calc(1.15*var(--u)),18px);line-height:1.5;height:calc(4.6*var(--u));min-height:52px;overflow:auto;flex:none}
/* 시안 C · 한 장 한 메시지 */
.jdpp{background:#fbfaf7;color:#111}
.jdpp .kk{color:#7c5cff;font-weight:900;letter-spacing:.1em}
.jdpp h1,.jdpp h2{color:#111;letter-spacing:-.03em}
.jdpp h2 u,.jdpp h1 u{text-decoration:none;background:linear-gradient(transparent 62%,#ffe08a 0)}
.jdpp .sub,.jdpp .sub2{color:#666}
.jdpp .gl,.jdpp .row,.jdpp .nowc{background:#fff;border:0;box-shadow:0 20px 40px -30px #0005}
.jdpp .bar button{background:#fff;border:1px solid #ddd8cc;color:#111}
.jdpp .dots i{background:#ddd8cc}
.jdpp .dots i.on{background:#111}
.jdpp .v3{background:#f1efe9}
.jdpp .top{display:flex;align-items:baseline;gap:calc(1.6*var(--u));min-width:0}
.jdpp .top .no{flex:none;font-weight:900;color:#7c5cff;font-size:calc(1.4*var(--u));letter-spacing:.1em;white-space:nowrap}
.jdpp .top h2{margin:0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(20px,calc(2.8*var(--u)),44px)}
.jdpp .top .ts{margin-left:auto;flex:none;color:#888;font-weight:800;font-size:calc(1.2*var(--u));white-space:nowrap}
.jdpp .bt{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(1.6*var(--u));margin-top:calc(2.4*var(--u))}
.jdpp .bt>div{border-top:3px solid #111;padding-top:calc(.9*var(--u));display:flex;align-items:baseline;gap:calc(1*var(--u));min-width:0}
.jdpp .bt b{font-size:calc(3.4*var(--u));font-weight:900;letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums}
.jdpp .bt b em{font-style:normal;font-size:.5em;color:#999;margin-left:2px}
.jdpp .bt span{color:#666;font-weight:700;font-size:calc(1.3*var(--u));white-space:nowrap;word-break:keep-all}
.jdpp .sl.cvS{justify-content:center}
.jdpp .sl.cvS h1.cvh{font-size:calc(9*var(--u));line-height:1.02;margin:calc(1.2*var(--u)) 0 calc(1.4*var(--u))}
.jdpp .sl.cvS .sub{font-size:calc(1.8*var(--u));color:#555;word-break:keep-all}
.jdpp .hint2{margin-top:calc(2*var(--u));color:#aaa;font-weight:700;font-size:calc(1.1*var(--u))}
/* 비교 장 */
.jdpp .sl.cmpS{background:#fbfaf7;padding:18px 24px 8px}
.jdpp .sl.cmpS .sub2{margin:calc(.4*var(--u)) 0 calc(.9*var(--u));font-size:calc(1.2*var(--u));color:#777}
.jdpp .sl.cmpS .cmp{grid-template-columns:1fr calc(3.4*var(--u)) 1fr;gap:calc(.6*var(--u));align-items:stretch}
.jdpp .sl.cmpS .arw{align-self:center;text-align:center;font-size:calc(2.6*var(--u));font-weight:900;color:#c5c0b3}
.jdpp .sl.cmpS .pn,.jdpp .sl.cmpS .pn.bad,.jdpp .sl.cmpS .pn.good{position:relative;background:#fff;border:0;border-radius:22px;box-shadow:0 20px 40px -30px #0006;padding:calc(.6*var(--u))}
.jdpp .sl.cmpS .pn>.lb{position:absolute;z-index:2;left:calc(1.2*var(--u));top:calc(1*var(--u));display:inline-flex;align-items:center;box-sizing:border-box;height:calc(2.6*var(--u));line-height:calc(2.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;font-size:calc(1.25*var(--u));font-weight:900;white-space:nowrap}
.jdpp .sl.cmpS .pn>.lb small{font-size:.78em;margin-left:calc(.5*var(--u));opacity:.75}
.jdpp .sl.cmpS .pn>.lb.x{background:#fee2e2;color:#b91c1c}
.jdpp .sl.cmpS .pn>.lb.o{background:#dcfce7;color:#15803d}
.jdpp .sl.cmpS .pn .v3{border-radius:16px}
.jdpp .sl.cmpS .pn ul{color:#333;height:calc(4*var(--u));min-height:46px}
.jdpp .sl.cmpS .bt.sm{margin-top:calc(.8*var(--u));gap:calc(1.2*var(--u))}
.jdpp .sl.cmpS .bt.sm>div{padding-top:calc(.4*var(--u))}
.jdpp .sl.cmpS .bt.sm b{font-size:calc(2*var(--u))}
.jdpp .sl.cmpS .bt.sm span{font-size:calc(1.1*var(--u))}
/* 롤 칩 · 강조 */
.jdpp .ipl{display:flex;flex-direction:column;flex:1;min-height:0;margin-top:calc(1*var(--u))}
.jdpp .rch{display:flex;gap:calc(.4*var(--u))}
.jdpp .rch button.rch-b.rch-b{flex:1 1 auto;padding:0 calc(.3*var(--u))}
.jdpp .opt label.optl.optl{display:inline-flex;align-items:center;gap:0;margin:0;font:inherit;color:inherit;white-space:nowrap}
.jdpp .trk input.trk-i.trk-i{padding:0;border:0;border-radius:0;min-height:0}
.jdpp .rch button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:calc(2.6*var(--u));line-height:calc(2.6*var(--u));padding:0 calc(1*var(--u));border-radius:999px;border:1.5px solid #ddd8cc;background:#fff;color:#333;font:inherit;font-size:calc(1.2*var(--u));font-weight:900;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s,border-color .2s}
.jdpp .rch button[aria-pressed=true]{background:var(--rc,#111);border-color:var(--rc,#111);color:#fff}
.jdpp .rl div{transition:opacity .25s}
.jdpp .rl div.dim{opacity:.3}
.jdpp .rl div.me{font-weight:900;background:#ffe08a66;border-radius:8px;padding:2px 6px}
/* 타임라인 장 */
.jdpp .sl.tlS{overflow:auto}
.jdpp .tlw{margin-top:calc(1.2*var(--u));min-width:0}
/* 페이지 결론 재생기 */
@media (max-width:760px){.jdpp .sl.cmpS .cmp{grid-template-columns:1fr}
.jdpp .sl.cmpS .arw{display:none}
.jdpp .top .ts{display:none}
.jdpp .sl.cvS h1.cvh{font-size:calc(12*var(--u))}}
@media print{.jdprint .pg{min-height:180mm;padding-bottom:10mm;box-sizing:border-box}
.jdprint .ft2{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;font-size:9.5px;color:#999;border-top:1px solid #e6e2f0;padding-top:3px}
.jdprint h1{font-size:30px}
.jdprint h2 small{font-size:12px}
.jdprint .lead{font-size:14.5px;line-height:1.7;margin:4px 0 14px}
.jdprint .kv{width:auto;min-width:60%;font-size:12px}
.jdprint .kv th{width:26mm}
.jdprint .toc{grid-template-columns:1fr;max-width:150mm}
.jdprint .t1{font-size:11.5px}
.jdprint .t1 td.n{white-space:nowrap;font-weight:800;color:#3b2e5a}
.jdprint .tt tr.hot td{background:#fdf2f2}
.jdprint .tt{font-size:10px;line-height:1.35}
.jdprint .tt td,.jdprint .tt th{padding:2px 5px}
.jdprint .rt td,.jdprint .rt th{padding:2px 4px}
.jdprint .mech .figs{grid-template-columns:1fr 1fr}
.jdprint .mech .two{grid-template-columns:1fr 108mm}
.jdprint .tt td:nth-child(2){width:38%}
.jdprint .k4{padding-left:20px;font-size:13px}
.jdprint .k4 li{margin:0 0 6px}
.jdprint .k4 b{display:block}
.jdprint .k4 span{color:#555}
.jdprint .mech .two{grid-template-columns:1fr 118mm}
.jdprint .mech p{font-size:12.5px;line-height:1.65}
.jdprint .sg{padding-left:20px}
.jdprint .sg li::marker{content:counter(list-item) ". ";color:#15803d;font-weight:900}
.jdprint .sg li,.jdprint .wn li{font-size:12.5px;line-height:1.6}
.jdprint .rt td{font-size:10.5px}
.jdprint .pats .t1{font-size:10.5px;margin-top:4px}
.jdprint .pats .t1 th{width:16mm}}
/* 한눈에 보기: 기믹 설명을 한 장에 한 가지씩 */
.jdpp .sl.exS{justify-content:flex-start}
.jdpp .stag{display:inline-flex;align-items:center;justify-content:center;height:calc(3.4*var(--u));line-height:calc(3.4*var(--u));padding:0 calc(1.3*var(--u));border-radius:calc(1.7*var(--u));font-size:calc(1.6*var(--u));font-weight:900;color:#fff;vertical-align:middle;margin-left:calc(.6*var(--u));white-space:nowrap;box-sizing:border-box;padding-top:1.5px}
.jdpp .stag.ov{background:#6d4fd6}
.jdpp .stag.sg{background:#15803d}
.jdpp .stag.wn{background:#c2410c}
.jdpp .xlead{font-size:calc(2.5*var(--u));line-height:1.55;font-weight:700;word-break:keep-all;margin:calc(2.4*var(--u)) 0 calc(1.6*var(--u));max-width:92%}
.jdpp .xpts{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:calc(1.6*var(--u));margin:calc(1*var(--u)) 0}
.jdpp .xp{background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2*var(--u)) calc(2.2*var(--u));box-shadow:0 10px 28px -20px #1d243366;border-top:calc(.6*var(--u)) solid #6d4fd6;display:flex;flex-direction:column;gap:calc(1*var(--u))}
.jdpp .xp b{width:calc(4.4*var(--u));height:calc(4.4*var(--u));border-radius:50%;background:#f1ecff;color:#6d4fd6;display:flex;align-items:center;justify-content:center;font-size:calc(2.3*var(--u));font-weight:900}
.jdpp .xp span{font-size:calc(2.2*var(--u));line-height:1.55;font-weight:700;word-break:keep-all}
.jdpp .xso{margin-top:calc(1.8*var(--u));background:#f1ecff;border-radius:calc(1.4*var(--u));padding:calc(1.5*var(--u)) calc(2*var(--u));font-size:calc(2.3*var(--u));font-weight:900;color:#3b2e5a;word-break:keep-all;line-height:1.5}
.jdpp .xst{margin-top:auto;align-self:flex-start;background:#fdf2f2;color:#b42318;border-radius:calc(1*var(--u));padding:calc(.9*var(--u)) calc(1.4*var(--u));font-size:calc(1.6*var(--u));font-weight:800}
.jdpp .xstep,.jdpp .xwarn{list-style:none;margin:calc(2.6*var(--u)) 0 0;padding:0;display:grid;gap:calc(1.6*var(--u))}
.jdpp .xstep li{display:flex;align-items:center;gap:calc(2*var(--u));background:#fff;border-radius:calc(1.6*var(--u));padding:calc(1.9*var(--u)) calc(2.4*var(--u));box-shadow:0 10px 28px -20px #1d243366;border-left:calc(.7*var(--u)) solid #15803d}
.jdpp .xstep b{flex:none;width:calc(5*var(--u));height:calc(5*var(--u));border-radius:50%;background:#15803d;color:#fff;display:flex;align-items:center;justify-content:center;font-size:calc(2.6*var(--u));font-weight:900}
.jdpp .xstep span,.jdpp .xwarn span{font-size:calc(2.35*var(--u));line-height:1.5;font-weight:700;word-break:keep-all}
.jdpp .xwarn li{display:flex;align-items:center;gap:calc(1.8*var(--u));background:#fff8f1;border:1px solid #fed7aa;border-radius:calc(1.6*var(--u));padding:calc(1.9*var(--u)) calc(2.4*var(--u))}
.jdpp .xwarn i{font-style:normal;font-size:calc(3*var(--u))}
.jdpp .xstep li,.jdpp .xwarn li,.jdpp .xp{opacity:0;transform:translateY(calc(1.4*var(--u)));transition:opacity .45s ease,transform .45s ease}
.jdpp .sl.cur .xstep li,.jdpp .sl.cur .xwarn li,.jdpp .sl.cur .xp{opacity:1;transform:none}
.jdpp .sl.cur li:nth-child(2),.jdpp .sl.cur .xp:nth-child(2){transition-delay:.12s}
.jdpp .sl.cur li:nth-child(3),.jdpp .sl.cur .xp:nth-child(3){transition-delay:.24s}
@media (max-width:760px){.jdpp .xpts{grid-template-columns:1fr}}
/* 왼쪽 가장자리에 마우스 → 목차 */
.jdpp .tz{position:absolute;left:0;top:0;bottom:0;width:18px;z-index:30}
.jdpp .toc{position:absolute;left:0;top:0;bottom:0;width:300px;z-index:31;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);box-shadow:12px 0 40px -18px #1d243366;transform:translateX(-102%);transition:transform .28s cubic-bezier(.2,.8,.2,1);overflow:auto;padding:18px 12px 24px}
.jdpp .toc.on{transform:none}
.jdpp .toc .tch{font-size:16px;font-weight:900;margin:0 6px 10px}
.jdpp .toc .tcg{font-size:12px;font-weight:800;color:#7c5cff;margin:12px 8px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .toc ol{list-style:none;margin:0;padding:0}
.jdpp .toc button{width:100%;display:flex;align-items:center;gap:8px;border:0;background:none;border-radius:9px;padding:6px 8px;font:inherit;font-size:13px;color:#1d2433;text-align:left;cursor:pointer}
.jdpp .toc button:hover{background:#f1ecff}
.jdpp .toc button.on{background:#6d4fd6;color:#fff}
.jdpp .toc button em{flex:none;font-style:normal;font-size:11px;font-weight:800;width:22px;text-align:right;opacity:.6}
.jdpp .toc button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;word-break:keep-all}
/* 한눈에 보기: 문제 기믹 설명 장 */
.jdpp .sl.mxS{overflow:auto}.jdpp.cast .bk i{font-style:normal}.jdpp.cast .cbg{opacity:.2}@media (max-width:760px){.jdpp.cast .bk i{display:none}.jdpp.cast .mxS .mx{min-width:0;width:100%;gap:3px}.jdpp.cast .mxS .mx .rn{grid-template-columns:auto auto;gap:4px;padding-right:4px;font-size:12px}.jdpp.cast .mxS .mx .th,.jdpp.cast .mxS .mx .th small{font-size:9px;letter-spacing:-.04em}}
.jdpp .mlist{list-style:none;margin:calc(2*var(--u)) 0 0;padding:0;display:grid;gap:calc(1.1*var(--u))}
.jdpp .mlist li{display:flex;align-items:baseline;gap:calc(1.6*var(--u));padding:calc(1.2*var(--u)) calc(1.8*var(--u));background:#fff;border-radius:calc(1.2*var(--u));box-shadow:0 2px 10px #0000000f}
.jdpp .mlist b{font-size:calc(2.6*var(--u));color:#6d4fd6;font-weight:900}
.jdpp .mlist span{flex:1;font-size:calc(2.1*var(--u));font-weight:800;word-break:keep-all}
.jdpp .mlist em{font-style:normal;font-size:calc(1.5*var(--u));color:#777;white-space:nowrap}
.jdpp .m3{display:grid;grid-template-columns:1fr 1.15fr 1.15fr;gap:calc(1.6*var(--u));margin-top:calc(1.8*var(--u))}
.jdpp .m3 .c{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1.6*var(--u)) calc(1.8*var(--u));box-shadow:0 2px 10px #0000000f;border-top:calc(.5*var(--u)) solid #6d4fd6}
.jdpp .m3 .sg{border-top-color:#15803d}
.jdpp .m3 .wn{border-top-color:#c2410c}
.jdpp .m3 h4{margin:0 0 calc(.8*var(--u));font-size:calc(1.9*var(--u));font-weight:900}
.jdpp .m3 p,.jdpp .m3 li{font-size:calc(1.6*var(--u));line-height:1.55;word-break:keep-all}
.jdpp .m3 ul{margin:0;padding-left:calc(2*var(--u))}
.jdpp .m3 li{margin:0 0 calc(.5*var(--u))}
.jdpp .m3 li b{color:#6d4fd6;margin-right:calc(.4*var(--u));white-space:nowrap}
@media (max-width:760px){.jdpp .m3{grid-template-columns:1fr}}
/* 개요 · 제안 · 주의사항 세 칸 */
.jdpp .mb3{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:calc(1.6*var(--u));margin-top:calc(1.6*var(--u));align-items:stretch}
.jdpp .mb3 .b{background:#fff;border-radius:calc(1.4*var(--u));overflow:hidden;box-shadow:0 4px 18px #0000001a;display:flex;flex-direction:column}
.jdpp .mb3 h4{margin:0;display:flex;align-items:center;gap:calc(.8*var(--u));padding:calc(1.1*var(--u)) calc(1.8*var(--u));font-size:calc(2.2*var(--u));font-weight:900;color:#fff;white-space:nowrap}
.jdpp .mb3 h4 i,.jdprint .mb3 h4 i{font-style:normal}
.jdpp .mb3 h4 small{margin-left:auto;font-size:calc(1.3*var(--u));font-weight:700;opacity:.88}
.jdpp .mb3 .ov h4,.jdprint .mb3 .ov h4{background:#6d4fd6}
.jdpp .mb3 .sg h4,.jdprint .mb3 .sg h4{background:#15803d}
.jdpp .mb3 .wn h4,.jdprint .mb3 .wn h4{background:#c2410c}
.jdpp .mb3 ul,.jdpp .mb3 ol{margin:0;padding:calc(1.4*var(--u)) calc(1.8*var(--u)) calc(.6*var(--u)) calc(3.6*var(--u))}
.jdpp .mb3 li{font-size:calc(1.65*var(--u));line-height:1.6;word-break:keep-all;margin:0 0 calc(.7*var(--u))}
.jdpp .mb3 .ovl,.jdprint .mb3 .ovl{list-style:none;padding-left:calc(1.8*var(--u))}
.jdpp .mb3 .ovl li.sub{padding-left:calc(1.2*var(--u))}
.jdpp .mb3 .ovl li.so{background:#f1ecff;border-radius:calc(.8*var(--u));padding:calc(.8*var(--u)) calc(1.1*var(--u));font-weight:800;color:#3b2e5a}
.jdpp .mb3 .st{margin:auto calc(1.8*var(--u)) calc(1.4*var(--u));padding:calc(.7*var(--u)) calc(1.1*var(--u));border-radius:calc(.8*var(--u));background:#fdf2f2;color:#b42318;font-weight:800;font-size:calc(1.4*var(--u))}
.jdpp .mb3 .sg li::marker,.jdprint .mb3 .sg li::marker{font-weight:900;color:#15803d}
.jdpp .mb3 .wn,.jdprint .mb3 .wn{background:#fff8f1}
.jdpp .mb3 .wn li::marker,.jdprint .mb3 .wn li::marker{color:#c2410c}
@media (max-width:760px){.jdpp .mb3{grid-template-columns:1fr}}
@media print{.jdprint .mb3{display:grid;grid-template-columns:1fr;gap:7px}
.jdprint .mb3 .b{border:1px solid #e6e2f0;border-radius:9px;overflow:hidden;break-inside:avoid}
.jdprint .mb3 h4{margin:0;border:0;display:flex;align-items:center;gap:6px;padding:4px 10px;font-size:13px;color:#fff;white-space:nowrap}
.jdprint .mb3 h4 small{margin-left:auto;font-size:10px;font-weight:700;opacity:.9}
.jdprint .mb3 ul,.jdprint .mb3 ol{margin:0;padding:6px 10px 2px 24px}
.jdprint .mb3 li{font-size:11.5px;line-height:1.55;margin:0 0 3px;word-break:keep-all}
.jdprint .mb3 .ovl li.sub{padding-left:8px}
.jdprint .mb3 .ovl li.so{background:#f1ecff;border-radius:6px;padding:3px 7px;font-weight:800;color:#3b2e5a}
.jdprint .mb3 .st{margin:2px 10px 7px;padding:3px 7px;border-radius:6px;background:#fdf2f2;color:#b42318;font-weight:800;font-size:10.5px}
.jdprint .mb3 .ft{margin:4px 10px 8px;width:calc(100% - 20px)}
.jdprint .mb3 .b.sg{padding-left:0}
.jdprint .mb3 .sg ol li::marker{content:counter(list-item) ". ";color:#15803d;font-weight:900}
.jdprint .mb3 .wn ul{list-style:disc}
.jdprint .mb3 ul.ovl{padding:6px 12px 2px 12px}}
/* 택틱 제안서 (인쇄 → PDF) */
.jdprint{display:none}
@media print{@page{size:A4 landscape;margin:11mm 12mm}
html.jprinting,html.jprinting body{background:#fff!important;height:auto!important;overflow:visible!important}
html.jprinting body>*:not(.jdprint){display:none!important}
html.jprinting .jdprint{display:block;color:#151320;font:13px/1.55 "Pretendard","Noto Sans KR",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.jdprint .pg{break-after:page;page-break-after:always;position:relative}
.jdprint .pg:last-child{break-after:auto;page-break-after:auto}
.jdprint .k{font-size:11px;font-weight:800;letter-spacing:.06em;color:#6d4fd6;margin-bottom:4px}
.jdprint h1{font-size:32px;line-height:1.25;margin:6px 0 10px;font-weight:900;word-break:keep-all}
.jdprint h2{font-size:21px;margin:0 0 10px;font-weight:900;word-break:keep-all}
.jdprint h2 small{font-size:12px;color:#777;font-weight:600;margin-left:6px}
.jdprint h3{font-size:14px;margin:16px 0 6px;font-weight:900}
.jdprint h4{font-size:13px;margin:10px 0 4px;font-weight:900;color:#3b2e5a;border-left:3px solid #6d4fd6;padding-left:7px}
.jdprint p{margin:0 0 6px}
.jdprint .lead{font-size:14px;color:#444;max-width:780px}
.jdprint .nums{display:flex;gap:28px;margin:14px 0 6px;border-top:2px solid #111;padding-top:10px}
.jdprint .nums b{display:block;font-size:24px;font-weight:900;white-space:nowrap}
.jdprint .nums b em{font-size:14px;color:#888;font-style:normal}
.jdprint .nums span{font-size:11px;color:#666;white-space:nowrap}
.jdprint .toc{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px 22px}
.jdprint .toc li{display:flex;gap:10px;align-items:baseline;border-bottom:1px solid #e6e2f0;padding:5px 0}
.jdprint .toc b{color:#6d4fd6;font-size:15px}
.jdprint .toc span{flex:1;font-weight:700}
.jdprint .toc em{font-style:normal;color:#888;font-size:11px;white-space:nowrap}
.jdprint .meta{position:absolute;bottom:0;left:0;font-size:10px;color:#999}
.jdprint .cv{min-height:170mm}
.jdprint .hd{display:flex;align-items:baseline;gap:12px;border-bottom:2px solid #111;padding-bottom:6px;margin-bottom:8px}
.jdprint .hd .no{font-size:26px;font-weight:900;color:#6d4fd6}
.jdprint .hd h2{flex:1;margin:0}
.jdprint .hd .ts{font-size:11px;color:#777;white-space:nowrap}
.jdprint .two{display:grid;grid-template-columns:1fr 128mm;gap:14px;align-items:start}
.jdprint .figs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.jdprint .figs .pf:only-child{grid-column:1/-1;max-width:80mm;justify-self:center}
.jdprint .pf{margin:0;border:1px solid #e3dfea;border-radius:8px;padding:4px 4px 6px;break-inside:avoid}
.jdprint .pf svg{display:block;width:100%;height:auto}
.jdprint .pf figcaption{font-size:10.5px;text-align:center;color:#555;white-space:nowrap}
.jdprint .pf .x{color:#b91c1c}
.jdprint .pf .o{color:#15803d}
.jdprint ul{margin:0 0 4px;padding-left:18px}
.jdprint li{margin:1px 0}
.jdprint .sg li::marker{content:"○  ";color:#15803d;font-weight:900}
.jdprint .wn li::marker{content:"!  ";color:#c2410c;font-weight:900}
.jdprint .wn li b{color:#6d4fd6;margin-right:4px;white-space:nowrap}
.jdprint table{border-collapse:collapse;width:100%;font-size:10.5px;margin:6px 0}
.jdprint .ft{break-inside:avoid}
.jdprint tr{break-inside:avoid}
.jdprint th,.jdprint td{border:1px solid #ddd8e8;padding:3px 6px;text-align:left;vertical-align:top}
.jdprint .k{color:#e8571c}
.jdprint h4{border-left-color:#ff6b2c}
.jdprint .toc b{color:#ff6b2c}
.jdprint .cvb{height:186mm;display:grid;grid-template-rows:1fr 58mm;border-radius:6px;overflow:hidden;break-inside:avoid}
.jdprint .cvb .top{background:#ff6b2c;position:relative;padding:14mm 16mm;color:#fff}
.jdprint .cvb .num{position:absolute;right:10mm;top:-6mm;font-size:84mm;font-weight:900;line-height:1;color:#ffffff38;letter-spacing:-4mm}
.jdprint .cvb .k2{font-weight:900;font-size:12px;letter-spacing:.25em}
.jdprint .cvb h1{position:absolute;left:16mm;bottom:12mm;margin:0;font-size:40px;line-height:1.12;font-weight:900;letter-spacing:-1px;color:#fff}
.jdprint .cvb .bot{position:relative;padding:8mm 16mm;background:#fff}
.jdprint .st3{display:grid;grid-template-columns:repeat(3,1fr);gap:10mm;max-width:150mm}
.jdprint .st3 div{border-top:4px solid #1c1f3a;padding-top:6px}
.jdprint .st3 b{display:block;font-size:28px;font-weight:900;color:#1c1f3a;white-space:nowrap}
.jdprint .st3 span{font-size:11px;color:#556;white-space:nowrap}
.jdprint .ics{position:absolute;right:16mm;top:9mm;display:flex;gap:8px}
.jdprint .ics i{width:12mm;height:12mm;border-radius:50%;background:#f3f4f8;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px}
.jdprint .cft{position:absolute;left:16mm;right:16mm;bottom:6mm;display:flex;justify-content:space-between;gap:10mm;font-size:10.5px;color:#778}
.jdprint .tocp h2.big{font-size:30px;margin:4px 0 12px}
.jdprint .tc2{display:grid;grid-template-columns:1fr 1fr;gap:14mm}
.jdprint .tc2 .grp{font-size:11px;font-weight:900;letter-spacing:.2em;color:#889;margin:4px 0 4px}
.jdprint .tc2 ol{list-style:none;margin:0;padding:0}
.jdprint .tc2 li{display:grid;grid-template-columns:14mm 1fr auto;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #e6e7ee}
.jdprint .tc2 li b{font-size:22px;font-weight:900;color:#c9ccd8}
.jdprint .tc2 li.hot b{color:#ff6b2c}
.jdprint .tc2 li span{font-size:14px;font-weight:700}
.jdprint .tc2 li em{font-style:normal;font-size:11px;color:#889;white-space:nowrap}
.jdprint .hd2{display:flex;align-items:center;gap:12px;border-bottom:2px solid #1c1f3a;padding-bottom:7px;margin-bottom:10px}
.jdprint .hd2 .no{font-size:30px;font-weight:900;color:#ff6b2c;line-height:1}
.jdprint .hd2 .k{margin:0}
.jdprint .hd2 h2{margin:0;font-size:21px}
.jdprint .hd2 .ic{font-style:normal;margin-right:6px}
.jdprint .tg{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:99px;font-size:11.5px;font-weight:900;white-space:nowrap;margin-bottom:6px}
.jdprint .ex2{display:grid;grid-template-columns:1fr 118mm;gap:12mm;align-items:start}
.jdprint .what{background:#f5f6fa;border-radius:10px;padding:10px 14px;margin-bottom:10px}
.jdprint .what .tg{background:#1c1f3a;color:#fff}
.jdprint .what p{font-size:17px;margin:2px 0}
.jdprint .pt{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:7px}
.jdprint .pt li{display:grid;grid-template-columns:24px 1fr;gap:10px;align-items:start;font-size:16px;line-height:1.6}
.jdprint .pt li b{width:24px;height:24px;border-radius:50%;background:#ff6b2c;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:12px;line-height:24px;padding-top:1px;box-sizing:border-box}
.jdprint .so{background:#fff3ec;border:2px solid #ff6b2c;border-radius:10px;padding:9px 14px}
.jdprint .so .tg{background:#ff6b2c;color:#fff}
.jdprint .so p{font-size:17.5px;font-weight:800;margin:0}
.jdprint .stt{font-size:11px;color:#667;margin-top:8px}
.jdprint .figs1 .pf{max-width:118mm}
.jdprint .why{font-size:12px;color:#b91c1c;font-weight:700;margin-top:6px}
.jdprint .noact{border:1px dashed #ccd;border-radius:10px;padding:20mm 8mm;text-align:center;color:#889}
.jdprint .bx{border-radius:10px;padding:9px 13px;margin-bottom:9px}
.jdprint .bx ol,.jdprint .bx ul{font-size:13px}
.jdprint .bx.sg{background:#effaf3;border:1.5px solid #9fdcb5}
.jdprint .bx.sg .tg{background:#15803d;color:#fff}
.jdprint .bx.wn{background:#fff7ed;border:1.5px solid #fdba74}
.jdprint .bx.wn .tg{background:#c2410c;color:#fff}
.jdprint .mech .figs{grid-template-columns:1fr}
.jdprint .mech .figs .pf{max-width:118mm;justify-self:center}
.jdprint th{background:#f3f0fa;white-space:nowrap}
.jdprint .rt th small{display:block;font-weight:500;color:#777;white-space:normal;max-width:34mm}
.jdprint .ft td.in{color:#15803d;font-weight:900}
.jdprint .ft td.out{color:#c2410c;font-weight:900}
.jdprint .cz div{display:grid;grid-template-columns:44mm 1fr 40mm;gap:8px;align-items:center;margin:4px 0}
.jdprint .cz span{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdprint .cz i{display:block;height:10px;border-radius:5px;background:#d24545}
.jdprint .cz em{font-style:normal;font-size:11px;color:#666;white-space:nowrap}
.jdprint .kg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.jdprint .kg div{border:1px solid #e3dfea;border-radius:8px;padding:8px}
.jdprint .kg i{font-style:normal;font-size:18px}
.jdprint .kg b{display:block;margin:2px 0}
.jdprint .kg small{color:#666;font-size:11px}
.jdprint .pats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.jdprint .pats>div{border:1px solid #e3dfea;border-radius:8px;padding:8px;break-inside:avoid}
.jdprint .pats svg{width:100%;height:auto}
.jdprint .pats dl{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;font-size:11px;margin:4px 0 0}
.jdprint .pats dt{font-weight:800}
.jdprint .pats .bd{animation:none!important;opacity:1!important}
.jdprint .bl{font-size:14px;line-height:1.8;padding-left:22px}
.jdprint .rtw{break-inside:avoid}}
@media (prefers-reduced-motion:reduce){.jdpp .sl,.jdpp .bars i{transition:none;animation:none}}`;
    st.textContent += CAST_CSS; document.head.appendChild(st);
  }
  function steps(C) { return C.steps.slice().sort((a, b) => a.t - b.t); }
  function dcount(M, a, b) { return M.D.filter(d => d.rt >= a && d.rt < b).length; }

  const ROLEP = { MT: '#3d8fe0', OT: '#3d8fe0', 힐: '#1f9d55', 근딜: '#d24545', 원딜: '#d24545' };
  /* ---------- 경기 중계 부품 ---------- */
  const sh = (C, s) => (C.short || {})[s.t] || [s.w.split(' (')[0], s.all || ''];
  const LEN = C => C.wallLen || 85, wx = (C, t) => Math.max(0, Math.min(100, t / LEN(C) * 100));
  const OKI = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10.5l4.3 4.3L16.5 6" fill="none" stroke="#1c8a57" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>', NOI = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="#e23d5b" stroke-width="3.2" stroke-linecap="round"/></svg>';
  const okl = (L, no) => `<ul class="okl">${(L || []).map(t => `<li>${no ? NOI : OKI}<span>${esc(t)}</span></li>`).join('')}</ul>`;
  const cutH = C => { const c = C.cut; return c ? `${esc(c[0])}<br><em>${esc(c[1])}</em>${esc(c[2])}` : esc(C.head || C.title); };
  const teles = C => Object.keys(C.tele || {}).filter(k => (C.cmp || {})[k]);
  // 전투 전체 막대: 단계마다 왼쪽 · 너비 (HP 를 안 깎는 단계는 좁게)
  function phSeg(C) { const P = C.phases || [], G = 9, w = p => (p[2] - p[3]) || G, sum = P.reduce((a, p) => a + w(p), 0) || 1; let x = 0;
    const L = P.map((p, i) => { const o = { p, x, w: w(p) / sum * 100, now: i === P.length - 1 }; x += o.w; return o; }), z = L[L.length - 1]; if (z) z.r = Math.max(8, (z.p[2] - C.wallHp) / Math.max(1, z.p[2] - z.p[3]) * 100); return L; }
  // 어디서 막히나: 전투 전체 → 막힌 85초를 크게
  function wallMap(C, M, go) {
    const L = phSeg(C); if (!L.length) return ''; const z = L[L.length - 1], hw = z.w * z.r / 100, f = v => v.toFixed(2), len = LEN(C);
    const ax = []; for (let t = 0; t <= len; t += 20) ax.push(`<span style="left:${f(wx(C, t))}%">${t}초</span>`);
    return `<div class="wm${go ? ' go' : ''}"><div class="wf">${L.map(o => `<div class="ph ${o.now ? 'now' : 'ok'}${o.w < 14 ? ' n' : ''}" style="left:${f(o.x)}%;width:${f(o.w)}%"><span class="l"><b>${esc(o.p[0])}</b><i>${o.now ? esc(o.p[1]) + ' · 보스 HP ' + o.p[2] + '%부터' : '통과'}</i></span><em>${o.now ? `<u style="width:${f(o.r)}%"></u>` : ''}</em></div>`).join('')}</div>
      <svg class="fn" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><polygon points="${f(z.x)},0 ${f(z.x + hw)},0 100,10 0,10"/></svg>
      <div class="wz">${(C.walls || []).map((w, i) => { const n = dcount(M, w[1], w[2]); return `<div class="bk${w[2] - w[1] < 12 ? ' s' : ''}" style="left:${f(wx(C, w[1]))}%;width:${f(wx(C, w[2]) - wx(C, w[1]))}%;animation-delay:${.95 + i * .16}s"><b>${esc(w[0])}</b>${n ? `<small>${n}명<i> 쓰러짐</i></small>` : ''}</div>`; }).join('')}</div><div class="wx">${ax.join('')}</div></div>`;
  }
  function miniHtml(C, k) {
    const L = phSeg(C), z = L[L.length - 1], f = v => v.toFixed(2), X = C.tele[k], a = X.rows[0][0], b = X.rows[X.rows.length - 1][0], i = teles(C).indexOf(k);
    return `<div class="mini"><div><div class="l"><b>${z ? esc(z.p[0] + ' · ' + z.p[1]) : ''}</b></div><div class="a">${L.map(o => `<i class="${o.now ? 'g' : ''}" style="left:${f(o.x)}%;width:${f(o.w)}%"></i>${o.now ? `<i class="r" style="left:${f(o.x)}%;width:${f(o.w * o.r / 100)}%"></i>` : ''}`).join('')}</div></div>
      <div><div class="l"><b>${esc(X.n)}</b> <em>${i + 1} / ${teles(C).length}</em></div><div class="b">${(C.walls || []).map(w => `<i style="left:${f(wx(C, w[1]))}%;width:${f(wx(C, w[2]) - wx(C, w[1]))}%"></i>`).join('')}<i class="m" style="left:${f(wx(C, a))}%;width:${f(wx(C, b) - wx(C, a))}%"></i><u></u></div></div></div>`;
  }
  // 멈췄다가 펜으로 그리고 다시 흘러가는 시계: 지난 초 → { t 장면 시각, pi 그리는 중인 펜, pu 펜이 그려진 정도 }
  const HOLD = 3.4, TAIL = 1.4;
  function teleClock(X, s) {
    const [a, b] = X.win, P = X.pen || [], tot = b - a + P.length * HOLD + TAIL; s = s % tot; let t = a;
    for (let i = 0; i < P.length; i++) { const w = P[i][0] - t; if (s < w) return { t: t + s, pi: -1, pu: 0 }; s -= w; t = P[i][0]; if (s < HOLD) return { t, pi: i, pu: s }; s -= HOLD; }
    return { t: Math.min(b, t + s), pi: -1, pu: 0 };
  }
  const PENC = { b: '#2f6fc0', r: '#e23d5b', g: '#1c8a57' };
  // 중계 펜: 바닥 원을 화면에 맞춰 손으로 그린 듯한 고리 + 글 (h = 3D 손잡이, u = 그린 지 몇 초)
  function drawPen(svg, h, items, u, SC, pat) {
    if (!svg) return; if (!items || !h || !h.project) { if (svg._on) { svg.innerHTML = ''; svg._on = 0; } return; } svg._on = 1;
    const W = svg.clientWidth, H = svg.clientHeight, fs = Math.max(15, Math.min(W * .034, H * .066)), lw = Math.max(3, fs * .17); let out = '';
    items.forEach((it, q) => { const v = Math.max(0, Math.min(1, (u - q * .55) / .55)); if (!v) return; const c = PENC[it.c] || '#5b3fd1'; let p = it.on;
      if (p === 'g1' || p === 'grp') p = pat[p]; else if (typeof p[0] === 'string') { const L = SC.pl.filter(z => p.includes(z.id)); if (!L.length) return; p = [L.reduce((a, z) => a + z.x, 0) / L.length, L.reduce((a, z) => a + z.y, 0) / L.length]; }
      const pts = [], N = 54, n = Math.max(2, Math.round(N * v)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i <= N; i++) { const a = -2.2 + i / N * 6.75, k = it.r * (1 + .045 * Math.sin(a * 1.5) + i / N * .06), z = h.project(p[0] + Math.sin(a) * k, p[1] - Math.cos(a) * k, .1); x0 = Math.min(x0, z[0]); x1 = Math.max(x1, z[0]); y0 = Math.min(y0, z[1]); y1 = Math.max(y1, z[1]); if (i <= n) pts.push(z[0].toFixed(1) + ' ' + z[1].toFixed(1)); }
      const d = 'M' + pts.join('L'); out += `<path d="${d}" stroke="#fff" stroke-opacity=".85" stroke-width="${lw + 4}"/><path d="${d}" stroke="${c}" stroke-width="${lw}"/>`;
      if (v < 1 || !it.t) return; const an = (it.at || 3) / 12 * 2 * Math.PI, dx = Math.sin(an), dy = -Math.cos(an), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
      const e = [cx + dx * (rx + lw * 2), cy + dy * (ry + lw * 2)], g = [cx + dx * (rx + fs * 1.9), cy + dy * (ry + fs * 1.5)], tw = [...it.t].reduce((a, ch) => a + (/[ -~]/.test(ch) ? .5 : .95), 0) * fs; let tx = dx > .3 ? g[0] + fs * .35 : dx < -.3 ? g[0] - fs * .35 - tw : g[0] - tw / 2; const ty = Math.max(fs * 1.3, Math.min(H - fs * .6, g[1] + fs * .35)); tx = Math.max(fs * .4, Math.min(W - tw - fs * .4, tx));
      const op = Math.min(1, (u - q * .55 - .55) / .25).toFixed(2), un = [g[0] - e[0], g[1] - e[1]], ul = Math.hypot(un[0], un[1]) || 1, ux = un[0] / ul, uy = un[1] / ul, ah = fs * .5;
      const ar = `M${g[0].toFixed(1)} ${g[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}M${(e[0] + (ux * .8 - uy * .6) * ah).toFixed(1)} ${(e[1] + (uy * .8 + ux * .6) * ah).toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}L${(e[0] + (ux * .8 + uy * .6) * ah).toFixed(1)} ${(e[1] + (uy * .8 - ux * .6) * ah).toFixed(1)}`;
      out += `<g opacity="${op}"><path d="${ar}" stroke="#fff" stroke-opacity=".85" stroke-width="${lw * .8 + 4}"/><path d="${ar}" stroke="${c}" stroke-width="${lw * .8}"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${fs.toFixed(1)}" fill="${c}" stroke-width="${(fs * .28).toFixed(1)}">${esc(it.t)}</text></g>`; });
    svg.innerHTML = out;
  }
  // ---------- 우리 플레이 타임라인 (기믹 성적표 C + 누르면 칸별 줄 A) ----------
  function tlPick(M, S) { const L = M.R.filter(t => t.tl); if (!L.length) return null; const k = S._dTry; const far = L.filter(t => t.tl.end >= (M.C.win[1] - M.C.win[0]) * .6); return L.find(t => t.id === k) || far[far.length - 1] || L[L.length - 1]; }
  const tlName = t => `${esc(t.day || '')} ${t.no || ''}트`;
  const pctS = t => t.pct != null ? Math.round(t.pct * 10) / 10 + '%' : '?';
  // 판 고르기: 날짜별로 묶은 목록 (보스 남은 % 막대 · 가장 멀리 간 판 ★)
  function ddHtml(L, T) {
    const best = L.reduce((a, t) => (t.pct != null && (a == null || t.pct < a.pct)) ? t : a, null);
    const days = []; L.slice().reverse().forEach(t => { const d = t.day || ''; let g = days.find(x => x[0] === d); if (!g) days.push(g = [d, []]); g[1].push(t); });
    const opt = t => `<button type="button" role="option" class="ddo${t === T ? ' on' : ''}" data-dtry="${esc(t.id)}" aria-selected="${t === T}"><b>${t.no || ''}트</b><i aria-hidden="true" title="깎은 만큼"><em style="width:${t.pct != null ? Math.max(3, Math.min(100, 100 - t.pct)) : 0}%"></em></i><span class="pc">${pctS(t)}</span>${t === best ? '<span class="bs" title="가장 멀리 간 판">★</span>' : '<span class="bs"></span>'}</button>`;
    return `<div class="dd"><span class="ddk">판 고르기</span><button type="button" class="ddb" aria-haspopup="listbox" aria-expanded="false"><span class="ddv">${tlName(T)} · ${pctS(T)}</span><svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ddl" role="listbox" aria-label="판 고르기">${days.map(([d, ts]) => `<div class="ddg">${esc(d)}<small>${ts.length}판</small></div>${ts.map(opt).join('')}`).join('')}</div></div>`;
  }
  /* ===== 다시보기 재생기 (페이지 첫 화면) : 왼쪽 3D(우리 기록 / 이렇게) · 오른쪽 고칠 것 · 아래 재생바 ===== */
  const ICP = { claw: '<path d="M6 4c1 6 1 11-1 16M12 3c1 6 1 12 0 18M18 4c-1 6-1 11 1 16"/>', ice: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3"/>', bird: '<path d="M2 9c5-3 8 0 10 4 2-4 5-7 10-4-4 1-6 4-7 8l-3 3-3-3c-1-4-3-7-7-8z"/>', fire: '<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 2-6 1-10z"/>',
    moon: '<path d="M19 15A8.5 8.5 0 1 1 10 4a7 7 0 0 0 9 11z"/>', bolt: '<path d="M13 2 5 13h6l-1 9 9-12h-6z"/>', ring: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', hole: '<circle cx="12" cy="12" r="4"/><path d="M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9"/>', beam: '<path d="M9 2v20M15 2v20M12 6v12"/>', dive: '<path d="M3 5c6 0 10 3 13 9M16 7v8H8M4 20h16"/>', star: '<circle cx="9" cy="15" r="5.5"/><path d="M10 6l4-4M14.5 9.5 21 3M18 14l4-4"/>', dot: '<circle cx="12" cy="12" r="5"/>' };
  const ICK = [[/발톱$|발톱 /, 'claw'], [/얼음/, 'ice'], [/흉조/, 'bird'], [/화염구/, 'fire'], [/원동력/, 'moon'], [/번개/, 'bolt'], [/전차/, 'ring'], [/초신성/, 'hole'], [/광선/, 'beam'], [/인두질|달라가브/, 'dive'], [/유성/, 'star']];
  const icS = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICP[(ICK.find(([re]) => re.test(n)) || [0, 'dot'])[1]]}</svg>`;
  const TKEY = [[/얼음구|화염구/, 'ice'], [/번개/, 'lit'], [/광선|초신성/, 'beam'], [/발톱/, 'claw'], [/인두질|유성/, 'cau']];
  const NUMK = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const labOf = (C, k) => (SLOTS(C).find(q => q[0] === k) || [0, k])[1];
  const secK = t => (t < 0 ? '−' : '') + Math.round(Math.abs(t)) + '초';
  // 「내 칸」 줄을 닫아 뒀나 (이 브라우저에 기억)
  const ROK = 'jamkeon.deepRo', roShut = () => { try { return localStorage.getItem(ROK) === '1'; } catch (e) { return false; } };
  // 한 판의 기믹 목록: 얼음구는 잘 넘긴 것끼리 하나로, 틀린 것만 따로
  function evs(C, T) {
    const E = [], ice = [];
    ((T && T.tl && T.tl.ev) || []).forEach(e => { const o = { n: e[1], t: e[2], st: e[3], raw: e[4] || [] }; (/^얼음구/.test(e[1]) ? ice : E).push(o); });
    const ok = ice.filter(o => o.st !== 'bad'), bad = ice.filter(o => o.st === 'bad');
    bad.forEach(o => { const p = E.find(q => q.ice && Math.abs(q.t - o.t) < 4); if (p) { p.raw = p.raw.concat(o.raw); return; } E.push(Object.assign(o, { n: '얼음구', ice: 1 })); });
    if (!bad.length && ok.length) E.push({ n: '얼음구', t: ok[0].t, st: ok.some(o => o.st === 'ok') ? 'ok' : 'na', raw: [] });
    E.sort((a, b) => a.t - b.t);
    E.forEach(o => { const who = re => [...new Set(o.raw.filter(x => re.test(x)).map(x => x.split(' ')[0]))].filter(k => SLOTS(C).some(q => q[0] === k)); o.dead = who(/💀/); o.cold = who(/남음/); o.k = (TKEY.find(([re]) => re.test(o.n)) || [])[1]; });
    return E;
  }
  const whoS = (C, L) => L.length >= 7 ? '거의 모두' : L.length > 3 ? L.length + '명' : L.map(k => labOf(C, k)).join(' · ');
  const whyL = (C, e) => [e.cold.length ? `${whoS(C, e.cold)} 얼음이 안 녹음` : '', e.dead.length ? `${whoS(C, e.dead)} 쓰러짐` : ''].filter(Boolean);
  const fixL = (C, e) => { const X = (C.tele || {})[e.k]; if (X && X.star && /유성/.test(e.n)) return X.star; if (X && X.by && X.by[e.n]) return X.by[e.n]; if (X && !(e.k === 'claw' && e.t < 40)) return X.ok; const s = steps(C).reduce((a, q) => Math.abs(q.t - e.t) < Math.abs(a.t - e.t) ? q : a); return [sh(C, s)[1]].concat(e.k === 'claw' ? ['대기하는 탱커는 옆으로'] : []).filter(Boolean); };
  // 재생바 아이콘을 위 · 아래 두 줄에: 아이콘끼리 겹치지 않게 → 이름이 많이 보이게 (틀린 것 이름 먼저) · [줄, 이름 보임]
  function lanes(L, iw) {
    let B = [{ e: [-1e9, -1e9], c: 0, l: 1, o: [] }];
    L.forEach(q => { const N = []; B.forEach(b => [0, 1].forEach(k => [1, 0].forEach(s => { const h = (s ? Math.max(iw, q.w) : iw) / 2, a = q.x - h; if (s && a < b.e[k]) return;
      const e = b.e.slice(); e[k] = Math.max(e[k], q.x + h); N.push({ e, c: b.c + (s ? 0 : q.bad ? 4 : 1) + (a < b.e[k] ? 30 + b.e[k] - a : 0) + (b.l === k ? .1 : 0), l: k, o: b.o.concat([[k, s]]) }); })));
      B = N.sort((x, y) => x.c - y.c).slice(0, 80); });
    return B[0].o;
  }
  const px = (C, t) => (Math.max(C.win[0], Math.min(C.win[1], t)) - C.win[0]) / (C.win[1] - C.win[0]) * 100;
  const PLAYI = '<svg class="ip" viewBox="0 0 20 22" aria-hidden="true"><path d="M4 2v18l14-9z"/></svg><svg class="is" viewBox="0 0 20 22" aria-hidden="true"><path d="M3 2h5v18H3zM12 2h5v18h-5z"/></svg>';
  const CHI = { ok: '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></i>', bad: '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></i>', na: '·' }, OKT = { ok: '해냄', bad: '실패', na: '거기까지 못 감' };
  const baseN = n => n.replace(/\s*\d+$/, ''), dayS = t => String(t.day || '').replace(/\s*\(.*\)\s*/, '');
  // 오른쪽 카드: 고칠 것을 한 번에 하나씩 (무슨 일 · 이렇게 해요 · 판마다 · 쓰러진 사람 · 앞뒤 장면)
  function coachH(S, M, T, E, i) {
    const C = M.C, bad = E.filter(e => e.st === 'bad'), e = E[i], fo = S._dV && S._dV.fo;
    if (!e) return `<h3>이번 판은 고칠 것이 없어요</h3><div class="rdn">${E.filter(x => x.st === 'ok').length}개 모두 해냈어요</div><p class="pr">아래 재생바에서 기믹을 누르면 그 장면을 볼 수 있어요.</p>`;
    const L = M.R.filter(t => t.tl), H = L.map(t => [t, evs(C, t).find(x => x.n === e.n)]), rs = H.filter(h => h[1] && h[1].st !== 'na'), no = rs.filter(h => h[1].st === 'bad').length, k = bad.indexOf(e);
    const cnt = f => { const o = {}; H.forEach(h => h[1] && h[1][f].forEach(w => { o[w] = (o[w] || 0) + 1; })); return Object.entries(o).sort((a, b) => b[1] - a[1]); }, dd = cnt('dead'), cc = cnt('cold');
    const at = L.indexOf(T), h0 = Math.max(0, Math.min(at - 1, H.length - 4)), H6 = H.slice(h0, h0 + 4); // 앞뒤로 네 판 (모든 판은 아래 표)
    const SS = steps(C), c = SS.reduce((a, q, x) => Math.abs(q.t - e.t) < Math.abs(SS[a].t - e.t) ? x : a, 0), nb = SS.slice(Math.max(0, c - 1), c + 3);
    const nx = bad.length && (k >= 0 ? bad[(k + 1) % bad.length] : bad.find(x => x.t > e.t) || bad[0]), pv = bad.length && (k >= 0 ? bad[(k - 1 + bad.length) % bad.length] : bad.slice().reverse().find(x => x.t < e.t) || bad[bad.length - 1]);
    return `${bad.length ? `<div class="cst">${bad.map((x, j) => `<button type="button" class="${k >= 0 && j <= k ? 'a' : ''}" data-rgo="${E.indexOf(x)}" title="${esc(secK(x.t))} ${esc(x.n)}" aria-label="${esc(secK(x.t))} ${esc(x.n)}"></button>`).join('')}<b>${k >= 0 ? `고칠 것 ${k + 1} / ${bad.length}` : `고칠 것 ${bad.length}개`}</b></div>` : ''}
      <div class="cht"><span class="ic${e.st === 'bad' ? '' : ' g'}">${icS(e.n)}</span><div><small>${esc(secK(e.t))}</small><strong>${esc(e.n)}</strong></div></div>
      <p class="csy"><b>${e.st === 'bad' ? whyL(C, e).map(esc).join(' · ') || '여기서 실수가 있었어요' : e.st === 'ok' ? '이번 판은 해냈어요' : '이 판은 여기까지 못 갔어요'}</b>${rs.length > 1 ? (no ? `여기까지 간 ${rs.length}판 중 ${no}판에서 막혔어요` : `여기까지 간 ${rs.length}판 모두 해냈어요`) : ''}</p>
      <h4>이렇게 해요</h4><ol class="cfx">${fixL(C, e).map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      ${H.length > 1 ? `<h4>판마다 · 누르면 그 판으로 바뀌어요</h4><div class="ctr">${H6.map(([t, x]) => { const st = x ? x.st : 'na'; return `<button type="button" class="${st}${t === T ? ' on' : ''}" data-dtry="${esc(t.id)}" data-dn="${esc(e.n)}" aria-label="${esc(tlName(t))} ${OKT[st]}">${CHI[st]}${esc(dayS(t))} ${t.no || ''}트</button>`; }).join('')}</div>` : ''}
      ${dd.length || cc.length ? `<h4>${rs.length}판에서 여기서 실수한 사람</h4><div class="cwh">${dd.map(([w, n]) => `<span>${esc(labOf(C, w))} 쓰러짐 ${n}번</span>`).join('')}${cc.map(([w, n]) => `<span class="co">${esc(labOf(C, w))} 얼음 ${n}번</span>`).join('')}</div>` : ''}
      <h4>앞뒤 장면</h4><div class="cnb">${nb.map(s => { const me = fo && (s.do || [])[roleIx(fo)]; return `<button type="button" class="${s === SS[c] ? 'on' : ''}" data-rsk="${s.t}"><time>${esc(secK(s.t))}</time><b>${esc(sh(C, s)[0])}</b><span${me ? ' class="me"' : ''}>${esc(me || sh(C, s)[1])}</span></button>`; }).join('')}</div>
      ${bad.length > 1 || (bad.length && k < 0) ? `<div class="cnv"><button type="button" data-rgo="${E.indexOf(pv)}">이전</button><button type="button" class="n" data-rgo="${E.indexOf(nx)}">${k === bad.length - 1 ? '처음 것' : '다음'} · ${esc(secK(nx.t))} ${esc(nx.n)}</button></div>` : ''}`;
  }
  // 판마다 표: 줄 = 판 · 칸 = 기믹 (칸을 누르면 그 판 그 장면)
  function tabH(S, M, T, N) {
    const C = M.C, L = M.R.filter(t => t.tl).slice(-N); if (!L.length) return '';
    const V = L.map(t => evs(C, t)), cols = []; V.forEach(E => E.forEach(e => { const b = baseN(e.n); if (!cols.includes(b)) cols.push(b); }));
    const st = (E, b) => { const X = E.filter(e => baseN(e.n) === b); return !X.length || X.every(e => e.st === 'na') ? 'na' : X.some(e => e.st === 'bad') ? 'bad' : 'ok'; };
    const t0 = b => Math.min(...V.flat().filter(e => baseN(e.n) === b).map(e => e.t)); cols.sort((a, b) => t0(a) - t0(b));
    return `<div class="dpg" style="--n:${cols.length}"><span class="l"></span>${cols.map(b => { const R = V.map(E => st(E, b)).filter(x => x !== 'na'); return `<button type="button" class="h" data-dm="${esc(b)}" title="이번 판 ${esc(b)} 보기">${icS(b)}${esc(b)}<small>${R.length ? `${R.length}판 중 ${R.filter(x => x === 'ok').length}번` : '-'}</small></button>`; }).join('')}${L.map((t, i) => `<button type="button" class="l${t === T ? ' on' : ''}" data-dtry="${esc(t.id)}">${esc(dayS(t))} ${t.no || ''}트<small>${pctS(t)}</small></button>${cols.map(b => { const x = st(V[i], b), a = `aria-label="${esc(tlName(t))} ${esc(b)} ${OKT[x]}" title="${esc(tlName(t))} · ${esc(b)} · ${OKT[x]}"`; return x === 'na' ? `<span class="c na" ${a}>·</span>` : `<button type="button" class="c ${x}" data-dtry="${esc(t.id)}" data-dm="${esc(b)}" ${a}>${CHI[x]}</button>`; }).join('')}`).join('')}<span class="l">쓰러진 사람</span>${cols.map(b => { const n = V.flat().filter(e => baseN(e.n) === b).reduce((a, e) => a + e.dead.length, 0); return `<span class="d${n ? '' : ' o'}">${n ? n + '명' : '0'}</span>`; }).join('')}</div>`;
  }
  function playerHtml(S, M, wait, st) {
    const C = M.C, T = tlPick(M, S), E = evs(C, T), bad = E.filter(e => e.st === 'bad'), okN = E.filter(e => e.st === 'ok').length, P = S._dV || (S._dV = { mode: innerWidth > 1000 ? 'c' : 'a', fo: '' }), mode = T ? P.mode : 'b', L = M.R.filter(t => t.tl);
    const side = wait ? `<h3>우리 기록 읽는 중</h3><p class="jdp-prog pr">트라이 기록 읽는 중 ${st.k} / ${st.n}…</p>`
      : !T ? '<h3>아직 볼 판이 없어요</h3><p class="pr">이 구간까지 간 판이 기록되면 여기에 고칠 것이 나와요. 왼쪽은 이상적인 움직임이에요.</p>'
      : coachH(S, M, T, E, bad.length ? E.indexOf(bad[0]) : -1);
    const tl = (E.length ? E : steps(C).filter(s => s.hot).map(s => ({ n: sh(C, s)[0], t: s.t, st: 'ok' }))).map((e, i) => `<button type="button" class="e ${e.st}" data-rgo="${E.length ? i : ''}" data-rt="${e.t}" style="left:${px(C, e.t).toFixed(2)}%" aria-label="${esc(secK(e.t))} ${esc(e.n)} ${e.st === 'bad' ? '실패' : e.st === 'ok' ? '성공' : '못 감'}"><span class="n">${esc(e.n)}</span><span class="o">${icS(e.n)}</span></button>`).join('');
    const end = T && T.tl.end < C.win[1] - 1 ? px(C, T.tl.end) : 100;
    return `<header class="pt"><h2>${esc(C.title)}</h2>${T ? `<p>기믹 ${E.filter(e => e.st !== 'na').length}개 중 <b>${okN}개 해냄</b></p>` : ''}<div class="ac">${T ? ddHtml(L, T) : ''}<button type="button" class="rbt" data-dpp="1">한눈에 보기</button><button type="button" class="rbt" data-dpdf="1">택틱 제안서 PDF</button></div></header>
      <div class="ps" data-m="${wait ? 'w' : mode}"><div class="hf a"><div class="vw3" data-ra></div><div class="pins"></div><b class="rlb">우리</b></div><div class="hf b"><div class="vw3 v3" data-ri></div><svg class="pen" aria-hidden="true"></svg><b class="rlb">이렇게</b></div>
        ${wait ? `<p class="ld jdp-prog">트라이 기록 읽는 중 ${st.k} / ${st.n}…</p>` : `<div class="rnw" aria-live="off"><b></b><span></span></div>
        ${T ? `<div class="rsg" role="group" aria-label="무엇을 볼까">${[['a', '우리'], ['b', '이렇게'], ['c', '나란히']].map(q => `<button type="button" data-rm="${q[0]}" aria-pressed="${q[0] === mode}">${q[1]}</button>`).join('')}</div>` : ''}
        <button type="button" class="rfs" data-rfs aria-label="화면 가득 보기" title="화면 가득 보기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
        <div class="rro${roShut() ? ' shut' : ''}" role="group" aria-label="내 칸 고르기"><button type="button" class="roo" data-ro="1" title="내 칸 고르기 펴기">내 칸<b>${esc(P.fo ? labOf(C, P.fo) : '')}</b></button><span>내 칸</span>${SLOTS(C).map(q => `<button type="button" data-rf="${q[0]}" class="r${q[2]}" aria-pressed="${q[0] === P.fo}">${esc(q[1])}</button>`).join('')}<button type="button" class="rox" data-ro="0" aria-label="내 칸 줄 닫기" title="닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>`}</div>
      <aside class="pd">${side}</aside>
      <div class="tb"><button type="button" class="rpl0" data-rply aria-label="재생">${PLAYI}</button><button type="button" class="rspd" data-rs title="빠르기">1×</button><div class="tw3"><div class="tr3"><div class="br" data-rb><i class="fi"></i>${end < 100 ? `<i class="en" style="left:${end.toFixed(2)}%"></i>` : ''}</div>${end < 100 ? `<span class="wp" style="left:${end.toFixed(2)}%">전멸</span>` : ''}${tl}<div class="rhd"><span></span></div></div></div></div>`;
  }
  // 판마다 기믹 성공: 줄 = 기믹 · 칸 = 판 (누르면 그 판을 위 재생기에서)
  function matHtml(M, T, N) {
    const L = M.R.filter(t => t.tl).slice(-N), base = n => n.replace(/\s*\d+$/, ''); if (!L.length) return '';
    const rows = [...new Set(L.flatMap(t => t.tl.ev.map(e => base(e[1]))))], dn = t => String(t.day || '').replace(/\s*\(.*\)\s*/, '');
    return `<div class="mx" style="--n:${L.length}"><span class="r0"></span>${L.map((t, i) => { const d = dn(t), nd = !i || d !== dn(L[i - 1]); return `<button type="button" class="th${t === T ? ' on' : ''}" data-dtry="${esc(t.id)}" title="이 판 보기"><small>${nd ? esc(d) : ''}</small>${t.no || ''}트</button>`; }).join('')}${rows.map(r => { const S1 = L.map(t => { const es = t.tl.ev.filter(e => base(e[1]) === r); return !es.length || es.every(e => e[3] === 'na') ? 'na' : es.some(e => e[3] === 'bad') ? 'bad' : 'ok'; }), n = S1.filter(x => x !== 'na').length, g = S1.filter(x => x === 'ok').length;
      return `<span class="rn">${icS(r)}<b>${esc(r)}</b><em>${n ? `${n}판 중 ${g}번` : '-'}</em></span>${S1.map((s, i) => `<i class="${s}${L[i] === T ? ' on' : ''}" title="${esc(tlName(L[i]))} · ${esc(r)} · ${s === 'ok' ? '성공' : s === 'bad' ? '실패' : '거기까지 못 감'}"></i>`).join('')}`; }).join('')}</div>`;
  }
  const roleIx = k => k === 'MT' ? 0 : k === 'OT' ? 1 : k[0] === 'H' ? 2 : /^D[12]$/.test(k) ? 3 : 4;
  const clkS = h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시';
  const patDl = p => `<dl><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl>`;
  function view(S, api) {
    addCss(); STATE.cur = S; S._api = api;
    const C = cfgOf(S.opt.pick.zone); if (!C) return '<div class="jdp rpv"><p class="emp">이 던전은 아직 심화 피드백이 없어.</p></div>';
    const st = load(S, api), M = model(S, st), wait = !st.done, T = tlPick(M, S);
    const ax = []; for (let t = 0; t <= LEN(C); t += 20) ax.push(`<span style="left:${wx(C, t).toFixed(2)}%">${t}초</span>`);
    const mat = tabH(S, M, T, 14);
    const why = M.causes.slice(0, 7).map(g => `<div class="cr"><b>${esc(g.k)}</b><em>${g.L.length}명</em><span class="ct">${g.L.map(d => `<i style="left:${wx(C, d.rt).toFixed(2)}%" title="${esc(sec(d.rt))} · ${esc(d.ro)}"></i>`).join('')}</span></div>`).join('');
    const order = steps(C).map((s, i) => `<button type="button" class="os${s.hot ? ' hot' : ''}" data-rs2="${s.t}"><span class="t">${esc(secK(s.t))}</span><b>${esc(sh(C, s)[0])}</b><span class="d" data-i="${i}">${esc(sh(C, s)[1])}</span></button>`).join('');
    return `<div class="jdp rpv"><div class="pw" data-rpv>${playerHtml(S, M, wait, st)}</div>
      ${mat ? `<div class="cd"><h3>판마다 어디까지 해냈나 <small>칸을 누르면 그 판 그 장면이 위에서 열려요</small></h3><div class="dpt">${mat}</div></div>` : ''}
      <div class="dpf">${[['ol', `${esc(C.title.replace(/^.*?(\d+초)$/, '$1'))} 순서 모두 보기`, `${steps(C).length}장면 · 누르면 그 장면부터`, `<div class="ol">${order}</div>`],
        ['cl', '다음 트라이 전에 말할 것', `${(C.call || C.brief).length}줄`, `<ol class="cl">${(C.call || C.brief).map(b => `<li>${esc(b)}</li>`).join('')}</ol>`],
        why && ['cz', '무엇에 쓰러졌나', `${M.causes.slice(0, 3).map(g => `${esc(g.k)} ${g.L.length}명`).join(' · ')}`, `<p class="pr" style="margin:0 0 8px">우리 기록 ${M.R.length}판 · 점 하나 = 한 명</p><div class="cz">${why}<div class="cr ax"><b></b><em></em><span class="ct">${ax.join('')}</span></div></div>`],
        C.pats && ['pg', '인두질 무늬별 자리', `무늬 ${C.pats.length}가지 · 12시부터 시계 방향으로 처음 두 마리가 먼저 돌진`, `<div class="pg3">${C.pats.map(p => `<div><h4>${esc(p.name)}<small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}${patDl(p)}</div>`).join('')}</div>`]].filter(Boolean).map(([k, t, d, h]) => { const o = !!(S._dU && S._dU[k]); return `<div class="u${o ? ' on' : ''}" data-du="${k}"><button type="button" class="uh" aria-expanded="${o}"><b>${t}</b><span>${d}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="ub">${h}</div></div>`; }).join('')}</div></div>`;
  }

  /* ---------- 재생기 움직이기 ---------- */
  function player(S, at) {
    if (S._dP) { S._dP.off(); S._dP = null; }
    const box = S.el.querySelector('.jdp [data-rpv]'); if (!box) return;
    const st = load(S, S._api), M = model(S, st), C = M.C, zone = S.opt.pick.zone, T = tlPick(M, S), E = evs(C, T), V = S._dV; if (!st.done) return;
    const $ = q => box.querySelector(q), ps = $('.ps'), nwB = $('.rnw b'), nwS = $('.rnw span'), pinB = $('.pins'), pen = $('svg.pen'), fi = $('.fi'), hd = $('.rhd'), hdT = $('.rhd span'), pl = $('[data-rply]'), pd = $('.pd'), ic = [...box.querySelectorAll('.e')], tw = $('.tw3');
    const pat = (C.pats || []).find(p => p.n === ((T && T.ck && T.ck.pat) || M.patTop)) || (C.pats || [])[0] || {}, TR = track(C, pat), SS = steps(C);
    let mode = T ? V.mode : 'b', t = 0, on = 0, sp = 1, stop = null, sel = -1, ci = E.findIndex(e => e.st === 'bad'), pin = -1, aT = 0, dead = 0, raf = 0, last = 0, la = null, lb = null, A = null, B = null, aOff = null, sum = null, SM = {}, ids = {}, penT = 0, penK = null, nk = '', mA = 0, mB = 0, twW = 0, twV = 0;
    const mx = () => mode === 'b' || !T ? C.win[1] : Math.max(1, Math.min(C.win[1], T.tl.end + 1.5));
    /* 우리: 진짜 다시보기 엔진을 화면만 빌려서 (이름 대신 칸 이름) */
    const mountA = async () => { if (mA || !T) return; mA = 1; const host = $('[data-ra]'); host.innerHTML = '<p class="ld">그 판을 불러오는 중…</p>';
      try { sum = await window.JamLive.getSum(T.id, T.m); if (dead) return; if (!sum || !sum.pos || !Object.keys(sum.pos).length || !window.JamReplay) throw new Error('위치 기록 없음');
        SM = slotMap(sum, T.T0s * 1000); Object.entries(SM).forEach(([id, k]) => { ids[k] = id; });
        const nm = id => SM[String(id)] ? labOf(C, SM[String(id)]) : '', lab = {}; Object.keys(SM).forEach(id => { const k = SM[id]; lab[id] = labOf(C, k); });
        const s2 = Object.assign({}, sum, { players: (sum.players || []).map(p => Object.assign({}, p, { name: '' })), deaths: (sum.deaths || []).map(d => Object.assign({}, d, { name: nm(d.id) })) });
        aOff = window.JamReplay.mount(host, s2, { zone, t0: Math.max(0, (T.T0s + t) * 1000), light: true, slots: lab, focus: V.fo ? ids[V.fo] : null, drive: x => { A = x; la = null; aT = performance.now(); } });
      } catch (e) { if (!dead) host.innerHTML = '<p class="ld">이 판은 위치 기록이 없어서 「이렇게」만 볼 수 있어요</p>'; } };
    // 3D 권한이 없어 2D로만 뜨는 계정도 재생은 되게
    const aRdy = () => A && (A.ready() || (performance.now() - aT > 2500 && !ps.querySelector('[data-ra] .v3d')));
    const mountB = () => { if (mB) return; mB = 1; const host = $('[data-ri]'); mount3(host, C, zone, 1).then(h => { if (dead) { h.dispose(); return; } B = h; lb = null; }).catch(() => { B = { update: SC => { host.innerHTML = svgScene(C, SC); }, dispose() {} }; lb = null; }); };
    const setMode = m => { mode = T ? m : 'b'; if (T) V.mode = m; ps.dataset.m = mode; box.querySelectorAll('[data-rm]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rm === mode))); if (mode !== 'b') mountA(); if (mode !== 'a') mountB(); t = Math.min(t, mx()); la = lb = null; nk = ''; };
    const play = v => { on = v; pl.classList.toggle('on', !!v); pl.setAttribute('aria-label', v ? '멈춤' : '재생'); if (!v) stop = null; };
    const curEv = () => { let r = null; E.forEach(e => { if (e.st !== 'na' && e.t <= t + .35 && t - e.t < (e.st === 'bad' ? 3.2 : 1.6)) r = e; }); return r; };
    const plate = () => { const e = mode === 'b' ? null : curEv(), s = SS.filter(q => q.t <= t + .05).pop() || SS[0], bad = e && e.st === 'bad';
      const n = e ? e.n : sh(C, s)[0], w = bad ? whyL(C, e).join(' · ') : V.fo && (s.do || [])[roleIx(V.fo)] ? s.do[roleIx(V.fo)] : sh(C, s)[1], k = n + w + !!bad;
      if (k !== nk) { nk = k; nwB.textContent = n; nwS.textContent = w; nwS.className = bad ? 'no' : ''; } return e; };
    const pins = e => { let h = ''; if (e && e.st === 'bad' && A && sum && mode !== 'b') { const P = []; [...e.cold.map(k => [k, '얼음이 안 녹음']), ...e.dead.map(k => [k, '쓰러짐'])].forEach(([k, x]) => { const q = posAt(sum.pos[ids[k]], T.T0s + t), z = q && A.project(q[1], q[2], 0); if (!z || z[2] > 1) return; const o = P.find(p => p.x === x && Math.hypot(p.p[0] - z[0], p.p[1] - z[1]) < 150); if (o) o.n++; else P.push({ x, p: z, n: 1 }); });
        const W = pinB.clientWidth, H = pinB.clientHeight, used = []; P.slice(0, 4).forEach(p => { const x = Math.max(90, Math.min(W - 90, p.p[0])); let y = Math.max(20, Math.min(H - 60, p.p[1] + 30)); while (used.some(u => Math.abs(u[0] - x) < 170 && Math.abs(u[1] - y) < 42)) y += 44; used.push([x, y]); h += `<span style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px">${p.n > 1 ? p.n + '명 ' : ''}${p.x}</span>`; }); }
      if (pinB._h !== h) { pinB._h = h; pinB.innerHTML = h; } };
    const pensAt = () => { let b = null, d = .9; teles(C).forEach(k => (C.tele[k].pen || []).forEach(p => { const q = Math.abs(p[0] - t); if (q < d) { d = q; b = p; } })); return b; };
    const mark = () => { if (pin >= 0 && stop != null) { sel = pin; return; } sel = -1; let bd = 1e9; E.forEach((e, i) => { if (e.st === 'bad') { const d = t - e.t; if (d >= -5.2 && d < 6 && Math.abs(d) < bd) { bd = Math.abs(d); sel = i; } } }); };
    const hl = () => { const e = E[ci], n = e && baseN(e.n); S.el.querySelectorAll('.rpv .dpt .c[data-dm]').forEach(c => c.classList.toggle('s', !!e && c.dataset.dtry === String(T.id) && c.dataset.dm === n)); };
    const card = i => { ci = i; const f = pd.contains(document.activeElement) && document.activeElement.className; pd.innerHTML = coachH(S, M, T, E, i); pd.scrollTop = 0; hl(); if (f === 'n') { const b = pd.querySelector('.cnv .n'); if (b) b.focus({ preventScroll: true }); } };
    const showSel = i => { if (i >= 0 && i !== ci) card(i); ic.forEach(b => b.classList.toggle('on', b.dataset.rgo !== '' && +b.dataset.rgo === i)); };
    const frame = now => { if (dead) return; if (!box.isConnected) { off(); return; } raf = requestAnimationFrame(frame);
      if (document.querySelector('.jdpp')) { last = now; return; } // 한눈에 보기가 떠 있을 때는 쉼
      const dt = Math.min(.1, (now - (last || now)) / 1000); last = now;
      if (on && (mode === 'b' ? B : mode === 'a' ? aRdy() : aRdy() && B)) { t += dt * sp; if (stop != null && t >= stop) { t = stop; play(0); } else if (t >= mx()) { t = mx(); play(0); } }
      if (A && mode !== 'b' && la !== t) { la = t; A.seek((T.T0s + t) * 1000); }
      let SC = null; if (B && mode !== 'a' && lb !== t) { lb = t; SC = idealScene(C, TR, t, V.fo || null); B.update(SC); }
      const e = plate(); pins(e); if (mode !== 'a') { const p = pensAt(); if (p !== penK) { penK = p; penT = now; } drawPen(pen, B && B.project ? B : null, p && p[1], (now - penT) / 1000 * 1.6, SC || (p ? idealScene(C, TR, t, null) : null), pat, 1); }
      const x = px(C, t).toFixed(2) + '%'; if (fi._x !== x) { fi._x = x; fi.style.width = x; hd.style.left = x; const s = secK(t); if (hdT._s !== s) { hdT._s = s; hdT.textContent = s; } if (twW > 0) tw.scrollLeft = px(C, t) / 100 * twW - twV / 2; }
      const p0 = sel; if (on || p0 < 0) { mark(); } if (sel !== box._s) { box._s = sel; showSel(sel); } };
    const go = (i, auto) => { const e = E[i]; if (!e) return; if (e.st === 'na') { if (mode !== 'b') setMode('b'); } t = Math.max(C.win[0], e.t - 5); stop = Math.min(mx(), e.t + (e.st === 'bad' ? .3 : .6)); sel = pin = i; box._s = -2; la = lb = null; play(auto === 0 ? 0 : 1); if (auto === 0) stop = null; };
    const seek = v => { t = Math.max(C.win[0], Math.min(mx(), v)); stop = null; la = lb = null; sel = pin = -1; };
    const toggle = () => { if (on) play(0); else { if (t >= mx() - .05) t = C.win[0]; stop = null; play(1); } };
    const inV = () => { const r = ps.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 80; };
    const key = e => { if (dead || !box.isConnected || document.querySelector('.jdpp,.fbppt,.fbrp') || !box.getClientRects().length || !inV()) return; const a = document.activeElement || {}; if (/^(TEXTAREA|SELECT|INPUT)$/.test(a.tagName || '') || a.isContentEditable) return;
      if (e.key === 'Escape' && box.classList.contains('big')) { e.preventDefault(); e.stopPropagation(); full(); } else if (e.key === ' ') { if (a.closest && a.closest('.rpv .cd,.rpv .dpf')) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) toggle(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); play(0); seek(t + (e.key === 'ArrowRight' ? 5 : -5)); } };
    const ku = e => { if (e.key === ' ' && box.isConnected && !document.querySelector('.jdpp') && document.activeElement && box.contains(document.activeElement)) e.preventDefault(); };
    document.addEventListener('keydown', key, true); document.addEventListener('keyup', ku, true);
    const ddClose = e => { const d = box.querySelector('.dd.open'); if (d && !(e && e.target.closest && e.target.closest('.rpv .dd'))) { d.classList.remove('open'); d.querySelector('.ddb').setAttribute('aria-expanded', 'false'); } };
    document.addEventListener('click', ddClose);
    const click = e => { const q = s => e.target.closest(s); let b;
      if ((b = q('.ddb'))) { const d = b.parentNode, v = !d.classList.contains('open'); d.classList.toggle('open', v); b.setAttribute('aria-expanded', String(v)); if (v) { const c = d.querySelector('.ddo.on'); if (c) c.scrollIntoView({ block: 'nearest' }); } }
      else if ((b = q('[data-dtry]'))) { const n = b.dataset.dn; if (!n || b.dataset.dtry !== String(T.id)) pickTry(S, b.dataset.dtry); if (n && S._dP) S._dP.goN(n); }
      else if ((b = q('[data-rsk]'))) { const c = ci; seek(+b.dataset.rsk - 1); play(1); sel = c; box._s = c; }
      else if ((b = q('[data-rm]'))) setMode(b.dataset.rm);
      else if ((b = q('[data-ro]'))) { const v = b.dataset.ro === '0'; try { v ? localStorage.setItem(ROK, '1') : localStorage.removeItem(ROK); } catch (x) {} const w = b.closest('.rro'); w.classList.toggle('shut', v); w.querySelector('.roo b').textContent = V.fo ? labOf(C, V.fo) : ''; b.blur(); }
      else if ((b = q('[data-rf]'))) { V.fo = V.fo === b.dataset.rf ? '' : b.dataset.rf; box.querySelectorAll('[data-rf]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.rf === V.fo))); if (A) A.focus(V.fo ? ids[V.fo] : null); la = lb = null; nk = ''; rolesTx(S); if (T) card(ci); }
      else if (q('[data-rply]')) toggle();
      else if (q('[data-rfs]')) full();
      else if ((b = q('[data-rs]'))) { sp = sp === 1 ? 2 : sp === 2 ? .5 : 1; b.textContent = sp + '×'; }
      else if ((b = q('[data-rgo]'))) { if (b.dataset.rgo === '') { seek(+b.dataset.rt - 5); play(1); } else go(+b.dataset.rgo); } };
    box.addEventListener('click', click);
    // 화면 가득 보기: 되는 브라우저는 전체화면 · 아니면 창을 꽉 채움
    const big = v => { box.classList.toggle('big', v); const b = $('[data-rfs]'); if (b) { b.setAttribute('aria-label', v ? '원래 크기로' : '화면 가득 보기'); b.title = v ? '원래 크기로' : '화면 가득 보기'; b.firstElementChild.firstElementChild.setAttribute('d', v ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'); } };
    const fsc = () => { if (!document.fullscreenElement) big(false); }; document.addEventListener('fullscreenchange', fsc);
    const full = () => { const v = !box.classList.contains('big'); big(v); if (v) { if (box.requestFullscreen) box.requestFullscreen().catch(() => {}); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const br = $('[data-rb]'), tr3 = $('.tr3'); let drag = 0; const mv = e => { const r = br.getBoundingClientRect(); play(0); seek(C.win[0] + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (C.win[1] - C.win[0])); };
    tr3.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('.e')) return; drag = 1; try { tr3.setPointerCapture(e.pointerId); } catch (x) {} mv(e); }); tr3.addEventListener('pointermove', e => { if (drag) mv(e); }); ['pointerup', 'pointercancel'].forEach(n => tr3.addEventListener(n, () => { drag = 0; }));
    // 아이콘 이름이 겹치지 않게 위 · 아래로 나눠 놓기
    const lay = () => { twV = tw.clientWidth; twW = tw.scrollWidth > twV + 4 ? tw.scrollWidth : 0; const W = tr3.clientWidth, O = lanes(ic.map(b => ({ x: +b.style.left.slice(0, -1) / 100 * W, w: b.querySelector('.n').scrollWidth + 8, bad: b.classList.contains('bad') })), Math.max(24, ic[0] ? ic[0].offsetWidth : 0) + 2); ic.forEach((b, i) => { b.classList.toggle('dw', O[i][0] === 1); b.classList.toggle('nl', !O[i][1]); }); };
    // 한 화면에 다 들어오게: 스크롤 칸에서 남은 높이만큼
    const sc = (() => { let n = box.parentNode; while (n && n !== document.body) { const o = getComputedStyle(n).overflowY; if (/auto|scroll/.test(o)) return n; n = n.parentNode; } return document.scrollingElement; })();
    const TOP = innerWidth > 1000 ? 58 : 8; let tall = false; // 큰 창은 머리까지 한 화면 · 낮은 창은 재생기만 (오른쪽 위 동그라미 아래로)
    const size = () => { const top = box.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) + sc.scrollTop; const fit = sc.clientHeight - top - 20; box.style.setProperty('--ph', (fit >= 700 ? fit : Math.max(640, sc.clientHeight - TOP - 12)) + 'px'); tall = fit < 700; lay(); };
    const toTop = () => sc.scrollTo({ top: !tall ? 0 : Math.max(0, sc.scrollTop + box.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) - TOP), behavior: 'smooth' }); // 재생기가 창에 딱 맞게
    const ro = new ResizeObserver(size); ro.observe(sc === document.scrollingElement ? document.body : sc); ro.observe(tr3); size(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) lay(); });
    const inkOff = window.JamPen ? window.JamPen.on(box) : () => {}; // Shift + 끌기 = 형광펜 (pen.js)
    function off() { if (dead) return; dead = 1; inkOff(); cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('keydown', key, true); document.removeEventListener('keyup', ku, true); document.removeEventListener('click', ddClose); document.removeEventListener('fullscreenchange', fsc); box.classList.remove('big'); box.removeEventListener('click', click); if (aOff) try { aOff(); } catch (e) {} if (B) try { B.dispose(); } catch (e) {} }
    S._dP = { off, seekPlay: v => { if (mode === 'a') setMode('b'); seek(v); play(1); }, toTop: () => toTop(), id: T ? String(T.id) : '', goN: (n, b) => { let i = b ? -1 : E.findIndex(e => e.n === n); if (i < 0) i = E.findIndex(e => baseN(e.n) === n && e.st === 'bad'); if (i < 0) i = E.findIndex(e => baseN(e.n) === n && e.st !== 'na'); if (i >= 0) go(i); } };
    hl(); if (!S._dSc && tall && innerWidth > 1000) { S._dSc = 1; requestAnimationFrame(() => { if (!dead && sc.scrollTop < 40) toTop(); }); }
    const f0 = E.findIndex(e => e.st === 'bad'); t = C.win[0]; setMode(mode); if (f0 >= 0) go(f0); else seek(0);
    raf = requestAnimationFrame(frame);
  }
  // 85초 순서: 내 칸을 고르면 그 칸이 할 일로 바뀜
  function rolesTx(S) { const C = cfgOf(S.opt.pick.zone), SS = steps(C), fo = S._dV && S._dV.fo; S.el.querySelectorAll('.rpv .os .d').forEach(n => { const s = SS[+n.dataset.i], x = fo && (s.do || [])[roleIx(fo)]; n.textContent = x || sh(C, s)[1]; n.classList.toggle('me', !!x); }); }
  function pickTry(S, id) { S._dTry = id; const st = load(S, S._api), M = model(S, st), T = tlPick(M, S), box = S.el.querySelector('.jdp [data-rpv]'); if (S._dP) S._dP.off(); box.innerHTML = playerHtml(S, M, 0, st); pptB(S, box);
    const n = S.el.querySelector('.rpv .dpt'); if (n) { const x = n.scrollLeft; n.innerHTML = tabH(S, M, T, 14); n.scrollLeft = x; } player(S); }
  function pptB(S, el) {
    el.querySelectorAll('[data-dpp]').forEach(b => b.addEventListener('click', () => ppt(S, S._api)));
    el.querySelectorAll('[data-dpdf]').forEach(b => b.addEventListener('click', () => proposal(S, S._api)));
  }
  function bind(S) {
    const el = S.el.querySelector('.jdp.rpv'); if (!el) return; pptB(S, el);
    try { player(S); } catch (e) { console.warn('[deep player]', e); }
    rolesTx(S);
    el.addEventListener('click', e => { const o = e.target.closest('.dpt [data-dtry],.dpt [data-dm]'), s = e.target.closest('[data-rs2]'), u = e.target.closest('.dpf .uh');
      if (u) { const w = u.parentNode, v = !w.classList.contains('on'); w.classList.toggle('on', v); u.setAttribute('aria-expanded', String(v)); S._dU = Object.assign(S._dU || {}, { [w.dataset.du]: v }); }
      else if (o) { const d = o.dataset; if (d.dtry && !(S._dP && S._dP.id === d.dtry)) pickTry(S, d.dtry); if (S._dP) { if (d.dm) S._dP.goN(d.dm, 1); S._dP.toTop(); } }
      else if (s && S._dP) { S._dP.seekPlay(+s.dataset.rs2 - 1); S._dP.toTop(); } });
  }

  /* ---------- 📄 택틱 제안서 (인쇄 → PDF 로 저장) ----------
   * 문제 기믹마다 개요 · 제안 · 주의사항 + 우리 장면 / 이상적인 움직임 그림(위에서 본 2D) + 우리 플레이 타임라인 */
  function topSvg(C, SC, cap) {
    const R = C.arena || 20, f = v => (+v).toFixed(2), col = { T: '#3d8fe0', H: '#1f9d55', D: '#d24545' }, WC = { A: '#e5484d', B: '#d4a20a', C: '#2f80ed', D: '#8e4ec6', 1: '#e5484d', 2: '#d4a20a', 3: '#2f80ed', 4: '#8e4ec6' };
    const zs = (SC.z || []).map(z => { const fill = z.kind === 'hit' ? '#ef4444' : '#f97316', a = .26;
      if (z.sh.k === 'c') return `<circle cx="${f(z.x)}" cy="${f(z.y)}" r="${z.sh.r}" fill="${fill}" fill-opacity="${a}" stroke="${fill}" stroke-width=".25"/>`;
      if (z.sh.k === 'donut') return `<path fill-rule="evenodd" d="M${f(z.x - z.sh.ro)} ${f(z.y)}a${z.sh.ro} ${z.sh.ro} 0 1 0 ${2 * z.sh.ro} 0a${z.sh.ro} ${z.sh.ro} 0 1 0 ${-2 * z.sh.ro} 0zM${f(z.x - z.sh.ri)} ${f(z.y)}a${z.sh.ri} ${z.sh.ri} 0 1 0 ${2 * z.sh.ri} 0a${z.sh.ri} ${z.sh.ri} 0 1 0 ${-2 * z.sh.ri} 0z" fill="${fill}" fill-opacity="${a}"/>`;
      if (z.sh.k === 'line') { const h = z.h || 0, dx = Math.sin(h), dy = Math.cos(h), nx = dy, ny = -dx, w = z.sh.w / 2, l = z.sh.l;
        const pt = [[z.x + nx * w, z.y + ny * w], [z.x + nx * w + dx * l, z.y + ny * w + dy * l], [z.x - nx * w + dx * l, z.y - ny * w + dy * l], [z.x - nx * w, z.y - ny * w]];
        return `<polygon points="${pt.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${fill}" fill-opacity="${a}" stroke="${fill}" stroke-width=".25"/>`; }
      return ''; }).join('');
    const wm = (SC.wm || []).map(w => { const k = 'ABCD1234'[w.i] || '', c = WC[k] || '#888';
      return /[A-D]/.test(k) ? `<circle cx="${f(w.x)}" cy="${f(w.y)}" r="1.5" fill="#fff" stroke="${c}" stroke-width=".45"/><text x="${f(w.x)}" y="${f(w.y + .7)}" font-size="1.9" text-anchor="middle" font-weight="900" fill="${c}">${k}</text>`
        : `<rect x="${f(w.x - 1.3)}" y="${f(w.y - 1.3)}" width="2.6" height="2.6" rx=".4" fill="#fff" stroke="${c}" stroke-width=".45"/><text x="${f(w.x)}" y="${f(w.y + .7)}" font-size="1.9" text-anchor="middle" font-weight="900" fill="${c}">${k}</text>`; }).join('');
    const en = (SC.en || []).map(e => e.k === 'boss' ? `<circle cx="${f(e.x)}" cy="${f(e.y)}" r="2.6" fill="#2a2440" stroke="#fff" stroke-width=".35"/><path d="M${f(e.x)} ${f(e.y - 3.6)}l-1 1.4h2z" fill="#2a2440"/>`
      : `<g><circle cx="${f(e.x)}" cy="${f(e.y)}" r="2.1" fill="#7c3aed" fill-opacity=".85"/><text x="${f(e.x)}" y="${f(e.y + .7)}" font-size="1.8" text-anchor="middle" font-weight="900" fill="#fff">용</text></g>`).join('');
    const te = (SC.te || []).map(q => `<line x1="${f(q.a[0])}" y1="${f(q.a[1])}" x2="${f(q.b[0])}" y2="${f(q.b[1])}" stroke="#f97316" stroke-width=".45" stroke-dasharray="1 .6"/>`).join('');
    const ico = n => /얼음/.test(n) ? '🧊' : /불|화염/.test(n) ? '🔥' : /번개/.test(n) ? '⚡' : '';
    const pls = (SC.pl || []).map(p => { const c = p.dd ? '#9ca3af' : col[p.role] || '#888', mk = (SC.mk || []).find(m => m.id === p.id), ic = (p.db || []).map(d => ico(d.n)).filter(Boolean).join('');
      return `<g>${mk ? `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="2.3" fill="none" stroke="${mk.c}" stroke-width=".55"/>` : ''}<circle cx="${f(p.x)}" cy="${f(p.y)}" r="1.35" fill="${c}" stroke="${p.hit ? '#dc2626' : '#fff'}" stroke-width="${p.hit ? .6 : .3}"/>${p.dd ? `<text x="${f(p.x)}" y="${f(p.y + .55)}" font-size="1.5" text-anchor="middle">✕</text>` : ''}<text x="${f(p.x)}" y="${f(+p.y - 1.85)}" font-size="1.55" text-anchor="middle" font-weight="900" fill="#111" stroke="#fff" stroke-width=".35" paint-order="stroke">${esc(p.slot)}${ic ? ' ' + ic : ''}</text></g>`; }).join('');
    return `<figure class="pf"><svg viewBox="-31 -31 62 62"><circle r="${R + 1.6}" fill="#e7e3d8"/><circle r="${R}" fill="#f8f6f0" stroke="#cfc8b8" stroke-width=".4"/><circle r="${(R * .5).toFixed(1)}" fill="none" stroke="#e2ddd0" stroke-width=".25"/><line x1="0" y1="${-R}" x2="0" y2="${R}" stroke="#e2ddd0" stroke-width=".2"/><line x1="${-R}" y1="0" x2="${R}" y2="0" stroke="#e2ddd0" stroke-width=".2"/>
      <text y="${-R - 2.4}" font-size="2" text-anchor="middle" font-weight="900" fill="#666">북</text>${zs}${wm}${te}${en}${pls}</svg>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  }
  // 문제 기믹 하나의 개요 · 제안 · 주의사항 (PPT 앞 설명 장 · 제안서 PDF 같이 씀)
  const MECH_W = { ice: [10, 56], lit: [17, 48] };
  function mechInfo(C, M, k) {
    const X = C.cmp[k], pk = M.picks.find(q => q.k === k), w = X.win || MECH_W[k] || [C.win[0], C.win[1]];
    const SS = steps(C).filter(q => q.t >= w[0] - .01 && q.t <= w[1] + .01);
    const lab = id => (SLOTS(C).find(x => x[0] === id) || [0, id])[1];
    const bad = pk ? pk.sn.pl.filter(q => q[7]).map(q => lab(q[0])) : [];
    const over = `${X.why}.` + (pk ? ` 우리 기록에서 이걸로 막힌 판 ${pk.n}번${bad.length ? ` (예시 판에서 걸린 칸: ${bad.join(' · ')})` : ''}.` : ' 우리 기록에서는 아직 이걸로 막힌 판이 없어요.');
    const warn = SS.filter(q => q.tip).map(q => [q.t, q.tip]);
    const stat = pk ? `우리 기록: 이걸로 막힌 판 ${pk.n}번${bad.length ? ` · 예시 판에서 걸린 칸 ${bad.join(' · ')}` : ''}` : '우리 기록: 아직 이걸로 막힌 판 없음';
    return { X, pk, w, SS, over, stat, ov: X.ov || [over], sug: X.good.slice(), warn, warn2: X.warn2 || warn.map(q => q[1]) };
  }
  // 개요 · 제안 · 주의사항 세 칸 (한눈에 보기 · 제안서 PDF 같이 씀)
  function mbox(I, extra) {
    const li = x => { const t = String(x); return t.startsWith('👉') ? `<li class="sub">${esc(t)}</li>` : t.startsWith('그래서') ? `<li class="so">${esc(t)}</li>` : `<li>${esc(t)}</li>`; };
    return `<div class="mb3"><section class="b ov"><h4><i>📖</i>개요<small>이 기믹은?</small></h4><ul class="ovl">${I.ov.map(li).join('')}</ul><p class="st">📊 ${esc(I.stat)}</p></section>
      <section class="b sg"><h4><i>✅</i>제안<small>이렇게 해요</small></h4><ol>${I.sug.map(g => `<li>${esc(g)}</li>`).join('')}</ol>${extra || ''}</section>
      <section class="b wn"><h4><i>⚠️</i>주의사항<small>여기서 자주 틀려요</small></h4><ul>${(I.warn2.length ? I.warn2 : ['순서만 지키면 따로 주의할 점 없어요']).map(g => `<li>${esc(g)}</li>`).join('')}</ul></section></div>`;
  }
  function proposal(S, api) {
    addCss();
    const st = load(S, api), M = model(S, st), C = M.C, zone = S.opt.pick.zone;
    const KT = { ice: 30.1, lit: 23, beam: 50, claw: 57, cau: 73.5 };
    const TRp = p => track(C, (C.pats || []).find(q => q.n === p) || (C.pats || []).find(q => q.n === M.patTop) || (C.pats || [])[0] || {});
    const today = new Date(), ds = `${today.getFullYear()}. ${today.getMonth() + 1}. ${today.getDate()}.`;
    const keys = Object.keys(C.cmp || {}), I = keys.map(k => Object.assign({ k }, mechInfo(C, M, k)));
    const nn = i => String(i + 1).padStart(2, '0');
    let pg = 0; const foot = () => `<div class="ft2"><span>${esc(zone)} · ${esc(C.title)} 택틱 제안서</span><span>${++pg}</span></div>`;
    // 표지 (시안 B: 주황 색면 + 큰 층 번호) · 목차 · 1부 무엇이 문제인가 · 2부 이렇게 깨요
    const IC = { ice: '🧊', lit: '⚡', beam: '🔴', claw: '🛡️', cau: '🟢' }, icOf = k => IC[k] || '⚠️';
    const fl = (String(zone).match(/\((\d+)\)|(\d+)\s*층/) || []), flN = fl[1] || fl[2];
    const bigN = flN ? String(flN).padStart(2, '0') : String(I.length).padStart(2, '0');
    const nP1 = 1 + I.length, sec2 = n => String(n).padStart(2, '0');
    const cover = `<section class="pg cvb"><div class="top"><div class="num">${esc(bigN)}</div><div class="k2">TACTIC PROPOSAL · 택틱 제안서</div>
        <h1>${esc(zone)}<br>${esc(C.title)}<br>택틱 제안서</h1></div>
      <div class="bot"><div class="st3"><div><b>${M.T.length}</b><span>우리 기록 (판)</span></div><div><b>${M.best != null ? Math.round(M.best * 10) / 10 + '%' : '–'}</b><span>최고 기록 (보스 남은 HP)</span></div><div><b>${I.length}</b><span>문제 기믹</span></div></div>
        <div class="ics">${I.map(x => `<i>${icOf(x.k)}</i>`).join('')}</div>
        <div class="cft"><span>${esc(C.head || '')}</span><span>${ds} · 사람은 칸 이름(MT · OT · H1 · H2 · D1~D4)으로 표기</span></div></div></section>`;
    const tocLi = (n, t, e, hot) => `<li${hot ? ' class="hot"' : ''}><b>${sec2(n)}</b><span>${t}</span><em>${e || ''}</em></li>`;
    let n2 = 0;
    const toc = `<section class="pg tocp"><div class="k">CONTENTS</div><h2 class="big">목차</h2><div class="tc2">
      <div><div class="grp">1부 · 무엇이 문제인가</div><ol>${tocLi(++n2, '📊 현황 · 무엇에 쓰러졌나', `${M.R.length}판 분석`)}${I.map(x => tocLi(++n2, `${icOf(x.k)} ${esc(x.X.h.split(' — ')[0])}`, x.pk ? `막힌 판 ${x.pk.n}` : '', x.pk)).join('')}</ol></div>
      <div><div class="grp">2부 · 이렇게 깨요</div><ol>${I.map(x => tocLi(++n2, `${icOf(x.k)} ${esc(x.X.h.split(' — ')[0])} 파훼법`, '그림 · 롤별 할 일')).join('')}${tocLi(++n2, '⏱️ 전체 시간표', '전원이 할 일')}${C.pats ? tocLi(++n2, '🟢 인두질 무늬별 자리', `${C.pats.length}가지`) : ''}${tocLi(++n2, '📣 공대장 브리핑', '한 장 요약')}</ol></div></div>${foot()}</section>`;
    let sn = 0;
    const hd = (part, title, ic, sub) => `<div class="hd2"><span class="no">${sec2(++sn)}</span><div><div class="k">${part}</div><h2>${ic ? `<i class="ic">${ic}</i>` : ''}${title}${sub ? ` <small>${sub}</small>` : ''}</h2></div></div>`;
    // 1부: 현황
    const cz = M.causes.slice(0, 8).map(g => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<tr><td>${esc(g.k)}</td><td class="n">${g.L.length}명</td><td>${esc(sec(ts[0]))} ~ ${esc(sec(ts[ts.length - 1]))}</td></tr>`; }).join('');
    const now = `<section class="pg">${hd('1부 · 무엇이 문제인가', `${esc(C.title)}에서 무엇에 쓰러졌나`, '📊')}
      <p class="lead">우리 기록 ${M.R.length}판에서 「${esc(C.anchor)}」 시전 뒤 쓰러진 사람을 원인별로 셌어요. 시각은 「${esc(C.anchor)}」 시전부터 지난 초예요.</p>
      ${cz ? `<table class="t1"><tr><th>원인</th><th>쓰러진 사람</th><th>시간대</th></tr>${cz}</table>` : '<p>아직 벽까지 간 판이 없어요.</p>'}
      <h3>그래서 핵심은 ${C.keys.length}가지</h3><ol class="k4">${C.keys.map(k => `<li><b>${k.ic} ${esc(k.h)}</b><span>${esc(k.s)}</span></li>`).join('')}</ol>${foot()}</section>`;
    // 1부: 기믹마다 아주 쉽게 (개요만 · 우리 장면 그림)
    const exp = I.map(x => { const pk = x.pk, nm = esc(x.X.h.split(' — ')[0]);
      const steps2 = x.ov.map(t => String(t)), base = steps2.filter(t => !t.startsWith('👉') && !t.startsWith('그래서')), pts = steps2.filter(t => t.startsWith('👉')).map(t => t.replace(/^👉\s*/, '')), so = steps2.filter(t => t.startsWith('그래서'));
      const act = pk ? topSvg(C, snapScene(C, pk.sn), `<b class="x">✕ 우리</b> ${esc(pk.t.day || '')} ${pk.t.no || ''}트 ${esc(sec(pk.sn.rt))}`) : '';
      return `<section class="pg ex1">${hd('1부 · 무엇이 문제인가', nm, icOf(x.k), `${esc(sec(x.w[0]))} ~ ${esc(sec(x.w[1]))}`)}
        <div class="ex2"><div>
          <div class="what"><span class="tg">📖 이 기믹은?</span>${base.map(t => `<p>${esc(t)}</p>`).join('')}</div>
          ${pts.length ? `<ol class="pt">${pts.map((t, j) => `<li><b>${j + 1}</b><span>${esc(t)}</span></li>`).join('')}</ol>` : ''}
          ${so.map(t => `<div class="so"><span class="tg">💡 그래서</span><p>${esc(t.replace(/^그래서\s*/, ''))}</p></div>`).join('')}
          <p class="stt">📊 ${esc(x.stat)}</p>
        </div><div class="figs1">${act || `<div class="noact">우리 기록에서는 아직 이 기믹으로 막힌 판이 없어요.</div>`}<p class="why">❌ 우리가 막힌 까닭 · ${esc(x.X.h.split(' — ')[1] || x.X.why || '')}</p></div></div>${foot()}</section>`; }).join('');
    // 2부: 기믹마다 파훼법 (제안 · 주의사항 · 이상적인 자리 · 롤별 할 일)
    const mech = I.map((x, i) => { const k = x.k, pk = x.pk, nm = esc(x.X.h.split(' — ')[0]);
      const t1 = pk ? Math.max(x.w[0], pk.sn.rt - .2) : (KT[k] || x.w[1]);
      const ide = topSvg(C, idealScene(C, TRp(pk && pk.sn.pat), t1, null), `<b class="o">○ 이렇게</b> ${esc(sec(t1))}의 이상적인 자리`);
      const fireT = k === 'ice' && C.fireIn ? `<table class="t1 ft"><tr><th>화염구</th><th>시각</th><th>방식</th><th>누가 맞나</th></tr>${C.fireIn.map((v, j) => `<tr><td>${j + 1}번</td><td class="n">+${[18, 30.1, 42.1, 54.2][j]}초</td><td class="${v ? 'in' : 'out'}">${v ? 'In' : 'Out'}</td><td>${v ? '화염뿔 없는 사람 전원 (얼음 가진 사람은 꼭)' : '줄 대상 혼자 · 다른 사람은 떨어지기'}</td></tr>`).join('')}</table>` : '';
      const rr = x.SS.filter(q => (q.do || []).some(Boolean)).map(q => `<tr><td class="n">${esc(sec(q.t))}</td><td>${esc(q.w)}</td>${C.roles.map((r, j) => `<td>${esc((q.do || [])[j] || '')}</td>`).join('')}</tr>`).join('');
      return `<section class="pg mech">${hd('2부 · 이렇게 깨요', `${nm} 파훼법`, icOf(k), `${esc(sec(x.w[0]))} ~ ${esc(sec(x.w[1]))}`)}
        <div class="two"><div>
          <div class="bx sg"><span class="tg">✅ 제안 · 이렇게 해요</span><ol>${x.sug.map(g => `<li>${esc(g)}</li>`).join('')}</ol>${fireT}</div>
          <div class="bx wn"><span class="tg">⚠️ 주의사항 · 여기서 자주 틀려요</span><ul>${(x.warn2.length ? x.warn2 : ['순서만 지키면 따로 주의할 점 없어요']).map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>
        </div><div class="figs">${ide}</div></div>
        ${rr ? `<div class="rtw"><h4>롤별 할 일</h4><table class="t1 rt"><tr><th>시각</th><th>기믹</th>${C.roles.map(r => `<th>${esc(r[0])}</th>`).join('')}</tr>${rr}</table></div>` : ''}${foot()}</section>`; }).join('');
    const tt = `<section class="pg">${hd('2부 · 이렇게 깨요', `${esc(C.title)} 전체 시간표`, '⏱️')}
      <table class="t1 tt"><tr><th>시각</th><th>무엇이 오나</th><th>전원이 할 일</th></tr>${steps(C).map(q => `<tr${q.hot ? ' class="hot"' : ''}><td class="n">${esc(sec(q.t))}</td><td>${esc(q.w)}</td><td>${esc(q.all || '')}</td></tr>`).join('')}</table>${foot()}</section>`;
    const pats = C.pats ? `<section class="pg">${hd('2부 · 이렇게 깨요', '인두질 무늬별 자리', '🟢')}<p>${esc(C.patNote || '')}</p><div class="pats">${C.pats.map(p => `<div><h4>${esc(p.name)} <small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}<table class="t1"><tr><th>초록1</th><td>${esc(p.g1t)}</td></tr><tr><th>초록2</th><td>${esc(p.g2t)}</td></tr><tr><th>무리</th><td>${esc(p.grpt)}</td></tr><tr><th>보라 4명</th><td>${esc(p.purt)}</td></tr></table></div>`).join('')}</div>${foot()}</section>` : '';
    const brief = `<section class="pg">${hd('2부 · 이렇게 깨요', '다음 트라이 전에 공대장이 말할 것', '📣')}<ol class="fbbl">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol>${foot()}</section>`;
    const old = document.querySelector('.jdprint'); if (old) old.remove();
    const box = document.createElement('div'); box.className = 'jdprint';
    box.innerHTML = cover + toc + now + exp + mech + tt + pats + brief;
    // 원래 페이지는 건드리지 않음: 숨은 iframe 에 스타일과 제안서만 옮겨 그 창에서 인쇄 (예전엔 본문에 붙였다 떼며 화면이 흔들림)
    const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(fr);
    const fd = fr.contentDocument, css = [...document.querySelectorAll('style,link[rel="stylesheet"]')].map(n => n.outerHTML).join('');
    fd.open(); fd.write(`<!doctype html><html class="jprinting"><head><meta charset="utf-8"><title>택틱 제안서 - ${esc(zone)}</title>${css}</head><body></body></html>`); fd.close();
    fd.body.appendChild(fd.importNode(box, true));
    const go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } finally { setTimeout(() => fr.remove(), 60000); } };
    const fonts = fd.fonts && fd.fonts.ready ? fd.fonts.ready : Promise.resolve(); fonts.then(() => setTimeout(go, 350), () => setTimeout(go, 350));
    return box;
  }

  /* ---------- 한눈에 보기 ---------- */
  function slides(S, M) {
    const C = M.C, SS = steps(C), L = [];
    L.push({ cls: 'cvS', t: '어디서 막히나', g: '시작', h: `${C.bg ? `<div class="cbg" style="background-image:url('${esc(C.bg)}')"></div>` : ''}<div class="kk">${esc(S.opt.pick.zone)}</div><h1 class="cvh">${cutH(C)}</h1>${wallMap(C, M, 1)}` });
    const TK = teles(C), len = LEN(C), lab0 = k => (SLOTS(C).find(q => q[0] === k) || [0, k])[1];
    if (TK.length) { const ax = []; for (let t = 0; t <= len; t += 20) ax.push(`<span style="left:${wx(C, t).toFixed(2)}%">${t}초</span>`);
      L.push({ cls: 'gnS', t: '우리를 막는 다섯', g: '시작', h: `<div class="top"><h2>우리를 막는 다섯</h2></div><div class="gant">${TK.map((k, i) => { const X = C.tele[k], I = mechInfo(C, M, k), a = X.rows[0][0], b = X.rows[X.rows.length - 1][0]; return `<button type="button" data-gok="${k}"><b>${esc(X.n)}</b><span class="tk"><i style="left:${wx(C, a).toFixed(2)}%;width:${(wx(C, b) - wx(C, a)).toFixed(2)}%;animation-delay:${i * 90 + 200}ms"></i><span style="${wx(C, b) > 80 ? `right:${(100 - wx(C, a)).toFixed(2)}%;margin:0 calc(.7*var(--u)) 0 0` : `left:${wx(C, b).toFixed(2)}%`}">${esc(sec(a))}부터</span></span><em class="${I.pk ? '' : 'z'}">${I.pk ? `막힌 판 ${I.pk.n}` : '기록 없음'}</em></button>`; }).join('')}</div><div class="gax">${ax.join('')}</div>` });
      TK.forEach(k => { const X = C.tele[k], pk = M.picks.find(q => q.k === k);
        L.push({ cls: 'teS', tele: k, t: X.cut.join(' '), g: X.n, h: `<div class="tv"><div class="v3" data-v="tele"></div><svg class="pen" aria-hidden="true"></svg></div><div class="tx"><h1>${esc(X.cut[0])}<br>${esc(X.cut[1])}</h1><ol class="rws">${X.rows.map(q => `<li data-t="${q[0]}"${q[2] ? ' class="dz"' : ''}><b>+${q[0]}</b><span>${esc(q[1])}</span></li>`).join('')}</ol></div>${miniHtml(C, k)}` });
        if (pk) { const sn = pk.sn, bad = sn.pl.filter(q => q[7]).map(q => lab0(q[0]));
          L.push({ cmp: pk, cls: 'cmpS', t: '우리 / 이렇게', g: X.n, h: `<div class="top hd"><h2>${esc(X.n)}</h2><span class="ts">${esc(pk.t.day || '')} ${pk.t.no || ''}트 · ${esc(sec(sn.rt))}</span></div>
          <div class="vs2"><div class="pn bad"><span class="lb">우리</span><div class="v3" data-v="act"></div>${okl([bad.length ? `${pk.k === 'ice' ? '얼음이 남은 사람' : '쓰러진 사람'} ${bad.join(' · ')}` : '이 순간 자리', X.no[0]], 1)}</div>
          <div class="pn good"><span class="lb">이렇게</span><div class="v3" data-v="ide"></div>${okl(X.ok)}</div></div>` }); }
        else L.push({ cls: 'okS', t: '할 것 / 안 할 것', g: X.n, h: `<div class="top"><h2>${esc(X.n)}</h2></div><div class="vs2"><div class="pn good"><span class="lb">이렇게</span>${okl(X.ok)}</div><div class="pn bad"><span class="lb">이러면 쓰러져요</span>${okl(X.no, 1)}</div></div>` }); });
    }
    // 우리 플레이 타임라인
    // 비교가 끝나면 처음부터 끝까지 이상적으로 쭉
    L.push({ play: 1, cls: 'flS', t: '이렇게 하면 돼요 (처음부터 끝까지)', g: '쭉 보기', h: flowHtml(C, M) });
    if (M.R.some(t => t.tl)) L.push({ cls: 'mxS', t: '판마다 어디까지 해냈나', g: '정리', h: `<div class="top"><h2>판마다 어디까지 해냈나</h2></div>${matHtml(M, null, 12)}` });
    if (M.causes.length) { const mx = M.causes[0].L.length;
      L.push({ t: '무엇에 쓰러졌나', g: '우리 기록', h: `<div class="top"><h2>무엇에 쓰러졌나</h2><span class="ts">우리 기록 ${M.R.length}판</span></div><div class="bars">${M.causes.slice(0, 7).map((g, i) => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<div><span>${esc(g.k)}</span><i style="width:${(g.L.length / mx * 100).toFixed(1)}%;animation-delay:${i * 90}ms"></i><small>${g.L.length}명 · +${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></div>`; }).join('')}</div>` }); }
    (C.pats || []).forEach(p => L.push({ t: `인두질 · ${p.name}`, g: '인두질 무늬', h: `<div class="kk">인두질 · 우리 판 ${M.pat[p.n] || 0}번</div><h2>${esc(p.name)} — 용 ${p.dr.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')}</h2><div class="pg2">${arena(C, p, 1)}<dl><dt>먼저 두 마리</dt><dd>${p.first.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')} → 초록1</dd><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>` }));
    L.push({ t: '다음 트라이 전에 말할 것', g: '마무리', h: `<div class="top"><h2>다음 트라이 전에 말할 것</h2></div><ol class="calls" style="--n:${Math.ceil((C.call || C.brief).length / 2)}">${(C.call || C.brief).map(b => `<li>${esc(b)}</li>`).join('')}</ol>` });
    return L;
  }
  /* ---------- 쭉 보기: 85초를 멈추지 않고 이상적으로 ---------- */
  const RCOL = { T: '#2f6fc0', H: '#1c8a57', D: '#c62f4b' };
  function flowHtml(C, M) {
    const [a, b] = C.win, x = t => ((t - a) / (b - a) * 100).toFixed(2);
    return `<div class="tv"><div class="v3" data-v="flow"></div><svg class="pen" aria-hidden="true"></svg></div>
      <div class="tx"><div class="kk">처음부터 끝까지 이렇게</div><div class="now"><div class="t"></div><h1></h1><p></p><div class="rs"></div></div><ol class="nx"></ol></div>
      <div class="fo"><div class="fs8" role="group" aria-label="내 칸"><button type="button" data-fo="" aria-pressed="true">전원</button>${SLOTS(C).map(q => `<button type="button" data-fo="${esc(q[0])}" aria-pressed="false" style="--rc:${RCOL[q[2]]}">${esc(q[1])}</button>`).join('')}</div>${C.pats ? `<label>인두질 <select data-pt aria-label="인두질 무늬">${C.pats.map(p => `<option value="${p.n}"${p.n === M.patTop ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>` : ''}</div>
      <div class="fbr"><button type="button" class="go on" data-pp aria-label="멈춤">${PLAYI}</button><button type="button" class="sp2" data-spd title="빠르기">1×</button>
        <div class="lw"><div class="ln"><div class="tk"><i class="f"></i><input type="range" min="${a}" max="${b}" step="0.1" value="${a}" aria-label="시각"></div>${(C.marks || []).map(q => `<button type="button" class="fm" data-fm="${q[1]}" style="left:${x(q[1])}%" aria-label="${esc(secK(q[1]))} ${esc(q[0])}"><span class="o">${icS(q[0])}</span><span class="n">${esc(q[0])}</span></button>`).join('')}</div></div></div>`;
  }
  function flowPlayer(el, C, M, run) {
    const $ = q => el.querySelector(q), FA = C.flowAt || {}, st = q => FA[q.t] !== undefined ? FA[q.t] : q.c !== undefined ? q.c : q.t, SS = steps(C).sort((a, b) => st(a) - st(b)), [A, B] = C.win, P = C.flow || [], pats = C.pats || [];
    let pat = pats.find(q => q.n === M.patTop) || pats[0] || {}, TR = track(C, pat), t = A, on = 1, sp = 1, last = 0, fo = '', li = -1;
    const rg = $('input[type=range]'), pp = $('[data-pp]'), spd = $('[data-spd]'), pen = $('.pen'), now = $('.now'), nt = $('.now .t');
    const roleOf = k => { const q = SLOTS(C).find(z => z[0] === k); return !q ? null : q[2] === 'T' ? k : q[2] === 'H' ? '힐' : /^D[12]$/.test(k) ? '근딜' : '원딜'; };
    const play = v => { if (v && t >= B) t = A; on = v; last = 0; pp.classList.toggle('on', !!on); pp.setAttribute('aria-label', on ? '멈춤' : '재생'); };
    const side = f => { const i = SS.reduce((a, q, k) => st(q) <= t + .05 ? k : a, 0), q = SS[i], sk = secK(t); if (nt._s !== sk) { nt._s = sk; nt.textContent = sk; } if (i === li && !f) return; const mv = i !== li; li = i;
      const [w, d] = sh(C, q), me = fo ? roleOf(fo) : null; $('.now h1').textContent = w; $('.now p').textContent = d; $('.now h1').classList.toggle('hot', !!q.hot);
      $('.rs').innerHTML = C.roles.map((r, k) => (q.do || [])[k] && (!me || me === r[0]) ? `<div><b style="--rc:${ROLEP[r[0]] || '#888'}">${esc(r[0])}</b><span>${esc(q.do[k])}</span></div>` : '').join('');
      $('.nx').innerHTML = SS.slice(i + 1, i + 2).map(n => `<li><b>${secK(Math.max(n.t, st(n)))}</b><span>${esc(sh(C, n)[0])}</span></li>`).join('');
      if (mv && now.animate) now.animate([{ opacity: .25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); };
    run(() => { const n = performance.now(); if (on && last) { t += Math.min(.1, (n - last) / 1000) * sp; if (t >= B) { t = B; play(0); } } last = n; rg.value = t; el.style.setProperty('--p', ((t - A) / (B - A) * 100).toFixed(2) + '%'); side(); litM(); return idealScene(C, TR, t, fo); }, 1, null,
      (h, SC) => { const k = P.reduce((a, q, i) => q[0] <= t && t < q[0] + (q[2] || 2.4) ? i : a, -1); drawPen(pen, h, k < 0 ? null : P[k][1], k < 0 ? 0 : t - P[k][0], SC, pat); });
    const tog = () => play(on ? 0 : 1);
    pp.addEventListener('click', tog); spd.addEventListener('click', () => { sp = sp === 1 ? 2 : sp === 2 ? .5 : 1; spd.textContent = sp + '×'; });
    rg.addEventListener('input', () => { t = +rg.value; side(1); });
    // 바 위아래의 패턴 아이콘: 이름이 안 겹치게 위아래로 나누고, 지금 하는 패턴을 밝힘 · 누르면 그 패턴 직전으로
    const fm = [...el.querySelectorAll('[data-fm]')], ln = $('.ln'), layM = () => { const W = ln.clientWidth, Q = [[], []]; if (!W) return; fm.forEach((b, i) => { b.classList.remove('nl'); const w = Math.max(b.offsetWidth, b.querySelector('.n').offsetWidth) + 2, c = +b.style.left.slice(0, -1) / 100 * W, fit = k => !Q[k].some(q => c - w / 2 < q[1] && c + w / 2 > q[0]), p = i % 2, k = fit(p) ? p : fit(1 - p) ? 1 - p : p, nd = z => { const q = Q[z][Q[z].length - 1]; return q ? Math.max(0, q[1] - (c - w / 2)) : 0; }, mx = b.offsetWidth * .5, z = fit(k) ? k : nd(0) <= nd(1) ? 0 : 1, dx = nd(z), ok = dx <= mx; b.classList.toggle('nl', !ok); b.classList.toggle('dw', z === 1); b.style.setProperty('--dx', (ok ? dx : 0).toFixed(1) + 'px'); Q[z].push(ok ? [c - w / 2 + dx, c + w / 2 + dx] : [c - b.offsetWidth / 2, c + b.offsetWidth / 2]); }); };
    fm.forEach(b => b.addEventListener('click', () => { t = Math.max(A, +b.dataset.fm - 2); side(1); play(1); b.blur(); })); const roM = new ResizeObserver(layM); roM.observe(ln); layM(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(layM);
    const lw = $('.lw'); const litM = () => { if (on && lw.scrollWidth > lw.clientWidth + 4) lw.scrollLeft = (t - A) / (B - A) * ln.clientWidth + 34 - lw.clientWidth / 2; let n = -1; fm.forEach((b, i) => { if (+b.dataset.fm - 2.5 <= t && t < +b.dataset.fm + 2) n = n < 0 || Math.abs(+b.dataset.fm - t) < Math.abs(+fm[n].dataset.fm - t) ? i : n; }); fm.forEach((b, i) => { b.classList.toggle('on', i === n); b.classList.toggle('ps', +b.dataset.fm < t && i !== n); }); };
    el.querySelectorAll('[data-fo]').forEach(b => b.addEventListener('click', () => { fo = b.dataset.fo; el.querySelectorAll('[data-fo]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); side(1); }));
    const ps = $('[data-pt]'); if (ps) ps.addEventListener('change', () => { pat = pats.find(q => q.n === +ps.value); TR = track(C, pat); ps.blur(); });
    rg.addEventListener('change', () => rg.blur()); play(1); side(1);
    return { tog, stop: () => { on = 0; roM.disconnect(); drawPen(pen); } };
  }
  const st0 = M => M.R.length ? '기록에 장면이 아직 없어 (다음 트라이부터 자동으로 채워짐)' : '벽 구간까지 간 판이 아직 없어';
  function ppt(S, api, at) {
    addCss();
    const st = load(S, api), M = model(S, st), C = M.C, L = slides(S, M), SS = steps(C);
    const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'jdpp cast'; ov.tabIndex = -1; const p0 = window.JamPptAt ? window.JamPptAt('talk') : 0; /* 주소에 적힌 장 (review.js) */
    ov.innerHTML = `<div class="stage">${L.map(o => `<div class="sl ${o.cls || ''}">${o.h}</div>`).join('')}</div><div class="bar"><button type="button" class="x" aria-label="닫기" title="닫기 (Esc)">✕</button><div class="dots">${L.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div><button type="button" class="fs" title="전체 화면 (F)">⛶ 전체 화면</button><span class="pg"></span></div>
      <div class="tz" aria-hidden="true"></div><nav class="toc" aria-label="슬라이드 목차"><div class="tch">목차</div>${(() => { let g0 = null, h = ''; L.forEach((o, k) => { const g = o.g || ''; if (g !== g0) { h += `${g0 !== null ? '</ol>' : ''}<div class="tcg">${esc(g)}</div><ol>`; g0 = g; } h += `<li><button type="button" data-tk="${k}"><em>${k + 1}</em><span>${esc(o.t || '')}</span></button></li>`; }); return h + '</ol>'; })()}</nav>`;
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
    const toc = ov.querySelector('.toc'); let tocT = 0; const tocOn = on => { clearTimeout(tocT); if (on) toc.classList.add('on'); else tocT = setTimeout(() => toc.classList.remove('on'), 220); };
    ov.querySelector('.tz').addEventListener('mouseenter', () => tocOn(1)); toc.addEventListener('mouseenter', () => tocOn(1)); toc.addEventListener('mouseleave', () => tocOn(0));
    toc.addEventListener('click', e => { const b = e.target.closest('[data-tk]'); if (!b) return; e.stopPropagation(); go(+b.dataset.tk); toc.classList.remove('on'); });
    let cur = -1, live = []; ov._pg = () => Math.max(0, cur); const N = L.length, sl = ov.querySelectorAll('.sl');
    const kill = () => { live.forEach(f => { try { f(); } catch (e) {} }); live = []; };
    const mountAll = i => { const o = L[i], el = sl[i];
      el.querySelectorAll('.v3').forEach(v => { v.innerHTML = '';
        const run = (mk, every, init, after) => { let h = null, raf = 0, dead = 0; const tick = () => { if (dead) return; const SC = mk(); if (h) h.update(SC); else if (v._svg) v.innerHTML = svgScene(C, SC); if (after) after(h, SC); if (every) raf = requestAnimationFrame(tick); };
          mount3(v, C, S.opt.pick.zone).then(x => { if (dead) { x.dispose(); return; } h = x; if (init) init(h); tick(); }).catch(() => { v._svg = 1; tick(); });
          live.push(() => { dead = 1; cancelAnimationFrame(raf); if (h) h.dispose(); v.innerHTML = ''; }); };
        if (v.dataset.v === 'act') run(() => snapScene(C, o.cmp.sn), 0);
        else if (v.dataset.v === 'ide') { const p = (C.pats || []).find(q => q.n === (o.cmp.sn.pat || M.patTop)) || (C.pats || [])[0] || {}, TR = track(C, p), X = C.cmp[o.cmp.k] || {}, a = X.win ? X.win[0] : Math.max(C.win[0], o.cmp.sn.rt - 4), b = X.win ? X.win[1] : o.cmp.sn.rt, t0 = performance.now();
          run(() => { const u = ((performance.now() - t0) / 1000) % (b - a + 1.5), t = Math.min(b, a + u); return idealScene(C, TR, t, null); }, 1); }
        else if (v.dataset.v === 'tele') { const X = C.tele[o.tele], p = (C.pats || []).find(q => q.n === M.patTop) || (C.pats || [])[0] || {}, TR = track(C, p), pen = el.querySelector('.pen'), rows = [...el.querySelectorAll('.rws li')], bar = el.querySelector('.mini .b'); let t0 = 0, K = null, li = -2;
          run(() => { t0 = t0 || performance.now(); K = teleClock(X, (performance.now() - t0) / 1000); const i = rows.reduce((a, q, k) => +q.dataset.t <= K.t + .3 ? k : a, -1); if (i !== li) { li = i; rows.forEach((q, k) => q.classList.toggle('on', k === i)); } bar.style.setProperty('--p', wx(C, K.t).toFixed(2) + '%'); return idealScene(C, TR, K.t, null); }, 1,
            h => { if (h.focus) h.focus(X.foc[0], X.foc[1], X.foc[2], 1); }, (h, SC) => drawPen(pen, h, K.pi >= 0 ? X.pen[K.pi][1] : null, K.pu, SC, p)); live.push(() => { drawPen(pen); }); }
        else if (v.dataset.v === 'flow') { const P = flowPlayer(el, C, M, run); el._tog = P.tog; live.push(P.stop); } }); };
    const go = i => { const n = Math.max(0, Math.min(N - 1, i)); if (n === cur) return; kill(); cur = n; sl.forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); }); ov.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === cur)); ov.querySelector('.pg').textContent = `${cur + 1} / ${N}`; ov.querySelectorAll('.toc [data-tk]').forEach(b => { const on = +b.dataset.tk === cur; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); mountAll(cur); };
    const close = ov._bye = () => { kill(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 320); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected) return; const k = e.key, tg = e.target;
      if (tg && /^(SELECT|INPUT)$/.test(tg.tagName) && k !== 'Escape') return;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === ' ' && L[cur].play && sl[cur]._tog) { e.preventDefault(); e.stopPropagation(); sl[cur]._tog(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); }
      else if (k === 't' || k === 'T') { e.preventDefault(); toc.classList.toggle('on'); } };
    document.addEventListener('keydown', key, true);
    if (host.tagName === 'DIALOG') host.addEventListener('cancel', e => { if (ov.isConnected) e.preventDefault(); }, { once: true });
    ov.querySelector('.x').addEventListener('click', close); ov.querySelector('.fs').addEventListener('click', fs);
    ov.querySelectorAll('.dots i').forEach(d => d.addEventListener('click', ev => { ev.stopPropagation(); go(+d.dataset.k); }));
    ov.querySelector('.stage').addEventListener('click', e => { const gk = e.target.closest('[data-gok]'); if (gk) { go(L.findIndex(o => o.tele === gk.dataset.gok)); return; } if (e.target.closest('.v3:not([data-v=tele]),.fbr,.fo,.cmpS .vs2')) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX < r.left + r.width / 3 ? cur - 1 : cur + 1); });
    go(at ? Math.max(0, L.findIndex(o => o.tele === at)) : p0);
  }
  window.JamDeep = { has: z => !!cfgOf(z), view, bind, ppt, proposal, _one: one, _scene: idealScene, _track: track };
})();
