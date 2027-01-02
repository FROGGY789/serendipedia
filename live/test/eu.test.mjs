/* 에우레카 같이 체크하는 방 시험 — node live/test/eu.test.mjs [http://127.0.0.1:8799]
 * 주소가 없으면 규칙만, 있으면 wrangler dev 로 띄운 서버에 여러 명이 동시에 붙어 봄 (Node 22 의 WebSocket 은 Origin 을 못 넣어서 작은 손님을 직접 씀) */
import fs from 'node:fs'; import net from 'node:net'; import crypto from 'node:crypto';
import { euNew, euOp, euReset, euExt, euNum, euPet, EU_PET, euDue, euName, euCode, EU_NM } from '../src/eu.js';
let ok = 0, ng = 0; const T = (c, m, x) => { if (c) ok++; else { ng++; console.log('✗', m, x === undefined ? '' : JSON.stringify(x)); } };
const Z = JSON.parse(fs.readFileSync(new URL('../../data/field/eureka.json', import.meta.url))).zones;
Z.forEach((z, i) => { const F = z.nms.map(n => n.fate); T(Math.min(...F) === EU_NM[i][0] && Math.max(...F) === EU_NM[i][1], z.key + ' 돌발 번호 범위', EU_NM[i]); });
{ const a = { n: '루나', k: 0 }, b = { n: '모모', k: 1 }, r = euNew('K7Q2M', 0, 1e12, 1e12 + 1e7), t = 1e12 + 5e6;
  T(euOp(r, { t: 'ck', f: 1328 }, a, t).f === 1328 && r.d[1328][0] === t && r.d[1328][1] === '루나', '체크'); T(euOp(r, { t: 'ck', f: 1328 }, b, t + 50).e === 'done' && r.d[1328][1] === '루나', '동시에 체크하면 먼저 온 사람');
  T(euOp(r, { t: 'ck', f: 1328, m: 30 }, b, t).f && r.d[1328][0] === t - 18e5, '시각 고치기'); T(euOp(r, { t: 'undo', i: 1 }, a, t).e === 'old', '뒤에 고친 것이 있으면 못 되돌림'); T(euOp(r, { t: 'undo', i: 2 }, a, t).f && r.d[1328][0] === t && r.log.length === 1, '되돌리기');
  T(euOp(r, { t: 'un', f: 1328 }, a, t).f && !r.d[1328], '풀기'); T(euOp(r, { t: 'undo', i: r.log[0].i }, a, t).f && r.d[1328][0] === t, '푼 것 되돌리기'); T(euOp(r, { t: 'ck', f: 1328 }, a, t + 72e5).f, '2시간 지나면 다시 체크');
  { const q = euNew('K7Q2M', 0, 5, 5 + 108e5); euOp(q, { t: 'ck', f: 1328 }, a, t); euReset(q, t + 9); T(!Object.keys(q.d).length && !q.log.length && q.r === 'K7Q2M' && q.z === 0 && q.end === t + 9 + 108e5 && euOp(q, { t: 'undo', i: 1 }, a, t).e === 'old' && euDue(q, 0) === q.end, '초기화: 체크만 지우고 코드는 그대로'); }
  { const H = 36e5, q = euNew('K7Q2M', 0, 5, 5 + 3 * H), e = q.end; euOp(q, { t: 'ck', f: 1328 }, a, t); T(euExt(q, e, 5).ok && q.end === e + H && q.d[1328], '연장: 1시간 · 체크 그대로'); T(euExt(q, e, 5).e === 'done' && q.end === e + H, '둘이 같이 눌러도 한 번만'); T(euExt(q, q.end, 5).ok && euExt(q, q.end, 5).ok && euExt(q, q.end, 5).e === 'max' && q.end === 5 + 6 * H && euExt(q, 'x', 5).e === 'done', '지금부터 6시간까지'); }
  { const q = euNew('K7Q2M', 0, 5, 9e9); T(euNum(q, 'aaaaaaaaaa') === 0 && euNum(q, 'bbbbbbbbbb') === 1 && euNum(q, 'aaaaaaaaaa') === 0 && euNum(q, 'cccccccccc', [2]) === 3 && euNum(q, 'constructor') === 2, '사람마다 번호 하나 · 나가도 안 물려줌', q.u); }
  { const q = { r: 'K7Q2M' }, A = Array.from({ length: 40 }, (_, k) => euPet(q, k)); T(new Set(A).size === 40 && A.slice(0, 32).every(x => x.length <= 8), '꼬마 친구 이름이 안 겹침', A.slice(0, 3)); }
  for (const j of [{ t: 'ck', f: 1412 }, { t: 'ck', f: '1328' }, { t: 'ck', f: 1330, m: 120 }, { t: 'ck', f: 1330, m: -1 }, { t: 'ck', f: 1330, m: 1.5 }, { t: 'un', f: 1331 }, { t: 'x' }, { t: 'undo' }]) T(euOp(r, j, a, t).e, '이상한 값', j);
  for (let i = 0; i < 60; i++) euOp(r, { t: 'ck', f: 1330, m: i }, a, t); T(r.log.length === 24, '기록은 24개까지');
  T(euName(' <b>루나\n\u200b모모&키키보리하루 ') === 'b루나 모모키키', '이름 다듬기', euName(' <b>루나\n\u200b모모&키키보리하루 ')); T(euName(3) === '' && euName('   ') === '', '빈 이름'); T(euCode(' k7q2m ') === 'K7Q2M' && !euCode('K0Q2M') && !euCode('K7Q2') && !euCode(null), '코드'); }
{ const r = euNew('K7Q2M', 0, 1e12, 1e12 + 108e5); r.last = 1e12; T(euDue(r, 0) === 1e12 + 18e5, '안 쓰는 방 30분'); T(euDue(r, 2) === r.end, '사람이 있으면 3시간'); euOp(r, { t: 'ck', f: 1328 }, { n: '루나', k: 0 }, 1e12); euOp(r, { t: 'undo', i: 1 }, { n: '루나', k: 0 }, 1e12); T(euDue(r, 0) === r.end, '체크한 적이 있으면 3시간'); const q = euNew('K7Q2M', 0, 1e12, 1e12 + 9e5); q.last = 1e12; T(euDue(q, 0) === q.end, '끝나는 때를 안 넘김'); }
if (process.argv[2]) {
  const U = new URL(process.argv[2]), OR = 'http://localhost:8840', wait = ms => new Promise(r => setTimeout(r, ms)), all = [];
  const ws = (path, origin = OR) => new Promise(res => {
    const s = net.connect(+U.port, U.hostname), o = { in: [], st: 0, open: false }; let buf = Buffer.alloc(0); all.push(o);
    s.on('connect', () => s.write(`GET ${path} HTTP/1.1\r\nHost: ${U.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: jam\r\n${origin ? 'Origin: ' + origin + '\r\n' : ''}\r\n`));
    o.send = j => { const b = Buffer.from(typeof j === 'string' ? j : JSON.stringify(j)), h = b.length < 126 ? Buffer.from([0x81, 0x80 | b.length]) : Buffer.from([0x81, 0x80 | 126, b.length >> 8, b.length & 255]); s.write(Buffer.concat([h, Buffer.alloc(4), b])); };
    o.end = () => s.destroy(); o.last = t => [...o.in].reverse().find(m => m.t === t); s.on('error', () => res(o)); s.on('close', () => { o.closed = true; res(o); });
    s.on('data', d => { buf = Buffer.concat([buf, d]);
      if (!o.open) { const i = buf.indexOf('\r\n\r\n'); if (i < 0) return; o.st = +buf.toString('latin1', 9, 12); buf = buf.subarray(i + 4); if (o.st !== 101) return res(o); o.open = true; res(o); }
      for (;;) { if (buf.length < 2) return; let l = buf[1] & 127, h = 2; if (l === 126) { if (buf.length < 4) return; l = buf.readUInt16BE(2); h = 4; } else if (l === 127) { if (buf.length < 10) return; l = Number(buf.readBigUInt64BE(2)); h = 10; } if (buf.length < h + l) return;
        const op = buf[0] & 15, t = buf.toString('utf8', h, h + l); buf = buf.subarray(h + l); if (op === 1 && t !== 'pong') o.in.push(JSON.parse(t)); if (op === 8) { o.closed = true; s.end(); } } });
  });
  const mk = async (b, origin = OR) => { const r = await fetch(new URL('/eu', U), { method: 'POST', headers: origin ? { Origin: origin } : {}, body: typeof b === 'string' ? b : JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => null), c: r.headers.get('access-control-allow-origin') }; };
  const join = async (r, n, p, u) => { const o = await ws('/eu?r=' + r); o.send({ t: 'hi', u: u || 'pid' + crypto.randomBytes(6).toString('hex'), n, p }); await wait(120); return o; };
  T((await mk({ z: 0, m: 180 }, 'https://evil.example')).s === 403, '다른 사이트에서는 못 만듦');
  for (const b of ['', '{', { z: 4, m: 180 }, { z: 0, m: '180' }, { z: 0, m: 900 }]) T((await mk(b)).s === 400, '이상한 방', b);
  const R = await mk({ z: 0, m: 180 }), r = R.j && R.j.r; T(R.s === 200 && /^[A-HJ-NP-Z2-9]{5}$/.test(r) && R.c === OR && R.j.end - Date.now() > 179 * 6e4, '방 만들기', R);
  T((await ws('/eu?r=' + r, 'https://evil.example')).st === 403 && (await ws('/eu?r=abc')).st === 400, '다른 사이트 · 이상한 코드');
  const X = await join('ZZZZZ', '루나'); await wait(150); T(X.last('gone') && X.closed, '없는 방이면 알려 주고 끊음', X.in);
  const A = await join(r, '루나', '4821', 'lunalunaluna1'), B = await join(r.toLowerCase(), '모모', '4821'), C = await join(r, '키키', ''), D = await join(r, '', '');
  T(A.last('all').w === 1 && B.last('all').w === 1 && C.last('all').w === 1, '코드만 알면 모두 체크'); T(A.last('who').who.length === 4 && A.last('who').who.some(x => x.k === 3 && EU_PET.includes(x.n)), '넷이 보는 중 · 이름 없으면 꼬마 친구', A.last('who'));
  A.send({ t: 'ck', f: 1342 }); await wait(100); T(C.last('op').f === 1342 && C.last('op').d[1] === '루나' && D.last('op'), '체크가 모두에게');
C.send({ t: 'ck', f: 1343 }); await wait(80); T(B.in.some(m => m.t === 'op' && m.f === 1343), '코드로 들어온 사람도 체크'); C.send({ t: 'un', f: 1343 }); await wait(80);
  A.send({ t: 'ck', f: 1344 }); B.send({ t: 'ck', f: 1344 }); await wait(120); const nb = [A, B].filter(x => x.last('no')); T(nb.length === 1 && nb[0].last('no').e === 'done', '동시에 체크하면 하나만');
  B.send({ t: 'at', f: 1342 }); await wait(80); T(A.last('at').f === 1342 && A.last('at').k === B.last('all').me, '보고 있는 줄');
  const Two = await join(r, '루나', '', 'lunalunaluna1'); T(B.last('who').who.length === 4, '같은 브라우저 창 둘은 한 사람', B.last('who')); Two.end(); await wait(100);
  A.send({ t: 'undo', i: A.last('op').log[0].i }); await wait(80); T(B.last('op').a === 'undo' && B.last('op').d === null && B.last('op').f === 1344, '되돌리기가 모두에게');
  const L = []; for (let i = 0; i < 20; i++) { const n = D.in.length, t = performance.now(); A.send({ t: 'ck', f: 1345, m: i }); while (D.in.length === n) await wait(1); L.push(performance.now() - t); } L.sort((a, b) => a - b); console.log('다른 사람 화면까지', L[10].toFixed(1) + 'ms');
  await Promise.all(Array.from({ length: 30 }, (_, i) => (i % 2 ? A : B).send({ t: 'ck', f: 1328 + (i % 15) + (i % 15 ? 1 : 0), m: i }))); await wait(400); const E = await join(r, '보리'); T(JSON.stringify(E.last('all').r.d) === JSON.stringify((await join(r, '하루')).last('all').r.d) && Object.keys(E.last('all').r.d).length >= 15, '한꺼번에 고쳐도 모두 남음');
  { const n0 = Object.keys(E.last('all').r.d).length; E.send({ t: 'rs' }); await wait(150); const z = A.last('all'), e = E.last('all'); T(n0 > 0 && !Object.keys(z.r.d).length && !z.r.log.length && z.r.r === r && z.rs === '보리' && z.me === A.in.find(m => m.t === 'all').me && e.rk === e.me && z.r.end - Date.now() > 179 * 6e4, '방 초기화: 모두에게 · 코드 그대로', z); A.send({ t: 'ck', f: 1330 }); await wait(100); T(E.last('op').f === 1330 && Object.keys((await join(r, '나중')).last('all').r.d).join() === '1330', '초기화 뒤 다시 체크 · 나중에 온 사람도 같음'); }
  { const e0 = A.last('all').r.end, n = A.in.length; A.send({ t: 'ex', e: e0 }); B.send({ t: 'ex', e: e0 }); await wait(200); const x = C.last('all'); T(x.r.end === e0 + 36e5 && x.ex && A.last('all').r.end === e0 + 36e5 && [A, B].filter(o => o.last('no') && o.last('no').end === e0 + 36e5).length === 1, '연장이 모두에게 · 동시에 눌러도 1시간만', x); }
  for (const m of ['{{{', 'x'.repeat(5000), 'null', '[]', '{"t":"ck","f":"<b>"}', '{"t":"at","f":-4}', '{"t":"hi","u":"<x>"}']) A.send(m); await wait(150); T(!A.closed, '이상한 말에도 안 끊김');
  B.end(); await wait(150); T(!A.last('who').who.some(x => x.n === '모모'), '나가면 명단에서 빠짐');
  { const N = await join(r, '하루', '', 'harunewone01'), kb = B.last('all').me, kn = N.last('all').me, all = N.last('all').who.map(x => x.k); T(kn !== kb && new Set(all).size === all.length && N.last('all').r.u === undefined, '나간 사람 색을 새 손님이 안 물려받음', [kb, kn]); N.end(); await wait(80); const N2 = await join(r, '하루', '', 'harunewone01'); T(N2.last('all').me === kn, '다시 들어오면 같은 색'); N2.end(); await wait(80); }
  for (let i = 0; i < 170; i++) E.send({ t: 'at', f: i % 2 ? 1328 : 0 }); await wait(400); T(E.closed, '너무 많이 보내면 끊음');
  if (process.env.IDLE) { // wrangler dev --var EU_IDLE:3000 으로 띄웠을 때: 빈 방 셋
    const M = async () => (await mk({ z: 2, m: 180 })).j.r, a = await M(), b = await M(), c = await M(), d = await M(); const Q = await join(b, '루나', '4821'), W = await join(c, '모모', '4821'), V = await join(d, '키키', '4821');
    Q.send({ t: 'ck', f: 1388 }); await wait(100); Q.end(); V.end(); await wait(6500);
    T((await join(a, '보리')).last('gone'), '아무도 안 들어온 방은 닫힘'); T((await join(b, '보리')).last('all').r.d[1388], '체크한 방은 다 나가도 남음'); T(!W.closed && !W.last('gone'), '사람이 있으면 안 닫힘'); T((await join(d, '보리')).last('gone'), '체크 없이 나간 방은 닫힘');
  }
  let many = 0; for (let i = 0; i < 13; i++) many = (await mk({ z: 1, m: 60 })).s; T(many === 429, '방을 너무 많이 만들면 막음', many);
  all.forEach(o => o.end());
}
console.log(`통과 ${ok} · 실패 ${ng}`); process.exit(ng ? 1 : 0);
