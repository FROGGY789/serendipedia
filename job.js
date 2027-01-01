/* job.js — 직업 > 🎓 직업 가이드 (시안 A 딜사이클 타임라인 + 시안 C 원그래프·스킬 카드)
 *   JamJob.mount(el, { job, onJob }) / JamJob.unmount() — gear.js 의 「직업 가이드」 탭 안에서 처음 누를 때만 받음
 *     job = 장비 탭에서 고른 직업(있으면 그 직업으로 엶) · onJob(직업) = 가이드에서 직업을 바꾸면 장비 탭에도 알려 줌 (BiS · 계산표 · 비교가 같은 직업)
 *   데이터: data/job/skills.json (한섭 게임 데이터 · tools/job-build.py) · data/job/guide.json (직업 이해 · 딜사이클 글)
 *   고른 직업 · 탭은 이 브라우저에만 기억 (읽기 전용 화면이라 계정 저장 없음)
 */
(function () {
  'use strict';
  const V = '20270122l';
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const JOBS = [
    ['t', '방어', [['PLD', '나이트'], ['WAR', '전사'], ['DRK', '암흑기사'], ['GNB', '건브레이커']]],
    ['m', '근거리', [['MNK', '몽크'], ['DRG', '용기사'], ['NIN', '닌자'], ['SAM', '사무라이'], ['RPR', '리퍼'], ['VPR', '바이퍼']]],
    ['r', '원거리', [['BRD', '음유시인'], ['MCH', '기공사'], ['DNC', '무도가']]],
    ['c', '마법', [['BLM', '흑마도사'], ['SMN', '소환사'], ['RDM', '적마도사'], ['PCT', '픽토맨서']]],
    ['h', '회복', [['WHM', '백마도사'], ['SCH', '학자'], ['AST', '점성술사'], ['SGE', '현자']]]
  ]; // 아이콘 순서: 방어 → 근거리 → 원거리 → 마법 → 회복
  const JN = {}; const JR = {}; JOBS.forEach(([r, , L]) => L.forEach(([a, n]) => { JN[a] = n; JR[a] = r; }));
  const TABS = [['lec', '학개론'], ['about', '직업 이해'], ['cycle', '딜사이클'], ['skill', '스킬 설명'], ['miss', '자주 하는 실수']];
  const LEC = ['PLD', 'WAR', 'DRK', 'GNB', 'MNK', 'SMN', 'RDM', 'PCT', 'WHM', 'SCH', 'AST', 'SGE', 'BRD', 'MCH', 'DNC', 'BLM', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR']; // 「○○학개론」이 있는 직업 (job-lec.js · data/job/lec)
  const LVS = ['50', '60', '70', '80', '90', '100'];
  const STAR = [['easy', '난이도'], ['move', '이동'], ['burst', '폭딜'], ['util', '보조']];
  // 난이도: 데이터는 「쉬움」 별(많을수록 쉬움) → 화면은 많을수록 어려움으로 뒤집어 보여 줌
  const starN = (g, k) => { const v = g.stars[k] || 0; return k === 'easy' ? (v ? 6 - v : 0) : v; };
  const RING = ['#5b6cf0', '#9a6bf0', '#2fae7a', '#e3a21a', '#e0607e', '#2a9fd4', '#8a8698'];
  const LS = 'jamkeon.job';
  let host = null, root = null, SK = null, GD = null, dP = null, onJob = null, S = { j: 'WHM', tab: 'about', lv: '100', pot: true, sl: '전체', open: {} };
  try { Object.assign(S, JSON.parse(localStorage.getItem(LS) || '{}'), { open: {} }); } catch (e) {}
  if (!JN[S.j]) S.j = 'WHM';
  if (!LVS.includes(S.lv)) S.lv = '100';
  const mk = (s, o) => window.JamLink ? window.JamLink.mask(s, o) : o || s; // 링크로 와서 잠깐 고른 직업 · 레벨은 저장에 안 남김 (link.js)
  const keep = () => { try { localStorage.setItem(LS, JSON.stringify(mk(S, { j: S.j, tab: S.tab, lv: S.lv, pot: S.pot, sl: S.sl }))); } catch (e) {} };

  function data() {
    const g = f => fetch(`./data/job/${f}.json?v=${V}`).then(r => r.ok ? r.json() : null).catch(() => null);
    return dP || (dP = Promise.all([g('skills'), g('guide')]).then(([a, b]) => { SK = a; GD = b; if (!a) dP = null; return a; }));
  }
  const skills = j => (SK && SK.a[j]) || [];
  const byName = j => { const m = {}; ((SK && SK.r) || []).concat((SK && SK.x && SK.x[j]) || [], skills(j)).forEach(a => { m[a.n] = a; }); return m; };
  const G = j => (GD && GD.j && GD.j[j]) || null;

  // 「기술」 → 밑줄 + 마우스 올리면 아이콘·설명 (말풍선)
  function tipify(t, M) {
    return esc(t).replace(/「([^」]+)」/g, (all, n) => {
      const a = M[n]; if (!a) return `<b class="kw">${n}</b>`;
      return `<span class="kw sk" tabindex="0">${n}<span class="tip" role="tooltip"><img src="${ICO(a.ic)}" alt="" loading="lazy"><span><b>${esc(a.n)}</b><small>${a.k === 'g' ? 'GCD' : '능력 기술'} · Lv ${a.lv}</small><em>${esc(short(a.d))}</em></span></span></span>`;
    });
  }
  const short = d => { const s = String(d || '').split('\n')[0]; return s.length > 80 ? s.slice(0, 78) + '…' : s; };
  // 딜사이클의 작은 그림: 손을 대면(폰은 누르면) 짧은 설명. 말풍선은 하나만 만들어 옮겨 쓴다
  const gist = d => String(d || '').split('\n').map(x => x.trim()).filter(Boolean).filter((x, i) => !i || /^(위력|추가 효과|지속시간|발동 조건|소비)/.test(x)).slice(0, 4);
  const ogc = (a, n) => a ? `<button type="button" class="ic o og" data-og="${esc(n)}" aria-label="${esc(a.n)}"><img src="${ICO(a.ic)}" alt="" loading="lazy"></button>` : '<span class="ic o ph"></span>';
  const rcOf = (a, lv) => (a.rl || []).reduce((r, x) => lv >= x[0] ? x[1] : r, a.r); // 레벨이 오르면 짧아지는 재사용 시간
  let ogT = null, ogB = null;
  function ogHide() { if (ogT) ogT.remove(); ogT = ogB = null; }
  function ogShow(b) {
    if (b === ogB) return; ogHide(); const n = b.dataset.og, a = n === '탕약' ? { n: '탕약', d: '30초 동안 힘 · 민첩 같은 주능력치가 올라요.\n재사용 대기가 길어서 버프가 겹치는 때에 맞춰 먹어요.' } : byName(S.j)[n]; if (!a) return;
    const L = n === '탕약' ? a.d.split('\n') : gist(a.d).filter((x, i) => !i || +S.lv >= 100 || !/위력/.test(x)), t = document.createElement('div'); t.className = 'ogt'; t.setAttribute('role', 'tooltip');
    t.innerHTML = `<b>${esc(a.n)}</b>${a.r ? `<small>재사용 ${rcOf(a, +S.lv)}초</small>` : ''}${L.map(x => `<p>${esc(x)}</p>`).join('')}`; root.appendChild(t);
    const R = root.getBoundingClientRect(), q = b.getBoundingClientRect(), k = R.width / root.offsetWidth || 1, w = t.offsetWidth, h = t.offsetHeight, mx = (q.left + q.width / 2 - R.left) / k;
    const x = Math.max(4, Math.min(root.offsetWidth - w - 4, mx - w / 2)), up = q.top - h * k - 16 > 0;
    t.style.cssText = `left:${x}px;top:${up ? (q.top - R.top) / k - h - 9 : (q.bottom - R.top) / k + 9}px;--ax:${mx - x}px`; t.classList.add(up ? 'up' : 'dn'); ogT = t; ogB = b;
  }
  const ogOn = e => { const b = e.target.closest && e.target.closest('[data-og]'); if (b) ogShow(b); else if (ogB) ogHide(); };
  const icon = (a, cls) => a ? `<img class="${cls || 'ic'}" src="${ICO(a.ic)}" alt="${esc(a.n)}" title="${esc(a.n)}" loading="lazy" width="40" height="40">` : `<span class="${cls || 'ic'} ph"></span>`;

  // 원그래프: 딜사이클(한 바퀴)에서 버튼 몇 번 누르는지 세어 비율로
  function ringData(g, M) {
    const loop = g && g.loop && g.loop.seq; if (!loop || !loop.length) return null;
    const c = {}; let gcd = 0, og = 0;
    loop.forEach(([x, os]) => { gcd++; c[x] = (c[x] || 0) + 1; og += (os || []).length; });
    const L = Object.entries(c).sort((a, b) => b[1] - a[1]); const top = L.slice(0, 4); const rest = L.slice(4).reduce((s, x) => s + x[1], 0);
    const seg = top.map(([n, v]) => [n, v]); if (rest) seg.push(['그 밖의 GCD', rest]);
    if (og) seg.push(['능력 기술', og]);
    const tot = gcd + og; return { seg: seg.map(([n, v]) => [n, v, v / tot]), gcd, og, len: g.loop.len || 0 };
  }
  function ringHtml(R) {
    if (!R) return `<div class="ring empty"><div><b>준비 중</b></div></div>`;
    let acc = 0; const st = R.seg.map(([, , p], i) => { const a = acc; acc += p; return `${RING[i % RING.length]} ${(a * 100).toFixed(2)}% ${(acc * 100).toFixed(2)}%`; }).join(',');
    return `<div class="ringw"><div class="ring" style="background:conic-gradient(${st})"><div><b>${R.len ? (R.len >= 120 ? '2분' : '1분') + ' 동안' : '한 바퀴'}</b><small>버튼 ${R.gcd + R.og}번</small></div></div>
      <ul class="lg">${R.seg.map(([n, v, p], i) => `<li><i style="background:${RING[i % RING.length]}"></i><span class="nw">${esc(n)}</span><b>${Math.round(p * 100)}%</b></li>`).join('')}</ul></div>`;
  }

  function picker() {
    return `<div class="pk" role="tablist" aria-label="직업 고르기">${JOBS.map(([r, t, L]) => `<div class="pg"><span class="pgt nw">${t}</span><div class="pgi">${L.map(([a, n]) =>
      `<button type="button" class="jb r-${r}${S.j === a ? ' on' : ''}" data-jj="${a}" aria-pressed="${S.j === a}" aria-label="${n}" title="${n}"><img src="./assets/jobs/r/${a}.png" alt="" width="34" height="34"></button>`).join('')}</div></div>`).join('')}</div>`;
  }
  function hero(g, M) {
    const st = g && g.stars ? STAR.map(([k, t]) => `<span class="pill s-${k}">${t} ${'★'.repeat(starN(g, k))}<i>${'★'.repeat(Math.max(0, 5 - starN(g, k)))}</i></span>`).join('') : '';
    return `<section class="card hero"><div class="hl">${ringHtml(ringData(g, M))}</div>
      <div class="hr"><div class="ht"><img src="./assets/jobs/r/${S.j}.png" alt="" width="44" height="44"><h2 class="nw">${JN[S.j]}</h2><span class="pill rl r-${JR[S.j]}">${JOBS.find(x => x[0] === JR[S.j])[1]}</span></div>
      <p class="one">${g ? tipify(g.one || '', M) : '직업 설명을 준비하고 있어요. 아래 스킬 설명은 지금 볼 수 있어요.'}</p><div class="st">${st}</div></div></section>`;
  }
  const tabs = () => `<div class="seg" role="tablist">${TABS.filter(t => t[0] !== 'lec' || LEC.includes(S.j)).map(([k, t]) => `<button type="button" data-jt="${k}" class="${S.tab === k ? 'on' : ''}" aria-pressed="${S.tab === k}">${k === 'lec' ? JN[S.j] + t : t}</button>`).join('')}</div>`;

  function aboutV(g, M) {
    if (!g) return `<section class="card pad"><p class="mut">이 직업의 설명은 곧 채워집니다.</p></section>`;
    const steps = (g.loop && g.loop.steps) || [];
    const ga = (g.gauge || []).map(x => `<div class="gc"><h4 class="nw">${esc(x.n)}</h4><p>${tipify(x.d, M)}</p></div>`).join('');
    const sk = (g.skills || []).map(x => { const a = M[x.n]; return `<div class="kc">${icon(a, 'ic')}<div><b class="nw">${esc(x.n)}</b><p>${tipify(x.why || '', M)}</p>${x.when ? `<span class="wh">🕒 ${tipify(x.when, M)}</span>` : ''}</div></div>`; }).join('');
    return `<div class="sum1">
      ${steps.length ? `<section class="card pad wide"><h3>🔁 기본 반복 · 이것만 해도 기본은 해요</h3><ol class="stp">${steps.map(x => `<li><span>${tipify(String(x).replace(/^\s*\d+\s*단계\s*[:：]\s*/, '').replace(/^\s*\d+[.)]\s*/, ''), M)}</span></li>`).join('')}</ol></section>` : ''}
      <section class="card pad"><h3>🧭 이 직업은</h3>${(g.about || []).map(p => `<p class="pp">${tipify(p, M)}</p>`).join('')}</section>
      ${g.two_min ? `<section class="card pad"><h3>⏱️ 2분마다</h3><p class="pp">${tipify(g.two_min, M)}</p></section>` : ''}
      ${ga ? `<section class="card pad wide"><h3>📊 게이지 · 자원</h3><div class="gg">${ga}</div></section>` : ''}
      ${sk ? `<section class="card pad wide"><h3>🎯 꼭 알아야 할 기술 <small class="mut">${(g.skills || []).length}개 · 무엇 · 언제</small></h3><div class="kg">${sk}</div></section>` : ''}
      ${(g.mistakes || []).length ? `<section class="card pad wide"><h3>⚠️ 흔한 실수</h3><ul class="ms">${g.mistakes.slice(0, 3).map(x => `<li>${tipify(x, M)}</li>`).join('')}</ul>${g.mistakes.length > 3 ? '<p class="mut sm">나머지는 「자주 하는 실수」 탭에 있어요.</p>' : ''}</section>` : ''}
    </div>`;
  }
  // 2분 강화 구간: 재사용 60초 이상 + 「증가」 하는 능력 기술이 처음 나온 칸부터 GCD 8칸(약 20초)
  function burstAt(seq, M) {
    const i = seq.findIndex(([, os]) => (os || []).some(o => { const a = M[o]; return a && a.r >= 60 && /증가/.test(a.d || ''); }));
    return i < 0 ? null : [i, Math.min(seq.length - 1, i + 7)];
  }
  const POT = '<button type="button" class="ic o pt" data-og="탕약" aria-label="탕약"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v5l-5 9a3 3 0 0 0 2.6 4.5h8.8A3 3 0 0 0 19 17l-5-9V3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.4 15h9.2l1.5 2.8a1.7 1.7 0 0 1-1.5 2.5H7.4a1.7 1.7 0 0 1-1.5-2.5z" fill="currentColor"/></svg></button>';
  // 한 줄 시간표: 큰 그림 = GCD, 그 오른쪽 위 작은 그림 = 사이에 끼우는 능력 기술. pt = 탕약을 먹는 칸(-1 = 전투 시작 전) · 없으면 안 그림
  const PN = 12; // 탕약 30초 ÷ GCD 2.5초
  function lane(seq, M, pt) {
    if (!seq || !seq.length) return '';
    const B = burstAt(seq, M), P = pt != null, z = P ? Math.min(seq.length - 1, pt + PN) : -2;
    const cell = (i, top, big, nm, no, c) => `<div class="c${c}"><div class="ow" style="--n:${(top.match(/class="ic/g) || []).length}">${top}</div>${big}<b class="n nw">${nm}</b><small class="k nw">${no}</small></div>`;
    const pre = P && pt < 0 ? cell(-1, '', POT.replace('ic o pt', 'ic g pt'), '탕약', '시작 전', ' p p0 pre') : '';
    return `<div class="ln${seq.some(([x]) => x.length > 6) ? ' wd' : ''}">${pre}${seq.map(([x, os], i) => cell(i, (P && i === pt ? POT : '') + (os || []).map(o => ogc(M[o], o)).join(''), icon(M[x], 'ic g'), esc(x), i + 1 + '번째',
      (P && i >= pt && i <= z ? ' p' + (i === pt ? ' p0' : '') + (i === z ? ' p1' : '') : '') + (B && i >= B[0] && i <= B[1] ? ' bu' : ''))).join('')}</div>`;
  }
  const CY = (g, lv) => lv === '100' ? { no: g.opener && g.opener.no, op: g.opener && g.opener.seq && g.opener.seq.length ? g.opener : null, loop: g.loop && g.loop.seq && g.loop.seq.length ? g.loop : null } : (g.rot && g.rot[lv]) || {}; // 레벨별 순서 { op: { seq, p, pre }, loop: { seq, len }, no: '오프너가 따로 없는 까닭' }
  function cycleV(g, M) {
    if (!g) return `<section class="card pad"><p class="mut">딜사이클은 곧 채워집니다.</p></section>`;
    const t = CY(g, S.lv), full = S.lv === '100', op = t.op, lp = t.loop, tip = full ? [] : (g.lv && g.lv[S.lv]) || [], can = op && op.p != null;
    const ul = (L, c) => L && L.length ? `<ul class="${c || 'pre'}">${L.map(x => `<li>${tipify(x, M)}</li>`).join('')}</ul>` : '';
    const B = op && burstAt(op.seq, M);
    return `<div class="cyb"><div class="seg">${LVS.map(l => `<button type="button" data-jl="${l}" class="${S.lv === l ? 'on' : ''}" aria-pressed="${S.lv === l}">Lv ${l}</button>`).join('')}</div>
      ${can ? `<button type="button" class="psw${S.pot ? ' on' : ''}" data-jp="1" role="switch" aria-checked="${!!S.pot}"><i></i><span class="nw">탕약 먹기</span></button>` : ''}</div>
      <section class="card pad"><h3>오프너</h3>${op ? `${lane(op.seq, M, can && S.pot ? op.p : null)}
        <div class="lgd"><span><i class="g"></i>큰 그림 = 기본 기술(GCD)</span><span><i class="o"></i>작은 그림 = 사이에 끼우는 능력 기술</span>${can && S.pot ? '<span><i class="p"></i>탕약 효과 30초</span>' : ''}${B ? '<span><i class="b"></i>강화가 켜진 시간</span>' : ''}</div>${ul((op.pre || []).filter(x => S.pot || !/탕약/.test(x)), 'pre top')}${can && S.pot && op.pi ? '<p class="mut sm">탕약 자리는 100레벨 오프너를 기준으로 표시했어요.</p>' : ''}` : `<p class="mut">${esc(t.no || '이 레벨의 오프너는 아직 확인하지 못했어요.')}</p>`}</section>
      <section class="card pad"><h3>기본 콤보${lp && lp.len ? `<small class="mut">${lp.len >= 120 ? '2분' : lp.len >= 55 ? '1분' : lp.len + '초'} 한 바퀴</small>` : ''}</h3>${lp ? lane(lp.seq, M) + ul(lp.pre, 'pre top') : '<p class="mut">이 레벨의 순서는 아직 확인하지 못했어요.</p>'}</section>
      ${tip.length ? `<section class="card pad"><h3>레벨 ${S.lv} 요령</h3>${ul(tip, 'pr')}</section>` : ''}
      ${full && (g.prio || []).length ? `<section class="card pad"><h3>평소 우선순위 (위에서부터)</h3><ol class="pr">${g.prio.map(x => `<li>${tipify(x, M)}</li>`).join('')}</ol></section>` : ''}
      ${(g.move || []).length && full ? `<section class="card pad"><h3>움직일 때</h3>${ul(g.move)}</section>` : ''}`;
  }
  const SLV = ['전체', '1~50', '51~70', '71~90', '91~100'];
  const inLv = (lv, b) => { if (b === '전체') return true; const [a, z] = b.split('~').map(Number); return lv >= a && lv <= z; };
  function skillV() {
    const A = skills(S.j).filter(a => inLv(a.lv, S.sl)); const T = ((SK && SK.t[S.j]) || []).filter(a => inLv(a.lv, S.sl));
    const card = (a, tr) => { const id = (tr ? 't' : 'a') + a.i, op = !!S.open[id];
      return `<div class="sk2${op ? ' op' : ''}"><button type="button" class="skh" data-jo="${id}" aria-expanded="${op}">${icon(a, 'ic')}<span class="skn"><b class="nw">${esc(a.n)}</b><small class="nw">Lv ${a.lv}${tr ? '' : ' · ' + (a.c ? a.c + '초 시전' : '즉시') + (a.k === 'o' || a.r > 2.5 ? ' · 재사용 ' + rcOf(a, 100) + '초' : '') + (a.ch > 1 ? ' · ' + a.ch + '회 충전' : '')}</small></span><span class="pill k-${tr ? 't' : a.k}">${tr ? '특성' : a.k === 'g' ? 'GCD' : '능력'}</span></button>
        <div class="skd"><div><p>${esc(a.d).replace(/\n/g, '<br>')}</p></div></div></div>`; };
    return `<div class="lvp">${SLV.map(b => `<button type="button" data-js="${b}" class="pill b${S.sl === b ? ' on' : ''}" aria-pressed="${S.sl === b}">${b === '전체' ? '전체' : 'Lv ' + b}</button>`).join('')}</div>
      <section class="card pad"><h3>기술 <small class="mut">${A.length}개 · 설명은 레벨 100 기준</small></h3><div class="sg">${A.map(a => card(a)).join('') || '<p class="mut">이 구간에 새로 배우는 기술이 없어요.</p>'}</div></section>
      ${T.length ? `<section class="card pad"><h3>특성 <small class="mut">${T.length}개</small></h3><div class="sg">${T.map(a => card(a, 1)).join('')}</div></section>` : ''}`;
  }
  function missV(g, M) {
    const L = (g && g.mistakes) || [];
    return `<section class="card pad"><h3>자주 하는 실수와 고치는 법</h3>${L.length ? `<ul class="ms">${L.map(x => `<li>${tipify(x, M)}</li>`).join('')}</ul>` : '<p class="mut">곧 채워집니다.</p>'}</section>`;
  }
  // 「○○학개론」 (job-lec.js · 처음 누를 때만 받음)
  let lecP = null; const lecD = {};
  const lecJs = () => window.JamJobLec ? Promise.resolve() : lecP || (lecP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './job-lec.js?v=' + V; s.onload = ok; s.onerror = () => { lecP = null; s.remove(); no(); }; document.head.appendChild(s); }));
  function lecV() {
    const j = S.j, d = lecD[j];
    if (d && d.lec) return window.JamJobLec.list(j, d, JN[j]);
    if (d === undefined) { lecD[j] = null; lecJs().then(() => window.JamJobLec.load(j)).catch(() => null).then(x => { lecD[j] = x || 0; if (root && S.j === j && S.tab === 'lec') draw(); }); }
    if (d === 0) delete lecD[j];
    return `<section class="card pad"><p class="mut">${d === 0 ? '강의를 불러오지 못했어요. 탭을 다시 눌러 주세요.' : '강의를 불러오는 중…'}</p></section>`;
  }
  const lecOpen = n => window.JamJobLec.open(S.j, n, { nm: JN[S.j], M: byName(S.j), G: G(S.j), back: to => { if (!root) return; if (to) { S.tab = to; keep(); } draw(); } });
  function draw() {
    if (!root) return;
    if (!SK) { root.innerHTML = `<div class="card pad"><p class="mut">${dP ? '불러오는 중…' : '불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'}</p></div>`; return; }
    const g = G(S.j), M = byName(S.j);
    if (S.tab === 'lec' && !LEC.includes(S.j)) S.tab = 'about';
    const body = S.tab === 'lec' ? lecV() : S.tab === 'about' ? aboutV(g, M) : S.tab === 'cycle' ? cycleV(g, M) : S.tab === 'skill' ? skillV() : missV(g, M);
    const y = window.scrollY; ogHide();
    root.innerHTML = picker() + hero(g, M) + tabs() + `<div class="body">${body}</div>`;
    if (window.JamGearSlide) window.JamGearSlide(root);
    window.scrollTo(0, y);
  }
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !root || !root.contains(b)) return;
    if (b.dataset.jj) { S.j = b.dataset.jj; S.open = {}; keep(); draw(); if (onJob) try { onJob(S.j); } catch (er) {} return; }
    if (b.dataset.jt) { S.tab = b.dataset.jt; keep(); draw(); return; }
    if (b.dataset.jc) { lecOpen(+b.dataset.jc); return; }
    if (b.dataset.jl) { S.lv = b.dataset.jl; keep(); draw(); return; }
    if (b.dataset.jp) { S.pot = !S.pot; keep(); draw(); return; }
    if (b.dataset.js) { S.sl = b.dataset.js; keep(); draw(); return; }
    if (b.dataset.jo) { // 펼침은 다시 그리지 않고 부드럽게
      const id = b.dataset.jo, w = b.parentNode, op = !w.classList.contains('op');
      S.open[id] = op; w.classList.toggle('op', op); b.setAttribute('aria-expanded', op);
    }
  }
  function mount(el, o) {
    o = o || {}; onJob = typeof o.onJob === 'function' ? o.onJob : null;
    { const q = window.JamOpenAt; if (q && q.ln && q.k === 'gear' && q.job && q.job === o.job) window.JamLink.hold(S, { j: o.job }); }
    if (o.job && JN[o.job] && o.job !== S.j) { S.j = o.job; S.open = {}; keep(); }
    // 직업 페이지(.jgr)의 같은 이름 class 와 섞이지 않게 그림자 영역 안에 그림
    host = el; host.innerHTML = '<div class="jjb-host"></div>';
    const sh = host.firstChild.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>:host{display:block}${CSS}</style><div class="jjb"></div>`;
    root = sh.lastChild; root.addEventListener('click', onClick); ['pointerover', 'focusin', 'click'].forEach(k => root.addEventListener(k, ogOn)); root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') ogHide(); });
    draw(); data().then(() => { draw(); openAt(); });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'gear' || (o.tab || 'guide') !== 'guide' || !root || !SK) return; window.JamOpenAt = null; if (o.ln && o.job && JN[o.job]) window.JamLink.hold(S, { j: o.job });
    if (o.job && JN[o.job] && o.job !== S.j) { S.j = o.job; S.open = {}; if (onJob) try { onJob(S.j); } catch (e) {} }
    const id = o.skill ? (o.trait ? 't' : 'a') + o.skill : ''; if (id) { S.tab = 'skill'; S.sl = '전체'; S.open[id] = true; } else S.tab = TABS.some(t => t[0] === o.sub) ? o.sub : 'about';
    keep(); draw(); if (id) setTimeout(() => { const b = root && root.querySelector(`[data-jo="${id}"]`); if (b) window.JamHub.flash(b.parentNode); }, 80);
  }
  addEventListener('jam:openat', openAt);
  function unmount() { if (root) root.removeEventListener('click', onClick); if (host) host.innerHTML = ''; host = root = onJob = null; }

  const P = 'height:22px;line-height:22px;padding:1px 10px 0;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;white-space:nowrap;font-size:12px;font-weight:750';
  const CSS = `
.jjb{font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--card:#ffffffd0;--bd:#fff;--pill:#f1eff8;--pillt:#4b4760;--pri:#6d4fe0;--th:#faf9fd;color:var(--ink);word-break:keep-all}
@media(prefers-color-scheme:dark){.jjb{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--bd:#34313f;--pill:#2a2734;--pillt:#c9c5d8;--th:#23212d}}
.jjb .nw{white-space:nowrap;word-break:keep-all}
.jjb{position:relative}:where(.jjb button.ic){all:unset;box-sizing:border-box;cursor:help}.jjb .ln button.og img{display:block;width:100%;height:100%;border-radius:inherit}.jjb .ln button.ic.o:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jjb .ogt{position:absolute;z-index:40;width:max-content;max-width:min(300px,calc(100% - 8px));box-sizing:border-box;padding:11px 14px;border-radius:14px;background:#fffffff2;color:#221d3d;border:1px solid #fff;box-shadow:0 14px 34px -12px #2a2a6a99;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);pointer-events:none;font-size:13px;line-height:1.5;animation:ogt .16s ease-out}
.jjb .ogt b{font-size:14px;font-weight:800;white-space:nowrap}.jjb .ogt small{margin-left:8px;font-size:12px;color:#6b6585;white-space:nowrap}.jjb .ogt p{margin:3px 0 0}
.jjb .ogt::after{content:"";position:absolute;left:var(--ax);width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg)}.jjb .ogt.up::after{bottom:-5px}.jjb .ogt.dn::after{top:-5px}
@keyframes ogt{from{opacity:0;transform:translateY(4px)}}@media(prefers-reduced-motion:reduce){.jjb .ogt{animation:none}}
@media(prefers-color-scheme:dark){.jjb .ogt{background:#2a2734f2;color:#eceaf3;border-color:#3a3646}.jjb .ogt small{color:#a09cb0}}
.jjb .tmp{display:flex;align-items:center;gap:8px;margin:0 0 12px;font-size:13px;color:var(--sub)}.jjb .pill.tg{background:#fff1d6;color:#9a6b00;flex:none}
@media(prefers-color-scheme:dark){.jjb .pill.tg{background:#3a3016;color:#ffd56b}}
.jjb .card{background:var(--card);border:1px solid var(--bd);border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);margin-bottom:14px}
.jjb .pad{padding:20px 22px}
.jjb h3{margin:0 0 12px;font-size:17px;font-weight:800}.jjb h3 small{font-size:12.5px;font-weight:600;margin-left:6px}
.jjb .mut{color:var(--sub)}.jjb .sm{font-size:12.5px;margin:10px 0 0}
.jjb .pill{${P};background:var(--pill);color:var(--pillt)}
.jjb .pill.b{all:unset;${P};height:30px;line-height:30px;padding:1.5px 14px 0;font-size:13px;background:var(--pill);color:var(--pillt);cursor:pointer;transition:background .25s,color .25s}
@media(min-resolution:1.9dppx){.jjb .pill.b{padding-top:.25px}}.jjb .pill.b.on{background:var(--ink);color:#fff}
@media(prefers-color-scheme:dark){.jjb .pill.b.on{color:#1a1825}}
.jjb .pk{display:flex;flex-wrap:wrap;gap:10px 18px;margin:0 0 14px}
.jjb .pg{display:flex;align-items:center;gap:8px}.jjb .pgt{font-size:12px;font-weight:800;color:var(--sub)}
.jjb .pgi{display:flex;gap:4px}
.jjb .jb{all:unset;width:44px;height:44px;border-radius:14px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;background:var(--card);border:1px solid var(--bd);box-shadow:0 8px 20px -16px #2a2a6a;transition:transform .2s,box-shadow .2s,background .2s}
.jjb .jb img{width:34px;height:34px;object-fit:contain}
.jjb .jb:hover{transform:translateY(-2px)}
.jjb .jb.on{box-shadow:0 0 0 2.5px var(--rc),0 10px 24px -14px var(--rc)}
.jjb .r-t{--rc:#3d6fe0}.jjb .r-h{--rc:#1fa463}.jjb .r-m,.jjb .r-r,.jjb .r-c{--rc:#d4495a}
.jjb .hero{display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center;padding:20px 24px}
.jjb .ringw{display:flex;align-items:center;gap:16px}
.jjb .ring{width:170px;height:170px;border-radius:50%;display:grid;place-items:center;flex:none;background:var(--pill)}
.jjb .ring>div{width:112px;height:112px;border-radius:50%;background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
@media(prefers-color-scheme:dark){.jjb .ring>div{background:#1f1d28}}
.jjb .ring b{font-size:16px;font-weight:900}.jjb .ring small{font-size:12px;color:var(--sub);font-weight:650}
.jjb .lg{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;font-size:13px}
.jjb .lg li{display:flex;align-items:center;gap:7px}.jjb .lg i{width:10px;height:10px;border-radius:3px;flex:none}.jjb .lg b{margin-left:auto;padding-left:10px;font-variant-numeric:tabular-nums}
.jjb .ht{display:flex;align-items:center;gap:10px;margin-bottom:8px}.jjb .ht h2{margin:0;font-size:24px;font-weight:900}
.jjb .pill.rl{background:var(--rc);color:#fff}
.jjb .one{margin:0 0 10px;font-size:15px;line-height:1.7}
.jjb .st{display:flex;flex-wrap:wrap;gap:6px}.jjb .st .pill i{font-style:normal;opacity:.25}
.jjb .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid var(--bd);margin:0 0 14px}
@media(prefers-color-scheme:dark){.jjb .seg{background:#1f1d2880}}
.jjb .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:34px;box-sizing:border-box;padding:0 16px;border-radius:999px;font-size:13.5px;font-weight:650;color:var(--pillt);cursor:pointer;white-space:nowrap;flex:none;transition:background .25s,color .25s}
.jjb .seg button.on{background:var(--ink);color:#fff}
@media(prefers-color-scheme:dark){.jjb .seg button.on{color:#1a1825}}
.jjb .pp{margin:0 0 10px;font-size:14.5px;line-height:1.8}
.jjb .gg{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}
.jjb .gc{background:var(--th);border-radius:14px;padding:12px 14px}.jjb .gc h4{margin:0 0 4px;font-size:14px}.jjb .gc p{margin:0;font-size:13px;line-height:1.65}
.jjb .lvp{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.jjb .seg,.jjb .lvp,.jjb .pk{position:relative}.jjb .sld{position:absolute;left:0;top:0;z-index:0;pointer-events:none;background:var(--ink);transition:transform .28s cubic-bezier(.3,.9,.35,1),width .28s cubic-bezier(.3,.9,.35,1),height .28s,box-shadow .28s}
.jjb .seg:has(>.sld) button,.jjb .lvp:has(>.sld) button,.jjb .pk:has(>.sld) .jb{position:relative;z-index:1}.jjb .seg>.sld~button.on.on,.jjb .lvp>.sld~button.on.on{background:transparent;box-shadow:none}
.jjb .pk>.sld{background:transparent;box-shadow:0 0 0 2.5px var(--rc),0 10px 24px -14px var(--rc)}.jjb .pk>.sld~.pg .jb.on{box-shadow:0 8px 20px -16px #2a2a6a}.jjb .pk>.sld~.pg .jb.on:hover{transform:none}
.jjb .sld-go{animation:jjbSl .28s ease}.jjb .jb.sld-go{animation:none}@keyframes jjbSl{from{color:var(--pillt)}}@media(prefers-reduced-motion:reduce){.jjb .sld{transition:none}.jjb .sld-go{animation:none}}
.jjb .cyb{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;margin:0 0 14px}.jjb .cyb .seg{margin:0}
.jjb .psw{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:9px;height:42px;line-height:42px;padding:.5px 16px 0 10px;border-radius:999px;background:var(--pill);color:var(--pillt);font-size:14px;font-weight:800;cursor:pointer;transition:background .25s,color .25s}
.jjb .psw i{position:relative;width:42px;height:24px;border-radius:99px;background:#b9b4c9;transition:background .25s;flex:none}.jjb .psw i::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .25s cubic-bezier(.3,.9,.35,1)}
.jjb .psw.on{background:var(--pb);color:var(--pt)}.jjb .psw.on i{background:#e8801f}.jjb .psw.on i::after{transform:translateX(18px)}.jjb .psw:focus-visible{box-shadow:0 0 0 2.5px var(--pri)}
.jjb{--pb:#ffe9cf;--pt:#8a3f00}@media(prefers-color-scheme:dark){.jjb{--pb:#43301c;--pt:#ffc58a}}
.jjb .ln{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));row-gap:14px;overflow-x:clip}
.jjb .ln .c{position:relative;z-index:0;min-width:0;padding:6px 0 8px 8px}.jjb .ln .ow{display:flex;gap:4px;height:38px;padding-left:max(0px,min(58px,calc(100% - var(--n)*38px)))}
.jjb .ln .ow:has(>:nth-child(3)){gap:2px}.jjb .ln .ow:has(>:nth-child(3)) .ic.o{width:32px;height:32px}.jjb .ln .ic.g{position:relative;z-index:1;display:flex;width:62px;height:62px;border-radius:14px;box-shadow:0 8px 16px -8px #2a1f5566}.jjb .ln .ic.o{position:relative;z-index:1;width:34px;height:34px;border-radius:9px}
.jjb .ln .c::before{content:"";position:absolute;left:70px;right:-8px;top:74px;height:3px;background:var(--line)}.jjb .ln .c:last-child::before{display:none}
.jjb .ln .n{display:block;margin-top:8px;font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis}.jjb .ln .k{display:block;font-size:11.5px;color:var(--sub)}
.jjb .ln .p{background:var(--pb)}.jjb .ln .p0{border-radius:16px 0 0 16px}.jjb .ln .p1{border-radius:0 16px 16px 0}.jjb .ln .p0.p1{border-radius:16px}.jjb .ln .p0:not(.pre){background:none}.jjb .ln .p0:not(.pre)::after{content:"";position:absolute;z-index:-1;left:66px;right:0;top:0;bottom:0;background:var(--pb);border-radius:14px 0 0 14px}
.jjb .ln .p::before{background:#e8801f55}.jjb .ln .pt{align-items:center;justify-content:center;display:inline-flex;background:#e8801f!important;color:#fff}.jjb .ln .pt svg{width:62%;height:62%}
.jjb .ln .bu .k::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:#8b6cf0}
.jjb .pre.top{margin-top:12px}
.jjb .ic{width:40px;height:40px;border-radius:9px;flex:none;object-fit:cover;background:var(--pill)}
.jjb .ic.o{width:32px;height:32px;border-radius:8px}
.jjb .pr,.jjb .pre,.jjb .ms{margin:0;padding-left:22px;font-size:14.5px;line-height:1.8}.jjb .pr li,.jjb .pre li,.jjb .ms li{margin:3px 0}
.jjb .kw{font-weight:750}
.jjb .sk{position:relative;text-decoration:underline dotted 1.5px;text-underline-offset:3px;cursor:help;outline:none}
.jjb .sk .tip{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translate(-50%,4px);display:flex;gap:10px;width:max-content;max-width:300px;padding:10px 12px;border-radius:14px;background:#ffffffee;color:#221d3d;border:1px solid #fff;box-shadow:0 14px 30px -14px #2a2a6a;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;z-index:30;font-weight:500;text-align:left;line-height:1.5}
@media(prefers-color-scheme:dark){.jjb .sk .tip{background:#2a2734ee;color:#eceaf3;border-color:#3a3646}}
.jjb .sk:hover .tip,.jjb .sk:focus .tip{opacity:1;transform:translate(-50%,0)}
.jjb .sk .tip img{width:36px;height:36px;border-radius:8px;flex:none}.jjb .sk .tip b{display:block;font-size:13.5px}.jjb .sk .tip small{display:block;font-size:11.5px;color:#8a85a0}.jjb .sk .tip em{display:block;font-style:normal;font-size:12.5px;margin-top:2px;white-space:normal}
.jjb .sg{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:8px;align-items:start}
.jjb .sk2{background:var(--th);border-radius:14px;overflow:hidden}
.jjb .skh{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer}
.jjb .skn{display:flex;flex-direction:column;min-width:0;flex:1}.jjb .skn b{font-size:14px}.jjb .skn small{font-size:11.5px;color:var(--sub);overflow:hidden;text-overflow:ellipsis}
.jjb .k-g{background:#e7ecff;color:#3d55c9}.jjb .k-o{background:#fff1d6;color:#9a6b00}.jjb .k-t{background:#e6f6ee;color:#137a4c}
@media(prefers-color-scheme:dark){.jjb .k-g{background:#232c4d;color:#9db0ff}.jjb .k-o{background:#3a3016;color:#ffd56b}.jjb .k-t{background:#173a28;color:#6fd3a0}}
.jjb .skd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}.jjb .sk2.op .skd{grid-template-rows:1fr}
.jjb .skd>div{overflow:hidden}.jjb .skd p{margin:0;padding:0 14px 12px 62px;font-size:13px;line-height:1.7;color:var(--pillt)}
.jjb .sum1{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.jjb .sum1 .wide{grid-column:1/-1}
.jjb .stp{list-style:none;margin:0;padding:0;display:grid;gap:8px;counter-reset:st}
.jjb .stp li{display:flex;gap:12px;align-items:flex-start;background:var(--th);border-radius:14px;padding:10px 14px;font-size:14.5px;line-height:1.7;counter-increment:st}
.jjb .stp li::before{content:counter(st);flex:none;width:26px;height:26px;margin-top:1px;border-radius:50%;background:var(--pri);color:#fff;font-size:13px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
.jjb .kg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.jjb .kc{display:flex;gap:10px;background:var(--th);border-radius:14px;padding:12px}.jjb .kc b{font-size:14px}.jjb .kc p{margin:3px 0 6px;font-size:13px;line-height:1.6}
.jjb .kc .wh{display:block;font-size:12.5px;line-height:1.55;background:#efeaff;color:#4a33b8;border-radius:10px;padding:6.25px 9px 5.75px}
@media(prefers-color-scheme:dark){.jjb .kc .wh{background:#2b2550;color:#c9bcff}}
.jjb .lgd{display:flex;flex-wrap:wrap;gap:8px 16px;margin-top:12px;font-size:12.5px;color:var(--sub)}.jjb .lgd span{display:inline-flex;align-items:center;gap:6px}
.jjb .lch{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}.jjb .lch h3{margin:0}.jjb .lcp{margin:4px 0 14px}.jjb .lcs{all:unset;box-sizing:border-box;cursor:pointer;height:38px;line-height:38px;padding:0 20px;border-radius:999px;background:var(--ink);color:#fff;font-weight:800;font-size:14.5px;white-space:nowrap}@media(prefers-color-scheme:dark){.jjb .lcs{color:#1a1825}}.jjb .lcs:focus-visible,.jjb .lcc:focus-visible{box-shadow:0 0 0 2.5px var(--pri)}
.jjb .lcg{display:grid;gap:10px}.jjb .lcc{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:18px;background:var(--th);border:1px solid var(--line);transition:transform .18s,border-color .18s}.jjb .lcc:hover{transform:translateY(-2px);border-color:var(--pri)}.jjb .lcn{flex:none;width:40px;height:40px;line-height:40px;text-align:center;border-radius:13px;background:#6d4fe01f;color:var(--pri);font-weight:900;font-size:18px;font-variant-numeric:tabular-nums}.jjb .lct{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.jjb .lct b{font-size:17px;letter-spacing:-.02em}.jjb .lct small{font-size:13.5px;color:var(--sub);font-weight:600}.jjb .lcd{background:#3fbf8626;color:#1f8a5b}@media(prefers-color-scheme:dark){.jjb .lcn{color:#b9a8ff}.jjb .lcd{color:#7fe0b3}}
.jjb .lgd i{width:14px;height:14px;border-radius:4px;background:#5b6cf0}.jjb .lgd i.o{width:11px;height:11px;background:#9a6bf0}.jjb .lgd i.b{height:3px;background:#8b6cf0}.jjb .lgd i.p{background:var(--pb);box-shadow:inset 0 0 0 1.5px #e8801f}
@media(max-width:760px){.jjb .ln{grid-template-columns:repeat(auto-fill,minmax(78px,1fr));row-gap:10px}.jjb .ln .c{padding-left:4px}.jjb .ln .ow{padding-left:max(0px,min(42px,calc(100% - var(--n)*28px)));height:30px;gap:2px}.jjb .ln.wd{grid-template-columns:repeat(auto-fill,minmax(98px,1fr))}.jjb .ln .ic.g{width:48px;height:48px;border-radius:12px}.jjb .ln .ic.o{width:26px;height:26px;border-radius:7px}.jjb .ln .ow:has(>:nth-child(3)) .ic.o{width:23px;height:23px}.jjb .ln .c::before{left:54px;right:-4px;top:59px}.jjb .ln .p0:not(.pre)::after{left:46px}.jjb .ln .n{font-size:11.5px}.jjb .sum1{grid-template-columns:1fr}.jjb .hero{grid-template-columns:1fr;gap:14px}.jjb .ringw{justify-content:center}.jjb .ring{width:140px;height:140px}.jjb .ring>div{width:92px;height:92px}.jjb .pad{padding:16px}.jjb .skd p{padding-left:14px}.jjb .sk .tip{max-width:240px}}
@media(prefers-reduced-motion:reduce){.jjb *{transition:none!important}}`;
  window.JamJob = { mount, unmount, at: () => root ? [S.j, S.tab] : [] };
})();
