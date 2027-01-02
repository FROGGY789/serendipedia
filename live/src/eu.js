/* 에우레카 같이 체크하는 방의 규칙 (네트워크 없음 · live/test/eu.test.mjs 가 봄)
 *  방 = { r 코드, z 지역 0~3, at 만든 때, end 닫히는 때, d: { 돌발 번호: [나온 때, 이름, 사람 번호, 일 번호] }, log: [{ i 일 번호, f 돌발, a 'ck'|'un', n 이름, k 사람 번호, t 한 때, p 그 전 값 }], c 다음 일 번호 }
 *  시각은 모두 서버 시계 (사람마다 컴퓨터 시계가 달라도 같은 남은 시간) */
export const EU_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 헷갈리는 0 O 1 I L 없음
export const EU_PID = /^[a-z0-9]{10,24}$/;
const LOG = 24, CD = 7200000;
export const euCode = s => { s = String(s || '').trim().toUpperCase(); return s.length === 5 && [...s].every(c => EU_CODE.includes(c)) ? s : ''; };
export const euName = s => typeof s === 'string' ? [...s.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/[<>"&]/g, '').trim()].slice(0, 8).join('').trim() : '';
export const euNew = (r, z, now, end) => ({ r, z, at: now, end, d: {}, log: [], c: 1 });
// 방이 닫힐 때: 만든 지 3시간(end) · 아무도 없고 체크도 한 번 없던 방은 마지막 사람이 나간(또는 만든) 지 30분. 체크가 있으면 다 나가도 end 까지 남김 (폰 화면이 꺼져도 기록이 안 날아가게)
export const euDue = (r, here, idle = 1800000) => here || r.c > 1 || !r.last ? r.end : Math.min(r.end, r.last + idle);
// 지역마다 있는 돌발 번호 (data/field/eureka.json 과 같음 — 시험이 맞춰 봄)
export const EU_NM = [[1328, 1348], [1351, 1369], [1388, 1404], [1412, 1424]];
const okF = (r, f) => Number.isInteger(f) && f >= EU_NM[r.z][0] && f <= EU_NM[r.z][1];
// 방 초기화: 체크와 기록을 모두 지우고 3시간도 처음부터 (코드 · 지역 · 사람은 그대로) · 일 번호는 이어 가서 지우기 전 일은 못 되돌림
export const euReset = (r, now) => { r.d = {}; r.log = []; r.c++; r.at = now; r.end = now + 10800000; return r; };
// 사람 번호(= 체크 색): 방이 열려 있는 동안 한 사람에 하나 · 나가도 남에게 안 줌 · 다시 들어오면 그대로 (r.u 는 서버에만 있고 밖으로 안 보냄)
export const euNum = (r, u, used = []) => { const M = r.u || (r.u = {}); if (!Object.hasOwn(M, u)) { const S = new Set([...used, ...Object.values(M), ...Object.values(r.d).map(x => x[2])]); let k = 0; while (S.has(k)) k++; M[u] = k; } return M[u]; };
// 이름을 안 적은 사람은 꼬마 친구 이름 (한섭 공식 이름 · data/coll/minion.json) — 방마다 다른 데서 시작 · 한 방에서 안 겹침
export const EU_PET = '베이비모스,뚱냥이,콩알여우,먼지토끼,깨알물범,꼬알라,미니텐더,통통 초코보,왕자 펭귄,레서판다,아기돼지,요정강아지,초코초코보,꼬마 청설모,우파루파,치즈냥,새싹 구부,모그리 인형,아기 올빼미,드워프 토끼,꼬마 양,달달이,미니 푸딩,길참새,흰족제비,꼬마 아프칼루,아기 오포오포,봄보코,꼬마 영양,애송이버섯,해파링,꼬마 봄'.split(',');
export const euPet = (r, k) => { const n = EU_PET.length, h = [...r.r].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); return EU_PET[(h + k) % n] + (k >= n ? ' ' + (Math.floor(k / n) + 1) : ''); };
// 1시간 연장 (사람이 계속 있으면 인스턴스도 안 닫히므로) · e = 누른 사람이 보던 닫히는 때: 다르면 누가 먼저 늘린 것이라 두 번 안 늘어남 · 지금부터 6시간을 넘게는 못 늘림
export const euExt = (r, e, now) => e !== r.end ? { e: 'done' } : r.end + 3600000 > now + 21600000 ? { e: 'max' } : (r.end += 3600000, { ok: 1 });
/* j: { t:'ck', f, m? 몇 분 전 } · { t:'un', f } · { t:'undo', i } → { f } 또는 { e } */
export function euOp(r, j, who, now) {
  const put = (f, a, v) => { const L = { i: r.c++, f, a, n: who.n, k: who.k, t: now, p: r.d[f] || null }; if (v) r.d[f] = [v, who.n, who.k, L.i]; else delete r.d[f]; r.log.unshift(L); if (r.log.length > LOG) r.log.length = LOG; return { f }; };
  if (j.t === 'ck') {
    const m = j.m == null ? 0 : j.m; if (!okF(r, j.f) || !Number.isInteger(m) || m < 0 || m > 119) return { e: 'bad' };
    const c = r.d[j.f]; if (j.m == null && c && now - c[0] < CD) return { e: 'done' }; // 둘이 동시에 체크: 먼저 온 사람 것을 그대로
    return put(j.f, 'ck', now - m * 60000);
  }
  if (j.t === 'un') { if (!okF(r, j.f)) return { e: 'bad' }; if (!r.d[j.f]) return { e: 'done' }; return put(j.f, 'un', 0); }
  if (j.t === 'undo') {
    const k = r.log.findIndex(x => x.i === j.i); if (k < 0) return { e: 'old' }; const L = r.log[k];
    if (r.log.findIndex(x => x.f === L.f) !== k) return { e: 'old' }; // 그 뒤에 누가 또 고쳤으면 못 되돌림
    if (L.p) r.d[L.f] = L.p; else delete r.d[L.f]; r.log.splice(k, 1); return { f: L.f };
  }
  return { e: 'bad' };
}
