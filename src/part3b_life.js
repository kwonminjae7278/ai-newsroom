// ───────────── office life: everyone keeps moving and talking ─────────────
let STAGE = -1;
const DUTY = new Set();
function duty(...ids) { DUTY.clear(); ids.forEach(i => DUTY.add(i)); }
function onDuty(...ids) { ids.forEach(i => DUTY.add(i)); }
function offDuty(...ids) { ids.forEach(i => DUTY.delete(i)); }

const AREA = {
  lead: [SPOTS.leadDesk, SPOTS.leadOut, SPOTS.leadWatch],
  researcher: [SPOTS.researcherHome, SPOTS.board, SPOTS.boardWatch],
  pd: [SPOTS.pdHome, SPOTS.pdOut],
  artist: [SPOTS.artistHome, SPOTS.artistOut, SPOTS.scrollSpot],
  me: [SPOTS.meDesk]
};
const SOCIAL = [SPOTS.hub, SPOTS.meRight, SPOTS.meBack, SPOTS.leadWatch];

const LINES = {
  '-1': {
    lead: ['오늘은 어떤 기사가 올까', '우선순위 보드 정리 중', '생각은 애널리스트가, 나머지는 우리가', '발행 전 검수표 준비 완료'],
    researcher: ['연결 보드에 핀 새로 꽂았어요', '테마, 레마… 다른 면은 어디로 이어질까', '근거 카드 양식 점검 중', '빨간 실 넉넉히 감아 뒀어요'],
    pd: ['위에서 아래로, 흐름이 끊기는 데를 본다', '여백 찾는 눈 풀어 두는 중', '타임라인 깨끗하게 비워 뒀어요', '오늘은 숏츠 반응도 볼까'],
    artist: ['내 글 그대로 그린다, 고치지 않고', '말풍선 4종 세팅 끝', '효과선은 내용이 부를 때만', '두루마리 새 종이 걸어 뒀어요'],
    me: ['오늘은 뭘 엮어 볼까', '관심 기사 하나만 골라 보자']
  },
  0: { lead: ['들어왔다!'], researcher: ['어느 면 기사예요?'], pd: ['오, 새 기사'], artist: ['무슨 이야기지?'], me: ['이거 계속 신경 쓰였어'] },
  1: { lead: ['부서별로 한 줄씩', '코멘트 관점부터 정해 두자'], researcher: ['배정 기다리는 중'], pd: ['흐름은 제가 볼게요'], artist: ['번역 준비 완료'], me: ['내가 쓸 차례가 오겠지'] },
  2: { lead: ['레마가 바통이야'], researcher: ['아직 아무도 이 둘을 안 엮었어요', '빨간 실 연결 중…'], pd: ['어느 면으로 넘어갈까'], artist: ['배경은 시험장이 어울리려나'], me: ['두 기사가 이렇게 이어진다고?'] },
  3: { lead: ['다듬지 말고 막 써도 돼'], researcher: ['근거 카드는 왼쪽에 있어요'], pd: ['기다리는 중'], artist: ['펜 잡고 대기'], me: ['생각나는 대로 다섯 줄…', '시작 질문 칩 써 볼까'] },
  4: { lead: ['작가가 번역 중이야'], researcher: ['수치 출처 붙어 있죠?'], pd: ['내려 보면서 볼게요'], artist: ['글자 그대로 그리는 중…', '이 문장은 사각형 말풍선이네'], me: ['내 글이 웹툰이 된다'] },
  5: { lead: ['코멘트가 많네, 순서 정리할게'], researcher: ['폭등은 기사에 없는 말이에요'], pd: ['여기 여백이 있어요'], artist: ['효과선이 너무 세요'], me: ['아 여기서 끊기는구나'] },
  6: { lead: ['여백부터 고쳐 봐요'], researcher: ['근거랑 맞춰 볼게요'], pd: ['오, 이어졌다'], artist: ['다시 그리는 중!'], me: ['고치는 대로 바뀐다'] },
  7: { lead: ['사실과 의견 구분 확인'], researcher: ['원문 링크 붙였어요'], pd: ['내보내기 준비'], artist: ['크레딧 넣었어요'], me: ['발행은 내가 누른다'] },
  8: { lead: ['좋은 브리핑이었어', 'B의 레마가 다음 소재야'], researcher: ['다음 연결도 찾아 둘게요'], pd: ['흐름 좋았어요'], artist: ['다음엔 숏츠로도 그려 볼까요'], me: ['내 생각이 정리됐다'] }
};
const CHATS = {
  '-1': [['오늘 연결 보드 봤어요?', '빨간 실이 또 늘었던데요'], ['커피 한 잔?', '좋아요, 라떼로!'], ['여백 찾는 거 재밌어요', '고치는 건 애널리스트 몫!'], ['숏츠는 언제 해요?', '다음 실험 때요!']],
  run: [['지금 카드 몇 버전이에요?', 'v{v}! 계속 쌓이는 중'], ['우리가 대신 고쳐 주면 안 되죠?', '안 되죠, 짚어만 줘요'], ['코멘트 겹치면?', '핀 하나로 묶어요'], ['애널리스트 차례예요', '조용히 기다리자']],
  8: [['수고했어요!', '다음 기사도 가 보죠'], ['발행 반응 좋을 듯', '근거가 탄탄했어요']]
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const lineFor = ag => pick(LINES[STAGE]?.[ag.id] || LINES['-1'][ag.id]);
const isFree = ag => !DUTY.has(ag.id) && !ag.walking && !ag.chatting;
const ambientCount = () => Object.values(A).filter(a => a.sayEl.classList.contains('show') && a.ambientSay).length;
let lastChat = 0;

function nearPoint(ag) {
  const pts = AREA[ag.id].filter(p => Math.hypot((p[0] - ag.x) * 1.79, p[1] - ag.y) > 0.03);
  return pick(pts.length ? pts : AREA[ag.id]);
}
async function chatWith(a, b) {
  a.chatting = b.chatting = true; lastChat = performance.now();
  try {
    const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    const spot = SOCIAL.reduce((m, p) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) < Math.hypot(m[0] - mid[0], m[1] - mid[1]) ? p : m, SOCIAL[0]);
    const left = a.x <= b.x;
    const pa = [spot[0] + (left ? -0.026 : 0.026), spot[1] + 0.006], pb = [spot[0] + (left ? 0.026 : -0.026), spot[1] - 0.006];
    const [ok1, ok2] = await Promise.all([a.walkTo(pa, { ambient: true, status: '잡담하러' }), (async () => { await wait(300 + Math.random() * 500); return b.walkTo(pb, { ambient: true, status: '잡담하러' }); })()]);
    if (!ok1 || !ok2 || DUTY.has(a.id) || DUTY.has(b.id)) return;
    a.faceTo(b); b.faceTo(a); a.el.classList.add('chat'); b.el.classList.add('chat');
    const pool = STAGE === -1 ? CHATS['-1'] : STAGE === 8 ? CHATS[8] : CHATS.run;
    const [l1, l2] = pick(pool).map(t => esc(t.replace('{v}', Math.max(0, CARD.ver))));
    a.mutter(l1, 2600); await wait(1100);
    if (DUTY.has(b.id)) return;
    b.mutter(l2, 2400); await wait(2600);
    if (Math.random() < .5 && !DUTY.has(a.id)) { a.mutter(pick(['ㅋㅋ 그러게요', '맞아요', '오 좋네요', '그럼 이따 봐요']), 1500); await wait(1500); }
  } finally {
    a.chatting = b.chatting = false; a.el.classList.remove('chat'); b.el.classList.remove('chat');
    for (const ag of [a, b]) if (!DUTY.has(ag.id)) { const back = nearPoint(ag); setTimeout(() => { if (!DUTY.has(ag.id) && !ag.chatting) ag.walkTo(back, { ambient: true, after: STAGE === -1 || STAGE === 8 ? '대기' : ag.task }); }, 300 + Math.random() * 700); }
  }
}
async function lifeLoop(ag) {
  await sleep(600 + Math.random() * 2400);
  for (;;) {
    await wait(2000 + Math.random() * 3600);
    if (document.hidden || ag.walking || ag.chatting) continue;
    const idle = performance.now() - ag.lastAct;
    if (DUTY.has(ag.id)) {   // directed agents only mutter while they are left waiting
      if (idle > 4200 / SPEED && Math.random() < .42 && ambientCount() < 2) ag.mutter(esc(lineFor(ag)), 2300);
      continue;
    }
    const r = Math.random();
    if (ag.id === 'me') { if (r < .3 && ambientCount() < 2) ag.mutter(esc(lineFor(ag)), 2300); continue; }
    if (r < .34) await ag.walkTo(nearPoint(ag), { ambient: true });
    else if (r < .62) { if (ambientCount() < 2) ag.mutter(esc(lineFor(ag)), 2300); }
    else if (r < .84 && performance.now() - lastChat > 8000 / SPEED) {
      const mates = Object.values(A).filter(o => o !== ag && o.id !== 'me' && isFree(o));
      if (mates.length) await chatWith(ag, pick(mates));
    } else ag.face(Math.random() < .5 ? 'left' : 'right');
  }
}
// keep overlapping bubbles apart: when two talking agents stand close, push the bubbles sideways
function layoutBubbles() {
  const ags = Object.values(A); ags.forEach(a => a.sayEl.classList.remove('sl', 'sr'));
  const vis = ags.filter(a => a.sayEl.classList.contains('show'));
  for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
    const a = vis[i], b = vis[j];
    if (Math.abs(a.x - b.x) < 0.14 && Math.abs(a.y - b.y) < 0.2) { const [l, r] = a.x <= b.x ? [a, b] : [b, a]; l.sayEl.classList.add('sl'); r.sayEl.classList.add('sr'); }
  }
}
setInterval(layoutBubbles, 120);
Object.values(A).forEach(lifeLoop);
