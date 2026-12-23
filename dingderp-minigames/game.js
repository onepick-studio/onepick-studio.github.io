/* ============================================================
   메인 게임 (game.js) — UI/연출/난이도 상승 개편 v2
   ------------------------------------------------------------
   화면 흐름: 타이틀 → (스테이지 선택) → 미니게임 소개 카드(1.25초)
             → 미니게임 → 성공/실패 → 다음 미니게임 → 게임오버
   - ARCADE : 5가지 미니게임 순환, 2클리어마다 LV 상승(속도·패턴·방해 추가)
   - STAGES : 원하는 미니게임 연습, 1클리어마다 LV 상승
   ============================================================ */
(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const U = window.DrawU;
  const C = window.Chars.C;
  const MG = window.MINIGAMES;
  const W = 450, H = 800;

  let scale = 1;
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / W, vh / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = Math.floor(W * scale) + "px";
    canvas.style.height = Math.floor(H * scale) + "px";
    canvas.width = Math.floor(W * scale * dpr);
    canvas.height = Math.floor(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };

  const G = {
    scene: "title",       // title | stages | intro | play | result | gameover | paused | stagefail
    mode: "arcade",       // arcade | stages
    score: 0, clears: 0, hearts: 3, level: 1, prevLevel: 1, speed: 1,
    best: LS.get("dingderp_best", 0),
    stageBest: LS.get("dingderp_stage_best", [0, 0, 0, 0, 0]),
    bonusHeart: false,
    continued: false,
    gameOvers: LS.get("dingderp_gameovers", 0),
    mgIndex: 0, mg: null,
    queue: [],
    introT: 0,
    timeLeft: 0, duration: 1,
    resultKind: null, resultT: 0,
    t: 0,
    buttons: [],
    busy: false,
    toast: null,
    stageStreak: 0,
    leveledUp: false,
    fx: {
      shakeT: 0, shakeAmt: 0, hitstopT: 0, parts: [], flash: 0,
      shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); this.shakeT = 0.3; },
      hitstop(t) { this.hitstopT = Math.max(this.hitstopT, t); },
      burst(x, y, color, n) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = 85 + Math.random() * 230;
          this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 65, life: 0.55 + Math.random() * 0.3, color, r: 4 + Math.random() * 5.5, star: Math.random() < 0.55 });
        }
      },
    },
  };
  window.__DD = G;

  function levelColor(lv) {
    if (lv >= 4) return C.RED;
    if (lv === 3) return C.ORANGE;
    if (lv === 2) return C.YELLOW;
    return C.TEAL;
  }

  /* ---------- 버튼 ---------- */
  function btn(id, x, y, w, h, label, sub, color, opts) {
    G.buttons.push(Object.assign({ id, x, y, w, h, label, sub, color: color || C.YELLOW }, opts || {}));
  }
  function drawButtons() {
    for (const b of G.buttons) {
      if (b.hidden) continue;
      const press = pressedBtn === b.id ? 3 : 0;
      ctx.save();
      if (b.disabled) ctx.globalAlpha = 0.48;
      // 진한 마커 드롭 섀도우
      U.rr(ctx, b.x + 4, b.y + 6, b.w, b.h, b.r || 18); ctx.fillStyle = C.INK; ctx.fill();
      U.box(ctx, b.x + press, b.y + press, b.w, b.h, b.r || 18, b.color, 4.8);
      // 상단 광택 하이라이트 (모바일 게임 버튼 감성)
      ctx.save();
      U.rr(ctx, b.x + press + 6, b.y + press + 5, b.w - 12, Math.max(8, b.h * 0.28), Math.max(4, (b.r || 18) - 6));
      ctx.fillStyle = "rgba(255,255,255,0.34)"; ctx.fill();
      ctx.restore();

      const cx = b.x + b.w / 2 + press, cy = b.y + b.h / 2 + press;
      if (b.icon) drawIcon(b.icon, b.x + 34 + press, cy, 0.9);
      const tx = b.icon ? cx + 16 : cx;
      if (b.sub) {
        U.text(ctx, b.label, tx, cy - 11, b.size || 30, b.textColor || C.INK, "center", false);
        U.text(ctx, b.sub, tx, cy + 16, 15, b.textColor || "#444", "center", false);
      } else {
        U.text(ctx, b.label, tx, cy, b.size || 30, b.textColor || C.INK, "center", false);
      }
      ctx.restore();
    }
  }
  function hitButton(x, y) {
    for (let i = G.buttons.length - 1; i >= 0; i--) {
      const b = G.buttons[i];
      if (b.hidden || b.disabled) continue;
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }
  function drawIcon(kind, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    if (kind === "play") {
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(14, 0); ctx.lineTo(-10, 14); ctx.closePath();
      ctx.fillStyle = C.RED; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
    } else if (kind === "heart") {
      heart(ctx, 0, 2, 15, C.RED);
    } else if (kind === "video") {
      U.rr(ctx, -18, -12, 26, 24, 5); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -5); ctx.lineTo(18, -12); ctx.lineTo(18, 12); ctx.lineTo(8, 5); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(1, 0); ctx.lineTo(-9, 6); ctx.closePath(); ctx.fillStyle = C.RED; ctx.fill();
    } else if (kind === "noads") {
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
      U.text(ctx, "AD", 0, 1, 13, C.INK, "center", false);
      ctx.beginPath(); ctx.moveTo(-11, 11); ctx.lineTo(11, -11); ctx.strokeStyle = C.RED; ctx.lineWidth = 5; ctx.stroke();
    } else if (kind === "home") {
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(0, -14); ctx.lineTo(16, 0); ctx.lineTo(11, 0); ctx.lineTo(11, 13); ctx.lineTo(-11, 13); ctx.lineTo(-11, 0); ctx.closePath();
      ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
    } else if (kind === "retry") {
      ctx.beginPath(); ctx.arc(0, 0, 12, -0.6, Math.PI * 1.5); ctx.strokeStyle = C.INK; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(16, 2); ctx.lineTo(4, 0); ctx.closePath(); ctx.fillStyle = C.INK; ctx.fill();
    }
    ctx.restore();
  }
  function heart(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 15, s / 15);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-16, 0, -12, -14, 0, -6);
    ctx.bezierCurveTo(12, -14, 16, 0, 0, 12);
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  /* ---------- 배경 종이 질감 ---------- */
  const paper = document.createElement("canvas");
  paper.width = W; paper.height = H;
  (function () {
    const p = paper.getContext("2d");
    for (let i = 0; i < 1500; i++) {
      p.fillStyle = Math.random() < 0.5 ? "rgba(30,30,36,0.032)" : "rgba(180,155,115,0.055)";
      p.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
    }
  })();

  /* ---------- 흐름 제어 & 난이도 계산 ---------- */
  function computeLevel() {
    if (G.mode === "stages") return 1 + G.stageStreak;
    return 1 + Math.floor(G.clears / 2);
  }
  function shuffleQueue() {
    const idx = [0, 1, 2, 3, 4];
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    if (idx[0] === G.mgIndex && G.clears > 0) { [idx[0], idx[1]] = [idx[1], idx[0]]; }
    G.queue = idx;
  }
  function startArcade() {
    G.mode = "arcade"; G.score = 0; G.clears = 0;
    G.hearts = 3 + (G.bonusHeart ? 1 : 0); G.bonusHeart = false;
    G.continued = false; G.level = 1; G.prevLevel = 1; G.speed = 1; G.leveledUp = false;
    shuffleQueue();
    nextArcade();
  }
  function nextArcade() {
    if (G.queue.length === 0) shuffleQueue();
    startIntro(G.queue.shift());
  }
  function startStage(i) {
    G.mode = "stages"; G.stageStreak = 0; G.level = 1; G.prevLevel = 1; G.speed = 1; G.leveledUp = false;
    startIntro(i);
  }
  function startIntro(i) {
    const nextLv = computeLevel();
    G.leveledUp = nextLv > G.prevLevel;
    G.level = nextLv;
    G.prevLevel = nextLv;
    G.speed = 1 + (G.level - 1) * 0.16;
    G.mgIndex = i; G.scene = "intro"; G.introT = 0;
    if (G.leveledUp) SFX.levelUp();
    else SFX.transition();
  }
  function startPlay() {
    const mg = MG[G.mgIndex];
    G.mg = mg;
    G.level = computeLevel();
    G.speed = 1 + (G.level - 1) * 0.16;
    mg.init(G);
    G.duration = mg.dur;
    G.timeLeft = mg.dur;
    G.scene = "play";
  }
  function onWin() {
    G.resultKind = "win"; G.resultT = 0; G.scene = "result";
    SFX.win();
    G.fx.burst(225, 360, C.YELLOW, 20);
    if (G.mode === "arcade") {
      const left = Math.ceil(G.timeLeft);
      G.score += Math.round(100 * G.speed) + left * 10;
      G.clears++;
    } else {
      G.stageStreak++;
      if (G.stageStreak > (G.stageBest[G.mgIndex] || 0)) { G.stageBest[G.mgIndex] = G.stageStreak; LS.set("dingderp_stage_best", G.stageBest); }
    }
  }
  function onLose() {
    SFX.vacuumStop();
    if (G.mode === "arcade") {
      G.hearts--;
      if (G.hearts <= 0) { gameOver(); return; }
    }
    G.resultKind = "lose"; G.resultT = 0; G.scene = "result";
    SFX.fail();
  }
  function gameOver() {
    G.scene = "gameover";
    SFX.fail();
    if (G.score > G.best) { G.best = G.score; LS.set("dingderp_best", G.best); }
    G.gameOvers++; LS.set("dingderp_gameovers", G.gameOvers);
    G.pendingInterstitial = (G.gameOvers % (window.ADMOB_CONFIG.INTERSTITIAL_EVERY_GAMEOVERS || 3) === 0);
  }
  async function maybeInterstitialThen(fn) {
    if (G.pendingInterstitial) {
      G.pendingInterstitial = false;
      G.busy = true;
      try { await AdManager.showInterstitial(); } catch (e) {}
      G.busy = false;
    }
    fn();
  }
  function goTitle() { SFX.vacuumStop(); G.scene = "title"; }

  /* ---------- 광고 동작 ---------- */
  async function watchContinueAd() {
    if (G.continued || G.busy) return;
    G.busy = true;
    const ok = await AdManager.showRewarded();
    G.busy = false;
    if (ok) {
      G.continued = true;
      G.hearts = 1;
      startIntro(G.mgIndex);
    } else toast("광고를 끝까지 봐야 이어할 수 있어요");
  }
  async function watchBonusAd() {
    if (G.busy) return;
    if (G.bonusHeart) { toast("보너스 하트는 이미 받았어요"); return; }
    G.busy = true;
    const ok = await AdManager.showRewarded();
    G.busy = false;
    if (ok) { G.bonusHeart = true; SFX.win(); toast("보너스 하트 +1! 다음 게임은 ♥4개로 시작"); }
  }
  async function removeAds() {
    const r = await AdManager.purchaseRemoveAds();
    if (r.test) toast(r.removed ? "광고 제거 켜짐 (PC 시험용)" : "광고 제거 꺼짐 (PC 시험용)");
    else if (!r.ok) toast("실제 결제는 구글 플레이 출시 때 연결됩니다");
  }
  function toast(msg) { G.toast = { msg, t: 2.2 }; }

  /* ---------- 업데이트 ---------- */
  function update(dt) {
    G.t += dt;
    const fx = G.fx;
    if (fx.shakeT > 0) { fx.shakeT -= dt; if (fx.shakeT <= 0) fx.shakeAmt = 0; }
    for (const p of fx.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
    fx.parts = fx.parts.filter(p => p.life > 0);
    if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
    if (G.busy) return;
    if (fx.hitstopT > 0) { fx.hitstopT -= dt; return; }

    if (G.scene === "intro") {
      G.introT += dt;
      if (G.introT >= 1.25) startPlay();
    } else if (G.scene === "play") {
      G.timeLeft -= dt;
      const r = G.mg.update(dt);
      if (r === "win") onWin();
      else if (r === "lose") onLose();
    } else if (G.scene === "result") {
      G.resultT += dt;
      G.mg.update(dt);
      if (G.resultT > 1.3) {
        if (G.mode === "arcade") {
          if (G.resultKind === "win") nextArcade();
          else startIntro(G.mgIndex);
        } else {
          if (G.resultKind === "win") startIntro(G.mgIndex);
          else G.scene = "stagefail";
        }
      }
    }
  }

  /* ---------- 그리기 ---------- */
  function draw() {
    G.buttons = [];
    ctx.save();
    const fx = G.fx;
    if (fx.shakeT > 0) {
      const a = fx.shakeAmt * (fx.shakeT / 0.3);
      ctx.translate((Math.random() - 0.5) * a * 2, (Math.random() - 0.5) * a * 2);
    }
    ctx.fillStyle = C.PAPER; ctx.fillRect(-20, -20, W + 40, H + 40);

    if (G.scene === "title") drawTitle();
    else if (G.scene === "stages") drawStages();
    else if (G.scene === "intro") { drawPlayfield(); drawIntro(); }
    else if (G.scene === "play") { drawPlayfield(); drawHUD(); }
    else if (G.scene === "result") { drawPlayfield(); drawHUD(); drawResultBanner(); }
    else if (G.scene === "stagefail") { drawPlayfield(); drawHUD(); drawStageFail(); }
    else if (G.scene === "gameover") { drawPlayfield(); drawHUD(); drawGameOver(); }
    else if (G.scene === "paused") { drawPlayfield(); drawHUD(); drawPaused(); }

    if (["intro", "play", "result", "stagefail", "gameover", "paused"].includes(G.scene)) { drawMuteIcon(); drawPauseIcon(); }

    for (const p of fx.parts) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      if (p.star) U.star(ctx, p.x, p.y, p.r * 1.4, p.color, p.life * 5);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(paper, 0, 0);
    ctx.restore();

    if (G.toast) {
      const tw = 386;
      U.box(ctx, (W - tw) / 2, 720, tw, 50, 14, C.INK, 3);
      U.text(ctx, G.toast.msg, W / 2, 745, 19, "#fff", "center", false);
    }
  }

  function drawPlayfield() { if (G.mg) G.mg.draw(ctx); }

  /* HUD: 하트, 점수, 난이도 LV 배지, 타이머, 음소거, 일시정지 */
  function drawHUD() {
    ctx.save();
    ctx.fillStyle = "rgba(255,253,247,0.95)"; ctx.fillRect(0, 0, W, 96);
    ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(W, 96); ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.restore();

    if (G.mode === "arcade") {
      const n = Math.max(3, G.hearts);
      for (let i = 0; i < n; i++) heart(ctx, 24 + i * 30, 30, 13, i < G.hearts ? C.RED : "#D8D4CC");
    } else {
      U.star(ctx, 26, 30, 14, C.YELLOW);
      U.text(ctx, "×" + G.stageStreak, 48, 31, 23, C.INK, "left", false);
    }

    if (G.mode === "arcade") {
      U.text(ctx, "SCORE " + G.score, 142, 22, 21, C.INK, "left", false);
      U.text(ctx, "BEST " + G.best, 142, 46, 16, "#777", "left", false);
    } else {
      U.text(ctx, "EP.0" + (G.mgIndex + 1), 118, 22, 21, C.INK, "left", false);
      U.text(ctx, "BEST ×" + (G.stageBest[G.mgIndex] || 0), 118, 46, 16, "#777", "left", false);
    }

    // 난이도 레벨 배지 (항상 표시! 올라갈수록 색이 뜨거워짐)
    const lvCol = levelColor(G.level);
    U.box(ctx, 258, 12, 76, 36, 12, lvCol, 3.5);
    U.text(ctx, "LV." + G.level, 296, 31, 20, G.level >= 4 ? "#FFFFFF" : C.INK, "center", false);

    btn("mute", 344, 10, 44, 44, "", null, "#FFFFFF", { r: 12 });
    btn("pause", 396, 10, 44, 44, "", null, "#FFFFFF", { r: 12 });
    drawPauseIcon(); drawMuteIcon();

    // 도화선 타이머
    const bx = 16, by = 66, bw = 418, bh = 18;
    const frac = U.clamp(G.timeLeft / G.duration, 0, 1);
    U.box(ctx, bx, by, bw, bh, 9, "#FFFFFF", 3.5);
    ctx.save(); U.rr(ctx, bx, by, bw, bh, 9); ctx.clip();
    ctx.fillStyle = frac < 0.3 ? C.RED : (frac < 0.6 ? C.YELLOW : C.TEAL);
    ctx.fillRect(bx, by, bw * frac, bh);
    ctx.restore();
    const fx2 = bx + bw * frac;
    if (G.scene === "play") {
      ctx.beginPath(); ctx.arc(fx2, by + bh / 2, 9 + Math.sin(G.t * 30) * 2, 0, Math.PI * 2);
      ctx.fillStyle = "#FF9F1C"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(fx2, by + bh / 2, 4, 0, Math.PI * 2); ctx.fillStyle = C.YELLOW; ctx.fill();
    }
  }
  function drawPauseIcon() {
    const b = G.buttons.find(b => b.id === "pause"); if (!b) return;
    U.box(ctx, b.x, b.y, b.w, b.h, 12, "#FFFFFF", 4);
    ctx.fillStyle = C.INK; ctx.fillRect(b.x + 14, b.y + 12, 6, 20); ctx.fillRect(b.x + 25, b.y + 12, 6, 20);
  }
  function drawMuteIcon() {
    const b = G.buttons.find(b => b.id === "mute"); if (!b) return;
    U.box(ctx, b.x, b.y, b.w, b.h, 12, "#FFFFFF", 4);
    const x = b.x + 12, y = b.y + 22;
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 6, y - 5); ctx.lineTo(x + 13, y - 12); ctx.lineTo(x + 13, y + 12); ctx.lineTo(x + 6, y + 5); ctx.lineTo(x, y + 5); ctx.closePath();
    ctx.fillStyle = C.INK; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = C.INK; ctx.lineCap = "round";
    if (SFX.isMuted()) {
      ctx.strokeStyle = C.RED; ctx.beginPath(); ctx.moveTo(x + 17, y - 6); ctx.lineTo(x + 27, y + 6); ctx.moveTo(x + 27, y - 6); ctx.lineTo(x + 17, y + 6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(x + 14, y, 7, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 14, y, 12, -0.8, 0.8); ctx.stroke();
    }
  }

  /* ---------- 업그레이드 타이틀 화면 (살아 움직이는 띵띵이 & 헤벌멍!) ---------- */
  function drawTitle() {
    // 따뜻한 스케치북 그라데이션 + 공책 줄
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#FFFDF5"); bg.addColorStop(0.65, "#FFF7E3"); bg.addColorStop(1, "#F6E7C8");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = "rgba(130,175,215,0.22)"; ctx.lineWidth = 2;
    for (let y = 36; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // 왼쪽 빨간 공책 여백선
    ctx.strokeStyle = "rgba(255,90,95,0.22)"; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(34, H); ctx.stroke();
    ctx.restore();

    // 떠다니는 낙서 별들
    U.star(ctx, 56, 112 + Math.sin(G.t * 2.2) * 5, 16, C.YELLOW, G.t * 0.4);
    U.star(ctx, 396, 94 + Math.cos(G.t * 2.0) * 5, 14, C.TEAL, -G.t * 0.5);
    U.star(ctx, 392, 336 + Math.sin(G.t * 2.6) * 4, 11, C.SAGE, G.t * 0.3);

    // 로고 배지
    ctx.save(); ctx.translate(W / 2, 108); ctx.rotate(Math.sin(G.t * 1.8) * 0.025 - 0.02);
    ctx.font = "bold 54px 'ComicRelief','DoHyeon',sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 14; ctx.strokeStyle = C.INK; ctx.lineJoin = "round"; ctx.strokeText("DingDerp", 0, 0);
    ctx.fillStyle = C.YELLOW; ctx.fillText("DingDerp", 0, 0);
    ctx.restore();

    // 리본 서브 타이틀
    U.box(ctx, 108, 148, 234, 42, 14, C.SAGE, 4);
    U.text(ctx, "10초 미니게임", W / 2, 170, 26, C.INK, "center", false);
    U.comic(ctx, "10s MINIGAMES", W / 2, 208, 19, C.TEAL, 0);

    // 최고 점수 배지
    U.box(ctx, 138, 228, 174, 34, 12, "#FFFFFF", 3.5);
    U.text(ctx, "★ BEST  " + G.best, W / 2, 246, 20, C.INK, "center", false);

    // 바닥 스테이지 러그
    ctx.beginPath(); ctx.ellipse(225, 514, 185, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(169,193,162,0.3)"; ctx.fill();
    ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();

    // 살아 움직이는 캐릭터 쇼케이스!
    // 4초 주기로 띵띵이가 긴 국수팔을 뻗어 헤벌멍 머리를 톡 찌르고, 헤벌멍이 깜짝 점프!
    const cycle = G.t % 4.0;
    const poke = cycle > 2.2 && cycle < 3.1;
    const pokeK = poke ? Math.sin(((cycle - 2.2) / 0.9) * Math.PI) : 0;
    const derpHop = poke ? pokeK * 36 : Math.abs(Math.sin(G.t * 3.8)) * 14;
    const derpSquash = poke ? (1 - pokeK * 0.14) : (1 + Math.sin(G.t * 7.6) * 0.05);

    Chars.drawDing(ctx, 122, 512, {
      scale: 1.15, t: G.t,
      expr: poke ? "smug" : "flat",
      rightHand: {
        x: 24 + pokeK * 124,
        y: -70 - pokeK * 34,
        bendX: 12, bendY: 16 - pokeK * 28,
      },
      leftHand: { x: -24, y: -68 + Math.sin(G.t * 3.5) * 6, bendX: -10, bendY: 6 },
      lookX: 0.7,
    });
    Chars.drawDerp(ctx, 322, 514, {
      scale: 1.18, t: G.t,
      expr: poke ? "shock" : "happy",
      arms: poke ? "flail" : "up",
      hopY: derpHop,
      squash: derpSquash,
      walkPhase: G.t * 5,
      lookX: -0.5,
    });
    if (pokeK > 0.65) U.comic(ctx, "BOOP!", 280, 365, 28, C.RED, 0.12);

    // VS 엠블럼 (통통 튐)
    const vsS = 1 + Math.sin(G.t * 4.2) * 0.06;
    ctx.save(); ctx.translate(225, 434); ctx.scale(vsS, vsS);
    U.comic(ctx, "VS", 0, 0, 44, C.RED, -0.09);
    ctx.restore();

    // 버튼
    btn("arcade", 52, 540, 346, 72, "▶  ARCADE", "끝없이 도전 · 난이도 상승!", C.YELLOW, { size: 33 });
    btn("stages", 52, 624, 346, 60, "STAGES", "미니게임 골라서 연습", C.TEAL, { size: 29 });
    btn("bonus", 52, 696, 168, 64, "BONUS ♥+1", G.bonusHeart ? "받음 ✓" : "광고 보고 받기", "#FFFFFF", { icon: "video", size: 17, disabled: G.bonusHeart });
    const removed = AdManager.adsRemoved();
    btn("noads", 230, 696, 168, 64, removed ? "광고 제거됨" : "광고 제거", removed ? "NO ADS ✓" : "REMOVE ADS", removed ? "#D9F2E3" : "#FFFFFF", { icon: "noads", size: 18 });
    drawButtons();
    U.text(ctx, "띵띵이와 헤벌멍 · DingDerp", W / 2, 780, 15, "#888", "center", false);
  }

  function miniIcon(i, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (i === 0) {
      U.box(ctx, -18, -26, 36, 52, 6, "#fff", 4);
      U.box(ctx, -10, -20, 20, 20, 3, C.YELLOW, 3);
    } else if (i === 1) {
      U.box(ctx, -13, -28, 26, 56, 6, "#434552", 4);
      ctx.beginPath(); ctx.arc(0, -18, 5, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill();
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(-5 + (k % 2) * 10, -2 + Math.floor(k / 2) * 11, 3, 0, Math.PI * 2); ctx.fillStyle = C.YELLOW; ctx.fill(); }
    } else if (i === 2) {
      ctx.beginPath(); ctx.ellipse(0, 6, 30, 16, 0, 0, Math.PI * 2); ctx.fillStyle = "#D7DCE3"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 4, 6, 0, Math.PI * 2); ctx.fillStyle = C.TEAL; ctx.fill(); ctx.stroke();
      ctx.save(); ctx.scale(0.42, 0.42); Chars.drawDerp(ctx, 0, 0, { expr: "shock", shadow: false }); ctx.restore();
    } else if (i === 3) {
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(24, 24); ctx.lineTo(-24, 24); ctx.closePath(); ctx.fillStyle = "#358050"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
      U.star(ctx, 0, -28, 10, C.YELLOW);
    } else {
      ctx.beginPath(); ctx.arc(0, 2, 26, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 2, 15, 0.3, 2.2); ctx.strokeStyle = "#B9D6EA"; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  function drawStages() {
    ctx.fillStyle = C.PAPER; ctx.fillRect(0, 0, W, H);
    U.comic(ctx, "STAGES", W / 2, 56, 46, C.TEAL, -0.02);
    U.text(ctx, "연습할 미니게임을 골라 주세요", W / 2, 98, 19, C.INK, "center", false);
    for (let i = 0; i < MG.length; i++) {
      btn("stage" + i, 28, 130 + i * 112, 394, 98, "", null, "#FFFFFF", { r: 18 });
    }
    drawButtons();
    for (let i = 0; i < MG.length; i++) {
      const y = 130 + i * 112;
      const mg = MG[i];
      U.box(ctx, 44, y + 14, 70, 70, 14, ["#FFF4D6", "#FFE3E3", "#E0F7F5", "#E4F3E4", "#E3F1FC"][i], 3.5);
      miniIcon(i, 79, y + 49, 0.9);
      U.text(ctx, "EP.0" + (i + 1), 132, y + 25, 16, "#888", "left", false);
      U.text(ctx, mg.title, 132, y + 51, 24, C.INK, "left", false);
      U.text(ctx, mg.cueKo, 132, y + 78, 15, C.RED, "left", false);
      if (G.stageBest[i]) { U.star(ctx, 382, y + 36, 12, C.YELLOW); U.text(ctx, "×" + G.stageBest[i], 382, y + 64, 18, C.INK, "center", false); }
    }
    btn("back", 150, 705, 150, 58, "◀ BACK", null, "#FFFFFF", { size: 25 });
    const back = G.buttons[G.buttons.length - 1];
    G.buttons = [back];
    drawButtons();
    for (let i = 0; i < MG.length; i++) btn("stage" + i, 28, 130 + i * 112, 394, 98, "", null, "#FFFFFF", { r: 18 });
  }

  function drawIntro() {
    const mg = MG[G.mgIndex];
    ctx.fillStyle = "rgba(30,30,36,0.5)"; ctx.fillRect(0, 0, W, H);
    const k = Math.min(1, G.introT / 0.25);
    const s = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3)) + Math.sin(k * Math.PI) * 0.05;
    ctx.save(); ctx.translate(W / 2, 400); ctx.scale(s, s); ctx.rotate(-0.02);
    U.rr(ctx, -176, -200, 360, 400, 26); ctx.fillStyle = C.INK; ctx.fill();
    U.box(ctx, -180, -206, 360, 400, 26, C.PAPER, 6);

    // 난이도 레벨 배지
    const lvCol = levelColor(G.level);
    U.box(ctx, -64, -184, 128, 36, 12, lvCol, 3.5);
    U.text(ctx, (G.leveledUp ? "▲ " : "") + "LV." + G.level, 0, -165, 22, G.level >= 4 ? "#fff" : C.INK, "center", false);
    if (G.leveledUp) U.comic(ctx, "SPEED UP!", 0, -226, 30, C.YELLOW, -0.05);

    U.comic(ctx, "EP.0" + (G.mgIndex + 1), 0, -124, 30, C.TEAL, 0);
    U.text(ctx, mg.title, 0, -82, 32, C.INK, "center", false);
    miniIcon(G.mgIndex, 0, -6, 1.85);
    U.comic(ctx, mg.cue, 0, 92, mg.cue.length > 9 ? 34 : 48, C.RED, -0.04);
    U.text(ctx, mg.cueKo, 0, 146, 21, C.INK, "center", false);
    ctx.restore();
  }

  function drawResultBanner() {
    const win = G.resultKind === "win";
    ctx.save();
    const k = Math.min(1, G.resultT / 0.2);
    ctx.translate(W / 2, 295); ctx.scale(k, k); ctx.rotate(win ? -0.05 : 0.04);
    U.box(ctx, -155, -52, 310, 104, 22, win ? C.YELLOW : "#FFFFFF", 6);
    if (win) U.comic(ctx, "CLEAR!", 0, -8, 52, "#FFFFFF", 0);
    else U.comic(ctx, G.mode === "arcade" ? "MISS!  ♥-1" : "MISS!", 0, -8, 44, C.RED, 0);
    if (win && G.mode === "arcade") U.text(ctx, "SCORE " + G.score + "  ·  LV." + G.level, 0, 32, 19, C.INK, "center", false);
    if (win && G.mode === "stages") U.text(ctx, "연속 성공 ×" + G.stageStreak + "  ·  다음 LV." + (G.stageStreak + 1), 0, 32, 18, C.INK, "center", false);
    ctx.restore();
  }

  function panel(y, h) {
    ctx.fillStyle = "rgba(30,30,36,0.52)"; ctx.fillRect(0, 0, W, H);
    U.rr(ctx, 34, y + 8, 390, h, 26); ctx.fillStyle = C.INK; ctx.fill();
    U.box(ctx, 30, y, 390, h, 26, C.PAPER, 6);
  }

  function drawStageFail() {
    panel(215, 390);
    U.comic(ctx, "TRY AGAIN?", W / 2, 275, 44, C.RED, -0.03);
    Chars.drawDerp(ctx, 225, 468, { scale: 0.95, t: G.t, expr: "dizzy", arms: "flail" });
    btn("retry", 58, 502, 162, 66, "RETRY", "다시 하기", C.YELLOW, { icon: "retry", size: 24 });
    btn("tostages", 230, 502, 162, 66, "STAGES", "목록으로", C.TEAL, { size: 24 });
    drawButtons();
  }

  function drawGameOver() {
    panel(145, 570);
    U.comic(ctx, "GAME OVER", W / 2, 205, 50, C.RED, -0.03);
    Chars.drawDing(ctx, 168, 424, { scale: 0.72, t: G.t, expr: "dizzy", arms: "flail" });
    Chars.drawDerp(ctx, 286, 426, { scale: 0.8, t: G.t, expr: "dizzy", arms: "flail" });
    U.box(ctx, 86, 438, 278, 72, 16, "#FFFFFF", 4);
    U.text(ctx, "SCORE  " + G.score + "  (LV." + G.level + ")", W / 2, 460, 24, C.INK, "center", false);
    U.text(ctx, "BEST  " + G.best + (G.score >= G.best && G.score > 0 ? "   ★ NEW!" : ""), W / 2, 492, 19, G.score >= G.best && G.score > 0 ? C.RED : "#777", "center", false);

    btn("continue", 58, 524, 334, 64, "광고 보고 이어하기  +1♥", "CONTINUE  ▶  watch ad", C.TEAL, { icon: "video", size: 22, disabled: G.continued });
    btn("retry", 58, 600, 162, 60, "RETRY", "다시 하기", C.YELLOW, { icon: "retry", size: 24 });
    btn("home", 230, 600, 162, 60, "HOME", "처음 화면", "#FFFFFF", { icon: "home", size: 24 });
    const removed = AdManager.adsRemoved();
    btn("noads", 108, 670, 234, 32, removed ? "광고 제거됨 ✓" : "광고 제거 · REMOVE ADS", null, "#FFFFFF", { size: 15, r: 10 });
    drawButtons();
  }

  function drawPaused() {
    panel(240, 320);
    U.comic(ctx, "PAUSE", W / 2, 300, 48, C.TEAL, 0);
    btn("resume", 75, 350, 300, 64, "▶  RESUME", "계속하기", C.YELLOW, { size: 28 });
    btn("home", 75, 430, 300, 60, "HOME", "처음 화면", "#FFFFFF", { icon: "home", size: 26 });
    btn("mute2", 75, 502, 300, 44, SFX.isMuted() ? "🔇 소리 켜기" : "🔊 소리 끄기", null, "#FFFFFF", { size: 22 });
    drawButtons();
  }

  /* ---------- 입력 ---------- */
  let pressedBtn = null;
  let pointerDownOnGame = false;
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function handleButton(b) {
    SFX.unlock(); SFX.tap();
    switch (b.id) {
      case "arcade": startArcade(); break;
      case "stages": G.scene = "stages"; break;
      case "back": goTitle(); break;
      case "tostages": G.scene = "stages"; break;
      case "bonus": watchBonusAd(); break;
      case "noads": removeAds(); break;
      case "continue": watchContinueAd(); break;
      case "retry":
        if (G.scene === "gameover") maybeInterstitialThen(() => startArcade());
        else if (G.scene === "stagefail") { G.stageStreak = 0; G.prevLevel = 1; startIntro(G.mgIndex); }
        break;
      case "home":
        if (G.scene === "gameover") maybeInterstitialThen(goTitle);
        else goTitle();
        break;
      case "pause": if (G.scene === "play") { G.scene = "paused"; SFX.vacuumStop(); } break;
      case "resume": G.scene = "play"; if (G.mgIndex === 2) SFX.vacuumStart(); break;
      case "mute": case "mute2": SFX.toggleMute(); break;
      default:
        if (b.id.startsWith("stage")) startStage(parseInt(b.id.slice(5), 10));
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    SFX.unlock();
    if (G.busy) return;
    const { x, y } = toLogical(e);
    const b = hitButton(x, y);
    if (b) { pressedBtn = b.id; return; }
    if (G.scene === "play" && G.mg) {
      pointerDownOnGame = true;
      if (G.mg.onDown) G.mg.onDown(x, y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pointerDownOnGame || G.scene !== "play" || !G.mg || !G.mg.onMove) return;
    const { x, y } = toLogical(e);
    G.mg.onMove(x, y);
  });
  function pointerUp(e) {
    if (pressedBtn) {
      const { x, y } = toLogical(e);
      const b = hitButton(x, y);
      const id = pressedBtn; pressedBtn = null;
      if (b && b.id === id) handleButton(b);
      return;
    }
    if (pointerDownOnGame) {
      pointerDownOnGame = false;
      if (G.mg && G.mg.onUp && G.scene === "play") { const { x, y } = toLogical(e); G.mg.onUp(x, y); }
    }
  }
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerUp);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    if ([" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Enter"].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    SFX.unlock();
    if (G.busy) return;
    if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (G.scene === "play") { G.scene = "paused"; SFX.vacuumStop(); }
      else if (G.scene === "paused") { G.scene = "play"; }
      return;
    }
    if (G.scene === "title") { if (e.key === "Enter" || e.key === " ") startArcade(); return; }
    if (G.scene === "gameover") { if (e.key === "Enter") handleButton({ id: "retry" }); return; }
    if (G.scene === "stagefail") { if (e.key === "Enter" || e.key === " ") handleButton({ id: "retry" }); return; }
    if (G.scene === "paused") { if (e.key === "Enter" || e.key === " ") handleButton({ id: "resume" }); return; }
    if (G.scene !== "play" || !G.mg) return;
    if (G.mg.onKey) { G.mg.onKey(e.key, true); return; }
    if (e.key === " " || e.key === "Enter" || e.key === "ArrowUp") G.mg.onDown && G.mg.onDown(W / 2, H / 2);
  });
  window.addEventListener("keyup", (e) => {
    if (!G.mg) return;
    if (G.mg.onKey) G.mg.onKey(e.key, false);
    else if ((e.key === " " || e.key === "Enter") && G.mg.onUp && G.scene === "play") G.mg.onUp(W / 2, H / 2);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && G.scene === "play") { G.scene = "paused"; SFX.vacuumStop(); }
  });

  let last = performance.now();
  function loop(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.05) dt = 0.05;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  const start = () => { AdManager.init(); requestAnimationFrame(loop); };
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load("30px 'DoHyeon'"), document.fonts.load("bold 30px 'ComicRelief'")]).then(start, start);
  } else start();
})();
