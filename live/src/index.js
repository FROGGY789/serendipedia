/* 잼건 실시간 서버 (Cloudflare Workers + Durable Objects · 무료 플랜)
 *  GET  /            살아 있는지
 *  WS   /make        잠수함 제작 표 — 부대마다 한 방 (로그인 · 부대원 · 권한 sub.make)
 *  WS   /album       연말 앨범 — 서로의 커서 · 「새로 올라왔어요」 신호만 (내용은 계정 서버가 권한을 보고 줌)
 *  POST /eu          에우레카 같이 체크하는 방 만들기 — 가입 없이 · 다섯 글자 코드를 돌려줌
 *  WS   /eu?r=코드   그 방 — 코드를 아는 사람은 누구나 같이 체크 · 정한 시각이 되면 방이 통째로 지워짐
 *  WS   /lobby       접속 중인 사람 — 주인(owner)에게만 명단을 보냄 · 손님은 수만 셈
 *  로그인 표는 WebSocket 하위 규약 칸으로 받음: new WebSocket(url, ['jam', 표]) → 계정 서버(AUTH)의 GET /api/live 로 확인
 *  쉬는 연결은 잠재워 둠 (Hibernation) — 'ping' 에는 깨지 않고 'pong' */
import { DurableObject } from 'cloudflare:workers';
import { smNew, smOp, smInt } from './core.js';
import { euNew, euOp, euReset, euExt, euNum, euPet, euDue, euName, euCode, EU_CODE, EU_PID } from './eu.js';

const okOrigin = o => !!o && (/^https:\/\/(froggy789\.github\.io|(www\.)?serendipedia\.com)$/i.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));
const J = JSON.stringify;
const parse = m => { if (typeof m !== 'string' || m.length > 2000) return null; try { const j = JSON.parse(m); return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch (e) { return null; } };
const send = (ws, o) => { try { ws.send(typeof o === 'string' ? o : J(o)); } catch (e) {} };
const no = (s, m) => new Response(m, { status: s });
const okHere = (o, url) => okOrigin(o) && !(/^http:/.test(o) && /\.workers\.dev$/.test(url.hostname));
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const ipKey = async req => (await sha('eu|' + (req.headers.get('CF-Connecting-IP') || ''))).slice(0, 16); // 주소 그대로는 어디에도 안 남김

// 에우레카 방 만들기: { z 지역 0~3, m 열어 둘 시간(분 · 보통 180) } → { r 코드, end 닫히는 때 }
async function euMake(req, env, url, o) {
  if (!okHere(o, url)) return no(403, 'origin');
  const back = (s, b) => new Response(J(b), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } });
  const t = await req.text(); let j = null; if (t.length < 300) try { j = JSON.parse(t); } catch (e) {}
  if (!j || !smInt(j.z, 0, 3) || !smInt(j.m, 5, 180)) return back(400, { e: 'bad' });
  if (!await env.EU.get(env.EU.idFromName('gate')).pass(await ipKey(req))) return back(429, { e: 'many' });
  for (let i = 0; i < 6; i++) {
    const r = [...crypto.getRandomValues(new Uint8Array(5))].map(b => EU_CODE[b % EU_CODE.length]).join('');
    const end = await env.EU.get(env.EU.idFromName(r)).make(r, j.z, j.m); if (end) return back(200, { r, end });
  }
  return back(503, { e: 'busy' });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), o = req.headers.get('Origin');
    if (url.pathname === '/') return new Response(J({ ok: 1 }), { headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, okOrigin(o) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin' } : {}) });
    if (url.pathname === '/eu' && req.method === 'POST') return euMake(req, env, url, o);
    if (!['/make', '/lobby', '/album', '/eu'].includes(url.pathname)) return no(404, 'not found');
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return no(426, 'websocket only');
    if (!okHere(o, url)) return no(403, 'origin'); // 진짜 서버에는 시험용 localhost 가 못 붙음 (접속자 수가 부풀지 않게)
    const pr = (req.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(x => x.trim());
    if (pr[0] !== 'jam') return no(400, 'protocol');
    if (url.pathname === '/eu') { // 로그인 표는 받지도 보지도 않음
      const r = euCode(url.searchParams.get('r')); if (!r) return no(400, 'code');
      return env.EU.get(env.EU.idFromName(r)).fetch('https://do/', { headers: new Headers({ Upgrade: 'websocket', 'X-Jam': encodeURIComponent('{}'), 'X-Ip': await ipKey(req) }) });
    }
    let me = null;
    if (pr[1]) {
      if (!/^[A-Za-z0-9_-]{8,600}\.[A-Za-z0-9_-]{8,200}$/.test(pr[1])) return no(401, 'token');
      const r = await env.AUTH.fetch('https://auth/api/live', { headers: { Authorization: 'Bearer ' + pr[1], Origin: o } });
      if (!r.ok) return no(r.status === 403 ? 403 : 401, 'auth');
      me = await r.json();
    }
    const H = new Headers({ Upgrade: 'websocket' });
    if (url.pathname === '/lobby') {
      H.set('X-Jam', encodeURIComponent(J(me ? { i: me.u.id, n: me.u.nick, o: me.u.owner ? 1 : 0 } : { i: 0, n: '', o: 0 })));
      return env.LOBBY.get(env.LOBBY.idFromName('all')).fetch('https://do/', { headers: H });
    }
    if (!me) return no(401, 'login');
    if (url.pathname === '/album') {
      if (me.alb !== 'v' && me.alb !== 'w') return no(403, 'no album');
      H.set('X-Jam', encodeURIComponent(J({ i: me.u.id, n: me.u.nick, w: me.alb === 'w' ? 1 : 0 })));
      return env.ALBUM.get(env.ALBUM.idFromName('all')).fetch('https://do/', { headers: H });
    }
    if (!me.fc || (me.make !== 'v' && me.make !== 'w')) return no(403, 'no board');
    H.set('X-Jam', encodeURIComponent(J({ i: me.u.id, n: me.u.nick, w: me.make === 'w' ? 1 : 0 })));
    return env.BOARD.get(env.BOARD.idFromName('fc:' + me.fc.id)).fetch('https://do/', { headers: H });
  }
};

class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.cnt = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  accept(req, max, extra) {
    const u = JSON.parse(decodeURIComponent(req.headers.get('X-Jam')));
    if (this.ctx.getWebSockets().length >= max) return no(503, 'full');
    const p = new WebSocketPair(), ws = p[1];
    this.ctx.acceptWebSocket(ws);
    const at = Object.assign({ c: crypto.randomUUID().slice(0, 8) }, u, extra); ws.serializeAttachment(at);
    this.hello(ws, at);
    return new Response(null, { status: 101, webSocket: p[0], headers: { 'Sec-WebSocket-Protocol': 'jam' } });
  }
  // 한 연결이 10초에 160번 넘게 보내면 끊음
  busy(ws) { const t = Date.now(); let b = this.cnt.get(ws); if (!b || t - b.t > 10000) this.cnt.set(ws, b = { t, n: 0 }); if (++b.n > 160) { try { ws.close(1008, 'slow down'); } catch (e) {} return true; } return false; }
  webSocketError(ws) { this.webSocketClose(ws); }
}

/* ---------- 잠수함 제작 표 (부대마다 하나) ---------- */
export class Board extends Room {
  constructor(ctx, env) {
    super(ctx, env); this.s = null; this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
  }
  fetch(req) { return this.accept(req, 200, { k: '' }); }
  S() {
    if (this.s) return this.s;
    const s = smNew(); for (const r of this.sql.exec("SELECT k, v FROM kv WHERE k GLOB '[pah]:*'")) s[r.k[0]][r.k.slice(2)] = JSON.parse(r.v);
    return (this.s = s);
  }
  put(ch) {
    for (const f of ['p', 'a', 'h']) if (ch[f]) for (const i in ch[f]) {
      const k = f + ':' + i, v = ch[f][i];
      if (v === null) this.sql.exec('DELETE FROM kv WHERE k = ?', k); else this.sql.exec('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, J(v));
    }
  }
  hasBak() { return [...this.sql.exec("SELECT 1 AS x FROM kv WHERE k = 'bak'")].length > 0; }
  who(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, n: a.n, k: a.k })); }
  all(o, skip) { const m = J(o); for (const w of this.ctx.getWebSockets()) if (w !== skip) send(w, m); }
  hello(ws, at) { send(ws, { t: 'all', s: this.S(), who: this.who(), me: at.c, w: at.w, bak: this.hasBak() ? 1 : 0 }); this.all({ t: 'who', who: this.who() }, ws); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws) || !j) return;
    if (j.t === 'ed') { // 고치는 칸
      const k = typeof j.k === 'string' && /^[0-9.wdn]{0,24}$/.test(j.k) ? j.k : ''; if (k !== at.k) { at.k = at.w ? k : ''; ws.serializeAttachment(at); this.all({ t: 'ed', c: at.c, n: at.n, k: at.k }, ws); }
    } else if (j.t === 'op' && smInt(j.n, 0, 1e9)) {
      if (!at.w) send(ws, { t: 'no', n: j.n, e: 'view' });
      else if (j.op && j.op.o === 'undo') {
        const r = [...this.sql.exec("SELECT v FROM kv WHERE k = 'bak'")][0];
        if (!r) send(ws, { t: 'no', n: j.n, e: 'bad' });
        else { const old = JSON.parse(r.v); this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM kv'); this.put(old); }); this.s = null; this.all({ t: 'all', s: this.S(), who: this.who(), bak: 0, by: at.n }); }
      } else {
        const S = this.S(), bak = j.op && j.op.o === 'clr' ? J(S) : '', r = smOp(S, j.op);
        if (r.e) send(ws, { t: 'no', n: j.n, e: r.e, ch: r.a ? { a: r.a } : undefined });
        else {
          this.ctx.storage.transactionSync(() => { this.put(r); if (bak) this.sql.exec("INSERT INTO kv (k, v) VALUES ('bak', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", bak); });
          const o = { t: 'ch', ch: r, by: at.n, c: at.c }; if (bak) o.bak = 1; this.all(o, ws); send(ws, Object.assign({ n: j.n }, o));
        }
      }
    }
  }
  webSocketClose(ws) { this.all({ t: 'who', who: this.who(ws) }, ws); }
}

/* ---------- 접속 중인 사람 (주인만 봄) ---------- */
export class Lobby extends Room {
  fetch(req) { return this.accept(req, 1500, { s: '', t: Date.now(), h: 0 }); }
  list(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, i: a.i, n: a.n, s: a.s, t: a.t, h: a.h })); }
  tell(skip) { let m = ''; for (const w of this.ctx.getWebSockets()) { if (w === skip) continue; const a = w.deserializeAttachment(); if (a && a.o) send(w, m || (m = J({ t: 'who', now: Date.now(), who: this.list(skip) }))); } }
  hello() { this.tell(); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws)) return;
    if (j && j.t === 'at') {
      const s = typeof j.s === 'string' ? j.s.replace(/[\u0000-\u001f<>"&]/g, '').slice(0, 40) : '', h = j.h ? 1 : 0;
      if (s !== at.s || h !== at.h) { at.s = s; at.h = h; ws.serializeAttachment(at); this.tell(); }
    }
  }
  webSocketClose(ws) { this.tell(ws); }
}

/* ---------- 연말 앨범: 서로의 커서 · 새 글 신호 (내용은 저장하지 않음) · 형광펜 색 자리 (이것만 저장) ----------
 * 색 하나에 한 사람 · 한 사람에 색 하나. 나가도 남아 있고, 그 사람이 풀거나 다른 색으로 옮겨야 비워짐 */
const PENS = 20; // album.js 의 PENC 개수와 같게
export class Album extends Room {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS pen (k INTEGER PRIMARY KEY, i INTEGER NOT NULL UNIQUE, n TEXT NOT NULL)'); }
  pens() { return [...this.sql.exec('SELECT k, i, n FROM pen ORDER BY k')].map(r => [r.k, r.i, r.n]); }
  fetch(req) { return this.accept(req, 100, {}); }
  who(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => w.deserializeAttachment()).filter(Boolean).map(a => ({ c: a.c, i: a.i, n: a.n })); }
  all(o, skip) { const m = J(o); for (const w of this.ctx.getWebSockets()) if (w !== skip) send(w, m); }
  hello(ws, at) { this.sql.exec('UPDATE pen SET n = ? WHERE i = ? AND n <> ?', at.n, at.i, at.n); send(ws, { t: 'all', me: at.c, who: this.who(), pen: this.pens() }); this.all({ t: 'who', who: this.who() }, ws); }
  webSocketMessage(ws, m) {
    const at = ws.deserializeAttachment(), j = parse(m); if (!at || this.busy(ws) || !j) return;
    // 형광펜 색: k = 색 번호 (-1 = 풀기) · 남이 쓰는 색이면 안 바꾸고 지금 상태만 돌려줌
    if (j.t === 'pen') {
      if (!smInt(j.k, -1, PENS - 1)) return;
      const o = j.k < 0 ? null : [...this.sql.exec('SELECT i, n FROM pen WHERE k = ?', j.k)][0];
      if (o && o.i !== at.i) return send(ws, { t: 'pen', pen: this.pens(), no: o.n });
      this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM pen WHERE i = ?', at.i); if (j.k >= 0) this.sql.exec('INSERT INTO pen (k, i, n) VALUES (?, ?, ?)', j.k, at.i, at.n); });
      return this.all({ t: 'pen', pen: this.pens() });
    }
    // 자리: s = 구간 이름 · x, y = 그 구간 안에서 0~10000 · p = 누름
    if (j.t === 'c' && smInt(j.x, 0, 10000) && smInt(j.y, 0, 10000) && typeof j.s === 'string' && /^[a-z0-9-]{1,40}$/.test(j.s)) this.all({ t: 'c', c: at.c, s: j.s, x: j.x, y: j.y, p: j.p ? 1 : 0 }, ws);
    // 사라지는 펜: s = 구간 이름 · n = 획 번호 · p = [x, y, x, y …] (그 구간 크기의 1/10000) · x = 손을 뗌
    else if (j.t === 'k' && j.x === 1) this.all({ t: 'k', c: at.c, x: 1 }, ws);
    else if (j.t === 'k' && smInt(j.n, 0, 9999) && typeof j.s === 'string' && /^[a-z0-9-]{1,40}$/.test(j.s) && Array.isArray(j.p) && j.p.length > 1 && j.p.length <= 120 && j.p.length % 2 === 0 && j.p.every(v => smInt(v, -300000, 300000))) this.all({ t: 'k', c: at.c, s: j.s, n: j.n, p: j.p }, ws);
    else if (j.t === 'off') this.all({ t: 'off', c: at.c }, ws);
    else if (j.t === 'new' && at.w && smInt(j.y, 2020, 2100)) this.all({ t: 'new', y: j.y, n: at.n }, ws);
    // 어워드 걷기: op = 방금 걷었으니 새로 받아 가라는 신호 (이름은 안 실음 · 받아 갈 때 계정 서버가 권한 확인) · sc = 복권 긁는 손 (k 카드 · n 획 번호 · p 자리 1/10000 · x 다 긁음)
    else if (j.t === 'op' && at.w && smInt(j.y, 2020, 2100)) this.all({ t: 'op', y: j.y }, ws);
    else if (j.t === 'sc' && at.w && typeof j.k === 'string' && /^[a-z0-9]{1,12}$/.test(j.k) && (j.x === 1 || (smInt(j.n, 0, 9999) && Array.isArray(j.p) && j.p.length > 1 && j.p.length <= 120 && j.p.length % 2 === 0 && j.p.every(v => smInt(v, -2000, 12000))))) this.all(j.x === 1 ? { t: 'sc', c: at.c, k: j.k, x: 1 } : { t: 'sc', c: at.c, k: j.k, n: j.n, p: j.p }, ws);
  }
  webSocketClose(ws) { this.all({ t: 'who', who: this.who(ws) }, ws); }
}

/* ---------- 에우레카 같이 체크하는 방 (코드마다 하나 · 만든 지 3시간이면 통째로 지움 · 체크 없이 비어 있으면 30분) ----------
 * 저장: 'r' = 방 하나 (core 모양은 eu.js)
 * 들어오면 화면이 먼저 { t:'hi', u: 이 브라우저 번호, n: 이름 } 를 보냄 → 그때부터 명단에 뜨고 소식을 받음 */
export class Eu extends Room {
  constructor(ctx, env) { super(ctx, env); this.g = new Map(); this.idle = +env.EU_IDLE || 1800000; // EU_IDLE 은 시험할 때만
    ctx.blockConcurrencyWhile(async () => { this.r = await ctx.storage.get('r') || null; }); }
  // 방을 너무 많이 만드는 것 막기 (한 곳에서 10분에 12개)
  pass(ip) { const t = Date.now(); if (this.g.size > 5000) this.g.clear(); let b = this.g.get(ip); if (!b || t - b.t > 600000) this.g.set(ip, b = { t, n: 0 }); return ++b.n <= 12; }
  async make(r, z, m) {
    if (this.r) return 0; const now = Date.now();
    this.r = euNew(r, z, now, now + m * 60000); this.r.last = now;
    await this.ctx.storage.put('r', this.r); await this.ctx.storage.setAlarm(euDue(this.r, 0, this.idle)); return this.r.end;
  }
  fetch(req) { return this.accept(req, 200, { ip: req.headers.get('X-Ip') || '', ok: 0 }); }
  hello(ws) { if (!this.live()) { send(ws, { t: 'gone' }); try { ws.close(4004, 'gone'); } catch (e) {} } }
  live() { return this.r && Date.now() < this.r.end; }
  socks(skip) { return this.ctx.getWebSockets().filter(w => w !== skip).map(w => [w, w.deserializeAttachment()]).filter(x => x[1] && x[1].ok); }
  all(o, skip) { const m = J(o); for (const [w] of this.socks(skip)) send(w, m); }
  // 같은 브라우저에서 창을 여러 개 열면 한 사람 (k = 사람 번호 · 색)
  who(skip) { const M = new Map(); for (const [, a] of this.socks(skip)) { const x = M.get(a.k); if (!x) M.set(a.k, { k: a.k, n: a.n, w: a.w, f: a.f || 0 }); else { x.w = x.w || a.w; x.f = x.f || a.f || 0; } } return [...M.values()].sort((a, b) => b.w - a.w || a.k - b.k); }
  view() { const r = this.r; return { r: r.r, z: r.z, at: r.at, end: r.end, d: r.d, log: r.log }; }
  async webSocketMessage(ws, m) {
    let at = ws.deserializeAttachment(); const j = parse(m); if (!at || this.busy(ws) || !j) return;
    if (!this.live()) { send(ws, { t: 'gone' }); try { ws.close(4004, 'gone'); } catch (e) {} return; }
    if (j.t === 'hi') {
      if (typeof j.u !== 'string' || !EU_PID.test(j.u)) return;
      if (!at.ok) { const S = this.socks(), me = S.find(x => x[1].u === j.u), had = this.r.u && Object.hasOwn(this.r.u, j.u); if (!had && me) (this.r.u = this.r.u || {})[j.u] = me[1].k; at.u = j.u; at.k = euNum(this.r, j.u, S.map(x => x[1].k)); at.ok = 1; if (!had) this.ctx.waitUntil(this.ctx.storage.put('r', this.r)); }
      at.n = euName(j.n) || euPet(this.r, at.k); at.w = 1; ws.serializeAttachment(at);
      send(ws, { t: 'all', now: Date.now(), me: at.k, w: at.w, r: this.view(), who: this.who() }); this.all({ t: 'who', who: this.who() }, ws); return;
    }
    if (!at.ok) return;
    if (j.t === 'at') { const f = smInt(j.f, 0, 9999) ? j.f : 0; if (f !== (at.f || 0)) { at.f = f; ws.serializeAttachment(at); this.all({ t: 'at', k: at.k, f }, ws); } return; }
    if (j.t === 'rs') { // 방 초기화 (모두 지우기) → 모두에게 새 방 상태 · rs = 누른 사람
      const now = Date.now(); euReset(this.r, now); for (const [w, a] of this.socks()) { a.f = 0; w.serializeAttachment(a); } const who = this.who(), v = this.view(); for (const [w, a] of this.socks()) send(w, { t: 'all', now, me: a.k, w: a.w, r: v, who, rs: at.n, rk: at.k });
      await this.ctx.storage.put('r', this.r); await this.ctx.storage.setAlarm(euDue(this.r, 1, this.idle)); return;
    }
    if (j.t === 'ex') { // 1시간 연장 → 모두에게 · ex = 누른 사람
      const now = Date.now(), x = euExt(this.r, j.e, now); if (x.e) return send(ws, { t: 'no', e: x.e, now, end: this.r.end });
      const who = this.who(), v = this.view(); for (const [w, a] of this.socks()) send(w, { t: 'all', now, me: a.k, w: a.w, r: v, who, ex: at.n, rk: at.k });
      await this.ctx.storage.put('r', this.r); await this.ctx.storage.setAlarm(euDue(this.r, 1, this.idle)); return;
    }
    if (j.t !== 'ck' && j.t !== 'un' && j.t !== 'undo') return;
    const now = Date.now(), r = euOp(this.r, j, { n: at.n, k: at.k }, now); if (r.e) return send(ws, { t: 'no', e: r.e, now, d: this.r.d, log: this.r.log });
    this.all({ t: 'op', now, f: r.f, d: this.r.d[r.f] || null, log: this.r.log, k: at.k, a: j.t }); // 먼저 모두에게 (저장은 이어서 · 저장이 끝나야 실제로 나감)
    await this.ctx.storage.put('r', this.r);
  }
  async webSocketClose(ws) {
    const a = ws.deserializeAttachment(); if (!a || !a.ok) return; this.all({ t: 'who', who: this.who(ws) }, ws);
    if (this.live() && this.r.c < 2 && !this.socks(ws).length) { this.r.last = Date.now(); await this.ctx.storage.put('r', this.r); await this.ctx.storage.setAlarm(euDue(this.r, 0, this.idle)); }
  }
  async alarm() {
    if (this.r) { const t = euDue(this.r, this.socks().length, this.idle); if (Date.now() < t - 1000) return this.ctx.storage.setAlarm(t); }
    this.r = null; for (const w of this.ctx.getWebSockets()) { send(w, { t: 'gone' }); try { w.close(4004, 'end'); } catch (e) {} }
    await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
}
