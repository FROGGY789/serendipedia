#!/usr/bin/env node
// 공략마다 꼭 필요한 파일 표(notes-need.js)를 만듦 — 공략을 처음 열 때 그 공략 파일부터 받게 (index.html 의 JamLater.one)
// 배포할 때 tools/ver-later.py 가 돌림. 사용: node tools/need-build.js   (검사: node tools/need-check.js)
// 방법: 공략 파일을 순서대로 읽으면서 어느 파일이 어느 묶음(열쇠)을 만들거나 바꾸는지 · 어느 파일이 그 묶음의 「왜?」 글(JamSay)을 넣는지 적음
const fs = require('fs'), vm = require('vm'), path = require('path'), ROOT = path.join(__dirname, '..') + '/';
const LATER = [...fs.readFileSync(ROOT + 'index.html', 'utf8').matchAll(/<script src="\.\/([\w-]+)\.js\?v=\w+" type="text\/later">/g)].map(m => m[1]).filter(f => f !== 'notes-need');
// 공략 틀: 어느 공략을 열든 필요한 것 (notes-mit 은 틀에 넣어도 JamMit.refresh 가 공략마다 따로 정리함)
const CORE = ['uwu-data', 'notes-seq', 'notes-ex', 'notes-ex-more', 'notes-seq-ex', 'notes-hw', 'notes-say-arr', 'notes-more', 'notes-pt-data', 'notes-pt', 'notes-mit', 'elfx', 'cast-ko'];
const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } });
const world = extra => { const ls = { getItem: () => null, setItem() {}, removeItem() {} }; const w = Object.assign({ localStorage: ls, sessionStorage: ls, location: { search: '', hash: '' }, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, createElement: el, head: el(), body: el(), documentElement: el() }, addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0, requestAnimationFrame: () => 0, CustomEvent: function () {}, Event: function () {} }, extra); w.window = w; return vm.createContext(w); };
const CODE = {}, run = (w, f) => (CODE[f] || (CODE[f] = new vm.Script(fs.readFileSync(ROOT + f + '.js', 'utf8'), { filename: f }))).runInContext(w);
const raids = JSON.parse(fs.readFileSync(ROOT + 'raids.json', 'utf8'));
module.exports = { ROOT, LATER, CORE, world, run, raids };
if (require.main === module) {
  const w = world({ JAM_RAIDS: raids, JamLater: {} }), NOTES = LATER.filter(f => /^notes-/.test(f) || f === 'uwu-data'), was = new Map(), by = {}, phOf = {}; let say = new Set(), kit = 0;
  const put = (k, f) => { const L = by[k] = by[k] || []; if (!L.includes(f)) L.push(f); };
  const pend = []; // [파일, 페이즈] — 글이 공략보다 먼저 들어오는 경우까지
  for (const f of NOTES) {
    run(w, f); if (!w.JamNotes) continue;
    w.JamNotes.sets.forEach(s => { if (was.get(s.key) !== s) { was.set(s.key, s); put(s.key, f); } s.PH.forEach(p => { phOf[p.id] = s.key; }); });
    Object.keys(w.JamSay || {}).forEach(k => { if (!say.has(k)) { say.add(k); pend.push([f, k.split(':')[0]]); } });
  }
  pend.forEach(([f, ph]) => { if (phOf[ph]) put(phOf[ph], f); });
  const ord = f => LATER.indexOf(f), m = {}, miss = [];
  // 같은 파일이 쓰는 도구 파일 (보물고 틀)
  const tool = f => /window\.JamVA\b/.test(fs.readFileSync(ROOT + f + '.js', 'utf8')) ? ['notes-vault-kit'] : [];
  raids.forEach(r => { const s = w.JamNotes.forRaid(r.id); if (!s) { miss.push(r.id); return; } const L = [...new Set((by[s.key] || []).flatMap(f => [f, ...tool(f)]))].filter(f => !CORE.includes(f)).sort((a, b) => ord(a) - ord(b)); m[r.id] = [s.key, L.join(' ')]; });
  const D = LATER.filter(f => /^models3d|^arena3d$|^mech-rules$/.test(f)); // 3D: 모델 · 떨어지는 공격 표 · 엔진
  [...CORE, ...D].forEach(f => { if (ord(f) < 0) { console.error('index.html 에 없는 파일', f); process.exit(1); } });
  fs.writeFileSync(ROOT + 'notes-need.js', '/* 공략마다 먼저 받을 파일 · tools/need-build.js 가 만듦 (손으로 고치지 말 것) */\nwindow.JAM_NEED=' + JSON.stringify({ c: CORE, d: D, m }).replace(/\],"/g, '],\n"') + ';\n');
  console.log('공략', Object.keys(m).length, '· 자료 없는 공략', miss.length, miss.slice(0, 5).join(' '));
}
