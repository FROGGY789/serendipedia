/* fav.js — ⭐ 즐겨찾기: 오른쪽 위 별 → 보던 페이지를 담고 바로 여는 목록 (link.js 다음에 hub.js 가 받음)
 *   window.JamFav = { place(오른쪽, 숙제 없음), close() }
 *   담는 것 = link.js 의 화면 주소(#게시판/탭/항목)와 이름뿐. 공격대 · 앨범은 첫 화면까지만, 에우레카 레이더 방은 방 코드 없이 #radar 로.
 *   저장: localStorage 'jamkeon.fav' (로그인하면 계정별 '.u번호' + 서버 /api/fav · 권한 fav.sync 쓰기) { l: [[주소, 이름] …] 60개, u 고친 때 }
 *   못 보는 게시판 · 탭은 목록에서 빠짐 (지우지는 않음) */
(() => {
  if (window.JamFav) return;
  const KEY = 'jamkeon.fav', MAX = 60, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const B = { find: '검색', notes: '공략일지', review: '공격대', market: '장터', gath: '채집 도우미', craft: '제작 도우미', ach: '업적', book: '수첩', mob: '마물사전', sub: '잠수함', quest: '퀘스트', gear: '직업', field: '특수필드', hw: '숙제', etc: '기타', album: '연말 앨범' };
  const T = { quest: { relic: '고대무기', tool: '채집 제작 전설도구', ult: '절 무기', jobgear: '잡룩', bq: '중요 퀘스트', unlock: '콘텐츠 해금', msq: '메인퀘스트', tribe: '우호부족', aether: '풍맥', dol: '채집·제작 퀘스트' },
    gear: { guide: '직업 가이드', bis: 'BiS', calc: '계산표', cmp: '비교', lect: '강의' }, field: { dd: '딥던전', eureka: '에우레카', bz: '보즈야', cr: '초승달' },
    gath: { now: '시간제', all: '전체 목록', log: '낚시 도감', fav: '채집 즐겨찾기', crystal: '크리스탈 루트', dmc: '암흑물질', ocean: '먼바다 낚시', intu: '직감 낚시' }, mob: { find: '마물 검색', ab: 'A·B급', s: 'S급 소환', fate: '돌발' },
    book: { sslog: '탐험수첩', hunt: '토벌수첩', craft: '제작수첩', gather: '채집수첩', coll: '수집 도감', card: '카드첩' }, craft: { desy: '분해 가이드' }, sub: { sea: '해역 정보', route: '잠수함 루트', price: '잠수함 시세', make: '잠수함 제작' }, hw: { mine: '내 숙제', pick: '숙제 고르기', fc: '패션체크' },
    etc: { macro: '매크로', dye: '초코보 염색', tmap: '보물지도', wx: '날씨/시간', phr: '상용구 사전', spot: '포토 스팟', look: '룩템' },
    market: { price: '시세 검색', craft: '제작 수익', gather: '채집 수익', exchange: '화폐 교환', track: '재료 트래킹', cart: '장바구니', fav: '장터 즐겨찾기', fc: '우리 부대', set: '장터 설정' } };
  const JB = { PLD: '나이트', WAR: '전사', DRK: '암흑기사', GNB: '건브레이커', WHM: '백마도사', SCH: '학자', AST: '점성술사', SGE: '현자', MNK: '몽크', DRG: '용기사', NIN: '닌자', SAM: '사무라이', RPR: '리퍼', VPR: '바이퍼', BRD: '음유시인', MCH: '기공사', DNC: '무도가', BLM: '흑마도사', SMN: '소환사', RDM: '적마도사', PCT: '픽토맨서', BLU: '청마도사' };
  const SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.300l2.700 5.500 6 .9-4.350 4.250 1.030 6L12 17.100 6.620 19.950l1.030-6L3.300 9.700l6-.9z"/></svg>', XS = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3.500 3.500l9 9M12.500 3.500l-9 9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', GRIP = '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5.500" cy="3.500" r="1.400"/><circle cx="10.500" cy="3.500" r="1.400"/><circle cx="5.500" cy="8" r="1.400"/><circle cx="10.500" cy="8" r="1.400"/><circle cx="5.500" cy="12.500" r="1.400"/><circle cx="10.500" cy="12.500" r="1.400"/></svg>';
  const LK = () => window.JamLink, split = h => { try { return h.slice(1).split('/').map(decodeURIComponent); } catch (e) { return h.slice(1).split('/'); } };

  /* ---------- 저장 (초코보 염색과 같은 약속) ---------- */
  const AU = () => window.JamAuth, uid = () => { const a = AU(), u = a && a.active && a.ready && a.user; return u && a.favGet && a.can('fav.sync') === 'w' ? String(u.id) : ''; };
  const okR = x => Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && /^#[a-z]{2,8}(\/[\w.~%!'()*-]{1,120}){0,4}$/.test(x[0]) && x[0].length <= 200 && typeof x[1] === 'string' && x[1].length >= 1 && x[1].length <= 30;
  const okS = s => { const o = s && typeof s === 'object' ? s : {}, seen = new Set(); return { l: (Array.isArray(o.l) ? o.l : []).filter(x => okR(x) && !seen.has(x[0]) && seen.add(x[0])).slice(0, MAX), u: Number.isInteger(o.u) && o.u >= 0 ? o.u : 0 }; };
  let st = okS(0), acc = '', srv = 0, sv = '', pT = 0, busy = null, again = 0;
  const lk = () => acc ? KEY + '.u' + acc : KEY, ls = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function save() { st.u = Date.now(); put(lk(), st); if (acc) { sv = 'wt'; clearTimeout(pT); pT = setTimeout(push, 500); } mark(); }
  async function push() {
    if (!acc) return; if (busy) { again = 1; return; } const id = acc, sent = JSON.stringify(st);
    try { busy = AU().favSave({ d: st, s: srv }); const r = await busy; if (acc !== id) return; srv = r.t || 0; if (r.x) { const f = okS(r.d); if (f.u > st.u) { st = f; put(lk(), st); sv = 'ok'; mark(); draw(); } else again = 1; } else if (JSON.stringify(st) !== sent) again = 1; else sv = 'ok'; } catch (e) { if (acc === id) sv = 'er'; }
    finally { busy = null; if (again) { again = 0; clearTimeout(pT); pT = setTimeout(push, 300); } svT(); }
  }
  function loadSt() {
    acc = ''; const loc = okS(ls(KEY)); acc = uid(); const own = okS(ls(lk())); st = own.u >= loc.u ? own : loc; srv = 0; sv = ''; mark(); draw(); if (!acc) return; const id = acc; sv = 'wt';
    AU().favGet().then(r => { if (acc !== id) return; srv = r.t || 0; const f = okS(r.d); if (f.u > st.u) { st = f; put(lk(), st); mark(); draw(); } else if (st.u > f.u) push(); sv = 'ok'; svT(); }, e => { if (acc !== id) return; if (e.status === 404 || e.status === 403) { acc = ''; sv = ''; } else sv = 'er'; svT(); });
  }
  const svS = () => acc ? sv === 'er' ? '계정에 못 넣었어요 · 이 브라우저에는 있어요' : sv === 'ok' ? '내 계정에 저장돼요' : '계정에 저장하는 중이에요' : '이 브라우저에만 저장돼요', svT = () => { const e = $('.sv'); if (e) e.textContent = svS(); };

  /* ---------- 이름 ---------- */
  const see = e => e.offsetWidth && !e.closest('[hidden],.jnav,.jh');
  const ln = (s, n) => { const e = [...document.querySelectorAll(s)].find(see); if (!e) return ''; const L = (e.innerText || e.textContent || '').split('\n').map(x => x.trim()).filter(x => /[\p{L}]/u.test(x)); return L[n || 0] || ''; };
  const DJ = { 8: '목수', 9: '대장장이', 10: '갑주제작사', 11: '보석공예가', 12: '가죽공예가', 13: '재봉사', 14: '연금술사', 15: '요리사', 16: '광부', 17: '원예가', 18: '어부' }, dolN = (b, c) => { const J = b.split('.').map(x => DJ[x]).filter(Boolean); return J.length ? `${J[0]}${J.length > 1 ? ` 외 ${J.length - 1}` : ''}${/^\d+-\d+$/.test(c || '') ? ' ' + c.replace('-', '~') : ''} 퀘스트` : ''; };
  const tx = s => ln(s, 0), q1 = v => CSS.escape(String(v)), JD = / 상세$/;
  // 지금 보는 화면에서 항목 이름을 읽음 · 못 읽으면 탭 이름
  function item([k, a, b, c]) {
    if (k === 'radar') return '에우레카 레이더';
    if (k === 'review') return window.JamReview && window.JamReview.name ? window.JamReview.name() : '';
    if (k === 'notes') { const r = (window.JAM_RAIDS || []).find(x => x.id === a); return r ? r.name : ''; }
    if (k === 'find') return !a ? '' : a === 'q' ? `「${b}」 검색` : tx('.jwk-host h1');
    if (k === 'ach') return a ? tx(`.it[data-id="${q1(a)}"]`) : '';
    if (k === 'gear') return JB[b] ? a === 'guide' ? JB[b] + ' 가이드' : a === 'bis' ? JB[b] + ' BiS' : '' : '';
    if (!b) return '';
    if (k === 'quest') return a === 'relic' || a === 'tool' ? tx('h2.nm') : a === 'ult' ? tx(`[data-ult="${q1(b)}"]`) : a === 'jobgear' ? (JB[b] || '') && JB[b] + ' 잡룩' : a === 'tribe' ? b === 'rw' ? '우호부족 보상' : tx(`.tcd[data-t="${q1(b)}"]`) : a === 'dol' ? dolN(b, c) : a === 'aether' && window.JamAether ? window.JamAether.name() : a === 'msq' ? '메인퀘스트 ' + tx('.jqs-host button.x.on') : '';
    if (k === 'field') return a === 'dd' ? [tx('.jfd [aria-pressed="true"]').replace(/\s*\d+(층|순례길).*$/, ''), c ? c + '층' : ''].filter(Boolean).join(' ') : a === 'eureka' ? c ? tx('.jfd .it.sel .nw,.jfd .it.sel b') : b === 'arm' ? '발데시온 무기고' : b === 'box' ? '에우레카 상자 확률' : b === 'logos' ? '로고스 기술' : '에우레카 ' + tx('.jfd .zt.on').replace(/\s*Lv.*$/, '') : c ? tx('.jfd .it.sel b') : b === 'box' ? T.field[a] + ' 상자 확률' : tx('.jfd .zt.on').replace(/\s*(랭크|레벨)\s*\d.*$/, '');
    if (k === 'gath') { const d = [...document.querySelectorAll('.dbox[aria-label]')].find(see); return d ? d.getAttribute('aria-label').replace(JD, '') : a === 'intu' ? tx(`.ji-fl[data-fish="${q1(b)}"]`) : ''; }
    if (k === 'sub') return tx(`[data-x="p${q1(b)}"] .c-n`);
    if (k === 'mob') return a === 'find' ? tx('.jmb .pnl h2,.jmb .pnl h3,.jmb .pnl .nm') : a === 's' ? tx(`[data-smob="${q1(b)}"] .nm`) : c ? tx(`[data-fid="${q1(c)}"] b,[data-fate="${q1(c)}"] b`) : tx('.jmb-host h2,.jb h2') + (a === 'ab' ? ' A·B급' : ' 돌발');
    if (k === 'book') return a === 'coll' ? c ? b === 'orch' ? tx(`[data-cid="${q1(c)}"]`) : tx('.mq-dlg') : { mount: '탈것 도감', minion: '꼬마 친구 도감', orch: '오케스트리온 도감' }[b] || '' : '';
    if (k === 'craft') return window.JamCraftDesy ? { d: 1, g: 1 }[b] ? window.JamCraftDesy.name() + (b === 'd' ? ' 분해' : ' 얻기') : b === 'rank' ? '분해 시세 랭킹' : '분해 가이드' : '';
    if (k === 'etc') return a === 'spot' ? ln(`[data-s="${q1(b)}"]`, 99) || [...document.querySelectorAll('.jspv.on h2')].filter(see).map(e => e.textContent.trim())[0] || '' : a === 'look' ? tx('.c.on[data-i]>b') : a === 'wx' && window.JamGathWx ? window.JamGathWx.zoneName() : '';
    return '';
  }
  const tabN = a => a[0] === 'radar' ? '에우레카' : T[a[0]] && T[a[0]][a[1]] || '', clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30).trim();
  const nameOf = h => { const a = split(h); let n = ''; try { n = clean(item(a)); } catch (e) {} return n || tabN(a) || B[a[0]] || '페이지'; };
  const subOf = (h, n) => { const a = split(h), b = a[0] === 'radar' ? '특수필드' : B[a[0]] || '', t = tabN(a); return t && t !== n ? b + ' · ' + t : b === n ? '게시판' : b; };
  const kOf = h => { const k = split(h)[0]; return k === 'radar' ? 'field' : k; };

  /* ---------- 창 ---------- */
  let btn = null, PN = null, sh = null, ed = false, undo = null, last = '', R = 14;
  const $ = s => sh && sh.querySelector(s), here = () => LK() && LK().here ? LK().here() : '', has = h => !!h && st.l.some(x => x[0] === h), shown = () => st.l.filter(x => !LK() || !LK().ok || LK().ok(x[0]));
  const ico = k => window.JamHub && window.JamHub.art ? window.JamHub.art(k) || '' : '';
  function mark() { if (!btn) return; const on = has(here()); btn.classList.toggle('on', on); btn.setAttribute('aria-label', on ? '즐겨찾기 (지금 페이지를 담아 둠)' : '즐겨찾기'); }
  const CSSP = `:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}button,a,input{font:inherit;color:inherit;margin:0;-webkit-tap-highlight-color:transparent}button{border:0;background:none;padding:0;cursor:pointer}a{text-decoration:none}button:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
.w{--bg:#fff;--tx:#231f38;--sub:#77738a;--ln:#efecf6;--hv:#f3effe;--st:#fff6dc;--sx:#8a6510;--ac:#5f42d6;width:340px;max-width:calc((100vw - 16px) / var(--z,1));max-height:min(calc(74vh / var(--z,1)),660px);display:flex;flex-direction:column;border-radius:20px;background:var(--bg);color:var(--tx);font:500 14.5px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all;box-shadow:0 24px 60px -18px #2a1f6a77,0 0 0 1px #0000000d;overflow:hidden;transform-origin:calc(100% - 20px) 0;animation:in .2s cubic-bezier(.2,.8,.2,1)}@keyframes in{from{opacity:0;transform:scale(.95) translateY(-6px)}}
.h{flex:none;display:flex;align-items:center;gap:7px;padding:13px 16px 11px 16px}.h>svg{width:20px;height:20px;fill:#ffb400;stroke:#e29a00;flex:none}.h b{font-size:16px;line-height:24px;font-weight:800;white-space:nowrap}.h em{font-style:normal;font-size:13.5px;font-weight:700;color:var(--sub)}.h button{margin-left:auto;height:30px;line-height:30px;padding:.5px 11px 0;border-radius:15px;font-size:13px;font-weight:700;color:var(--ac);white-space:nowrap}.h button:hover{background:var(--hv)}
.now{flex:none;margin:0 12px 8px;padding:10px 10px 10px 13px;border-radius:14px;background:var(--st);display:flex;align-items:center;gap:8px}.now>div{min-width:0;flex:1}.now small{display:block;font-size:12.5px;line-height:17px;font-weight:600;color:var(--sx)}.now b{display:block;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.now .p{flex:none;height:34px;line-height:34px;padding:.5px 15px 0;border-radius:17px;background:#ffb400;color:#3b2a00;font-weight:800;font-size:14px;white-space:nowrap}.now .p:hover{background:#ffbe21}.now .p.o{background:#fff;color:#7a5600;box-shadow:inset 0 0 0 1.5px #ecca7c}.now .lk{display:none;flex:none;width:34px;height:34px;border-radius:50%;background:#fff;color:#7a5600;align-items:center;justify-content:center}.now .lk svg{display:block;width:16px;height:16px}@media(max-width:560px){.now .lk{display:flex}}
.l{flex:0 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 8px 6px;scrollbar-width:thin}.r{position:relative;display:flex;align-items:center;gap:4px;border-radius:12px;background:var(--bg)}.r:hover,.r.cur{background:var(--hv)}.r>a{flex:1;min-width:0;display:flex;align-items:center;gap:11px;padding:8px 6px 8px 10px;border-radius:12px}.r .ic{flex:none;width:34px;height:34px;display:block}.r .ic svg,.r .ic img{width:100%;height:100%;display:block}.r .t{min-width:0}.r .t b{display:block;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.r .t small{display:block;font-size:12.5px;line-height:17px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r .x{flex:none;width:32px;height:32px;margin-right:6px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--sub);opacity:0}.r:hover .x,.r .x:focus-visible,.ed .x{opacity:1}.r .x:hover{background:#0000000f;color:#c0264a}@media(hover:none){.r .x{opacity:0;pointer-events:none}.ed .r .x{opacity:1;pointer-events:auto}}
.ed .r{padding-left:2px}.g{flex:none;width:32px;height:44px;display:flex;align-items:center;justify-content:center;color:#a9a4bb;cursor:grab;touch-action:none}.ed .r .ic{width:28px;height:28px;margin-right:6px}.ed input{flex:1;min-width:0;height:36px;padding:0 10px;border:1.5px solid var(--ln);border-radius:10px;background:var(--bg);font-weight:600;font-size:14.5px}.r.dr{z-index:2;box-shadow:0 10px 26px -8px #2a1f6a66;background:var(--hv)}.r.dr .g{cursor:grabbing}
.em{padding:20px 20px 22px;text-align:center;color:var(--sub);font-size:14px;line-height:22px}.em b{display:block;color:var(--tx);font-size:15px;margin-bottom:3px}.f{flex:none;display:flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-top:1px solid var(--ln);font-size:12.5px;font-weight:600;color:var(--sub)}.f .un{margin-left:auto;height:28px;line-height:28px;padding:.5px 11px 0;border-radius:14px;background:var(--hv);color:var(--ac);font-weight:700;font-size:12.5px;white-space:nowrap}.f .sv{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(prefers-color-scheme:dark){.w{--bg:#1c1a26;--tx:#eceaf3;--sub:#a09cb4;--ln:#322e42;--hv:#2b2640;--st:#3a3018;--sx:#e6c373;--ac:#c4b5fd;box-shadow:0 24px 60px -18px #000,0 0 0 1px #ffffff1a}.now .p.o,.now .lk{background:#2a2414;color:#f2d28a;box-shadow:inset 0 0 0 1.5px #6b5627}.r .x:hover{background:#ffffff17;color:#ff8fa8}}@media(prefers-reduced-motion:reduce){.w{animation:none}}`;
  function rowH(x, i, cur) {
    const k = kOf(x[0]), n = esc(x[1]), d = `data-h="${esc(x[0])}"`;
    return ed ? `<div class="r" ${d}><span class="g" role="button" tabindex="0" aria-label="${n} 순서 바꾸기 (위아래 화살표)">${GRIP}</span><span class="ic">${ico(k)}</span><input value="${n}" maxlength="30" aria-label="이름" enterkeyhint="done"><button type="button" class="x" aria-label="${n} 빼기">${XS}</button></div>`
      : `<div class="r${x[0] === cur ? ' cur' : ''}" ${d}><a href="${esc(x[0])}"${x[0] === cur ? ' aria-current="page"' : ''}><span class="ic">${ico(k)}</span><span class="t"><b title="${n}">${n}</b><small>${esc(subOf(x[0], x[1]))}</small></span></a><button type="button" class="x" aria-label="${n} 빼기" title="빼기">${XS}</button></div>`;
  }
  const LINK = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.600 10.400a3.200 3.200 0 0 0 4.600 0l2.600-2.600a3.250 3.250 0 0 0-4.600-4.600l-.9.9"/><path d="M10.400 7.600a3.200 3.200 0 0 0-4.600 0L3.200 10.200a3.250 3.250 0 0 0 4.600 4.600l.9-.9"/></svg>';
  function draw() {
    if (!PN) return; const L = shown(), h = last = here(), on = has(h), w = $('.w'), y = $('.l') ? $('.l').scrollTop : 0; if (!L.length) ed = false; w.classList.toggle('ed', ed);
    const nm = on ? st.l.find(x => x[0] === h)[1] : h ? nameOf(h) : '';
    w.innerHTML = `<div class="h">${SVG}<b>즐겨찾기</b><em>${L.length || ''}</em>${L.length ? `<button type="button" data-ed>${ed ? '다 했어요' : '순서 · 이름 바꾸기'}</button>` : ''}</div>`
      + (h && !ed ? `<div class="now"><div><small>${on ? '지금 페이지 · 담아 뒀어요' : '지금 보는 페이지'}</small><b title="${esc(nm)}">${esc(nm)}</b></div><button type="button" class="lk" data-lk aria-label="링크 복사">${LINK}</button><button type="button" class="p${on ? ' o' : ''}" data-add>${on ? '빼기' : '담기'}</button></div>` : '')
      + (L.length ? `<div class="l">${L.map((x, i) => rowH(x, i, h)).join('')}</div>` : `<div class="em"><b>아직 담은 페이지가 없어요</b>${h ? '「담기」를 누르면 여기에 모여요' : '자주 보는 페이지를 연 다음 별을 눌러 담아 보세요'}</div>`)
      + `<div class="f"><span class="sv">${svS()}</span>${undo ? `<button type="button" class="un" data-un>되돌리기</button>` : ''}</div>`;
    if ($('.l')) $('.l').scrollTop = y;
  }
  const rm = h => { const i = st.l.findIndex(x => x[0] === h); if (i < 0) return; undo = [i, st.l[i]]; st.l.splice(i, 1); save(); draw(); };
  const say = t => { const e = $('.sv'); if (e) { e.textContent = t; clearTimeout(say.t); say.t = setTimeout(svT, 2600); } };
  function add() { const h = here(); if (!h) return; if (has(h)) return rm(h); if (st.l.length >= MAX) return say(`${MAX}개까지 담을 수 있어요`); undo = null; st.l.unshift([h, nameOf(h)]); if (!okR(st.l[0])) { st.l.shift(); return say('이 페이지는 담을 수 없어요'); } save(); draw(); if ($('.l')) $('.l').scrollTop = 0; }
  function ren(inp) { const h = inp.closest('.r').dataset.h, x = st.l.find(y => y[0] === h), n = clean(inp.value); if (!x) return; if (!n) { inp.value = x[1]; return; } if (n !== x[1]) { x[1] = n; save(); } }
  // 보이는 줄 차례를 저장 (못 보는 페이지는 제자리)
  function order() { const o = [...sh.querySelectorAll('.l .r')].map(e => e.dataset.h), by = new Map(st.l.map(x => [x[0], x])), vis = new Set(o); let i = 0; st.l = st.l.map(x => vis.has(x[0]) ? by.get(o[i++]) : x); save(); }
  function drag(e) {
    const g = e.target.closest && e.target.closest('.g'); if (!g || e.button) return; e.preventDefault(); const r = g.closest('.r'), L = r.parentNode; r.classList.add('dr'); let y0 = e.clientY, mv = 0; try { g.setPointerCapture(e.pointerId); } catch (x) {}
    const mo = ev => { mv = 1; r.style.transform = ''; const Z = r.getBoundingClientRect(), d = ev.clientY - y0, B1 = L.getBoundingClientRect(), zm = Z.height / (r.offsetHeight || 1) || 1, nx = r.nextElementSibling, pv = r.previousElementSibling;
      if (nx && d > Z.height / 2) { nx.after(r); y0 += nx.getBoundingClientRect().height; } else if (pv && d < -Z.height / 2) { pv.before(r); y0 -= pv.getBoundingClientRect().height; }
      r.style.transform = `translateY(${(ev.clientY - y0) / zm}px)`; if (ev.clientY > B1.bottom - 24) { L.scrollTop += 8; } else if (ev.clientY < B1.top + 24) { L.scrollTop -= 8; } };
    const up = () => { g.removeEventListener('pointermove', mo); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); r.classList.remove('dr'); r.style.transform = ''; if (mv) order(); };
    g.addEventListener('pointermove', mo); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  }
  const zoom = () => [1, 1.1, 1.2][+document.documentElement.dataset.fs || 0] || 1; // 글자 크기 「크게 · 아주 크게」
  function open() {
    if (PN) return; if (window.JamHub && window.JamHub.bellClose) window.JamHub.bellClose(); undo = null; ed = false;
    PN = document.createElement('div'); PN.className = 'jfv-p'; sh = PN.attachShadow({ mode: 'open' }); sh.innerHTML = `<style>${CSSP}</style><div class="w" role="dialog" aria-label="즐겨찾기" style="zoom:${zoom()};--z:${zoom()}"></div>`;
    sh.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b) return; const D = b.dataset;
      if (b.tagName === 'A') { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const h = b.getAttribute('href'); close(); if (LK() && LK().goto) LK().goto(h); return; }
      if (D.ed != null) { sh.querySelectorAll('input').forEach(ren); ed = !ed; draw(); } else if (D.add != null) add(); else if (D.lk != null) { LK().copy(); } else if (D.un != null) { if (undo) { st.l.splice(Math.min(undo[0], st.l.length), 0, undo[1]); undo = null; save(); draw(); } } else if (b.classList.contains('x')) rm(b.closest('.r').dataset.h); });
    sh.addEventListener('pointerdown', drag); sh.addEventListener('change', e => { if (e.target.tagName === 'INPUT') ren(e.target); });
    sh.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') e.target.blur(); if (e.key !== 'Escape') e.stopPropagation(); return; } const g = e.target.closest && e.target.closest('.g'); if (!g || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); const r = g.closest('.r'), s = e.key === 'ArrowUp' ? r.previousElementSibling : r.nextElementSibling; if (s) { if (e.key === 'ArrowUp') s.before(r); else s.after(r); order(); g.focus(); } });
    btn.parentNode.appendChild(PN); pos(); draw(); btn.setAttribute('aria-expanded', 'true');
  }
  function close() { if (!PN) return; sh.querySelectorAll('input').forEach(ren); PN.remove(); PN = sh = null; btn.setAttribute('aria-expanded', 'false'); }
  function pos() { if (!PN || !btn) return; const b = btn.getBoundingClientRect(); PN.style.right = Math.max(8, innerWidth <= 560 ? 8 : innerWidth - b.right) + 'px'; PN.style.top = (b.width ? b.bottom + 10 : 60) + 'px'; }
  function place(right, np) { R = right; if (!btn) return; btn.style.setProperty('--r', right + 'px'); btn.style.setProperty('--m', right - 46 + 'px'); btn.classList.toggle('np', !!np); btn.classList.toggle('hb', !!(LK() && LK().hub && LK().hub())); btn.classList.toggle('of', innerWidth - (right - 46) - 38 < 8); pos(); mark(); }
  function build() {
    const s = document.createElement('style'); s.id = 'jfv-css'; s.textContent = `
.jfv-b{position:fixed;top:14px;right:var(--r,244px);z-index:70;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;box-sizing:border-box;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.62);color:#2b2550;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 4px 14px rgba(0,0,0,.18)}.jfv-b svg{display:block;width:20px;height:20px;flex:none}.jfv-b:hover{background:rgba(255,255,255,.85)}.jfv-b:active{transform:scale(.94)}.jfv-b:focus-visible{outline:2px solid #6d4fe0;outline-offset:2px}
@media(prefers-color-scheme:dark){.jfv-b{background:rgba(31,29,40,.7);border-color:#3a3650;color:#eceaf3}.jfv-b:hover{background:rgba(42,39,52,.9)}}.jfv-b.on svg{fill:#ffb400;stroke:#e29a00}.jfv-b[aria-expanded="true"]{background:#fff3cf;border-color:#ffcf52;color:#6b4c00}
.jfv-p{position:fixed;z-index:72}html.jtop-lift .jfv-p{z-index:2147483100}.jfv-b[hidden]{display:none}body:has(.jal:not([hidden])) :is(.jfv-b,.jfv-p),body:has(.fbppt,.fbrp,.jdpp,.jlec,.jgl,.tppt) :is(.jfv-b,.jfv-p){display:none!important}body:has(dialog.rv[open]) .jfv-b{top:12px;right:calc(clamp(12px,2vw,24px) + 264px);width:36px;height:36px}body:has(dialog.rv[open]) .jfv-b.np{right:calc(clamp(12px,2vw,24px) + 220px)}
@media(min-width:1610px){body:has(.jgt-host .dlg:not([hidden])) .jfv-b{z-index:111}body:has(.jgt-host .dlg:not([hidden])) .jfv-p{z-index:112}} /* 채집물 상세 창 옆이 빌 만큼 넓으면 별을 위로 */
@media(max-width:560px){.jfv-b{right:var(--m,198px)}.jlk-b.jlk-b.jlk-b{display:none}.jfv-b.hb.of{display:none}body:has(dialog.rv[open]) .jfv-b{right:calc(clamp(12px,2vw,24px) + 220px)}body:has(dialog.rv[open]) .jfv-b.np{right:calc(clamp(12px,2vw,24px) + 176px)}}@media(max-width:388px){body:has(dialog.rv[open]) .jfv-b{display:none}}@media(max-width:357px){.jfv-b{display:none}} /* 폰: 자리가 모자라 링크 복사 단추 자리에 별을 두고, 링크 복사는 별 창 안으로 */
`; document.head.appendChild(s);
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'jfv-b'; btn.dataset.jtip = '즐겨찾기'; btn.setAttribute('aria-label', '즐겨찾기'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.innerHTML = SVG;
    btn.addEventListener('click', e => { e.stopPropagation(); if (PN) close(); else open(); }); const lb = document.querySelector('.jlk-b'); (lb && lb.parentNode || document.body).appendChild(btn); place(R);
    document.addEventListener('pointerdown', e => { if (PN && !PN.contains(e.target) && !btn.contains(e.target) && !(e.target.closest && e.target.closest('.jlk-t'))) close(); }, true);
    addEventListener('keydown', e => { if (e.key === 'Escape' && PN) { e.stopPropagation(); close(); btn.focus(); } }, true); addEventListener('resize', pos);
    const look = () => setTimeout(() => { mark(); if (PN && !ed && here() !== last) draw(); }, 450); ['jam:page', 'jam:openat', 'jam:view', 'popstate', 'click', 'change'].forEach(e => addEventListener(e, look, true));
    addEventListener('storage', e => { if (e.key === lk()) { const f = okS(ls(lk())); if (f.u > st.u) { st = f; mark(); draw(); } } }); addEventListener('jam:auth', loadSt); loadSt();
  }
  window.JamFav = { place, close, _name: nameOf }; build();
})();
