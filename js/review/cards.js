/* [review/cards.js] 오답 관리: 1분 개념 카드 */
/* 1분 개념 카드 (2026-11-30 개편: 시안 Y + 포함/빠짐 표시 + 계산 카드 숫자 펼침)
   - 카드 높이는 글 길이만큼 (작은 폰에서 넘치지 않게), 뒷면도 흰 바탕
   - 앞면에 〈보기〉·주어진 숫자·보기 ①~④ 모두, 뒷면에 문제·정답·10초 암기·핵심 공식·핵심 개념
   - 이전 카드, 과목·단원 고르기, 키보드(Space·←·→·1·2), 옆으로 밀기 */
let CD = null, CDR = { s: 0, u: '' };
function cardDeck() {
  const deck = pool(0).filter(q => q.c && (!CDR.s || q.s === CDR.s) && (!CDR.u || unitKey(q) === CDR.u));
  const known = S.cardOk || [];
  return deck.filter(q => !known.includes(q.id)).concat(deck.filter(q => known.includes(q.id)));
}
function cardPage() {
  if (!pool(0).some(q => q.c)) { toast('개념 카드가 아직 없어요'); return; }
  let deck = cardDeck(); if (!deck.length) { CDR = { s: 0, u: '' }; deck = cardDeck(); }
  CD = { deck, i: 0, flip: false, qOpen: false }; drawCard();
}
/* 문제 글을 "첫 줄 + 〈보기〉/주어진 숫자 줄"로 나눠 보여 줌 (데이터는 그대로) */
function cardSplit(q) {
  const L = q.q.split('\n'), items = []; let head = '';
  L.slice(1).forEach(r => { r = r.trim(); if (!r) return; let m;
    if ((m = r.match(/^〈(.+)〉$/))) { head = head || '〈' + m[1] + '〉'; return; }
    if ((m = r.match(/^([ㄱ-ㅎ]|[A-Z])\.\s*(.*)$/))) items.push({ k: m[1], t: m[2] });
    else if ((m = r.match(/^[•·]\s*(.*)$/))) items.push({ k: '·', t: m[1] });
    else items.push({ k: '', t: r }); });
  const isBogi = items.some(it => /^[ㄱ-ㅎ]$/.test(it.k));
  return { stem: L[0], items, isBogi, head: head || (isBogi ? '〈보기〉' : '주어진 내용') };
}
/* 문제 풀기·모의고사 화면도 같은 모양: 첫 줄은 문제, 〈보기〉·주어진 숫자는 회색 상자 */
function qBody(q) { const sp = cardSplit(q); return `<div class="qtext">${esc(sp.stem)}</div>${cardEx(sp, q, false)}`; }
function cardEx(sp, q, mark) {
  if (!sp.items.length) return '';
  /* 정답이 "ㄱ, ㄴ, ㄹ"처럼 글자로만 된 문제만 포함/빠짐 표시 ("3개" 같은 답은 표시 안 함) */
  const ans = q.o[q.a], okSet = mark && sp.isBogi && /^[ㄱ-ㅎ](\s*[,·]\s*[ㄱ-ㅎ])*$/.test(ans.trim()) ? ans.split(/[,·\s]+/).filter(Boolean) : null;
  return `<div class="fc2-ex"><div class="lb">${esc(sp.head)}</div><ul>${sp.items.map(it => {
    let cls = '', mk = ''; if (okSet && it.k) { const ok = okSet.includes(it.k); cls = ok ? 'ok' : 'no'; mk = ok ? '포함' : '빠짐'; }
    return `<li class="${cls}">${it.k ? `<span class="k">${esc(it.k)}</span>` : ''}<span class="tx">${esc(it.t)}</span>${mk ? `<span class="mk">${mk}</span>` : ''}</li>`; }).join('')}</ul></div>`;
}
/* 앞면 보기 ①~④: 눌러서 내 답을 고르면 바로 뒷면(정답 확인)으로 */
function cardOpts(q) { return `<div class="fc2-op">${q.o.map((o, i) => `<button class="opt" onclick="cardPick(${i})"><span class="num">${i + 1}</span><span>${esc(o)}</span></button>`).join('')}</div>`; }
const IC_PREV = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
function cardRangeLabel() { if (CDR.u) { const q = pool(0).find(x => unitKey(x) === CDR.u); return `${SUBJ[CDR.s]} · ${q ? unitName(q) : ''}`; } return CDR.s ? `${SUBJ[CDR.s]} 전체` : '전체 과목'; }
function drawCard(anim) {
  markNav(); $app.classList.remove('wide');
  const q = CD.deck[CD.i], n = CD.deck.length, known = CD.deck.filter(c => (S.cardOk || []).includes(c.id)).length, sp = cardSplit(q);
  let body;
  if (!CD.flip) {
    body = `<div class="fc2 qcard${anim ? ' fc2-in' : ''}">
      <div class="qhead"><span class="tagS">${SUBJ[q.s]} · ${esc(q.sec || SUBJ_SHORT[q.s])}</span></div>
      <div class="fc2-q">${esc(sp.stem)}</div>${cardEx(sp, q, false)}${cardOpts(q)}
      <div class="fc2-hint">답을 골라 보세요 · 모르면 아래 「정답 보기」</div></div>`;
  } else {
    body = `<div class="fc2 back ex${anim ? ' fc2-in' : ''}">
      <button class="fc2-qm${CD.qOpen ? ' open' : ''}" onclick="CD.qOpen=!CD.qOpen;drawCard()" aria-expanded="${CD.qOpen}">
        <div class="lb"><span>문제</span><em>${CD.qOpen ? '접기 ▴' : '펼치기 ▾'}</em></div>
        <div class="tx">${esc(sp.stem)}</div>${CD.qOpen ? cardEx(sp, q, false) : ''}</button>
      ${cardResult(q)}
      ${sp.isBogi ? cardEx(sp, q, true) : ''}
      ${q.k ? `<div class="ex-easy"><div class="ex-lb">쉽게 말하면</div><p>${esc(q.k)}</p></div>` : ''}
      ${q.m ? `<div class="ex-tip"><div class="ex-lb">10초 암기</div><p>${esc(q.m)}</p></div>` : ''}
      <section class="ex-sec"><h4>핵심 개념${q.t ? `<span>${esc(q.t)}</span>` : ''}</h4><p>${hl(q.c)}</p>${q.f ? `<div class="ex-f"><span>공식</span><div class="fx">${hl(q.f)}</div></div>` : ''}</section></div>`;
  }
  $app.innerHTML = topBar('1분 개념 카드', `<span class="tcount">${CD.i + 1} / ${n}</span>`) + `<div class="pad fc2-page">
    <div class="fc2-bar"><button class="fc2-range" onclick="cardRangeSheet()"><span>${esc(cardRangeLabel())}</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
      <span class="fc2-known">외운 카드 <b>${known}</b> / ${n}</span></div>
    <div class="prog"><i style="width:${(CD.i + 1) / n * 100}%"></i></div>
    ${body}
    <div class="fc2-keys">${CD.flip ? '← 이전 · 1 다시 볼래요 · 2 알았어요' : '1~4 답 고르기 · Space 정답 보기 · ← 이전'}</div>
  </div>`;
  const prev = `<button class="btn fc2-prev" aria-label="이전 카드" onclick="cardPrev()" ${CD.i === 0 ? 'disabled' : ''}>${IC_PREV}</button>`;
  /* 틀렸으면 「다시 볼래요」, 맞혔으면 「알았어요」를 파랑으로 (자리는 그대로) */
  const wrong = CD.pick != null && CD.pick !== q.a;
  bottom(CD.flip ? prev + `<button class="btn ${wrong ? '' : 'ghost'}" onclick="cardNext(false)">다시 볼래요</button><button class="btn ${wrong ? 'ghost' : ''}" onclick="cardNext(true)">알았어요</button>`
    : prev + `<button class="btn" onclick="cardFlip()">정답 보기</button>`);
}
/* 정답 확인 머리: 문제 풀기 해설과 같은 모양 (정답이에요 / 아쉽게 틀렸어요 / 정답 확인) */
function cardResult(q) { const p = CD.pick, ans = p != null, ok = p === q.a, st = !ans ? 'neutral' : ok ? 'ok' : 'no';
  return `<div class="ex-head ${st}"><div class="ex-st"><i></i>${!ans ? '정답 확인' : ok ? '정답이에요' : '아쉽게 틀렸어요'}</div>
    <div class="ex-ans"><span class="ex-n">${NUM[q.a]}</span><span>${esc(q.o[q.a])}</span></div>
    ${ans && !ok ? `<div class="ex-my">내가 고른 답 <b>${NUM[p]}</b> ${esc(q.o[p])}</div>` : ''}</div>`; }
function cardPick(i) { cardFlip(i); }
function cardFlip(pick) { const sp = cardSplit(CD.deck[CD.i]); CD.pick = typeof pick === 'number' ? pick : null; CD.flip = true; CD.qOpen = !sp.isBogi && sp.items.length > 0; drawCard(true); window.scrollTo(0, 0); }
function cardPrev() { if (CD.i > 0) { CD.i--; CD.flip = false; CD.pick = null; drawCard(true); window.scrollTo(0, 0); } }
function cardNext(ok) { const id = CD.deck[CD.i].id; S.cardOk = S.cardOk || []; if (ok && !S.cardOk.includes(id)) S.cardOk.push(id); if (!ok) S.cardOk = S.cardOk.filter(x => x !== id); save();
  if (CD.i + 1 < CD.deck.length) { CD.i++; CD.flip = false; CD.pick = null; drawCard(true); window.scrollTo(0, 0); } else { toast(`카드 ${CD.deck.length}장을 다 봤어요`); CD = null; go('home'); } }
/* 과목·단원 고르기 시트 */
function cardRangeSheet(s) {
  if (s === undefined) s = CDR.s;
  const units = []; const seen = new Set(); pool(0).forEach(q => { if (!q.c || q.s !== s) return; const k = unitKey(q); if (!seen.has(k)) { seen.add(k); units.push({ k, name: unitName(q), n: pool(0).filter(x => x.c && unitKey(x) === k).length }); } });
  const cnt = k => pool(0).filter(q => q.c && (!k || q.s === k)).length;
  openSheet(`<h3>어디를 볼까요?</h3>
    <div class="chips fc2-seg">${[0, ...Object.keys(SUBJ_SHORT).map(Number)].map(k => `<button class="chip ${s === k ? 'on' : ''}" onclick="cardRangeSheet(${k})">${k ? SUBJ[k] : '전체'}</button>`).join('')}</div>
    <div class="fc2-units">${s ? [{ k: '', name: SUBJ[s] + ' 전체', n: cnt(s) }].concat(units).map(u => `<button class="${CDR.s === s && CDR.u === u.k ? 'on' : ''}" onclick="cardSetRange(${s},'${u.k.replace(/'/g, "\\'")}')"><span>${esc(u.name)}</span><small>${u.n}장</small></button>`).join('')
      : `<button class="${!CDR.s ? 'on' : ''}" onclick="cardSetRange(0,'')"><span>전체 과목</span><small>${cnt(0)}장</small></button>`}</div>
    <p class="fc2-note">외운 카드는 뒤로 보내고, 아직 못 외운 카드부터 보여 줘요.</p>`);
}
function cardSetRange(s, u) { CDR = { s, u }; closeSheet(); cardPage(); }
/* 키보드·옆으로 밀기 (카드 화면일 때만) */
document.addEventListener('keydown', e => {
  if (!CD || !document.querySelector('.fc2-page') || document.getElementById('sheet').classList.contains('show')) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  if (e.key === ' ' || e.key === 'Enter') { if (!CD.flip) { e.preventDefault(); e.stopPropagation(); cardFlip(); } }
  else if (e.key === 'ArrowLeft') cardPrev();
  else if (e.key === 'ArrowRight') { CD.flip ? cardNext(true) : cardFlip(); }
  else if (!CD.flip && /^[1-4]$/.test(e.key)) cardPick(+e.key - 1);
  else if (CD.flip && e.key === '1') cardNext(false); else if (CD.flip && e.key === '2') cardNext(true);
}, true);
let cardTX = null, cardTY = null;
document.addEventListener('touchstart', e => { if (!CD || !document.querySelector('.fc2-page')) { cardTX = null; return; } cardTX = e.touches[0].clientX; cardTY = e.touches[0].clientY; }, { passive: true });
document.addEventListener('touchend', e => { if (cardTX == null || !CD) return; const dx = e.changedTouches[0].clientX - cardTX, dy = e.changedTouches[0].clientY - cardTY; cardTX = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .7) return; if (dx > 0) cardPrev(); else if (!CD.flip) cardFlip(); }, { passive: true });
