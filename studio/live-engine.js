/* 나만의 AI 싱크탱크 · Live Engine (GPT-Live 음성 대화 기술 레이어)
 * 화면(GUI)과 분리된 엔진. GUI는 아래 API만 쓰면 되므로, 디자인을 바꿔도 이 파일은 그대로 둔다.
 *
 *   ThinkTankLive.start({ endpoint, code, context })   // 대화 시작 (마이크 권한 요청)
 *   ThinkTankLive.stop()                                // 대화 끝내기
 *   ThinkTankLive.on(event, handler)                    // 이벤트 구독
 *   ThinkTankLive.state                                 // 'idle' | 'connecting' | 'live' | 'closed' | 'error'
 *
 * 이벤트
 *   'status'      ({ state, label, mode })   연결 상태가 바뀔 때
 *   'guest-delta' ({ text, full })           게스트가 말하는 중 (자막 조각)
 *   'guest'       ({ text })                 게스트 한 마디가 끝났을 때
 *   'user'        ({ text })                 내가 한 말이 받아 적혔을 때
 *   'error'       ({ message })              연결 실패 등
 *   'raw'         (event)                    서버에서 온 원본 이벤트 (디버그용)
 *
 * context 예시
 *   { sentences: ['문장1', ...], rebuttals: [{ i: 1, word: '가장' }], gaps: [{ after: 0 }],
 *     evidence: [{ src: '근거 B · 뉴시스 금융면', text: '…' }], guest: '금융면 관점의 금융학 교수' }
 */
(function () {
  const ERR = {
    wrong_code: "접속 코드가 달라요",
    origin_not_allowed: "이 사이트 주소가 서버에 등록되지 않았어요",
    server_not_configured: "서버에 API 키가 설정되지 않았어요",
    both_failed: "GPT-Live와 대체 모델 모두 연결하지 못했어요 (API 권한을 확인해 주세요)",
    live_failed: "GPT-Live에 연결하지 못했어요",
  };
  const handlers = {};
  const S = { pc: null, dc: null, stream: null, audio: null, mode: null, guestBuf: "", state: "idle" };

  function emit(ev, data) { (handlers[ev] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }
  function setState(state, label) { S.state = state; emit("status", { state, label, mode: S.mode }); }
  function waitIce(pc) {
    return new Promise(res => {
      if (pc.iceGatheringState === "complete") return res();
      const t = setTimeout(res, 3000);
      pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); res(); } });
    });
  }
  function cleanup() {
    try { S.pc && S.pc.close(); } catch (e) {}
    try { S.stream && S.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    if (S.audio) S.audio.srcObject = null;
    Object.assign(S, { pc: null, dc: null, stream: null, audio: null, guestBuf: "" });
  }

  // GPT-Live / Realtime 이벤트 이름이 조금 달라도 받아 낼 수 있게 느슨하게 해석한다
  function handle(e) {
    if (!e || typeof e !== "object") return;
    emit("raw", e);
    for (const k of ["event", "response_event"]) if (e[k] && typeof e[k] === "object" && e[k].type) handle(e[k]);
    const t = String(e.type || "");
    if (t === "session.started") setState("live", "대화 중");
    if (t === "session.closed") { setState("closed", "종료"); cleanup(); return; }
    if (!/transcri/.test(t)) return;
    const fin = /completed|done/.test(t);
    if (/input/.test(t)) {
      const txt = (e.transcript || e.text || "").trim();
      if (fin && txt) emit("user", { text: txt });
      return;
    }
    if (/delta/.test(t) && typeof e.delta === "string") {
      S.guestBuf += e.delta;
      emit("guest-delta", { text: e.delta, full: S.guestBuf });
      return;
    }
    if (fin) {
      const full = (e.transcript || e.text || S.guestBuf || "").trim();
      S.guestBuf = "";
      if (full) emit("guest", { text: full });
    }
  }

  async function start({ endpoint, code, context }) {
    if (S.state === "connecting" || S.state === "live") return;
    const ep = String(endpoint || "").trim().replace(/\/$/, "");
    if (!ep) { emit("error", { message: "중계 서버 주소가 없어요" }); return; }
    if (!navigator.mediaDevices || !window.RTCPeerConnection) { emit("error", { message: "이 브라우저는 음성 대화를 지원하지 않아요" }); return; }
    setState("connecting", "연결 중");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const pc = new RTCPeerConnection();
      const audio = document.createElement("audio"); audio.autoplay = true;
      pc.ontrack = e => { audio.srcObject = e.streams[0]; };
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      const dc = pc.createDataChannel("oai-events");
      dc.onmessage = m => { try { const j = JSON.parse(m.data); console.debug("[live]", j.type); handle(j); } catch (_) {} };
      dc.onopen = () => { if (S.mode === "realtime") dc.send(JSON.stringify({ type: "response.create" })); };
      pc.onconnectionstatechange = () => {
        if (/failed|closed|disconnected/.test(pc.connectionState) && S.state === "live") { setState("closed", "연결 끊김"); cleanup(); }
      };
      Object.assign(S, { pc, dc, stream, audio });
      await pc.setLocalDescription(await pc.createOffer());
      await waitIce(pc);
      const res = await fetch(ep + "/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sdp: pc.localDescription.sdp, code, ...(context || {}) }),
      });
      let j = {}; try { j = await res.json(); } catch (_) {}
      if (!res.ok || !j.sdp) throw new Error(ERR[j.error] || j.error || "알 수 없는 오류");
      S.mode = j.mode;
      await pc.setRemoteDescription({ type: "answer", sdp: j.sdp });
      setState("live", j.mode === "live" ? "GPT-Live 대화 중" : "Realtime 대화 중");
    } catch (e) {
      cleanup(); setState("error", "연결 실패");
      emit("error", { message: e && e.message ? e.message : String(e) });
    }
  }

  function stop() {
    try { if (S.dc && S.dc.readyState === "open" && S.mode === "live") S.dc.send(JSON.stringify({ type: "session.close" })); } catch (e) {}
    setState("closed", "종료");
    setTimeout(cleanup, 600);
  }

  window.ThinkTankLive = {
    start, stop,
    on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); return () => { handlers[ev] = handlers[ev].filter(f => f !== fn); }; },
    get state() { return S.state; },
    _handle: handle, // 테스트용
  };
})();
