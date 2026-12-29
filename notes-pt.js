/* 공략 카드 그림 밑 글 — 점 찍은 짧은 글 (개조식 · 카드마다 2~5개)
 * 자료: notes-pt-data.js 의 JAM_PT = { '카드묶음:번호': '긴 글 길이|점1|점2|…' } · 새 공략은 카드에 바로 pt: ['점1', '점2'] 를 써도 됨
 * 긴 글(cap)이 바뀌었는데 점은 옛것이면 길이가 달라져서 안 쓰고, 긴 글을 「 · 」로 나눠 보여 줌 → tools/guide-lint.js 가 알려 줌 */
(() => {
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const cut = c => strip(c.cap).split(/\s+·\s+/).filter(x => x && !/예시/.test(x)).slice(0, 5);
  window.JamPt = (k, c) => {
    if (c.pt && c.pt.length) return c.pt;
    const v = window.JAM_PT && window.JAM_PT[k]; if (!v) return cut(c);
    const a = v.split('|'); return +a[0] === strip(c.cap).length ? a.slice(1) : cut(c);
  };
})();
