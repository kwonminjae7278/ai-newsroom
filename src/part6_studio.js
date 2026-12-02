// ───────────── 퇴고 화면: 왼쪽 내 글 ↔ 오른쪽 웹툰이 읽은 내 글 ─────────────
const Studio = (() => {
  const root = $('#studio');
  let sents = [], tr = null, seen = new Map(), opened = new Map(), resolved = new Set(), done = null, timer = null, busy = false, curRow = null;
  const keyOf = c => JSON.stringify([c.text, c.flag || '', c.mine || false]);
  const evOf = id => DEMO.evidence[id];
  function shell() {
    root.innerHTML = `<div class="st-top">
        <div class="st-t"><b>퇴고 화면</b><span class="mchip">웹툰체 · 매끄럽게 읽히는 글쓰기</span><span class="fold-hint">폴더블을 펼친 화면 · 왼쪽 내 글 / 오른쪽 웹툰이 읽은 내 글</span></div>
        <div class="st-prog"><span id="stLeft">번역 중…</span><i class="bar"><b id="stBar"></b></i></div>
        <button class="btn ghost sm" id="stEx" type="button">예시 수정 따라 하기</button>
        <button class="btn" id="stPub" type="button">브리핑 발행 →</button>
      </div>
      <div class="st-body">
        <div class="st-draft">
          <div class="st-lab">내 글 <small>문장을 눌러 바로 고치세요 · Enter = 새 문장</small></div>
          <div id="stRows"></div>
          <div class="st-lab" style="margin-top:16px">근거 카드 <small>사실은 가져오고, 표현은 내가 쓴다</small></div>
          <div class="st-ev">${Object.entries(DEMO.evidence).map(([k, e]) => `<div class="evc sm"><span class="evs ${e.src}">${e.src === 'A' ? '기사 A' : '기사 B'}</span><b>${esc(e.quote)}</b><small>${esc(e.outlet)} ${esc(e.section)} · <a href="${DEMO[e.src].url}" target="_blank" rel="noopener">원문 보기 ↗</a></small></div>`).join('')}</div>
        </div>
        <div class="st-fold" aria-hidden="true"></div>
        <div class="st-right">
          <div class="lead-sum" id="leadSum" hidden></div>
          <div class="wstrip" id="wstrip"></div>
        </div>
      </div>
      <div class="st-modal" id="stModal" hidden></div>`;
    $('#stEx').onclick = runExample;
    $('#stPub').onclick = publish;
    $('#wstrip').addEventListener('scroll', syncFromStrip, { passive: true });
  }
  // ── rows (my draft)
  function renderRows() {
    const box = $('#stRows'); box.innerHTML = '';
    const gaps = new Set(tr.items.filter(i => i.type === 'gap').map(i => i.after));
    sents.forEach((s, i) => {
      const r = el('div', 'row'); r.dataset.id = s.id;
      const ev = evOf(evidenceFor(s.text));
      r.innerHTML = `<span class="n">${i + 1}</span><div class="tx" contenteditable="true" spellcheck="false">${esc(s.text)}</div>${ev ? `<span class="evtag ${ev.src}">근거 · ${esc(ev.outlet)}</span>` : ''}`;
      const tx = r.querySelector('.tx');
      tx.addEventListener('input', () => { s.text = tx.textContent; schedule(); });
      tx.addEventListener('focus', () => { curRow = s.id; mark(s.id); scrollToCut(s.id); });
      tx.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); insertAfter(s.id, ''); }
        if (e.key === 'Backspace' && !tx.textContent.trim() && sents.length > 1) { e.preventDefault(); const k = sents.findIndex(x => x.id === s.id); sents.splice(k, 1); update(true); setTimeout(() => focusRow(sents[Math.max(0, k - 1)].id), 30); }
      });
      box.append(r);
      if (gaps.has(s.id)) { const b = el('button', 'slot'); b.type = 'button'; b.innerHTML = '<i></i>여백 — 이어 줄 한 문장을 여기에 쓰기'; b.onclick = () => insertAfter(s.id, ''); box.append(b); }
    });
  }
  let nid = 100;
  function insertAfter(id, text) { const k = sents.findIndex(x => x.id === id); const s = { id: 'n' + (++nid), text }; sents.splice(k + 1, 0, s); update(true); setTimeout(() => focusRow(s.id), 30); return s; }
  function focusRow(id) { const tx = root.querySelector(`.row[data-id="${id}"] .tx`); if (!tx) return; tx.focus(); const r = document.createRange(); r.selectNodeContents(tx); r.collapse(false); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
  function mark(id) { root.querySelectorAll('.row').forEach(r => r.classList.toggle('on', r.dataset.id === id)); root.querySelectorAll('.cutw').forEach(c => c.classList.toggle('on', c.dataset.id === id)); }
  function scrollToCut(id) { const c = root.querySelector(`.cutw[data-id="${id}"]`); const s = $('#wstrip'); if (c) s.scrollTo({ top: c.offsetTop - 70, behavior: 'smooth' }); }
  function syncFromStrip() {
    const s = $('#wstrip'), top = s.scrollTop + s.clientHeight * .35; let best = null;
    s.querySelectorAll('.cutw').forEach(c => { if (c.offsetTop <= top) best = c; });
    if (best && document.activeElement?.classList?.contains('tx') !== true) mark(best.dataset.id);
  }
  // ── strip (webtoon that read my draft)
  function pinNode(iss, state) {
    const p = el('div', 'cpin ' + state); p.dataset.k = iss.key;
    const av = iss.depts.map(d => `<img src="assets/${DEPTS[d].face}" alt="${DEPTS[d].name}" style="--c:${DEPTS[d].hex}">`).join('');
    p.innerHTML = `<div class="cp-h">${av}<b>${iss.depts.map(d => DEPTS[d].name).join(' · ')}</b><span>${esc(iss.view)}</span>${iss.depts.length > 1 ? '<em>겹친 코멘트 → 핀 하나</em>' : ''}</div><p>${esc(iss.text)}</p><div class="cp-ok">해결 ✓ 다시 그려졌어요</div>`;
    return p;
  }
  function renderStrip(first) {
    const strip = $('#wstrip'); const keep = new Map(); let idx = 0;
    const frag = document.createDocumentFragment();
    for (const it of tr.items) {
      if (it.type === 'cut') {
        const k = keyOf(it.cut); const old = seen.get(it.id);
        let w;
        if (old && old.k === k) { w = old.node; w.querySelector('.wt-panel').dataset.n = ++idx; }
        else {
          w = el('div', 'cutw'); w.dataset.id = it.id; const p = renderPanel(it.cut, idx++);
          if (it.cut.ev) p.append(el('span', 'evdot'));
          if (it.cut.mine) p.append(el('span', 'minechip', '내 관점'));
          w.append(p, el('div', 'pins'));
          w.onclick = () => focusRow(it.id);
          if (!first) redraw(w, !!old);
          else { w.classList.add('appear'); }
        }
        keep.set(it.id, { k, node: w }); frag.append(w);
      } else {
        const old = seen.get(it.id); let w = old?.node;
        if (!w) { w = el('div', 'cutw gapw'); w.dataset.id = it.id; w.append(gapPanel(it.id), el('div', 'pins')); w.onclick = () => { const after = it.after; const s = insertAfter(after, ''); }; }
        keep.set(it.id, { k: 'gap', node: w }); frag.append(w);
      }
    }
    strip.innerHTML = ''; strip.append(frag); seen = keep;
  }
  function redraw(w, changed) {
    const p = w.querySelector('.wt-panel'); w.classList.add('rough');
    const tag = el('div', 'rtag', changed ? '고친 구간 · 러프 콘티' : '새 문장 · 러프 콘티'); p.append(tag);
    logit('artist', changed ? '고친 문장이 맡은 컷만 다시 그리는 중 (러프 → 완성)' : '새 문장을 컷으로 그리는 중', '실시간');
    setTimeout(() => { tag.textContent = '완성 컷'; w.classList.remove('rough'); w.classList.add('fresh'); setTimeout(() => { tag.remove(); w.classList.remove('fresh'); }, 1400); }, 1500 + Math.random() * 600);
  }
  function renderPins(animate) {
    root.querySelectorAll('.pins').forEach(p => p.innerHTML = '');
    for (const iss of tr.issues) {
      opened.set(iss.key, iss);
      const host = root.querySelector(`.cutw[data-id="${iss.target}"] .pins`); if (!host) continue;
      const n = pinNode(iss, 'open'); if (animate) n.classList.add('pop'); host.append(n);
    }
    // resolved ones show a short check where the cut still exists
    for (const [k, iss] of opened) if (!tr.issues.find(i => i.key === k) && !resolved.has(k)) {
      resolved.add(k); logit(iss.depts[0], `코멘트 해결 — ${iss.view}`, '퇴고');
      const host = root.querySelector(`.cutw[data-id="${iss.target}"] .pins`) || root.querySelector(`.cutw[data-id="${iss.target.replace('gap:', '')}"] .pins`);
      if (host) { const n = pinNode(iss, 'done'); host.append(n); setTimeout(() => n.remove(), 3200); }
      toast(`${iss.depts.map(d => DEPTS[d].name).join('·')} 코멘트 해결 — ${iss.view}`, 2200);
    }
    renderLead(); progress();
  }
  function renderLead() {
    const box = $('#leadSum'); if (box.hidden) return;
    const all = [...opened.values()].sort((a, b) => a.order - b.order);
    box.innerHTML = `<img src="assets/tt_lead_face.webp" alt=""><div><b>팀장 · 오늘 먼저 고칠 순서</b><ol>${all.map(i => `<li class="${resolved.has(i.key) ? 'ok' : ''}"><span style="--c:${DEPTS[i.depts[0]].hex}">${esc(i.view)}</span>${esc(clip(i.text, 34))}</li>`).join('')}</ol></div>`;
  }
  function progress() {
    const open = tr.issues.length, total = Math.max(opened.size, 1);
    $('#stLeft').textContent = open ? `고칠 곳 ${open}` : '고칠 곳 0 · 발행할 수 있어요';
    $('#stBar').style.width = ((total - open) / total * 100) + '%';
    $('#stPub').classList.toggle('ready', !open);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(() => update(false), 650); }
  function update(rows) {
    sents = sents.filter((s, i) => s.text.trim() || root.querySelector(`.row[data-id="${s.id}"] .tx`) === document.activeElement || rows);
    const live = sents.filter(s => s.text.trim());
    tr = translateDraft(live);
    const focusId = document.activeElement?.closest?.('.row')?.dataset.id;
    if (rows) renderRows(); else {
      // keep the caret: only re-render rows when the gap slots changed
      const gapsNow = tr.items.filter(i => i.type === 'gap').map(i => i.after).join();
      const gapsDom = [...root.querySelectorAll('.slot')].map(b => b.previousElementSibling?.dataset.id).join();
      if (gapsNow !== gapsDom) { renderRows(); if (focusId) focusRow(focusId); }
      root.querySelectorAll('.row').forEach(r => { const s = sents.find(x => x.id === r.dataset.id); const ev = s && evOf(evidenceFor(s.text)); let t = r.querySelector('.evtag'); if (ev && !t) { t = el('span', 'evtag ' + ev.src); r.append(t); } if (t) { if (ev) { t.className = 'evtag ' + ev.src; t.textContent = '근거 · ' + ev.outlet; } else t.remove(); } });
    }
    renderStrip(false); renderPins(false);
    if (focusId) mark(focusId);
  }
  async function typeInto(tx, text) {
    tx.focus(); tx.textContent = ''; for (const ch of text) { tx.textContent += ch; await sleep(28); }
    tx.dispatchEvent(new Event('input'));
  }
  async function runExample() {
    if (busy) return; busy = true; $('#stEx').disabled = true;
    try {
      for (const f of DEMO.fixes) {
        const base = sents.filter(s => /^s\d+$/.test(s.id));
        if (f.kind === 'insert') {
          const after = base[f.after]; if (!after || sents.some(s => s.text === f.text)) continue;
          toast(`예시 수정 · ${f.why}`, 2600);
          const s = insertAfter(after.id, ''); await sleep(250);
          await typeInto(root.querySelector(`.row[data-id="${s.id}"] .tx`), f.text);
        } else {
          const tgt = base[f.at]; if (!tgt || tgt.text === f.text) continue;
          toast(`예시 수정 · ${f.why}`, 2600);
          const tx = root.querySelector(`.row[data-id="${tgt.id}"] .tx`); tx.classList.add('sel'); await sleep(400); tx.classList.remove('sel');
          tgt.text = ''; await typeInto(tx, f.text); tgt.text = f.text;
        }
        await sleep(2600);
      }
    } finally { busy = false; $('#stEx').disabled = false; }
  }
  function publish() {
    const open = tr.issues.length; const m = $('#stModal'); m.hidden = false;
    const live = sents.filter(s => s.text.trim());
    const cuts = tr.items.filter(i => i.type === 'cut').map(i => i.cut);
    const facts = cuts.filter(c => c.ev).length, mine = cuts.filter(c => c.mine).length;
    m.innerHTML = `<div class="sm-card"><div class="sm-h"><img src="assets/tt_lead_face.webp" alt=""><div><b>팀장 · 발행 전 검수</b><small>사실과 의견이 섞이지 않았는지, 출처가 따라가는지</small></div></div>
      ${open ? `<div class="sm-warn">아직 고칠 곳이 ${open}개 남았어요. 그대로 발행하면 독자도 같은 자리에서 멈칫해요.</div>` : ''}
      <ul class="sm-list"><li class="${facts ? 'ok' : ''}"><span class="lb f">사실·출처</span>근거 카드가 붙은 컷 ${facts}개 · 원문 링크 함께</li><li class="${mine ? 'ok' : ''}"><span class="lb m">내 관점</span>내 의견이라고 밝힌 컷 ${mine}개</li><li class="ok"><span class="lb a">AI 연출</span>그림은 AI 싱크탱크 작가가 연출 · 크레딧에 표시</li><li class="ok"><span class="lb c">크레딧</span>글 민재 · 그림 AI 작가 · 근거 ${new Set(cuts.map(c => c.ev).filter(Boolean)).size}건</li></ul>
      <div class="sm-name">민재의 웹툰 브리핑 <b>#3</b></div>
      <div class="inrow"><button class="btn" id="smGo" type="button">발행 승인 (나)</button><button class="btn ghost" id="smBack" type="button">조금 더 고칠게요</button></div></div>`;
    $('#smBack').onclick = () => { m.hidden = true; };
    $('#smGo').onclick = () => {
      m.innerHTML = '<div class="pubstamp">발행<small>민재의 웹툰 브리핑 #3</small></div>';
      setTimeout(() => { root.hidden = true; m.hidden = true; $('#main').classList.remove('studying'); const d = done; done = null; d && d({ sents: live, cuts }); }, 1300);
    };
  }
  async function open(initial, tr0) {
    sents = initial.map(s => ({ ...s })); tr = tr0; seen = new Map(); opened = new Map(); resolved = new Set();
    shell(); root.hidden = false; $('#main').classList.add('studying'); renderRows(); renderStrip(true);
    // cuts arrive from top to bottom
    const ws = [...root.querySelectorAll('.cutw')]; ws.forEach(w => w.classList.add('pre'));
    for (const w of ws) { w.classList.remove('pre'); await wait(380); }
    $('#stLeft').textContent = '부서 직원들이 읽는 중…';
    // 5 — 코멘트: each department reads it with its own eyes
    setStep(5); duty('pd', 'artist', 'researcher', 'lead');
    for (const iss of tr.issues) {
      await wait(900);
      const host = root.querySelector(`.cutw[data-id="${iss.target}"] .pins`); opened.set(iss.key, iss);
      if (host) { host.append(Object.assign(pinNode(iss, 'open'), {})); host.lastChild.classList.add('pop'); }
      const c = root.querySelector(`.cutw[data-id="${iss.target}"]`); if (c) $('#wstrip').scrollTo({ top: c.offsetTop - 80, behavior: 'smooth' });
      logit(iss.depts[0], `${iss.view} 코멘트 — ${clip(iss.text, 40)}`, '코멘트');
      A[iss.depts[0]]?.sayNow(clip(iss.text, 30), 2200);
      progress();
    }
    await wait(800);
    $('#leadSum').hidden = false; renderLead();
    cardAdd(4, '부서 코멘트', [...opened.values()].map(i => `${i.depts.map(d => DEPTS[d].name).join('·')}(${i.view})`).join(' · ') + ' — 대신 고쳐 쓰지 않고 짚기만');
    cardAdd(4, '팀장 정리', '오늘 먼저 고칠 순서: 흐름(여백) → 근거·표현 → 관점');
    logit('lead', '코멘트가 몰려서 오늘 먼저 고칠 순서를 정리', '우선순위');
    $('#wstrip').scrollTo({ top: 0, behavior: 'smooth' });
    setStep(6); duty('me'); progress();
    toast('여백을 탭하면 두 문장 사이로 커서가 가요. 고치는 대로 그 컷만 다시 그려져요.', 5200);
    return new Promise(res => { done = res; });
  }
  return { open };
})();

// ───────────── 구독자 화면: 접으면 웹툰, 펼치면 원고 ─────────────
const Reader = (() => {
  const root = $('#reader'), rd = $('#rd'); let done = null, wants = 0;
  function backOf(cut) {
    if (cut.mine) return { html: '<b>내 관점</b><span>기사에 없는, 애널리스트 민재의 해석이에요</span>', cls: 'mineback' };
    const e = DEMO.evidence[cut.ev]; if (!e) return { html: '<b>근거 없음</b><span>이 문장에는 근거 카드가 없어요</span>', cls: 'noev' };
    return { html: `<b>${esc(e.quote)}</b><span>${esc(e.outlet)} ${esc(e.section)}</span><a href="${DEMO[e.src].url}" target="_blank" rel="noopener">원문 보기 ↗</a>`, cls: '' };
  }
  function flip(node, cut) {
    if (node.classList.contains('flipping')) return;
    node.classList.add('flipping');
    setTimeout(() => {
      if (!node.dataset.front) { node.dataset.front = node.innerHTML; const b = backOf(cut); node.innerHTML = `<div class="back ${b.cls}">${b.html}</div>`; node.classList.add('is-back'); }
      else { node.innerHTML = node.dataset.front; delete node.dataset.front; node.classList.remove('is-back'); }
      node.classList.remove('flipping'); node.classList.add('flipin'); setTimeout(() => node.classList.remove('flipin'), 260);
    }, 230);
  }
  async function open(res) {
    const cuts = res.cuts;
    rd.innerHTML = `<div class="rd-top"><button class="btn ghost" id="rdClose" type="button">← 싱크탱크로 돌아가기</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="rdFold" type="button">원고 펼치기</button><button class="btn" id="rdNext" type="button">↺ B를 관심 기사로 이어 보기</button></div></div>
      <div class="rd-wrap"><div class="rd-main">
        <div class="titlecard"><small>구독자 화면 · 민재 채널</small><h2>민재의 웹툰 브리핑 #3</h2><p>1인 애널리스트 민재 · 나만의 AI 싱크탱크</p>
          <div class="chainline"><span>서울신문 사회면</span><span class="r">레마 ‘정직하게 준비한 수험생’</span><span>뉴시스 금융면</span></div>
          <div class="labels"><span class="lb f">사실·출처</span><span class="lb m">내 관점</span><span class="lb a">AI 연출</span></div></div>
        <div class="tapguide"><i></i>말풍선이나 해설 박스를 탭하면 그 모양 그대로 뒤집혀 근거가 보여요 · 모서리 점 = 근거가 있는 컷</div>
        <div class="strip" id="rdStrip"></div>
        <div class="rd-sec"><h4>크레딧</h4><p>글 · 민재(1인 애널리스트) &nbsp;|&nbsp; 그림 · AI 싱크탱크 작가 (AI 연출) &nbsp;|&nbsp; 근거 · ${[...new Set(cuts.map(c => c.ev).filter(Boolean))].map(k => { const e = DEMO.evidence[k]; return `<a href="${DEMO[e.src].url}" target="_blank" rel="noopener">${esc(e.outlet)} ${esc(e.section)}</a>`; }).join(', ')}</p></div>
        <div class="rd-sec"><h4>바깥으로 내보내기 <small>크레딧과 원문 링크가 함께 따라가요</small></h4><div class="exports"><button type="button" data-x="인스타 캐러셀">인스타 캐러셀</button><button type="button" data-x="블로그">블로그</button><button type="button" data-x="유튜브 쇼츠·릴스" class="off">유튜브 쇼츠·릴스 <small>숏츠체</small></button><button type="button" data-x="오디오 플랫폼" class="off">오디오 플랫폼 <small>팟캐스트체</small></button></div></div>
      </div><aside class="rd-ms" id="rdMs" hidden><h4>원고 <small>애널리스트 민재가 쓴 글</small></h4>${res.sents.map((s, i) => { const e = DEMO.evidence[evidenceFor(s.text)]; return `<p><span class="n">${i + 1}</span>${esc(s.text)}${e ? `<em>근거 · ${esc(e.outlet)} ${esc(e.quote)}</em>` : ''}</p>`; }).join('')}</aside></div>`;
    const strip = $('#rdStrip');
    cuts.forEach((c, i) => {
      const w = el('div', 'rcut'); const p = renderPanel(c, i); if (c.ev) p.append(el('span', 'evdot'));
      p.append(el('span', 'aichip', 'AI 연출'));
      if (c.mine) p.append(el('span', 'minechip', '내 관점'));
      p.querySelectorAll('.wt-cap, .wt-b').forEach(n => { n.classList.add('flippable'); n.addEventListener('click', ev => { ev.stopPropagation(); flip(n, c); }); });
      const q = el('button', 'want', '근거 궁금해요'); q.type = 'button'; q.onclick = () => { wants++; q.classList.add('on'); q.textContent = '근거 궁금해요 · 전달됨'; toast('애널리스트에게 다음 브리핑의 신호로 전달했어요.', 2400); };
      w.append(p, q); strip.append(w);
    });
    rd.querySelectorAll('.exports button').forEach(b => b.onclick = () => toast(b.classList.contains('off') ? `${b.dataset.x}는 ${b.querySelector('small').textContent}로 번역했을 때 열려요.` : `${b.dataset.x}용으로 컷을 나누고, 크레딧과 원문 링크를 붙여 내보낼 준비가 됐어요 (데모).`, 3400));
    $('#rdFold').onclick = () => { const ms = $('#rdMs'); ms.hidden = !ms.hidden; $('#rdFold').textContent = ms.hidden ? '원고 펼치기' : '원고 접기'; rd.classList.toggle('wide', !ms.hidden); };
    root.classList.add('show'); rd.scrollTop = 0;
    return new Promise(res => {
      done = res;
      const close = () => { root.classList.remove('show'); const d = done; done = null; d && d(); };
      $('#rdClose').onclick = close;
      $('#rdNext').onclick = () => { close(); toast('레마 릴레이: 기사 B의 레마 ‘20대 교육비 증가율 2배’가 다음 연결 제안이 돼요. (데모는 여기까지)', 6000); };
    });
  }
  return { open };
})();
