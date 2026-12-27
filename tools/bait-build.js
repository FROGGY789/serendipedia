/* 「검색」에서 미끼를 열면 나오는 「이 미끼로 잡는 물고기」 → data/wiki/bait.json (wiki.js 가 읽음)
 *
 *   node tools/bait-build.js            (data/gather/fish · fishbait · ocean 을 거꾸로 묶기만 · 새로 받는 것 없음 · wiki-build 가 끝날 때도 같이 돌림)
 *
 *   { v, S:[낚시터…], b:{ 미끼: [물고기, 레벨, S, 낚이는 곳 수, 이어 낚을 물고기 | 0, …(다섯 개씩)] } }
 *     미끼 = 처음 끼우는 미끼 + 생미끼로 다시 던지는 물고기 · 레벨 0 = 먼바다 낚시
 *     이어 낚을 물고기: 그 미끼로 바로는 안 물고, 먼저 낚아서 생미끼로 써야 하는 물고기 (마지막에 던지는 것)
 *   바로 잡는 것 = 그 낚시터에서 권하는 미끼이거나, 낚은 기록에서 그 미끼로 1% 이상 · 기록이 30번 넘는 것만
 */
'use strict';
const fs = require('fs'), path = require('path'), DATA = path.join(__dirname, '..', 'data');
exports.write = () => {
  const J = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')), FI = J('gather/fish.json'), BT = J('gather/fishbait.json').s, OC = J('gather/ocean.json');
  const B = {}, S = [], SI = new Map(), si = n => { if (!SI.has(n)) { SI.set(n, S.length); S.push(n); } return SI.get(n); };
  const add = (b, f, lv, spot, via, w) => { const m = B[b] = B[b] || new Map(), o = m.get(f) || m.set(f, { lv, s: new Map(), via: 0 }).get(f); if (!via && o.via) { o.via = 0; o.s.clear(); } if (via && !o.via && o.s.size) return; if (via) o.via = via; o.s.set(spot, Math.max(o.s.get(spot) || 0, w)); };
  const LV = new Map(FI.fish.map(f => [f.id, f.lv]));
  FI.fish.forEach(f => (f.s || []).forEach(s => { const n = (FI.spots[s.s] || {}).ko; if (!n) return; (s.b || []).forEach(c => c.forEach((b, i) => add(b, f.id, f.lv, n, i === c.length - 1 ? 0 : c[c.length - 1], 1000))); }));
  for (const s in BT) { const sp = FI.spots[s]; if (!sp) continue; for (const b in BT[s]) { const [n, l] = BT[s][b]; if (n < 30) continue; l.forEach(([f, p]) => { if (p >= 1 && LV.has(f) && sp.f.includes(f) && +b !== f) add(b, f, LV.get(f), sp.ko, 0, p); }); } }
  for (const f in OC.F) { const o = OC.F[f]; new Set([o.b, ...Object.keys(o.bb || {}).map(Number)]).forEach(b => { if (b) add(b, +f, 0, '먼바다 낚시', 0, b === o.b ? 1000 : 1); }); }
  const b = {}; let n = 0;
  Object.keys(B).map(Number).sort((x, y) => x - y).forEach(i => { b[i] = [...B[i]].sort((x, y) => !x[1].lv - !y[1].lv || !!x[1].via - !!y[1].via || x[1].lv - y[1].lv || x[0] - y[0]).flatMap(([f, o]) => { n++; const s = [...o.s].sort((x, y) => y[1] - x[1])[0][0]; return [f, o.lv, si(s), o.s.size, o.via]; }); });
  const t = JSON.stringify({ v: 1, S, b }); fs.writeFileSync(path.join(DATA, 'wiki', 'bait.json'), t); console.log('미끼', Object.keys(b).length, '· 물고기 줄', n, '· 크기', Buffer.byteLength(t));
};
if (require.main === module) exports.write();
