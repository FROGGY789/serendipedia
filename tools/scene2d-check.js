// 2D 장면 그림(scene2d.js)의 사람 · 보스 자리가 3D 재생(arena3d.js)과 같은지 대조
// usage: node tools/scene2d-check.js <정답지.json …>   정답지 = node tools/a3d-dump-all.js <out.json> [port]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const D = {}; process.argv.slice(2).forEach(f => Object.assign(D, JSON.parse(fs.readFileSync(f, 'utf8'))));
  const T = {}; Object.entries(D).forEach(([k, d]) => { if (d.pawns) T[k] = { sqi: d.sqi, p: Object.fromEntries(Object.entries(d.pawns).map(([r, v]) => [r, v.pos])), u: (d.units || []).map(u => [u.b, u.upos]) }; });
  const b = await chromium.launch(); const p = await b.newPage(); p.setDefaultTimeout(60000);
  await p.addInitScript(() => sessionStorage.setItem('jamkeon.guest', '1'));
  await p.goto('http://127.0.0.1:8765/'); await p.evaluate(() => window.JamLater && window.JamLater.need()); await p.waitForTimeout(1200); await p.evaluate(() => document.querySelectorAll('.jgate').forEach(x => x.remove())); await p.click('.jh-card[data-go=notes]').catch(() => {}); await p.waitForTimeout(2000);
  if (!await p.evaluate(() => !!window.JamScene)) await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '..', 'scene2d.js'), 'utf8') });
  const r = await p.evaluate(T => { const A = window.JamNotes.all(), bad = [], err = []; let n = 0, np = 0; A.PH.forEach(ph => ph.cards.forEach((c, ci) => { const id = (ph.set || '') + '/' + ph.id + ':' + ci, t = T[id]; if (!t) return; n++; let S; try { S = window.JamScene.state(c.d); for (let k = 0; k <= S.n; k++) window.JamScene.frame(c.d, k); } catch (e) { err.push(id + ' ' + e.message); return; }
    const far = (a, b) => !a || !b || !(Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5); t.sqi.forEach((k, i) => { if (k == null && i) return; k = k || 0; Object.entries(t.p).forEach(([r, P]) => { np++; if (far(S.pawns[r] && S.pawns[r][k], P[i])) bad.push([id, k, r, (S.pawns[r] && S.pawns[r][k] || []).map(Math.round).join(), P[i].map(Math.round).join()]); });
      const UU = S.units, seen = {}; t.u.forEach(([b, P]) => { const nm = String(b), j = seen[nm] = (seen[nm] || 0) + 1, u = UU.filter(x => String(x.o.b != null ? x.o.b : x.o.m) === nm)[j - 1]; if (!u) return; np++; if (far(u.pos[k], P[i])) bad.push([id, k, 'U:' + nm, u.pos[k].map(Math.round).join(), P[i].map(Math.round).join()]); }); }); })); return { n, np, bad, err }; }, T);
  const C = new Set(r.bad.map(x => x[0])); console.log('카드', r.n, '자리', r.np, '어긋난 자리', r.bad.length, '카드', C.size, '오류', r.err.length); r.err.slice(0, 8).forEach(x => console.log(' 오류', x));
  const first = {}; r.bad.forEach(x => { first[x[0]] = first[x[0]] || x; }); Object.values(first).slice(0, 45).forEach(x => console.log(' ', x.join(' | '))); fs.writeFileSync(process.env.OUT || '/dev/null', JSON.stringify(r.bad)); await b.close();
})().catch(e => { console.log(e.message.slice(0, 400)); process.exit(1); });
