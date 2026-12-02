// ───────────── webtoon asset library (what 제작부 can draw with) ─────────────
const LIB = {
  cast: {
    jobseeker: '20대 남성 취업준비생·수험생, 회색 후드티', worker: '30대 여성 직장인, 블라우스와 사원증',
    official: '50대 남성 공무원·기관 관계자, 정장과 안경', citizen: '60대 여성 시민, 니트 스웨터'
  },
  expr: { neutral: '담담', shock: '놀람', sad: '좌절·슬픔', angry: '분노', worry: '걱정·고민(턱 괴기)' },
  bg: {
    exam: '시험장·교실', office: '사무실', room: '원룸 책상(밤)', street: '도심 거리·횡단보도', briefing: '브리핑룸·기자회견장',
    court: '법정', hospital: '병원 복도', market: '전통시장', subway: '지하철 객실'
  },
  bubbles: { round: '둥근형 · 일상적인 발화', rect: '사각형 · 뒷설명·서술(내레이션)', burst: '방사형 · 강한 반응', wave: '특수형 · 불안·속마음' },
  lines: { none: '선 없음 · 중립', hatch: '사선 빗금 · 압박·불안', radial: '방사형 효과선 · 특정 변화에 주목' },
  pictogram: { won: '₩ 돈 기호 · 비용', sweat: '땀방울 · 압박', question: '물음표 · 미확인 쟁점', exclaim: '느낌표 · 새 사실' },
  narratives: ['일상·공감형', '발견·반전형', '갈등·대립형', '성장·변화형', '성취·카타르시스형']
};
const SRC_LABEL = { A: '기사 A', B: '기사 B', '레마': '레마(연결)', me: '내 문장' };

function linesSVG(kind) {
  if (!kind || kind === 'none') return '';
  let s = '';
  if (kind === 'radial') {
    for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2 + (i % 2) * .03, w = .012 + (i % 3) * .006; const r1 = 30 + (i * 37 % 9), r2 = 90;
      const p = (r, d) => `${50 + Math.cos(a + d) * r},${50 + Math.sin(a + d) * r * 1.0}`; s += `<polygon points="${p(r1, 0)} ${p(r2, -w)} ${p(r2, w)}" fill="#111" opacity=".85"/>`; }
  } else if (kind === 'hatch') {
    for (let i = -100; i < 200; i += 2.2) s += `<line x1="${i}" y1="0" x2="${i - 60}" y2="100" stroke="#0b1530" stroke-width=".35" opacity=".45"/>`;
  }
  return `<svg class="wt-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
function fxText(t) {
  // concept effect text: characters climb like a staircase
  const chars = [...String(t)]; return chars.map((c, i) => `<span style="font-size:${1 + i * .22}em;transform:translateY(${-i * 8}%)">${esc(c)}</span>`).join('');
}
function emphasize(text, em) {
  let h = esc(text).replace(/\n/g, '<br>');
  if (em) { const e = esc(em); h = h.split(e).join(`<em>${e}</em>`); }
  return h;
}
function renderPanel(cut, idx = 0) {
  const p = el('div', 'wt-panel'); p.dataset.n = cut.n;
  const ratio = cut.img ? cut.ratio : (cut.layout === 'split' ? '16/10' : idx % 2 ? '4/3' : '16/11');
  p.style.aspectRatio = ratio;
  let h = '';
  if (cut.img) h += `<div class="wt-bg" style="background-image:url(${cut.img})"></div>`;
  else if (cut.layout === 'split') {
    const half = (c, tint) => `<div><div class="wt-bg dim" style="background-image:url(assets/bg_${cut.bg || 'room'}.webp);filter:${tint}"></div>${c ? `<img class="wt-char" alt="" src="assets/c_${c.who}_${c.expr || 'neutral'}.webp" style="height:88%;left:50%;transform:translateX(-50%)">` : ''}</div>`;
    h += `<div class="wt-split">${half(cut.cast?.[0], 'saturate(.6) brightness(.85)')}${half(cut.cast?.[1], 'saturate(1.1)')}</div>`;
  } else {
    h += `<div class="wt-bg dim" style="background-image:url(assets/bg_${LIB.bg[cut.bg] ? cut.bg : 'room'}.webp)"></div>`;
  }
  h += linesSVG(cut.lines);
  if (!cut.img && cut.layout !== 'split') for (const c of (cut.cast || []).slice(0, 2)) {
    if (!LIB.cast[c.who]) continue;
    const ht = c.size === 'close' ? 96 : 82; const pos = c.pos === 'right' ? 'right:2%' : c.pos === 'center' ? 'left:50%;transform:translateX(-50%)' : 'left:2%';
    h += `<img class="wt-char" alt="" src="assets/c_${c.who}_${LIB.expr[c.expr] ? c.expr : 'neutral'}.webp" style="height:${ht}%;${pos}">`;
  }
  p.innerHTML = h;
  // caption (사각형 내레이션)
  if (cut.caption) { const c = el('div', 'wt-cap'); c.dataset.f = 'caption'; c.innerHTML = emphasize(cut.caption, cut.emphasis); if (cut.capPos) Object.assign(c.style, cut.capPos); p.append(c); }
  // bubbles
  const who0 = cut.cast?.[0]?.pos || 'left';
  (cut.bubbles || []).forEach((b, i) => {
    const d = el('div', 'wt-b ' + (LIB.bubbles[b.type] ? b.type : 'round')); d.dataset.f = 'bubble'; d.dataset.i = i; d.innerHTML = esc(b.text).replace(/\n/g, '<br>') + (b.invented ? '<span class="redo">재구성 대사</span>' : '');
    if (b.pos) Object.assign(d.style, b.pos);
    else if (cut.layout === 'split') Object.assign(d.style, i === 0 ? { left: '3%', top: '6%', maxWidth: '44%' } : { right: '3%', top: '6%', maxWidth: '44%' });
    else { const top = (cut.caption ? 30 : 6) + i * 26; Object.assign(d.style, who0 === 'right' ? { left: '5%', top: top + '%' } : { right: '5%', top: top + '%' }); }
    p.append(d);
  });
  if (cut.effect_text) { const f = el('div', 'wt-fx'); f.dataset.f = 'fx'; f.innerHTML = fxText(cut.effect_text); Object.assign(f.style, cut.fxPos || { right: '6%', bottom: '14%', fontSize: '11cqw' }); p.append(f); }
  if (cut.pictogram && LIB.pictogram[cut.pictogram]) {
    const g = el('div', 'wt-pic ' + cut.pictogram); g.dataset.f = 'pic'; g.textContent = cut.pictogram === 'won' ? '₩' : cut.pictogram === 'question' ? '?' : cut.pictogram === 'exclaim' ? '!' : '';
    Object.assign(g.style, cut.picPos || (who0 === 'right' ? { right: '30%', top: '30%' } : { left: '30%', top: '30%' })); p.append(g);
  }
  const s = el('div', 'wt-src', `${cut.n}컷 · ${SRC_LABEL[cut.source] || cut.source || ''}`); s.dataset.f = 'cut'; p.append(s);
  if (cut.lines && cut.lines !== 'none' && LIB.lines[cut.lines]) { const lc = el('div', 'wt-linechip', cut.lines === 'radial' ? '방사형 효과선' : '사선 빗금'); lc.dataset.f = 'lines'; p.append(lc); }
  return p;
}
// small, scaled clone for thumbnails on the map / monitor
function panelThumbURL(cut) { return cut.img || `assets/bg_${LIB.bg[cut.bg] ? cut.bg : 'room'}.webp`; }

const DEMO = {
  A: { url: 'https://www.seoul.co.kr/news/newsView.php?id=20261115500021', title: '“AI로 부정행위 했다” 세무사 수석 합격자, 유튜브서 자백', outlet: '서울신문', section: '사회', date: '2026-11-15',
    body: '[요약·재서술] 올해 세무사 시험 수석 합격자가 전자기기와 생성형 AI로 부정행위를 했다고 인정하고 경찰에 자수했다. 공인회계사 1차 시험에서도 같은 방식이었다고 밝혔다. 유튜브 영상에서 실명을 밝히고 사과했으며, 합격 수기·인터뷰에서 거짓 해명을 한 것도 시인했다. 성실하게 준비해 온 수험생들에게 실망과 허탈감을 줬고 시험의 공정성에 대한 신뢰를 훼손했다고 사과했다. 유사 범행을 막기 위해 구체적 수법은 공개하지 않았다. 1차 시험 400점 만점에 397.5점, 세법학개론 전체 평균이 30점대였던 점이 의혹의 배경이 됐다.' },
  B: { url: 'https://www.newsis.com/view/NISX20251113_0003401797', title: '수능 끝나도 평생 사교육…취업 위한 학원비 5년새 20% 올라', outlet: '뉴시스', section: '금융', date: '2025-11-14',
    body: '[요약·재서술] NH농협은행이 최근 5년(2020~2024) 고객 403만 명의 카드 데이터 2938만 건을 분석한 결과, 교육 관련 소비가 전 연령대에서 늘었다. 자격증·직업훈련 분야 평균 결제단가는 29만 원으로 5년 새 20% 올라 분야 중 상승률이 가장 컸다. 20대의 교육 결제단가 증가율은 8%로 다른 세대 평균(4%)의 두 배였다. 취업 준비와 자기계발이 일상이 되면서 교육비 부담이 커지고 있다는 분석이다.' },
  analysis: {
    units: [
      { schema: '제목', text: '세무사 수석 합격자, AI 부정행위 자백', tr: '테마', why: '무엇에 대한 기사인지' },
      { schema: '리드', text: '전자기기·생성형 AI 활용 인정, 경찰에 자수', tr: '테마', why: '사건의 큰 줄기' },
      { schema: '주요 사건', text: '영상에서 실명 밝히고 공개 사과', tr: '테마', why: '사건 경과' },
      { schema: '주요 사건', text: '회계사 1차 시험도 같은 방식이었다고 시인', tr: '테마', why: '같은 사건의 확장' },
      { schema: '배경', text: '1차 397.5점, 과목 평균 30점대와 큰 격차', tr: '테마', why: '의혹이 생긴 배경' },
      { schema: '반응', text: '성실히 준비한 수험생에게 허탈감 줬다며 사죄', tr: '레마', why: '시선이 정직한 수험생에게 옮겨감' },
      { schema: '반응', text: '시험 공정성·전문직 신뢰 훼손 언급', tr: '레마', why: '제도 신뢰라는 새 관점' },
      { schema: '결과·전망', text: '모방 막으려 구체적 수법은 비공개', tr: '레마', why: '재발 방지라는 다음 논점' }
    ],
    theme: '세무사 수석의 AI 부정행위 자백', rheme: '정직하게 준비한 수험생'
  },
  link: { hook: '아직 아무도 이 둘을 안 엮었어요', why: "A의 레마 ‘정직하게 준비한 수험생’이 B에서는 ‘준비하는 사람이 치르는 비용’이라는 테마가 된다.", bTheme: '시험·취업을 준비하는 데 드는 비용' },
  evidence: {
    eA: { src: 'A', quote: '“AI로 부정행위 했다”', note: '수석 합격자가 자백하고 자수', outlet: '서울신문', section: '사회면' },
    eA2: { src: 'A', quote: '“성실히 준비한 수험생에게 허탈감”', note: '자백 영상 속 사과 내용(요약)', outlet: '서울신문', section: '사회면' },
    eB: { src: 'B', quote: '“취업 위한 학원비 5년새 20% 올라”', note: 'NH농협은행 카드 데이터 2938만 건 분석', outlet: '뉴시스', section: '금융면' }
  },
  draft: ['세무사 시험 수석 합격자가 AI로 부정행위를 했다.', '정직하게 준비한 수험생만 손해를 봤다.', '취업 학원비는 5년 새 20%나 폭등했다!', '결국 시험 비용은 수험생이 떠안는 구조다.'],
  fixes: [
    { kind: 'insert', after: 1, text: '정직하게 준비하려면 시간만큼 돈도 든다.', why: '여백 — 두 문장을 잇는 한 줄' },
    { kind: 'replace', at: 2, text: '취업 학원비는 5년 새 20% 올랐다.', why: '근거·표현 — 기사에 있는 말로' },
    { kind: 'replace', at: 3, text: '내가 보기엔, 결국 시험 비용은 수험생이 떠안는 구조다.', why: '관점 — 내 의견이라고 밝히기' }
  ],
  questions: ['누가 비용을 치르나?', '두 기사는 어디서 만나나?', '왜 지금 중요할까?']
};

// ───────────── translator: my sentences → webtoon cuts (작가는 고치지 않고 글자 그대로 그린다) ─────────────
const TOPIC_A = /수석|부정행위|합격자|시험|수험생|정직|AI/;
const TOPIC_B = /학원비|학원|교육비|비용|돈|결제|20%/;
const CONNECT = /^(그래서|그런데|하지만|그러나|결국|즉|게다가|이처럼|그러니|특히|또한|따라서)/;
const EXCESS = /폭등|폭락|충격|경악|난리|대박|미쳤|!/;
const OPINION = /구조다|해야 한다|문제다|라고 본다|생각한다|뿐이다|셈이다/;
const LABELED = /^(내가 보기엔|내 생각엔|나는 |내 관점에서)/;
function readSentence(s) {
  const a = TOPIC_A.test(s), b = TOPIC_B.test(s);
  const ex = s.match(EXCESS);
  return { a, b, excess: ex ? (ex[0] === '!' ? '느낌표' : ex[0]) : null, opinion: OPINION.test(s) || LABELED.test(s), labeled: LABELED.test(s), num: (s.match(/\d+(\.\d+)?%/) || s.match(/\d+(\.\d+)?/) || [null])[0] };
}
function evidenceFor(s) {
  if (/학원비|20%|교육비|결제/.test(s)) return 'eB';
  if (/수석|부정행위|합격자/.test(s)) return 'eA';
  if (/정직|수험생|허탈|손해/.test(s) && !/돈|비용|학원/.test(s)) return 'eA2';
  return null;
}
function breakLine(s, n = 15) {
  s = s.replace(/\s+/g, ' ').trim(); if (s.length <= n) return s;
  const mid = Math.floor(s.length / 2); let k = s.lastIndexOf(' ', mid); if (k < 4) k = s.indexOf(' ', mid); if (k < 0) return s;
  const second = s.slice(k + 1); return s.slice(0, k) + '\n' + (second.length > n + 4 ? breakLine(second, n) : second);
}
function shortQ(s, n = 12) { s = s.replace(/[.!?]+$/, ''); return s.length > n ? s.slice(0, n) + '…' : s; }
function cutFor(sent, idx) {
  const s = sent.text, r = readSentence(s);
  const base = { n: idx + 1, id: sent.id, source: 'me', text: s, ev: evidenceFor(s), lines: 'none' };
  // 1) 표현적 특성 — 과장된 문장은 작가가 글자 그대로 외침 말풍선 + 방사형 효과선으로 그린다
  if (r.excess) {
    const m = s.match(/(\d+%)\S*\s*(폭등|폭락|충격|난리)?/);
    const shout = (m ? m[0].replace(/했다|이다|다$/g, '') : s.replace(/[.!?]/g, '').slice(-9)).trim() + '!';
    return { ...base, img: /학원|20%|비용/.test(s) ? 'assets/demo_4.webp' : 'assets/demo_2.webp', ratio: /학원|20%|비용/.test(s) ? '1080/623' : '1080/768', lines: 'radial',
      bubbles: [{ type: 'burst', text: breakLine(shout, 8), pos: { left: '4%', top: '6%', maxWidth: '52%' } }], effect_text: r.excess === '느낌표' ? null : r.excess + '!', fxPos: { right: '5%', bottom: '10%', fontSize: '9cqw' }, flag: 'excess' };
  }
  // 2) 의견 — 밝힌 의견은 둥근 말풍선 + ‘내 관점’, 밝히지 않은 의견은 사실처럼 해설 박스(사각형)로 그려진다
  if (r.opinion) {
    const cut = { ...base, bg: 'room', cast: [{ who: 'jobseeker', expr: 'worry', pos: 'right', size: 'close' }] };
    if (r.labeled) return { ...cut, bubbles: [{ type: 'round', text: breakLine(s.replace(/[.]$/, ''), 13), pos: { left: '4%', top: '8%', maxWidth: '62%' } }], mine: true };
    return { ...cut, caption: breakLine(s, 14), capPos: { left: '4%', top: '6%' }, flag: 'opinion' };
  }
  // 3) 사실 — 사각형 해설(내레이션). 장면은 문장이 가리키는 쪽으로
  let img = null, ratio = null, extra = {};
  if (r.a && r.b) { img = 'assets/demo_3.webp'; ratio = '1080/815'; extra = { pictogram: 'won', picPos: { right: '8%', top: '22%' } }; }
  else if (/수석|부정행위|합격자/.test(s)) { img = 'assets/demo_1.webp'; ratio = '1080/793'; }
  else if (/정직|수험생|손해|허탈/.test(s)) { img = 'assets/demo_2.webp'; ratio = '1080/768'; extra = { pictogram: 'sweat', picPos: { left: '33%', top: '30%' } }; }
  else if (/학원비|교육비|결제|20%/.test(s)) { img = 'assets/demo_4.webp'; ratio = '1080/623'; if (r.num && /%/.test(r.num)) extra = { effect_text: '+' + r.num, fxPos: { right: '5%', top: '6%', fontSize: '10cqw' }, emphasis: r.num }; }
  if (img) return { ...base, img, ratio, caption: breakLine(s, 15), ...extra };
  const bg = /시험|교실/.test(s) ? 'exam' : /회사|직장|사무/.test(s) ? 'office' : /거리|도시/.test(s) ? 'street' : /병원/.test(s) ? 'hospital' : /법원|재판/.test(s) ? 'court' : /시장|물가/.test(s) ? 'market' : /지하철|출근/.test(s) ? 'subway' : 'room';
  return { ...base, bg, cast: [{ who: 'jobseeker', expr: 'neutral', pos: 'right' }], caption: breakLine(s, 15) };
}
// whole draft → cuts + gaps + issues (the signals and the department comments)
function translateDraft(sents) {
  const items = [], issues = [];
  sents.forEach((sent, i) => {
    const cut = cutFor(sent, i); items.push({ type: 'cut', id: sent.id, cut });
    const r = readSentence(sent.text);
    if (cut.flag === 'excess') {
      issues.push({ key: 'excess:' + sent.id, target: sent.id, depts: ['artist', 'researcher'], view: '표현 · 근거', order: 2,
        text: `사실 문장인데 ‘${r.excess}’ 때문에 외침 말풍선과 방사형 효과선이 그려졌어요. 기사에는 ${DEMO.evidence.eB.quote.replace(/“|”/g, '‘').replace(/‘$/, '’')}예요.` });
    }
    if (cut.flag === 'opinion') issues.push({ key: 'opinion:' + sent.id, target: sent.id, depts: ['lead'], view: '사실·관점', order: 3, text: '의견인데 사실처럼 쓰여 해설 박스(사각형)로 그려졌어요. 내 관점인지 밝혀 주세요.' });
    if (r.num && !evidenceFor(sent.text)) issues.push({ key: 'num:' + sent.id, target: sent.id, depts: ['researcher'], view: '근거', order: 1, text: '이 숫자는 어느 기사에서 왔나요? 근거 카드가 비어 있어요.' });
    const nx = sents[i + 1];
    if (nx) {
      const r2 = readSentence(nx.text);
      const jump = ((r.a && !r.b) && (r2.b && !r2.a)) || ((r.b && !r.a) && (r2.a && !r2.b));
      if (jump && !CONNECT.test(nx.text)) {
        items.push({ type: 'gap', id: 'gap:' + sent.id, after: sent.id });
        issues.push({ key: 'gap:' + sent.id, target: 'gap:' + sent.id, depts: ['pd'], view: '흐름', order: 0, text: `‘${shortQ(sent.text)}’에서 ‘${shortQ(nx.text)}’로 넘어가는 이유가 없어요. 두 문장을 잇는 한 줄이 필요해요.` });
      }
    }
  });
  issues.sort((a, b) => a.order - b.order);
  return { items, issues };
}
function gapPanel(id) {
  const g = el('div', 'wt-gap'); g.dataset.id = id;
  g.innerHTML = '<b>여백</b><span>이어 줄 문장이 없어서 작가가 그릴 게 없는 자리</span><em>탭하면 두 문장 사이로 커서가 가요</em>';
  return g;
}
