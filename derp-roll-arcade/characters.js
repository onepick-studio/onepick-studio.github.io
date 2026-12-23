/* ============================================================
   헤벌멍 대굴대굴 아케이드 — DingDerp 일러스트 스프라이트 렌더러 (v3)
   - 원화 레퍼런스 기반 직접 제작 PNG 스프라이트 + 생동감 있는 애니메이션
   - 띵띵이 동적 국수팔(셀 셰이딩 + 발바닥 패드)로 트랙 가로지르기/스틸/구출 완벽 연동
   ============================================================ */
(function () {
  "use strict";

  const C = {
    INK: "#1B1B22",
    WHITE: "#FFFFFF",
    CREAM: "#FFFDF7",
    DERP_BLUE: "#ACD4EE",
    DING_GREEN: "#A9C1A2",
    HAMSTER_PINK: "#F9B8B0",
    TURTLE_LAV: "#C9B6E4",
    SNOW_SHADE: "#D8EEFF",
    GOLD: "#FFE066",
    CORAL: "#FF7B6B",
    MINT: "#7AD996",
  };

  function ink(ctx, lw = 4) {
    ctx.strokeStyle = C.INK;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }

  function fillStroke(ctx, fill, lw = 4) {
    ctx.fillStyle = fill;
    ctx.fill();
    ink(ctx, lw);
    ctx.stroke();
  }

  /**
   * 헤벌멍 본체 (눈덩이 굴리기 / 로봇청소기 라이딩)
   */
  function drawDerpRoller(ctx, x, y, opts = {}) {
    const mode = opts.mode || "snow";
    const t = opts.t || 0;
    const rollAngle = opts.rollAngle || 0;
    const size = Math.max(0.85, Math.min(2.3, opts.size || 1.0));
    const heroScale = opts.heroScale || 1.0;
    const hopZ = opts.hopZ || 0;
    const tilt = opts.tilt || 0;
    const squashX = opts.squashX || 1;
    const squashY = opts.squashY || 1;
    const expr = opts.expr || "happy";
    const shield = !!opts.shield;
    const chill = !!opts.chill;
    const invuln = !!opts.invuln;
    const mega = size >= 1.68;

    const S = window.Sprites;
    const ballR = (mode === "snow" ? (26 + size * 20) : (32 + size * 10)) * heroScale;

    ctx.save();

    // 1. 접지 그림자 (점프 높이에 따라 작아지고 연해짐)
    const shScale = Math.max(0.42, 1 - hopZ / 165);
    const shGrad = ctx.createRadialGradient(x, y + 14 * heroScale, 4, x, y + 14 * heroScale, ballR * 1.18 * shScale);
    shGrad.addColorStop(0, "rgba(24, 28, 40, 0.34)");
    shGrad.addColorStop(0.7, "rgba(24, 28, 40, 0.14)");
    shGrad.addColorStop(1, "rgba(24, 28, 40, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 14 * heroScale, ballR * 1.18 * shScale, ballR * 0.44 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. 무적 깜빡임
    if (invuln && Math.floor(t * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    const baseY = y - hopZ;
    ctx.translate(x, baseY);
    ctx.rotate(tilt * 0.45);
    ctx.scale(squashX, squashY);

    // 3. 메가 사이즈 돌파 오라 (화려한 회전 코믹 광선!)
    if (mega) {
      ctx.save();
      ctx.translate(0, -ballR * 0.95);
      ctx.rotate(t * 1.8);
      const rays = 12;
      ctx.beginPath();
      for (let i = 0; i < rays * 2; i++) {
        const a = (i * Math.PI) / rays;
        const rr = i % 2 === 0 ? ballR * 1.62 : ballR * 1.18;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 224, 102, 0.34)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 178, 56, 0.85)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 4. 거북이 느긋 슬로우 오라
    if (chill) {
      ctx.save();
      ctx.translate(0, -ballR * 0.8);
      ctx.beginPath();
      ctx.arc(0, 0, ballR * 1.38 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(180, 146, 232, 0.85)";
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -t * 36;
      ctx.stroke();
      ctx.restore();
    }

    // 5. 탈것 베이스 (눈덩이 or 로봇청소기)
    const rideSize = ballR * 2.18;
    const bounce = Math.sin(rollAngle * 2) * 2.5 * heroScale;

    if (mode === "snow") {
      // 눈덩이 회전
      const drawn = S && S.draw(ctx, "snowball", 0, -ballR * 0.72, rideSize, {
        rot: rollAngle * 0.9,
        scaleX: 1 + Math.sin(rollAngle * 2) * 0.035,
        scaleY: 1 - Math.sin(rollAngle * 2) * 0.035,
      });
      if (!drawn) {
        ctx.beginPath();
        ctx.arc(0, -ballR * 0.72, ballR, 0, Math.PI * 2);
        fillStroke(ctx, "#FFFFFF", 4);
      }
    } else {
      // 로봇청소기 (살짝 진동 + 아래 흡입 기류 링!)
      const vibX = Math.sin(t * 42) * 1.2;
      const vibY = Math.cos(t * 36) * 1.0;
      ctx.save();
      ctx.translate(vibX, -ballR * 0.42 + vibY);
      // 흡입 펄스 링
      const pulse = (t * 2.4) % 1;
      ctx.beginPath();
      ctx.ellipse(0, 10, ballR * (1.05 + pulse * 0.35), ballR * 0.42 * (1.05 + pulse * 0.35), 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(122, 217, 150, " + ((1 - pulse) * 0.55).toFixed(2) + ")";
      ctx.lineWidth = 3;
      ctx.stroke();

      const drawn = S && S.draw(ctx, "vacuum", 0, 0, rideSize * 1.12, {
        scaleX: 1.08,
        scaleY: 0.88,
      });
      if (!drawn) {
        ctx.beginPath();
        ctx.ellipse(0, 0, ballR * 1.1, ballR * 0.55, 0, 0, Math.PI * 2);
        fillStroke(ctx, "#3A4252", 4);
      }
      ctx.restore();
    }

    // 6. 헤벌멍 캐릭터 본체 (위에서 신나게 균형 잡으며 라이딩!)
    let spriteKey = "derp_happy";
    if (expr === "dizzy") spriteKey = "derp_dizzy";
    else if (hopZ > 10 || expr === "excited") spriteKey = "derp_excited";

    const derpSize = (mode === "snow" ? 86 : 90) * heroScale * (0.94 + Math.min(0.24, (size - 1) * 0.18));
    const derpY = mode === "snow"
      ? (-ballR * 1.56 + bounce)
      : (-ballR * 0.92 + Math.sin(t * 11) * 2.5);
    const derpRock = Math.sin(t * 10 + rollAngle * 0.5) * 0.08 + tilt * 0.3;

    const derpDrawn = S && S.draw(ctx, spriteKey, 0, derpY, derpSize, {
      rot: derpRock,
      anchorY: 0.78,
    });
    if (!derpDrawn) {
      ctx.beginPath();
      ctx.arc(0, derpY - 24, 30, 0, Math.PI * 2);
      fillStroke(ctx, "#FFFFFF", 4);
    }

    // 7. 햄스터 볼빵이 방패 버블 (앞면에 광택 + 링!)
    if (shield) {
      ctx.save();
      ctx.translate(0, -ballR * 1.08);
      const shieldR = ballR * 1.48;
      const g = ctx.createRadialGradient(-shieldR * 0.3, -shieldR * 0.3, 6, 0, 0, shieldR);
      g.addColorStop(0, "rgba(255, 255, 255, 0.32)");
      g.addColorStop(0.65, "rgba(255, 224, 102, 0.16)");
      g.addColorStop(1, "rgba(255, 200, 60, 0.45)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFD43B";
      ctx.lineWidth = 4;
      ctx.stroke();
      // 유리 하이라이트
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, shieldR * 0.82, -Math.PI * 0.82, -Math.PI * 0.52);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * 띵띵이 일러스트 본체 + 동적 국수팔!
   */
  function drawDingActor(ctx, x, y, opts = {}) {
    const t = opts.t || 0;
    const scale = opts.scale || 1;
    const flip = !!opts.flip;
    const expr = opts.expr || "deadpan";
    const armTarget = opts.armTarget || null;
    const holdItem = opts.holdItem || null;
    const speech = opts.speech || null;
    const danger = !!opts.danger;

    const S = window.Sprites;
    const dingH = 192 * scale;
    const sway = Math.sin(t * 3.5) * 0.025;

    ctx.save();

    // 발밑 그림자
    ctx.fillStyle = "rgba(24, 28, 40, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 34 * scale, 11 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 띵띵이 본체 스프라이트 (deadpan / smug)
    const key = (expr === "smug" || danger) ? "ding_smug" : "ding_deadpan";
    const drawn = S && S.draw(ctx, key, x, y + 4, dingH, {
      flipX: flip,
      rot: sway,
      anchorY: 1.0,
    });
    if (!drawn) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(x - 18, y - 140, 36, 140);
    }

    // 동적 국수팔! (어깨에서 타겟까지 쭉~ 늘어나는 셀셰이딩 국수팔!)
    if (armTarget) {
      const shX = x + (flip ? -14 : 14) * scale;
      const shY = y - 118 * scale;
      drawNoodleArm(ctx, shX, shY, armTarget.x, armTarget.y, scale, holdItem, danger);
    }

    // 말풍선
    if (speech) {
      const bx = x + (flip ? -68 : 68) * scale;
      const by = y - 156 * scale;
      ctx.save();
      ctx.font = "bold 14px DoHyeon, ComicRelief, sans-serif";
      const tw = ctx.measureText(speech).width;
      const bw = Math.max(58, tw + 24);
      const bh = 30;

      // 그림자
      ctx.fillStyle = "rgba(27,27,34,0.22)";
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2 + 2, by - bh / 2 + 3, bw, bh, 12);
      ctx.fill();

      // 말풍선 본체
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 12);
      fillStroke(ctx, danger ? "#FFE5E0" : "#FFFDF7", 3);

      ctx.fillStyle = danger ? "#D93829" : C.INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(speech, bx, by + 1);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawNoodleArm(ctx, sx, sy, tx, ty, scale, holdItem, danger) {
    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy);
    const sag = Math.min(26, dist * 0.1) * (danger ? 0.25 : 1);
    const cx = (sx + tx) / 2;
    const cy = (sy + ty) / 2 + sag;
    const armW = 13 * scale;

    ctx.save();
    // 1. 바깥 검정 마커 테두리
    ctx.strokeStyle = danger ? "#C92A2A" : C.INK;
    ctx.lineWidth = armW + 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();

    // 2. 흰색 국수팔 내부
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = armW;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();

    // 3. 부드러운 아래쪽 셀 음영
    ctx.strokeStyle = "rgba(180, 194, 185, 0.45)";
    ctx.lineWidth = armW * 0.38;
    ctx.beginPath();
    ctx.moveTo(sx, sy + 2.5);
    ctx.quadraticCurveTo(cx, cy + 3, tx, ty + 2.5);
    ctx.stroke();

    // 3b. 어깨 연결부 자연스럽게 블렌딩 (흰색 둥근 패치)
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(sx, sy, armW * 0.78, 0, Math.PI * 2);
    ctx.fill();

    // 4. 띵띵이 고양이 발 (세이지그린 발바닥 패드!)
    const ang = Math.atan2(ty - cy, tx - cx);
    ctx.translate(tx, ty);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(2, 0, 14 * scale, 11 * scale, 0, 0, Math.PI * 2);
    fillStroke(ctx, "#FFFFFF", 3.4);
    ctx.fillStyle = C.DING_GREEN;
    ctx.beginPath();
    ctx.arc(3, 0, 5.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    // 발가락 선
    ink(ctx, 2.2);
    ctx.beginPath();
    ctx.moveTo(10 * scale, -4 * scale); ctx.lineTo(14 * scale, -5 * scale);
    ctx.moveTo(10 * scale, 4 * scale); ctx.lineTo(14 * scale, 5 * scale);
    ctx.stroke();

    // 5. 훔쳐 든 아이템! (실제 일러스트 픽업 스프라이트)
    if (holdItem && window.Sprites) {
      ctx.rotate(-ang);
      const itemKey = holdItem === "snow" ? "pickup_snow" : "pickup_bone";
      window.Sprites.draw(ctx, itemKey, 0, -14 * scale, 34 * scale);
    }
    ctx.restore();
  }

  /**
   * 사이드킥: 볼빵이 햄스터 (방패 보너스!)
   */
  function drawHamster(ctx, x, y, scale = 1, t = 0) {
    const bob = Math.sin(t * 7) * 3.5;
    const sq = 1 + Math.sin(t * 7) * 0.05;
    ctx.save();
    // 따뜻한 골드 글로우 링
    const g = ctx.createRadialGradient(x, y + bob, 6, x, y + bob, 34 * scale);
    g.addColorStop(0, "rgba(255, 224, 102, 0.55)");
    g.addColorStop(1, "rgba(255, 224, 102, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + bob, 34 * scale, 0, Math.PI * 2);
    ctx.fill();

    const drawn = window.Sprites && window.Sprites.draw(ctx, "hamster", x, y + bob, 56 * scale, {
      scaleX: sq,
      scaleY: 2 - sq,
    });
    if (!drawn) {
      ctx.beginPath(); ctx.arc(x, y + bob, 20 * scale, 0, Math.PI * 2); fillStroke(ctx, "#FFFFFF", 3);
    }
    ctx.restore();
  }

  /**
   * 사이드킥: 느긋이 거북이 (슬로우모션 보너스!)
   */
  function drawTurtle(ctx, x, y, scale = 1, t = 0, showZzz = true) {
    const bob = Math.sin(t * 4) * 2.5;
    ctx.save();
    // 부드러운 라벤더 글로우 링
    const g = ctx.createRadialGradient(x, y + bob, 6, x, y + bob, 36 * scale);
    g.addColorStop(0, "rgba(201, 182, 228, 0.58)");
    g.addColorStop(1, "rgba(201, 182, 228, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y + bob, 36 * scale, 0, Math.PI * 2);
    ctx.fill();

    const drawn = window.Sprites && window.Sprites.draw(ctx, "turtle", x, y + bob, 64 * scale, {
      rot: Math.sin(t * 3) * 0.04,
    });
    if (!drawn) {
      ctx.beginPath(); ctx.ellipse(x, y + bob, 24 * scale, 15 * scale, 0, 0, Math.PI * 2); fillStroke(ctx, "#FFFFFF", 3);
    }

    if (showZzz) {
      ctx.font = "bold " + Math.round(12 * scale) + "px ComicRelief, sans-serif";
      ctx.fillStyle = "#7952B3";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      const zy = y + bob - 22 * scale - ((t * 14) % 10);
      ctx.strokeText("zZz", x - 18 * scale, zy);
      ctx.fillText("zZz", x - 18 * scale, zy);
    }
    ctx.restore();
  }

  /**
   * 대참사 2단 합체 눈사람! (헤벌멍 머리 + 울퉁불퉁 눈사람 몸통 일러스트)
   */
  function drawDisasterSnowman(ctx, x, y, scale = 1, t = 0) {
    ctx.save();
    // 그림자
    ctx.fillStyle = "rgba(24, 28, 40, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 62 * scale, 20 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const wobble = Math.sin(t * 14) * 0.06;
    const sq = 1 + Math.sin(t * 10) * 0.03;
    const drawn = window.Sprites && window.Sprites.draw(ctx, "derp_snowman", x, y + 10, 176 * scale, {
      rot: wobble,
      scaleX: sq,
      scaleY: 2 - sq,
      anchorY: 0.94,
    });
    if (!drawn) {
      ctx.beginPath(); ctx.arc(x, y - 50, 44 * scale, 0, Math.PI * 2); fillStroke(ctx, "#FFFFFF", 4);
    }
    ctx.restore();
  }

  /**
   * 상업용 코믹 폭발 배지 (점프!, 콰당!!)
   */
  function drawStarburst(ctx, x, y, r, color, text, fontSize = 18) {
    ctx.save();
    ctx.translate(x, y);
    const spikes = 12;

    // 오프셋 그림자
    ctx.save();
    ctx.translate(3, 4);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const rr = i % 2 === 0 ? r * 1.18 : r * 0.76;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(27,27,34,0.45)";
    ctx.fill();
    ctx.restore();

    // 본체
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const rr = i % 2 === 0 ? r * 1.18 : r * 0.76;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    fillStroke(ctx, color || C.GOLD, 3.8);

    // 내부 광택 하이라이트
    ctx.beginPath();
    ctx.arc(0, -r * 0.14, r * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fill();

    if (text) {
      ctx.font = "bold " + fontSize + "px DoHyeon, ComicRelief, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = "#FFFFFF";
      ctx.strokeText(text, 0, 1);
      ctx.fillStyle = C.INK;
      ctx.fillText(text, 0, 1);
    }
    ctx.restore();
  }

  window.Chars = {
    C,
    ink,
    fillStroke,
    drawDerpRoller,
    drawDingActor,
    drawHamster,
    drawTurtle,
    drawDisasterSnowman,
    drawStarburst,
  };
})();
