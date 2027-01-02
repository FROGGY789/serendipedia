/* review-ask.js — 우리 공대 전투 화면: 질문 넷 (오늘 어땠나요? · 왜 죽었을까요? · 뭘 고쳐야 할까요? · 얼마나 늘었나요?)
 * window.JamAsk — review-fight.js 가 머리와 첫 화면을 여기서 받아 그림. 예전 보기는 전부 질문 안쪽 탭으로 그대로 들어 있음.
 * 자료는 트라이마다 만든 요약(JamFB)과 이 판 기록(S)뿐 — 새로 저장하거나 서버로 보내는 것 없음 */
(function () {
  'use strict';
  const dash = () => (!(window.JamAuth && window.JamAuth.active) || window.JamAuth.can('review.dash') !== 'h') && !(window.JamVisitor && window.JamVisitor.on); // 카드 목록 위에도 「대시보드」
  const use = S => !!(S && S.opt && S.opt.src === 'act');
  const A = () => (window.JamAuth && window.JamAuth.active ? window.JamAuth : null);
  const can = k => !A() || A().can(k) !== 'h', seeSc = n => !A() || A().seeScore(n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mm = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const r1 = v => Math.round(v * 10) / 10, av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const kn = n => (window.JamKoName ? window.JamKoName(n) : n), JO = (w, j) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xAC00, b = c >= 0 && c < 11172 ? c % 28 > 0 : false; return j === '은' ? (b ? '은' : '는') : b ? '이' : '가'; };
  const sk0 = n => /^(공격|사격|attack|shot|auto-?attack|평타)$/i.test(String(n || '').trim()) ? '보스 평타' : kn(n); // 기본 공격은 게임 이름이 「공격」뿐이라 알아보기 쉽게
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 질문과 그 안의 탭 ---------- */
  // 질문 → 메뉴 11개. 셋째 칸 = 그 메뉴 안에서 바꿔 보는 것 (없으면 하나뿐)
  const Q = [
    ['now', '오늘 어땠나요?', '오늘', [['q1', '한눈에'], ['fbp', '칭찬스티커']]],
    ['why', '왜 죽었을까요?', '사망', [['q2', '장면'], ['mit', '기믹 · 경감'], ['pdmg', '딜']]],
    ['me', '뭘 고쳐야 할까요?', '고칠 것', [['q3m', '나', [['sum', '개인 코칭'], ['deep', '깊게 보기'], ['q3m', '하나씩 보기']]], ['tutor', '1:1 과외'], ['q3', '우리 공대', [['q3', '하나씩 보기'], ['fbn', '오답노트']]]]],
    ['we', '얼마나 늘었나요?', '성장', [['q4', '기믹 표'], ['grow', '기록 비교', [['grow', '발전노트'], ['cmp', '트라이 비교']]], ['dp', '심화 피드백']]]];
  // 따로 있던 탭 → 이 화면 아래에서 펼쳐 보기
  const UN = { q1: [['ps', '전투 자세히', '딜 흐름 · 시너지 타이밍 · 파티원 표']], q2: [['death', '사망마다 자세히', '한 명씩 왜 쓰러졌는지'], ['gd', '이 던전 공략', '페이즈마다 3D로 보기']], pdmg: [['ppl', '파티원 표', '점수 · 치유 · 받은 피해']] };
  const HOST = { ps: 'q1', dash: 'q1', death: 'q2', gd: 'q2', rp: 'q2', ppl: 'pdmg' };
  const MODE = { fbp: 'fb', fbn: 'fb', sum: 'coach', deep: 'coach', tutor: 'coach', grow: 'prog', dp: 'prog' }, modeOf = k => MODE[k] || 'party';
  const keyOf = S => S.tab === 'prog' ? (S._pgSub === 'deep' ? 'dp' : 'grow') : S.tab === 'q3' && S._q3 && S._q3.f === 'me' ? 'q3m' : S.tab;
  const segs = t => t[2] || [[t[0], t[1]]];
  const askOf = k => (Q.find(q => q[3].some(t => segs(t).some(x => x[0] === (HOST[k] || k)))) || Q[0])[0];
  const itemOf = k => Q.flatMap(q => q[3]).find(t => segs(t).some(x => x[0] === (HOST[k] || k))) || Q[0][3][0];
  const mine = S => { const a = A(); return a && S.players ? S.players.find(p => a.isMe(p.name)) : null; };
  function ok(S, k) {
    if (k === 'fbp' || k === 'fbn') return !!window.JamFB && can('fight.fb');
    if (k === 'q1' || k === 'q2') return can('fight.basic');
    if (k === 'q3') return !!window.JamFB && can('fight.fb');
    if (k === 'q3m') return !!window.JamFB && !!whoOf(S);
    if (k === 'q4') return !!(window.JamFB && S.opt.ril && S.opt.ril.list && S.opt.ril.list.length > 1 && can('fight.prog'));
    if (k === 'grow' || k === 'dp') return !!(S.opt.pick && window.JamProg && can('fight.prog'));
    if (k === 'cmp') return !!S.opt.cmpSquad;
    if (k === 'dash') return can('review.dash') && !(window.JamVisitor && window.JamVisitor.on);
    if (!can('fight.basic')) return false;
    if (k === 'rp') return !!(S.opt.replay && S.opt.replay.pos && Object.keys(S.opt.replay.pos).length && can('fight.timeline'));
    if (k === 'gd') return !!(S._api && S._api.gdSet && S._api.gdSet(S));
    if (k === 'sum' || k === 'deep') return (S.players || []).some(p => seeSc(p.name));
    if (k === 'tutor') { const a = A(); if (!a) return true; if (a.can('fight.tutor') === 'h') return false; const sc = a.scope('tutor'); return sc === 'all' || (sc !== 'none' && !!mine(S)); }
    return true;
  }
  const segsOf = (S, t) => segs(t).filter(x => ok(S, x[0])), tabsOf = (S, q) => q[3].filter(t => segsOf(S, t).length);
  let K = null;
  const hold = (k, arg) => { K = { k: k || (cur && keyOf(cur)), t: Date.now(), arg }; }; let cur = null;
  function start(S, mode) { // 처음 열 때: 판을 바꿔 온 거면 보던 탭 그대로
    const H = K && Date.now() - K.t < 60000 ? K : null; let k = H ? H.k : { coach: 'sum', fb: 'fbp', prog: 'grow' }[mode] || 'q1'; K = null;
    if (/^(cmp|dash)$/.test(k)) k = 'q1'; set(S, k); if (H && H.arg != null) S._navP = args(S, k, H.arg);
  }
  /* 주소(#review/…)에 적는 것 — 사람은 이름 말고 그 판의 번호(p3)로. 세부 탭 · 목록에서 고른 줄(i2)까지 (review.js 의 「세부 화면마다 주소」) */
  const num = id => /^act-[\w-]+$/.test(id) ? 'f' + String(id).slice(4) : 'x' + id, coachy = k => modeOf(k) === 'coach' || k === 'q3m';
  function at(S) { // → { k: 메뉴, a: 고른 것, i: 목록에서 고른 줄 } · 아직 준비 중이면 null
    if (!S || !S.players) return null; const k = keyOf(S), a = []; let i = '';
    if (coachy(k)) { if (S.target == null) return null; a.push('p' + S.target); }
    if (k === 'deep' && S.dSub && S.dSub !== 'an') a.push(S.dSub); if (k === 'tutor' && S.tuSub === 'long') a.push('long');
    if (k === 'grow' && S._pgU) { const p = S.players.find(x => x.name === S._pgWho); if (p) a.push('p' + p.id); }
    if (k === 'dp' && S._dTry) a.push('t' + num(S._dTry));
    if ((k === 'q3' || k === 'q3m') && S._q3 && (S._q3.i || S._q3.o)) i = 'i' + S._q3.i + (S._q3.o ? 'o' : '');
    if (k === 'q4' && S._q4 && S._q4.u) { const n = mech(S).findIndex(g => g.n === S._q4.n); if (n >= 0) i = 'i' + n; }
    return { k, a: a.join('.'), i };
  }
  // 주소 조각대로 맞춤 → 고른 사람 번호 (없으면 null)
  function args(S, k, arg) {
    const T = String(arg || '').split('.'), m = re => { for (const t of T) { const x = re.exec(t); if (x) return x; } return null; }, p = m(/^p(\d{1,12})$/), t = m(/^t([fx])([\w-]+)$/), i = m(/^i(\d{1,3})(o?)$/);
    S.dSub = T.find(x => /^(aura|tl|why)$/.test(x)) || 'an'; if (k === 'tutor') S.tuSub = T.includes('long') ? 'long' : 'short';
    if (k === 'grow') { S._pgU = p ? 1 : 0; S._pgWho = null; S._pgP = p ? +p[1] : null; } if (k === 'dp') S._dTry = t ? (t[1] === 'f' ? 'act-' : '') + t[2] : undefined;
    if (k === 'q3' || k === 'q3m') S._q3 = { f: k === 'q3m' ? 'me' : 'we', i: i ? +i[1] : 0, o: i && i[2] ? 1 : 0 }; if (k === 'q4') { S._q4 = null; S._q4i = i ? +i[1] : null; }
    return p && coachy(k) ? +p[1] : null;
  }
  const hasK = k => Q.some(q => q[3].some(t => segs(t).some(x => x[0] === k)));
  function nav(S, k, arg) { if (!hasK(k)) k = 'q1'; if (k === 'cmp') return go(S, k); const p = args(S, k, arg); set(S, k); if (p != null && p !== S.target && S.players.some(x => x.id === p)) S._api.pick(S, p); else S._api.swap(S); }
  // 화면 이름 (즐겨찾기에 적힘 · 사람 이름은 안 넣음)
  function name(S, k) { k = k || keyOf(S); const t = itemOf(k), sg = segs(t), T = list(S), x = T && T.k >= 0 ? T.L[T.k] : null, z = String(zone(S) || ''), n = (z.includes(':') ? z.split(':').pop() : z).replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, '').trim(); return [n, x ? (x.n != null ? x.n : T.k + 1) + '트' : '', k === 'q3' ? '우리 공대 고칠 것' : k === 'tutor' ? S.tuSub === 'long' ? '장기집중반' : '단기속성반' : (sg.find(s => s[0] === k) || t)[1]].filter(Boolean).join(' '); }
  const set = (S, k) => { const un = HOST[k] ? k : null; if (un) { k = HOST[k]; if (UN[k] && UN[k].some(x => x[0] === un)) { S._un = Object.assign(S._un || {}, { [un]: 1 }); S._unGo = un; } }
    if (k === 'q3m') { if (!S._q3 || S._q3.f !== 'me') S._q3 = { f: 'me', i: 0 }; k = 'q3'; } else if (k === 'q3' && (!S._q3 || S._q3.f === 'me')) S._q3 = { f: 'we', i: 0 };
    S.mode = modeOf(k); S.tab = modeOf(k) === 'prog' ? 'prog' : k; if (S.tab === 'prog') S._pgSub = k === 'dp' ? 'deep' : 'grow'; if (S.mode === 'coach' && k === 'tutor' && mine(S) && A() && A().scope('tutor') !== 'all') S.target = mine(S).id; };
  // 지금 탭을 못 보는 사람이면 볼 수 있는 첫 탭으로
  function fix(S, api) { S._api = api; cur = S; const k = keyOf(S); if (HOST[k]) return set(S, k); if (ok(S, k)) return; const L = Q.flatMap(q => q[3].flatMap(t => segsOf(S, t))).filter(t => t[0] !== 'cmp'); if (L.length) set(S, L[0][0]); }
  function go(S, k) {
    if (k === keyOf(S)) return;
    if (k === 'cmp') { window.JamFight.cmpHead = { id: S.opt.pick ? S.opt.pick.cur : S.code, S, P: S.opt.pick }; S.opt.cmpSquad(); return; }
    set(S, k); S._api.swap(S);
  }

  /* ---------- 자료 ---------- */
  const zone = S => S._api.zoneOf(S);
  const D = S => (S.fb && S.fb.done && S.fb.D) || [];
  const here = S => D(S).find(d => String(d.id) === String(S.code)) || (window.JamFB && window.JamFB.cached(S.code)) || null;
  const FAILC = new Set(['mech', 'mit', 'alloc', 'tank', 'burst', 'over']), KINDS = new Set(['avoid', 'stack', 'spread', 'tgt', 'tb', 'carrier', 'single', 'raid']);
  // 기믹마다 트라이별 결과: o 해냄 · p 맞았지만 버팀 · x 쓰러짐 · z 아직 안 나옴
  function mechs(z, L) {
    const M = window.JAM_MECH || {}, auto = n => !n || (M.AUTO && M.AUTO.test(n)) || /^(이름 없는|unknown)/i.test(n), G = new Map();
    const get = n => G.get(kn(n)) || G.set(kn(n), { n: kn(n), raw: n, s: L.map(() => 'z'), ex: [], who: new Map(), fail: 0, seen: 0, ok: 0 }).get(kn(n));
    L.forEach((d, i) => {
      const bad = new Map(), hit = (n, w, v, t) => { if (auto(n)) return; const b = bad.get(kn(n)) || bad.set(kn(n), { n, w: 0, t }).get(kn(n)); b.w = Math.max(b.w, v); if (b.t == null || (v === 2 && t != null)) b.t = t; const g = get(n); (w || []).forEach(([p, c]) => { if (p) g.who.set(p, (g.who.get(p) || 0) + c); }); };
      (d.pain || []).forEach(p => { if (p.hits || p.deaths) hit(p.n, Object.entries(p.who || {}), p.deaths ? 2 : 1, p.t); });
      const inPain = new Set((d.pain || []).filter(p => p.deaths).map(p => kn(p.n)));
      (d.deaths || []).forEach(x => { if (FAILC.has(x.cat) && !inPain.has(kn(x.sk))) hit(x.sk, [[x.name, 1]], 2, x.t); });
      (d.spl || []).forEach(q => hit(q.n, [], (q.d || []).length ? 2 : 1, q.t));
      (d.mc || []).forEach(([n]) => { if (auto(n)) return; const r = M.rule ? M.rule(z, n) : null; if (!(r && KINDS.has(r.k)) && !bad.has(kn(n)) && !G.has(kn(n))) return; const g = get(n); if (g.s[i] === 'z') g.s[i] = 'o'; });
      bad.forEach((b, k) => { const g = G.get(k); g.s[i] = b.w === 2 ? 'x' : 'p'; if (b.t != null) g.ex.push({ i, id: d.id, n: d.n, t: b.t, w: b.w }); });
    });
    const out = [...G.values()]; out.forEach(g => { g.seen = g.s.filter(c => c !== 'z').length; g.ok = g.s.filter(c => c === 'o').length; g.fail = g.seen - g.ok; const l = g.s.filter(c => c !== 'z'); g.done = g.fail > 0 && l.length > 3 && l.slice(-3).every(c => c === 'o'); });
    return out.filter(g => g.seen).sort((a, b) => b.fail - a.fail || b.seen - a.seen);
  }
  const mech = S => { const L = D(S); if (!L.length) return []; if (!S._mk || S._mk.L !== L) S._mk = { L, v: mechs(zone(S), L) }; return S._mk.v; };
  const one = (S, d) => { if (!d) return []; if (!S._mo || S._mo.d !== d) S._mo = { d, v: mechs(zone(S), [d]) }; return S._mo.v; };
  const scOf = (S, d) => { if (!d || !d.players) return null; if (d.players.every(p => seeSc(p.name))) { const v = d.players.map(p => p.score).filter(x => x != null); return v.length ? { v: Math.round(av(v)), all: 1, L: d.players } : null; } const m = d.players.find(p => A() && A().isMe(p.name)); return m && m.score != null ? { v: Math.round(m.score), L: [m] } : null; };
  const list = S => { const P = S.opt.pick; if (!P) return null; const ri = Math.max(0, P.R.findIndex(g => g.list.some(x => String(x.id) === String(P.cur)))); return { P, ri, L: P.R[ri].list, k: P.R[ri].list.findIndex(x => String(x.id) === String(P.cur)) }; };
  const left = x => x.kill ? 0 : x.pct;

  /* ---------- 머리 ---------- */
  const IC = { scr: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M10.5 7.8l4 2.2-4 2.2z"/>', back: '<path d="M14 5l-7 7 7 7"/>', out: '<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>', ref: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>' };
  const ic = k => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
  function sumRow(S) {
    const f = S.fight, d = here(S), sc = scOf(S, d), m = one(S, d), w = d ? '-' : '…';
    const L = [f.kill ? ['결과', '클리어'] : ['보스 남은 HP', f.fightPercentage != null ? r1(f.fightPercentage) + '%' : '-'], ['버틴 시간', mm(S.dur)], ['사망', S.deaths.length + '번']];
    if (!d || sc) L.push([sc && !sc.all ? '내 점수' : '파티 점수', sc ? sc.v + '점' : w]);
    L.push(['해낸 기믹', m.length ? `${m.filter(g => g.ok).length} / ${m.length}` : w]);
    return L.map(a => `<div>${a[0]}<b>${a[1]}</b></div>`).join('');
  }
  // 메뉴 글자: 남의 것도 볼 수 있는 사람에게는 「한 명씩」
  const lab = (S, t) => t[0] === 'q3m' && !(A() && mine(S)) ? '한 명씩' : t[1];
  const QI = { now: '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/><circle cx="12" cy="12" r="4"/>', why: '<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/>', me: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5L16 12l-3-1-1-3z"/>', we: '<path d="M4 19V5M4 19h16M7 15l4-4 3 3 6-7"/>' };
  const qi = k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${QI[k]}</svg>`;
  function head(S, api, o) {
    fix(S, api); const f = S.fight, R = S.R, k = (o && o.key) || keyOf(S), q = askOf(k), it = itemOf(k), T = list(S), z = zone(S) || f.name, nm = z.includes(':') ? z.split(':').pop().trim() : z, dt = new Date(R.startTime + f.startTime);
    const day = T && T.P.R.length > 1 ? T.P.R[T.ri].lab || (T.ri + 1) + '일차' : '', x = T && T.k >= 0 ? T.L[T.k] : null, id = window.JamNoteLink && window.JamNoteLink.raidOf(z);
    const pre = z.includes(':') ? z.split(':')[0].trim() : '';
    const bars = T && T.L.length > 1 ? `<div class="aq-try" role="group" aria-label="트라이 고르기"><u>${T.P.R.length > 1 ? '이 날 ' : ''}${T.L.length}트 중<br>${T.k + 1}번째</u><div>${T.L.map((t, i) => { const l = left(t); return `<button type="button" data-aqt="${i}" class="${t.kill ? 'k' : ''}" aria-pressed="${i === T.k}" aria-label="${t.n != null ? t.n : i + 1}트 ${t.kill ? '클리어' : l != null ? '남은 HP ' + r1(l) + '%' : ''}" data-tt="${t.n != null ? t.n : i + 1}트 · ${t.kill ? '클리어' : l != null ? r1(l) + '% 남음' : '-'}"><i style="height:${Math.round(14 + 86 * (l == null ? 0 : 1 - l / 100))}%"></i></button>`; }).join('')}</div></div>` : '';
    const mi = (c, a, t, s) => `<button type="button" class="aq-mi ${c}" ${a}><b>${t}</b><span>${s}</span></button>`;
    const pm = S.mode === 'coach' && S.target ? S.players.find(q => q.id === S.target) : mine(S), sec = (t, L) => { L = L.filter(Boolean); return L.length ? `<div class="aq-mg"><h4>${t}</h4>${L.join('')}</div>` : ''; };
    const menu = sec('PPT로 보기', [window.JamFB && can('fight.fb') ? mi('jppt', '', '종합 피드백', '금 · 은 · 동 시상 · 칭찬스티커 · 오답노트') : '', ok(S, 'tutor') ? mi('', 'data-aqx="short"', '1:1 과외 (단기)', '단기속성반 · 이 트라이 한 판') : '', ok(S, 'tutor') && T ? mi('', 'data-aqx="long"', '1:1 과외 (장기)', '장기집중반 · 이 날 트라이 전체') : '', ok(S, 'dp') ? mi('', 'data-aqx="dp"', '심화 피드백 발표', '우리 움직임과 이상적인 움직임 비교') : ''])
      + sec('HTML · PDF로 저장', window.JamShare && window.JamFB ? [can('review.share') ? mi('jshr', 'data-aqx="all"', '공대 피드백', '링크로 보내기도 여기서') : '', can('review.share') && pm ? mi('jshr', 'data-aqx="one"', `${esc(pm.name)} 피드백`, '한 사람 것만') : '', ok(S, 'dp') ? mi('', 'data-aqx="prop"', '택틱 제안서', '심화 피드백에서 만든 문서') : ''] : [ok(S, 'dp') ? mi('', 'data-aqx="prop"', '택틱 제안서', '심화 피드백에서 만든 문서') : '']);
    const days = T && T.P.R.length > 1 ? `<div class="jpick aq-day" role="group" aria-label="공략 일차 고르기">${T.P.R.map((r, i) => `<button type="button" data-pr="${i}" aria-pressed="${i === T.ri}" title="${esc(r.day)} · ${r.list.length}트">${esc(r.lab || (i + 1) + '일차')}${r.list.some(y => y.kill) ? '<i>클리어</i>' : ''}</button>`).join('')}</div>` : '';
    const sg = segsOf(S, it), vis = Q.map(a => [a, tabsOf(S, a)]).filter(a => a[1].length);
    return `<div class="aq-top"><span class="aq-bg" aria-hidden="true">${id ? `<img src="./assets/raids/${id}.webp" alt="" data-aqim="${id}" onerror="this.remove()">` : ''}</span>
      <div class="aq-hd"><button type="button" class="back" aria-label="기록으로">${ic('back')}<span>기록으로</span></button><div class="aq-tl"><h2>${esc(nm)}</h2><p>${[pre, day, x && x.n != null ? x.n + '트' : '', dt.toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })].filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('<i>·</i>')}</p></div>
      <div class="aq-sum">${sumRow(S)}</div>${bars}
      <div class="aq-r">${S.opt.refresh ? `<button type="button" class="jrf aq-b" title="새로 끝난 트라이까지 다시 불러와요">${ic('ref')}<span class="tx">새 트라이</span></button>` : ''}${menu ? `<div class="aq-out"><button type="button" class="aq-b" data-aqo aria-expanded="false">${ic('scr')}<span>한눈에 보기</span></button><div class="aq-mn" hidden>${menu}</div></div>` : ''}</div></div>${days}</div>
      <nav class="aq-nav" aria-label="무엇이 궁금해요">${vis.map(([a, L]) => `<div class="g${a[0] === q ? ' on' : ''}"><button type="button" class="h" data-aqq="${a[0]}" aria-expanded="${a[0] === q}">${qi(a[0])}<b>${a[1]}</b></button>${L.map(t => `<button type="button" class="t" data-aqk="${segsOf(S, t)[0][0]}" aria-current="${t === it ? 'page' : 'false'}">${lab(S, t)}</button>`).join('')}</div>`).join('')}</nav>
      <div class="aq-in">${S.opt.note ? `<p class="meta" style="margin:0 0 10px">${esc(S.opt.note)}</p>` : ''}
      ${S.bossWins && S.bossWins.length > 1 ? `<div class="party bw" role="group" aria-label="보스별로 보기"><button type="button" class="pl" data-w="-1" aria-pressed="${!S.win}">전체</button>${S.bossWins.map((w, i) => `<button type="button" class="pl" data-w="${i}" aria-pressed="${!!S.win && S.win.i === i}">${esc(w.name)} <span class="meta">${mm(w.s - f.startTime)}~${mm(w.e - f.startTime)}</span></button>`).join('')}</div>` : ''}
      <div class="aq-ph2" role="tablist">${tabsOf(S, Q.find(a => a[0] === q)).map(t => `<button type="button" role="tab" data-aqk="${segsOf(S, t)[0][0]}" aria-selected="${t === it}">${lab(S, t)}</button>`).join('')}</div>
      ${sg.length > 1 ? `<div class="aq-sb" role="tablist">${sg.map(t => `<button type="button" role="tab" data-aqk="${t[0]}" aria-selected="${t[0] === k}">${t[1]}</button>`).join('')}</div>` : ''}
      ${S.mode === 'coach' && !o ? people(S) : ''}${S.tab === 'tutor' && !o && S._api.tuRow ? `<div class="hrow">${S._api.tuRow(S)}</div>` : ''}</div>
      <div class="aq-bb" role="tablist" aria-label="무엇이 궁금해요">${vis.map(([a]) => `<button type="button" role="tab" data-aqq="${a[0]}" aria-selected="${a[0] === q}">${qi(a[0])}<span>${a[2]}</span></button>`).join('')}</div>`;
  }
  const people = (S, at) => { const L = S.players.filter(p => seeSc(p.name)); return L.length > 1 ? `<div class="party aq-pp" role="group" aria-label="사람 고르기">${L.map(p => `<button type="button" class="pl" data-${at || 'p'}="${p.id}" aria-pressed="${p.id === S.target}">${S._api.jobIc(p.job)}${esc(p.name)}</button>`).join('')}</div>` : ''; };
  /* 던전 사진에서 색 하나를 뽑아 화면 전체를 옅게 물들임 (사진마다 한 번만 계산) */
  const HUE = {};
  function hueOf(im) { // 진한 점일수록 크게 쳐서 색상환 평균
    const c = document.createElement('canvas'), w = c.width = 32, h = c.height = 18, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, B = new Array(24).fill(0);
    for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2], M = Math.max(r, g, b), m = Math.min(r, g, b), k = M - m; if (k < 12) continue; const u = ((M === r ? (g - b) / k : M === g ? 2 + (b - r) / k : 4 + (r - g) / k) * 60 + 360) % 360; B[Math.floor(u / 15)] += k; }
    let bi = -1, bv = 0; B.forEach((v, i) => { const s = v + .6 * (B[(i + 1) % 24] + B[(i + 23) % 24]); if (s > bv) { bv = s; bi = i; } }); if (bi < 0) return 222;
    let sx = 0, sy = 0; [-1, 0, 1].forEach(o => { const v = B[(bi + o + 24) % 24], a = ((bi + o) * 15 + 7.5) * Math.PI / 180; sx += v * Math.cos(a); sy += v * Math.sin(a); }); return Math.round((Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360);
  }
  function tone(root) {
    const bd = root.closest('.rv-bd') || root.parentElement, im = root.querySelector('[data-aqim]'); if (!bd) return; const id = im ? im.dataset.aqim : '';
    const put = () => { [bd, bd.closest('dialog')].forEach(e => e && e.style.setProperty('--aqh', id && HUE[id] != null ? HUE[id] : 222)); bd.style.setProperty('--aqi', id ? `url("${new URL(`./assets/cover/bg/${id}.webp`, document.baseURI).href}")` : 'none'); };
    if (!im || HUE[id] != null) return put(); const done = () => { try { HUE[id] = hueOf(im); } catch (e) { HUE[id] = 222; } put(); }; put(); if (im.complete && im.naturalWidth) done(); else im.addEventListener('load', done, { once: true });
  }
  // 아래 탭 줄: 고른 탭 밑줄이 미끄러짐
  let lastUl = null;
  function glide(root) {
    const g = root.querySelector('.aq-sb'), b = g && g.querySelector('[aria-selected=true]'); if (!b) return; const u = document.createElement('i'); g.appendChild(u); const at = { x: b.offsetLeft, w: b.offsetWidth }, p = lastUl;
    const put = v => { u.style.width = v.w + 'px'; u.style.transform = `translateX(${v.x}px)`; }; if (p && !still()) { u.style.transition = 'none'; put(p); void u.offsetWidth; u.style.transition = ''; } put(at); lastUl = at;
    if (g.scrollWidth > g.clientWidth + 2) g.scrollLeft = Math.max(0, b.offsetLeft - 40);
  }
  // 왼쪽 목차: 보이는 높이만큼만 차지하고, 넘치면 목차 안에서만 굴러감
  // 「한눈에 보기」 목록에서 고른 PPT · PDF: 그 화면으로 옮긴 뒤 자료가 다 읽히면 바로 엶
  let AP = null;
  function autoOpen(S, k, jump) {
    const key = k === 'short' || k === 'long' ? 'tutor' : 'dp', me = AP = { t: Date.now() }; if (keyOf(S) !== key) jump(key);
    const step = () => {
      if (AP !== me) return; const s = cur, dt = Date.now() - me.t; if (dt > 60000 || !s) { AP = null; return; }
      if (!s.el || !s.el.isConnected || keyOf(s) !== key) { if (dt > 5000) AP = null; else setTimeout(step, 150); return; }
      let b = null; if (key === 'tutor') { const t = s.el.querySelector(`[data-tusub="${k}"]`); if (t && t.getAttribute('aria-selected') !== 'true') { t.click(); setTimeout(step, 250); return; } b = s.el.querySelector('[data-tuppt]'); }
      else if (!s.el.querySelector('.jdp-prog')) b = s.el.querySelector(k === 'prop' ? '[data-dpdf]' : '[data-dpp]');
      if (b) { b.click(); if (k === 'prop' || document.querySelector('.tppt,.jdpp')) { AP = null; return; } }
      setTimeout(step, 250);
    };
    setTimeout(step, 200);
  }
  function share(S, one) { const t = S.target; if (one && !(S.mode === 'coach' && t)) { const m = mine(S); if (!m) return; S.target = m.id; } window.JamShare.open(S, S._api, one ? 'me' : 'party'); S.target = t; }
  const pptGo = S => { const b = S.el.querySelector('.jppt'); if (b) b.click(); };
  // 칭찬스티커 화면 맨 위: 발표용 PPT 로 가는 줄
  function pptBar(S) {
    if (S.tab !== 'fbp' && S.tab !== 'fbn' || !S.el.querySelector('.jppt')) return; const jb = S.el.querySelector('.jbody'); if (!jb) return;
    jb.insertAdjacentHTML('afterbegin', '<div class="aq-pt"><div><b>종합 피드백</b><span>금 · 은 · 동 시상 · 칭찬스티커 · 오답노트를 한 장씩 봐요</span></div><button type="button" class="aq-b pr" data-aqp>PPT 보기</button></div>');
    jb.querySelector('[data-aqp]').addEventListener('click', () => pptGo(S));
  }
  function navFit(S, root) {
    const n = root.querySelector('.aq-nav'), bd = root.closest('.rv-bd'); if (!n || !bd) return;
    if (S._navOff) S._navOff();
    const mark = () => { const m = n.scrollHeight - n.clientHeight; n.classList.toggle('sc', m > 2); n.classList.toggle('mo', m > 2 && n.scrollTop < m - 3); n.classList.toggle('mt', m > 2 && n.scrollTop > 3); };
    if (getComputedStyle(n).position === 'sticky') n.style.top = 16 - (parseFloat(getComputedStyle(bd).paddingTop) || 0) + 'px'; // 창 위 여백만큼 비지 않게 화면 맨 위에 붙음
    let q = 0; const fit = () => { q = 0; if (!n.isConnected) return S._navOff && S._navOff(); if (!n.offsetWidth) return; const h = Math.max(200, Math.floor(bd.getBoundingClientRect().bottom - n.getBoundingClientRect().top)) + 'px'; if (n.style.maxHeight !== h) n.style.maxHeight = h; mark(); }, soon = () => { if (!q) q = requestAnimationFrame(fit); };
    const ro = new ResizeObserver(soon); ro.observe(bd); ro.observe(root); bd.addEventListener('scroll', soon, { passive: true });
    n.addEventListener('scroll', () => { S._navY = n.scrollTop; mark(); }, { passive: true });
    S._navOff = () => { ro.disconnect(); bd.removeEventListener('scroll', soon); S._navOff = null; };
    const y = S._navY || 0; fit(); n.scrollTop = y;
    const c = n.querySelector('.t[aria-current=page]'); if (c) { const a = c.getBoundingClientRect(), b = n.getBoundingClientRect(); if (a.bottom > b.bottom - 60) n.scrollTop += a.bottom - b.bottom + 60; else if (a.top < b.top + 30) n.scrollTop += a.top - b.top - 30; }
  }
  function bindHead(S, root, o) {
    root = root || S.el; navFit(S, root); const jump = (o && o.go) || (k => go(S, k)), to = (o && o.to) || (x => { hold(); const p = S.mode === 'coach' && S.players.find(q => q.id === S.target); S.opt.pick.go(x.id, x.m, S.mode, p ? p.name : null); });
    root.querySelectorAll('[data-aqq]').forEach(b => b.addEventListener('click', () => { if (askOf((o && 'cmp') || keyOf(S)) === b.dataset.aqq) return; root.querySelectorAll('.aq-bb [data-aqq]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.aqq === b.dataset.aqq))); jump(segsOf(S, tabsOf(S, Q.find(a => a[0] === b.dataset.aqq))[0])[0][0]); }));
    root.querySelectorAll('[data-aqk],[data-aqg]').forEach(b => b.addEventListener('click', () => jump(b.dataset.aqk || b.dataset.aqg)));
    const T = list(S); root.querySelectorAll('[data-aqt]').forEach(b => b.addEventListener('click', () => { const x = T.L[+b.dataset.aqt]; if (x && +b.dataset.aqt !== T.k) { root.querySelectorAll('[data-aqt]').forEach(q => q.setAttribute('aria-pressed', String(q === b))); to(x); } }));
    root.querySelectorAll('[data-aqx]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aqx; if (k === 'all' || k === 'one') share(S, k === 'one'); else autoOpen(S, k, jump); }));
    const ob = root.querySelector('[data-aqo]'), mn = root.querySelector('.aq-mn');
    if (ob) { const shut = e => { if (e && ob.parentElement.contains(e.target) && !e.target.closest('.aq-mi')) return; mn.hidden = true; ob.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', shut, true); };
      ob.addEventListener('click', () => { if (!mn.hidden) return shut(); mn.hidden = false; ob.setAttribute('aria-expanded', 'true'); setTimeout(() => document.addEventListener('click', e => setTimeout(() => shut(e), 0), { capture: true, once: true }), 0); }); }
    const cb = root.querySelector('.aq-try button[aria-pressed=true]'); if (cb) { const w = cb.parentElement; if (w.scrollWidth > w.clientWidth + 2) w.scrollLeft = cb.offsetLeft - w.clientWidth / 2; }
    glide(root); tone(root);
  }

  /* ---------- 화면 1: 오늘 어땠나요? ---------- */
  const wait = S => `<p class="loading aq-w fbprog">트라이 분석 중…</p>`;
  const WHY = { pain: (x, k) => { const f = x.far > x.pack * 1.5, m = x.pack > x.far * 1.5; return k === 'spread' ? (m ? '흩어질 때 뭉쳐 있었어요' : '흩어진 자리가 겹쳤어요') : k === 'stack' ? (f ? '모일 때 떨어져 있었어요' : '모인 자리가 어긋났어요') : k === 'tgt' || k === 'carrier' || k === 'single' ? (m ? '대상자 곁에 같이 있었어요' : '대상자가 간 쪽에 서 있었어요') : k === 'tb' ? '탱커 말고도 같이 맞았어요' : f ? '혼자 떨어진 자리에서 맞았어요' : m ? '무리째로 못 피했어요' : '피할 공격에 맞았어요'; }, raid: () => '경감 없이 다 같이 맞았어요', heavy: () => '경감이 여기에 몰렸어요', tb: () => '탱커가 생존기 없이 받았어요', spl: () => '대상자 곁에서 같이 맞았어요', heal: () => '체력이 덜 찬 채로 맞았어요', burst: () => '시너지를 따로 눌렀어요', chain: () => '한 명 뒤로 줄줄이 쓰러졌어요', to: () => '다 쓰러지기 전에 끝났어요' };
  const ttl = x => x.nl ? kn(x.nl) : x.t.replace(/\(.*?\)/g, '').trim(), why = (x, S) => (WHY[x.kd] ? WHY[x.kd](x, ((window.JAM_MECH && x.nl && window.JAM_MECH.rule(zone(S), x.nl)) || {}).k) : (x.what && x.what[0]) || '');
  const ppl = (S, n) => { const g = mech(S).find(y => y.n === kn(n)); return g ? [...g.who].sort((a, b) => b[1] - a[1]) : []; };
  const jobP = (S, n) => { const p = S.players.find(q => q.name === n) || (here(S) && here(S).players.find(q => q.name === n)); return p ? S._api.jobIc(p.job) : ''; };
  const nmH = (S, n) => `<span class="aq-nm">${jobP(S, n)}${esc(n)}</span>`;
  // 보스 체력이 닳는 모습 (위치 기록에 같이 있는 체력) + 시너지를 모은 구간 + 쓰러진 순간
  function hpOf(S) {
    const P = S.opt.replay, E = P && P.pos && (P.enemies || []).filter(e => e.boss); if (!E || !E.length) return null;
    const L = E.map(e => ({ e, r: (P.pos[e.id] || []).filter(a => a[4] != null) })).filter(x => x.r.length > 5).sort((a, b) => b.r.length - a.r.length)[0]; if (!L) return null;
    let v = 100; return L.r.map(a => [a[0] * 1000, v = Math.min(v, a[4])]).filter(a => a[0] <= S.dur + 2000);
  }
  function hpH(S) {
    const L = hpOf(S); if (!L) return ''; const X = t => Math.max(0, Math.min(100, t / S.dur * 100)), at = t => { let h = 100; for (const a of L) { if (a[0] > t) break; h = a[1]; } return h; };
    const st = Math.max(1, Math.floor(L.length / 160)), P = L.filter((a, i) => i % st === 0 || i === L.length - 1), d = P.map(a => `${X(a[0]).toFixed(2)},${(100 - a[1]).toFixed(2)}`).join(' ');
    const W = S._api.bursts ? S._api.bursts(S) : [], g = scenes(S), tk = [0, .25, .5, .75, 1].map(k => mm(S.dur * k));
    return `<div class="aq-c aq-hpc"><h3>보스 체력<small>점 = 쓰러진 순간${W.length ? ' · 띠 = 시너지 모은 구간' : ''}</small></h3><div class="aq-hp"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="aqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".34"/><stop offset="1" stop-color="var(--ac)" stop-opacity=".04"/></linearGradient></defs>${W.map(w => `<rect x="${X(w.s).toFixed(2)}" y="0" width="${Math.max(.4, X(w.e) - X(w.s)).toFixed(2)}" height="100" fill="var(--ac)" opacity=".1"/>`).join('')}<polygon points="0,100 0,0 ${d} ${X(L[L.length - 1][0]).toFixed(2)},100" fill="url(#aqg)"/><polyline points="0,0 ${d}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>${g.map(x => `<button type="button" data-aqs="${x.t}" style="left:${X(x.t).toFixed(2)}%;top:${(100 - at(x.t)).toFixed(1)}%" aria-label="${mm(x.t)} ${esc(x.sk)}" data-tt="${mm(x.t)} ${esc(x.sk)}"></button>`).join('')}</div><div class="aq-ax">${tk.map(t => `<span>${t}</span>`).join('')}</div></div>`;
  }
  // 잘한 사람: 칭찬스티커에서 서로 다른 칭찬으로 세 명 (MVP 는 발표용이라 여기서 안 보여 줌)
  function goodL(S) { if (!can('fight.fb') || !(S.fb && S.fb.done) || !window.JamFB.praiseOf) return []; const A2 = S.fb.A, M = ((A2 && A2.mem) || []).map(m => ({ m, p: window.JamFB.praiseOf(m)[0] })).filter(x => x.p && x.m.stamp).sort((a, b) => (b.p.w || 0) - (a.p.w || 0)), out = [], sn = new Set(); M.forEach(x => { if (out.length < 3 && !sn.has(x.m.stamp[0])) { sn.add(x.m.stamp[0]); out.push(x); } }); M.forEach(x => { if (out.length < 3 && !out.includes(x)) out.push(x); }); return out; }
  const stp = x => String(x.m.stamp[0]).replace(/^[^가-힣A-Za-z0-9]+/, '');
  function goodH(S) {
    if (!can('fight.fb')) return ''; if (!(S.fb && S.fb.done)) return `<div class="aq-c"><h3>이 날 잘한 사람</h3>${wait(S)}</div>`; const out = goodL(S); if (!out.length) return '';
    return `<div class="aq-c"><h3>이 날 잘한 사람</h3><div class="aq-gd">${out.map(x => `<div class="${rl(S, x.m.name)}"><i>${jobP(S, x.m.name)}</i><b>${esc(x.m.name)}</b><span>${esc(stp(x))}</span></div>`).join('')}</div><button type="button" class="aq-b al" data-aqk="fbp">칭찬스티커 전부 보기</button></div>`;
  }
  const rl = (S, n) => { const p = S.players.find(q => q.name === n), r = p && S._api.roleOf ? S._api.roleOf(p.job) : ''; return r === 'T' ? 't' : r === 'H' ? 'h' : 'd'; };
  // 한눈에 = 그날 릴 전체 이야기: 속보(제일 많이 막힌 곳) → 판마다 무너진 자리 → 다음 릴 목표 · 지난 일차보다 · 자주 틀린 기믹 · 잘한 사람
  const causeOf = d => !d || d.kill ? '' : d.wipe && d.wipe.sk ? sk0(d.wipe.sk) : d.timeout ? '시간 초과' : '';
  function reel(S) {
    const T = list(S), M = new Map(D(S).map(d => [String(d.id), d])), h = here(S), src = T ? T.L : [{ id: S.code, n: 1, kill: S.fight.kill, pct: S.fight.fightPercentage, dur: S.dur }];
    const L = src.map((x, i) => { const d = M.get(String(x.id)) || (h && String(h.id) === String(x.id) ? h : null); return { id: x.id, n: x.n || i + 1, kill: !!x.kill, left: x.kill ? 0 : x.pct != null ? x.pct : d && d.pct, dur: x.dur || (d && d.dur) || 0, start: x.start, d, c: causeOf(d), t: d && d.wipe && !x.kill ? d.wipe.t : null }; });
    const C = new Map(); L.forEach(x => { if (x.c) C.set(x.c, (C.get(x.c) || 0) + 1); }); const w = [...C].sort((a, b) => b[1] - a[1])[0], wall = w && w[1] > 1 && w[1] / L.length >= .25 ? w[0] : '';
    const p = L.filter(x => x.left != null), best = p.length ? p.reduce((a, x) => x.left < a.left - .01 ? x : a) : null, old = T ? T.P.R.slice(0, T.ri).flatMap(r => r.list).map(left).filter(v => v != null) : [], ob = old.length ? Math.min(...old) : null;
    return { T, L, N: L.length, wall, W: L.filter(x => wall && x.c === wall), best, ob, rec: !!(best && ob != null && best.left < ob - .05), kill: L.find(x => x.kill), done: !!(S.fb && S.fb.done) };
  }
  const half = v => { const k = Math.floor(v.length / 2); return [v.slice(0, k), v.slice(v.length - k)]; }, dsec = v => v >= 60 ? `${Math.floor(v / 60)}분${v % 60 ? ` ${v % 60}초` : ''}` : v + '초';
  // 앞뒤 두 묶음 비교: 지난 일차가 있으면 지난 일차 ↔ 오늘, 첫날이면 초반 ↔ 후반
  function versus(S, R) {
    const T = R.T, pd = T && T.ri > 0 ? T.P.R[T.ri - 1].list : null; let A, B, da, db, h;
    if (pd) { h = '지난 일차보다'; A = pd.map(x => ({ left: left(x), dur: x.dur || 0 })); B = R.L; db = D(S); da = S._pd && S._pd.ri === T.ri ? S._pd.D : null; }
    else if (R.N >= 4) { h = '초반보다 후반'; [A, B] = half(R.L); da = A.map(x => x.d).filter(Boolean); db = B.map(x => x.d).filter(Boolean); }
    else { h = '오늘 기록'; A = null; B = R.L; db = D(S); }
    const mn = L => { const v = L.map(x => x.left).filter(x => x != null); return v.length ? Math.min(...v) : null; }, du = L => av(L.map(x => x.dur).filter(Boolean)), de = L => L && L.length ? av(L.map(d => d.deaths.length)) : null, z = zone(S);
    const mb = db && db.length ? mechs(z, db) : null, ma = da && da.length ? mechs(z, da) : null, nw = ma && mb ? mb.filter(g => g.ok && g.ok > g.fail && !B.some(x => x.c === g.n) && !(ma.find(y => y.n === g.n) || {}).ok) : null; // 오늘도 거기서 무너졌거나 반 넘게 틀렸으면 「넘긴」 게 아님
    return { h, first: !A, a: A && { best: mn(A), dur: du(A), de: de(da) }, b: { best: mn(B), dur: du(B), de: de(db) }, nw, mb, day: !!pd };
  }
  function versH(S, V) {
    const f = { best: v => v === 0 ? '클리어' : r1(v) + '%', dur: v => mm(v), de: v => r1(v) + '번' }, a = V.a || {}, b = V.b;
    const g = (k, u, low, more, less) => { if (a[k] == null || b[k] == null) return ['', '']; const v = b[k] - a[k], q = k === 'dur' ? Math.round(Math.abs(v) / 1000) : r1(Math.abs(v)); return !q ? ['같아요', ''] : [`${k === 'dur' ? dsec(q) : q + u} ${v > 0 ? more : less}`, (low ? v < 0 : v > 0) ? 'up' : 'dn']; };
    const row = (n, k, d) => b[k] == null ? '' : `<div><span>${n}</span>${a[k] != null ? `<s>${f[k](a[k])}</s>` : ''}<b>${f[k](b[k])}</b>${V.first ? '' : `<em class="${d[1]}">${d[0]}</em>`}</div>`, bd = g('best', '%', 1, '덜 깎음', '더 깎음');
    const nw = V.nw ? !V.nw.length ? '' : `<div><span>새로 넘긴 기믹</span><b>${V.nw.length}개</b><em class="${V.nw.length ? 'up' : ''}">${V.nw.length ? esc(V.nw[0].n) + (V.nw.length > 1 ? ' 외' : '') : ''}</em></div>` : V.first && V.mb ? `<div><span>해낸 기믹</span><b>${V.mb.filter(x => x.ok).length} / ${V.mb.length}</b></div>` : '';
    return `<div class="aq-c"><h3>${V.h}</h3><div class="aq-vs">${row(V.first ? '보스 남은 HP' : '제일 멀리 간 판', 'best', bd)}${row('평균 버틴 시간', 'dur', g('dur', '', 0, '더', '덜'))}${row('한 판당 사망', 'de', g('de', '번', 1, '더', '덜'))}${nw}</div></div>`;
  }
  // 공략 카드에서 그 기믹 처리만 골라 옴 (지어내지 않음)
  function howOf(S, n) {
    const NL = window.JamNoteLink, id = NL && NL.raidOf(zone(S)), f = id && n && NL.cardOf(id, n); if (!f) return null; const tx = t => { const e = document.createElement('div'); e.innerHTML = String(t || ''); return e.textContent.replace(/\*\*|!!/g, '').replace(/\s+/g, ' ').trim(); }, q = String(n).replace(/\s/g, '');
    const A = (f.card.steps || []).map(tx).filter(Boolean), tag = t => ((t.match(/^\[([^\]]+)\]/) || [])[1] || '').replace(/\s/g, ''), hit = A.filter(t => tag(t) && (tag(t).includes(q) || q.includes(tag(t)))), L = hit.length ? hit : A.filter(t => t.replace(/\s/g, '').includes(q));
    return (L.length ? L : A).slice(0, 2).map(t => t.replace(/^\[[^\]]+\]\s*/, ''));
  }
  const aim = (S, R) => { const F = can('fight.fb') && S.fb && S.fb.A ? S.fb.A.notes || [] : []; const n = R.wall && R.wall !== '보스 평타' && R.wall !== '시간 초과' ? R.wall : (F.find(x => x.nl) || {}).nl; return n ? kn(n) : ''; };
  function goalH(S, R) {
    if (!R.done) return `<div class="aq-c aq-go"><h3>다음 릴 목표 하나</h3><p class="w">정리하는 중이에요…</p></div>`;
    const n = aim(S, R), H = howOf(S, n); if (!n) return `<div class="aq-c aq-go"><h3>다음 릴 목표 하나</h3><b>${R.kill ? '잡았으니 더 깔끔하게' : R.best ? `보스 HP ${r1(R.best.left)}%보다 더 깎기` : '한 판 더 하기'}</b></div>`;
    const nx = R.N > 1 && kn(R.wall) === n ? `이 날 ${R.N}트 중 ${R.W.length}번 막힌 곳이에요` : `이 날 제일 많이 틀린 기믹이에요`, g3 = window.JamFB.g3dBtn ? window.JamFB.g3dBtn({ nl: n }, zone(S), 'aq-b') : '';
    return `<div class="aq-c aq-go"><h3>다음 릴 목표 하나</h3><b>${esc(n)} ${R.kill ? '더 깔끔하게' : ''} 넘기기</b><p>${nx}</p>${H && H.length ? `<div class="do">${H.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${g3 ? `<div class="bt">${g3}</div>` : ''}</div>`;
  }
  const seqOf = (R, L) => L.filter(x => x.t != null).map(x => ({ id: x.id, n: x.n, t: x.t, ab: x.c }));
  function newsH(S, R, V) {
    const x0 = R.L.find(x => x.start), dt0 = x0 ? new Date(x0.start + 324e5) : null, day = dt0 ? `${dt0.getUTCMonth() + 1}월 ${dt0.getUTCDate()}일` : '', id = window.JamNoteLink && window.JamNoteLink.raidOf(zone(S)), rp = can('fight.timeline'), N = R.N, b = R.best, mk = t => `<mark>${esc(t)}</mark>`;
    let h, go0 = [], cap = '';
    if (!R.done) h = '이 날 기록을<br>정리하는 중이에요';
    else if (R.kill) { const f0 = R.ob !== 0; h = `${f0 ? '드디어 해냈어요!' : `${N}트 중 ${R.L.filter(x => x.kill).length}번`}<br>${mk(R.kill.n + '트')}에서 잡았어요`; go0 = [{ id: R.kill.id, n: R.kill.n, t: Math.max(0, R.kill.dur - 12000) }]; cap = '잡는 순간'; }
    else if (R.wall) { h = `${N}트 중 ${R.W.length}번,<br>${mk(R.wall)}${R.wall === '시간 초과' ? '로 끝났어요' : R.wall === '보스 평타' ? '에 무너졌어요' : '에서 무너졌어요'}`; go0 = seqOf(R, R.W); cap = R.wall; }
    else { const y = b || R.L[N - 1]; h = N > 1 ? R.rec ? `보스 HP ${mk(r1(b.left) + '%')}까지,<br>새 최고 기록이에요` : `판마다 다른 곳에서<br>무너졌어요` : y && y.c ? `${mk(y.c)}에서<br>무너졌어요` : `보스 HP ${mk(b ? r1(b.left) + '%' : '-')}까지<br>깎았어요`; go0 = seqOf(R, N > 1 && !R.rec ? R.L : [y].filter(Boolean)); cap = go0.length > 1 ? '무너진 순간' : (y && y.c) || ''; }
    const P = [], v = !R.kill && V.a && V.day && V.a.best != null && V.b.best != null ? V.a.best - V.b.best : 0; if (R.done) { if (v > .05) P.push(`지난 일차보다 ${r1(v)}% 더 깎았`); if (!R.kill && V.nw && V.nw.length) P.push(`새 기믹도 ${V.nw.length}개 넘겼`); if (!P.length && b && !R.kill) P.push(`제일 멀리 간 판은 ${b.n}트, 보스 HP ${r1(b.left)}%까지 깎았`); }
    const sub = R.done && R.kill ? `${R.T && R.T.ri > 0 ? R.T.ri + 1 + '일차, ' : ''}이 날 ${R.L.indexOf(R.kill) + 1}번째 판이에요. 다들 고생했어요!` : P.length ? (R.wall && v > .05 ? '그래도 ' : '') + P.map((t, i) => t + (i < P.length - 1 ? '고, ' : '어요')).join('') : '';
    const K = []; if (R.done) { const F = can('fight.fb') && S.fb.A ? S.fb.A.notes || [] : [], f = F.find(x => x.cnt && x.nl); if (b && !R.kill && (N > 1 || R.rec)) K.push(R.rec ? `${b.n}트, ${r1(b.left)}%로 새 최고 기록` : `${b.n}트, ${r1(b.left)}%까지 깎아 이 날 최고`); if (V.nw && V.nw.length) K.push(`${V.nw[0].n}${V.nw.length > 1 ? ` 외 ${V.nw.length - 1}개` : ''} 드디어 넘겨`); if (f) K.push(`${ttl(f)}, ${N}트 합쳐 ${f.cnt}번 실수`); goodL(S).forEach(x => K.push(`${x.m.name}, 「${stp(x)}」 칭찬스티커 받아`)); const lo = R.L.reduce((a, x) => x.dur > a.dur ? x : a); if (N > 1) K.push(`${lo.n}트, ${mm(lo.dur)} 버텨 이 날 가장 길게`); }
    const bt = go0.length && rp ? `<button type="button" class="aq-b pr" data-aqv>${ic('play')}${go0.length > 1 ? `${go0.length}번 이어 보기` : '장면 보기'}</button>` : '', pb = window.JamFB && can('fight.fb') ? '<button type="button" class="aq-b pt" data-aqp>종합 피드백</button>' : '', pa = rp && R.L.length ? '<button type="button" class="aq-b pt" data-aqr>리플레이</button>' : ''; S._seq = go0;
    const one1 = K.map(t => `<span>${esc(t)}</span>`).join(''), rep = K.length ? Math.max(1, Math.ceil(2300 / K.reduce((a, t) => a + t.length * 13 + 52, 0))) : 0, li = one1.repeat(rep); // 넓은 화면에서도 빈틈 없이 이어지게
    return `<div class="aq-c aq-nw${R.kill ? ' ok' : ''}"><div class="tx"><div class="tp"><b>속보</b><span>${[day, N + '트'].filter(Boolean).join(' · ')}</span></div><h2>${h}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}${R.done ? `<div class="bt">${bt}${pb}${pa}</div>` : wait(S)}</div>${id ? `<${bt ? 'button type="button" data-aqv' : 'div'} class="cam"${bt ? ` aria-label="${esc(cap)} 장면 보기"` : ''}><img src="./assets/raids/${id}.webp" alt="" onerror="this.remove()">${bt ? `<span class="aqpl">${ic('play')}</span>` : ''}${cap ? `<span class="cp"><i>현장 화면</i><b>${esc(cap)}</b>${go0[0] ? `<span>${go0[0].n}트 ${mm(go0[0].t)}</span>` : ''}</span>` : ''}</${bt ? 'button' : 'div'}>` : ''}${li ? `<div class="tk"><b>들어온 소식</b><div class="vw"><div class="run" style="--n:${Math.max(22, K.join('').length * .42 * rep).toFixed(0)}s">${li}<span class="dup" aria-hidden="true">${li}</span></div></div></div>` : ''}</div>`;
  }
  function fallH(S, R) {
    const mx = Math.max(6e4, ...R.L.map(x => x.dur)), st = mx > 72e4 ? 24e4 : mx > 36e4 ? 12e4 : 6e4, E = Math.ceil(mx / 3e4) * 3e4, X = t => Math.max(0, Math.min(100, t / E * 100)), rp = can('fight.timeline');
    const wt = R.W.map(x => x.t).filter(t => t != null).sort((a, b) => a - b); let bd = null; if (wt.length > 1) { const a = X(wt[0] - 12e3), b = X(wt[wt.length - 1] + 12e3); if (b - a <= 34) bd = [a, b]; }
    // 세로줄 = 자주 틀린 기믹이 처음 나오는 때 (판들의 가운데 값) · 서로 겹치지 않는 것만
    const DS = R.L.map(x => x.d).filter(Boolean), F = new Map(); DS.forEach(d => (d.mc || []).forEach(([n, t]) => { const k = kn(n), v = Array.isArray(t) ? t[0] : t; if (v != null && k !== R.wall) (F.get(k) || F.set(k, []).get(k)).push(v); }));
    const G = [], bc = bd && (bd[0] + bd[1]) / 2; mech(S).filter(g => F.has(g.n)).forEach(g => { const v = F.get(g.n).sort((a, b) => a - b), x = X(v[v.length >> 1]); if (G.length < 5 && x > 6 && v.length >= DS.length / 2 && G.every(y => Math.abs(y.x - x) >= 15) && (bc == null || Math.abs(bc - x) >= 16)) G.push({ x, n: g.n }); });
    const fl = innerWidth < 760 ? 46 : 66, tk = []; for (let t = 0; t <= E + 1; t += st) tk.push(t); const lb = (x, t, c) => `<span class="${c}" style="left:${x.toFixed(2)}%;transform:translateX(-${x.toFixed(2)}%)">${esc(t)}</span>`;
    const rows = R.L.map((x, i) => { const e = x.t != null ? x.t : x.dur, p = X(e), be = R.best && x === R.best && R.N > 1, w = R.wall && x.c === R.wall, on = rp && x.t != null, tg = on ? 'button' : 'div';
      return `<${tg}${on ? ` type="button" data-aqw="${i}" aria-label="${x.n}트 ${mm(e)} ${esc(x.c)} 장면 보기"` : ''} class="rw${be ? ' be' : ''}${w ? ' w' : ''}${x.kill ? ' k' : ''}"><b>${x.n}트</b><span class="tr"><u style="width:${X(x.dur).toFixed(2)}%"></u><i style="width:${p.toFixed(2)}%"></i>${R.done || x.kill ? `<em style="left:${p.toFixed(2)}%"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="${x.kill ? 'M2.6 6.4l2.3 2.3 4.6-5' : 'M3.4 3.4l5.2 5.2M8.6 3.4l-5.2 5.2'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></em>` : ''}${x.c && !(w && bd) ? `<s class="${p > fl ? 'l' : ''}" style="${p > fl ? 'right:' + (100 - p).toFixed(2) : 'left:' + p.toFixed(2)}%">${esc(x.c)}</s>` : ''}</span><span class="hp">${x.kill ? '클리어' : x.left != null ? r1(x.left) + '%' : ''}</span></${tg}>`; }).join('');
    return `<div class="aq-c aq-fl${R.N > 8 ? ' m' : ''}${R.N > 15 ? ' s' : ''}${bd ? '' : ' nb'}${S._fl ? '' : ' in'}"><h3>판마다 무너진 곳<small>${R.kill ? '✓ = 잡은 판 · ' : ''}오른쪽 = 보스 남은 HP</small></h3><div class="fr"><div class="bg"><div>${G.map(g => `<i style="left:${g.x.toFixed(2)}%"></i>${lb(g.x, g.n, 'g')}`).join('')}${bd ? `<u style="left:${bd[0].toFixed(2)}%;width:${(bd[1] - bd[0]).toFixed(2)}%"></u>${lb(bc, R.wall, 'w')}` : ''}</div></div><div class="rs">${rows}</div><div class="ax">${tk.map(t => `<span style="left:${X(t).toFixed(2)}%;transform:translateX(-${X(t).toFixed(0)}%)">${mm(t)}</span>`).join('')}</div></div></div>`;
  }
  function v1(S) {
    const R = reel(S), V = versus(S, R), F = S.fb && S.fb.A ? (S.fb.A.notes || []).slice(0, 3) : null; S._reel = R;
    const fixH = !can('fight.fb') ? '' : `<div class="aq-c"><h3>자주 틀린 기믹<small>${R.N > 1 ? R.N + '트 모두 합쳐서' : ''}</small></h3>${!F ? wait(S) : !F.length ? '<p class="empty">반복되는 실수가 없어요 👍</p>' : F.map((x, n) => { const w = x.kd === 'pain' ? ppl(S, x.nl)[0] : null; return `<button type="button" class="aq-fx" data-aqn="${n}"><i>${n + 1}</i><span class="m"><b>${esc(ttl(x))}</b><span>${esc(why(x, S))}</span></span>${x.cnt ? `<em>모두 ${x.cnt}번${w ? `<span>${esc(w[0])} ${w[1]}번</span>` : ''}</em>` : ''}</button>`; }).join('')}</div>`;
    return `${newsH(S, R, V)}<div class="aq-g2 fl">${fallH(S, R)}${R.N > 8 ? `<div class="aq-rc">${goalH(S, R)}${versH(S, V)}${R.N > 15 ? goodH(S) : ''}</div>` : goalH(S, R)}</div><div class="aq-g3">${R.N > 8 ? '' : versH(S, V)}${fixH}${R.N > 15 ? '' : goodH(S)}</div>`;
  }
  function b1(S, el) {
    el.querySelectorAll('[data-aqk]').forEach(b => b.addEventListener('click', () => go(S, b.dataset.aqk)));
    el.querySelectorAll('[data-aqn]').forEach(b => b.addEventListener('click', () => { S._q3 = { f: 'we', i: +b.dataset.aqn, o: 1 }; go(S, 'q3'); }));
    el.querySelectorAll('[data-aqp]').forEach(b => b.addEventListener('click', () => pptGo(S)));
    el.querySelectorAll('[data-aqr]').forEach(b => b.addEventListener('click', () => window.JamFB.rpAll(S, S._api, S._reel.L, S.opt.pick && S.opt.pick.cur || (S.opt.replay || {}).id)));
    el.querySelectorAll('[data-aqv]').forEach(b => b.addEventListener('click', () => window.JamFB.rpSeq(S, S._api, S._seq || [])));
    el.querySelectorAll('[data-aqw]').forEach(b => b.addEventListener('click', () => window.JamFB.rpSeq(S, S._api, seqOf(S._reel, [S._reel.L[+b.dataset.aqw]]))));
    if (window.JamFB.g3dBind) window.JamFB.g3dBind(el, zone(S));
    if (S.fb && S.fb.done) S._fl = 1;
    { const L = [...el.querySelectorAll('.aq-fl .bg span')].sort((x, y) => (y.className === 'w') - (x.className === 'w')), K = []; L.forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; if (K.some(q => r.left < q.right + 8 && q.left < r.right + 8)) { const l = e.previousElementSibling; e.remove(); if (l && l.tagName === 'I') l.remove(); } else K.push(r); }); } // 좁은 창: 이름이 겹치면 벽 이름만 남김
    const T = list(S); if (T && T.ri > 0 && S.fb && S.fb.done && !(S._pd && S._pd.ri === T.ri)) { const q = S._pd = { ri: T.ri, D: null }; window.JamFB._load({ opt: { ril: { list: T.P.R[T.ri - 1].list }, src: 'act' }, el: null, mode: '' }, S._api).then(F => { q.D = F.D; if (S.el && S.el.isConnected && S.tab === 'q1' && S._pd === q) paint(S); }).catch(e => console.error('[ask] 지난 일차', e)); }
  }

  /* ---------- 화면 2: 왜 죽었을까요? ---------- */
  const CT = { mech: ['기믹 실수', 'r'], mit: ['경감 부족', 'a'], heal: ['회복 여유', 'n'], alloc: ['회복 배분', 'a'], over: ['너무 아팠음', 'a'], tank: ['생존기 부족', 'a'], burst: ['연속으로 맞음', 'a'], q: ['연달아 쓰러짐', 'n'], etc: ['기타', 'n'] };
  function scenes(S) {
    const dc = S.dc && !S.dc.err ? S.dc : null, L = (dc ? dc.D : S.deaths.map(d => ({ d, name: d.name, id: d.id }))).slice().sort((a, b) => a.d.t - b.d.t), out = [];
    L.forEach(x => { const sk = sk0(x.kb ? S._api.abName(S, x.kb.g) : x.d.by), g = out[out.length - 1]; if (g && x.d.t - g.t < 2500 && g.sk === sk) { g.p.push(x.name); return; } out.push({ t: x.d.t, sk, p: [x.name], c: x.cat, y: String(x.s || x.why || '').replace(/\s*\(감점 없음\)/g, '') }); });
    return out;
  }
  const scH = S => { const L = scenes(S); return `<h3>꼭 볼 장면<small>${L.length}</small></h3><div class="aq-sl">${L.length ? L.map((x, i) => `<button type="button" class="aq-sc" data-aqj="${i}"><i>${i + 1}</i><time>${mm(x.t)}</time><span class="m"><b>${esc(x.sk)}</b><span>${esc(x.p[0])}${x.p.length > 1 ? ` 외 ${x.p.length - 1}명` : ''}${x.y ? `<u>${esc(x.y)}</u>` : ''}</span></span>${x.c && CT[x.c] ? `<em class="${CT[x.c][1]}">${CT[x.c][0]}</em>` : ''}</button>`).join('') : `<p class="empty">${S.fight.kill ? '아무도 안 쓰러지고 깼어요 👍' : '쓰러진 사람이 없어요'}</p>`}</div>`; };
  const tkH = S => scenes(S).map((x, i) => `<button type="button" data-aqj="${i}" style="left:${(x.t / S.dur * 100).toFixed(2)}%" aria-label="${mm(x.t)} ${esc(x.sk)}">${i + 1}</button>`).join('');
  const v2 = S => ok(S, 'rp') ? `<div class="aq-v2"><div class="aq-c aq-rp"><div class="aq-why" hidden></div><div class="rh"></div><div class="aq-tk"><div class="ln"><i></i></div><span>${tkH(S)}</span></div></div><div class="aq-c aq-sw">${scH(S)}</div></div>${hpH(S)}` : `<div class="aq-c aq-sw s">${scH(S)}<p class="meta" style="margin:12px 4px 0">이 판은 위치 기록이 없어서 장면은 볼 수 없어요. 누르면 사망 자세히로 가요.</p></div>`;
  function b2(S, el) {
    const h = el.querySelector('.rh'); let cur2 = -1;
    const mark = i => { if (i === cur2) return; cur2 = i; el.querySelectorAll('[data-aqj]').forEach(b => b.classList.toggle('on', +b.dataset.aqj === i)); const y = el.querySelector('.aq-why'), x = scenes(S)[i]; if (y) { y.hidden = !x; if (x) y.innerHTML = `<b>${esc(x.sk)}</b><span>${esc(x.p.join(' · '))}${x.y ? ' — ' + esc(x.y) : ''}</span>`; } const r = el.querySelector(`.aq-sl [data-aqj="${i}"]`), w = r && r.parentElement; if (w && w.scrollHeight > w.clientHeight + 2 && (r.offsetTop < w.scrollTop || r.offsetTop + r.offsetHeight > w.scrollTop + w.clientHeight)) w.scrollTo({ top: r.offsetTop - 60, behavior: still() ? 'auto' : 'smooth' }); };
    const bj = () => el.querySelectorAll('[data-aqj]').forEach(b => { if (b._b) return; b._b = 1; b.addEventListener('click', () => { if (!h) return go(S, 'death'); const x = scenes(S)[+b.dataset.aqj]; if (S._hk) { S._hk.seek(Math.max(0, x.t - 5000)); S._hk.play(true); } mark(+b.dataset.aqj); }); }); bj();
    S._fill2 = () => { const w = el.querySelector('.aq-sw'); if (!w || !w.isConnected) return; const n = w.querySelector('.meta'); w.querySelectorAll('h3,.aq-sl').forEach(x => x.remove()); w.insertAdjacentHTML('afterbegin', scH(S)); const t = el.querySelector('.aq-tk>span'); if (t) t.innerHTML = tkH(S); const k = cur2; cur2 = -1; bj(); if (k >= 0) mark(k); };
    if (!h || !window.JamReplay) return;
    el.querySelectorAll('[data-aqs]').forEach(b => b.addEventListener('click', () => { if (S._hk) { S._hk.seek(Math.max(0, +b.dataset.aqs - 5000)); S._hk.play(true); } const y = el.querySelector('.aq-rp'); if (y) y.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }));
    const X = scenes(S), w = S.dc && !S.dc.err && S.dc.wipe, t0 = S.rpT != null && S.rpT > 0 ? S.rpT : Math.max(0, (w ? w.first.d.t : X.length ? X[0].t : 0) - 6000), bar = el.querySelector('.aq-tk .ln i');
    S._rpOff = window.JamReplay.mount(h, S.opt.replay, { zone: zone(S), t0, mini: 1, hook: k => { S._hk = k; }, causes: S.dc && !S.dc.err ? S.dc.D.map(x => ({ t: x.d.t, id: x.id, name: x.name, why: String(x.s || x.why || ''), sk: x.kb ? S._api.abName(S, x.kb.g) : x.d.by })) : null,
      onTime: t => { S.rpT = t; if (bar) bar.style.width = (t / S.dur * 100).toFixed(2) + '%'; const L = S._sc || (S._sc = scenes(S)); let i = -1; L.forEach((x, j) => { if (t >= x.t - 6000 && t < x.t + 5000 && (i < 0 || Math.abs(x.t - t) < Math.abs(L[i].t - t))) i = j; }); mark(i); } });
  }

  /* ---------- 화면 3: 뭘 고쳐야 할까요? ---------- */
  function whoOf(S) { const t = (S.players || []).find(p => p.id === S.target); if (t && seeSc(t.name)) return t.name; const m = mine(S); return m && seeSc(m.name) ? m.name : null; }
  function myList(S) { // 이 날 트라이들에서 이 사람 것만: 기믹 실수 먼저, 그다음 버릇
    const n = whoOf(S), M = new Map(), O = new Map(); if (!n) return [];
    D(S).forEach(d => { const p = (d.players || []).find(q => q.name === n), u = p && p.tu; if (!u) return;
      (u.mech || []).forEach(q => { const k = kn(q.n), g = M.get(k) || M.set(k, { ti: k, nl: q.n, c: 0, why: [], how: [] }).get(k); g.c++; if (q.why && !g.why.includes(q.why)) g.why.push(q.why); if (q.t != null) g.rp = { id: d.id, n: d.n, t: q.t }; });
      (u.top || []).forEach(q => { if (q.key && /^(hit|mech):/.test(q.key)) return; const g = O.get(q.key) || O.set(q.key, { c: 0, why: [], how: [] }).get(q.key); g.c++; g.ti = String(q.title || '').replace(/^\d+:\d+\s*/, '').split(/\s*→\s*/)[0].replace(/\s*—\s*사망$/, '에 쓰러짐'); g.why = [q.title]; g.how = q.how ? [q.how] : []; if (q.t != null) g.rp = { id: d.id, n: d.n, t: q.t }; }); });
    const s = a => [...a.values()].sort((x, y) => y.c - x.c); return s(M).concat(s(O)).slice(0, 12).map(g => Object.assign(g, { s: `${n} · ${g.c}번` }));
  }
  function items(S, f) {
    const N = D(S).length, z = zone(S);
    if (f === 'me') return myList(S);
    if (f === 'ok') return mech(S).filter(g => g.done).map(g => ({ ti: g.n, nl: g.raw, s: '3판 연속 해내서 저절로 체크됐어요', c: 0, ck: 1, why: [`${g.seen}판 중 ${g.fail}판에서 막혔던 기믹이에요.`], how: ['마지막 세 판은 아무도 안 맞고 넘겼어요. 이대로만 하면 돼요.'], rp: (e => e && { id: e.id, n: e.n, t: e.t })(g.ex[g.ex.length - 1]) }));
    if (!can('fight.fb')) return [];
    return ((S.fb && S.fb.A && S.fb.A.notes) || []).map(x => { const p = window.JamFB.prac ? window.JamFB.prac(x, z) : x, w = x.kd === 'pain' ? ppl(S, x.nl).slice(0, 3) : [];
      return { ti: ttl(x), nl: x.nl, s: why(x, S), c: x.cnt || 0, sub: x.trN ? `${N}판 중 ${x.trN}판에서 막혔어요` : '', w, why: (x.seenG && x.seenG.length ? x.seenG : x.what.slice(0, 2)).concat(x.dth ? [`여기서 ${x.dth}번 쓰러졌어요.`] : []), how: p.fix.slice(0, 4), rp: x.rp }; });
  }
  const clean = t => String(t).replace(/^[⏮▶⏭🎯🛡️\s]+/u, '');
  function det(S, x) {
    if (!x) return '<p class="empty">왼쪽에서 하나를 골라 주세요</p>'; const FB = window.JamFB, id = window.JamNoteLink && window.JamNoteLink.raidOf(zone(S));
    return `<h2>${esc(x.ti)}</h2><p class="sub">${esc(x.sub || x.s || '')}</p>${x.rp && can('fight.timeline') ? `<div class="aq-ph sm">${id ? `<img src="./assets/raids/${id}.webp" alt="" onerror="this.remove()">` : ''}<span class="aqpl">${ic('play')}</span><span class="cp"><b>${x.rp.n ? x.rp.n + '트 ' : ''}${mm(x.rp.t)}</b>그 장면 보기</span>${FB.rpBtn(x)}</div>` : ''}
      <div class="how"><div><h4>왜 막혔나</h4>${x.why.filter(Boolean).slice(0, 3).map(t => `<p>${esc(clean(t))}</p>`).join('')}</div>${x.how.length ? `<div><h4>이렇게</h4>${x.how.map(t => `<p>${esc(clean(t))}</p>`).join('')}</div>` : ''}</div>
      <div class="ft">${(x.w || []).map(w => nmH(S, w[0])).join('')}<span>${x.nl && FB.g3dBtn ? FB.g3dBtn({ nl: x.nl }, zone(S), 'aq-b') : ''}</span></div>`;
  }
  function v3(S) {
    if (!(S.fb && S.fb.done)) return `<div class="aq-c">${wait(S)}</div>`;
    const mm2 = S._q3 && S._q3.f === 'me', F = (mm2 ? [['me', '고칠 것', items(S, 'me')]] : [['we', '고칠 것', items(S, 'we')], ['ok', '고친 것', items(S, 'ok')]]), q = S._q3 || (S._q3 = { f: (F.find(a => a[2].length) || F[0])[0], i: 0 }); if (!F.some(a => a[0] === q.f)) q.f = F[0][0];
    const L = F.find(a => a[0] === q.f)[2]; if (q.i >= L.length) q.i = 0; const small = innerWidth < 760;
    return `${q.f === 'me' ? people(S, 'aqp') : ''}<div class="aq-c aq-sp"><div class="li">${F.length < 2 ? '' : `<div class="f" role="tablist">${F.map(a => `<button type="button" role="tab" data-aqf="${a[0]}" aria-selected="${a[0] === q.f}">${a[1]} <b>${a[2].length}</b></button>`).join('')}</div>`}${L.length ? L.map((x, i) => `<button type="button" class="it${i === q.i && (!small || q.o) ? ' on' : ''}${x.ck ? ' d' : ''}" data-aqi="${i}">${x.ck ? '<span class="ck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' : `<span class="no">${i + 1}</span>`}<span class="m"><b>${esc(x.ti)}</b><span>${esc(x.s)}</span></span>${x.c ? `<em>${x.c}번</em>` : ''}</button>${small && i === q.i && q.o ? `<div class="aqdt in">${det(S, x)}</div>` : ''}`).join('') : `<p class="empty" style="padding:22px">${q.f === 'ok' ? '막혔다가 3판 연속 해내면 여기로 옮겨져요' : q.f === 'me' ? '이 날은 고칠 게 없어요 👍' : '반복되는 실수가 없어요 👍'}</p>`}</div>${small ? '' : `<div class="aqdt">${det(S, L[q.i])}</div>`}</div>`;
  }
  function b3(S, el) {
    const q = S._q3, re = () => { const y = S.el.closest('.rv-bd'), t = y && y.scrollTop; paint(S); if (y) y.scrollTop = t; };
    el.querySelectorAll('[data-aqf]').forEach(b => b.addEventListener('click', () => { if (q.f === b.dataset.aqf) return; S._q3 = { f: b.dataset.aqf, i: 0 }; re(); }));
    el.querySelectorAll('[data-aqi]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.aqi; q.o = !(q.o && q.i === i); q.i = i; re(); }));
    el.querySelectorAll('.aq-pp [data-aqp]').forEach(b => b.addEventListener('click', () => { S.target = +b.dataset.aqp; S._q3 = { f: 'me', i: 0 }; S._api.pick(S, S.target); }));
    bFB(S, el);
  }
  const bFB = (S, el) => { const FB = window.JamFB; if (FB.rpBind) FB.rpBind(el, S, S._api, S.el); if (FB.g3dBind) FB.g3dBind(el, zone(S)); };

  /* ---------- 화면 4: 얼마나 늘었나요? ---------- */
  function v4(S) {
    if (!(S.fb && S.fb.done)) return `<div class="aq-c">${wait(S)}</div>`;
    const L = D(S), M = mech(S), bad = M.filter(g => g.fail), good = M.filter(g => !g.fail), gi = S._q4i != null ? M[S._q4i] : null, q = S._q4 || (S._q4 = gi ? { n: gi.n, u: 1, all: !bad.slice(0, 10).includes(gi) } : { n: bad[0] && bad[0].n }), R = (q.all ? M : bad.slice(0, 10)), wd = L.length <= 12, W = wd ? { o: '성공', p: '맞음', x: '실패', z: '·' } : { o: '○', p: '△', x: '✕', z: '·' }, WA = { o: '성공', p: '맞았지만 버팀', x: '실패', z: '안 나옴' };
    const row = g => `<tr class="${g.n === q.n ? 'on' : ''}" data-aqr="${esc(g.n)}"><th scope="row"><button type="button">${esc(g.n)}</button></th>${g.s.map((c, i) => `<td class="c${c}${L[i].id === S.code ? ' me' : ''}" title="${L[i].n != null ? L[i].n : i + 1}트 ${WA[c]}">${W[c]}</td>`).join('')}<td class="r">${Math.round(g.ok / g.seen * 100)}%</td></tr>`;
    const g = M.find(x => x.n === q.n), nt = g && ((S.fb.A && S.fb.A.notes) || []).find(x => x.nl && kn(x.nl) === g.n), pr = nt && window.JamFB.prac && can('fight.fb') ? window.JamFB.prac(nt, zone(S)) : null, wm = g ? [...g.who].sort((a, b) => b[1] - a[1]).slice(0, 5) : [], mx = wm.length ? wm[0][1] : 1;
    return `<div class="aq-c aq-mx"><h3>기믹마다 해냈나<small>왼쪽이 첫 판 · 오른쪽으로 갈수록 초록이 늘면 좋아지는 중</small></h3><div class="sc"><table class="${wd ? '' : 'nr'}"><thead><tr><td></td>${L.map((d, i) => `<th scope="col" class="${d.id === S.code ? 'me' : ''}">${d.n != null ? d.n : i + 1}${wd ? '트' : ''}</th>`).join('')}<th class="r">성공</th></tr></thead><tbody>${R.map(row).join('')}</tbody><tfoot><tr><th scope="row">보스 남은 HP</th>${L.map(d => `<td>${d.kill ? '클리어' : d.pct != null ? Math.round(d.pct) + '%' : '-'}</td>`).join('')}<td></td></tr></tfoot></table></div>
      ${M.length > R.length || q.all ? `<button type="button" class="aq-b al" data-aqa>${q.all ? '막힌 기믹만 보기' : `나머지 기믹 ${M.length - R.length}개도 보기`}</button>` : ''}${!bad.length ? '<p class="empty">이 날은 막힌 기믹이 없어요 👍</p>' : ''}</div>
      ${g ? `<div class="aq-c aq-ex"><div><h2>${esc(g.n)}</h2><p class="sub">${g.seen}판 중 ${g.fail ? `${g.fail}판에서 막혔어요` : '한 번도 안 막혔어요 👍'}</p>${g.ex.length && can('fight.timeline') ? `<h4>막힌 장면</h4><div class="aq-exb">${g.ex.slice(-8).map(e => `<span>${window.JamFB.rpBtn({ rp: e, nl: g.raw })}</span>`).join('')}</div>` : ''}<div class="ft"><span>${window.JamFB.g3dBtn ? window.JamFB.g3dBtn({ nl: g.raw }, zone(S), 'aq-b') : ''}</span></div></div>
        ${pr ? `<div><h4>이렇게</h4>${pr.fix.slice(0, 3).map(t => `<p>${esc(clean(t))}</p>`).join('')}</div>` : ''}${wm.length ? `<div><h4>누가 자주 걸렸나</h4>${wm.map(w => `<div class="aqwb">${nmH(S, w[0])}<span class="br"><i style="width:${Math.round(w[1] / mx * 100)}%"></i></span><b>${w[1]}번</b></div>`).join('')}</div>` : ''}</div>` : ''}`;
  }
  function b4(S, el) {
    const re = () => { const y = S.el.closest('.rv-bd'), t = y && y.scrollTop, w = el.querySelector('.sc'), x = w && w.scrollLeft; paint(S); if (y) y.scrollTop = t; const w2 = S.el.querySelector('.aq-mx .sc'); if (w2) w2.scrollLeft = x; };
    el.querySelectorAll('[data-aqr]').forEach(b => b.addEventListener('click', () => { if (S._q4.n === b.dataset.aqr) return; S._q4.n = b.dataset.aqr; S._q4.u = 1; re(); }));
    { const b = el.querySelector('[data-aqa]'); if (b) b.addEventListener('click', () => { S._q4.all = !S._q4.all; re(); }); }
    if (S._q4 && !S._q4.x) { S._q4.x = 1; const w = el.querySelector('.sc'); if (w) w.scrollLeft = 1e5; }
    bFB(S, el);
  }

  /* ---------- 아래에서 펼쳐 보기 (따로 있던 탭) ---------- */
  function unH(S) { const L = (UN[S.tab] || []).filter(x => ok(S, x[0])); return L.length ? `<div class="aq-un">${L.map(x => `<div class="u${S._un && S._un[x[0]] ? ' on' : ''}" data-u="${x[0]}"><button type="button" class="aq-uh" aria-expanded="${!!(S._un && S._un[x[0]])}"><b>${x[1]}</b><span>${x[2]}</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="ub"></div></div>`).join('')}</div>` : ''; }
  function unFill(S, u) { const b = u.querySelector('.ub'); if (!S.dc && S.deaths.length) { const w = () => { if (u.isConnected && u.classList.contains('on')) { if (S.dc) unFill(S, u); else setTimeout(w, 300); } }; setTimeout(w, 300); } b.innerHTML = S._api.part(S, u.dataset.u); S._api.bindIn(S, b); b.querySelectorAll('[data-go]').forEach(x => x.addEventListener('click', () => go(S, x.dataset.go))); if (window.JamAuth && window.JamAuth.active && window.JamAuth.apply) window.JamAuth.apply(); }
  const unRe = S => S.el && S.el.querySelectorAll('.aq-un .u.on').forEach(u => unFill(S, u));
  function unBind(S) {
    const jb = S.el.querySelector('.jbody'), h = unH(S); if (!jb || !h) return; jb.insertAdjacentHTML('beforeend', h);
    jb.querySelectorAll('.aq-un .u').forEach(u => { if (u.classList.contains('on')) unFill(S, u); u.querySelector('.aq-uh').addEventListener('click', e => { const o = !u.classList.contains('on'); S._un = Object.assign(S._un || {}, { [u.dataset.u]: o ? 1 : 0 }); u.classList.toggle('on', o); e.currentTarget.setAttribute('aria-expanded', String(o)); if (o) unFill(S, u); else u.querySelector('.ub').innerHTML = ''; }); });
    if (S._unGo) { const u = jb.querySelector(`.aq-un [data-u="${S._unGo}"]`); S._unGo = null; if (u) setTimeout(() => u.isConnected && u.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }), 60); }
  }

  /* ---------- 그리기 ---------- */
  const V = { q1: [v1, b1], q2: [v2, b2], q3: [v3, b3], q4: [v4, b4] };
  const view = S => `<div class="aq-v">${V[S.tab][0](S)}</div>`;
  function paint(S) { const el = S.el && S.el.querySelector('.aq-v'); if (!el || !V[S.tab]) return; el.innerHTML = V[S.tab][0](S); V[S.tab][1](S, el); if (window.JamAuth && window.JamAuth.active && window.JamAuth.apply) window.JamAuth.apply(); }
  function bind(S, api) { // 화면을 그린 뒤: 머리 · 본문 연결 + 모자란 자료를 뒤에서 채움
    S._api = api; css(); const el = S.el.querySelector('.aq-v'), v = V[S.tab]; S._fill2 = null; S._sc = null; if (S.tab !== 'q2') S._hk = null; if (el && v) v[1](S, el); pptBar(S); unBind(S);
    const sum = () => { const x = S.el.isConnected && S.el.querySelector('.aq-sum'); if (x) x.innerHTML = sumRow(S); };
    if (window.JamFB && window.JamFB._load && !(S.fb && S.fb.done) && !S._aqL) { S._aqL = 1; setTimeout(() => window.JamFB._load(S, api).then(() => { if (!S.el || !S.el.isConnected) return; sum(); if (/^q[134]$/.test(S.tab)) paint(S); }).catch(e => console.error('[ask]', e)), 30); }
    if ((S.tab === 'q1' || S.tab === 'q2') && !S.dc && S.deaths.length) new Promise(r => setTimeout(r, S.tab === 'q2' ? 40 : 160)).then(() => S.el && S.el.isConnected && !S.dc ? api.loadDC(S) : 0).then(() => { if (!S.el || !S.el.isConnected) return; S._sc = null; if (S.tab === 'q2' && S._fill2) S._fill2(); else if (S.tab === 'q1') paint(S); unRe(S); });
  }
  // 트라이 비교 화면(review.js)도 같은 머리를 씀
  const cmpHtml = H => head(H.S, H.S._api, { key: 'cmp' });
  function cmpBind(root, H, open) { css(); bindHead(H.S, root, { go: k => { if (k === 'cmp') return; hold(k); open(H.S.opt.pick ? H.S.opt.pick.cur : H.S.code, null, modeOf(k)); }, to: x => open(x.id, x.m, 'cmp') }); root.querySelectorAll('.jrf,.jppt,.jshr').forEach(x => x.remove()); }

  let cssOn = false;
  function css() { if (cssOn) return; cssOn = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const CSS = `
dialog.rv.rv:has(.jf.aq){background:hsl(var(--aqh,222) 34% 96%)!important}.rv-bd:has(.jf.aq){min-height:100%;box-sizing:border-box;background:linear-gradient(hsl(var(--aqh,222) 46% 94%/.8),hsl(var(--aqh,222) 38% 96%/.94) 380px,hsl(var(--aqh,222) 34% 96%) 640px),var(--aqi,none) top/max(100%,1140px) 640px no-repeat,hsl(var(--aqh,222) 34% 96%)}
.jf.aq,.cmp:has(>.jfh.aq){--h:var(--aqh,222);--ac:hsl(var(--h) 40% 53%);--pri:hsl(var(--h) 36% 36%);--sf:hsl(var(--h) 44% 95%);--ln:hsl(var(--h) 30% 90%);--sb:hsl(var(--h) 10% 44%);--ink2:hsl(var(--h) 24% 20%);--bad:#a8505b;--good:#3d7f60}.jf.aq:not(.jfh),.cmp:has(>.jfh.aq){max-width:2160px;margin:0 auto;display:grid;grid-template-columns:212px minmax(0,1fr);grid-template-rows:auto auto 1fr;gap:0 20px;align-items:start}.cmp>.jfh.aq{display:contents}.jf.aq>*,.cmp:has(>.jfh.aq)>*{grid-column:2;min-width:0}.jf.aq>.aq-top{grid-column:1/-1}.jf.aq>.aq-nav{grid-column:1;grid-row:2/span 4}
.aq-top{position:relative;z-index:5;margin:0 0 18px;padding:20px 26px;color:#fff;border-radius:24px;box-shadow:0 26px 50px -34px hsl(var(--h) 50% 24%/.75)}.aq-bg{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;background:hsl(var(--h) 40% 20%)}.aq-bg img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 28%}.aq-bg:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,hsl(var(--h) 45% 9%/.94),hsl(var(--h) 45% 10%/.72) 45%,hsl(var(--h) 45% 10%/.42))}
.aq-nav{position:sticky;top:12px;align-self:start;display:flex;flex-direction:column;gap:14px;padding:2px 0 64px;box-sizing:border-box;overflow:hidden auto;overscroll-behavior:contain;scrollbar-width:none}.aq-nav::-webkit-scrollbar{display:none}.aq-nav .g{flex:none}.aq-nav.mo{-webkit-mask-image:linear-gradient(#000 calc(100% - 56px),#0000);mask-image:linear-gradient(#000 calc(100% - 56px),#0000)}.aq-nav.mt{-webkit-mask-image:linear-gradient(#0000,#000 32px);mask-image:linear-gradient(#0000,#000 32px)}.aq-nav.mo.mt{-webkit-mask-image:linear-gradient(#0000,#000 32px calc(100% - 56px),#0000);mask-image:linear-gradient(#0000,#000 32px calc(100% - 56px),#0000)}.jf .aq-nav button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;width:100%;white-space:nowrap}.jf .aq-nav .h{gap:9px;height:36px;padding:1px 10px 0;color:var(--sb);border-radius:12px;transition:color .2s}.aq-nav .h svg{flex:none;opacity:.8}.aq-nav .h b{font-size:15.5px;font-weight:700;letter-spacing:-.02em}.jf .aq-nav .h:hover{color:var(--ink2)}.jf .aq-nav .on .h{color:var(--ink2)}.aq-nav .on .h b{font-weight:750}.aq-nav .on .h svg{color:var(--ac);opacity:1}
.jf .aq-nav .t{height:38px;line-height:38px;margin-left:28px;width:calc(100% - 28px);padding:0 13px;border-radius:12px;font-size:15px;font-weight:600;color:var(--sb);transition:background .25s,color .2s}.jf .aq-nav .t:hover{background:#ffffff8c;color:var(--ink2)}.jf .aq-nav .t[aria-current=page]{background:#fff;color:var(--ink2);font-weight:780;box-shadow:0 10px 24px -18px hsl(var(--h) 40% 30%/.7),inset 0 0 0 1px var(--ln)}.jf .aq-nav button:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}
.aq-ph2,.aq-bb{display:none}
@media(min-width:901px){.jf.aq:has(.jdp.rpv){grid-template-columns:minmax(0,1fr)}.jf.aq:has(.jdp.rpv)>*{grid-column:1}.jf.aq:has(.jdp.rpv)>.aq-nav{grid-column:1;grid-row:auto;position:static;overflow:visible;max-height:none!important;-webkit-mask-image:none;mask-image:none;flex-direction:row;flex-wrap:wrap;gap:6px 18px;padding:0 0 12px}.jf.aq:has(.jdp.rpv) .aq-nav .g{display:flex;gap:2px}.jf.aq:has(.jdp.rpv) .aq-nav button{width:auto}.jf.aq:has(.jdp.rpv) .aq-nav .t{margin:0}.jf.aq:has(.jdp.rpv) .aq-nav .g:not(.on) .t{display:none}}
.rv-bd:has(.jf.aq) .af-cmp{max-width:2160px!important;padding-left:232px;box-sizing:border-box}@media(max-width:900px){.rv-bd:has(.jf.aq) .af-cmp{padding:0 0 90px}}
.jf.aq .tuppt{background:var(--pri)!important;box-shadow:none!important}.jf.aq .tusub{background:#ffffffa8;border-color:var(--ln)}.jf.aq .tusub button[aria-selected=true]{background:var(--ac)!important;color:#fff!important;box-shadow:none!important}.jf.aq .dsub button[aria-selected=true],.jf.aq .party .pl[aria-pressed=true]{background:var(--pri)!important;color:#fff!important}
.aq button{font-family:inherit}.aq-c{background:#fffffff5;border-radius:20px;padding:20px 22px;box-shadow:0 0 0 1px hsl(var(--h) 34% 91%),0 18px 40px -34px hsl(var(--h) 40% 30%/.6)}
.aq-c h3{margin:0 0 12px;font-size:18px;font-weight:780;letter-spacing:-.015em;color:var(--ink2)}.aq-c h3 small{font-size:13.5px;font-weight:650;color:var(--sb);margin-left:8px;letter-spacing:0}
.aq-hd{display:flex;align-items:center;gap:14px 20px}.jf .aq-hd .back{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:13px;background:#ffffff24;color:#fff;flex:none;transition:background .2s}.aq-hd .back span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.jf .aq-hd .back:hover{background:#ffffff3d}.jf .aq-hd .back:focus-visible{outline:2px solid #fff}
.aq-tl{min-width:0}.aq-tl h2{margin:0;font-size:28px;font-weight:820;letter-spacing:-.03em;line-height:1.2;white-space:nowrap;color:#fff}.aq-tl p{margin:3px 0 0;color:#ffffffd1;font-size:14.5px;font-weight:560;display:flex;flex-wrap:wrap;gap:0 6px}.aq-tl p span{white-space:nowrap}.aq-tl p i{font-style:normal;opacity:.6}
.aq-sum{margin-left:auto;display:flex;gap:10px 30px}.aq-sum div{font-size:13.5px;font-weight:560;color:#ffffffc7;white-space:nowrap}.aq-sum b{display:block;font-size:24px;font-weight:760;letter-spacing:-.025em;line-height:1.25;color:#fff;font-variant-numeric:tabular-nums}
.aq-try{display:flex;align-items:center;gap:10px;min-width:0;flex:0 1 auto}.aq-try u{text-decoration:none;font-size:13px;font-weight:600;color:#ffffffc7;text-align:right;line-height:1.35;white-space:nowrap}.aq-try>div{display:flex;align-items:flex-end;gap:4px;height:46px;overflow-x:auto;scrollbar-width:none;padding:0 2px}.aq-try>div::-webkit-scrollbar{display:none}
.jf .aq-try button{all:unset;cursor:pointer;flex:0 0 15px;height:46px;display:flex;align-items:flex-end;border-radius:5px}.aq-try button i{display:block;width:100%;border-radius:5px 5px 2px 2px;background:#ffffff5c;transition:background .2s}.aq-try button:hover i{background:#ffffffa6}.aq-try button.k i{background:#9fdcbd9e}.aq-try button[aria-pressed=true] i{background:#fff}.aq-try button.k[aria-pressed=true] i{background:#9fe3c0}.jf .aq-try button:focus-visible{outline:2px solid #fff}
.jf.aq .aq-day{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0;padding:0}.jf .aq-day button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;line-height:32px;padding:0 13px;border-radius:11px;font-size:14px;font-weight:640;color:#ffffffd9;background:#ffffff1f;white-space:nowrap;transition:background .2s}.jf .aq-day button:hover{background:#ffffff38}.jf .aq-day button[aria-pressed=true]{background:#fff;color:hsl(var(--h) 40% 22%);font-weight:760}.jf .aq-day button:focus-visible{outline:2px solid #fff;outline-offset:2px}.aq-day i{font-style:normal;font-size:12.5px;opacity:.8}
.aq-r{display:flex;gap:8px;flex:none}.jf .aq-b,.jf .aq-b.jrf{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;line-height:42px;padding:1.25px 16px 0;border-radius:13px;background:#fff;color:var(--ink2);font-weight:680;font-size:14.5px;white-space:nowrap;box-shadow:inset 0 0 0 1px var(--ln);transition:background .2s}.jf .aq-b:hover{background:var(--sf)}.jf .aq-r .aq-b,.jf .aq-r .aq-b.jrf{height:40px;line-height:40px;background:#ffffff24;color:#fff;box-shadow:none}.jf .aq-r .aq-b:hover{background:#ffffff3d}.jf .aq-b:focus-visible{outline:2px solid var(--pri)}.jf .jrf.on svg{animation:aqr 1s linear infinite}@keyframes aqr{to{transform:rotate(360deg)}}
.aq-out{position:relative}.aq-mn{position:absolute;right:0;top:50px;z-index:40;width:300px;max-height:min(640px,calc(100vh - 170px));overflow:auto;overscroll-behavior:contain;padding:8px;border-radius:18px;background:#fff;box-shadow:0 24px 60px -18px #2a215088}.aq-mg+.aq-mg{margin-top:6px;padding-top:6px;border-top:1px solid var(--ln)}.aq-mg h4{margin:0;padding:8px 14px 4px;font-size:13px;font-weight:700;color:var(--ac)}.aq-mn[hidden]{display:none}.jf .aq-mi{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;padding:11px 14px;border-radius:12px}.jf .aq-mi:hover{background:var(--sf)}.aq-mi b{display:block;font-size:15px;font-weight:800;color:var(--ink2)}.aq-mi span{font-size:13px;color:var(--sb)}
.jf.aq .party{margin:0 0 14px}
.aq-sb{position:relative;display:flex;gap:22px;margin:0 4px 14px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--ln)}.aq-sb::-webkit-scrollbar{display:none}.jf .aq-sb button{all:unset;cursor:pointer;height:42px;line-height:42px;font-size:15.5px;font-weight:620;color:var(--sb);white-space:nowrap;transition:color .2s}.jf .aq-sb button:hover{color:var(--ink2)}.jf .aq-sb button[aria-selected=true]{color:var(--ink2);font-weight:780}.jf .aq-sb button:focus-visible{outline:2px solid var(--pri);outline-offset:-4px;border-radius:8px}.aq-sb>i{position:absolute;left:0;bottom:0;height:2.5px;border-radius:3px;background:var(--ac);transition:transform .35s cubic-bezier(.2,.9,.25,1),width .35s cubic-bezier(.2,.9,.25,1)}
.aq-nm{display:inline-flex;align-items:center;gap:6px;font-weight:750;font-size:15px;white-space:nowrap}.aq .aq-nm img,.aq .aq-nm svg{width:26px!important;height:26px!important;margin:0!important;border-radius:7px}.aq .empty{margin:0;color:var(--sb)}
/* 한눈에: 속보 */
.aq-nw{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,36%);gap:0 34px;padding:0;overflow:hidden;margin-bottom:12px}.aq-nw .tx{padding:clamp(24px,2vw,38px) 0 clamp(22px,1.8vw,34px) clamp(24px,2.1vw,40px);min-width:0}.aq-nw .tp{display:flex;align-items:center;gap:11px;font-size:14.5px;font-weight:600;color:var(--sb);white-space:nowrap}.aq-nw .tp b,.aq-nw .tk>b{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;padding:0 13px;border-radius:8px;background:#b4414f;color:#fff;font-size:15px;font-weight:800;white-space:nowrap}.aq-nw.ok .tp b,.aq-nw.ok .tk>b{background:#2f7d5c}.aq-nw .tp b{gap:8px}.aq-nw .tp b:before{content:"";width:8px;height:8px;border-radius:50%;background:#fff}
.aq-nw h2{margin:15px 0 0;font-size:clamp(28px,2.45vw,50px);font-weight:820;letter-spacing:-.04em;line-height:1.28;color:var(--ink2);word-break:keep-all}.aq-nw mark{background:linear-gradient(transparent 64%,#f0c9cd 64%);color:inherit;padding:0 2px;margin:0 -2px}.aq-nw.ok mark{background:linear-gradient(transparent 64%,#c5e6d5 64%)}.aq-nw p{margin:10px 0 0;font-size:16.5px;color:var(--sb);line-height:1.55;word-break:keep-all}.aq-nw .bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.aq-nw .bt:empty{display:none}.jf .aq-b.pr{background:var(--pri);color:#fff;box-shadow:none}.jf .aq-b.pr:hover{background:hsl(var(--h) 36% 30%)}.aq-b.pr svg{width:16px;height:16px;margin-left:-3px}
.jf .aq-nw .cam{all:unset;box-sizing:border-box;position:relative;display:block;min-height:200px;overflow:hidden;color:#fff;background:hsl(var(--h) 40% 22%)}.jf .aq-nw button.cam{cursor:pointer}.jf .aq-nw .cam:focus-visible{outline:3px solid var(--ac);outline-offset:-3px}.cam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;transition:transform .6s}button.cam:hover img{transform:scale(1.04)}.cam:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#0c1226e0,#0c122600 60%)}.cam .aqpl{position:absolute;z-index:1;left:50%;top:42%;width:58px;height:58px;margin:-29px;border-radius:50%;background:#fffffff0;color:var(--ink2);display:grid;place-items:center}.cam .aqpl svg{width:26px;height:26px;margin-left:3px}.cam .cp{position:absolute;z-index:1;left:20px;right:20px;bottom:15px;display:flex;align-items:baseline;gap:10px;white-space:nowrap}.cam .cp i{align-self:center;font-style:normal;font-size:12.5px;font-weight:700;height:24px;line-height:24px;padding:0 9px;border-radius:6px;background:#ffffff2e}.cam .cp b{font-size:18px;font-weight:760;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis}.cam .cp span{font-size:14px;opacity:.85}
.aq-nw .tk{grid-column:1/-1;display:flex;align-items:stretch;height:46px;background:hsl(var(--h) 38% 24%);color:#fff;min-width:0}.aq-nw .tk>b{height:46px;line-height:46px;border-radius:0;padding:0 20px;font-size:14.5px;flex:none}.aq-nw .vw{flex:1;min-width:0;overflow:hidden;position:relative}.aq-nw .run{display:inline-flex;white-space:nowrap;height:46px;line-height:46px;font-size:15px;font-weight:600;animation:aqnw var(--n,30s) linear infinite}.aq-nw .vw:hover .run{animation-play-state:paused}.aq-nw .run span:not(.dup){padding:0 26px;position:relative}.aq-nw .run span:not(.dup):after{content:"";position:absolute;right:-3px;top:20px;width:6px;height:6px;border-radius:50%;background:#ffffff70}.aq-nw .dup{display:inline-flex}@keyframes aqnw{to{transform:translateX(-50%)}}@media(prefers-reduced-motion:reduce){.aq-nw .run{animation:none}.aq-nw .vw{overflow-x:auto}.aq-nw .dup{display:none}}
/* 판마다 무너진 곳 */
.jf .aq-g2.fl{grid-template-columns:minmax(0,2fr) minmax(300px,1fr);margin-bottom:12px}.aq-fl{--rh:42px;display:flex;flex-direction:column}.aq-fl.m{--rh:32px}.aq-fl.s{--rh:27px}.aq-fl .fr{position:relative;padding:32px 0 26px;margin:auto 0}.aq-fl .bg{position:absolute;inset:0 76px 24px 50px;pointer-events:none}.aq-fl .bg>div{position:relative;height:100%}.aq-fl .bg i{position:absolute;top:30px;bottom:0;width:1px;background:var(--ln)}.aq-fl .bg u{position:absolute;top:28px;bottom:0;border-radius:12px;background:#f9ebed;box-shadow:inset 0 0 0 1px #f0d6da}.aq-fl .bg span{position:absolute;top:0;height:24px;line-height:24px;font-size:13.5px;color:var(--sb);white-space:nowrap}.aq-fl .bg .w{font-weight:760;color:#9c3f4c;font-size:14.5px}
.jf .aq-fl .rw{all:unset;box-sizing:border-box;position:relative;display:grid;grid-template-columns:50px minmax(0,1fr) 76px;align-items:center;width:100%;height:var(--rh);border-radius:10px}.jf .aq-fl button.rw{cursor:pointer}.aq-fl button.rw:hover{background:hsl(var(--h) 44% 90%/.45)}.jf .aq-fl .rw:focus-visible{outline:2px solid var(--pri)}.aq-fl .rw>b{padding-left:4px;font-size:15px;font-weight:720;color:var(--ink2);white-space:nowrap}.aq-fl .hp{text-align:right;padding-right:6px;font-size:15px;font-weight:660;color:var(--sb);font-variant-numeric:tabular-nums;white-space:nowrap}.aq-fl .be .hp,.aq-fl .be>b{color:var(--pri);font-weight:800}.aq-fl .k .hp{color:var(--good);font-weight:800}
.aq-fl .tr{position:relative;height:10px}.aq-fl .tr u,.aq-fl .tr i{position:absolute;left:0;top:0;height:10px;border-radius:6px}.aq-fl .tr u{top:3px;height:4px;background:hsl(var(--h) 26% 84%)}.aq-fl .tr i{background:hsl(var(--h) 38% 78%)}.aq-fl .be .tr i{background:var(--ac)}.aq-fl .k .tr i{background:#79bd9b}.aq-fl .tr em{position:absolute;top:-6px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#fff;color:#b4414f;box-shadow:0 0 0 2px currentColor;display:grid;place-items:center;transition:transform .2s}.aq-fl .k .tr em{color:#2f7d5c}.aq-fl .tr em svg{width:14px;height:14px;display:block}.aq-fl button.rw:hover em{transform:scale(1.18)}.aq-fl .tr s{position:absolute;top:-6px;height:22px;line-height:22px;margin-left:17px;padding:0 6px;border-radius:6px;background:#fffffff0;text-decoration:none;font-size:14px;font-weight:640;color:var(--ink2);white-space:nowrap}.aq-fl .tr s.l{margin:0 17px 0 0}.aq-fl.s .tr em{width:18px;height:18px;margin-left:-9px;top:-4px}.aq-fl .ax{position:absolute;left:50px;right:76px;bottom:0;height:20px}.aq-fl .ax span{position:absolute;font-size:13px;color:var(--sb);font-variant-numeric:tabular-nums}@media(prefers-reduced-motion:no-preference){.aq-fl.in .tr i,.aq-fl.in .tr u{animation:aqfl .7s cubic-bezier(.2,.8,.2,1) both}@keyframes aqfl{from{width:0}}}
/* 목표 · 비교 */
.aq-pt{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px;padding:16px 20px;border-radius:20px;background:#fff;box-shadow:inset 0 0 0 1px var(--ln)}.aq-pt b{display:block;font-size:17px;font-weight:760;letter-spacing:-.02em;color:var(--ink2);white-space:nowrap}.aq-pt span{display:block;margin-top:3px;font-size:14px;color:var(--sb);word-break:keep-all}.aq-pt .aq-b{flex:none}.jf .aq-b.pt{background:var(--sf);color:var(--ink2);box-shadow:none}.aq-rc{display:flex;flex-direction:column;gap:12px}.aq-rc .aq-go{flex:1}.aq-go.aq-go{background:hsl(var(--h) 38% 31%);color:#fff;display:flex;flex-direction:column}.aq-go h3{color:#ffffffc9;font-size:15px;font-weight:640;margin-bottom:6px}.aq-go>b{font-size:clamp(21px,1.35vw,27px);font-weight:800;letter-spacing:-.03em;line-height:1.35;word-break:keep-all}.aq-go p{margin:5px 0 0;font-size:14.5px;color:#ffffffc9}.aq-go .do{display:grid;gap:8px;margin-top:15px}.aq-go .do span{padding:12px 15px;border-radius:14px;background:#ffffff18;font-size:15.5px;font-weight:620;line-height:1.5;word-break:keep-all}.aq-go .bt{margin-top:auto;padding-top:16px}.jf .aq-go .fb3d.aq-b{background:#fff!important;color:hsl(var(--h) 38% 26%)!important}.jf .aq-go .fb3d.aq-b:hover{background:hsl(var(--h) 44% 94%)!important}
.aq-g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,390px),1fr));gap:12px}.aq-vs>div{display:flex;align-items:baseline;gap:9px;min-height:50px;padding:12px 0;box-sizing:border-box;white-space:nowrap}.aq-vs>div+div{border-top:1px solid var(--ln)}.aq-vs span{font-size:15px;color:var(--sb);font-weight:560}.aq-vs s{text-decoration:none;font-size:14px;color:hsl(var(--h) 12% 60%);font-variant-numeric:tabular-nums}.aq-vs b{margin-left:auto;font-size:18.5px;font-weight:770;color:var(--ink2);font-variant-numeric:tabular-nums;letter-spacing:-.02em}.aq-vs em{font-style:normal;font-size:14px;font-weight:680;min-width:86px;max-width:130px;overflow:hidden;text-overflow:ellipsis;text-align:right;color:var(--sb)}.aq-vs .up{color:var(--good)}.aq-vs .dn{color:#a0652a}
.aq-v2+.aq-hpc{margin-top:14px}.aq-hp{position:relative;height:clamp(172px,13vw,260px)}.aq-hp svg{position:absolute;inset:0;width:100%;height:100%;border-radius:10px;background:linear-gradient(var(--ln),var(--ln)) 0 50%/100% 1px no-repeat}.jf .aq-hp button{all:unset;cursor:pointer;position:absolute;width:11px;height:11px;margin:-5.5px;border-radius:50%;background:#bf6570;box-shadow:0 0 0 2.5px #fff;transition:transform .2s}.jf .aq-hp button:before{content:"";position:absolute;inset:-7px}.jf .aq-hp button:hover,.jf .aq-hp button:focus-visible{transform:scale(1.4);background:var(--ink2)}.aq-ax{display:flex;justify-content:space-between;margin-top:7px;font-size:13px;color:var(--sb);font-variant-numeric:tabular-nums}
.aq-gd{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;text-align:center;padding:6px 0 4px}.aq-gd i{display:grid;place-items:center;width:60px;height:60px;margin:0 auto 9px;border-radius:19px}.aq-gd .t i{background:linear-gradient(145deg,#e9f0fb,#cfdff5)}.aq-gd .h i{background:linear-gradient(145deg,#e6f4ea,#cbe7d4)}.aq-gd .d i{background:linear-gradient(145deg,#faeceb,#f2d3d3)}.aq .aq-gd img,.aq .aq-gd svg{width:44px!important;height:44px!important;margin:0!important;border-radius:11px}.aq-gd b{display:block;font-size:16px;font-weight:750;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aq-gd span{font-size:14px;color:var(--sb);word-break:keep-all}
.aq-g2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px}.aq-g2.s{grid-template-columns:minmax(0,1fr)}
.jf .aq-fx{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:15px;padding:15px 12px;border-radius:14px;border-top:0}.jf .aq-fx:hover{background:var(--sf)}.aq-fx>i{font-style:normal;flex:none;width:32px;height:32px;line-height:32px;text-align:center;border-radius:10px;background:var(--sf);color:var(--pri);font-weight:780;font-size:16px}.aq-fx .m{flex:1;min-width:0}.aq-fx .m b{display:block;font-size:17.5px;font-weight:780;letter-spacing:-.015em;color:var(--ink2)}.aq-fx .m span{font-size:14.5px;color:var(--sb);word-break:keep-all}.aq-fx em{font-style:normal;font-weight:780;font-size:15.5px;color:var(--bad);white-space:nowrap;min-width:34px;text-align:right}.aq-fx em span{display:block;font-size:13.5px;font-weight:600;color:var(--sb)}
.jf .aq-ph{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:block;width:100%;height:210px;border-radius:16px;overflow:hidden;background:linear-gradient(135deg,hsl(var(--h) 40% 34%),var(--ink2))}.aq-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s}.aq-ph:hover img{transform:scale(1.03)}.aq-ph:after{content:"";position:absolute;inset:0;background:linear-gradient(#0000 40%,#150f2bd9)}.aq-ph .aqpl{position:absolute;z-index:1;left:50%;top:44%;width:62px;height:62px;margin:-31px;border-radius:50%;background:#fffffff0;color:var(--ink2);display:grid;place-items:center}.aq-ph .aqpl svg{width:28px;height:28px;margin-left:3px}.aq-ph .cp{position:absolute;z-index:1;left:20px;right:20px;bottom:15px;color:#f3f0ff;font-size:14.5px;font-weight:650}.aq-ph .cp b{display:block;font-size:20px;font-weight:780;color:#fff;letter-spacing:-.02em}
.aq-ph.sm{height:190px;margin-top:16px}.jf .aq-ph.sm .fbrpb{all:unset;position:absolute;inset:0;z-index:2;cursor:pointer;font-size:0;color:transparent}.aq-ph.sm .fbrpb:focus-visible{outline:3px solid #fff;outline-offset:-5px;border-radius:16px}
.aq-un{display:grid;gap:12px;margin-top:12px}.aq-un .u{border-radius:20px;background:#ffffffa8;box-shadow:0 0 0 1px var(--ln);scroll-margin-top:96px;transition:background .25s}.aq-un .u.on{background:#ffffff66}.jf .aq-uh{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:12px;width:100%;height:58px;padding:0 22px;color:var(--ink2);border-radius:20px}.jf .aq-uh:hover{background:#fff}.jf .aq-uh:focus-visible{outline:2px solid var(--pri);outline-offset:-2px}.aq-uh b{font-size:16.5px;font-weight:750;white-space:nowrap}.aq-uh span{flex:1;min-width:0;font-size:14px;color:var(--sb);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aq-uh svg{flex:none;color:var(--sb);transition:transform .3s}.aq-un .on .aq-uh svg{transform:rotate(180deg)}.aq-un .ub{padding:0 12px}.aq-un .on .ub{padding:2px 12px 12px}.aq-un .ub>:last-child{margin-bottom:0}
.jf.aq .pgrid1.one,.jf.aq .pgrid3.one{grid-template-columns:minmax(0,1fr)}.jf.aq section[hidden]{display:none}.jf.aq section:not(.jdp section){border-radius:20px!important;background:#fffffff5!important;border-color:var(--ln)!important;box-shadow:none}
.aq-v2{display:grid;grid-template-columns:minmax(0,min(calc(90vh + 28px),1100px)) minmax(340px,1fr);gap:14px;align-items:start}.aq-rp{padding:14px!important;position:relative}.aq-why{display:none;padding:4px 8px 10px;min-height:44px}.aq-why b{display:block;font-size:18px;font-weight:780;line-height:1.3}.aq-why span{font-size:14px;color:var(--sb);word-break:keep-all}
.aq-tk{position:relative;height:42px;margin:8px 14px 0}.aq-tk .ln{position:absolute;left:0;right:0;top:17px;height:8px;border-radius:9px;background:var(--ln);overflow:hidden}.aq-tk .ln i{display:block;height:100%;width:0;background:var(--pri);border-radius:9px}.jf .aq-tk button{all:unset;cursor:pointer;position:absolute;top:9px;width:24px;height:24px;margin-left:-12px;line-height:24px;text-align:center;border-radius:50%;background:#bf6570;color:#fff;font-size:12.5px;font-weight:780;box-shadow:0 0 0 2.5px #fff;transition:transform .2s}.jf .aq-tk button.on,.jf .aq-tk button:hover{transform:scale(1.22);z-index:2;background:var(--ink2)}
.aq-sw{padding:20px 14px!important}.aq-sw h3{padding:0 10px}.aq-sl{position:relative;max-height:calc(90vh - 10px);overflow-y:auto;scrollbar-width:thin}.jf .aq-sc{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:11px;padding:11px 10px;border-radius:14px}.jf .aq-sc:hover{background:var(--sf)}.jf .aq-sc.on{background:var(--sf);box-shadow:inset 0 0 0 1.5px hsl(var(--h) 40% 80%)}.aq-sc>i{font-style:normal;flex:none;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:#bf6570;color:#fff;font-size:12.5px;font-weight:780}.aq-sc time{font-weight:780;font-size:15px;min-width:40px;font-variant-numeric:tabular-nums}.aq-sc .m{flex:1;min-width:0}.aq-sc .m b{display:block;font-size:15.5px;font-weight:750;line-height:1.35;color:var(--ink2);word-break:keep-all}.aq-sc .m span{font-size:14px;color:var(--sb);word-break:keep-all}.aq-sc .m u{display:block;text-decoration:none;font-size:13.5px;line-height:1.4;color:var(--sb)}
.aq-sc em{font-style:normal;font-size:12.5px;font-weight:780;box-sizing:border-box;height:24px;line-height:24px;padding:1px 9px 0;border-radius:8px;white-space:nowrap;background:hsl(var(--h) 26% 94%);color:hsl(var(--h) 14% 38%)}.aq-sc em.r{background:#f8eaec;color:#9c3f4c}.aq-sc em.a{background:#f8f0e1;color:#805a24}
.aq-sp{display:grid;grid-template-columns:minmax(330px,430px) minmax(0,1fr);padding:0!important;overflow:hidden}.aq-sp .li{border-right:1px solid var(--ln);padding:10px 0 14px}.aq-sp .f{display:flex;gap:20px;padding:0 22px;border-bottom:1px solid var(--ln);margin-bottom:6px}.jf .aq-sp .f button{all:unset;cursor:pointer;height:46px;line-height:46px;font-size:15.5px;font-weight:750;color:var(--sb);white-space:nowrap}.aq-sp .f b{font-weight:780}.jf .aq-sp .f button[aria-selected=true]{color:var(--ink2);box-shadow:inset 0 -3px 0 var(--ink2)}
.jf .aq-sp .it{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:center;gap:13px;padding:13px 22px}.jf .aq-sp .it:hover{background:hsl(var(--h) 44% 97%)}.jf .aq-sp .it.on{background:var(--sf);box-shadow:inset 4px 0 0 var(--pri)}.it .no,.it .ck{flex:none;width:28px;height:28px;border-radius:9px}.it .no{line-height:28px;text-align:center;background:hsl(var(--h) 26% 94%);color:hsl(var(--h) 14% 38%);font-weight:780;font-size:14px}.it .ck{background:#1f9d63;display:grid;place-items:center}.it .ck svg{width:18px;height:18px;display:block}.it .m{flex:1;min-width:0}.it .m b{display:block;font-size:16.5px;font-weight:750;line-height:1.35;color:var(--ink2);word-break:keep-all}.it .m span{font-size:14px;color:var(--sb);word-break:keep-all}.it.d .m b{color:#8d87a3}.it em{font-style:normal;font-weight:780;font-size:15px;color:var(--bad);white-space:nowrap}
.aq .aqdt{padding:26px 30px;min-width:0}.aq .aqdt h2,.aq-ex h2{margin:0;font-size:26px;font-weight:800;letter-spacing:-.03em;color:var(--ink2);word-break:keep-all}.aq .sub{margin:4px 0 0;font-size:15.5px;color:var(--sb);word-break:keep-all}.aq .how{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:20px}.aq h4{margin:0 0 8px;font-size:14.5px;font-weight:800;color:var(--sb)}.aq .how p,.aq-ex p:not(.sub){margin:0 0 8px;font-size:16px;font-weight:620;line-height:1.55;color:var(--ink2);word-break:keep-all}.aq .ft{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-top:18px}.aq .ft>span:last-child{margin-left:auto}.aq-ex .ft>span:last-child{margin-left:0}
.jf .fb3d.aq-b{background:var(--pri);box-shadow:none;color:#fff;height:40px;line-height:40px}.jf .fb3d.aq-b:hover{background:hsl(var(--h) 30% 32%)}
.aq-mx .sc{overflow-x:auto;scrollbar-width:thin;margin:0 -6px}.aq-mx table{border-collapse:separate!important;border-spacing:4px!important;width:100%;font-size:14px}.aq-mx table td,.aq-mx table th{border:0;padding:0 4px}.aq-mx thead th{font-size:13px;font-weight:700;color:var(--sb);padding:2px;white-space:nowrap;text-align:center}.aq-mx thead .me{color:var(--pri);font-weight:780}.aq-mx tbody th,.aq-mx tfoot th{position:sticky;left:0;z-index:1;background:#fff;text-align:left;white-space:nowrap;width:150px;padding:0 10px 0 6px}.jf .aq-mx tbody th button{all:unset;cursor:pointer;font-size:16px;font-weight:750;color:var(--ink2);height:40px;line-height:40px}.aq-mx tbody tr{cursor:pointer}.aq-mx tbody tr.on th button{color:var(--pri)}.aq-mx tbody td{height:40px;min-width:40px;text-align:center;border-radius:9px;font-size:14px;font-weight:800;padding:0 4px;white-space:nowrap}.aq-mx .nr tbody td{min-width:30px}.aq-mx td.co{background:#dcefe4;color:#2b6549}.aq-mx td.cx{background:#f5dcdf;color:#8f3845}.aq-mx td.cp{background:#f8ecd4;color:#76531f}.aq-mx td.cz{background:hsl(var(--h) 26% 97%);color:hsl(var(--h) 12% 70%)}.aq-mx td.me{box-shadow:inset 0 0 0 2px hsl(var(--h) 40% 53%/.45)}.aq-mx tr:hover td:not(.r){filter:brightness(.97)}.aq-mx .r{width:74px;text-align:right!important;font-size:17px!important;padding-right:6px!important;color:var(--ink2)}.aq-mx thead .r{font-size:13px!important;color:var(--sb)}.aq-mx tfoot th{font-size:13.5px;font-weight:650;color:var(--sb)}.aq-mx tfoot td{font-size:13px;font-weight:700;color:var(--sb);text-align:center;white-space:nowrap}
.jf .aq-b.al{margin:12px 0 0 2px;background:var(--sf);box-shadow:none;height:40px;line-height:40px}
.aq-ex{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:26px;margin-top:14px;align-items:start}.aq-ex h4{margin-top:4px}.aq-ex .sub+h4{margin-top:16px}.aq-exb{display:flex;flex-wrap:wrap;gap:8px}.jf .aq-ex .fbrpb{all:unset;box-sizing:border-box;cursor:pointer;height:36px;line-height:36px;padding:0 13px;border-radius:11px;background:var(--sf);color:var(--pri);font-size:14px;font-weight:780;white-space:nowrap}.jf .aq-ex .fbrpb:hover{background:var(--ln)}.aqwb{display:flex;align-items:center;gap:12px;margin-bottom:9px}.aqwb .aq-nm{min-width:104px}.aqwb .br{flex:1;height:10px;border-radius:9px;background:hsl(var(--h) 26% 94%);overflow:hidden}.aqwb .br i{display:block;height:100%;border-radius:9px;background:#bf6570}.aqwb b{font-size:14.5px;white-space:nowrap;min-width:32px;text-align:right}
@media(max-width:1500px){.aq-hd{flex-wrap:wrap}.aq-sum{order:5;flex:1 0 auto;margin:0;justify-content:space-between}.aq-r{margin-left:auto}.aq-try{order:6}}
@media(min-width:1101px) and (max-width:1530px){.aq-g3>:nth-child(3):last-child{grid-column:1/-1}}
@media(max-width:1180px){.jf .aq-g2.fl{grid-template-columns:minmax(0,1fr)}.jf.aq .mvds{grid-template-columns:minmax(0,1fr)!important}.aq-v2{grid-template-columns:minmax(0,1fr)}.aq-why:not([hidden]){display:block}.aq-sc .m u{display:none}.aq-sl{max-height:none}.aq-sp{grid-template-columns:300px minmax(0,1fr)}.jf.aq:not(.jfh),.cmp:has(>.jfh.aq){grid-template-columns:184px minmax(0,1fr);gap:0 14px}.jf .aq-nav .h{padding:0 4px}.jf .aq-nav .t{margin-left:14px;width:calc(100% - 14px)}}
@media(max-width:900px){.jf.aq:not(.jfh),.cmp:has(>.jfh.aq){grid-template-columns:minmax(0,1fr);padding-bottom:84px}.jf.aq>*,.cmp:has(>.jfh.aq)>*,.jf.aq>.aq-top{grid-column:1}.aq>.aq-nav.aq-nav{display:none}.aq-try{flex:1 0 100%}.aq-try u{text-align:left}.aq-try>div{flex:1}.jf .aq-try button{flex:1 0 12px;max-width:44px}.aq-g2{grid-template-columns:minmax(0,1fr)}.aq .how{grid-template-columns:minmax(0,1fr);gap:14px}
.jf .aq-ph2{display:flex;gap:4px;margin:0 0 12px;overflow-x:auto;scrollbar-width:none}.aq-ph2::-webkit-scrollbar{display:none}.jf .aq-ph2 button{all:unset;box-sizing:border-box;cursor:pointer;height:40px;line-height:40px;padding:0 16px;border-radius:13px;font-size:15.5px;font-weight:620;color:var(--sb);white-space:nowrap}.jf .aq-ph2 button[aria-selected=true]{background:#fff;color:var(--ink2);font-weight:760;box-shadow:inset 0 0 0 1px var(--ln)}
.aq>.aq-bb.aq-bb{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;position:fixed;z-index:60;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));padding:6px;border-radius:22px;background:#fff;box-shadow:0 0 0 1px var(--ln),0 18px 44px -14px hsl(var(--h) 40% 20%/.45)}.jf .aq-bb button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:52px;border-radius:16px;color:var(--sb);font-size:12.5px;font-weight:640;white-space:nowrap}.jf .aq-bb button[aria-selected=true]{background:var(--sf);color:var(--ink2);font-weight:780}.aq-bb button[aria-selected=true] svg{color:var(--ac)}dialog.rv:has(.aq-bb) .rv-up{bottom:124px}}
@media(max-width:759px){.aq-c.aq-nw{grid-template-columns:minmax(0,1fr);gap:0;padding:0}.aq-nw .tx{padding:18px 18px 16px}.aq-nw h2{font-size:26px;margin-top:12px}.aq-nw p{font-size:15px}.aq-nw .bt{margin-top:14px}.jf .aq-nw .bt .pr{display:none}.jf .aq-nw .cam{min-height:176px;order:0}.aq-nw .tk>b{padding:0 13px;font-size:13.5px}.aq-nw .run{font-size:14px}.aq-fl .bg i,.aq-fl .bg .g{display:none}.aq-fl.nb .fr{padding-top:4px}.aq-fl .bg{inset:0 58px 24px 40px}.jf .aq-fl .rw{grid-template-columns:40px minmax(0,1fr) 58px}.aq-fl .ax{left:40px;right:58px}.aq-fl .rw>b,.aq-fl .hp{font-size:14px}.aq-fl .tr s{font-size:12.5px;margin-left:13px}.aq-fl .tr s.l{margin:0 13px 0 0}.aq-vs s{font-size:13px}.aq-vs em{min-width:72px;max-width:96px;font-size:13.5px}.jf.aq .jbody{overflow-x:clip}.jf.aq section:has(>table){overflow-x:auto}.aq-c{padding:16px;border-radius:18px}.aq-top{padding:14px 16px;border-radius:20px;margin-bottom:10px}.aq-tl h2{font-size:23px}.aq-tl p{font-size:13px}.aq-tl p>span:last-child,.aq-tl p>i:last-of-type{display:none}.aq-try u{display:none}.aq-hd{gap:10px}.aq-try>div,.jf .aq-try button{height:32px}.aq-tl{flex:1}.aq-r .aq-b>span{display:none}.jf .aq-r .aq-b{width:42px;padding:0}.jf .aq-r .jrf.on{width:auto;padding:0 12px}.aq-sum{gap:6px;flex:1 0 100%}.aq-sum b{font-size:16.5px}.aq-sum div{font-size:12px;letter-spacing:-.03em}.aq-sb{gap:18px;margin:0 2px 12px}.aq-hp{height:130px}.jf .aq-uh{padding:0 16px;height:54px}.aq-uh span{display:none}.aq-uh b{flex:1}.aq-un .on .ub{padding:0 6px 8px}
.aq-fx .aq-nm{display:none}.jf .aq-fx{padding:12px 4px;gap:12px}.aq-fx .m b{font-size:16px}.jf .aq-ph{height:180px}
.aq-rp{padding:8px!important}.aq-why b{font-size:16px}.aq-tk{margin:6px 12px 0}.aq-sp{grid-template-columns:minmax(0,1fr)}.aq-sp .li{border:0}.aq-sp .f{padding:0 16px;gap:16px}.jf .aq-sp .it{padding:12px 16px}.aq .aqdt.in{padding:4px 16px 18px;background:var(--sf)}.aq .aqdt.in h2,.aq .aqdt.in>.sub{display:none}.aq .how p{font-size:15px}.aq-mx tbody th,.aq-mx tfoot th{width:auto;padding:0 6px 0 2px;max-width:112px}.jf .aq-mx tbody th button{font-size:13.5px;max-width:106px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}.aq-mx tbody td{min-width:36px;font-size:12.5px}.aq-mx .r{font-size:14px!important}.aq-mn{width:min(280px,82vw);max-height:calc(100vh - 345px)}.aq-ex{gap:16px}}
@media(prefers-reduced-motion:no-preference){.aq-hp polyline,.aq-hp polygon{animation:aqd .9s cubic-bezier(.2,.8,.2,1) both}@keyframes aqd{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}}
dialog.rv.aqui .rv-t2 .tabs [data-t=logs]{order:1}dialog.rv.aqui .rv-t2 .tabs [data-t=board]{order:2}dialog.rv.aqui .rv-t2 .tabs [data-t=dash]:not([aria-pressed=true]){display:none!important}dialog.rv.aqui .rv-t2 .tabs [data-t=dash]{order:3}dialog.rv.aqui .rv-t2 .tabs [data-t=set]{order:4}`;
  // 공격대 창 위쪽 탭: 「우리 공대 · 내 기록 · 전략게시판 · 설정」 (대시보드는 「오늘 어땠나요?」 안쪽과 공대 카드 화면에서)
  function top(dlg) { if (!dlg) return; css(); dlg.classList.add('aqui'); const q = dlg.querySelector('[data-t="squad"]'), t = '우리 공대'; if (q && q.textContent !== t) q.textContent = t; const h = dlg.querySelector('.rv-hd>h2'); if (h) h.textContent = t; }
  window.JamAsk = { at, nav, num, name, cur: () => cur, auto: (S, k) => autoOpen(S, k, x => go(S, x)), ppt: S => pptGo(S), dash, use, start, hold, fix, head, bindHead, view, bind, has: S => !!V[S.tab], cmpHtml, cmpBind, top, _mechs: mechs };
})();
