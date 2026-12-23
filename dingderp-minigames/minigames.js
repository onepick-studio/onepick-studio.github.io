/* ============================================================
   미니게임 5종 (minigames.js) — 캐릭터 주도형 개편 v2
   ------------------------------------------------------------
   EP.01 불 끄기 전쟁        : 띵띵이 국수팔로 스위치 톡! 헤벌멍은 가구 밟고 점프 몸통박치기
   EP.02 리모컨 쟁탈전       : 국수팔 vs 네모 앞니 물어뜯기 줄다리기 (힘겨루기·미끄러짐)
   EP.03 로봇청소기 드리프트 : 청소기에 낀 헤벌멍 조종 + 벽에서 튀어나오는 띵띵이 국수팔 회피
   EP.04 트리 별 올리기      : 꾹 눌러 국수팔로 별 올리기, 떼면 띵띵이 손이 헤벌멍 코 잡기!
   EP.05 초대형 눈덩이 피하기: 헤벌멍이 언덕 위에서 눈덩이 굴리기, 띵띵이는 몸 접어 회피·꼬리 쳐내기!
   ============================================================ */
(function () {
  const C = window.Chars.C;
  const W = 450, H = 800;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const lerp = (a, b, k) => a + (b - a) * k;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function box(ctx, x, y, w, h, r, fill, lw) {
    rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = C.INK; ctx.lineWidth = lw || 4; ctx.lineJoin = "round"; ctx.stroke();
  }
  function text(ctx, str, x, y, size, fill, align, stroke) {
    ctx.save();
    ctx.font = size + "px 'DoHyeon','Malgun Gothic',sans-serif";
    ctx.textAlign = align || "center"; ctx.textBaseline = "middle";
    if (stroke !== false) { ctx.lineWidth = Math.max(4, size * 0.16); ctx.strokeStyle = C.INK; ctx.lineJoin = "round"; ctx.strokeText(str, x, y); }
    ctx.fillStyle = fill || "#fff"; ctx.fillText(str, x, y);
    ctx.restore();
  }
  function comic(ctx, str, x, y, size, color, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.font = "bold " + size + "px 'ComicRelief','DoHyeon',sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = size * 0.22; ctx.strokeStyle = C.INK; ctx.lineJoin = "round"; ctx.strokeText(str, 0, 0);
    ctx.fillStyle = color; ctx.fillText(str, 0, 0);
    ctx.restore();
  }
  function star(ctx, x, y, r, color, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();
    ctx.restore();
  }
  function sweat(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s || 1, s || 1);
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(9, 2, 0, 9); ctx.quadraticCurveTo(-9, 2, 0, -12);
    ctx.fillStyle = "#7FC8F8"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  function speedLines(ctx, x, y, dir, n, len) {
    ctx.save(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.2; ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const yy = y + (i - (n - 1) / 2) * 12;
      ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + dir * (len || 30) * (0.6 + (i % 2) * 0.4), yy); ctx.stroke();
    }
    ctx.restore();
  }
  function tapHint(ctx, x, y, t, label) {
    const p = (Math.sin(t * 6) + 1) / 2;
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.5 * (1 - p);
    ctx.beginPath(); ctx.arc(x, y - 20, 14 + p * 18, 0, Math.PI * 2);
    ctx.strokeStyle = C.YELLOW; ctx.lineWidth = 4; ctx.stroke();
    ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.arc(x, y - 20, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.restore();
    if (label) text(ctx, label, x, y + 20, 20, C.YELLOW);
  }
  function drawFloorLine(ctx, y, color, trim) {
    ctx.fillStyle = color; ctx.fillRect(0, y, W, H - y);
    if (trim) {
      ctx.fillStyle = trim; ctx.fillRect(0, y - 14, W, 14);
      ctx.beginPath(); ctx.moveTo(0, y - 14); ctx.lineTo(W, y - 14); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();
  }

  const U = { clamp, rnd, pick, lerp, rr, box, text, comic, star, sweat, speedLines, tapHint, drawFloorLine, W, H };

  /* =====================================================================
     EP.01 불 끄기 전쟁 — 띵띵이 국수팔로 스위치 톡! 헤벌멍은 점프 몸통박치기!
     ===================================================================== */
  const EP01 = {
    id: 1, key: "lights", title: "불 끄기 전쟁", en: "LIGHTS ON/OFF", cue: "FLICK!", cueKo: "국수팔로 스위치 톡!",
    init(g) {
      this.g = g;
      const lv = g.level || 1;
      this.lv = lv;
      this.dur = Math.max(8, 11.5 - (lv - 1) * 0.55);
      this.need = lv >= 3 ? 5 : (lv >= 2 ? 4 : 3);
      this.hits = 0;
      this.misses = 0;
      this.maxMisses = 3;
      this.lightOn = true;
      this.t = 0;
      this.result = null; this.endT = 0;
      this.flash = 0;
      this.popText = null;

      // 스위치 위치
      this.swX = 232; this.swY = 345;
      this.hitRadius = Math.max(40, 56 - (lv - 1) * 4);

      // 띵띵이 국수팔 조준 상태 (실제 캐릭터 팔이 위아래/좌우로 흔들리며 스위치를 노림)
      this.armPhase = 0;
      this.armSpeed = 2.0 + (lv - 1) * 0.48;
      this.armState = "aim"; // aim | slap | recoil
      this.armStateT = 0;
      this.slapTarget = { x: this.swX, y: this.swY };

      // 헤벌멍 AI: 오른쪽 스툴/소파에 올라가 스위치로 점프 몸통박치기!
      this.derpState = "idle"; // idle | climb | windup | jump | cling | bounce
      this.derpT = 0;
      this.derpX = 365; this.derpY = 635;
      this.derpBaseX = 365; this.derpBaseY = 635;
      this.derpRot = 0; this.derpSquash = 1;
      this.derpBlocking = false;
      this.derpCooldown = lv >= 2 ? 1.6 : 2.6;
    },
    handPos() {
      // 띵띵이(x=85, y=645)에서 뻗어 나오는 국수팔의 현재 손 위치 (월드 좌표)
      const ampY = 128;
      const ampX = this.lv >= 2 ? 26 : 10;
      const hy = this.swY + Math.sin(this.armPhase) * ampY;
      const hx = this.swX + Math.cos(this.armPhase * 1.35) * ampX;
      return { x: hx, y: hy };
    },
    onDown() {
      if (this.result || this.armState !== "aim") return;
      const hp = this.handPos();
      this.slapTarget = { x: hp.x, y: hp.y };
      const dist = Math.hypot(hp.x - this.swX, hp.y - this.swY);

      if (this.derpBlocking && dist <= this.hitRadius + 24) {
        // 헤벌멍 통통한 배에 막힘 -> 국수팔 튕김!
        this.armState = "recoil"; this.armStateT = 0.55;
        this.misses++;
        this.derpSquash = 0.72;
        this.popText = { str: "BOING!", x: this.swX, y: this.swY - 60, color: C.ORANGE, t: 0.6 };
        SFX.boing(); this.g.fx.shake(8);
        this.g.fx.burst(this.swX, this.swY, C.BELLY, 8);
        if (this.misses >= this.maxMisses) { this.result = "lose"; SFX.bad(); }
        return;
      }

      if (dist <= this.hitRadius && this.lightOn) {
        // 스위치 명중! 불 끄기 성공!
        this.armState = "slap"; this.armStateT = 0.24;
        this.hits++;
        this.lightOn = false;
        this.flash = 0.25;
        this.armSpeed += 0.28 + this.lv * 0.08;
        this.popText = { str: "CLICK!", x: this.swX, y: this.swY - 58, color: C.YELLOW, t: 0.55 };
        SFX.click(); SFX.slap(); SFX.good();
        this.g.fx.shake(6); this.g.fx.hitstop(0.05);
        this.g.fx.burst(this.swX, this.swY, C.YELLOW, 12);
        if (this.hits >= this.need) {
          this.result = "win";
        } else {
          // 헤벌멍이 즉시 스툴 위로 뛰어올라 불을 다시 켜러 출동!
          this.derpState = "climb"; this.derpT = 0;
        }
      } else if (!this.lightOn) {
        // 이미 불이 꺼져 있을 때 누르면 대기
        this.armState = "slap"; this.armStateT = 0.16;
        SFX.tap();
      } else {
        // 허공 벽을 침 -> 국수팔 반동!
        this.armState = "recoil"; this.armStateT = 0.48;
        this.misses++;
        this.popText = { str: "MISS!", x: hp.x, y: hp.y - 30, color: C.RED, t: 0.55 };
        SFX.bad(); this.g.fx.shake(7);
        if (this.misses >= this.maxMisses) { this.result = "lose"; }
      }
    },
    update(dt) {
      this.t += dt;
      if (this.flash > 0) this.flash -= dt;
      if (this.popText) { this.popText.t -= dt; this.popText.y -= 35 * dt; if (this.popText.t <= 0) this.popText = null; }
      this.derpSquash = lerp(this.derpSquash, 1, Math.min(1, dt * 10));

      if (this.result) {
        this.endT += dt;
        return this.endT > 1.0 ? this.result : null;
      }

      // 국수팔 업데이트
      if (this.armState === "aim") {
        this.armPhase += this.armSpeed * dt;
      } else {
        this.armStateT -= dt;
        if (this.armStateT <= 0) this.armState = "aim";
      }

      // 헤벌멍 몸통박치기 AI
      this.derpBlocking = false;
      const aiSpd = 1 + (this.lv - 1) * 0.25;
      if (this.derpState === "idle") {
        this.derpX = lerp(this.derpX, 365, dt * 8);
        this.derpY = lerp(this.derpY, 635, dt * 8);
        this.derpRot = lerp(this.derpRot, 0, dt * 10);
        // LV.2+ 에서는 불이 켜져 있어도 가끔 스위치 앞으로 점프해서 방해!
        if (this.lv >= 2 && this.lightOn) {
          this.derpCooldown -= dt;
          if (this.derpCooldown <= 0) {
            this.derpState = "climb"; this.derpT = 0;
            this.derpCooldown = rnd(1.8, 2.7) / aiSpd;
          }
        }
      } else if (this.derpState === "climb") {
        this.derpT += dt * aiSpd;
        const k = clamp(this.derpT / 0.28, 0, 1);
        this.derpX = lerp(365, 355, k);
        this.derpY = lerp(635, 530, k) - Math.sin(k * Math.PI) * 55;
        this.derpSquash = 1 + Math.sin(k * Math.PI) * 0.16;
        if (k >= 1) { this.derpState = "windup"; this.derpT = 0; SFX.hop(); }
      } else if (this.derpState === "windup") {
        this.derpT += dt * aiSpd;
        this.derpX = 355 + Math.sin(this.t * 45) * 3;
        this.derpY = 530;
        this.derpSquash = 0.78;
        if (this.derpT >= 0.25) { this.derpState = "jump"; this.derpT = 0; SFX.boing(); }
      } else if (this.derpState === "jump") {
        this.derpT += dt * aiSpd;
        const k = clamp(this.derpT / 0.34, 0, 1);
        this.derpX = lerp(355, this.swX + 18, k);
        this.derpY = lerp(530, this.swY + 55, k) - Math.sin(k * Math.PI) * 110;
        this.derpRot = -k * 0.45;
        if (k > 0.65) this.derpBlocking = true;
        if (k >= 1) {
          // 몸통박치기로 스위치 ON!
          this.derpState = "cling"; this.derpT = 0;
          this.derpSquash = 0.68;
          if (!this.lightOn) {
            this.lightOn = true;
            this.flash = 0.18;
            SFX.click();
            this.g.fx.shake(7);
            this.g.fx.burst(this.swX, this.swY, C.RED, 8);
            this.popText = { str: "BAM! ON!", x: this.swX + 20, y: this.swY - 50, color: C.RED, t: 0.55 };
          }
        }
      } else if (this.derpState === "cling") {
        this.derpT += dt * aiSpd;
        this.derpBlocking = true;
        this.derpX = this.swX + 18; this.derpY = this.swY + 55;
        this.derpRot = -0.35;
        const holdTime = this.lv >= 3 ? 0.42 : (this.lv >= 2 ? 0.3 : 0.18);
        if (this.derpT >= holdTime) { this.derpState = "bounce"; this.derpT = 0; }
      } else if (this.derpState === "bounce") {
        this.derpT += dt * aiSpd;
        const k = clamp(this.derpT / 0.36, 0, 1);
        this.derpX = lerp(this.swX + 18, 365, k);
        this.derpY = lerp(this.swY + 55, 635, k) - Math.sin(k * Math.PI) * 70;
        this.derpRot = lerp(-0.35, 0, k);
        if (k >= 1) { this.derpState = "idle"; this.derpT = 0; this.derpSquash = 0.82; }
      }

      if (this.g.timeLeft <= 0 && !this.result) { this.result = "lose"; SFX.bad(); }
      return null;
    },
    draw(ctx) {
      const dark = !this.lightOn;
      // 방 벽지 + 깊이감 그라데이션
      const wallGrad = ctx.createLinearGradient(0, 96, 0, 620);
      if (dark) { wallGrad.addColorStop(0, "#1D2238"); wallGrad.addColorStop(1, "#2F3554"); }
      else { wallGrad.addColorStop(0, "#FFF7DF"); wallGrad.addColorStop(1, "#FBE8BA"); }
      ctx.fillStyle = wallGrad; ctx.fillRect(0, 0, W, H);

      // 벽지 스트라이프
      ctx.save(); ctx.globalAlpha = dark ? 0.08 : 0.24; ctx.fillStyle = dark ? "#8FA8D8" : "#F0CA7A";
      for (let x = 14; x < W; x += 48) ctx.fillRect(x, 96, 16, 520);
      ctx.restore();

      // 창문 (달빛 / 햇살)
      box(ctx, 290, 155, 118, 128, 8, dark ? "#2C4270" : "#BFE6FF", 4.5);
      if (dark) {
        ctx.beginPath(); ctx.arc(365, 195, 16, 0, Math.PI * 2); ctx.fillStyle = C.YELLOW; ctx.fill();
        ctx.beginPath(); ctx.arc(372, 191, 14, 0, Math.PI * 2); ctx.fillStyle = "#2C4270"; ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath(); ctx.arc(325, 195, 18, 0, Math.PI * 2); ctx.arc(345, 190, 22, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(349, 155); ctx.lineTo(349, 283); ctx.moveTo(290, 219); ctx.lineTo(408, 219); ctx.stroke();

      // 액자 (띵띵이 미니 초상화)
      box(ctx, 32, 175, 84, 72, 6, dark ? "#434A69" : "#FFFFFF", 4);
      star(ctx, 74, 211, 18, dark ? "#687096" : C.SAGE);

      // 바닥 + 걸레받이 + 러그
      drawFloorLine(ctx, 620, dark ? "#3A3127" : "#E5C691", dark ? "#4B4033" : "#F5DFB6");
      ctx.beginPath(); ctx.ellipse(225, 685, 170, 34, 0, 0, Math.PI * 2);
      ctx.fillStyle = dark ? "#3E4B59" : "#D6ECEA"; ctx.fill();
      ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();

      // 오른쪽 스툴/쿠션 (헤벌멍 점프대!)
      box(ctx, 315, 535, 96, 86, 18, dark ? "#6B454B" : "#F29E8E", 4.5);
      box(ctx, 323, 528, 80, 22, 10, dark ? "#7F535A" : "#F9BCB0", 3.5);

      // 천장 조명 + 빛 원뿔
      ctx.beginPath(); ctx.moveTo(225, 96); ctx.lineTo(225, 132); ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(182, 172); ctx.lineTo(198, 132); ctx.lineTo(252, 132); ctx.lineTo(268, 172); ctx.closePath();
      ctx.fillStyle = this.lightOn ? C.YELLOW : "#7D84A0"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();
      if (this.lightOn) {
        const cone = ctx.createLinearGradient(225, 172, 225, 620);
        cone.addColorStop(0, "rgba(255, 225, 105, 0.34)");
        cone.addColorStop(1, "rgba(255, 225, 105, 0.02)");
        ctx.fillStyle = cone;
        ctx.beginPath(); ctx.moveTo(182, 172); ctx.lineTo(268, 172); ctx.lineTo(410, 620); ctx.lineTo(40, 620); ctx.closePath(); ctx.fill();
      }

      // 벽 스위치
      const sx = this.swX, sy = this.swY;
      box(ctx, sx - 36, sy - 52, 72, 104, 12, "#FFFFFF", 5);
      const knobUp = this.lightOn;
      box(ctx, sx - 20, knobUp ? sy - 38 : sy + 2, 40, 36, 6, knobUp ? C.YELLOW : "#C8CBD4", 4);

      // 스위치 타겟 링 (손이 닿을 수 있는 범위 직관 표시)
      const hp = this.handPos();
      const inRange = Math.hypot(hp.x - sx, hp.y - sy) <= this.hitRadius;
      if (!this.result && this.lightOn) {
        ctx.save();
        ctx.beginPath(); ctx.arc(sx, sy, this.hitRadius, 0, Math.PI * 2);
        if (this.derpBlocking) {
          ctx.strokeStyle = C.RED; ctx.lineWidth = 5; ctx.setLineDash([8, 6]);
        } else if (inRange) {
          ctx.strokeStyle = "#3DDC84"; ctx.lineWidth = 7; ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = "rgba(30,30,36,0.28)"; ctx.lineWidth = 3.5; ctx.setLineDash([8, 8]);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 띵띵이 (왼쪽) — 커스텀 국수팔이 스위치 쪽으로 쭉 뻗어 흔들림!
      const dingX = 82, dingY = 650, dingS = 1.12;
      let rhWorld = hp;
      if (this.armState === "slap") rhWorld = this.slapTarget;
      else if (this.armState === "recoil") {
        const wob = Math.sin(this.t * 42) * 28;
        rhWorld = { x: 145 + wob, y: 490 + wob * 0.5 };
      }
      // 월드 -> 띵띵이 로컬 좌표 변환
      const rhLocal = {
        x: (rhWorld.x - dingX) / dingS,
        y: (rhWorld.y - dingY) / dingS,
        bendX: this.armState === "recoil" ? Math.sin(this.t * 40) * 45 : 14,
        bendY: this.armState === "slap" ? -28 : 28,
      };
      const dingExpr = this.result === "win" ? "smug" : (this.result === "lose" ? "dizzy" : (this.armState === "recoil" ? "shock" : (inRange && this.lightOn ? "annoyed" : "flat")));
      Chars.drawDing(ctx, dingX, dingY, {
        scale: dingS, t: this.t, expr: dingExpr,
        rightHand: rhLocal,
        leftHand: { x: -24, y: -74 + Math.sin(this.t * 4) * 5, bendX: -12, bendY: 6 },
        squash: this.armState === "slap" ? 1.06 : (this.armState === "recoil" ? 0.92 : 1),
        lookX: 0.8, lookY: -0.3,
      });

      // 헤벌멍 (오른쪽에서 스툴 밟고 점프 몸통박치기!)
      const derpExpr = this.result === "win" ? "dizzy" : (this.result === "lose" ? "laugh" : (this.derpState === "windup" ? "strain" : (this.derpState === "jump" || this.derpState === "cling" ? "laugh" : "happy")));
      const derpArms = (this.derpState === "jump" || this.derpState === "cling" || this.result === "lose") ? "up" : (this.derpState === "windup" ? "push" : "down");
      Chars.drawDerp(ctx, this.derpX, this.derpY, {
        scale: 1.02, t: this.t, expr: derpExpr, arms: derpArms,
        rot: this.derpRot, squash: this.derpSquash,
        walkPhase: this.derpState === "idle" ? this.t * 4 : 0,
        lookX: -0.6, lookY: -0.3,
        shadow: this.derpState === "idle",
      });
      if (this.derpState === "windup") comic(ctx, "!", this.derpX, this.derpY - 135, 44, C.RED, 0.12);

      // 하단 진행 전구 (목표 횟수) + 미스 X 표시
      const pillW = this.need * 44 + 34;
      box(ctx, (W - pillW) / 2, 704, pillW, 56, 20, dark ? "#2C324B" : "#FFFFFF", 4.5);
      for (let i = 0; i < this.need; i++) {
        const bx = W / 2 + (i - (this.need - 1) / 2) * 42;
        const by = 730;
        ctx.beginPath(); ctx.arc(bx, by - 2, 13, 0, Math.PI * 2);
        ctx.fillStyle = i < this.hits ? "#3DDC84" : (dark ? "#4A5272" : "#FFF3C4"); ctx.fill();
        ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
        if (i < this.hits) text(ctx, "✓", bx, by - 1, 16, C.INK, "center", false);
      }
      // 남은 기회 (미스 카운트)
      if (this.misses > 0) {
        for (let m = 0; m < this.misses; m++) {
          comic(ctx, "✕", 38 + m * 30, 732, 26, C.RED, 0);
        }
      }

      if (this.popText) comic(ctx, this.popText.str, this.popText.x, this.popText.y, 38, this.popText.color, -0.08);
      if (this.result === "win") { comic(ctx, "LIGHTS OUT!", 225, 250, 44, C.YELLOW, -0.06); star(ctx, 130, 235, 16, C.TEAL, this.t); star(ctx, 320, 240, 14, C.YELLOW, -this.t); }
      if (this.result === "lose") comic(ctx, "TOO BRIGHT!", 225, 250, 42, C.RED, 0.06);
      if (this.flash > 0) { ctx.save(); ctx.globalAlpha = this.flash * 1.4; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (!this.result && this.hits === 0 && this.t < 3.8) tapHint(ctx, sx, sy + 88, this.t, "TAP!");
    },
  };

  /* =====================================================================
     EP.02 리모컨 쟁탈전 — 국수팔 vs 네모 앞니 물어뜯기 줄다리기!
     ===================================================================== */
  const EP02 = {
    id: 2, key: "remote", title: "리모컨 쟁탈전", en: "REMOTE WAR", cue: "YANK!", cueKo: "연타! 뺏기지 마!",
    init(g) {
      this.g = g;
      const lv = g.level || 1;
      this.lv = lv;
      this.dur = Math.max(7.0, 9.0 - (lv - 1) * 0.35);
      this.p = 0.45; // 0 = 헤벌멍 승리, 1 = 띵띵이 승리
      this.pull = Math.max(0.044, 0.056 - (lv - 1) * 0.0025);
      this.baseDrain = 0.14 + (lv - 1) * 0.032;
      this.taps = 0; this.t = 0;
      this.chan = 0; this.chanT = 0;
      this.jerk = 0;
      this.lastTapT = 0;
      this.result = null; this.endT = 0;

      // 헤벌멍 반격(CHOMP SURGE) & 침 미끄러짐(SLIP)
      this.surge = false;
      this.surgeT = lv >= 2 ? rnd(1.5, 2.2) : 99;
      this.slipWarn = 0;
      this.drool = [];
      this.popText = null;
    },
    onDown() {
      if (this.result) return;
      const eff = this.surge ? this.pull * 0.78 : this.pull;
      this.p = clamp(this.p + eff, 0, 1);
      this.taps++; this.jerk = 1; this.lastTapT = this.t;
      this.chan = (this.chan + 1) % 4;
      SFX.tug();
      if (this.taps % 3 === 0) this.g.fx.shake(3.5);
      this.g.fx.burst(130 + this.p * 190, 540, C.YELLOW, 3);
      if (this.p >= 0.92) {
        this.result = "win"; SFX.boing(); this.g.fx.shake(10); this.g.fx.hitstop(0.06);
        this.g.fx.burst(225, 520, C.YELLOW, 16);
      }
    },
    update(dt) {
      this.t += dt;
      this.jerk = Math.max(0, this.jerk - dt * 6.5);
      if (this.popText) { this.popText.t -= dt; this.popText.y -= 30 * dt; if (this.popText.t <= 0) this.popText = null; }
      for (const d of this.drool) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 420 * dt; d.life -= dt; }
      this.drool = this.drool.filter(d => d.life > 0);

      if (this.result) { this.endT += dt; return this.endT > 1.0 ? this.result : null; }

      // LV.2+ 헤벌멍 네모 앞니 힘주기(CHOMP SURGE)
      if (this.lv >= 2) {
        this.surgeT -= dt;
        if (!this.surge && this.surgeT <= 0) {
          this.surge = true;
          this.surgeT = 1.15;
          SFX.bite();
          this.g.fx.shake(5);
          this.popText = { str: "CHOMP!", x: 325, y: 470, color: C.RED, t: 0.7 };
        } else if (this.surge && this.surgeT <= 0) {
          this.surge = false;
          this.surgeT = rnd(1.4, 2.2);
        }
      }

      // LV.3+ 잠시라도 손을 멈추면 침 때문에 미끄러짐!
      let drain = this.baseDrain * (this.surge ? 1.75 : 1.0);
      if (this.lv >= 3 && (this.t - this.lastTapT) > 0.35 && this.taps > 0) {
        drain *= 1.55;
        if (this.slipWarn <= 0) {
          this.slipWarn = 0.6;
          SFX.slip();
          this.popText = { str: "SLIP!", x: 225, y: 485, color: C.BELLY, t: 0.55 };
        }
      }
      if (this.slipWarn > 0) this.slipWarn -= dt;

      // 침/땀 방울
      if ((this.surge || this.lv >= 3) && Math.random() < dt * 7) {
        this.drool.push({ x: 130 + this.p * 190 + rnd(-12, 12), y: 540, vx: rnd(-40, 40), vy: rnd(-90, -30), life: 0.5 });
      }

      this.p -= drain * dt * (0.65 + this.p * 0.7);
      if (this.p <= 0.08) {
        this.p = 0.08; this.result = "lose"; SFX.bad(); this.g.fx.shake(12);
      }
      if (this.g.timeLeft <= 0 && !this.result) { this.result = "lose"; SFX.bad(); }
      return null;
    },
    draw(ctx) {
      // 아늑한 거실 배경
      const bg = ctx.createLinearGradient(0, 96, 0, 640);
      bg.addColorStop(0, "#FFF3DE"); bg.addColorStop(1, "#F7DEC0");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // 벽 장식 선반 & 화분
      box(ctx, 22, 168, 60, 12, 4, "#C58F5B", 3);
      box(ctx, 36, 138, 30, 30, 5, C.RED, 3);
      ctx.beginPath(); ctx.arc(51, 130, 16, 0, Math.PI * 2); ctx.fillStyle = C.SAGE; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();

      drawFloorLine(ctx, 645, "#DFBE8B", "#F3D9AC");

      // TV + 나무 TV장
      box(ctx, 90, 128, 270, 174, 14, "#353744", 5);
      box(ctx, 102, 140, 246, 150, 8, ["#7FD3FF", "#FFD166", "#FF9EB5", "#A5E8B0"][this.chan], 3.5);
      ctx.save(); rr(ctx, 102, 140, 246, 150, 8); ctx.clip();
      if (this.chan === 0) Chars.drawDerp(ctx, 225 + Math.sin(this.t * 7) * 45, 290, { scale: 0.78, t: this.t, expr: "laugh", shadow: false });
      else if (this.chan === 1) { Chars.drawDing(ctx, 225, 302, { scale: 0.62, t: this.t, arms: "flail", expr: "shock", shadow: false }); speedLines(ctx, 145, 200, -1, 3, 28); }
      else if (this.chan === 2) { for (let i = 0; i < 5; i++) star(ctx, 132 + i * 46, 215 + Math.sin(this.t * 6 + i) * 28, 15, i % 2 ? C.RED : C.TEAL, this.t + i); }
      else { ctx.fillStyle = "#fff"; for (let i = 0; i < 65; i++) ctx.fillRect(104 + Math.random() * 240, 142 + Math.random() * 144, 6, 3); }
      ctx.restore();
      // TV 스탠드
      ctx.fillStyle = C.INK; ctx.fillRect(212, 302, 26, 18);
      box(ctx, 115, 318, 220, 40, 8, "#C68D58", 4);
      box(ctx, 130, 326, 86, 24, 4, "#B57B46", 2.5);
      box(ctx, 234, 326, 86, 24, 4, "#B57B46", 2.5);

      // 소파 (깊이감 있는 쿠션 + 팔걸이)
      box(ctx, 18, 468, 414, 194, 28, "#EF8F7E", 5);
      box(ctx, 36, 422, 378, 92, 24, "#F7ABA0", 5);
      box(ctx, 8, 452, 50, 198, 20, "#E07B6B", 5);
      box(ctx, 392, 452, 50, 198, 20, "#E07B6B", 5);

      // 리모컨 물리 위치 (p=1 왼쪽 띵띵이 쪽, p=0 오른쪽 헤벌멍 쪽)
      // 주의: 직관적으로 플레이어(띵띵이)는 왼쪽에 있고, 당기면 리모컨이 왼쪽(띵띵이 쪽)으로 옴!
      const pullShift = (0.5 - this.p) * 190; // p=1 -> -95(왼쪽), p=0 -> +95(오른쪽)
      const rx = 225 + pullShift - this.jerk * 10;
      const ry = 550 + Math.sin(this.t * 16) * (this.surge ? 5 : 2);

      // 띵띵이 (왼쪽, 뒤로 젖히며 두 국수팔로 리모컨을 꽉 잡음!)
      const dingX = 88 - this.p * 18 - this.jerk * 6;
      const dingY = 678;
      const dingRot = this.result === "lose" ? 0.55 : (-0.18 - this.jerk * 0.14);
      const dingLocalRx = (rx - 18 - dingX) / 1.15;
      const dingLocalRy = (ry - dingY) / 1.15;
      Chars.drawDing(ctx, dingX, dingY, {
        scale: 1.15, t: this.t, rot: dingRot,
        expr: this.result === "win" ? "happy" : (this.result === "lose" ? "dizzy" : (this.jerk > 0.2 ? "strain" : "annoyed")),
        leftHand: this.result === "win" ? { x: -30, y: -210, bendX: -12, bendY: 0 } : { x: dingLocalRx, y: dingLocalRy - 8, bendX: 0, bendY: 16 - this.jerk * 16 },
        rightHand: this.result === "win" ? { x: 30, y: -210, bendX: 12, bendY: 0 } : { x: dingLocalRx + 6, y: dingLocalRy + 8, bendX: 4, bendY: 22 - this.jerk * 16 },
        lookX: 0.7, shadow: false,
      });

      // 헤벌멍 (오른쪽, 네모 앞니로 리모컨을 꽉 물고 발버둥!)
      const derpX = this.result === "win" ? 395 : (rx + 66);
      const derpY = this.result === "win" ? 670 : (662 + Math.sin(this.t * 22) * 5);
      const derpRot = this.result === "win" ? 0.85 : (0.15 + (this.surge ? Math.sin(this.t * 40) * 0.14 : 0));
      Chars.drawDerp(ctx, derpX, derpY, {
        scale: 1.02, t: this.t, rot: derpRot,
        expr: this.result === "win" ? "dizzy" : (this.result === "lose" ? "laugh" : "bite"),
        arms: this.surge ? "flail" : "pullL",
        walkPhase: this.t * (this.surge ? 24 : 12),
        cheekPuff: this.surge ? 1 : 0,
        squash: this.surge ? 0.88 : 1,
        shadow: false,
      });

      // 리모컨 (헤벌멍 앞니와 띵띵이 손 사이!)
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(-0.18 + this.jerk * 0.16 + (this.surge ? Math.sin(this.t * 35) * 0.1 : 0));
      box(ctx, -20, -48, 40, 96, 10, "#434552", 4.5);
      ctx.beginPath(); ctx.arc(0, -32, 7, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 2.5; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.arc(-8 + (i % 2) * 16, -10 + Math.floor(i / 2) * 16, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 ? C.YELLOW : C.TEAL; ctx.fill();
      }
      // 헤벌멍 네모 앞니가 리모컨 오른쪽을 물고 있는 디테일!
      if (!this.result) {
        box(ctx, 12, -8, 12, 14, 2, C.WHITE, 3);
      }
      ctx.restore();

      // 침/땀 방울
      for (const d of this.drool) sweat(ctx, d.x, d.y, 0.75);
      if (this.jerk > 0.25) speedLines(ctx, rx - 46, ry, -1, 3, 28);
      if (this.surge) {
        comic(ctx, "!", derpX, derpY - 130, 48, C.RED, 0.12);
        speedLines(ctx, derpX + 55, derpY - 60, 1, 3, 26);
      }

      // 하단 줄다리기 상태 표시 (띵띵이 쪽 ← ● → 헤벌멍 쪽)
      const gx = 52, gy = 716, gw = 346, gh = 32;
      box(ctx, gx, gy, gw, gh, 14, "#FFFFFF", 4.5);
      ctx.save(); rr(ctx, gx, gy, gw, gh, 14); ctx.clip();
      const splitX = gx + (1 - this.p) * gw; // p=1이면 왼쪽 끝(띵띵이 승)
      ctx.fillStyle = C.SAGE; ctx.fillRect(gx, gy, splitX - gx, gh);
      ctx.fillStyle = "#FFD2D2"; ctx.fillRect(splitX, gy, gx + gw - splitX, gh);
      ctx.restore();
      ctx.beginPath(); ctx.arc(splitX, gy + gh / 2, 12, 0, Math.PI * 2);
      ctx.fillStyle = C.YELLOW; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
      text(ctx, "WIN", gx + 28, gy + gh / 2 + 1, 14, C.INK, "center", false);
      text(ctx, "LOSE", gx + gw - 30, gy + gh / 2 + 1, 14, C.RED, "center", false);

      if (this.popText) comic(ctx, this.popText.str, this.popText.x, this.popText.y, 38, this.popText.color, -0.06);
      if (this.result === "win") comic(ctx, "MINE!", 225, 395, 54, C.YELLOW, -0.08);
      if (this.result === "lose") comic(ctx, "CHOMPED!", 225, 395, 46, C.RED, 0.08);
      if (!this.result && this.taps < 3 && this.t < 4) tapHint(ctx, 225, 650, this.t, "MASH!");
    },
  };

  /* =====================================================================
     EP.03 로봇청소기 드리프트 — 청소기에 낀 헤벌멍 + 띵띵이 국수팔 구조/납치 회피!
     ===================================================================== */
  const EP03 = {
    id: 3, key: "vacuum", title: "로봇청소기 드리프트", en: "VACUUM DRIFT", cue: "DRIFT!", cueKo: "좌우 드리프트!",
    init(g) {
      this.g = g;
      const lv = g.level || 1;
      this.lv = lv;
      this.dur = 10;
      this.x = 225; this.vx = 0; this.tilt = 0;
      this.left = false; this.right = false; this.keyL = false; this.keyR = false;
      this.dragActive = false; this.dragX = 225;
      this.obs = []; this.dust = []; this.skids = [];
      this.spawnT = 0.7; this.scroll = 0;
      this.speedPx = 285 + (lv - 1) * 48;
      this.t = 0; this.result = null; this.endT = 0;
      this.caughtByDing = false;
      this.roadL = 42; this.roadR = 408;

      // 띵띵이 국수팔 돌진 이벤트 (벽에서 쓱 내밀어 헤벌멍을 낚아채려 함!)
      this.arm = null; // { side: -1|1, y, state:'warn'|'lunge'|'retract', t, reach, maxReach }
      this.armCd = lv >= 2 ? 1.5 : 2.6;
      SFX.vacuumStart();
    },
    onDown(x) {
      this.dragActive = true; this.dragX = x;
      if (x < W / 2) { this.left = true; this.right = false; }
      else { this.right = true; this.left = false; }
    },
    onMove(x) {
      if (!this.dragActive) return;
      this.dragX = x;
      this.left = x < this.x - 16;
      this.right = x > this.x + 16;
    },
    onUp() { this.left = false; this.right = false; this.dragActive = false; },
    onKey(k, down) { if (k === "ArrowLeft") this.keyL = down; if (k === "ArrowRight") this.keyR = down; },
    spawn() {
      const kinds = ["slipper", "cushion", "yarn", "box"];
      const x = rnd(this.roadL + 46, this.roadR - 46);
      this.obs.push({ x, y: -60, kind: pick(kinds), r: 28, rot: rnd(-0.35, 0.35) });
      // LV.3+ 에서는 가끔 반대쪽에 장애물 하나 더 (항상 지나갈 틈 확보)
      if (this.lv >= 3 && Math.random() < 0.45) {
        const x2 = x < 225 ? rnd(285, this.roadR - 44) : rnd(this.roadL + 44, 165);
        this.obs.push({ x: x2, y: -115, kind: pick(kinds), r: 26, rot: rnd(-0.35, 0.35) });
      }
    },
    update(dt) {
      this.t += dt;
      if (this.result) {
        this.endT += dt; SFX.vacuumStop();
        return this.endT > 1.05 ? this.result : null;
      }
      const L = this.left || this.keyL, R = this.right || this.keyR;
      const acc = 1750;
      if (L && !R) this.vx -= acc * dt;
      else if (R && !L) this.vx += acc * dt;
      else this.vx *= Math.pow(0.015, dt);
      const maxV = 355 + (this.lv - 1) * 20;
      this.vx = clamp(this.vx, -maxV, maxV);
      this.x += this.vx * dt;
      if (this.x < this.roadL + 44) { this.x = this.roadL + 44; this.vx *= -0.3; }
      if (this.x > this.roadR - 44) { this.x = this.roadR - 44; this.vx *= -0.3; }
      this.tilt += ((this.vx / maxV) * 0.38 - this.tilt) * Math.min(1, dt * 11);

      this.scroll += this.speedPx * dt;
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawn();
        this.spawnT = Math.max(0.45, rnd(0.75, 1.08) / (1 + (this.lv - 1) * 0.2));
      }
      for (const o of this.obs) o.y += this.speedPx * dt;
      this.obs = this.obs.filter(o => o.y < H + 80);

      // 드리프트 먼지 & 자국
      if (Math.random() < 0.7) this.dust.push({ x: this.x + rnd(-26, 26), y: 636, life: 0.45, r: rnd(4, 9) });
      for (const d of this.dust) { d.y += 140 * dt; d.life -= dt; }
      this.dust = this.dust.filter(d => d.life > 0);
      if (Math.abs(this.vx) > 130) this.skids.push({ x: this.x, y: 630, life: 0.6 });
      for (const s of this.skids) { s.y += this.speedPx * dt; s.life -= dt; }
      this.skids = this.skids.filter(s => s.life > 0);

      // 띵띵이 국수팔 구조/납치 돌진!
      if (!this.arm) {
        this.armCd -= dt;
        if (this.armCd <= 0) {
          const side = Math.random() < 0.5 ? -1 : 1;
          this.arm = {
            side, y: 585, state: "warn", t: 0, reach: 0,
            maxReach: Math.min(245, 175 + (this.lv - 1) * 22),
            warnDur: Math.max(0.48, 0.78 - (this.lv - 1) * 0.08),
          };
          SFX.beep();
        }
      } else {
        const a = this.arm;
        a.t += dt;
        if (a.state === "warn") {
          a.reach = 26 + Math.sin(this.t * 30) * 4;
          if (a.t >= a.warnDur) { a.state = "lunge"; a.t = 0; SFX.stretch(); }
        } else if (a.state === "lunge") {
          const k = clamp(a.t / 0.24, 0, 1);
          a.reach = lerp(26, a.maxReach, 1 - Math.pow(1 - k, 3));
          // 손 끝 충돌 판정
          const hx = a.side < 0 ? this.roadL + a.reach : this.roadR - a.reach;
          const hitMin = a.side < 0 ? this.roadL : hx - 22;
          const hitMax = a.side < 0 ? hx + 22 : this.roadR;
          if (this.x + 28 > hitMin && this.x - 28 < hitMax && k > 0.35) {
            this.result = "lose"; this.caughtByDing = true;
            SFX.boing(); this.g.fx.shake(12); this.g.fx.hitstop(0.1);
            return null;
          }
          if (a.t >= 0.42) { a.state = "retract"; a.t = 0; }
        } else if (a.state === "retract") {
          const k = clamp(a.t / 0.3, 0, 1);
          a.reach = lerp(a.maxReach, 0, k);
          if (k >= 1) {
            this.arm = null;
            this.armCd = Math.max(1.1, rnd(1.8, 2.6) - (this.lv - 1) * 0.25);
          }
        }
      }

      // 바닥 장애물 충돌
      const py = 600;
      for (const o of this.obs) {
        if (Math.abs(o.y - py) < 42 && Math.abs(o.x - this.x) < 50) {
          this.result = "lose"; SFX.crash(); this.g.fx.shake(14); this.g.fx.hitstop(0.12);
          this.g.fx.burst(this.x, py, C.YELLOW, 14);
          return null;
        }
      }
      if (this.g.timeLeft <= 0) { this.result = "win"; SFX.win(); }
      return null;
    },
    draw(ctx) {
      // 따뜻한 마룻바닥 + 나무결
      ctx.fillStyle = "#F4E2C1"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#DFC092"; ctx.fillRect(0, 0, this.roadL, H); ctx.fillRect(this.roadR, 0, W - this.roadR, H);
      ctx.save(); ctx.strokeStyle = "#E2C596"; ctx.lineWidth = 2.5;
      const off = this.scroll % 64;
      for (let y = -64 + off; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(this.roadL, y); ctx.lineTo(this.roadR, y); ctx.stroke(); }
      for (let x = this.roadL + 60; x < this.roadR; x += 68) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.restore();

      // 거실 중앙 러그 스트라이프 (스크롤)
      const rugOff = this.scroll % 420;
      for (let k = -1; k < 3; k++) {
        const ry = k * 420 + rugOff;
        ctx.save(); ctx.globalAlpha = 0.25;
        box(ctx, 130, ry + 80, 190, 120, 14, C.TEAL, 3);
        ctx.restore();
      }

      // 벽 선 & 장식
      ctx.strokeStyle = C.INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(this.roadL, 0); ctx.lineTo(this.roadL, H); ctx.moveTo(this.roadR, 0); ctx.lineTo(this.roadR, H); ctx.stroke();
      const deco = this.scroll % 380;
      for (let k = -1; k < 3; k++) {
        const y = k * 380 + deco;
        box(ctx, 6, y + 40, 30, 36, 5, C.TEAL, 3);
        ctx.beginPath(); ctx.arc(21, y + 30, 14, 0, Math.PI * 2); ctx.fillStyle = C.SAGE; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
        box(ctx, 414, y + 210, 30, 44, 5, C.RED, 3);
      }

      // 드리프트 자국 & 먼지
      ctx.save(); ctx.strokeStyle = "rgba(120,90,60,0.22)"; ctx.lineWidth = 6; ctx.lineCap = "round";
      for (const s of this.skids) {
        ctx.globalAlpha = s.life;
        ctx.beginPath(); ctx.moveTo(s.x - 24, s.y); ctx.lineTo(s.x - 24, s.y + 12);
        ctx.moveTo(s.x + 24, s.y); ctx.lineTo(s.x + 24, s.y + 12); ctx.stroke();
      }
      ctx.restore();
      for (const d of this.dust) {
        ctx.globalAlpha = d.life * 1.6;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 장애물
      for (const o of this.obs) drawObstacle(ctx, o);

      // 띵띵이 국수팔 벽에서 돌진!
      if (this.arm) {
        const a = this.arm;
        const wallX = a.side < 0 ? this.roadL : this.roadR;
        const hx = a.side < 0 ? wallX + a.reach : wallX - a.reach;
        // 띵띵이 얼굴 살짝 빼꼼
        ctx.save();
        ctx.translate(a.side < 0 ? 18 : W - 18, a.y + 68);
        ctx.scale(a.side < 0 ? 0.55 : -0.55, 0.55);
        Chars.drawDing(ctx, 0, 0, { t: this.t, expr: "annoyed", arms: "down", shadow: false });
        ctx.restore();

        if (a.state === "warn") {
          // 위험 예고선 + !
          ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = C.RED; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(wallX, a.y); ctx.lineTo(a.side < 0 ? wallX + a.maxReach : wallX - a.maxReach, a.y); ctx.stroke();
          ctx.restore();
          comic(ctx, "!", a.side < 0 ? wallX + 34 : wallX - 34, a.y - 42, 46, C.RED, a.side * 0.12);
        }
        Chars.drawNoodleArm(ctx, wallX - a.side * 12, a.y, hx, a.y, 0, Math.sin(this.t * 16) * 10, 14);
      }

      // 로봇청소기 + 헤벌멍
      const py = 600;
      ctx.save();
      ctx.translate(this.x, py);
      ctx.rotate(this.tilt);
      Chars.drawShadow(ctx, 4, 38, 52, 14, 0.18);
      ctx.beginPath(); ctx.ellipse(0, 18, 54, 30, 0, 0, Math.PI * 2); ctx.fillStyle = "#CFD6E0"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 13, 54, 27, 0, Math.PI, 0); ctx.fillStyle = "#F0F4F8"; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 20, 9, 0, Math.PI * 2); ctx.fillStyle = this.result === "lose" ? C.RED : C.TEAL; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
      // 회전 사이드 브러시
      for (const side of [-1, 1]) {
        ctx.save(); ctx.translate(side * 44, -2); ctx.rotate(this.t * 16 * side);
        ctx.strokeStyle = C.INK; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke();
        ctx.restore();
      }
      // 헤벌멍 (청소기 위에 꽉 껴서 흔들림!)
      ctx.save(); ctx.translate(0, 10); ctx.scale(0.8, 0.8);
      Chars.drawDerp(ctx, 0, 0, {
        t: this.t, shadow: false,
        expr: this.result === "lose" ? "dizzy" : (this.result === "win" ? "laugh" : (Math.abs(this.vx) > 220 ? "shock" : "happy")),
        arms: Math.abs(this.vx) > 180 ? "flail" : "hold",
        squash: 0.96 + Math.sin(this.t * 24) * 0.04,
      });
      ctx.restore();
      ctx.restore();

      if (Math.abs(this.vx) > 160) speedLines(ctx, this.x - Math.sign(this.vx) * 64, py + 8, -Math.sign(this.vx), 3, 30);
      if (this.result === "lose") {
        comic(ctx, this.caughtByDing ? "CAUGHT!" : "CRASH!", this.x, py - 125, 44, C.RED, -0.08);
        star(ctx, this.x - 52, py - 88, 14, C.YELLOW, this.t); star(ctx, this.x + 54, py - 96, 12, C.YELLOW, -this.t);
      }
      if (this.result === "win") comic(ctx, "CLEAN DRIFT!", 225, 360, 44, C.YELLOW, -0.06);

      if (!this.result && this.t < 3.5) {
        ctx.save(); ctx.globalAlpha = 0.65;
        text(ctx, "◀", 64, 730, 44, C.INK); text(ctx, "▶", 386, 730, 44, C.INK);
        ctx.restore();
      }
    },
  };

  function drawObstacle(ctx, o) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot);
    if (o.kind === "slipper") {
      box(ctx, -20, -30, 40, 60, 18, C.BELLY, 4);
      box(ctx, -18, -10, 36, 22, 8, "#FFFFFF", 3);
    } else if (o.kind === "cushion") {
      box(ctx, -28, -28, 56, 56, 14, C.YELLOW, 4);
      star(ctx, 0, 0, 12, C.RED);
    } else if (o.kind === "yarn") {
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fillStyle = C.RED; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 16, 0.2, 2.5); ctx.moveTo(-16, -8); ctx.quadraticCurveTo(0, 8, 16, -6); ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 3; ctx.stroke();
    } else {
      box(ctx, -28, -24, 56, 48, 6, "#D8A46A", 4);
      ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.restore();
  }

  /* =====================================================================
     EP.04 트리 별 올리기 — 꾹 눌러 국수팔로 별 올리기! 떼면 헤벌멍 코 잡기!
     ===================================================================== */
  const EP04 = {
    id: 4, key: "tree", title: "트리 별 올리기", en: "SNEEZE HOLD", cue: "HOLD & PINCH!", cueKo: "꾹! 재채기땐 손 떼서 코 잡기!",
    init(g) {
      this.g = g;
      const lv = g.level || 1;
      this.lv = lv;
      this.dur = 12;
      this.h = 0; // 0~1 별 높이
      this.climb = Math.max(0.20, 0.26 - (lv - 1) * 0.014);
      this.holding = false; this.t = 0;
      this.phase = "calm"; // calm | warn | sneeze | fake
      this.phaseT = rnd(1.5, 2.2) / (1 + (lv - 1) * 0.16);
      this.warnDur = Math.max(0.56, 0.98 - (lv - 1) * 0.11);
      this.sneezeDur = 0.72;
      this.meter = 0;
      this.pinched = false;
      this.result = null; this.endT = 0;
      this.ornaments = [];
      for (let i = 0; i < 16; i++) this.ornaments.push({ a: rnd(0, Math.PI * 2), k: rnd(0.14, 0.92), c: pick([C.RED, C.YELLOW, C.TEAL, "#5DA9E9"]), fly: null });
      this.holdHint = true;
      this.popText = null;
    },
    onDown() { if (!this.result) { this.holding = true; this.holdHint = false; SFX.stretch(); } },
    onUp() {
      if (this.result) return;
      this.holding = false;
      if (this.phase === "warn" || this.phase === "sneeze") {
        SFX.pinch();
        this.popText = { str: "MMPH!", x: 310, y: 540, color: C.TEAL, t: 0.55 };
      }
    },
    onKey(k, down) { if (k === " " || k === "Spacebar") { if (down) this.onDown(); else this.onUp(); } },
    update(dt) {
      this.t += dt;
      if (this.popText) { this.popText.t -= dt; this.popText.y -= 28 * dt; if (this.popText.t <= 0) this.popText = null; }
      for (const o of this.ornaments) if (o.fly) { o.fly.x += o.fly.vx * dt; o.fly.y += o.fly.vy * dt; o.fly.vy += 900 * dt; o.fly.r += dt * 6; }
      if (this.result) { this.endT += dt; return this.endT > 1.1 ? this.result : null; }

      this.pinched = !this.holding;
      this.phaseT -= dt;
      if (this.phase === "calm") {
        this.meter = Math.max(0, this.meter - dt * 2.5);
        if (this.phaseT <= 0) {
          this.phase = "warn";
          this.isFake = this.lv >= 2 && Math.random() < 0.25;
          this.phaseT = this.warnDur;
          SFX.beep();
        }
      } else if (this.phase === "warn") {
        this.meter = 1 - this.phaseT / this.warnDur;
        if (Math.random() < dt * 7) SFX.tick();
        if (this.phaseT <= 0) {
          if (this.isFake) {
            // 페이크 훌쩍! (LV.2+)
            this.phase = "calm"; this.phaseT = rnd(1.0, 1.7); this.meter = 0;
            this.popText = { str: "SNIFF~", x: 305, y: 600, color: C.BELLY, t: 0.5 };
          } else {
            this.phase = "sneeze"; this.phaseT = this.sneezeDur;
            if (this.holding) { this.explode(); return null; }
            SFX.pinch(); this.g.fx.shake(4);
            this.popText = { str: "HELD IT!", x: 305, y: 585, color: "#3DDC84", t: 0.65 };
          }
        }
      } else if (this.phase === "sneeze") {
        if (this.holding) { this.explode(); return null; }
        if (this.phaseT <= 0) {
          this.phase = "calm";
          this.phaseT = rnd(1.2, 2.0) / (1 + (this.lv - 1) * 0.16);
          this.meter = 0;
        }
      }

      if (this.holding && this.phase !== "sneeze") {
        this.h += this.climb * dt;
        if (Math.random() < dt * 7) SFX.tick();
      } else if (!this.holding) {
        this.h -= (0.045 + (this.lv - 1) * 0.012) * dt;
      }
      this.h = clamp(this.h, 0, 1);
      if (this.h >= 1) {
        this.result = "win"; SFX.win();
        this.g.fx.burst(225, 185, C.YELLOW, 20);
      }
      if (this.g.timeLeft <= 0 && !this.result) { this.result = "lose"; SFX.fail(); }
      return null;
    },
    explode() {
      this.result = "lose"; SFX.achoo(); setTimeout(() => SFX.crash(), 220);
      this.g.fx.shake(16); this.g.fx.hitstop(0.1);
      for (const o of this.ornaments) {
        const p = this.ornPos(o);
        o.fly = { x: p.x, y: p.y, vx: rnd(-280, 280), vy: rnd(-440, -120), r: 0 };
      }
    },
    ornPos(o) {
      const top = 192, bot = 650;
      const y = bot - (bot - top) * o.k;
      const halfW = 18 + (1 - o.k) * 130;
      return { x: 225 + Math.cos(o.a) * halfW * 0.8, y };
    },
    draw(ctx) {
      // 아늑한 겨울 밤 거실
      const bg = ctx.createLinearGradient(0, 96, 0, 680);
      bg.addColorStop(0, "#1E2540"); bg.addColorStop(1, "#333D61");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // 따뜻한 트리 후광
      const glow = ctx.createRadialGradient(225, 420, 30, 225, 420, 240);
      glow.addColorStop(0, "rgba(255,215,110,0.22)"); glow.addColorStop(1, "rgba(255,215,110,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 96, W, 600);

      // 창문 + 내리는 눈
      box(ctx, 20, 140, 88, 118, 8, "#3B5688", 4);
      ctx.strokeStyle = C.INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(64, 140); ctx.lineTo(64, 258); ctx.moveTo(20, 199); ctx.lineTo(108, 199); ctx.stroke();
      ctx.fillStyle = "#fff";
      for (let i = 0; i < 10; i++) {
        ctx.beginPath(); ctx.arc(28 + ((i * 23 + this.t * 18) % 74), 148 + ((i * 31 + this.t * 36) % 100), 2.5, 0, Math.PI * 2); ctx.fill();
      }
      drawFloorLine(ctx, 675, "#6D4B34", "#825B41");
      // 선물 상자
      box(ctx, 32, 628, 54, 48, 6, C.RED, 4); ctx.fillStyle = C.YELLOW; ctx.fillRect(54, 628, 10, 48); ctx.fillRect(32, 648, 54, 10);
      box(ctx, 355, 634, 60, 42, 6, C.TEAL, 4); ctx.fillStyle = C.YELLOW; ctx.fillRect(380, 634, 10, 42);

      // 크리스마스 트리 (3단 겹침)
      const top = 186, bot = 660;
      const shakeX = this.result === "lose" ? Math.sin(this.t * 50) * 10 : 0;
      ctx.save(); ctx.translate(shakeX, 0);
      ctx.beginPath(); ctx.moveTo(225, top); ctx.lineTo(368, bot); ctx.lineTo(82, bot); ctx.closePath();
      ctx.fillStyle = "#358050"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.stroke();
      ctx.strokeStyle = "#255E3A"; ctx.lineWidth = 4;
      for (let k = 0.2; k < 0.95; k += 0.18) {
        const y = top + k * (bot - top); const hw = 20 + k * 130;
        ctx.beginPath(); ctx.moveTo(225 - hw * 0.82, y + 6); ctx.quadraticCurveTo(225, y + 28, 225 + hw * 0.82, y + 6); ctx.stroke();
      }
      // 반짝이는 전구
      for (let i = 0; i < 20; i++) {
        const k = i / 20; const y = top + 28 + k * (bot - top - 40); const hw = 18 + k * 128;
        const x = 225 + Math.sin(i * 2.2) * hw * 0.72;
        const lit = Math.floor(this.t * 4 + i) % 2 === 0;
        ctx.beginPath(); ctx.arc(x, y, lit ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = lit ? C.YELLOW : "#FFE89A"; ctx.fill();
      }
      for (const o of this.ornaments) {
        const p = o.fly || this.ornPos(o);
        ctx.save(); ctx.translate(p.x, p.y); if (o.fly) ctx.rotate(o.fly.r);
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fillStyle = o.c; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "#E6C15A"; ctx.fillRect(-3, -15, 6, 5);
        ctx.restore();
      }
      ctx.restore();

      // 캐릭터 배치: 왼쪽 띵띵이(국수팔로 별을 위로 쭉 올리거나, 오른손을 내려 헤벌멍 코를 꽉 잡음!), 오른쪽 헤벌멍
      const dingX = 148, dingY = 758;
      const derpX = 278, derpY = 760;
      const starY = lerp(520, top - 6, this.h);
      const starX = 225;

      const warn = this.phase === "warn";
      const sneezing = this.phase === "sneeze";
      const pinching = !this.holding && !this.result;

      // 헤벌멍 먼저 그리기
      const derpExpr = this.result === "lose" ? "sneeze"
        : (pinching && (warn || sneezing) ? "pinched"
        : (warn ? "twitch" : (this.result === "win" ? "laugh" : "happy")));
      Chars.drawDerp(ctx, derpX + (warn ? Math.sin(this.t * 42) * 3 : 0), derpY, {
        scale: 1.15, t: this.t, expr: derpExpr,
        arms: this.result === "lose" ? "flail" : (pinching && (warn || sneezing) ? "hold" : "up"),
        cheekPuff: (pinching && (warn || sneezing)) ? 1.15 : 0,
        squash: this.result === "lose" ? 0.78 : (warn ? 1.04 : 1),
        lookY: -0.6,
      });

      // 띵띵이: 왼손은 별을 위로 쭉 들어올림, 오른손은 HOLD면 같이 별을 올리고, RELEASE면 헤벌멍 코를 꽉 잡음!
      const dingScale = 1.06;
      const lhLocal = {
        x: (starX - 18 - dingX) / dingScale,
        y: (starY + 12 - dingY) / dingScale,
        bendX: -56, bendY: -12,
      };
      const rhLocal = pinching
        ? { x: (derpX - 4 - dingX) / dingScale, y: (derpY - 78 - dingY) / dingScale, bendX: 12, bendY: -18 }
        : { x: (starX + 18 - dingX) / dingScale, y: (starY + 12 - dingY) / dingScale, bendX: 26, bendY: 16 };

      Chars.drawDing(ctx, dingX, dingY, {
        scale: dingScale, t: this.t,
        expr: this.result === "win" ? "happy" : (this.result === "lose" ? "shock" : (warn && this.holding ? "shock" : "strain")),
        leftHand: lhLocal, rightHand: rhLocal,
        squash: this.holding ? 1.04 : 0.97,
        lookX: pinching ? 0.7 : 0.2, lookY: pinching ? 0.1 : -0.7,
      });

      // 별 (띵띵이 국수팔이 직접 받치고 올라감!)
      star(ctx, starX, starY, this.result === "win" ? 36 : 29, C.YELLOW, Math.sin(this.t * 3) * 0.15);

      // 재채기 경고 (헤벌멍 코 주변에 표시)
      if (warn && !this.result) {
        comic(ctx, "!", derpX + 44, derpY - 148, 64, C.RED, 0.14);
        box(ctx, derpX - 15, derpY - 148, 95, 18, 8, "#FFFFFF", 3);
        ctx.save(); rr(ctx, derpX - 15, derpY - 148, 95, 18, 8); ctx.clip();
        ctx.fillStyle = C.RED; ctx.fillRect(derpX - 15, derpY - 148, 95 * this.meter, 18); ctx.restore();
      }
      if (this.popText) comic(ctx, this.popText.str, this.popText.x, this.popText.y, 34, this.popText.color, -0.08);
      if (this.result === "lose") comic(ctx, "ACHOO!!", 225, 148, 52, C.RED, -0.06);
      if (this.result === "win") comic(ctx, "STAR UP!", 225, 142, 46, C.YELLOW, -0.04);

      // 오른쪽 트리 높이 표시 + 왼쪽 조작 상태 배지
      const bx = 414, by0 = 200, by1 = 620;
      box(ctx, bx - 7, by0, 14, by1 - by0, 7, "#FFFFFF", 3);
      const fy = by1 - (by1 - by0) * this.h;
      ctx.save(); rr(ctx, bx - 7, by0, 14, by1 - by0, 7); ctx.clip(); ctx.fillStyle = C.TEAL; ctx.fillRect(bx - 7, fy, 14, by1 - fy); ctx.restore();
      star(ctx, bx, by0 - 16, 13, C.YELLOW);

      if (!this.result) {
        box(ctx, 16, 696, 94, 58, 16, this.holding ? C.YELLOW : C.TEAL, 4);
        text(ctx, this.holding ? "LIFT ▲" : "PINCH!", 63, 726, 20, C.INK, "center", false);
        if (this.holdHint) tapHint(ctx, 225, 580, this.t, "HOLD!");
      }
    },
  };

  /* =====================================================================
     EP.05 초대형 눈덩이 피하기 — 헤벌멍이 굴리고, 띵띵이는 몸 접어 회피 + 꼬리 쳐내기!
     ===================================================================== */
  const EP05 = {
    id: 5, key: "snow", title: "초대형 눈덩이 피하기", en: "SNOWBALL DODGE", cue: "DODGE / SWAT!", cueKo: "좌우 회피 · 작은 눈은 쳐내!",
    init(g) {
      this.g = g;
      const lv = g.level || 1;
      this.lv = lv;
      this.dur = 10;
      this.lane = 1; this.px = this.laneX(1);
      this.balls = []; this.swatted = [];
      this.spawnT = 0.65; this.t = 0;
      this.result = null; this.endT = 0;
      this.flakes = []; for (let i = 0; i < 55; i++) this.flakes.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2, 5), v: rnd(45, 115) });
      this.downX = 0; this.downY = 0; this.swiped = false;
      this.lean = 0; this.foldT = 0; this.swatT = 0;
      // 언덕 위 헤벌멍 (눈덩이 굴리기 모션!)
      this.derpLane = 1; this.derpX = this.laneX(1); this.derpPushT = 0; this.derpBonkT = 0;
      this.popText = null;
    },
    laneX(l) { return 95 + l * 130; },
    move(d) {
      if (this.result) return;
      const n = clamp(this.lane + d, 0, 2);
      if (n !== this.lane) {
        this.lane = n; this.lean = d; this.foldT = 0.24;
        SFX.whoosh();
      }
    },
    trySwat() {
      if (this.result || this.swatT > 0.08) return;
      this.swatT = 0.26;
      SFX.slap();
      const py = 650;
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.lane === this.lane && b.small && Math.abs(b.y - (py - 85)) < 115) {
          // 작은 눈덩이 꼬리로 쳐내기 성공!
          this.balls.splice(i, 1);
          this.swatted.push({ x: this.laneX(b.lane), y: b.y, r: b.r, vx: (this.derpX - this.laneX(b.lane)) * 2.2, vy: -780, rot: 0 });
          this.g.fx.shake(6); this.g.fx.hitstop(0.05);
          this.g.fx.burst(this.px, py - 95, C.TEAL, 10);
          SFX.boing(); SFX.good();
          this.popText = { str: "SWAT!", x: this.px, y: py - 150, color: C.TEAL, t: 0.55 };
          if (this.g.mode === "arcade") this.g.score += 25;
          return;
        }
      }
    },
    onDown(x, y) {
      this.downX = x; this.downY = y; this.swiped = false;
      // 띵띵이 본인을 직접 탭하면 꼬리 쳐내기!
      if (Math.abs(x - this.px) < 62 && y > 540) {
        this.tappedSelf = true;
      } else {
        this.tappedSelf = false;
        this.downLaneSide = x < this.px ? -1 : 1;
      }
    },
    onMove(x) {
      if (this.swiped) return;
      const dx = x - this.downX;
      if (Math.abs(dx) > 36) { this.move(dx > 0 ? 1 : -1); this.swiped = true; }
    },
    onUp() {
      if (!this.swiped) {
        if (this.tappedSelf) this.trySwat();
        else this.move(this.downLaneSide);
      }
    },
    onKey(k, down) {
      if (!down) return;
      if (k === "ArrowLeft") this.move(-1);
      if (k === "ArrowRight") this.move(1);
      if (k === " " || k === "ArrowUp") this.trySwat();
    },
    spawn() {
      const lanes = [0, 1, 2];
      const dbl = Math.random() < (this.lv >= 2 ? 0.42 : 0.18);
      const order = lanes.sort(() => Math.random() - 0.5);
      const n = dbl ? 2 : 1;
      this.derpLane = order[0];
      this.derpPushT = 0.35;
      for (let i = 0; i < n; i++) {
        const isSmall = Math.random() < 0.36;
        const isDerpBall = !isSmall && this.lv >= 3 && Math.random() < 0.35;
        this.balls.push({
          lane: order[i], y: 175 - i * 24,
          r: isSmall ? 26 : (isDerpBall ? 50 : rnd(40, 48)),
          small: isSmall, derp: isDerpBall || (!isSmall && Math.random() < 0.25),
          spdMul: isDerpBall ? 1.18 : (isSmall ? 1.1 : 1.0),
          rot: 0,
        });
      }
    },
    update(dt) {
      this.t += dt;
      for (const f of this.flakes) { f.y += f.v * dt; if (f.y > H) { f.y = -5; f.x = rnd(0, W); } }
      this.px += (this.laneX(this.lane) - this.px) * Math.min(1, dt * 15);
      this.derpX += (this.laneX(this.derpLane) - this.derpX) * Math.min(1, dt * 9);
      this.lean *= Math.pow(0.04, dt);
      if (this.foldT > 0) this.foldT -= dt;
      if (this.swatT > 0) this.swatT -= dt;
      if (this.derpPushT > 0) this.derpPushT -= dt;
      if (this.derpBonkT > 0) this.derpBonkT -= dt;
      if (this.popText) { this.popText.t -= dt; this.popText.y -= 35 * dt; if (this.popText.t <= 0) this.popText = null; }

      // 쳐낸 눈덩이 날아가서 언덕 위 헤벌멍 맞히기!
      for (const s of this.swatted) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot -= dt * 12;
        if (s.y < 210 && !s.hit) {
          s.hit = true; this.derpBonkT = 0.65;
          SFX.pop(); this.g.fx.burst(this.derpX, 190, "#FFFFFF", 10);
          this.popText = { str: "BONK!", x: this.derpX, y: 150, color: C.YELLOW, t: 0.6 };
        }
      }
      this.swatted = this.swatted.filter(s => s.y > 140 && !s.hit);

      if (this.result) { this.endT += dt; return this.endT > 1.2 ? this.result : null; }

      const baseFall = 315 + (this.lv - 1) * 52;
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawn();
        this.spawnT = Math.max(0.48, rnd(0.75, 1.05) / (1 + (this.lv - 1) * 0.2));
      }
      for (const b of this.balls) { b.y += baseFall * b.spdMul * dt; b.rot += dt * 6; }
      this.balls = this.balls.filter(b => b.y < H + 90);

      const py = 655;
      for (const b of this.balls) {
        const hitDist = b.small ? b.r + 42 : b.r + 58;
        if (b.lane === this.lane && Math.abs(b.y - (py - 85)) < hitDist) {
          this.result = "lose"; SFX.crash(); this.g.fx.shake(16); this.g.fx.hitstop(0.12);
          this.g.fx.burst(this.px, py - 60, "#FFFFFF", 18);
          return null;
        }
      }
      if (this.g.timeLeft <= 0 && !this.result) { this.result = "win"; SFX.win(); }
      return null;
    },
    draw(ctx) {
      // 설산 + 하늘 + 오두막
      const sky = ctx.createLinearGradient(0, 96, 0, 320);
      sky.addColorStop(0, "#A9D6F5"); sky.addColorStop(1, "#EBF6FF");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // 먼 산
      ctx.beginPath(); ctx.moveTo(-20, 250); ctx.lineTo(110, 130); ctx.lineTo(240, 250); ctx.lineTo(350, 140); ctx.lineTo(470, 250); ctx.closePath();
      ctx.fillStyle = "#D4E8F7"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.5; ctx.stroke();
      // 눈 언덕
      ctx.beginPath(); ctx.moveTo(0, 235); ctx.quadraticCurveTo(225, 165, 450, 235); ctx.lineTo(450, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = "#FFFFFF"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();

      // 소나무들
      for (const [tx, ty, s] of [[34, 245, 0.9], [416, 240, 0.95], [24, 520, 0.78], [428, 535, 0.75]]) {
        ctx.save(); ctx.translate(tx, ty); ctx.scale(s, s);
        ctx.fillStyle = "#7A5234"; ctx.fillRect(-5, 0, 10, 18);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(0, -78 + i * 22); ctx.lineTo(24 - i * 2, -36 + i * 20); ctx.lineTo(-24 + i * 2, -36 + i * 20); ctx.closePath();
          ctx.fillStyle = "#3E8E5A"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 3.2; ctx.stroke();
        }
        ctx.restore();
      }

      // 3개 레인 눈길 선
      ctx.save(); ctx.setLineDash([14, 16]); ctx.strokeStyle = "#C3DDF0"; ctx.lineWidth = 4;
      for (const lx of [160, 290]) { ctx.beginPath(); ctx.moveTo(lx, 230); ctx.lineTo(lx, H); ctx.stroke(); }
      ctx.restore();

      // 언덕 위 헤벌멍 (눈덩이 굴려 밀어내기!)
      Chars.drawDerp(ctx, this.derpX, 224, {
        scale: 0.62, t: this.t,
        expr: this.derpBonkT > 0 ? "dizzy" : (this.derpPushT > 0 ? "laugh" : "happy"),
        arms: this.derpPushT > 0 ? "push" : "up",
        squash: this.derpPushT > 0 ? 0.85 : 1,
        hopY: this.derpPushT > 0 ? 10 : 0,
      });

      // 눈덩이들
      for (const b of this.balls) {
        const bx = this.laneX(b.lane);
        ctx.save(); ctx.translate(bx, b.y);
        // 작은 눈덩이는 쳐낼 수 있다는 시안 테두리 표시!
        if (b.small) {
          ctx.beginPath(); ctx.arc(0, 0, b.r + 7 + Math.sin(this.t * 14) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = C.TEAL; ctx.lineWidth = 3.5; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.rotate(b.rot);
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.small ? "#EEFAFF" : "#FFFFFF"; ctx.fill();
        ctx.strokeStyle = C.INK; ctx.lineWidth = 4.5; ctx.stroke();
        ctx.strokeStyle = "#B9D6EA"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0.3, 2.2); ctx.stroke();
        if (b.derp) {
          ctx.rotate(-b.rot);
          for (const ex of [-12, 12]) {
            ctx.beginPath(); ctx.arc(ex, -8, 7.5, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 2.8; ctx.stroke();
            ctx.beginPath(); ctx.arc(ex, -6, 3.2, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
          }
          ctx.beginPath(); ctx.ellipse(0, 7, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
          ctx.beginPath(); ctx.rect(2, 14, 8, 8); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = C.INK; ctx.lineWidth = 2.2; ctx.stroke();
        }
        ctx.restore();
      }
      // 쳐낸 눈덩이
      for (const s of this.swatted) {
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.fillStyle = "#EEFAFF"; ctx.fill(); ctx.strokeStyle = C.TEAL; ctx.lineWidth = 4; ctx.stroke();
        ctx.restore();
      }

      // 플레이어: 띵띵이 (길쭉한 몸을 아코디언처럼 접었다 펴며 회피 + 꼬리 쳐내기!)
      const py = 762;
      if (this.result === "lose") {
        Chars.drawSnowman(ctx, this.px, py, 1.22, this.t);
        comic(ctx, "POOF!", this.px, py - 245, 48, C.TEAL, -0.08);
      } else {
        const foldAmt = clamp(this.foldT / 0.24, 0, 1);
        const swatArc = this.swatT > 0 ? Math.sin((this.swatT / 0.26) * Math.PI) * 1.45 : 0;
        ctx.save(); ctx.translate(this.px, py); ctx.rotate(this.lean * 0.26);
        Chars.drawDing(ctx, 0, 0, {
          scale: 1.08, t: this.t,
          fold: foldAmt * 0.85,
          tailSwat: swatArc,
          expr: this.result === "win" ? "happy" : (this.swatT > 0 ? "smug" : "shock"),
          arms: this.swatT > 0 ? "up" : (Math.abs(this.lean) > 0.1 ? "flail" : "down"),
          hopY: foldAmt * 22,
        });
        ctx.restore();
        if (this.swatT > 0.08) {
          ctx.save(); ctx.strokeStyle = C.TEAL; ctx.lineWidth = 6; ctx.lineCap = "round";
          ctx.beginPath(); ctx.arc(this.px, py - 110, 66, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
          ctx.restore();
        }
      }

      if (this.popText) comic(ctx, this.popText.str, this.popText.x, this.popText.y, 40, this.popText.color, -0.08);
      if (this.result === "win") comic(ctx, "SAFE!", 225, 410, 56, C.YELLOW, -0.08);

      // 눈송이
      ctx.fillStyle = "#FFFFFF";
      for (const f of this.flakes) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }

      if (!this.result && this.t < 3.5) {
        ctx.save(); ctx.globalAlpha = 0.72;
        text(ctx, "◀", 38, 600, 42, C.INK); text(ctx, "▶", 412, 600, 42, C.INK);
        ctx.restore();
      }
    },
  };

  window.MINIGAMES = [EP01, EP02, EP03, EP04, EP05];
  window.DrawU = U;
})();
