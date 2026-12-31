/* 「검색」의 아이템 화면 → 그 아이템이 나오는 우리 화면들 → data/wiki/pg.json (wiki.js 가 읽음)
 *
 *   node tools/page-build.js      (다른 화면의 자료를 거꾸로 묶기만 · 새로 받는 것 없음 · data 가 바뀌면 다시 돌림 · wiki-build 가 끝날 때도 같이 돌림)
 *
 *   { v, L:[[권한, 화면, JamHub.open 옵션, 이름, 덧붙임]…], i:{ 아이템: [L 번호…] } }
 *   덧붙임에 「외 n…」 이 붙은 것은 그 화면 안에 같은 것이 더 있다는 뜻 (열면 첫째 것)
 */
'use strict';
const fs = require('fs'), path = require('path'), DATA = path.join(__dirname, '..', 'data');
exports.write = () => {
  const J = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')), und = l => { let p = 0; return l.map(v => (p += v)); };
  const A = J('find/a.json'), Bf = J('find/b.json'), NM = new Map(); [A.it, Bf.it].forEach(T => { const n = T.k.split('|'); und(T.i).forEach((i, k) => NM.has(i) || NM.set(i, n[k])); });
  const L = [], LI = new Map(), I = {}, link = (...a) => { const k = JSON.stringify(a); if (!LI.has(k)) { LI.set(k, L.length); L.push(a); } return LI.get(k); };
  const add = (i, ...a) => { i = +i; if (!i) return; const l = I[i] = I[i] || [], k = link(...a); if (!l.includes(k)) l.push(k); };
  // 같은 화면의 여러 자리(직업 · 지도 · 해역): 하나로 묶고 「첫째 외 n」
  const group = (M, perm, k, opt, ko, unit) => M.forEach((s, i) => { const l = [...s]; add(i, perm, k, opt(l[0]), ko, l[0][1] + (l.length > 1 ? ` 외 ${l.length - 1}${unit}` : '')); });
  const gm = () => { const m = new Map(), s = new Set(); return { m, at(i, v) { i = +i; const k = i + '|' + v[0]; if (!i || s.has(k)) return; s.add(k); (m.get(i) || m.set(i, []).get(i)).push(v); } }; };
  const ids = (o, f) => { if (Array.isArray(o)) o.forEach(v => ids(v, f)); else if (o && typeof o === 'object') { if (typeof o.id === 'number' && o.ko != null) f(o.id); Object.values(o).forEach(v => ids(v, f)); } };

  // 퀘스트: 고대무기 · 전설도구 · 절 무기 · 잡룩 · 우호부족
  { const D = J('quest/relic.json'), g = gm(); D.series.forEach(s => ids(s.stages, i => g.at(i, [s.key, s.ko]))); group(g.m, 'quest.relic', 'quest', v => ({ tab: 'relic', ser: v[0] }), '고대무기', '가지'); }
  { const D = J('quest/tool.json'), g = gm(); D.series.forEach(s => { const q = new Set(), go = i => { if (q.has(i)) return; q.add(i); g.at(i, [s.key, s.ko]); const m = D.M[i]; if (m) ids(m.src, go); }; ids(s.stages, go); s.stages.forEach(t => Object.values(t.jm || {}).forEach(l => l.forEach(x => go(x[0])))); }); group(g.m, 'quest.tool', 'quest', v => ({ tab: 'tool', ser: v[0] }), '전설도구', '가지'); }
  { const D = J('quest/ult.json'); D.ult.forEach(u => { [...u.items.map(x => x.id), u.token && u.token.id].forEach(i => add(i, 'quest.ult', 'quest', { tab: 'ult', ult: u.key }, '절 무기', u.ko)); }); }
  { const D = J('quest/jobgear.json'), g = gm(); D.jobs.forEach(j => Object.values(j.exp).forEach(l => l.forEach(s => (s.tiers || []).forEach(t => (t.pcs || []).forEach(p => g.at(p.id, [j.ab, j.ko])))))); group(g.m, 'quest.jobgear', 'quest', v => ({ tab: 'jobgear', job: v[0] }), '잡룩', '개 직업'); }
  { const D = J('tribe/tribe.json'), g = gm(), n = new Map(A.tr.map(t => [t[0], t[1].split(':')[0]])); D.T.forEach(t => { const v = [t.id, n.get(t.id) || t.n]; g.at(t.cur && t.cur.id, v); (t.rw || []).forEach(r => g.at(r.i, v)); }); group(g.m, 'quest.tribe', 'quest', v => ({ tab: 'tribe', tribe: v[0] }), '우호부족', '개 부족'); }
  // 특수필드: 마물이 주는 것 · 쓰는 곳 · 상자
  { const D = J('field/eureka.json'), g = gm(); D.zones.forEach((z, k) => z.nms.forEach(n => (n.drops || []).forEach(d => d.id && g.at(d.id, [n.fate, n.ko, k])))); group(g.m, 'field.eureka', 'field', v => ({ tab: 'eureka', z: v[2], fate: v[0] }), '에우레카', '마리');
    D.items.forEach(x => { if (!g.m.has(+x.itemId)) add(x.itemId, 'field.eureka', 'field', { tab: 'eureka' }, '에우레카', ''); }); }
  { const D = J('field/bozja.json'), f = i => add(i, 'field.bz', 'field', { tab: 'bz' }, '보즈야', ''); D.frags.forEach(x => f(x.id)); const w = o => { if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') { if (typeof o.id === 'number' && o.n && o.ic) f(o.id); else Object.values(o).forEach(w); } }; w(D.shops); w(D.gear); }
  { const D = J('field/cres.json'), f = i => add(i, 'field.cr', 'field', { tab: 'cr' }, '초승달 섬', ''), w = o => { if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') { if (typeof o.id === 'number' && o.n && o.ic) f(o.id); else Object.values(o).forEach(w); } }; w(D.shops); w(D.gear); }
  { const D = J('field/boxes.json'), N = { eu: ['field.eureka', 'eureka'], bz: ['field.bz', 'bz'], cr: ['field.cr', 'cr'] }; for (const k in D.b) { if (!N[k]) throw new Error('모르는 상자 ' + k); const g = gm(); D.b[k].forEach(b => b.L.forEach(x => g.at(x[0], [b.k, b.n]))); group(g.m, N[k][0], 'field', () => ({ tab: N[k][1], box: 1 }), '상자 확률', '개'); } }
  // 수첩: 도감 · 카드
  for (const [k, f, t] of [['m', 'mount', '탈것'], ['c', 'minion', '꼬마 친구'], ['o', 'orch', '악보']]) J(`coll/${f}.json`).E.forEach(e => e[4] && add(e[4][0], 'book.coll', 'book', { tab: 'coll', t: k, id: e[0] }, '수집 도감', t));
  { const by = new Map(J('card/card.json').cards.map(c => [c[1], c[0]])); NM.forEach((n, i) => { const m = /^카드: (.+)$/.exec(n); if (m && by.has(m[1])) add(i, 'book.card', 'book', { tab: 'card', id: by.get(m[1]) }, '카드첩', ''); }); }
  // 채집: 직감 · 먼바다 · 크리스탈 · 암흑물질
  { const D = J('gather/fishintu.json'); for (const i in D.f) add(i, 'gath.intu', 'gath', { tab: 'intu', fish: +i }, '직감 낚시', ''); const g = gm(), fn = new Map(J('gather/fish.json').fish.map(f => [f.id, f.ko])); for (const i in D.f) D.f[i].pr.forEach(p => { if (!D.f[p.id]) g.at(p.id, [+i, fn.get(+i)]); }); group(g.m, 'gath.intu', 'gath', v => ({ tab: 'intu', fish: v[0] }), '직감 낚시', '마리'); }
  { const D = J('gather/ocean.json'); [...Object.keys(D.F), ...Object.values(D.F).map(f => f.b)].forEach(i => add(i, 'gath.ocean', 'gath', { tab: 'ocean' }, '먼바다 낚시', '')); }
  { const D = J('gather/crystal.json'); [...Object.keys(D.reduce), ...Object.keys(D.cry).filter(i => i > 7)].forEach(i => add(i, 'gath.crystal', 'gath', { tab: 'crystal' }, '크리스탈 루트', '')); add(J('gather/darkmatter.json').item.id, 'gath.dmc', 'gath', { tab: 'dmc' }, '암흑물질', ''); }
  // 직업 BiS · 잠수함 · 기타
  { const D = J('gear/bis.json'), g = gm(), jn = new Map(A.J); for (const j in D.s) D.s[j].forEach(s => { for (const k in s.it || {}) g.at(s.it[k] && s.it[k].i, [j, jn.get(j) || j]); }); group(g.m, 'gear', 'gear', v => ({ tab: 'bis', job: v[0] }), 'BiS', '개 직업'); }
  { const D = J('sub-drops.json'), M = {}, n = new Map(A.su.map(s => [s[0], s[1]])); for (const p in D.pts) D.pts[p].forEach(x => (M[x[0]] = M[x[0]] || []).push([x[1], +p])); for (const i in M) { if (i < 20) continue; const l = M[i].sort((a, b) => b[0] - a[0]); add(i, 'sub.route', 'sub', { tab: 'sea', pt: l[0][1] }, '잠수함 해역', (n.get(l[0][1]) || '') + (l.length > 1 ? ` 외 ${l.length - 1}곳` : '')); } }
  { const D = J('sub-make.json'); new Set([...D.P.flatMap(p => [p[0], ...Object.keys(p[5]).map(Number)]), ...Object.keys(D.I).map(Number)]).forEach(i => { if (i > 19) add(i, 'sub', 'sub', { tab: 'make' }, '잠수함 제작', ''); }); }
  { const D = J('tmap/extra.json').rw, g = gm(); A.tm.forEach(t => add(t[0], 'tmap', 'etc', { tab: 'tmap', map: t[0] }, '보물지도', '')); A.tm.forEach(t => D[t[0]] && (D[t[0]].r || []).forEach(i => g.at(i, [t[0], t[1]]))); group(g.m, 'tmap', 'etc', v => ({ tab: 'tmap', map: v[0] }), '보물지도', '가지'); }
  for (let i = 8157; i <= 8163; i++) add(i, 'etc.dye', 'etc', { tab: 'dye' }, '초코보 염색', ''); // 깃털 색 과일 7종
  for (const i in I) if (!NM.has(+i)) delete I[i];
  const t = JSON.stringify({ v: 1, L, i: I }); fs.writeFileSync(path.join(DATA, 'wiki', 'pg.json'), t); console.log('이어지는 화면이 있는 아이템', Object.keys(I).length, '· 갈 곳', L.length, '· 크기', Buffer.byteLength(t));
};
if (require.main === module) exports.write();
