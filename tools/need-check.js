#!/usr/bin/env node
// 공략 하나만 먼저 받아도 다 받았을 때와 똑같은 내용인지 · 그 뒤 나머지를 받아도 바뀌지 않는지 공략마다 견줌
// 사용: node tools/need-check.js [몇 번째 토막/토막 수]   예: node tools/need-check.js 0/4
const { ROOT, LATER, world, run, raids } = require('./need-build.js'), fs = require('fs');
const [part, of] = (process.argv[2] || '0/1').split('/').map(Number);
const g = {}; new Function('window', fs.readFileSync(ROOT + 'notes-need.js', 'utf8'))(g); const N = g.JAM_NEED;
const NOTE = f => /^notes-|^uwu-data$|^cast-ko$|^elfx$/.test(f), js = o => JSON.stringify(o, (k, v) => typeof v === 'function' ? 'F' + v : v);
const mkw = () => { const w = world({ JAM_RAIDS: raids }); w.cur = ''; w.JamLater = { ord: () => LATER.indexOf(w.cur) + 1 }; return w; };
const load = (w, L) => L.filter(NOTE).forEach(f => { w.cur = f; run(w, f); });
// 화면이 쓰는 것 전부: 묶음 · 합친 묶음(all) · 외생기 · 표 · 왜 · KEY POINT · 짧은 글
const dump = (w, id) => { const J = w.JamNotes, s = J.forRaid(id); if (!s) return 'X'; const A = J.all(), M = w.JamMit, P = s.PH.map(p => p.id);
  const o = { s: Object.assign({}, s, { draw: 0 }), all: A.PH.filter(p => P.includes(p.id)), rl: P.map(p => A.RL[p]), ph: P.map(p => M.setOfPhase(p)), ev: M._EV[s.key], k: {} };
  s.PH.forEach(p => { o.k[p.id] = M.phaseHtml ? 0 : 0; p.cards.forEach((c, i) => { const k = p.id + ':' + i; o.k[k] = [J.keyPoint(k), M.fx(k), (c.steps || []).map((_, n) => w.JamEx(c, p.id, i, n)), w.JamPt ? w.JamPt(k, c) : 0, A.RW && A.RW[k], A.SW && A.SW[k], M.mitSteps(k, (c.d.find(x => x && x.seq) || {}).seq, null)]; }); });
  o.gl = A.GL && A.GL.length ? s.GL : 0; return js(o); };
const full = mkw(); load(full, LATER); full.JamMit.refresh(); const want = {}; raids.forEach(r => { want[r.id] = dump(full, r.id); });
let bad = 0, n = 0; const say = (id, t, a, b) => { bad++; let i = 0; while (a[i] === b[i]) i++; console.log(t, id, '…' + a.slice(Math.max(0, i - 60), i + 80), '\n   ↔', b.slice(Math.max(0, i - 60), i + 80)); };
raids.forEach((r, i) => { if (i % of !== part) return; n++; const w = mkw(), m = N.m[r.id], A = [...N.c, ...m[1].split(' ')];
  load(w, A); w.JamMit.refresh([m[0]]); const d = dump(w, r.id); if (d !== want[r.id]) return say(r.id, '먼저 받은 것만으로 다름', d, want[r.id]);
  if (i % 9 < 2) { // 나머지까지 받은 뒤: 전부 그대로인지 (오래 걸려서 아홉에 둘만)
    load(w, LATER.filter(f => !A.includes(f))); w.JamMit.refresh(); raids.forEach(q => { const e = dump(w, q.id); if (e !== want[q.id]) say(r.id + ' 뒤 ' + q.id, '다 받은 뒤 다름', e, want[q.id]); });
    if (w.JamNotes.sets.map(s => s.key).join() !== full.JamNotes.sets.map(s => s.key).join()) say(r.id, '묶음 순서 다름', w.JamNotes.sets.map(s => s.key).join(), full.JamNotes.sets.map(s => s.key).join()); } });
console.log(part, '견줌', n, '다름', bad); process.exit(bad ? 1 : 0);
