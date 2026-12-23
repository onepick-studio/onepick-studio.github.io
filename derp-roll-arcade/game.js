/* ============================================================
   헤벌멍 대굴대굴 아케이드 (Derp Roll Arcade) — 메인 게임 엔진
   ------------------------------------------------------------
   캐릭터 특성 중심 원터치 아케이드:
   - 헤벌멍의 통통한 감자 몸 자체가 구르고, 톡! 탭하면 웅크려 점프!
   - 눈/간식을 몸으로 굴려 먹으며 크기가 1.0x → 2.2x로 커지고 메가 돌파!
   - 띵띵이가 옆에서 긴 국수팔을 뻗어 간식 낚아채기 / 가로막기 / 구출!
   - 볼빵이(실드·피버) & 느긋이(슬로우모션) 카메오 개그!
   - LV.1 → LV.5+ 확실한 속도·장애물·패턴 난이도 상승 곡선!
   ============================================================ */
(function () {
  const W = 450, H = 800;
  const TRACK_L = 58, TRACK_R = W - 58;
  const PLAYER_Y = 595;
  const LS_BEST = "derproll_best_v1";
  const LS_RUNS = "derproll_gameovers_v1";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const { C, ink, fillStroke } = window.Chars;

  // HiDPI 선명도 대응
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.min(vw / W, vh / H);
    const cssW = Math.floor(W * scale);
    const cssH = Math.floor(H * scale);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // 저장 데이터
  let bestScore = 0;
  let gameoverCount = 0;
  try {
    bestScore = parseInt(localStorage.getItem(LS_BEST) || "0", 10) || 0;
    gameoverCount = parseInt(localStorage.getItem(LS_RUNS) || "0", 10) || 0;
  } catch (e) {}
  function saveBest(sc) {
    if (sc > bestScore) {
      bestScore = sc;
      try { localStorage.setItem(LS_BEST, String(bestScore)); } catch (e) {}
      return true;
    }
    return false;
  }

  // 레벨 커브 정의 (확실한 난이도 상승!)
  const LEVELS = [
    { lv: 1, dist: 0,    speed: 225, spawnEvery: 1.05, dingChance: 0.18, moveChance: 0.00, slipChance: 0.00, pairChance: 0.00, label: "워밍업!" },
    { lv: 2, dist: 130,  speed: 295, spawnEvery: 0.85, dingChance: 0.34, moveChance: 0.30, slipChance: 0.12, pairChance: 0.15, label: "속도 업!" },
    { lv: 3, dist: 300,  speed: 365, spawnEvery: 0.70, dingChance: 0.50, moveChance: 0.42, slipChance: 0.22, pairChance: 0.32, label: "띵띵이 등장!" },
    { lv: 4, dist: 520,  speed: 435, spawnEvery: 0.56, dingChance: 0.62, moveChance: 0.52, slipChance: 0.26, pairChance: 0.48, label: "대혼란!" },
    { lv: 5, dist: 800,  speed: 505, spawnEvery: 0.46, dingChance: 0.72, moveChance: 0.60, slipChance: 0.30, pairChance: 0.60, label: "초고속 MAX!" },
  ];

  function getLevelInfo(dist) {
    let cur = LEVELS[0];
    for (let i = 0; i < LEVELS.length; i++) {
      if (dist >= LEVELS[i].dist) cur = LEVELS[i];
    }
    const extraSpeed = dist > 800 ? Math.min(95, (dist - 800) * 0.09) : 0;
    return { ...cur, speed: cur.speed + extraSpeed };
  }

  // 게임 상태
  let state = "title"; // "title" | "playing" | "crash" | "gameover"
  let mode = "snow";   // "snow" | "vacuum"
  let globalT = 0;
  let adBusy = false;

  // 플레이어 (헤벌멍)
  const player = {
    x: W / 2,
    vx: 0,
    targetX: W / 2,
    rollAngle: 0,
    size: 1.0,       // 1.0 ~ 2.2
    maxSize: 1.0,
    hopZ: 0,
    hopVz: 0,
    squashX: 1,
    squashY: 1,
    tilt: 0,
    earFlap: 0,
    expr: "happy",
    exprTimer: 0,
    shieldT: 0,      // 볼빵이 실드
    chillT: 0,       // 느긋이 슬로우
    invulnT: 0,      // 구출 후 무적
    slipT: 0,        // 바나나/빙판 미끄러짐
    hasAutoRescue: true, // 판당 1회 띵띵이 국수팔 자동 구출(LV.2 이상에서 게이지 차면 발동)
    rescueCharge: 0, // 0 ~ 100
  };

  // 런 상태
  let score = 0;
  let distance = 0;
  let currentLv = 1;
  let maxLv = 1;
  let speed = 225;
  let scrollY = 0;
  let spawnTimer = 0.6;
  let pickupTimer = 0.45;
  let sidekickTimer = 7.5;
  let dingTimer = 5.0;
  let combo = 0;
  let isNewBest = false;
  let continuedThisRun = false;
  let doubledThisRun = false;
  let showHintT = 3.2;

  // 연출 상태
  let shakeT = 0;
  let shakeAmt = 0;
  let hitStopT = 0;
  let bannerText = "";
  let bannerSub = "";
  let bannerT = 0;
  let crashT = 0;
  let crashReason = "";
  let rescueAnim = null; // { t, dur, fromX, fromY }

  // 월드 오브젝트
  let obstacles = [];
  let pickups = [];
  let particles = [];
  let popups = [];
  let ruts = [];      // 헤벌멍이 굴러간 자국
  let props = [];     // 양옆 패럴랙스 배경 소품 (나무/울타리/소파/화분)
  let snowflakes = [];
  let dingEvent = null; // { kind: "steal"|"trip", side: -1|1, y, x, phase, t, targetPickup, armX, armY, grabbed, cleared, expr }

  // 버튼 히트박스 (매 프레임 갱신)
  let buttons = [];

  // 배경 소품 초기화 (풍성한 양옆 풍경!)
  function initScenery() {
    props = [];
    for (let i = 0; i < 18; i++) {
      props.push({
        side: i % 2 === 0 ? -1 : 1,
        y: (i * 52) - 60,
        kind: i % 5,
        scale: 0.88 + (i % 3) * 0.11,
        jitter: ((i * 19) % 13) - 6,
      });
    }
    snowflakes = [];
    for (let i = 0; i < 42; i++) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 2 + Math.random() * 3.5,
        sp: 40 + Math.random() * 68,
        drift: Math.random() * Math.PI * 2,
      });
    }
  }
  initScenery();

  /* ============================================================
     런 시작 / 이어하기
     ============================================================ */
  function startRun() {
    window.SFX.unlock();
    window.SFX.tap();
    state = "playing";
    score = 0;
    distance = 0;
    currentLv = 1;
    maxLv = 1;
    speed = LEVELS[0].speed;
    scrollY = 0;
    spawnTimer = 0.75;
    pickupTimer = 0.35;
    sidekickTimer = 6.5;
    dingTimer = 3.0;
    combo = 0;
    isNewBest = false;
    continuedThisRun = false;
    doubledThisRun = false;
    showHintT = 3.2;

    player.x = W / 2;
    player.vx = 0;
    player.targetX = W / 2;
    player.rollAngle = 0;
    player.size = 1.0;
    player.maxSize = 1.0;
    player.hopZ = 0;
    player.hopVz = 0;
    player.squashX = 1;
    player.squashY = 1;
    player.tilt = 0;
    player.earFlap = 0;
    player.expr = "happy";
    player.exprTimer = 0;
    player.shieldT = 0;
    player.chillT = 0;
    player.invulnT = 0;
    player.slipT = 0;
    player.hasAutoRescue = true;
    player.rescueCharge = 35;

    obstacles = [];
    pickups = [];
    particles = [];
    popups = [];
    ruts = [];
    dingEvent = null;
    rescueAnim = null;
    crashT = 0;
    hitStopT = 0;
    shakeT = 0;

    showBanner("LV.1 출발!", mode === "snow" ? "눈을 굴려 몸을 키워요!" : "간식을 먹으며 대굴대굴!");
  }

  function triggerHop() {
    if (state !== "playing") return;
    if (player.hopZ > 6) return; // 공중 재점프 방지
    player.hopVz = 560;
    player.squashX = 0.76;
    player.squashY = 1.28;
    player.expr = "hop";
    player.exprTimer = 0.35;
    window.SFX.hop();
    addBurst(player.x, PLAYER_Y + 12, mode === "snow" ? "#E6F4FF" : "#F3E5C8", 10);
    addPopup(player.x, PLAYER_Y - 56, "BOING!", C.GOLD, 16);
  }

  function triggerDingRescue(isContinue) {
    state = "playing";
    obstacles = obstacles.filter(o => o.y < PLAYER_Y - 190 || o.y > PLAYER_Y + 120);
    dingEvent = null;
    player.x = W / 2;
    player.targetX = W / 2;
    player.vx = 0;
    player.hopZ = 60;
    player.hopVz = 180;
    player.invulnT = 2.4;
    player.slipT = 0;
    player.expr = "excited";
    player.exprTimer = 1.0;
    rescueAnim = { t: 0, dur: 0.95, side: 1 };
    window.SFX.rescue();
    addBurst(W / 2, PLAYER_Y - 20, C.DING_GREEN, 16);
    addPopup(W / 2, PLAYER_Y - 90, isContinue ? "띵띵이 국수팔 구출!" : "국수팔 세이브!", C.MINT, 20);
  }

  function showBanner(title, sub) {
    bannerText = title;
    bannerSub = sub || "";
    bannerT = 1.65;
  }

  function addPopup(x, y, text, color, size) {
    popups.push({ x, y, text, color: color || C.GOLD, size: size || 18, t: 0, dur: 0.85 });
  }

  function addBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 210;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 4 + Math.random() * 7,
        color,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.35,
        kind: "puff",
      });
    }
  }

  function addTrailPuff() {
    const spread = 18 * player.size;
    particles.push({
      x: player.x + (Math.random() - 0.5) * spread,
      y: PLAYER_Y + 14,
      vx: (Math.random() - 0.5) * 45 - player.vx * 0.15,
      vy: 60 + speed * 0.28,
      r: (4 + Math.random() * 6) * (0.8 + (player.size - 1) * 0.5),
      color: mode === "snow" ? "#FFFFFF" : "#EDE3CF",
      life: 0,
      maxLife: 0.32 + Math.random() * 0.22,
      kind: "spray",
    });
  }

  /* ============================================================
     입력 처리 (1-터치 슬라이드 조종 + 톡! 탭 점프 + 키보드)
     ============================================================ */
  const input = {
    down: false,
    downT: 0,
    downX: 0,
    downY: 0,
    movedDist: 0,
    keys: {},
  };

  function toCanvasXY(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  function handlePointerDown(cx, cy) {
    if (adBusy) return;
    window.SFX.unlock();
    const p = toCanvasXY(cx, cy);

    // UI 버튼 클릭 확인
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        b.onClick();
        return;
      }
    }

    if (state === "playing") {
      input.down = true;
      input.downT = performance.now();
      input.downX = p.x;
      input.downY = p.y;
      input.movedDist = 0;
      player.targetX = Math.max(TRACK_L + 28, Math.min(TRACK_R - 28, p.x));
      showHintT = Math.min(showHintT, 0.3);
    }
  }

  function handlePointerMove(cx, cy) {
    if (!input.down || state !== "playing" || adBusy) return;
    const p = toCanvasXY(cx, cy);
    input.movedDist += Math.hypot(p.x - input.downX, p.y - input.downY);
    input.downX = p.x;
    input.downY = p.y;
    player.targetX = Math.max(TRACK_L + 28, Math.min(TRACK_R - 28, p.x));
  }

  function handlePointerUp() {
    if (!input.down) return;
    const heldMs = performance.now() - input.downT;
    input.down = false;
    // 짧은 톡! 탭이면 헤벌멍 감자공 점프!
    if (state === "playing" && heldMs < 230 && input.movedDist < 22) {
      triggerHop();
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    handlePointerDown(e.clientX, e.clientY);
  });
  canvas.addEventListener("pointermove", (e) => handlePointerMove(e.clientX, e.clientY));
  canvas.addEventListener("pointerup", () => handlePointerUp());
  canvas.addEventListener("pointercancel", () => { input.down = false; });

  window.addEventListener("keydown", (e) => {
    input.keys[e.code] = true;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (state === "playing") { e.preventDefault(); triggerHop(); }
      else if (state === "title" && !adBusy) startRun();
    }
  });
  window.addEventListener("keyup", (e) => { input.keys[e.code] = false; });

  /* ============================================================
     오브젝트 스폰 (레벨별 확실한 패턴 변화)
     ============================================================ */
  function spawnObstacle(lvInfo) {
    const laneW = TRACK_R - TRACK_L - 68;
    const x = TRACK_L + 34 + Math.random() * laneW;
    const r = Math.random();

    let kind = "small"; // 메가 크기면 부술 수 있는 작은 장애물 (미니 눈사람/슬리퍼/리모컨/양말)
    if (r < lvInfo.slipChance) {
      kind = "slip";    // 빙판 / 바나나껍질 (미끄러짐)
    } else if (r < lvInfo.slipChance + lvInfo.moveChance) {
      kind = "moving";  // 좌우로 굴러가는 눈사람 머리 / 미끄러지는 쿠션·청소기 부품
    } else if (Math.random() < 0.35 + (lvInfo.lv - 1) * 0.1) {
      kind = "big";     // 큰 장애물 (뚱뚱 눈사람 / 거실 오토만·택배상자 — 점프 불가, 피해야 함)
    }

    const rad = kind === "big" ? 31 : (kind === "moving" ? 26 : 23);
    obstacles.push({
      x,
      y: -60,
      vx: kind === "moving" ? (Math.random() < 0.5 ? -1 : 1) * (85 + lvInfo.lv * 22) : 0,
      r: rad,
      kind,
      variant: Math.floor(Math.random() * 3),
      rot: 0,
      smashed: false,
      closeCalled: false,
      hoppedOver: false,
    });

    // 높은 레벨에서는 쌍 장애물 (슬라롬 게이트)
    if (Math.random() < lvInfo.pairChance) {
      const gap = Math.max(118, 168 - lvInfo.lv * 10);
      const x2 = x > W / 2 ? Math.max(TRACK_L + 34, x - gap) : Math.min(TRACK_R - 34, x + gap);
      obstacles.push({
        x: x2,
        y: -118,
        vx: 0,
        r: 23,
        kind: "small",
        variant: Math.floor(Math.random() * 3),
        rot: 0,
        smashed: false,
        closeCalled: false,
        hoppedOver: false,
      });
    }
  }

  function spawnPickup() {
    const x = TRACK_L + 44 + Math.random() * (TRACK_R - TRACK_L - 88);
    pickups.push({
      x,
      y: -40,
      kind: mode === "snow" ? "snow" : "snack",
      variant: Math.floor(Math.random() * 2),
      bob: Math.random() * Math.PI * 2,
      taken: false,
    });
  }

  function spawnSidekick() {
    const x = TRACK_L + 52 + Math.random() * (TRACK_R - TRACK_L - 104);
    const kind = Math.random() < 0.55 ? "hamster" : "turtle";
    pickups.push({
      x,
      y: -50,
      kind,
      bob: 0,
      taken: false,
    });
  }

  function spawnDingEvent(lvInfo, forcedKind) {
    if (dingEvent) return;
    const side = Math.random() < 0.5 ? -1 : 1; // -1: 왼쪽 벽, 1: 오른쪽 벽
    // LV.3 이상부터 가로막기(trip) 등장, LV.1~2에서는 간식/눈덩이 훔치기(steal) 위주
    const canTrip = lvInfo.lv >= 3;
    const kind = forcedKind || ((canTrip && Math.random() < 0.58) ? "trip" : "steal");

    if (kind === "steal") {
      // 화면 위~중간 픽업 하나 골라서 띵띵이가 국수팔로 낚아채려 함!
      let target = pickups.find(p => !p.taken && p.y > 120 && p.y < 380 && (p.kind === "snow" || p.kind === "snack"));
      if (!target) {
        target = { x: W / 2 + side * -28, y: 245, kind: mode === "snow" ? "snow" : "snack", variant: 0, bob: 0, taken: false };
        pickups.push(target);
      }
      const dingX = side === -1 ? 54 : W - 54;
      const dingY = Math.max(255, Math.min(430, target.y + 85));
      dingEvent = {
        kind: "steal",
        side,
        x: dingX,
        y: dingY,
        t: 0,
        armX: dingX + (side === -1 ? 18 : -18),
        armY: dingY - 110,
        targetPickup: target,
        grabbed: false,
        expr: "deadpan",
        speech: "스윽~",
      };
      window.SFX.noodle();
    } else {
      // 국수팔 가로막기: HUD 아래(y=170)에서 띵띵이가 큼직하게 등장해 트랙 절반 이상을 가로막음!
      const dingX = side === -1 ? 54 : W - 54;
      const reachX = side === -1 ? W * 0.68 : W * 0.32;
      dingEvent = {
        kind: "trip",
        side,
        x: dingX,
        y: 170,
        t: 0,
        reachX,
        armX: dingX + (side === -1 ? 20 : -20),
        armY: 165,
        cleared: false,
        expr: "deadpan",
        speech: "걸려라...",
      };
      window.SFX.noodle();
    }
  }

  /* ============================================================
     메인 업데이트 루프
     ============================================================ */
  function update(dt) {
    globalT += dt;

    // 눈송이 업데이트
    for (const sf of snowflakes) {
      sf.y += sf.sp * dt * (state === "playing" ? (speed / 220) : 0.7);
      sf.x += Math.sin(globalT * 2 + sf.drift) * 18 * dt;
      if (sf.y > H + 10) { sf.y = -10; sf.x = Math.random() * W; }
    }

    // 타이틀 화면: 캐릭터 라이브 디오라마 애니메이션
    if (state === "title") {
      scrollY += 130 * dt;
      player.rollAngle += 5.2 * dt;
      player.earFlap = Math.sin(globalT * 8) * 0.28;
      for (const pr of props) {
        pr.y += 130 * dt;
        if (pr.y > H + 90) pr.y = -90;
      }
      return;
    }

    // 히트스톱 (충돌 임팩트 극대화)
    if (hitStopT > 0) {
      hitStopT -= dt;
      return;
    }

    // 화면 흔들림 감쇠
    if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
    if (bannerT > 0) bannerT = Math.max(0, bannerT - dt);

    // 파티클 & 팝업 업데이트 (충돌/게임오버 중에도 살아 움직임!)
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === "debris") pt.vy += 580 * dt;
      if (pt.life >= pt.maxLife) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.t += dt;
      pp.y -= 42 * dt;
      if (pp.t >= pp.dur) popups.splice(i, 1);
    }

    // 코믹 대참사 연출 중
    if (state === "crash") {
      crashT += dt;
      player.rollAngle += 14 * dt;
      player.hopZ = Math.max(0, Math.sin(Math.min(1, crashT / 0.7) * Math.PI) * 95);
      if (crashT >= 1.18) {
        state = "gameover";
        gameoverCount += 1;
        try { localStorage.setItem(LS_RUNS, String(gameoverCount)); } catch (e) {}
        isNewBest = saveBest(Math.floor(score));
        window.SFX.gameover();
      }
      return;
    }

    if (state !== "playing") return;

    // 1. 레벨 & 속도 계산 (느긋이 슬로우 적용)
    const lvInfo = getLevelInfo(distance);
    if (lvInfo.lv > currentLv) {
      currentLv = lvInfo.lv;
      maxLv = Math.max(maxLv, currentLv);
      window.SFX.levelUp();
      showBanner("SPEED UP! LV." + currentLv, lvInfo.label);
      addBurst(player.x, PLAYER_Y - 30, C.GOLD, 16);
    }
    const slowMult = player.chillT > 0 ? 0.56 : 1.0;
    const shieldMult = player.shieldT > 0 ? 1.12 : 1.0;
    const targetSpeed = lvInfo.speed * slowMult * shieldMult;
    speed += (targetSpeed - speed) * Math.min(1, dt * 6);

    const dy = speed * dt;
    scrollY += dy;
    distance += dy * 0.085;
    const sizeMult = Math.min(5, 1 + Math.floor((player.size - 1) * 3.5));
    score += dy * 0.06 * sizeMult * (player.shieldT > 0 ? 1.5 : 1);

    if (showHintT > 0) showHintT = Math.max(0, showHintT - dt);
    if (player.shieldT > 0) player.shieldT = Math.max(0, player.shieldT - dt);
    if (player.chillT > 0) player.chillT = Math.max(0, player.chillT - dt);
    if (player.invulnT > 0) player.invulnT = Math.max(0, player.invulnT - dt);
    if (player.slipT > 0) player.slipT = Math.max(0, player.slipT - dt);
    if (player.exprTimer > 0) {
      player.exprTimer -= dt;
      if (player.exprTimer <= 0) player.expr = "happy";
    }
    if (rescueAnim) {
      rescueAnim.t += dt;
      if (rescueAnim.t >= rescueAnim.dur) rescueAnim = null;
    }

    // 2. 플레이어 좌우 조종 (슬라이드 + 키보드 + 미끄러짐)
    const keyDir = (input.keys["ArrowRight"] || input.keys["KeyD"] ? 1 : 0) -
                   (input.keys["ArrowLeft"] || input.keys["KeyA"] ? 1 : 0);
    if (keyDir !== 0) {
      player.targetX = Math.max(TRACK_L + 28, Math.min(TRACK_R - 28, player.targetX + keyDir * 440 * dt));
      showHintT = Math.min(showHintT, 0.2);
    }
    if (player.slipT > 0) {
      // 바나나/빙판 미끄러짐: 빙글빙글 비틀거림!
      player.targetX += Math.sin(globalT * 24) * 240 * dt;
      player.targetX = Math.max(TRACK_L + 28, Math.min(TRACK_R - 28, player.targetX));
    }

    const prevX = player.x;
    const steerLerp = player.slipT > 0 ? 5.5 : 13.5;
    player.x += (player.targetX - player.x) * Math.min(1, dt * steerLerp);
    player.vx = (player.x - prevX) / Math.max(0.001, dt);
    player.tilt = Math.max(-0.34, Math.min(0.34, player.vx * 0.00075 + (player.slipT > 0 ? Math.sin(globalT * 28) * 0.25 : 0)));
    player.earFlap = Math.max(-0.5, Math.min(0.5, -player.vx * 0.0011)) + Math.sin(globalT * 15) * 0.14;
    player.rollAngle += (speed / (36 * player.size)) * dt * 2.2;

    // 점프 물리 (감자공 웅크려 BOING-HOP!)
    if (player.hopZ > 0 || player.hopVz > 0) {
      player.hopZ += player.hopVz * dt;
      player.hopVz -= 1650 * dt;
      if (player.hopZ <= 0) {
        player.hopZ = 0;
        player.hopVz = 0;
        // 착지 스쿼시 & 충격파!
        player.squashX = 1.28;
        player.squashY = 0.74;
        window.SFX.land();
        addBurst(player.x, PLAYER_Y + 14, mode === "snow" ? "#DCEFFF" : "#E8DAC0", 9);
      }
    }
    // 스쿼시 복원
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 11);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 11);

    // 굴러간 자국 & 눈/먼지 스프레이
    if (player.hopZ < 4) {
      if (Math.random() < 0.55) addTrailPuff();
      ruts.push({ x: player.x, y: PLAYER_Y + 16, w: 26 * player.size });
    }
    for (let i = ruts.length - 1; i >= 0; i--) {
      ruts[i].y += dy;
      if (ruts[i].y > H + 40) ruts.splice(i, 1);
    }

    // 배경 소품 패럴랙스
    for (const pr of props) {
      pr.y += dy * 0.92;
      if (pr.y > H + 90) {
        pr.y = -90 - Math.random() * 40;
        pr.kind = Math.floor(Math.random() * 3);
      }
    }

    // 3. 스포너
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle(lvInfo);
      spawnTimer = lvInfo.spawnEvery * (0.82 + Math.random() * 0.36);
    }
    pickupTimer -= dt;
    if (pickupTimer <= 0) {
      spawnPickup();
      pickupTimer = 0.65 + Math.random() * 0.45;
    }
    sidekickTimer -= dt;
    if (sidekickTimer <= 0) {
      spawnSidekick();
      sidekickTimer = 9.5 + Math.random() * 4.5;
    }
    if (lvInfo.dingChance > 0 && !dingEvent) {
      dingTimer -= dt;
      if (dingTimer <= 0) {
        if (Math.random() < lvInfo.dingChance + 0.25) spawnDingEvent(lvInfo);
        dingTimer = Math.max(3.6, 7.2 - lvInfo.lv * 0.75);
      }
    }

    // 4. 픽업 충돌 (눈/간식 커지기 + 볼빵이 + 느긋이)
    const grabR = 32 * (0.88 + (player.size - 1) * 0.42);
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.y += dy * (pk.kind === "turtle" ? 0.62 : 1.0);
      pk.bob += dt * 7;
      if (pk.kind === "hamster") {
        pk.x += Math.sin(pk.bob * 0.6) * 45 * dt;
      }
      if (pk.y > H + 60 || pk.taken) {
        pickups.splice(i, 1);
        continue;
      }
      const d = Math.hypot(pk.x - player.x, pk.y - (PLAYER_Y - player.hopZ * 0.45));
      if (d < grabR + 22) {
        pk.taken = true;
        combo += 1;
        player.rescueCharge = Math.min(100, player.rescueCharge + 10);

        // 만약 띵띵이가 노리던 간식을 헤벌멍이 먼저 가로챘다면!
        const beatDing = dingEvent && dingEvent.kind === "steal" && dingEvent.targetPickup === pk && !dingEvent.grabbed;
        if (beatDing) {
          dingEvent.expr = "annoyed";
          score += 80;
          addPopup(pk.x, pk.y - 24, "가로채기! +80", C.GOLD, 20);
        }

        if (pk.kind === "hamster") {
          player.shieldT = 4.6;
          score += 100;
          player.expr = "excited";
          player.exprTimer = 1.0;
          window.SFX.hamster();
          addBurst(pk.x, pk.y, C.GOLD, 16);
          addPopup(pk.x, pk.y - 20, "볼빵이 실드! +100", C.GOLD, 19);
        } else if (pk.kind === "turtle") {
          player.chillT = 3.8;
          score += 75;
          player.expr = "happy";
          window.SFX.turtle();
          addBurst(pk.x, pk.y, C.TURTLE_PURPLE, 14);
          addPopup(pk.x, pk.y - 20, "느긋 타임~", C.TURTLE_PURPLE, 19);
        } else {
          // 눈덩이 / 간식 — 몸 크기 성장!
          const prevMega = player.size >= 1.65;
          player.size = Math.min(2.2, player.size + 0.085);
          player.maxSize = Math.max(player.maxSize, player.size);
          player.squashX = 1.18;
          player.squashY = 0.85;
          player.expr = "excited";
          player.exprTimer = 0.35;
          const pts = 20 * sizeMult;
          score += pts;
          if (!prevMega && player.size >= 1.65) {
            window.SFX.grow();
            addPopup(player.x, PLAYER_Y - 72, "MEGA SIZE! 돌파 가능!", C.GOLD, 20);
          } else {
            window.SFX.pickup();
            addPopup(pk.x, pk.y - 16, "+" + pts, mode === "snow" ? "#8FD3FF" : "#FFB84D", 16);
          }
          addBurst(pk.x, pk.y, mode === "snow" ? "#FFFFFF" : "#FFD080", 8);
        }
        pickups.splice(i, 1);
      }
    }

    // 5. 띵띵이 국수팔 이벤트 업데이트!
    if (dingEvent) {
      dingEvent.t += dt;
      if (dingEvent.kind === "steal") {
        const tp = dingEvent.targetPickup;
        if (!dingEvent.grabbed && tp && !tp.taken && tp.y < H - 140) {
          // 목표 간식/눈덩이를 향해 국수팔이 스르륵 뻗음!
          const reach = Math.min(1, dingEvent.t / 0.65);
          const startX = dingEvent.x + (dingEvent.side === -1 ? 18 : -18);
          dingEvent.armX = startX + (tp.x - startX) * reach;
          dingEvent.armY = (dingEvent.y - 110) + (tp.y - (dingEvent.y - 110)) * reach;
          if (reach >= 0.98) {
            dingEvent.grabbed = true;
            tp.taken = true;
            dingEvent.expr = "smug";
            dingEvent.speech = "내 꺼.";
            addPopup(tp.x, tp.y - 16, "띵띵이가 뺏음!", C.DING_GREEN, 17);
          }
        } else {
          // 팔을 쏙 회수
          const homeX = dingEvent.x + (dingEvent.side === -1 ? 16 : -16);
          dingEvent.armX += (homeX - dingEvent.armX) * Math.min(1, dt * 7);
          dingEvent.armY += ((dingEvent.y - 80) - dingEvent.armY) * Math.min(1, dt * 7);
          if (dingEvent.t > 2.05) dingEvent = null;
        }
      } else if (dingEvent.kind === "trip") {
        // 국수팔 가로막기: 먼저 0.22초 팔을 쭉 뻗으며 예고 후, 트랙과 함께 내려옴!
        const startX = dingEvent.x + (dingEvent.side === -1 ? 18 : -18);
        const extend = Math.min(1, dingEvent.t / 0.32);
        if (dingEvent.t > 0.22) {
          dingEvent.y += dy * 0.78;
        }
        dingEvent.armX = startX + (dingEvent.reachX - startX) * extend;
        dingEvent.armY = dingEvent.y - 14;

        // 충돌 판정 (높이 맞을 때: 감자점프로 뛰어넘기 가능!)
        const minX = Math.min(startX, dingEvent.armX);
        const maxX = Math.max(startX, dingEvent.armX);
        if (Math.abs(dingEvent.armY - PLAYER_Y) < 24 && player.x > minX - 18 && player.x < maxX + 18) {
          if (player.hopZ > 24) {
            if (!dingEvent.cleared) {
              dingEvent.cleared = true;
              dingEvent.expr = "annoyed";
              dingEvent.speech = "쳇...";
              score += 60;
              window.SFX.closeCall();
              addPopup(player.x, PLAYER_Y - 76, "국수팔 점프! +60", C.MINT, 19);
            }
          } else if (player.invulnT <= 0) {
            if (player.shieldT > 0) {
              player.shieldT = 0;
              player.invulnT = 1.1;
              dingEvent.cleared = true;
              dingEvent.expr = "shock";
              dingEvent.speech = "앗!";
              window.SFX.smash();
              addBurst(player.x, PLAYER_Y, C.GOLD, 14);
              addPopup(player.x, PLAYER_Y - 60, "볼빵이 방어!", C.GOLD, 19);
            } else {
              handleFatalHit("띵띵이 국수팔에 걸려 넘어졌어요!");
            }
          }
        }
        if (dingEvent && dingEvent.y > H + 150) dingEvent = null;
      }
    }

    // 6. 장애물 이동 & 충돌 판정
    const hitR = 24 * (0.88 + (player.size - 1) * 0.34);
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.y += dy;
      if (ob.kind === "moving") {
        ob.x += ob.vx * dt * slowMult;
        ob.rot += (ob.vx * 0.03) * dt;
        if (ob.x < TRACK_L + ob.r) { ob.x = TRACK_L + ob.r; ob.vx = Math.abs(ob.vx); }
        if (ob.x > TRACK_R - ob.r) { ob.x = TRACK_R - ob.r; ob.vx = -Math.abs(ob.vx); }
      }
      if (ob.y > H + 90) { obstacles.splice(i, 1); continue; }

      const distOb = Math.hypot(ob.x - player.x, ob.y - PLAYER_Y);

      // 가까이 오면 헤벌멍 패닉 표정!
      if (ob.y < PLAYER_Y && ob.y > PLAYER_Y - 170 && Math.abs(ob.x - player.x) < 48 && player.expr === "happy") {
        player.expr = "panic";
        player.exprTimer = 0.25;
      }

      // 아슬아슬 근접 회피 보너스
      if (!ob.closeCalled && ob.y > PLAYER_Y + 28 && Math.abs(ob.x - player.x) < hitR + ob.r + 24) {
        ob.closeCalled = true;
        score += 30;
        window.SFX.closeCall();
        addPopup(player.x, PLAYER_Y - 58, "아슬아슬! +30", "#7ED6DF", 15);
      }

      if (distOb < hitR + ob.r - 4) {
        // 점프로 넘을 수 있는 장애물 (small, slip)
        if (player.hopZ > 26 && (ob.kind === "small" || ob.kind === "slip")) {
          if (!ob.hoppedOver) {
            ob.hoppedOver = true;
            score += 45;
            window.SFX.closeCall();
            addPopup(player.x, PLAYER_Y - 72, "감자 점프! +45", C.GOLD, 17);
          }
          continue;
        }

        // 미끄러짐 장애물 (빙판/바나나)
        if (ob.kind === "slip") {
          player.slipT = 0.95;
          player.expr = "panic";
          player.exprTimer = 0.95;
          window.SFX.slip();
          addBurst(ob.x, ob.y, "#FFE066", 10);
          addPopup(player.x, PLAYER_Y - 62, "미끌!!", "#FFE066", 20);
          obstacles.splice(i, 1);
          continue;
        }

        // 메가 사이즈(1.65x+) 또는 볼빵이 실드: 작은 장애물 박살!
        if ((player.size >= 1.65 && ob.kind === "small") || player.shieldT > 0) {
          if (player.shieldT > 0 && ob.kind !== "small") {
            player.shieldT = 0;
            player.invulnT = 1.1;
            addPopup(ob.x, ob.y - 30, "볼빵이 방어!", C.GOLD, 19);
          } else {
            score += 40;
            addPopup(ob.x, ob.y - 25, "SMASH! +40", C.CORAL, 19);
          }
          window.SFX.smash();
          shakeT = 0.16; shakeAmt = 6;
          addBurst(ob.x, ob.y, C.CORAL, 14);
          obstacles.splice(i, 1);
          continue;
        }

        if (player.invulnT > 0) continue;

        handleFatalHit(ob.kind === "moving" ? "굴러온 장애물과 정면 충돌!" : "장애물에 콰당 부딪혔어요!");
        break;
      }
    }
  }

  function handleFatalHit(reason) {
    // 띵띵이 자동 구출 게이지가 100%면 1회 극적 국수팔 구출!
    if (player.hasAutoRescue && player.rescueCharge >= 100) {
      player.hasAutoRescue = false;
      player.rescueCharge = 0;
      triggerDingRescue(false);
      return;
    }

    // 쇼츠감 코믹 대참사 시작!
    state = "crash";
    crashT = 0;
    crashReason = reason;
    hitStopT = 0.12;
    shakeT = 0.55;
    shakeAmt = 14;
    player.expr = "dizzy";
    window.SFX.crash();
    addBurst(player.x, PLAYER_Y, mode === "snow" ? "#FFFFFF" : "#FFD080", 26);
    addBurst(player.x, PLAYER_Y - 10, C.CORAL, 14);
  }

  /* ============================================================
     배경 렌더링 (레이어드 패럴랙스 + 마커 낙서 디테일)
     ============================================================ */
  function drawBackground() {
    const S = window.Sprites;
    const bgKey = mode === "snow" ? "bg_snow" : "bg_living";
    const bgImg = S && S.get(bgKey);

    if (bgImg) {
      // 직교 일러스트 트랙 무한 수직 스크롤 (450x800 풀블리드)
      const sy = ((scrollY % H) + H) % H;
      ctx.drawImage(bgImg, 0, sy - H, W, H);
      ctx.drawImage(bgImg, 0, sy, W, H);
    } else {
      ctx.fillStyle = mode === "snow" ? "#DCEEFB" : "#E5C9A0";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = mode === "snow" ? "#FBFDFF" : "#FFF8EC";
      ctx.fillRect(TRACK_L, 0, TRACK_R - TRACK_L, H);
    }

    // 굴러간 자국 (눈밭 스키 트랙 / 거실 청소기 광택 자국)
    if ((state === "playing" || state === "crash") && player.hopZ < 8) {
      ctx.save();
      const baseR = (mode === "snow" ? 22 + player.size * 14 : 32);
      for (let i = 1; i <= 7; i++) {
        const ty = PLAYER_Y + 12 + i * 24;
        const a = (1 - i / 8) * 0.24;
        ctx.fillStyle = mode === "snow"
          ? ("rgba(140, 192, 230, " + a.toFixed(2) + ")")
          : ("rgba(210, 182, 138, " + a.toFixed(2) + ")");
        ctx.beginPath();
        ctx.ellipse(player.x - player.vx * i * 0.018, ty, baseR * (1 - i * 0.05), 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // LV.3 이상 또는 메가 사이즈 고속 스피드라인!
    if ((state === "playing") && (currentLv >= 3 || player.size >= 1.65)) {
      const intensity = Math.min(1, (speed - 310) / 220 + (player.size >= 1.65 ? 0.35 : 0));
      if (intensity > 0.05) {
        ctx.save();
        ctx.strokeStyle = mode === "snow"
          ? ("rgba(255, 255, 255, " + (0.38 * intensity).toFixed(2) + ")")
          : ("rgba(255, 240, 196, " + (0.38 * intensity).toFixed(2) + ")");
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (let i = 0; i < 8; i++) {
          const isLeft = i % 2 === 0;
          const lx = isLeft ? (18 + (i * 11) % 34) : (W - 18 - (i * 11) % 34);
          const ly = ((scrollY * 1.9 + i * 137) % (H + 140)) - 70;
          const len = 46 + (i % 3) * 28;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx, ly + len);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 은은한 상하단 비네트 (상업용 모바일 게임 프레임 깊이감)
    const topGrad = ctx.createLinearGradient(0, 0, 0, 110);
    topGrad.addColorStop(0, "rgba(24, 30, 44, 0.22)");
    topGrad.addColorStop(1, "rgba(24, 30, 44, 0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 110);

    const botGrad = ctx.createLinearGradient(0, H - 120, 0, H);
    botGrad.addColorStop(0, "rgba(24, 30, 44, 0)");
    botGrad.addColorStop(1, "rgba(24, 30, 44, 0.18)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 120, W, 120);
  }

  function drawObstacle(ob) {
    const S = window.Sprites;
    const v = ob.variant || 0;

    ctx.save();
    ctx.translate(ob.x, ob.y);

    // 바닥 부드러운 접지 그림자
    const shR = ob.kind === "big" ? ob.r * 1.18 : ob.r * 1.02;
    const shY = ob.kind === "slip" ? 4 : ob.r * 0.62;
    ctx.fillStyle = "rgba(24, 28, 40, 0.24)";
    ctx.beginPath();
    ctx.ellipse(0, shY, shR, shR * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 점프 불가 큰 장애물에는 은은한 빨간 위험 경고 링!
    if (ob.kind === "big") {
      const pulse = 0.5 + Math.sin(globalT * 7) * 0.25;
      ctx.strokeStyle = "rgba(255, 90, 76, " + (0.55 * pulse).toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, shY, shR * 1.14, shR * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    let key = null;
    let drawSz = ob.r * 2.4;
    let rot = 0;

    if (ob.kind === "small") {
      if (mode === "snow") {
        key = v === 0 ? "obs_mini_snowman" : (v === 1 ? "obs_slipper" : "obs_sock");
        drawSz = v === 0 ? 64 : 56;
        rot = v === 0 ? Math.sin(globalT * 4 + ob.x) * 0.05 : (v === 1 ? -0.18 : 0.2);
      } else {
        key = v === 0 ? "obs_slipper" : (v === 1 ? "obs_remote" : "obs_sock");
        drawSz = 58;
        rot = v === 0 ? -0.18 : (v === 1 ? 0.16 : -0.2);
      }
    } else if (ob.kind === "slip") {
      key = mode === "snow" ? "obs_ice_puddle" : "obs_banana";
      drawSz = mode === "snow" ? 76 : 58;
    } else if (ob.kind === "moving") {
      if (mode === "snow") {
        key = "obs_rolling_head";
        drawSz = ob.r * 2.45;
        rot = ob.rot;
      } else {
        key = (v % 2 === 0) ? "obs_cushion" : "vacuum";
        drawSz = (v % 2 === 0) ? 72 : 64;
        rot = ob.rot * 0.65;
      }
    } else {
      // big
      key = mode === "snow" ? "obs_big_snowman" : "obs_parcel_box";
      drawSz = mode === "snow" ? 96 : 86;
      rot = mode === "snow" ? Math.sin(globalT * 5 + ob.x) * 0.04 : 0;
    }

    const drawn = key && S && S.draw(ctx, key, 0, ob.kind === "big" ? -6 : 0, drawSz, { rot });
    if (!drawn) {
      ctx.beginPath();
      ctx.arc(0, 0, ob.r, 0, Math.PI * 2);
      fillStroke(ctx, "#FF9A8B", 3.6);
    }
    ctx.restore();
  }

  function drawPickup(pk) {
    const by = pk.y + Math.sin(pk.bob) * 4.5;
    if (pk.kind === "hamster") {
      window.Chars.drawHamster(ctx, pk.x, by, 1.0, globalT);
    } else if (pk.kind === "turtle") {
      window.Chars.drawTurtle(ctx, pk.x, by, 1.0, globalT, true);
    } else {
      const isSnow = pk.kind === "snow";
      const glowCol = isSnow ? "rgba(155, 218, 255, 0.45)" : "rgba(255, 214, 110, 0.45)";
      ctx.save();
      ctx.translate(pk.x, by);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
      g.addColorStop(0, glowCol);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();

      const key = isSnow ? "pickup_snow" : "pickup_bone";
      const rot = isSnow ? Math.sin(pk.bob * 0.4) * 0.14 : Math.sin(pk.bob * 0.5) * 0.22;
      const sc = 1 + Math.sin(globalT * 6 + pk.bob) * 0.06;
      const drawn = window.Sprites && window.Sprites.draw(ctx, key, 0, 0, isSnow ? 48 : 52, {
        rot,
        scaleX: sc,
        scaleY: sc,
      });
      if (!drawn) {
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); fillStroke(ctx, "#FFE066", 3.2);
      }
      ctx.restore();
    }
  }

  /* ============================================================
     상업용 모바일 게임 글로시 코믹 UI 헬퍼
     ============================================================ */
  function shadeHex(hex, amt) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return "#D0C8B8";
    const num = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amt));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amt));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function drawButton(x, y, w, h, label, bg, textColor, fontSize, onClick, iconKey) {
    buttons.push({ x, y, w, h, onClick });
    const r = Math.min(20, h * 0.34);
    ctx.save();

    // 1. 부드러운 드롭 섀도우
    ctx.fillStyle = "rgba(24, 26, 36, 0.28)";
    ctx.beginPath(); ctx.roundRect(x + 2, y + 8, w, h, r); ctx.fill();

    // 2. 3D 하단 입체 림 (검정 외곽선 포함)
    ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, r);
    fillStroke(ctx, shadeHex(bg, -38), 3.6);

    // 3. 버튼 본체 (상단 밝음 -> 하단 원래색 그라데이션)
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, shadeHex(bg, 20));
    grad.addColorStop(0.55, bg);
    grad.addColorStop(1, shadeHex(bg, -12));
    ctx.beginPath(); ctx.roundRect(x, y, w, h - 2, r);
    fillStroke(ctx, grad, 3.6);

    // 4. 상단 글로시 하이라이트 바
    ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 5, w - 24, Math.max(6, h * 0.19), 6);
    ctx.fill();

    // 5. 선택적 스프라이트 아이콘 + 텍스트
    ctx.font = "bold " + (fontSize || 20) + "px DoHyeon, ComicRelief, sans-serif";
    ctx.fillStyle = textColor || C.INK;
    ctx.textBaseline = "middle";

    if (iconKey && window.Sprites && window.Sprites.get(iconKey)) {
      const iconSz = Math.min(34, h * 0.62);
      const tw = ctx.measureText(label).width;
      const totalW = iconSz + 8 + tw;
      const startX = x + (w - totalW) / 2;
      window.Sprites.draw(ctx, iconKey, startX + iconSz / 2, y + h / 2 - 1, iconSz);
      ctx.textAlign = "left";
      ctx.fillText(label, startX + iconSz + 8, y + h / 2);
    } else {
      ctx.textAlign = "center";
      ctx.fillText(label, x + w / 2, y + h / 2);
    }
    ctx.restore();
  }

  function drawPanel(x, y, w, h, r, fill) {
    ctx.save();
    ctx.fillStyle = "rgba(24, 26, 36, 0.24)";
    ctx.beginPath(); ctx.roundRect(x + 2, y + 6, w, h, r); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    fillStroke(ctx, fill || "rgba(255, 253, 247, 0.96)", 3.5);
    ctx.restore();
  }

  /* ============================================================
     화면별 렌더링
     ============================================================ */
  function drawTitle() {
    drawBackground();

    // 상단 유틸 버튼 (사운드, 광고 제거)
    drawButton(W - 64, 18, 46, 44, window.SFX.isMuted() ? "🔇" : "🔊", "#FFFDF7", C.INK, 20, () => {
      window.SFX.toggleMute();
    });
    const adsOff = window.AdManager.adsRemoved();
    drawButton(18, 18, 122, 44, adsOff ? "✓ 광고제거ON" : "🚫 광고제거", adsOff ? C.MINT : "#FFFDF7", C.INK, 15, () => {
      window.SFX.tap();
      window.AdManager.setAdsRemoved(!adsOff);
    });

    // 상업용 코믹 타이틀 로고 배너
    ctx.save();
    ctx.translate(W / 2, 134);
    ctx.rotate(-0.02 + Math.sin(globalT * 2.4) * 0.01);

    // 그림자 + 3D 림
    ctx.fillStyle = "rgba(24, 26, 36, 0.28)";
    ctx.beginPath(); ctx.roundRect(-182, -46, 364, 108, 26); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-186, -54, 368, 108, 26);
    fillStroke(ctx, "#FFFDF7", 4.5);

    // 상단 리본 필
    const ribGrad = ctx.createLinearGradient(0, -48, 0, -10);
    ribGrad.addColorStop(0, "#FFEE88");
    ribGrad.addColorStop(1, "#FFC940");
    ctx.beginPath(); ctx.roundRect(-156, -45, 312, 34, 14);
    fillStroke(ctx, ribGrad, 2.8);

    ctx.font = "bold 17px ComicRelief, DoHyeon, sans-serif";
    ctx.fillStyle = C.INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★ DERP ROLL ARCADE ★", 0, -28);

    // 메인 타이틀 (외곽선 + 그림자)
    ctx.font = "bold 40px DoHyeon, sans-serif";
    ctx.fillStyle = "rgba(27,27,34,0.18)";
    ctx.fillText("헤벌멍 대굴대굴!", 2, 24);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#FFFFFF";
    ctx.strokeText("헤벌멍 대굴대굴!", 0, 21);
    ctx.fillStyle = C.INK;
    ctx.fillText("헤벌멍 대굴대굴!", 0, 21);
    ctx.restore();

    // 라이브 일러스트 디오라마 (헤벌멍 + 눈덩이/청소기 + 띵띵이 국수팔 + 사이드킥!)
    const derpY = 408 + Math.sin(globalT * 6) * 7;
    const derpHop = Math.max(0, Math.sin(globalT * 3.1)) * 22;

    // 사이드킥 볼빵이 & 느긋이
    window.Chars.drawTurtle(ctx, 84, 336, 0.92, globalT, true);
    window.Chars.drawHamster(ctx, 76, 442, 0.96, globalT);

    // 주인공 헤벌멍
    window.Chars.drawDerpRoller(ctx, W / 2 - 14, derpY + 18, {
      mode,
      heroScale: 1.04,
      t: globalT,
      rollAngle: player.rollAngle,
      size: 1.32 + Math.sin(globalT * 2) * 0.1,
      hopZ: derpHop,
      earFlap: player.earFlap,
      expr: derpHop > 10 ? "excited" : "happy",
      squashX: derpHop > 10 ? 0.93 : 1.03,
      squashY: derpHop > 10 ? 1.08 : 0.97,
    });

    // 오른쪽 띵띵이 국수팔 쿡쿡!
    const pokeX = W / 2 + 52 + Math.sin(globalT * 3.4) * 26;
    window.Chars.drawDingActor(ctx, W - 44, 468, {
      t: globalT,
      scale: 0.95,
      flip: true,
      expr: "smug",
      armTarget: { x: pokeX, y: derpY - 46 },
      holdItem: mode === "snow" ? "snow" : "snack",
    });

    // 최고 기록 배지
    if (bestScore > 0) {
      ctx.save();
      drawPanel(W / 2 - 102, 488, 204, 36, 18, "#FFE066");
      ctx.font = "bold 17px DoHyeon, sans-serif";
      ctx.fillStyle = C.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🏆 최고기록 " + bestScore.toLocaleString(), W / 2, 506);
      ctx.restore();
    }

    // 모드 선택 카드 2개 (일러스트 스프라이트 아이콘 포함!)
    drawButton(40, 540, 178, 64, "눈덩이 굴리기", mode === "snow" ? "#9CD3F5" : "#FFFDF7", C.INK, 17, () => {
      window.SFX.tap(); mode = "snow";
    }, "snowball");
    drawButton(232, 540, 178, 64, "거실 대굴대굴", mode === "vacuum" ? "#FFD29D" : "#FFFDF7", C.INK, 17, () => {
      window.SFX.tap(); mode = "vacuum";
    }, "vacuum");

    // 시작 버튼 (크고 눈에 띄는 메인 CTA)
    drawButton(58, 626, W - 116, 76, "▶ 대굴대굴 시작!", "#FFE066", C.INK, 28, () => startRun());

    // 조작 안내 필
    ctx.save();
    ctx.fillStyle = "rgba(255, 253, 247, 0.88)";
    ctx.beginPath(); ctx.roundRect(42, 722, W - 84, 32, 16); ctx.fill();
    ctx.strokeStyle = "rgba(27,27,34,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "bold 14px DoHyeon, sans-serif";
    ctx.fillStyle = "#3E3C38";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("좌우로 밀어서 굴리고 · 화면을 톡! 탭하면 감자 점프!", W / 2, 738);
    ctx.restore();
  }

  function drawHUD() {
    const lvInfo = getLevelInfo(distance);
    const nextLv = LEVELS.find(l => l.lv === lvInfo.lv + 1);
    const prog = nextLv ? Math.min(1, (distance - lvInfo.dist) / (nextLv.dist - lvInfo.dist)) : 1;

    ctx.save();
    // 상단 좌측: 점수 & 거리
    drawPanel(14, 14, 156, 62, 16, "rgba(255, 253, 247, 0.94)");
    ctx.font = "bold 26px DoHyeon, sans-serif";
    ctx.fillStyle = C.INK;
    ctx.textAlign = "left";
    ctx.fillText(Math.floor(score).toLocaleString(), 26, 44);
    ctx.font = "bold 13px DoHyeon, sans-serif";
    ctx.fillStyle = "#5B5852";
    ctx.fillText(Math.floor(distance) + "m  ·  크기 " + player.size.toFixed(1) + "x", 26, 64);

    // 상단 중앙/우측: 레벨 진행 바
    drawPanel(178, 14, 198, 62, 16, "rgba(255, 253, 247, 0.94)");
    ctx.font = "bold 17px DoHyeon, sans-serif";
    ctx.fillStyle = currentLv >= 4 ? "#E04838" : C.INK;
    ctx.fillText("LV." + currentLv + (currentLv >= 5 ? " MAX" : "") + "  " + Math.round(speed) + "속", 190, 38);

    // 그라데이션 진행 바
    ctx.beginPath(); ctx.roundRect(190, 48, 174, 14, 7); fillStroke(ctx, "#EAE4D6", 2.4);
    const barW = Math.max(10, 170 * prog);
    const barGrad = ctx.createLinearGradient(192, 0, 192 + 170, 0);
    if (currentLv >= 4) {
      barGrad.addColorStop(0, "#FF944D"); barGrad.addColorStop(1, "#FF4D4F");
    } else if (currentLv >= 3) {
      barGrad.addColorStop(0, "#FFE066"); barGrad.addColorStop(1, "#FF944D");
    } else {
      barGrad.addColorStop(0, "#7AD996"); barGrad.addColorStop(1, "#3CC47C");
    }
    ctx.fillStyle = barGrad;
    ctx.beginPath(); ctx.roundRect(192, 50, barW, 10, 5); ctx.fill();

    // 사운드 토글 버튼
    drawButton(W - 60, 16, 46, 46, window.SFX.isMuted() ? "🔇" : "🔊", "#FFFDF7", C.INK, 20, () => {
      window.SFX.toggleMute();
    });

    // 우하단 원터치 점프 버튼
    drawButton(W - 96, H - 96, 82, 76, "점프!", player.hopZ > 4 ? "#D8D4C8" : "#FFE066", C.INK, 20, () => {
      triggerHop();
    });

    // 좌하단: 띵띵이 국수팔 구출 게이지
    if (player.hasAutoRescue) {
      drawPanel(14, H - 54, 140, 36, 13, "rgba(255, 253, 247, 0.94)");
      ctx.fillStyle = player.rescueCharge >= 100 ? C.MINT : C.DING_GREEN;
      ctx.beginPath(); ctx.roundRect(17, H - 51, 134 * (player.rescueCharge / 100), 30, 10); ctx.fill();
      ctx.font = "bold 13px DoHyeon, sans-serif";
      ctx.fillStyle = C.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(player.rescueCharge >= 100 ? "🐱 국수팔 구출 READY!" : "🐱 구출 " + Math.floor(player.rescueCharge) + "%", 84, H - 36);
    }

    // 메가 사이즈 배지
    if (player.size >= 1.65) {
      drawPanel(W / 2 - 84, 84, 168, 30, 15, "#FFE066");
      ctx.font = "bold 14px DoHyeon, sans-serif";
      ctx.fillStyle = C.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💥 MEGA SIZE 돌파!", W / 2, 99);
    }

    // 초반 조작 힌트
    if (showHintT > 0) {
      ctx.globalAlpha = Math.min(1, showHintT);
      drawPanel(W / 2 - 156, H - 150, 312, 42, 21, "#FFFDF7");
      ctx.font = "bold 16px DoHyeon, sans-serif";
      ctx.fillStyle = C.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("👈 밀어서 좌우 굴리기 👉  |  톡! 점프", W / 2, H - 129);
      ctx.globalAlpha = 1;
    }

    // 레벨업 / 출발 배너
    if (bannerT > 0) {
      const a = Math.min(1, bannerT * 1.4);
      ctx.globalAlpha = a;
      drawPanel(W / 2 - 150, 154, 300, 76, 22, "#FFE066");
      ctx.font = "bold 28px DoHyeon, sans-serif";
      ctx.fillStyle = C.INK;
      ctx.textAlign = "center";
      ctx.fillText(bannerText, W / 2, 188);
      if (bannerSub) {
        ctx.font = "bold 15px DoHyeon, sans-serif";
        ctx.fillStyle = "#3E3828";
        ctx.fillText(bannerSub, W / 2, 214);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawWorld() {
    drawBackground();

    // 픽업 & 장애물
    for (const pk of pickups) drawPickup(pk);
    for (const ob of obstacles) drawObstacle(ob);

    // 띵띵이 국수팔 이벤트!
    if (dingEvent) {
      if (dingEvent.kind === "trip") {
        const startX = dingEvent.x + (dingEvent.side === -1 ? 18 : -18);
        const minX = Math.min(startX, dingEvent.reachX);
        const maxX = Math.max(startX, dingEvent.reachX);
        ctx.save();
        ctx.fillStyle = "rgba(255, 90, 76, 0.22)";
        ctx.fillRect(minX, dingEvent.armY - 16, maxX - minX, 32);
        ctx.strokeStyle = "#E03A2E";
        ctx.lineWidth = 3.2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(minX, dingEvent.armY);
        ctx.lineTo(maxX, dingEvent.armY);
        ctx.stroke();
        ctx.setLineDash([]);
        if (dingEvent.y < PLAYER_Y - 80) {
          window.Chars.drawStarburst(ctx, (minX + maxX) / 2, dingEvent.armY - 36, 25, C.CORAL, "점프!", 15);
        }
        ctx.restore();
      }
      window.Chars.drawDingActor(ctx, dingEvent.x, dingEvent.y + 102, {
        t: globalT,
        scale: 1.06,
        flip: dingEvent.side === 1,
        expr: dingEvent.expr,
        armTarget: { x: dingEvent.armX, y: dingEvent.armY },
        holdItem: dingEvent.grabbed ? (mode === "snow" ? "snow" : "snack") : null,
        speech: dingEvent.speech || null,
        danger: dingEvent.kind === "trip",
      });
    }

    // 헤벌멍 본체 (충돌 연출 중 눈덩이 모드면 2단 합체 눈사람 등장!)
    if (state === "crash" && crashT > 0.55 && mode === "snow") {
      window.Chars.drawDisasterSnowman(ctx, player.x, PLAYER_Y + 34, 1.15, globalT);
    } else {
      window.Chars.drawDerpRoller(ctx, player.x, PLAYER_Y, {
        mode,
        t: globalT,
        rollAngle: player.rollAngle,
        size: player.size,
        heroScale: 1.18,
        hopZ: player.hopZ,
        tilt: player.tilt,
        squashX: player.squashX,
        squashY: player.squashY,
        expr: state === "crash" ? "dizzy" : player.expr,
        earFlap: player.earFlap,
        curled: player.hopZ > 12,
        shield: player.shieldT > 0,
        chill: player.chillT > 0,
        invuln: player.invulnT > 0,
      });
    }

    // 띵띵이 국수팔 구출 애니메이션!
    if (rescueAnim) {
      const p = rescueAnim.t / rescueAnim.dur;
      const dingX = W - 54;
      const dingY = PLAYER_Y + 46;
      const armX = p < 0.55 ? player.x : (player.x + (dingX - player.x) * ((p - 0.55) / 0.45));
      window.Chars.drawDingActor(ctx, dingX, dingY, {
        t: globalT,
        scale: 1.1,
        flip: true,
        expr: "deadpan",
        speech: "에휴...",
        armTarget: { x: armX, y: PLAYER_Y - player.hopZ - 26 },
      });
    }

    // 충돌 시 코믹 폭발 배지 + 띵띵이 구경!
    if (state === "crash") {
      window.Chars.drawStarburst(ctx, player.x, PLAYER_Y - 166, 46 + Math.sin(crashT * 24) * 4, C.GOLD, "콰당!!", 26);
      if (mode === "vacuum") {
        window.Chars.drawDingActor(ctx, W - 40, PLAYER_Y + 60, { t: globalT, scale: 0.88, flip: true, expr: "smug", speech: "쯧쯧..." });
      }
    }

    // 파티클 (눈 스프레이, 먼지, 충돌 파편)
    for (const pt of particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r * (0.5 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fillStyle = pt.color;
      ctx.fill();
      if (pt.kind === "puff") {
        ctx.strokeStyle = C.INK; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }

    // 눈송이 (눈덩이 모드)
    if (mode === "snow") {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (const sf of snowflakes) {
        ctx.beginPath(); ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 점수/보너스 팝업
    for (const pp of popups) {
      const alpha = Math.max(0, 1 - pp.t / pp.dur);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "bold " + pp.size + "px DoHyeon, ComicRelief, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = C.INK;
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    }

    if (state === "playing") drawHUD();
  }

  function drawGameOver() {
    drawWorld();

    // 어두운 배경 막
    ctx.fillStyle = "rgba(20, 24, 36, 0.62)";
    ctx.fillRect(0, 0, W, H);

    // 상업용 결과 카드
    const cx = 30, cy = 96, cw = W - 60, ch = 594;
    ctx.save();
    drawPanel(cx, cy, cw, ch, 28, "#FFFDF7");

    // 상단 컬러 헤더 바
    const hGrad = ctx.createLinearGradient(cx, cy, cx, cy + 88);
    hGrad.addColorStop(0, "#FF8A7A");
    hGrad.addColorStop(1, "#FF6B5B");
    ctx.beginPath(); ctx.roundRect(cx + 10, cy + 10, cw - 20, 78, 20);
    fillStroke(ctx, hGrad, 3.2);

    ctx.font = "bold 32px DoHyeon, sans-serif";
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.INK;
    ctx.strokeText("대참사! 콰당!", W / 2, cy + 46);
    ctx.fillText("대참사! 콰당!", W / 2, cy + 46);
    ctx.font = "bold 14px DoHyeon, sans-serif";
    ctx.fillStyle = "#FFF7E6";
    ctx.fillText(crashReason || "헤벌멍이 굴러 넘어졌어요!", W / 2, cy + 72);

    // 점수 박스 + 헤벌멍 어질어질 일러스트 카메오!
    drawPanel(cx + 20, cy + 102, cw - 40, 128, 20, "#F8F3E6");
    if (window.Sprites) {
      window.Sprites.draw(ctx, mode === "snow" ? "derp_snowman" : "derp_dizzy", cx + 72, cy + 166, 86);
    }
    ctx.font = "bold 15px DoHyeon, sans-serif";
    ctx.fillStyle = "#6E685C";
    ctx.textAlign = "left";
    ctx.fillText("최종 점수", cx + 128, cy + 132);
    ctx.font = "bold 44px DoHyeon, sans-serif";
    ctx.fillStyle = C.INK;
    ctx.fillText(Math.floor(score).toLocaleString(), cx + 128, cy + 178);
    ctx.font = "bold 14px DoHyeon, sans-serif";
    ctx.fillStyle = isNewBest ? "#E04838" : "#6E685C";
    ctx.fillText(
      (isNewBest ? "🎉 NEW BEST!  " : "최고 " + bestScore.toLocaleString() + " · ") +
      "LV." + maxLv + " · " + player.maxSize.toFixed(1) + "x",
      cx + 128, cy + 208
    );
    ctx.restore();

    // 보상형 광고 #1: 이어하기 (판당 1회)
    let by = cy + 250;
    if (!continuedThisRun) {
      drawButton(cx + 20, by, cw - 40, 58, "📺 광고 보고 이어하기 (띵띵이 구출!)", "#7AD996", C.INK, 17, async () => {
        if (adBusy) return;
        adBusy = true;
        window.SFX.tap();
        const ok = await window.AdManager.showRewarded("띵띵이 국수팔 구출 이어하기");
        adBusy = false;
        if (ok) {
          continuedThisRun = true;
          triggerDingRescue(true);
        }
      });
      by += 70;
    }

    // 보상형 광고 #2: 점수 2배 (판당 1회)
    if (!doubledThisRun) {
      drawButton(cx + 20, by, cw - 40, 54, "📺 광고 보고 점수 2배!", "#FFE066", C.INK, 18, async () => {
        if (adBusy) return;
        adBusy = true;
        window.SFX.tap();
        const ok = await window.AdManager.showRewarded("이번 판 점수 2배 보너스");
        adBusy = false;
        if (ok) {
          doubledThisRun = true;
          score *= 2;
          isNewBest = saveBest(Math.floor(score)) || isNewBest;
          window.SFX.levelUp();
        }
      });
      by += 66;
    }

    // 다시 굴리기
    drawButton(cx + 20, cy + ch - 134, cw - 40, 58, "↻ 다시 굴리기 (RETRY)", "#9CD3F5", C.INK, 20, async () => {
      if (adBusy) return;
      window.SFX.tap();
      const every = (window.ADMOB_CONFIG && window.ADMOB_CONFIG.INTERSTITIAL_EVERY_GAMEOVERS) || 3;
      if (gameoverCount > 0 && gameoverCount % every === 0 && !window.AdManager.adsRemoved()) {
        adBusy = true;
        await window.AdManager.showInterstitial();
        adBusy = false;
      }
      startRun();
    });

    // 홈으로
    drawButton(cx + 20, cy + ch - 64, cw - 40, 48, "🏠 타이틀로", "#FFFDF7", C.INK, 17, () => {
      window.SFX.tap();
      state = "title";
    });
  }

  /* ============================================================
     메인 프레임 루프
     ============================================================ */
  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    update(dt);

    buttons = [];
    ctx.save();
    if (shakeT > 0) {
      const m = shakeAmt * (shakeT / 0.55);
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }

    if (state === "title") drawTitle();
    else if (state === "gameover") drawGameOver();
    else drawWorld();

    ctx.restore();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // 읽기 전용 검증용 디버그 스냅샷 (QA 자동화 확인용)
  window.__GAME_DEBUG__ = {
    getState() {
      return {
        state, mode, score: Math.floor(score), distance: Math.floor(distance),
        level: currentLv, speed: Math.round(speed),
        playerX: Math.round(player.x), hopZ: Math.round(player.hopZ),
        size: Number(player.size.toFixed(2)), rollAngle: Number(player.rollAngle.toFixed(2)),
        obstacles: obstacles.length, pickups: pickups.length,
        dingActive: dingEvent ? dingEvent.kind : null,
        adsRemoved: window.AdManager.adsRemoved(),
        gameoverCount, continuedThisRun, doubledThisRun,
      };
    },
    // QA 테스트용: 실제 플레이 루프를 그대로 돌면서 후반 구간/모드/성장/충돌까지 빠르게 검증
    setDistanceForQA(d) { distance = d; },
    setSizeForQA(s) { player.size = s; player.maxSize = Math.max(player.maxSize, s); },
    setModeForQA(m) { mode = m; },
    ensurePlayingForQA() { if (state !== 'playing') { state = 'playing'; crashT = 0; } player.invulnT = 1.5; obstacles = obstacles.filter(o => o.y < PLAYER_Y - 140); },
    forceDingForQA(kind) { dingEvent = null; spawnDingEvent({ lv: kind === "trip" ? 3 : 2, dingChance: 1 }, kind || "trip"); },
    triggerCrashForQA() { player.hasAutoRescue = false; player.shieldT = 0; player.invulnT = 0; handleFatalHit("띵띵이 국수팔에 걸려 넘어졌어요!"); },
    setGameOverCountForQA(n) { gameoverCount = n; },
  };
})();
