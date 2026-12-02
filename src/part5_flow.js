// ───────────── wall surfaces: idle content ─────────────
function leadIdle() {
  leadS.innerHTML = `<h4>오늘의 우선순위</h4><div class="wl"><i>①</i>흐름 <small>여백</small></div><div class="wl"><i>②</i>근거 <small>출처 · 원문 링크</small></div><div class="wl"><i>③</i>표현 <small>효과선 · 말풍선</small></div><div class="wl"><i>④</i>관점 <small>사실과 의견 구분</small></div>`;
}
function boardIdle() { boardS.innerHTML = '<div class="cb-empty">연결 보드<br><small>관심 기사를 기다리는 중</small></div>'; }
function monIdle() { monS.innerHTML = '<div class="tl-h">흐름 타임라인 <span>위 → 아래</span></div><div class="tl"><i></i><i></i><i></i><i></i></div><div class="tl-n">번역된 컷이 여기로 흘러와요</div>'; }
function scrollIdle() { scrollS.innerHTML = '<div class="ws-h">웹툰<br>두루마리</div>'; }
leadIdle(); boardIdle(); monIdle(); scrollIdle();
const surfOn = (...ss) => ss.forEach(x => x.classList.add('on'));
const surfOff = () => [leadS, boardS, monS, scrollS].forEach(x => x.classList.remove('on'));

// ───────────── article source tab ─────────────
function srcHTML() {
  const a = DEMO.A, b = DEMO.B;
  return `<h5>기사 A · ${esc(a.outlet)} ${esc(a.section)}면 · ${esc(a.date)}</h5><b>${esc(a.title)}</b><p>${esc(a.body)}</p><p><a href="${a.url}" target="_blank" rel="noopener">원문 보기 ↗</a></p>
  <h5 style="margin-top:18px">기사 B · ${esc(b.outlet)} ${esc(b.section)}면 · ${esc(b.date)}</h5><b>${esc(b.title)}</b><p>${esc(b.body)}</p><p><a href="${b.url}" target="_blank" rel="noopener">원문 보기 ↗</a></p>
  <p class="srcnote">요약·재서술한 본문이에요. 서비스는 기사 전문을 띄우지 않고, 근거 카드(1~2문장 + 출처 + 원문 링크)로만 가져와요.</p>`;
}

// ───────────── the run ─────────────
let RUNNING = false;
const STATE = { sents: [], medium: 'webtoon' };
async function run() {
  if (RUNNING) return; RUNNING = true; $('#demo').disabled = $('#go').disabled = true;
  cardReset(); $('#log').innerHTML = ''; leadIdle(); boardIdle(); monIdle(); scrollIdle(); surfOff();
  try {
    // 0 — 관심 기사 탭
    setStep(0); duty('me'); camera('meDesk', 1.25);
    await A.me.say('계속 신경 쓰이던 기사, 이거 하나만 탭!', 2000);
    logit('me', `관심 기사 A를 탭 — ${DEMO.A.title}`, '탭');
    $('#src').innerHTML = srcHTML();
    await flyPaper(DEMO.A.title, 'meDesk', 'leadOut');
    // 1 — 팀장 배정
    setStep(1); duty('lead'); camera('leadOut', 1.3);
    await A.lead.walkTo('leadOut', { status: '기사 받는 중' });
    A.lead.think('배정 중');
    cardAdd(0, '관심 기사 A', `${DEMO.A.outlet} ${DEMO.A.section}면 · ${DEMO.A.title}`);
    await wait(900);
    surfOn(leadS);
    leadS.innerHTML = `<h4>오늘의 배정</h4>
      <div class="wl in"><i style="background:#3B82F6">리</i>테마·레마 → 다른 면 기사 연결 제안</div>
      <div class="wl in"><i style="background:#0F172A">나</i>두 기사를 엮어 막 쓰기</div>
      <div class="wl in"><i style="background:#8B5CF6">작</i>고치지 말고, 글자 그대로 번역</div>
      <div class="wl in"><i style="background:#EA580C">PD</i>흐름 · <i style="background:#64748B">팀</i>관점 · 리 근거 · 작 표현</div>`;
    leadClose.innerHTML = `<h6>팀장 · 오늘의 배정</h6>${[['리서처', '기사를 테마와 레마로 나누고, 레마로 이어지는 다른 면 기사를 연결 제안으로 띄운다'], ['나', '두 기사를 엮어 생각나는 대로 3~5문장을 쓴다. AI는 다듬지 않는다'], ['작가', '내 글을 고치지 않고 글자 그대로 웹툰으로 번역한다'], ['부서 전원', '각자 관점(흐름·근거·표현·관점)으로 코멘트. 대신 고쳐 쓰지 않는다']].map(([k, v]) => `<div class="li in"><b>${k}</b>${v}</div>`).join('')}<div class="li in guard">지켜야 할 선 · 기사 문장은 옮기지 않고 사실만 · 인용은 짧게 + 출처 · 원문 링크</div>`;
    show(leadClose); A.lead.say('리서처, 연결부터 찾아 줘. 쓰는 건 애널리스트 몫이야.', 2600);
    cardAdd(0, '배정', '리서처: 연결 제안 · 나: 막 쓰기 · 작가: 글자 그대로 번역 · 부서 전원: 관점별 코멘트');
    cardAdd(0, '지켜야 할 선', '사실만 가져오고 표현은 내가 쓴다 · 인용은 짧게 + 출처 · 원문 링크 · 대신 고쳐 쓰지 않는다');
    logit('lead', '부서별 배정과 코멘트 관점을 우선순위 보드에 적음', '보드');
    await wait(2400); show(leadClose, false);
    await A.lead.walkTo('board', { status: '리서처에게' });
    await handoff(A.lead, A.researcher, ctxChip(0, 'lead'), '이 기사, 다른 면이랑 엮을 수 있을까?', '레마부터 볼게요!');
    A.lead.walkTo('leadDesk', { ambient: true, after: '대기' });
    // 2 — 연결 제안
    setStep(2); duty('researcher'); camera('board', 1.45);
    await A.researcher.walkTo('board', { status: '연결 보드로' }); A.researcher.face('left'); A.researcher.think('테마 · 레마 나누는 중');
    surfOn(boardS);
    boardS.innerHTML = `<div class="clip a"><small>기사 A · 서울신문 사회면</small><b>세무사 수석, AI 부정행위 자백</b><span class="tg t">테마</span> 수석의 부정행위<br><span class="tg r">레마</span> 정직하게 준비한 수험생</div>
      <div class="clip b"><small>기사 B · 뉴시스 금융면</small><b>취업 위한 학원비 5년새 20% 올라</b><span class="tg t">테마</span> 준비하는 데 드는 비용</div>
      <svg class="string" viewBox="0 0 690 300" preserveAspectRatio="none"><path d="M262,150 C360,250 420,60 470,120" /></svg><div class="tack t1"></div><div class="tack t2"></div><div class="hookline">${esc(DEMO.link.hook)}</div>`;
    await wait(500); boardS.querySelector('.clip.a').classList.add('in'); await wait(1000);
    boardClose.innerHTML = `<h6>리서처 · 기사 A 테마/레마</h6>${DEMO.analysis.units.map(u => `<div class="li ${u.tr === '레마' ? 'rh' : ''}"><span class="k">${u.tr}</span>${esc(u.text)}</div>`).join('')}`;
    show(boardClose); for (const li of boardClose.querySelectorAll('.li')) { li.classList.add('in'); await wait(220); }
    cardAdd(1, '테마 / 레마', `테마: ${DEMO.analysis.theme} · 레마: ${DEMO.analysis.rheme}`);
    await wait(900); A.researcher.say('레마 ‘정직하게 준비한 수험생’ → 금융면으로 넘어가요', 2600);
    boardS.querySelector('.clip.b').classList.add('in'); await wait(700); boardS.classList.add('linked'); await wait(1200);
    boardClose.innerHTML = `<h6>연결 제안</h6><div class="li in"><span class="k">A</span>서울신문 사회면 · 세무사 수석, AI 부정행위 자백</div><div class="li in rh"><span class="k">레마</span>정직하게 준비한 수험생</div><div class="li in"><span class="k">B</span>뉴시스 금융면 · 취업 위한 학원비 5년새 20% 올라</div><div class="li in"><span class="k">왜</span>${esc(DEMO.link.why)}</div><div class="li in hook">“${esc(DEMO.link.hook)}”</div>`;
    cardAdd(1, '연결 제안 · 기사 B', `${DEMO.B.outlet} ${DEMO.B.section}면 · ${DEMO.B.title}`);
    cardAdd(1, '근거 카드', Object.values(DEMO.evidence).map(e => `${e.quote} (${e.outlet})`).join(' · '));
    logit('researcher', '레마로 다른 면의 기사 B를 이어 연결 제안 카드로 만듦', '연결 보드');
    await wait(2200); show(boardClose, false);
    camera('meDesk', 1.25);
    await A.researcher.walkTo('meLeft', { status: '연결 제안 전달' });
    await handoff(A.researcher, A.me, ctxChip(1, 'researcher'), '아직 아무도 이 둘을 안 엮었어요. 써 보실래요?', '오, 이렇게 이어진다고?');
    A.researcher.walkTo('researcherHome', { ambient: true, after: '대기' });
    const ok = await decide({ title: '연결 제안이 도착했어요', text: `${DEMO.A.outlet} 사회면 「${clip(DEMO.A.title, 26)}」 × ${DEMO.B.outlet} 금융면 「${clip(DEMO.B.title, 26)}」 — ${DEMO.link.hook}`,
      choices: [{ label: '이 연결로 써 볼게요', desc: '두 기사를 엮어 내 생각을 막 쓴다', value: 'go', rec: true }, { label: 'A만 보고 쓸게요', desc: '데모에서는 연결 제안으로 이어져요', value: 'go' }] });
    // 3 — 막 쓰기
    setStep(3); duty('me'); camera(null);
    const pad = await writePad();
    STATE.sents = pad.sents; STATE.medium = pad.medium;
    cardAdd(2, '내 초안', STATE.sents.map(s => s.text).join(' '), { hitl: true });
    logit('me', `초안 ${STATE.sents.length}문장 — AI는 받아쓰기만 하고 다듬지 않음`, '막 쓰기');
    A.me.say('다듬지 않고 일단 막 썼다!', 1800);
    // 4 — 번역해 보기
    setStep(4); duty('artist', 'me'); camera('scrollSpot', 1.35);
    await A.artist.walkTo('scrollSpot', { status: '번역하러' }); A.artist.face('right'); A.artist.think('글자 그대로 번역 중');
    surfOn(scrollS, monS);
    scrollS.innerHTML = '<div class="ws-cuts"></div>'; const wc = scrollS.querySelector('.ws-cuts');
    monS.innerHTML = '<div class="tl-h">흐름 타임라인 <span>위 → 아래</span></div><div class="tl live"></div><div class="tl-n">작가가 번역한 컷이 흘러오는 중</div>'; const tl = monS.querySelector('.tl');
    const tr = translateDraft(STATE.sents);
    for (const it of tr.items) {
      const d = el('i', it.type === 'gap' ? 'gap' : ''); if (it.type === 'cut' && it.cut.img) d.style.backgroundImage = `url(${it.cut.img})`; wc.append(d);
      const t = el('i', it.type === 'gap' ? 'gap' : ''); tl.append(t);
      await wait(520);
    }
    cardAdd(3, '웹툰체 번역', `${tr.items.filter(i => i.type === 'cut').length}컷 · 여백 ${tr.items.filter(i => i.type === 'gap').length}곳 · 작가는 고치지 않고 그대로 그림`);
    logit('artist', '내 초안을 글자 그대로 웹툰체로 번역 (말풍선·효과선은 문장 어조대로)', '번역');
    await A.artist.say('그대로 그렸어요. 이어 줄 문장이 없는 곳은 비워 뒀어요.', 2400);
    // 5~6 — 코멘트 + 고치기 (퇴고 화면)
    camera(null);
    Object.values(A).filter(a => a.id !== 'me').forEach((a, i) => setTimeout(() => a.walkTo(['meLeft', 'meRight', 'meBack', 'leadWatch'][i], { ambient: true, status: '코멘트하러' }), i * 350));
    const res = await Studio.open(STATE.sents, tr);
    // 7 — 브리핑 발행
    setStep(7); duty('lead', 'me');
    cardAdd(5, '고친 글', res.sents.map(s => s.text).join(' '), { hitl: true });
    cardAdd(6, '브리핑', `민재의 웹툰 브리핑 #3 · 라벨: 사실·출처 / 내 관점 / AI 연출 · 원문 링크 ${Object.keys(DEMO.evidence).length}개`);
    $('#stamp').hidden = false;
    logit('me', '발행 승인 — 민재의 웹툰 브리핑 #3', '발행');
    A.me.walkTo('stage', { status: '브리핑 발행' }); camera('stage', 1.3);
    setStep(8);
    await Reader.open(res);
  } finally {
    RUNNING = false; $('#demo').disabled = $('#go').disabled = false; duty(); camera(null); surfOff();
    for (const a of Object.values(A)) a.walkTo(a.d.home, { ambient: true, after: '대기' });
  }
}

// ───────────── 막 쓰기 pad (dock) ─────────────
function writePad() {
  return new Promise(res => {
    const box = $('#dockDecide'); $('#dockInput').hidden = true; box.hidden = false;
    const ev = Object.entries(DEMO.evidence);
    box.innerHTML = `<h3><span class="who">나의 차례</span>막 쓰기 — 다듬지 말고, 생각나는 대로 3~5문장</h3>
      <div class="pad">
        <div class="pad-l">
          <div class="pad-lab">시작 질문 칩</div><div class="qchips">${DEMO.questions.map(q => `<button type="button" class="qchip">${esc(q)}</button>`).join('')}</div>
          <textarea id="padText" placeholder="예) 세무사 시험 수석 합격자가 AI로 부정행위를 했다. …" rows="5"></textarea>
          <div class="pad-tools"><button type="button" class="btn ghost sm" id="padEx">예시 초안 넣기</button><button type="button" class="btn ghost sm" id="padVoice">🎙 말로 쓰기 (데모)</button><span class="pad-note">AI는 받아쓰기만 하고 다듬지 않아요</span></div>
        </div>
        <div class="pad-r">
          <div class="pad-lab">근거 카드 <small>탭하면 문장에 끌어와져요</small></div>
          ${ev.map(([k, e]) => `<button type="button" class="evc" data-k="${k}"><span class="evs ${e.src}">${e.src === 'A' ? '기사 A' : '기사 B'}</span><b>${esc(e.quote)}</b><small>${esc(e.outlet)} ${esc(e.section)} · 원문 링크</small></button>`).join('')}
        </div>
      </div>
      <div class="pad-lab" style="margin-top:12px">번역해 볼 매체</div>
      <div class="media">
        <button type="button" class="med on" data-m="webtoon"><b>웹툰체</b><span>매끄럽게 읽히는 글쓰기</span><small>신호: 여백</small></button>
        <button type="button" class="med" data-m="shorts"><b>숏츠체</b><span>시선을 끄는 글쓰기</span><small>신호: 넘기기 · 미리보기</small></button>
        <button type="button" class="med" data-m="podcast"><b>팟캐스트체</b><span>반문에도 흔들리지 않는 글쓰기</span><small>신호: 반문 · 미리보기</small></button>
      </div>
      <div class="inrow" style="margin-top:12px"><button class="btn" id="padGo" type="button">작가에게 번역 맡기기</button></div>`;
    const ta = $('#padText'); let medium = 'webtoon';
    box.querySelectorAll('.qchip').forEach(b => b.onclick = () => { ta.placeholder = b.textContent + ' — 이 질문에 답하듯 써 보세요'; ta.focus(); });
    box.querySelectorAll('.evc').forEach(b => b.onclick = () => { const e = DEMO.evidence[b.dataset.k]; const pos = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, pos) + e.quote.replace(/[“”]/g, '') + ta.value.slice(pos); ta.focus(); b.classList.add('used'); });
    $('#padEx').onclick = () => { ta.value = DEMO.draft.join(' '); };
    $('#padVoice').onclick = async () => { ta.value = ''; for (const ch of DEMO.draft.join(' ')) { ta.value += ch; await sleep(18); } };
    box.querySelectorAll('.med').forEach(b => b.onclick = () => {
      medium = b.dataset.m; box.querySelectorAll('.med').forEach(x => x.classList.toggle('on', x === b));
      if (medium !== 'webtoon') mediumPreview(medium);
    });
    $('#padGo').onclick = () => {
      const text = ta.value.trim() || DEMO.draft.join(' ');
      const parts = text.split(/(?<=[.!?。])\s+|\n+/).map(s => s.trim()).filter(Boolean).slice(0, 8);
      box.hidden = true; $('#dockInput').hidden = false;
      res({ sents: parts.map((t, i) => ({ id: 's' + (i + 1), text: t })), medium: 'webtoon' });
    };
    box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}
function mediumPreview(m) {
  const info = m === 'shorts'
    ? { t: '숏츠체 · 시선을 끄는 글쓰기', sig: '넘기기', d: '첫 3초에 핵심이 없으면 미리보기가 위로 밀려 다음 영상으로 넘어가요. 핵심을 첫 문장에 두었는지(두괄식 쓰기)를 기른다. 단, 첫 3초에는 본문에 있는 사실만 쓴다(낚시 금지).' }
    : { t: '팟캐스트체 · 반문에도 흔들리지 않는 글쓰기', sig: '반문', d: '레마가 이어진 면의 AI 게스트 교수가 내 글에 되물어요. 답할 근거 카드가 없으면 그 자리가 고칠 곳이에요. 주장마다 근거가 받쳐 주는지(받쳐 쓰기)를 기른다.' };
  toast(`${info.t} — 신호: ${info.sig}. ${info.d} 이번 데모는 웹툰체로 끝까지 보여 줘요${m === 'podcast' ? ' (팟캐스트 음성은 상단 ‘v1 편집국’에서 들을 수 있어요)' : ''}.`, 9000);
  setTimeout(() => document.querySelector('.med[data-m="webtoon"]')?.click(), 400);
}

$('#demo').addEventListener('click', run);
$('#form').addEventListener('submit', e => { e.preventDefault(); toast('지금 버전은 실제 기사 대신 데모 기사(세무사 수석 → 학원비)로 전체 과정을 보여 줘요.'); run(); });
