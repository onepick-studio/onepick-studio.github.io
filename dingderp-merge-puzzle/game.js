/* ============================================================
   띵띵이·헤벌멍 합치기 퍼즐 - 메인 게임 루프 & UI (game.js)
   ------------------------------------------------------------
   - 무한 모드 (점수에 따라 LV.1 → LV.5 실시간 난이도 상승)
   - 스테이지 모드 (5단계 목표 & 기믹 스테이지)
   - 보상형 광고 아이템 (흔들기 · 하나 지우기 · 이어하기) + 전면 광고 + 광고 제거
   ============================================================ */
(function () {
  const C = window.DDChars;
  const P = window.DDPhysics;
  const TIERS = C.TIERS;
  const INK = C.INK;

  const W = 450;
  const H = 800;
  const BOX = { left: 34, top: 184, width: 382, height: 462, right: 416, bottom: 646 };
  const DROP_Y = 148;

  const LS_BEST = "dingderp_merge_best";
  const LS_STAGES = "dingderp_merge_stages_v1";

  const STAGES = [
    {
      id: 1, title: "볼빵이 대소동", sub: "헤벌멍 1마리 만들기",
      badge: "쉬움", color: "#A9C1A2",
      goalTier: 2, goalScore: 150,
      dangerOffset: 38, obstacle: false, obsSpeed: 0,
      dropWeights: [55, 35, 10, 0]
    },
    {
      id: 2, title: "국수팔 소환!", sub: "띵띵이 1마리 만들기",
      badge: "보통", color: "#ACD4EE",
      goalTier: 3, goalScore: 320,
      dangerOffset: 48, obstacle: false, obsSpeed: 0,
      dropWeights: [42, 35, 20, 3]
    },
    {
      id: 3, title: "로봇청소기 출동!", sub: "로봇청소기 만들기 · 이동 범퍼 ON",
      badge: "어려움", color: "#FFD166",
      goalTier: 4, goalScore: 600,
      dangerOffset: 56, obstacle: true, obsSpeed: 76,
      dropWeights: [34, 32, 24, 10]
    },
    {
      id: 4, title: "좁아진 상자!", sub: "로봇청소기 + 950점 · 위험선 하강",
      badge: "매우 어려움", color: "#FFADA0",
      goalTier: 4, goalScore: 950,
      dangerOffset: 76, obstacle: true, obsSpeed: 98,
      dropWeights: [28, 30, 27, 15]
    },
    {
      id: 5, title: "2단 눈사람 합체!", sub: "최종 2단 눈사람 완성하기!",
      badge: "최고난도", color: "#C8B6E2",
      goalTier: 5, goalScore: 1400,
      dangerOffset: 82, obstacle: true, obsSpeed: 112,
      dropWeights: [25, 28, 29, 18]
    }
  ];

  // 캔버스 초기화
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = Math.floor(W * scale) + "px";
    canvas.style.height = Math.floor(H * scale) + "px";
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // 저장 데이터
  function loadBest() {
    try { return parseInt(localStorage.getItem(LS_BEST) || "0", 10) || 0; } catch (e) { return 0; }
  }
  function saveBest(v) {
    try { localStorage.setItem(LS_BEST, String(v)); } catch (e) {}
  }
  function loadClearedStages() {
    try { return JSON.parse(localStorage.getItem(LS_STAGES) || "[]"); } catch (e) { return []; }
  }
  function saveClearedStages(arr) {
    try { localStorage.setItem(LS_STAGES, JSON.stringify(arr)); } catch (e) {}
  }

  // 게임 상태
  const state = {
    scene: "title",   // title | stages | playing | paused | stage_clear | gameover
    mode: "endless",  // endless | stage
    stageIdx: 0,
    score: 0,
    best: loadBest(),
    clearedStages: loadClearedStages(),
    level: 1,
    highestTier: 0,
    dropsCount: 0,
    world: P.createWorld(BOX),
    aimX: BOX.left + BOX.width / 2,
    dragging: false,
    curTier: 0,
    nextTier: 1,
    canDrop: true,
    dropCooldown: 0,
    releaseAnim: 0,
    dangerY: BOX.top + 38,
    dangerTimer: 0,
    shakeLeft: 1,
    removeLeft: 1,
    removeMode: false,
    adBusy: false,
    gameOverCount: 0,
    levelBanner: "",
    levelBannerTimer: 0,
    toast: "",
    toastTimer: 0,
    time: 0,
    buttons: [],
  };

  function showToast(msg) {
    state.toast = msg;
    state.toastTimer = 2.0;
  }

  // 난이도별 드롭 티어 뽑기
  function pickDropTier() {
    let weights;
    if (state.mode === "stage") {
      weights = STAGES[state.stageIdx].dropWeights;
    } else {
      // 무한 모드: 초반엔 쉽고(0,1 위주), 레벨이 오를수록 큰 캐릭터(2,3) 비중 상승!
      if (state.level === 1) weights = [58, 34, 8, 0];
      else if (state.level === 2) weights = [44, 34, 19, 3];
      else if (state.level === 3) weights = [34, 32, 24, 10];
      else if (state.level === 4) weights = [26, 29, 29, 16];
      else weights = [22, 26, 30, 22];
    }
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  // 무한 모드 레벨 & 난이도 갱신
  function updateEndlessDifficulty() {
    if (state.mode !== "endless") return;
    let lv = 1;
    if (state.score >= 1600) lv = 5;
    else if (state.score >= 1000) lv = 4;
    else if (state.score >= 520) lv = 3;
    else if (state.score >= 200) lv = 2;

    if (lv > state.level) {
      state.level = lv;
      const msgs = {
        2: "LV.2 UP! 큰 캐릭터 등장!",
        3: "LV.3 UP! 이동 범퍼 출현!",
        4: "LV.4 UP! 위험선 하강 + 스피드 UP!",
        5: "LV.5 MAX! 눈보라 혼돈 모드!"
      };
      state.levelBanner = msgs[lv] || ("LV." + lv + " UP!");
      state.levelBannerTimer = 2.4;
      if (window.SFX) window.SFX.levelUp();
    }

    // 위험선 점점 타이트하게
    const offsets = [38, 48, 60, 72, 84];
    const targetDanger = BOX.top + offsets[Math.min(4, state.level - 1)];
    state.dangerY += (targetDanger - state.dangerY) * 0.05;

    // 레벨 3+ 이동 범퍼 활성화
    const obs = state.world.obstacle;
    if (state.level >= 3) {
      obs.active = true;
      obs.speed = state.level === 3 ? 74 : (state.level === 4 ? 98 : 122);
      obs.y = BOX.top + 148;
    } else {
      obs.active = false;
    }
  }

  // 새 판 시작
  function startRun(mode, stageIdx) {
    state.mode = mode;
    state.stageIdx = stageIdx || 0;
    state.score = 0;
    state.level = mode === "stage" ? (state.stageIdx + 1) : 1;
    state.highestTier = 0;
    state.dropsCount = 0;
    state.shakeLeft = 1;
    state.removeLeft = 1;
    state.removeMode = false;
    state.dangerTimer = 0;
    state.canDrop = true;
    state.dropCooldown = 0;
    state.releaseAnim = 0;
    state.aimX = BOX.left + BOX.width / 2;

    const world = P.createWorld(BOX);
    world.onMerge = (nextTier, pts, combo, isMegaSnowman) => {
      state.score += pts;
      if (nextTier > state.highestTier) state.highestTier = nextTier;
      if (state.mode === "endless" && state.score > state.best) {
        state.best = state.score;
        saveBest(state.best);
      }
      if (state.mode === "endless") updateEndlessDifficulty();
      checkStageGoal();
    };
    world.onDustVacuum = (pts) => {
      state.score += pts;
      if (state.mode === "endless" && state.score > state.best) {
        state.best = state.score;
        saveBest(state.best);
      }
      checkStageGoal();
    };
    state.world = world;

    if (mode === "stage") {
      const st = STAGES[state.stageIdx];
      state.dangerY = BOX.top + st.dangerOffset;
      world.obstacle.active = st.obstacle;
      world.obstacle.speed = st.obsSpeed;
      world.obstacle.y = BOX.top + 150;
      state.levelBanner = "STAGE " + st.id + " · " + st.sub;
      state.levelBannerTimer = 2.6;
    } else {
      state.dangerY = BOX.top + 38;
      world.obstacle.active = false;
      state.levelBanner = "LV.1 START!";
      state.levelBannerTimer = 1.6;
    }

    // 초반은 쉽게 시작하도록 첫 2개는 볼빵이/느긋이
    state.curTier = 0;
    state.nextTier = Math.random() < 0.65 ? 0 : 1;
    state.scene = "playing";
    if (window.SFX) window.SFX.click();
  }

  function checkStageGoal() {
    if (state.mode !== "stage" || state.scene !== "playing") return;
    const st = STAGES[state.stageIdx];
    const reachedTier = state.highestTier >= st.goalTier;
    const reachedScore = state.score >= st.goalScore;
    if (reachedTier && reachedScore) {
      if (!state.clearedStages.includes(st.id)) {
        state.clearedStages.push(st.id);
        saveClearedStages(state.clearedStages);
      }
      state.scene = "stage_clear";
      if (window.SFX) window.SFX.stageClear();
    }
  }

  function clampAimX(x, tier) {
    const r = TIERS[tier].r;
    return Math.max(BOX.left + r + 3, Math.min(BOX.right - r - 3, x));
  }

  function dropCurrentPiece() {
    if (state.scene !== "playing" || !state.canDrop || state.removeMode || state.adBusy) return;
    const tier = state.curTier;
    const x = clampAimX(state.aimX, tier);
    const y = DROP_Y + TIERS[tier].r * 0.55;
    P.spawnPiece(state.world, tier, x, y, {
      vy: 40,
      sx: 0.90,
      sy: 1.12,
      dropGrace: 1.4,
    });
    state.dropsCount += 1;
    if (tier > state.highestTier) state.highestTier = tier;
    state.curTier = state.nextTier;
    state.nextTier = pickDropTier();
    state.canDrop = false;
    state.dropCooldown = 0.42;
    state.releaseAnim = 1.0;
    if (window.SFX) window.SFX.drop();
  }

  // 아이템: 흔들기
  async function useShakeItem() {
    if (state.scene !== "playing" || state.adBusy) return;
    state.removeMode = false;
    if (state.shakeLeft > 0) {
      state.shakeLeft -= 1;
      P.triggerShake(state.world);
      return;
    }
    state.adBusy = true;
    const ok = await window.AdManager.showRewarded("흔들기 아이템");
    state.adBusy = false;
    if (ok) {
      P.triggerShake(state.world);
      showToast("보상 획득! 상자를 흔들었어요!");
    }
  }

  // 아이템: 하나 지우기
  async function useRemoveItem() {
    if (state.scene !== "playing" || state.adBusy) return;
    if (state.removeMode) {
      state.removeMode = false;
      return;
    }
    if (state.world.pieces.length === 0) {
      showToast("지울 캐릭터가 아직 없어요!");
      return;
    }
    if (state.removeLeft > 0) {
      state.removeMode = true;
      showToast("지울 캐릭터를 터치하세요!");
      return;
    }
    state.adBusy = true;
    const ok = await window.AdManager.showRewarded("하나 지우기 아이템");
    state.adBusy = false;
    if (ok) {
      state.removeLeft += 1;
      state.removeMode = true;
      showToast("보상 획득! 지울 캐릭터를 터치하세요!");
    }
  }

  // 게임오버 이어하기 (보상형 광고)
  async function continueWithAd() {
    if (state.scene !== "gameover" || state.adBusy) return;
    state.adBusy = true;
    const ok = await window.AdManager.showRewarded("이어하기");
    state.adBusy = false;
    if (ok) {
      P.clearTopDanger(state.world, state.dangerY);
      state.dangerTimer = 0;
      state.scene = "playing";
      showToast("이어하기 완료! 계속 합쳐보세요!");
    }
  }

  // 광고 제거 구매/토글
  async function handleRemoveAds() {
    if (state.adBusy) return;
    const res = await window.AdManager.purchaseRemoveAds();
    if (res.ok && res.test) {
      showToast(res.removed ? "광고 제거 ON (테스트)" : "광고 제거 OFF (테스트)");
    } else {
      showToast("구글 플레이 상품 등록 후 결제 연결됩니다!");
    }
    if (window.SFX) window.SFX.click();
  }

  async function triggerGameOver() {
    state.scene = "gameover";
    state.gameOverCount += 1;
    if (window.SFX) window.SFX.gameover();
    const every = (window.ADMOB_CONFIG && window.ADMOB_CONFIG.INTERSTITIAL_EVERY_GAMEOVERS) || 3;
    if (state.gameOverCount % every === 0 && !window.AdManager.adsRemoved()) {
      state.adBusy = true;
      await window.AdManager.showInterstitial();
      state.adBusy = false;
    }
  }

  // 버튼 등록 & 히트테스트 헬퍼
  function addBtn(id, x, y, w, h, onClick) {
    state.buttons.push({ id, x, y, w, h, onClick });
  }

  function drawComicBtn(x, y, w, h, label, sub, fill, textColor) {
    // 3D 마커 그림자
    ctx.fillStyle = INK;
    C.roundRect(ctx, x, y + 4, w, h, 14);
    ctx.fill();
    // 본체
    ctx.fillStyle = fill || "#FFFDF7";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    C.roundRect(ctx, x, y, w, h, 14);
    ctx.fill(); ctx.stroke();
    // 상단 광택선
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    C.roundRect(ctx, x + 8, y + 4, w - 16, 6, 3);
    ctx.fill();

    ctx.fillStyle = textColor || INK;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (sub) {
      ctx.font = "bold 20px 'DoHyeon', sans-serif";
      ctx.fillText(label, x + w / 2, y + h * 0.40);
      ctx.font = "13px 'DoHyeon', sans-serif";
      ctx.globalAlpha = 0.78;
      ctx.fillText(sub, x + w / 2, y + h * 0.73);
      ctx.globalAlpha = 1;
    } else {
      ctx.font = "bold 20px 'DoHyeon', sans-serif";
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    }
  }

  // 포인터 좌표 변환
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  function onPointerDown(e) {
    if (state.adBusy) return;
    if (window.SFX) window.SFX.unlock();
    const pos = getCanvasPos(e.clientX, e.clientY);

    // 1. UI 버튼 체크 (역순)
    for (let i = state.buttons.length - 1; i >= 0; i--) {
      const b = state.buttons[i];
      if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
        b.onClick();
        return;
      }
    }

    if (state.scene !== "playing") return;

    // 2. 하나 지우기 타겟 모드
    if (state.removeMode) {
      let hit = null, bestD = 9999;
      for (const p of state.world.pieces) {
        if (p.merging) continue;
        const d = Math.hypot(p.x - pos.x, p.y - pos.y);
        if (d <= p.r + 10 && d < bestD) { bestD = d; hit = p; }
      }
      if (hit) {
        state.removeLeft = Math.max(0, state.removeLeft - 1);
        state.removeMode = false;
        P.removePiece(state.world, hit);
      } else {
        state.removeMode = false;
      }
      return;
    }

    // 3. 상자 영역 조준 드래그 시작
    if (pos.y >= 100 && pos.y <= BOX.bottom + 12) {
      state.dragging = true;
      state.aimX = clampAimX(pos.x, state.curTier);
    }
  }

  function onPointerMove(e) {
    if (!state.dragging || state.scene !== "playing" || state.adBusy) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    state.aimX = clampAimX(pos.x, state.curTier);
  }

  function onPointerUp() {
    if (!state.dragging) return;
    state.dragging = false;
    if (state.scene === "playing") dropCurrentPiece();
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", (e) => {
    if (state.scene !== "playing" || state.adBusy) return;
    if (e.key === "ArrowLeft") state.aimX = clampAimX(state.aimX - 20, state.curTier);
    else if (e.key === "ArrowRight") state.aimX = clampAimX(state.aimX + 20, state.curTier);
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); dropCurrentPiece(); }
  });

  /* ============================================================
     업데이트 루프
     ============================================================ */
  function update(dt) {
    const cdt = Math.min(dt, 0.033);
    state.time += cdt;

    if (state.levelBannerTimer > 0) state.levelBannerTimer = Math.max(0, state.levelBannerTimer - cdt);
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - cdt);
    if (state.releaseAnim > 0) state.releaseAnim = Math.max(0, state.releaseAnim - cdt * 3.8);

    if (state.scene !== "playing" || state.adBusy) return;

    if (!state.canDrop) {
      state.dropCooldown -= cdt;
      if (state.dropCooldown <= 0) state.canDrop = true;
    }

    P.step(state.world, cdt, state.dangerY);

    // 위험선 초과 판정 (3초 이상 유지 시 게임오버)
    let overLine = false;
    for (const p of state.world.pieces) {
      if (!p.merging && p.dropGrace <= 0 && (p.y - p.r) < state.dangerY) {
        overLine = true;
        break;
      }
    }
    if (overLine) {
      state.dangerTimer += cdt;
      if (state.dangerTimer >= 3.0) {
        triggerGameOver();
      }
    } else {
      state.dangerTimer = Math.max(0, state.dangerTimer - cdt * 1.5);
    }
  }

  /* ============================================================
     렌더링
     ============================================================ */
  function drawStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function render() {
    state.buttons = [];
    const t = state.time;

    if (state.scene === "title") {
      renderTitle(t);
    } else if (state.scene === "stages") {
      renderStages(t);
    } else {
      renderGameplay(t);
      if (state.scene === "paused") renderPauseOverlay();
      else if (state.scene === "stage_clear") renderStageClearOverlay();
      else if (state.scene === "gameover") renderGameOverOverlay();
    }

    // 토스트 알림
    if (state.toastTimer > 0 && state.toast) {
      ctx.save();
      const alpha = Math.min(1, state.toastTimer * 2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = INK;
      C.roundRect(ctx, 55, 86, W - 110, 36, 18);
      ctx.fill();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "15px 'DoHyeon', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(state.toast, W / 2, 105);
      ctx.restore();
    }
  }

  // === 타이틀 화면 ===
  function renderTitle(t) {
    C.drawBackground(ctx, W, H, t, 1);

    // 상단 유틸 버튼 (소리 / 광고 제거)
    drawComicBtn(24, 24, 52, 42, window.SFX.isMuted() ? "🔇" : "🔊", null, "#FFFDF7");
    addBtn("mute", 24, 24, 52, 42, () => window.SFX.toggleMute());

    const noAds = window.AdManager.adsRemoved();
    drawComicBtn(W - 146, 24, 122, 42, noAds ? "✓ 광고제거" : "광고 제거", null, noAds ? "#A9C1A2" : "#FFD166");
    addBtn("remove_ads", W - 146, 24, 122, 42, handleRemoveAds);

    // 타이틀 로고 배너
    ctx.save();
    ctx.translate(W / 2, 134);
    ctx.rotate(Math.sin(t * 1.8) * 0.015);
    ctx.fillStyle = INK;
    C.roundRect(ctx, -184, -46, 368, 102, 22);
    ctx.fill();
    ctx.fillStyle = "#FFFDF7";
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    C.roundRect(ctx, -188, -50, 368, 102, 22);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#E76F51";
    ctx.font = "bold 16px 'ComicRelief', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("DINGDERP MERGE PUZZLE", 0, -28);

    ctx.fillStyle = INK;
    ctx.font = "bold 36px 'DoHyeon', sans-serif";
    ctx.fillText("띵띵이·헤벌멍", 0, 4);
    ctx.fillStyle = "#2A9D8F";
    ctx.font = "bold 24px 'DoHyeon', sans-serif";
    ctx.fillText("합치기 퍼즐!", 0, 34);
    ctx.restore();

    // 살아 움직이는 6인방 쇼케이스 무대!
    ctx.save();
    ctx.fillStyle = "rgba(255,253,247,0.88)";
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    C.roundRect(ctx, 28, 214, W - 56, 206, 22);
    ctx.fill(); ctx.stroke();

    // 중앙 2단 눈사람 + 양옆 띵띵이·헤벌멍 + 앞줄 볼빵이·느긋이·로봇청소기
    const showcase = [
      { tier: 3, x: 108, y: 296, r: 37, phase: 0.4, ang: Math.sin(t * 2.5) * 0.06 },
      { tier: 2, x: 338, y: 296, r: 38, phase: 1.5, ang: Math.sin(t * 3.2) * 0.12 },
      { tier: 5, x: 225, y: 306, r: 48, phase: 0.0, ang: Math.sin(t * 2.0) * 0.04 },
      { tier: 0, x: 86,  y: 376, r: 20, phase: 2.1, actionTimer: (Math.sin(t * 4) > 0.3 ? 1 : 0) },
      { tier: 1, x: 162, y: 376, r: 24, phase: 3.0, shellHide: (Math.sin(t * 1.5) > 0.85 ? 1 : 0) },
      { tier: 4, x: 338, y: 372, r: 30, phase: 1.1, actionTimer: 1 },
    ];
    for (const s of showcase) {
      const bob = Math.sin(t * 3.5 + s.phase) * 5;
      C.drawCharacter(ctx, {
        ...s, y: s.y + bob, sx: 1, sy: 1, mood: "idle",
        blink: Math.sin(t * 1.9 + s.phase) > 0.95, cheekPuff: 0.5,
      }, t, false);
    }
    ctx.restore();

    // 합체 순서 미니 체인 바 (0 → 1 → 2 → 3 → 4 → 5)
    ctx.save();
    ctx.fillStyle = "#FFFDF7";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
    C.roundRect(ctx, 28, 434, W - 56, 66, 16);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#666";
    ctx.font = "12px 'DoHyeon', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("합체 순서 · MERGE CHAIN", W / 2, 449);

    for (let i = 0; i < TIERS.length; i++) {
      const cx = 64 + i * 64;
      const cy = 476;
      C.drawCharacter(ctx, { tier: i, x: cx, y: cy, r: 16, sx: 1, sy: 1 }, t, true);
      if (i < TIERS.length - 1) {
        ctx.fillStyle = INK;
        ctx.font = "bold 14px 'ComicRelief', sans-serif";
        ctx.fillText("›", cx + 32, cy + 1);
      }
    }
    ctx.restore();

    // 최고 점수 뱃지
    ctx.fillStyle = "#FFFDF7";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    C.roundRect(ctx, 130, 514, 190, 34, 17);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "16px 'DoHyeon', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("🏆 최고 점수  " + state.best.toLocaleString(), W / 2, 532);

    // 플레이 버튼 2개 (무한 모드 / 스테이지 모드)
    drawComicBtn(46, 566, W - 92, 68, "▶ 무한 모드 PLAY", "점수에 따라 난이도 UP! 최고 기록 도전", "#A9C1A2");
    addBtn("play_endless", 46, 566, W - 92, 68, () => startRun("endless", 0));

    const clearedCount = state.clearedStages.length;
    drawComicBtn(46, 650, W - 92, 64, "★ 스테이지 모드 (" + clearedCount + "/5)", "단계별 목표 & 이동 범퍼 챌린지", "#ACD4EE");
    addBtn("open_stages", 46, 650, W - 92, 64, () => {
      if (window.SFX) window.SFX.click();
      state.scene = "stages";
    });

    // 하단 크레딧
    ctx.fillStyle = "rgba(30,30,36,0.55)";
    ctx.font = "12px 'DoHyeon', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("OnePick Studio · 100% 오프라인 동작", W / 2, 756);
  }

  // === 스테이지 선택 화면 ===
  function renderStages(t) {
    C.drawBackground(ctx, W, H, t, 2);

    drawComicBtn(24, 26, 76, 42, "← 뒤로", null, "#FFFDF7");
    addBtn("back_title", 24, 26, 76, 42, () => {
      if (window.SFX) window.SFX.click();
      state.scene = "title";
    });

    ctx.fillStyle = INK;
    ctx.font = "bold 28px 'DoHyeon', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("스테이지 선택", W / 2 + 16, 48);

    STAGES.forEach((st, idx) => {
      const y = 96 + idx * 128;
      const cleared = state.clearedStages.includes(st.id);

      // 카드 그림자 & 본체
      ctx.fillStyle = INK;
      C.roundRect(ctx, 28, y + 5, W - 56, 110, 18);
      ctx.fill();
      ctx.fillStyle = "#FFFDF7";
      ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
      C.roundRect(ctx, 24, y, W - 56, 110, 18);
      ctx.fill(); ctx.stroke();

      // 목표 캐릭터 아이콘
      ctx.fillStyle = st.color;
      ctx.beginPath(); ctx.arc(76, y + 55, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      C.drawCharacter(ctx, { tier: st.goalTier, x: 76, y: y + 55, r: 24, sx: 1, sy: 1 }, t, true);

      // 텍스트
      ctx.textAlign = "left";
      ctx.fillStyle = INK;
      ctx.font = "bold 21px 'DoHyeon', sans-serif";
      ctx.fillText("STAGE " + st.id + " · " + st.title, 124, y + 36);
      ctx.fillStyle = "#444";
      ctx.font = "14px 'DoHyeon', sans-serif";
      ctx.fillText(st.sub, 124, y + 63);

      // 난이도 뱃지
      ctx.fillStyle = st.color;
      C.roundRect(ctx, 124, y + 76, 78, 22, 10);
      ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = "12px 'DoHyeon', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(st.badge, 163, y + 88);

      // 클리어 별 / 시작 표시
      ctx.fillStyle = cleared ? "#FFD166" : "#E9ECEF";
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(W - 60, y + 55, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = "bold 18px 'DoHyeon', sans-serif";
      ctx.fillText(cleared ? "★" : "▶", W - 60, y + 56);

      addBtn("stage_" + st.id, 24, y, W - 56, 110, () => startRun("stage", idx));
    });
  }

  // === 인게임 화면 ===
  function renderGameplay(t) {
    C.drawBackground(ctx, W, H, t, state.level);

    const sx = state.world.shakeMag > 0 ? (Math.random() - 0.5) * state.world.shakeMag : 0;
    const sy = state.world.shakeMag > 0 ? (Math.random() - 0.5) * state.world.shakeMag : 0;

    // 1. 상단 HUD 바
    // 점수 카드
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    C.roundRect(ctx, 18, 16, 146, 66, 14);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#666";
    ctx.font = "12px 'DoHyeon', sans-serif"; ctx.textAlign = "left";
    ctx.fillText(state.mode === "stage" ? "STAGE " + STAGES[state.stageIdx].id + " SCORE" : "SCORE", 30, 32);
    ctx.fillStyle = INK;
    ctx.font = "bold 26px 'ComicRelief', sans-serif";
    ctx.fillText(state.score.toLocaleString(), 30, 58);

    // 중앙 레벨 / 목표 카드
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    C.roundRect(ctx, 174, 16, 134, 66, 14);
    ctx.fill(); ctx.stroke();
    ctx.textAlign = "center";
    if (state.mode === "stage") {
      const st = STAGES[state.stageIdx];
      ctx.fillStyle = "#E76F51";
      ctx.font = "12px 'DoHyeon', sans-serif";
      ctx.fillText("목표: " + TIERS[st.goalTier].name, 241, 33);
      ctx.fillStyle = INK;
      ctx.font = "14px 'DoHyeon', sans-serif";
      ctx.fillText(state.score + " / " + st.goalScore, 241, 56);
    } else {
      ctx.fillStyle = "#2A9D8F";
      ctx.font = "bold 18px 'ComicRelief', sans-serif";
      ctx.fillText("LV." + state.level, 241, 37);
      ctx.fillStyle = "#555";
      ctx.font = "12px 'DoHyeon', sans-serif";
      ctx.fillText("BEST " + state.best.toLocaleString(), 241, 61);
    }

    // 다음 캐릭터 NEXT 버블
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
    C.roundRect(ctx, 318, 16, 68, 66, 14);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#666"; ctx.font = "11px 'ComicRelief', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NEXT", 352, 29);
    C.drawCharacter(ctx, { tier: state.nextTier, x: 352, y: 56, r: 17, sx: 1, sy: 1 }, t, true);

    // 일시정지 버튼
    drawComicBtn(394, 16, 40, 30, "⏸", null, "#FFFDF7");
    addBtn("pause", 394, 16, 40, 30, () => {
      if (window.SFX) window.SFX.click();
      state.scene = "paused";
    });
    // 소리 버튼
    drawComicBtn(394, 52, 40, 30, window.SFX.isMuted() ? "🔇" : "🔊", null, "#FFFDF7");
    addBtn("mute_game", 394, 52, 40, 30, () => window.SFX.toggleMute());

    // 2. 상자 뒷면 + 위험선 + 조준선
    const dangerRatio = Math.min(1, state.dangerTimer / 3.0);
    C.drawContainerBack(ctx, BOX, state.dangerY, dangerRatio, state.aimX, state.canDrop && !state.removeMode, t, sx, sy);

    // 3. 상단 띵띵이 국수팔 드로퍼
    C.drawDropper(ctx, state.aimX + sx * 0.3, DROP_Y, state.curTier, state.canDrop, state.releaseAnim, t);

    // 4. 상자 안 오브젝트 렌더링
    ctx.save();
    ctx.translate(sx, sy);

    // 먼지 뭉치
    for (const d of state.world.dusts) C.drawDustBunny(ctx, d, t);

    // 이동 범퍼 장애물
    C.drawObstacle(ctx, state.world.obstacle, t);

    // 캐릭터 조각들
    for (const p of state.world.pieces) {
      C.drawCharacter(ctx, p, t, false);
      // 하나 지우기 모드일 때 타겟 링 표시!
      if (state.removeMode && !p.merging) {
        ctx.save();
        ctx.strokeStyle = "#E53935";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 띵띵이 국수팔 당기기 연출 (캐릭터 위에 그려서 확실히 보이게!)
    for (const np of state.world.noodlePulls) {
      const prog = Math.min(1, np.timer / np.dur);
      C.drawDingNoodleArm(ctx, np.from, np.to, prog);
    }

    // 코믹 팝 링
    for (const rg of state.world.rings) {
      ctx.save();
      ctx.globalAlpha = rg.life / rg.maxLife;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 5 * (rg.life / rg.maxLife);
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 파티클
    for (const pt of state.world.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pt.life / 0.35);
      if (pt.shape === "star") {
        drawStar(ctx, pt.x, pt.y, pt.r * 1.4, pt.color);
      } else {
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    // 점수/콤보 팝업
    for (const pp of state.world.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pp.life * 1.8);
      ctx.font = "bold " + Math.round(18 * pp.scale) + "px 'DoHyeon', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "#FFFDF7";
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    ctx.restore();

    // 5. 상자 앞면 유리 광택 & 테두리
    C.drawContainerFront(ctx, BOX, sx, sy);

    // 레벨업 / 스테이지 목표 배너
    if (state.levelBannerTimer > 0 && state.levelBanner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.levelBannerTimer * 1.5);
      ctx.fillStyle = "#FFD166"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      C.roundRect(ctx, 52, 200, W - 104, 42, 21);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = "bold 17px 'DoHyeon', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(state.levelBanner, W / 2, 222);
      ctx.restore();
    }

    // 하나 지우기 모드 안내 배너
    if (state.removeMode) {
      ctx.fillStyle = "#E53935"; ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      C.roundRect(ctx, 64, 198, W - 128, 36, 18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "15px 'DoHyeon', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✂️ 지울 캐릭터를 터치! (빈 곳 터치 시 취소)", W / 2, 217);
    }

    // 6. 합체 순서 미니 바 (하단)
    ctx.fillStyle = "rgba(255,253,247,0.92)";
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
    C.roundRect(ctx, 24, 670, W - 48, 42, 14);
    ctx.fill(); ctx.stroke();
    for (let i = 0; i < TIERS.length; i++) {
      const cx = 62 + i * 65;
      const cy = 691;
      if (i <= state.highestTier) {
        ctx.fillStyle = TIERS[i].accent;
        ctx.globalAlpha = 0.32;
        ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      C.drawCharacter(ctx, { tier: i, x: cx, y: cy, r: 13, sx: 1, sy: 1 }, t, true);
      if (i < TIERS.length - 1) {
        ctx.fillStyle = INK;
        ctx.font = "bold 13px 'ComicRelief', sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("›", cx + 32, cy + 1);
      }
    }

    // 7. 하단 아이템 독 (흔들기 / 하나 지우기 / 재시작)
    const shakeSub = state.shakeLeft > 0 ? ("무료 x" + state.shakeLeft) : "🎬 광고 보고 사용";
    drawComicBtn(24, 722, 166, 58, "🌀 흔들기", shakeSub, "#FFD166");
    addBtn("item_shake", 24, 722, 166, 58, useShakeItem);

    const remSub = state.removeMode ? "취소하기" : (state.removeLeft > 0 ? ("무료 x" + state.removeLeft) : "🎬 광고 보고 사용");
    drawComicBtn(200, 722, 166, 58, "✂️ 하나 지우기", remSub, state.removeMode ? "#FFADA0" : "#ACD4EE");
    addBtn("item_remove", 200, 722, 166, 58, useRemoveItem);

    drawComicBtn(376, 722, 50, 58, "🔄", null, "#FFFDF7");
    addBtn("quick_retry", 376, 722, 50, 58, () => startRun(state.mode, state.stageIdx));
  }

  // === 일시정지 오버레이 ===
  function renderPauseOverlay() {
    ctx.fillStyle = "rgba(30,30,36,0.52)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    C.roundRect(ctx, 56, 226, W - 112, 320, 24);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = "bold 30px 'DoHyeon', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("일시정지", W / 2, 276);

    drawComicBtn(88, 316, W - 176, 54, "▶ 계속하기", null, "#A9C1A2");
    addBtn("resume", 88, 316, W - 176, 54, () => { state.scene = "playing"; });

    drawComicBtn(88, 386, W - 176, 54, "🔄 처음부터", null, "#FFD166");
    addBtn("pause_retry", 88, 386, W - 176, 54, () => startRun(state.mode, state.stageIdx));

    drawComicBtn(88, 456, W - 176, 54, "🏠 홈으로", null, "#FFFDF7");
    addBtn("pause_home", 88, 456, W - 176, 54, () => { state.scene = "title"; });
  }

  // === 스테이지 클리어 오버레이 ===
  function renderStageClearOverlay() {
    const st = STAGES[state.stageIdx];
    ctx.fillStyle = "rgba(30,30,36,0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    C.roundRect(ctx, 42, 180, W - 84, 410, 24);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#2A9D8F";
    ctx.font = "bold 18px 'ComicRelief', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STAGE " + st.id + " CLEAR!", W / 2, 224);

    ctx.fillStyle = INK;
    ctx.font = "bold 32px 'DoHyeon', sans-serif";
    ctx.fillText("미션 성공! 🎉", W / 2, 260);

    C.drawCharacter(ctx, { tier: st.goalTier, x: W / 2, y: 340, r: 44, sx: 1, sy: 1, mood: "happy" }, state.time, false);

    ctx.fillStyle = INK;
    ctx.font = "bold 22px 'DoHyeon', sans-serif";
    ctx.fillText("점수: " + state.score.toLocaleString(), W / 2, 412);

    if (state.stageIdx < STAGES.length - 1) {
      drawComicBtn(76, 446, W - 152, 56, "다음 스테이지 ▶", null, "#A9C1A2");
      addBtn("next_stage", 76, 446, W - 152, 56, () => startRun("stage", state.stageIdx + 1));
    } else {
      drawComicBtn(76, 446, W - 152, 56, "무한 모드 도전! ▶", null, "#FFD166");
      addBtn("go_endless", 76, 446, W - 152, 56, () => startRun("endless", 0));
    }

    drawComicBtn(76, 516, W - 152, 50, "스테이지 목록", null, "#FFFDF7");
    addBtn("clear_stages", 76, 516, W - 152, 50, () => { state.scene = "stages"; });
  }

  // === 게임오버 오버레이 ===
  function renderGameOverOverlay() {
    ctx.fillStyle = "rgba(30,30,36,0.58)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#FFFDF7"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    C.roundRect(ctx, 40, 152, W - 80, 488, 24);
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#E53935";
    ctx.font = "bold 32px 'ComicRelief', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GAME OVER", W / 2, 198);

    C.drawCharacter(ctx, { tier: state.highestTier, x: W / 2, y: 274, r: 42, sx: 1, sy: 1, panic: true }, state.time, false);

    ctx.fillStyle = INK;
    ctx.font = "bold 24px 'DoHyeon', sans-serif";
    ctx.fillText("점수  " + state.score.toLocaleString(), W / 2, 344);
    ctx.fillStyle = "#666";
    ctx.font = "15px 'DoHyeon', sans-serif";
    ctx.fillText("최고 도달: " + TIERS[state.highestTier].name + "  ·  BEST " + state.best.toLocaleString(), W / 2, 372);

    drawComicBtn(72, 400, W - 144, 58, "🎬 광고 보고 이어하기", "위쪽 캐릭터 정리하고 계속 플레이!", "#FFD166");
    addBtn("go_continue", 72, 400, W - 144, 58, continueWithAd);

    drawComicBtn(72, 470, W - 144, 52, "🔄 다시 하기", null, "#A9C1A2");
    addBtn("go_retry", 72, 470, W - 144, 52, () => startRun(state.mode, state.stageIdx));

    drawComicBtn(72, 534, (W - 156) / 2, 48, "🏠 홈으로", null, "#FFFDF7");
    addBtn("go_home", 72, 534, (W - 156) / 2, 48, () => { state.scene = "title"; });

    drawComicBtn(72 + (W - 156) / 2 + 12, 534, (W - 156) / 2, 48, window.AdManager.adsRemoved() ? "✓ 광고제거" : "광고 제거", null, "#ACD4EE");
    addBtn("go_noads", 72 + (W - 156) / 2 + 12, 534, (W - 156) / 2, 48, handleRemoveAds);
  }

  // 메인 rAF 루프
  let lastTs = performance.now();
  function loop(ts) {
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // 앱 시작 시 애드몹 준비
  if (window.AdManager) window.AdManager.init();

  // 자동 QA 및 디버그 훅
  window.__DDM = {
    state,
    TIERS,
    STAGES,
    startRun,
    dropCurrentPiece,
    useShakeItem,
    useRemoveItem,
    continueWithAd,
    triggerGameOver,
    spawnTestPair(tier, x, y) {
      const r = TIERS[tier].r;
      const p1 = P.spawnPiece(state.world, tier, x - r * 0.9, y, { vx: 20, dropGrace: 2 });
      const p2 = P.spawnPiece(state.world, tier, x + r * 0.9, y, { vx: -20, dropGrace: 2 });
      return [p1, p2];
    }
  };
})();
