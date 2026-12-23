/* ============================================================
   캐릭터 그리기 (characters.js) — Concept B 굵은 마커 낙서 스타일 v2
   ------------------------------------------------------------
   - 띵띵이(Ding): 머리와 몸이 하나로 이어진 길쭉한 흰 고양이,
     왼쪽 쫑긋 귀 + 오른쪽 끝이 접힌 귀(세이지 그린 #A9C1A2),
     무릎까지 내려오는 자유자재 국수팔(leftHand/rightHand 커스텀 좌표 지원),
     세이지 끝 긴 꼬리, 호흡·깜박임·귀 씰룩·접힘/늘어남 모션
   - 헤벌멍(Derp): 통통한 감자 흰 강아지, 왼쪽 길게 처진 귀 + 오른쪽 말린 귀,
     하늘색 배(#ACD4EE), 네모난 앞니 하나, 동그란 눈동자 시선 추적,
     호흡·깜박임·귀 출렁·구르기·코 잡힘(재채기 참기)·물어뜯기 모션
   모든 캐릭터는 (x, y) = 발바닥 가운데 위치를 기준으로 그립니다.
   ============================================================ */
(function () {
  const C = {
    INK: "#1E1E24", PAPER: "#FFFDF7", SAGE: "#A9C1A2", SAGE_DARK: "#829F7A",
    BELLY: "#ACD4EE", BELLY_DARK: "#85B8DA", SHADE: "#E7EDF2",
    RED: "#FF5A5F", YELLOW: "#FFD166", ORANGE: "#FF9F1C", TEAL: "#4ECDC4",
    WHITE: "#FFFFFF", PINK: "#FF8FA3",
  };

  function ink(ctx, w) {
    ctx.strokeStyle = C.INK; ctx.lineWidth = w || 5;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
  }
  function fillStroke(ctx, fill, w) {
    ctx.fillStyle = fill; ctx.fill(); ink(ctx, w); ctx.stroke();
  }

  // 접지 그림자
  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.fillStyle = "rgba(30,30,36," + (alpha == null ? 0.14 : alpha) + ")";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 자유자재 국수팔 한 쪽 그리기 (어깨 -> 손 끝, 휘어짐 포함)
  function drawNoodleArm(ctx, sx, sy, hx, hy, bendX, bendY, w) {
    const cx = (sx + hx) * 0.5 + (bendX || 0);
    const cy = (sy + hy) * 0.5 + (bendY || 0);
    const lw = w || 12;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, hx, hy);
    ink(ctx, lw); ctx.stroke();
    ctx.strokeStyle = C.WHITE; ctx.lineWidth = lw * 0.52; ctx.stroke();

    // 3지 발가락/손가락 마커 디테일
    const ang = Math.atan2(hy - cy, hx - cx);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(2, 0, 7, 5.5, 0, 0, Math.PI * 2);
    fillStroke(ctx, C.WHITE, 3.8);
    // 손가락 선
    ink(ctx, 2.2);
    ctx.beginPath();
    ctx.moveTo(4, -2.5); ctx.lineTo(8.5, -4);
    ctx.moveTo(5, 0); ctx.lineTo(9.5, 0);
    ctx.moveTo(4, 2.5); ctx.lineTo(8.5, 4);
    ctx.stroke();
    ctx.restore();
  }

  /* ======================= 띵띵이 (고양이) =======================
     opts: {
       expr: 'flat'|'annoyed'|'shock'|'happy'|'strain'|'dizzy'|'smug',
       arms: 'down'|'up'|'reachR'|'reachL'|'hold'|'pullL'|'pullR'|'flail'|'custom',
       leftHand: {x, y, bendX, bendY}, rightHand: {x, y, bendX, bendY}, // 로컬 좌표
       t: 0, squash: 1, stretchX: 1, fold: 0, flip: false, scale: 1, rot: 0,
       tailWag: 0, tailSwat: 0, walkPhase: 0, hopY: 0, shadow: true, lookX: 0, lookY: 0
     } */
  function drawDing(ctx, x, y, opts) {
    opts = opts || {};
    const t = opts.t || 0;
    const s = opts.scale || 1;
    const sq = opts.squash || 1;
    const breath = Math.sin(t * 3.1) * 0.022;
    const hopY = opts.hopY || 0;
    const fold = opts.fold || 0; // 0~1 몸통 아코디언 접힘 (EP.05 회피 등)

    if (opts.shadow !== false) {
      const shScale = Math.max(0.45, 1 - Math.abs(hopY) / 160);
      drawShadow(ctx, x, y + 2, 28 * s * shScale, 7 * s * shScale, 0.14);
    }

    ctx.save();
    ctx.translate(x, y - hopY);
    if (opts.flip) ctx.scale(-1, 1);
    if (opts.rot) ctx.rotate(opts.rot);
    const sx = (opts.stretchX || 1) * (2 - sq) * (1 - breath * 0.6) * (1 + fold * 0.25);
    const sy = sq * (1 + breath) * (1 - fold * 0.32);
    ctx.scale(s * sx, s * sy);

    const expr = opts.expr || "flat";
    const arms = opts.arms || "down";
    const walk = opts.walkPhase || 0;
    const wag = (opts.tailWag != null ? opts.tailWag : Math.sin(t * 2.8));
    const tailSwat = opts.tailSwat || 0;

    // --- 꼬리 (길고 유연한 곡선 + 세이지 끝) ---
    ctx.save();
    if (tailSwat) ctx.rotate(tailSwat);
    const tx1 = -44 + wag * 6;
    const ty1 = -34 - wag * 8;
    const tx2 = -66 + wag * 10;
    const ty2 = -68 - wag * 14;
    const tx3 = -60 + wag * 14;
    const ty3 = -102 - wag * 12;
    ctx.beginPath();
    ctx.moveTo(-10, -48);
    ctx.bezierCurveTo(tx1, ty1, tx2, ty2, tx3, ty3);
    ink(ctx, 13); ctx.stroke();
    ctx.strokeStyle = C.WHITE; ctx.lineWidth = 6.5; ctx.stroke();
    // 꼬리 끝 세이지 그린
    ctx.beginPath();
    ctx.ellipse(tx3, ty3 - 2, 8, 5.5, -0.7 + wag * 0.2, 0, Math.PI * 2);
    fillStroke(ctx, C.SAGE, 3.8);
    ctx.restore();

    // --- 다리 (걷기/뛰기/버티기 모션) ---
    const lStep = Math.sin(walk) * 10;
    const rStep = Math.sin(walk + Math.PI) * 10;
    const lLift = Math.max(0, Math.cos(walk)) * 8;
    const rLift = Math.max(0, Math.cos(walk + Math.PI)) * 8;
    const legs = [
      { x0: -9, x1: -11 + lStep, y1: -4 - lLift, toe: -18 + lStep },
      { x0: 9,  x1: 11 + rStep,  y1: -4 - rLift, toe: 19 + rStep },
    ];
    for (const lg of legs) {
      ctx.beginPath();
      ctx.moveTo(lg.x0, -64);
      ctx.quadraticCurveTo(lg.x0 + (lg.x1 - lg.x0) * 0.4, -34, lg.x1, lg.y1);
      ctx.lineTo(lg.toe, lg.y1);
      ink(ctx, 13); ctx.stroke();
      ctx.strokeStyle = C.WHITE; ctx.lineWidth = 6.5; ctx.stroke();
    }

    // --- 몸통+머리 일체형 실루엣 (Concept B 핵심!) ---
    const headSway = Math.sin(t * 2.2) * 2;
    const earTwitchL = Math.sin(t * 4.5) > 0.94 ? -0.14 : 0;
    const earTwitchR = Math.sin(t * 3.7 + 1.3) > 0.92 ? 0.16 : 0;

    // 귀 (몸통 뒤가 아니라 자연스럽게 이어지게 먼저 그리기 + 내부선 처리)
    // 왼쪽 쫑긋 귀
    ctx.save();
    ctx.translate(-15 + headSway, -196);
    ctx.rotate(earTwitchL);
    ctx.beginPath();
    ctx.moveTo(-4, 6); ctx.lineTo(-9, -32); ctx.lineTo(12, -5); ctx.closePath();
    fillStroke(ctx, C.WHITE, 5);
    ctx.beginPath();
    ctx.moveTo(-2, 2); ctx.lineTo(-6, -24); ctx.lineTo(8, -5); ctx.closePath();
    ctx.fillStyle = C.SAGE; ctx.fill();
    ctx.restore();

    // 오른쪽 끝이 접힌 귀 (세이지 그린)
    ctx.save();
    ctx.translate(12 + headSway, -196);
    ctx.rotate(earTwitchR);
    ctx.beginPath();
    ctx.moveTo(-6, -4); ctx.lineTo(6, -30);
    ctx.quadraticCurveTo(18, -32, 26, -18);
    ctx.quadraticCurveTo(22, -11, 14, -13);
    ctx.quadraticCurveTo(10, -4, 8, 6);
    ctx.closePath();
    fillStroke(ctx, C.WHITE, 5);
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.quadraticCurveTo(16, -28, 22, -18);
    ctx.quadraticCurveTo(18, -14, 12, -15);
    ctx.lineTo(3, -15);
    ctx.closePath();
    ctx.fillStyle = C.SAGE; ctx.fill();
    ctx.restore();

    // 일체형 몸+머리 (길쭉한 튜브 고양이)
    ctx.beginPath();
    ctx.moveTo(-18 + headSway, -194);
    ctx.quadraticCurveTo(headSway, -206, 18 + headSway, -194);
    ctx.bezierCurveTo(24 + headSway * 0.6, -162, 23, -112, 20, -60);
    ctx.quadraticCurveTo(0, -56, -20, -60);
    ctx.bezierCurveTo(-23, -112, -24 + headSway * 0.6, -162, -18 + headSway, -194);
    ctx.closePath();
    ctx.fillStyle = C.WHITE; ctx.fill();

    // 부드러운 마커 셀 셰이딩 (오른쪽/아래 곡면 음영)
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(9 + headSway, -205);
    ctx.bezierCurveTo(17, -150, 16, -100, 13, -55);
    ctx.lineTo(30, -55); ctx.lineTo(30, -205); ctx.closePath();
    ctx.fillStyle = C.SHADE; ctx.fill();
    ctx.restore();

    // 몸통 외곽선 다시 선명하게
    ctx.beginPath();
    ctx.moveTo(-18 + headSway, -194);
    ctx.quadraticCurveTo(headSway, -206, 18 + headSway, -194);
    ctx.bezierCurveTo(24 + headSway * 0.6, -162, 23, -112, 20, -60);
    ctx.quadraticCurveTo(0, -56, -20, -60);
    ctx.bezierCurveTo(-23, -112, -24 + headSway * 0.6, -162, -18 + headSway, -194);
    ctx.closePath();
    ink(ctx, 5); ctx.stroke();

    // --- 국수팔 ---
    drawDingArms(ctx, arms, opts, t);

    // --- 얼굴 ---
    ctx.save();
    ctx.translate(headSway, 0);
    drawDingFace(ctx, expr, t, opts.lookX || 0, opts.lookY || 0);
    ctx.restore();

    ctx.restore();
  }

  function drawDingArms(ctx, arms, opts, t) {
    const wave = Math.sin(t * 3.5) * 4;
    if (opts.leftHand || opts.rightHand) {
      const lh = opts.leftHand || { x: -24, y: -68 + wave, bendX: -8, bendY: 8 };
      const rh = opts.rightHand || { x: 24, y: -68 - wave, bendX: 8, bendY: 8 };
      drawNoodleArm(ctx, -18, -142, lh.x, lh.y, lh.bendX || 0, lh.bendY || 0, 12);
      drawNoodleArm(ctx, 18, -142, rh.x, rh.y, rh.bendX || 0, rh.bendY || 0, 12);
      return;
    }
    if (arms === "up") {
      drawNoodleArm(ctx, -18, -142, -34, -220 + wave, -16, -8, 12);
      drawNoodleArm(ctx, 18, -142, 34, -220 - wave, 16, -8, 12);
    } else if (arms === "flail") {
      const f = Math.sin(t * 18) * 18;
      drawNoodleArm(ctx, -18, -142, -46, -190 + f, -16, -10, 12);
      drawNoodleArm(ctx, 18, -142, 46, -190 - f, 16, -10, 12);
    } else if (arms === "reachR") {
      drawNoodleArm(ctx, 18, -142, 86, -144 + wave, 6, -12, 12);
      drawNoodleArm(ctx, -18, -142, -24, -76 - wave * 0.5, -8, 6, 12);
    } else if (arms === "reachL") {
      drawNoodleArm(ctx, -18, -142, -86, -144 + wave, -6, -12, 12);
      drawNoodleArm(ctx, 18, -142, 24, -76 - wave * 0.5, 8, 6, 12);
    } else if (arms === "hold") {
      drawNoodleArm(ctx, -18, -142, -14, -206, -16, -6, 12);
      drawNoodleArm(ctx, 18, -142, 14, -206, 16, -6, 12);
    } else if (arms === "pullL") {
      drawNoodleArm(ctx, -18, -140, -64, -138, -8, 10, 12);
      drawNoodleArm(ctx, 16, -140, -52, -128, -4, 14, 12);
    } else if (arms === "pullR") {
      drawNoodleArm(ctx, 18, -140, 64, -138, 8, 10, 12);
      drawNoodleArm(ctx, -16, -140, 52, -128, 4, 14, 12);
    } else {
      // 기본: 무릎까지 축 늘어진 국수팔 + 자연스러운 흔들림
      drawNoodleArm(ctx, -18, -142, -24 + wave * 0.4, -66, -10, 6, 12);
      drawNoodleArm(ctx, 18, -142, 24 - wave * 0.4, -66, 10, 6, 12);
    }
  }

  function drawDingFace(ctx, expr, t, lx, ly) {
    ctx.save();
    const blink = (t % 3.6) > 3.46 && (expr === "flat" || expr === "annoyed" || expr === "happy" || expr === "smug");
    ink(ctx, 3.6);

    if (expr === "shock") {
      // Concept B 대경실색 얼굴!
      for (const ex of [-9, 9]) {
        ctx.beginPath(); ctx.arc(ex, -178, 7.2, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 3.2);
        ctx.beginPath(); ctx.arc(ex + lx * 1.5, -178 + ly * 1.5, 2.3, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
      }
      // 커다란 비명 입
      ctx.beginPath();
      ctx.moveTo(-8, -158);
      ctx.bezierCurveTo(-10, -170, 10, -170, 8, -158);
      ctx.quadraticCurveTo(0, -162, -8, -158);
      ctx.closePath();
      fillStroke(ctx, C.INK, 3);
    } else if (expr === "dizzy") {
      for (const ex of [-9, 9]) {
        ctx.save(); ctx.translate(ex, -178); ctx.rotate(t * 5);
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 1.6); ink(ctx, 2.8); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 1.5); ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(-7, -162); ctx.quadraticCurveTo(-3, -166, 0, -162); ctx.quadraticCurveTo(3, -158, 7, -162);
      ink(ctx, 3.2); ctx.stroke();
    } else if (blink) {
      for (const ex of [-9, 9]) {
        ctx.beginPath(); ctx.moveTo(ex - 6, -178); ctx.lineTo(ex + 6, -178); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-4, -164); ctx.lineTo(4, -164); ink(ctx, 3); ctx.stroke();
    } else {
      // 기본 반쯤 감은 무심 눈
      const tilt = expr === "annoyed" ? 2.2 : (expr === "strain" ? 3 : 0);
      for (const side of [-1, 1]) {
        const ex = side * 9;
        ctx.beginPath();
        ctx.moveTo(ex - 6, -179 - side * tilt * 0.5);
        ctx.lineTo(ex + 6, -179 + side * tilt * 0.5);
        ink(ctx, 3.8); ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex + 0.8 + lx * 2, -178.5 + ly, 3.4, 0, Math.PI);
        ctx.fillStyle = C.INK; ctx.fill();
      }
      if (expr === "happy") {
        ctx.beginPath(); ctx.moveTo(-6, -165); ctx.quadraticCurveTo(0, -158, 6, -165); ink(ctx, 3.2); ctx.stroke();
        // 살짝 홍조
        ctx.fillStyle = "rgba(255,143,163,0.45)";
        ctx.beginPath(); ctx.ellipse(-13, -169, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(13, -169, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      } else if (expr === "strain") {
        ctx.beginPath(); ctx.moveTo(-6, -164); ctx.lineTo(-2, -167); ctx.lineTo(2, -163); ctx.lineTo(6, -166); ink(ctx, 3.2); ctx.stroke();
      } else if (expr === "smug") {
        ctx.beginPath(); ctx.moveTo(-4, -164); ctx.quadraticCurveTo(3, -161, 7, -166); ink(ctx, 3.2); ctx.stroke();
      } else if (expr === "annoyed") {
        ctx.beginPath(); ctx.moveTo(-5, -163); ctx.quadraticCurveTo(0, -166, 5, -163); ink(ctx, 3.2); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(-4.5, -164); ctx.lineTo(4.5, -164); ink(ctx, 3.2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* ======================= 헤벌멍 (강아지) =======================
     opts: {
       expr: 'happy'|'shock'|'laugh'|'sneeze'|'dizzy'|'strain'|'twitch'|'bite'|'pinched',
       arms: 'down'|'up'|'pullL'|'pullR'|'hold'|'flail'|'push',
       t: 0, squash: 1, flip: false, scale: 1, rot: 0, roll: 0,
       walkPhase: 0, hopY: 0, lookX: 0, lookY: 0, shadow: true, cheekPuff: 0
     } */
  function drawDerp(ctx, x, y, opts) {
    opts = opts || {};
    const t = opts.t || 0;
    const s = opts.scale || 1;
    const sq = opts.squash || 1;
    const hopY = opts.hopY || 0;
    const breath = Math.sin(t * 3.8 + 0.7) * 0.03;

    if (opts.shadow !== false) {
      const shScale = Math.max(0.45, 1 - Math.abs(hopY) / 140);
      drawShadow(ctx, x, y + 2, 42 * s * shScale, 10 * s * shScale, 0.16);
    }

    ctx.save();
    ctx.translate(x, y - hopY);
    if (opts.flip) ctx.scale(-1, 1);
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.roll) {
      ctx.translate(0, -56 * s);
      ctx.rotate(opts.roll);
      ctx.translate(0, 56 * s);
    }
    ctx.scale(s * (2 - sq) * (1 - breath * 0.5), s * sq * (1 + breath));

    const expr = opts.expr || "happy";
    const arms = opts.arms || "down";
    const walk = opts.walkPhase || 0;
    const earFlop = Math.sin(t * 5.2) * 0.08 + (hopY > 5 ? -0.22 : 0);

    // --- 꼬리 (신나게 흔들림) ---
    const tailWag = Math.sin(t * (expr === "laugh" || expr === "happy" ? 14 : 6)) * 0.25;
    ctx.save();
    ctx.translate(38, -36);
    ctx.rotate(tailWag);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -4, 18, -22);
    ink(ctx, 11); ctx.stroke();
    ctx.strokeStyle = C.WHITE; ctx.lineWidth = 5.5; ctx.stroke();
    ctx.restore();

    // --- 발 (뒤뚱뒤뚱 걷기/뛰기) ---
    const lFootY = -6 - Math.max(0, Math.sin(walk)) * 8;
    const rFootY = -6 - Math.max(0, Math.sin(walk + Math.PI)) * 8;
    const feet = [[-21, lFootY], [21, rFootY]];
    for (const [fx, fy] of feet) {
      ctx.beginPath(); ctx.ellipse(fx, fy, 14, 7.5, 0, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 4.5);
      ink(ctx, 2.5);
      ctx.beginPath();
      ctx.moveTo(fx - 4.5, fy - 3.5); ctx.lineTo(fx - 4.5, fy + 3);
      ctx.moveTo(fx + 4.5, fy - 3.5); ctx.lineTo(fx + 4.5, fy + 3);
      ctx.stroke();
    }

    // --- 왼쪽 길게 처진 귀 ---
    ctx.save();
    ctx.translate(-32, -92);
    ctx.rotate(earFlop);
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.bezierCurveTo(-22, 0, -24, 34, -15, 50);
    ctx.bezierCurveTo(-6, 54, 0, 38, 2, 22);
    ctx.closePath();
    fillStroke(ctx, C.WHITE, 5);
    ctx.restore();

    // --- 오른쪽 말린 귀 ---
    ctx.save();
    ctx.translate(28, -96);
    ctx.rotate(-earFlop * 0.8);
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.bezierCurveTo(22, -4, 28, 16, 16, 22);
    ctx.bezierCurveTo(10, 24, 6, 16, 8, 10);
    ctx.closePath();
    fillStroke(ctx, C.WHITE, 5);
    ctx.restore();

    // --- 몸통 (통통한 감자) ---
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.bezierCurveTo(42, -112, 50, -80, 46, -46);
    ctx.bezierCurveTo(44, -14, 25, -4, 0, -4);
    ctx.bezierCurveTo(-25, -4, -44, -14, -46, -46);
    ctx.bezierCurveTo(-50, -80, -42, -112, 0, -112);
    ctx.closePath();
    ctx.fillStyle = C.WHITE; ctx.fill();

    // 마커 셀 셰이딩 (감자 곡면)
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(24, -48, 34, 64, 0.15, 0, Math.PI * 2);
    ctx.fillStyle = C.SHADE; ctx.fill();
    // 내부 원으로 원래 흰색 복원해서 초승달 셰이딩
    ctx.beginPath();
    ctx.ellipse(12, -56, 36, 58, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = C.WHITE; ctx.fill();
    ctx.restore();

    // 몸통 외곽선
    ctx.beginPath();
    ctx.moveTo(0, -112);
    ctx.bezierCurveTo(42, -112, 50, -80, 46, -46);
    ctx.bezierCurveTo(44, -14, 25, -4, 0, -4);
    ctx.bezierCurveTo(-25, -4, -44, -14, -46, -46);
    ctx.bezierCurveTo(-50, -80, -42, -112, 0, -112);
    ctx.closePath();
    ink(ctx, 5.5); ctx.stroke();

    // --- 배 (하늘색 + 살짝 하이라이트) ---
    ctx.beginPath(); ctx.ellipse(0, -33, 24, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.BELLY; ctx.fill();
    ctx.beginPath(); ctx.ellipse(-6, -38, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)"; ctx.fill();

    // --- 팔 ---
    drawDerpArms(ctx, arms, t);

    // --- 얼굴 ---
    drawDerpFace(ctx, expr, t, opts.lookX || 0, opts.lookY || 0, opts.cheekPuff || 0);

    ctx.restore();
  }

  function drawDerpArms(ctx, arms, t) {
    const w = Math.sin(t * 6) * 5;
    const list = [];
    if (arms === "up") { list.push([-38, -70, -54, -102 + w]); list.push([38, -70, 54, -102 - w]); }
    else if (arms === "flail") {
      const f = Math.sin(t * 20) * 16;
      list.push([-38, -70, -56, -86 + f]); list.push([38, -70, 56, -86 - f]);
    }
    else if (arms === "pullL") { list.push([-36, -62, -68, -66]); list.push([-30, -50, -64, -52]); }
    else if (arms === "pullR") { list.push([36, -62, 68, -66]); list.push([30, -50, 64, -52]); }
    else if (arms === "push") { list.push([-38, -68, -56, -72]); list.push([38, -68, 56, -72]); }
    else if (arms === "hold") { list.push([-38, -66, -50, -94]); list.push([38, -66, 50, -94]); }
    else { list.push([-40, -66, -47, -38 + w * 0.4]); list.push([40, -66, 47, -38 - w * 0.4]); }

    for (const [x1, y1, x2, y2] of list) {
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + (x1 < 0 ? -6 : 6), (y1 + y2) / 2, x2, y2);
      ink(ctx, 13); ctx.stroke();
      ctx.strokeStyle = C.WHITE; ctx.lineWidth = 6.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x2, y2, 7.5, 8.5, 0, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 4);
    }
  }

  function drawDerpFace(ctx, expr, t, lx, ly, cheekPuff) {
    ctx.save();
    const eyeY = -84;
    const blink = (t % 4.1) > 3.96 && (expr === "happy");

    // 눈
    if (expr === "dizzy") {
      for (const ex of [-15, 15]) {
        ctx.beginPath(); ctx.moveTo(ex - 6, eyeY - 6); ctx.lineTo(ex + 6, eyeY + 6);
        ctx.moveTo(ex + 6, eyeY - 6); ctx.lineTo(ex - 6, eyeY + 6); ink(ctx, 4); ctx.stroke();
      }
    } else if (expr === "laugh" || blink) {
      for (const ex of [-15, 15]) {
        ctx.beginPath(); ctx.arc(ex, eyeY + 3, 9, Math.PI * 1.1, Math.PI * 1.9); ink(ctx, 4); ctx.stroke();
      }
    } else if (expr === "sneeze" || expr === "bite") {
      // 꽉 감은 > < 눈
      ink(ctx, 4.2);
      ctx.beginPath();
      ctx.moveTo(-22, eyeY - 6); ctx.lineTo(-10, eyeY); ctx.lineTo(-22, eyeY + 6);
      ctx.moveTo(22, eyeY - 6); ctx.lineTo(10, eyeY); ctx.lineTo(22, eyeY + 6);
      ctx.stroke();
    } else {
      for (const ex of [-15, 15]) {
        const r = expr === "shock" || expr === "pinched" ? 11.5 : 10;
        ctx.beginPath(); ctx.arc(ex, eyeY, r, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 3.6);
        const jitter = expr === "twitch" ? Math.sin(t * 36) * 2.2 : 0;
        const px = ex + 0.8 + lx * 3 + jitter;
        const py = eyeY + 0.8 + ly * 2.5;
        ctx.beginPath(); ctx.arc(px, py, r * 0.42, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
        ctx.beginPath(); ctx.arc(px + 1.8, py - 1.8, r * 0.16, 0, Math.PI * 2); ctx.fillStyle = C.WHITE; ctx.fill();
      }
      if (expr === "twitch" || expr === "strain") {
        ink(ctx, 3.6);
        ctx.beginPath(); ctx.moveTo(-25, -100); ctx.lineTo(-7, -95); ctx.moveTo(25, -100); ctx.lineTo(7, -95); ctx.stroke();
      }
    }

    // 코 + 주둥이 선
    ctx.beginPath();
    ctx.arc(0, -64, 15, Math.PI * 1.15, Math.PI * 1.85);
    ink(ctx, 2.5); ctx.stroke();

    const noseColor = (expr === "twitch" || expr === "sneeze" || expr === "pinched") ? C.RED : C.INK;
    const noseShake = expr === "twitch" ? Math.sin(t * 45) * 2.5 : 0;
    ctx.beginPath(); ctx.ellipse(noseShake, -68, 8.5, 6.2, 0, 0, Math.PI * 2); ctx.fillStyle = noseColor; ctx.fill();
    if (noseColor === C.RED) { ink(ctx, 2.5); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(noseShake - 2, -70, 2.6, 1.4, -0.3, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fill();

    if (expr === "twitch") {
      ink(ctx, 2.6);
      ctx.beginPath();
      ctx.moveTo(-16, -72); ctx.lineTo(-22, -77);
      ctx.moveTo(16, -72); ctx.lineTo(22, -77);
      ctx.moveTo(-17, -66); ctx.lineTo(-24, -66);
      ctx.moveTo(17, -66); ctx.lineTo(24, -66);
      ctx.stroke();
    }

    // 부푼 볼 (코 잡혔을 때 / 힘줄 때)
    if (expr === "pinched" || cheekPuff > 0) {
      const p = cheekPuff || 1;
      ctx.fillStyle = "rgba(255,143,163,0.65)";
      ctx.beginPath(); ctx.arc(-22, -56, 9 * p, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22, -56, 9 * p, 0, Math.PI * 2); ctx.fill();
    }

    // 입 + 네모 앞니 하나!
    if (expr === "pinched") {
      // 재채기 꾹 참는 앙다문 입
      ink(ctx, 3.8);
      ctx.beginPath(); ctx.moveTo(-14, -52); ctx.quadraticCurveTo(0, -58, 14, -52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, -56); ctx.lineTo(-14, -48); ctx.moveTo(14, -56); ctx.lineTo(14, -48); ctx.stroke();
    } else if (expr === "bite") {
      // 네모 앞니로 꽉 물고 있는 표정!
      ctx.beginPath(); ctx.moveTo(-22, -54); ctx.lineTo(22, -54); ink(ctx, 4); ctx.stroke();
      ctx.beginPath(); ctx.rect(2, -54, 11, 11); fillStroke(ctx, C.WHITE, 3);
      ctx.beginPath(); ctx.rect(-11, -54, 8, 7); fillStroke(ctx, C.WHITE, 2.5);
    } else if (expr === "shock" || expr === "sneeze") {
      ctx.beginPath(); ctx.ellipse(0, -49, 13, 14, 0, 0, Math.PI * 2); fillStroke(ctx, C.INK, 3.5);
      ctx.beginPath(); ctx.ellipse(0, -42, 8, 6, 0, 0, Math.PI * 2); ctx.fillStyle = C.PINK; ctx.fill();
      ctx.beginPath(); ctx.rect(2, -62, 8, 7); fillStroke(ctx, C.WHITE, 2.5);
    } else if (expr === "dizzy") {
      ctx.beginPath(); ctx.moveTo(-14, -52); ctx.quadraticCurveTo(0, -45, 14, -52); ink(ctx, 3.8); ctx.stroke();
      // 혀 삐죽
      ctx.beginPath(); ctx.ellipse(8, -46, 5.5, 7, 0.25, 0, Math.PI * 2); fillStroke(ctx, C.PINK, 2.8);
    } else {
      // 기본 헤벌쭉 큰 웃음 + 분홍 혀 + 네모 앞니 하나!
      ctx.beginPath();
      ctx.moveTo(-24, -58);
      ctx.quadraticCurveTo(0, -30, 24, -58);
      ctx.quadraticCurveTo(0, -52, -24, -58);
      ctx.closePath();
      fillStroke(ctx, C.INK, 3.5);
      ctx.save(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(0, -40, 12, 9, 0, 0, Math.PI * 2); ctx.fillStyle = C.PINK; ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.rect(3, -57, 9, 9); fillStroke(ctx, C.WHITE, 2.6);
    }
    ctx.restore();
  }

  /* ======================= 눈사람 (합체 실패 연출) ======================= */
  function drawSnowman(ctx, x, y, scale, t) {
    const wob = Math.sin((t || 0) * 6) * 0.04;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale || 1, scale || 1); ctx.rotate(wob);
    drawShadow(ctx, 0, 4, 48, 11, 0.18);
    ctx.beginPath(); ctx.arc(0, -45, 46, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 5.5);
    ctx.beginPath(); ctx.arc(0, -118, 34, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 5.5);
    // 위: 띵띵이 귀
    ctx.beginPath(); ctx.moveTo(-26, -140); ctx.lineTo(-30, -172); ctx.lineTo(-10, -148); ctx.closePath(); fillStroke(ctx, C.WHITE, 4.5);
    ctx.beginPath(); ctx.moveTo(10, -148); ctx.lineTo(26, -170); ctx.quadraticCurveTo(34, -156, 26, -144); ctx.closePath(); fillStroke(ctx, C.WHITE, 4.5);
    // 얼굴
    ink(ctx, 3.5);
    ctx.beginPath(); ctx.moveTo(-20, -124); ctx.lineTo(-8, -124); ctx.moveTo(8, -124); ctx.lineTo(20, -124); ctx.stroke();
    for (const ex of [-14, 14]) { ctx.beginPath(); ctx.arc(ex, -124, 3, 0, Math.PI); ctx.fillStyle = C.INK; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-6, -108); ctx.lineTo(6, -108); ink(ctx, 3); ctx.stroke();
    // 아래: 헤벌멍 얼굴
    for (const ex of [-16, 16]) {
      ctx.beginPath(); ctx.arc(ex, -56, 8, 0, Math.PI * 2); fillStroke(ctx, C.WHITE, 3);
      ctx.beginPath(); ctx.arc(ex + 1, -55, 3.2, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(0, -42, 7, 5, 0, 0, Math.PI * 2); ctx.fillStyle = C.INK; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, -32); ctx.quadraticCurveTo(0, -18, 16, -32); ctx.quadraticCurveTo(0, -28, -16, -32); ctx.closePath(); fillStroke(ctx, C.INK, 3);
    ctx.beginPath(); ctx.rect(2, -31, 6, 6); fillStroke(ctx, C.WHITE, 2);
    ctx.restore();
  }

  window.Chars = { C, drawDing, drawDerp, drawSnowman, drawNoodleArm, drawShadow, ink };
})();
