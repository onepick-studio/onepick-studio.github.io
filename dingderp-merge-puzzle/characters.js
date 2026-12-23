/* ============================================================
   띵띵이·헤벌멍 합치기 퍼즐 - 캐릭터 & 배경 렌더러 (characters.js)
   ------------------------------------------------------------
   굵은 검정 마커 낙서 스타일(#1E1E24) + 깔끔한 셀 셰이딩 & 캐릭터 개성 강화
   6단계 합체 체인:
     0: 볼빵이 (햄스터) → 1: 느긋이 (거북이) → 2: 헤벌멍 (감자강아지) →
     3: 띵띵이 (길쭉 국수팔 고양이) → 4: 로봇청소기 → 5: 2단 합체 눈사람
   ============================================================ */
(function () {
  const INK = "#1E1E24";
  const PAPER = "#FFFDF7";
  const SAGE = "#A9C1A2";
  const DERP_BLUE = "#ACD4EE";

  const TIERS = [
    {
      id: 0, name: "볼빵이", en: "Hamster",
      r: 24, score: 10, accent: "#FFADA0", bg: "#FFF5F2",
      mass: 0.9, bounce: 0.34, rollDamp: 0.95,
      trait: "옆으로 총총 달리며 볼을 빵빵하게 채워요!"
    },
    {
      id: 1, name: "느긋이", en: "Turtle",
      r: 32, score: 25, accent: "#C8B6E2", bg: "#F7F3FD",
      mass: 1.85, bounce: 0.16, rollDamp: 0.84,
      trait: "묵직하고 느긋! 부딪히면 등껍질에 쏙 숨어요."
    },
    {
      id: 2, name: "헤벌멍", en: "Derp",
      r: 43, score: 60, accent: "#ACD4EE", bg: "#F0F8FE",
      mass: 1.45, bounce: 0.46, rollDamp: 0.992,
      trait: "통통한 감자 몸으로 데굴데굴 구르며 옆을 톡 밀어요!"
    },
    {
      id: 3, name: "띵띵이", en: "Ding",
      r: 55, score: 140, accent: "#A9C1A2", bg: "#F2F8F1",
      mass: 2.1, bounce: 0.26, rollDamp: 0.92,
      trait: "긴 국수팔을 쭉 뻗어 가까운 띵띵이를 끌어당겨요!"
    },
    {
      id: 4, name: "로봇청소기", en: "Roomba",
      r: 68, score: 300, accent: "#4ECDC4", bg: "#EFFBFA",
      mass: 3.1, bounce: 0.22, rollDamp: 0.90,
      trait: "바닥을 윙윙 드리프트하며 먼지를 쏙 빨아들여요!"
    },
    {
      id: 5, name: "2단 눈사람", en: "Snowman",
      r: 84, score: 700, accent: "#8FD3F4", bg: "#EEF8FF",
      mass: 4.3, bounce: 0.24, rollDamp: 0.91,
      trait: "띵띵이+헤벌멍 최종 합체! 반짝 눈보라 축포!"
    }
  ];

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  /* ============================================================
     배경: 따뜻한 띵띵이·헤벌멍네 거실 (마커 낙서풍)
     ============================================================ */
  function drawBackground(ctx, W, H, t, level) {
    // 1. 따뜻한 버터크림 벽지
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H - 120);
    wallGrad.addColorStop(0, "#FFF9EC");
    wallGrad.addColorStop(0.55, "#F9EFD8");
    wallGrad.addColorStop(1, "#F2E2C4");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // 손그림 벽지 세로줄 + 은은한 발바닥/별 무늬
    ctx.save();
    for (let x = 20; x < W; x += 34) {
      ctx.fillStyle = (Math.floor(x / 34) % 2 === 0) ? "rgba(255, 253, 247, 0.36)" : "rgba(222, 198, 160, 0.14)";
      ctx.fillRect(x, 0, 17, H - 124);
    }
    ctx.fillStyle = "rgba(186, 160, 122, 0.18)";
    for (let y = 96; y < H - 150; y += 64) {
      for (let x = 26 + ((y / 64) % 2) * 28; x < W - 20; x += 68) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.arc(x - 3.5, y - 3.5, 1.3, 0, Math.PI * 2);
        ctx.arc(x + 3.5, y - 3.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. 상단 아기자기한 파티 가랜드 (벽 장식)
    ctx.save();
    ctx.strokeStyle = "rgba(30, 30, 36, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.quadraticCurveTo(W * 0.5, 108, W, 92);
    ctx.stroke();
    const flagColors = [SAGE, DERP_BLUE, "#FFD166", "#FFADA0", "#C8B6E2"];
    for (let i = 0; i < 9; i++) {
      const fx = 28 + i * 49;
      const fy = 95 + Math.sin((i / 8) * Math.PI) * 8;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy);
      ctx.lineTo(fx + 9, fy);
      ctx.lineTo(fx, fy + 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 3. 왼쪽 아늑한 겨울 창문 (나무 창틀 + 커튼 + 구름 & 눈)
    ctx.save();
    const wx = 12, wy = 114, ww = 88, wh = 104;
    // 창문 그림자
    ctx.fillStyle = "rgba(30,30,36,0.10)";
    roundRect(ctx, wx + 4, wy + 5, ww, wh, 10);
    ctx.fill();
    // 하늘
    roundRect(ctx, wx, wy, ww, wh, 10);
    const skyGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    if (level >= 4) {
      skyGrad.addColorStop(0, "#9BC4E2");
      skyGrad.addColorStop(1, "#E5F3FC");
    } else {
      skyGrad.addColorStop(0, "#BCE3FA");
      skyGrad.addColorStop(1, "#F2FAFF");
    }
    ctx.fillStyle = skyGrad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // 구름
    const cx1 = wx + ((t * 8) % (ww + 44)) - 22;
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.arc(cx1, wy + 34, 12, 0, Math.PI * 2);
    ctx.arc(cx1 + 12, wy + 30, 15, 0, Math.PI * 2);
    ctx.arc(cx1 + 24, wy + 35, 11, 0, Math.PI * 2);
    ctx.fill();
    // 창밖 눈송이
    const snowCount = level >= 3 ? 10 : 5;
    ctx.fillStyle = "#FFFFFF";
    for (let i = 0; i < snowCount; i++) {
      const sx = wx + ((i * 23 + t * (10 + (i % 3) * 4)) % ww);
      const sy = wy + ((i * 31 + t * (22 + (i % 4) * 5)) % wh);
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2 === 0 ? 2.6 : 1.8), 0, Math.PI * 2);
      ctx.fill();
    }
    // 창턱 눈 쌓임
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(wx + 24, wy + wh, 28, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(wx + 66, wy + wh + 2, 28, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // 커튼 (세이지그린)
    ctx.fillStyle = SAGE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 20, wy);
    ctx.quadraticCurveTo(wx + 14, wy + wh * 0.5, wx + 4, wy + wh);
    ctx.lineTo(wx, wy + wh);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 창틀 테두리 & 십자 창살
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, wx, wy, ww, wh, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.52); ctx.lineTo(wx + ww, wy + wh * 0.52);
    ctx.stroke();
    // 나무 창턱
    ctx.fillStyle = "#D9A875";
    roundRect(ctx, wx - 5, wy + wh - 3, ww + 10, 10, 4);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 4. 오른쪽 벽: 띵띵이·헤벌멍 액자 그림!
    ctx.save();
    const fx = W - 82, fy = 122, fw = 68, fh = 56;
    ctx.fillStyle = "rgba(30,30,36,0.10)";
    roundRect(ctx, fx + 3, fy + 4, fw, fh, 9);
    ctx.fill();
    // 액자 걸이줄
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + fw / 2 - 12, fy);
    ctx.lineTo(fx + fw / 2, fy - 11);
    ctx.lineTo(fx + fw / 2 + 12, fy);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(fx + fw / 2, fy - 11, 2.5, 0, Math.PI * 2); ctx.fill();
    // 나무 액자 프레임
    ctx.fillStyle = "#E7C496";
    ctx.lineWidth = 2.6;
    roundRect(ctx, fx, fy, fw, fh, 9);
    ctx.fill(); ctx.stroke();
    // 액자 속 그림 (미니 띵띵이 + 헤벌멍 실루엣)
    ctx.fillStyle = "#FFFDF7";
    roundRect(ctx, fx + 6, fy + 6, fw - 12, fh - 12, 5);
    ctx.fill(); ctx.stroke();
    // 미니 띵띵이
    ctx.fillStyle = SAGE;
    ctx.beginPath(); ctx.ellipse(fx + 22, fy + 31, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(fx + 22, fy + 31, 6, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 미니 헤벌멍
    ctx.fillStyle = DERP_BLUE;
    ctx.beginPath(); ctx.arc(fx + 44, fy + 33, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // 5. 하단 따뜻한 원목 바닥 + 걸레받이 + 러그 + 화분 + 슬리퍼 낙서
    const floorY = H - 126;
    // 걸레받이 몰딩
    ctx.fillStyle = "#E9D2B0";
    ctx.fillRect(0, floorY - 12, W, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, floorY - 12); ctx.lineTo(W, floorY - 12);
    ctx.moveTo(0, floorY); ctx.lineTo(W, floorY);
    ctx.stroke();

    // 원목 바닥
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, H);
    floorGrad.addColorStop(0, "#E8C79B");
    floorGrad.addColorStop(0.5, "#DDB684");
    floorGrad.addColorStop(1, "#CFA46E");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, W, H - floorY);

    // 나무 마루 판자선
    ctx.strokeStyle = "rgba(120, 82, 42, 0.24)";
    ctx.lineWidth = 1.8;
    for (let y = floorY + 24; y < H; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let x = 55; x < W; x += 95) {
      ctx.beginPath(); ctx.moveTo(x, floorY); ctx.lineTo(x, floorY + 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 35, floorY + 24); ctx.lineTo(x - 35, floorY + 50); ctx.stroke();
    }

    // 아늑한 둥근 러그
    ctx.save();
    ctx.fillStyle = "rgba(169, 193, 162, 0.42)";
    ctx.strokeStyle = "rgba(30,30,36,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(W / 2, floorY + 20, 175, 18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 왼쪽 귀여운 선인장/다육 화분
    ctx.save();
    const px = 22, py = floorY - 4;
    ctx.fillStyle = SAGE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(px - 6, py - 24, 6, 13, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(px + 7, py - 27, 6, 14, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#D97B59";
    ctx.beginPath();
    ctx.moveTo(px - 13, py - 14); ctx.lineTo(px + 13, py - 14);
    ctx.lineTo(px + 9, py + 2); ctx.lineTo(px - 9, py + 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 오른쪽 귀여운 털실 공 낙서 (고양이 장난감)
    ctx.save();
    const yx = W - 24, yy = floorY - 8;
    ctx.fillStyle = "#FFADA0";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(yx, yy, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(yx - 3, yy, 7, -0.8, 1.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(yx - 9, yy + 7);
    ctx.quadraticCurveTo(yx - 22, yy + 12, yx - 30, yy + 6);
    ctx.stroke();
    ctx.restore();
  }

  /* ============================================================
     플레이 상자 뒷면 (포근한 나무-아크릴 장난감 상자)
     ============================================================ */
  function drawContainerBack(ctx, box, dangerY, dangerRatio, aimX, showAim, t, shakeX, shakeY) {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 외곽 부드러운 그림자
    ctx.fillStyle = "rgba(30, 30, 36, 0.13)";
    roundRect(ctx, box.left + 7, box.top + 9, box.width, box.height + 12, 18);
    ctx.fill();

    // 상자 내부: 따뜻한 크림~연살구 그라데이션
    const bgGrad = ctx.createLinearGradient(box.left, box.top, box.left, box.bottom);
    bgGrad.addColorStop(0, "rgba(255, 252, 244, 0.94)");
    bgGrad.addColorStop(0.65, "rgba(253, 246, 232, 0.95)");
    bgGrad.addColorStop(1, "rgba(246, 234, 212, 0.96)");
    ctx.fillStyle = bgGrad;
    roundRect(ctx, box.left, box.top, box.width, box.height, 16);
    ctx.fill();

    ctx.save();
    roundRect(ctx, box.left, box.top, box.width, box.height, 16);
    ctx.clip();

    // 은은한 도트 + 스케치 노트 눈금
    ctx.fillStyle = "rgba(182, 162, 132, 0.22)";
    for (let x = box.left + 28; x < box.right; x += 28) {
      for (let y = box.top + 28; y < box.bottom - 16; y += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 상자 바닥 쪽 부드러운 음영 (캐릭터가 안정감 있게 얹혀 보이도록)
    const floorShade = ctx.createLinearGradient(0, box.bottom - 52, 0, box.bottom);
    floorShade.addColorStop(0, "rgba(212, 163, 115, 0.0)");
    floorShade.addColorStop(1, "rgba(196, 148, 98, 0.18)");
    ctx.fillStyle = floorShade;
    ctx.fillRect(box.left, box.bottom - 52, box.width, 52);

    // 좌우 안쪽 깊이감 그림자
    const leftShade = ctx.createLinearGradient(box.left, 0, box.left + 16, 0);
    leftShade.addColorStop(0, "rgba(130, 100, 65, 0.12)");
    leftShade.addColorStop(1, "rgba(130, 100, 65, 0.0)");
    ctx.fillStyle = leftShade;
    ctx.fillRect(box.left, box.top, 16, box.height);

    const rightShade = ctx.createLinearGradient(box.right - 16, 0, box.right, 0);
    rightShade.addColorStop(0, "rgba(130, 100, 65, 0.0)");
    rightShade.addColorStop(1, "rgba(130, 100, 65, 0.12)");
    ctx.fillStyle = rightShade;
    ctx.fillRect(box.right - 16, box.top, 16, box.height);

    // 배경 중앙 하단에 아주 은은한 띵띵이·헤벌멍 낙서 워터마크 (빈 공책 느낌 해소!)
    ctx.save();
    ctx.globalAlpha = 0.085;
    const cx = box.left + box.width * 0.5;
    const cy = box.top + box.height * 0.58;
    ctx.strokeStyle = "#7D6852";
    ctx.fillStyle = "#7D6852";
    ctx.lineWidth = 3;
    // 띵띵이 길쭉 귀 실루엣
    ctx.beginPath();
    ctx.ellipse(cx - 46, cy + 10, 22, 46, -0.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 60, cy - 28); ctx.lineTo(cx - 56, cy - 52); ctx.lineTo(cx - 42, cy - 34);
    ctx.moveTo(cx - 34, cy - 34); ctx.lineTo(cx - 24, cy - 48); ctx.lineTo(cx - 18, cy - 32);
    ctx.stroke();
    // 헤벌멍 둥글 감자 실루엣
    ctx.beginPath();
    ctx.ellipse(cx + 42, cy + 20, 34, 30, 0.05, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 76, cy + 18, 9, 20, 0.25, 0, Math.PI * 2);
    ctx.stroke();
    // 작은 텍스트 스탬프
    ctx.font = "bold 14px 'ComicRelief', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DING & DERP TOY BOX", cx, cy + 82);
    ctx.restore();

    // 위험 구역 상단 붉은 경고빛
    if (dangerRatio > 0) {
      const pulse = 0.14 + 0.18 * Math.abs(Math.sin(t * 7));
      ctx.fillStyle = "rgba(235, 77, 75, " + (pulse * Math.min(1, dangerRatio + 0.35)).toFixed(3) + ")";
      ctx.fillRect(box.left, box.top, box.width, Math.max(0, dangerY - box.top));
    }
    ctx.restore();

    // 조준 가이드 점선 + 하단 조준 점
    if (showAim) {
      ctx.save();
      ctx.setLineDash([6, 7]);
      ctx.strokeStyle = "rgba(30, 30, 36, 0.26)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(aimX, box.top - 10);
      ctx.lineTo(aimX, box.bottom - 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(169, 193, 162, 0.65)";
      ctx.strokeStyle = "rgba(30, 30, 36, 0.35)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(aimX, box.bottom - 10, 4.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 위험선 (점선 + 왼쪽 작은 '위험' 태그)
    ctx.save();
    const isDanger = dangerRatio > 0;
    ctx.setLineDash([9, 6]);
    ctx.lineDashOffset = -t * (isDanger ? 48 : 14);
    ctx.strokeStyle = isDanger ? "#E53935" : "rgba(229, 57, 53, 0.52)";
    ctx.lineWidth = isDanger ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(box.left + 8, dangerY);
    ctx.lineTo(box.right - 8, dangerY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 왼쪽 작은 MAX/위험 태그
    ctx.fillStyle = isDanger ? "#E53935" : "#FFFDF7";
    ctx.strokeStyle = isDanger ? INK : "rgba(229, 57, 53, 0.65)";
    ctx.lineWidth = 1.8;
    roundRect(ctx, box.left + 8, dangerY - 10, 40, 19, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = isDanger ? "#FFFDF7" : "#D64545";
    ctx.font = "bold 10px 'DoHyeon', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("위험선", box.left + 28, dangerY);
    ctx.restore();

    // 위험 카운트다운 뱃지
    if (dangerRatio > 0.05) {
      const secLeft = Math.max(0, Math.ceil((1 - dangerRatio) * 3));
      ctx.save();
      const bx = box.right - 34, by = dangerY;
      ctx.fillStyle = "#E53935";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "bold 16px 'ComicRelief', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(secLeft), bx, by + 1);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ============================================================
     플레이 상자 앞면 (나무 프레임 + 아크릴 광택 + 모서리 장식)
     ============================================================ */
  function drawContainerFront(ctx, box, shakeX, shakeY) {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 앞면 유리 대각선 하이라이트
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    roundRect(ctx, box.left + 6, box.top + 16, 6, box.height - 38, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    roundRect(ctx, box.right - 11, box.top + 26, 4.5, box.height - 52, 2.5);
    ctx.fill();

    // 좌우 얇은 원목 기둥 테두리
    ctx.fillStyle = "#D4A373";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, box.left - 7, box.top - 4, 9, box.height + 6, 4);
    ctx.fill(); ctx.stroke();
    roundRect(ctx, box.right - 2, box.top - 4, 9, box.height + 6, 4);
    ctx.fill(); ctx.stroke();

    // 튼튼한 나무 바닥 받침대 (나뭇결 디테일 포함)
    const woodGrad = ctx.createLinearGradient(0, box.bottom - 2, 0, box.bottom + 16);
    woodGrad.addColorStop(0, "#E0B282");
    woodGrad.addColorStop(1, "#C48E5A");
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    roundRect(ctx, box.left - 11, box.bottom - 2, box.width + 22, 18, 8);
    ctx.fill(); ctx.stroke();

    // 나뭇결 선 & 모서리 리벳
    ctx.strokeStyle = "rgba(96, 62, 30, 0.35)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(box.left + 26, box.bottom + 7); ctx.lineTo(box.left + 120, box.bottom + 7);
    ctx.moveTo(box.left + 160, box.bottom + 10); ctx.lineTo(box.right - 40, box.bottom + 10);
    ctx.stroke();

    ctx.fillStyle = "#FFFDF7";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(box.left + 2, box.bottom + 7, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(box.right - 2, box.bottom + 7, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 상단 입구 나무 캡
    ctx.fillStyle = "#F3D3A8";
    ctx.lineWidth = 2.8;
    roundRect(ctx, box.left - 10, box.top - 11, 15, 11, 4); ctx.fill(); ctx.stroke();
    roundRect(ctx, box.right - 5, box.top - 11, 15, 11, 4); ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  /* ============================================================
     고난도 이동 장애물 (고양이 장난감 범퍼 바)
     ============================================================ */
  function drawObstacle(ctx, obs, t) {
    if (!obs || !obs.active) return;
    ctx.save();
    ctx.translate(obs.x, obs.y);
    const hw = obs.w / 2;
    const hh = obs.h / 2;

    ctx.fillStyle = "rgba(30,30,36,0.16)";
    roundRect(ctx, -hw + 2, -hh + 4, obs.w, obs.h, hh);
    ctx.fill();

    ctx.fillStyle = "#FFD166";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    roundRect(ctx, -hw, -hh, obs.w, obs.h, hh);
    ctx.fill(); ctx.stroke();

    const bellSwing = Math.sin(t * 7) * 2.5;
    ctx.fillStyle = "#E76F51";
    ctx.beginPath(); ctx.arc(bellSwing, 0, hh - 1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFDF7";
    ctx.beginPath(); ctx.arc(bellSwing - 2.5, -2.5, 2.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-hw + 12, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hw - 12, 0, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ============================================================
     먼지 뭉치 (로봇청소기 흡입 대상)
     ============================================================ */
  function drawDustBunny(ctx, d, t) {
    ctx.save();
    ctx.translate(d.x, d.y);
    const bob = Math.sin(t * 6 + d.phase) * 1.5;
    ctx.translate(0, bob);
    ctx.fillStyle = "#9BA0A8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.6;
      const rr = d.r * (i % 2 === 0 ? 1.05 : 0.78);
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FFFDF7";
    ctx.beginPath(); ctx.arc(-2.5, -1, 1.8, 0, Math.PI * 2); ctx.arc(2.5, -1, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-2.5, -1, 0.9, 0, Math.PI * 2); ctx.arc(2.5, -1, 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ============================================================
     상단 드로퍼: 띵띵이가 위에서 빼꼼 내려다보며 긴 국수팔로 캐릭터를 잡고 놓아줌!
     ============================================================ */
  function drawDropper(ctx, x, y, tier, holding, releaseAnim, t) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const sway = Math.sin(t * 3.8) * 3.5;
    // 띵띵이 빼꼼 머리 위치 (HUD 아래 y=98 부근, 좌우로 캐릭터 따라 살짝 이동)
    const headX = Math.max(76, Math.min(374, x + (x < 225 ? 42 : -42)));
    const headY = 110;

    // 1. 길쭉하게 뻗은 띵띵이 국수팔! (어깨 → 아래로 길게 S곡선)
    const shX = headX + (x >= headX ? 8 : -8);
    const shY = headY + 12;
    const gripY = y - 16;
    const c1x = shX + (x - shX) * 0.28 + sway;
    const c1y = shY + 26;
    const c2x = x - (x - shX) * 0.12 - sway * 0.6;
    const c2y = gripY - 22;

    // 굵은 검정 마커 외곽선
    ctx.strokeStyle = INK;
    ctx.lineWidth = 13.5;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x, gripY);
    ctx.stroke();

    // 새하얀 국수팔 본체
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 8.2;
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x, gripY);
    ctx.stroke();

    // 2. 위에서 빼꼼 내려다보는 띵띵이 머리 (1 upright ear + 1 folded ear tip + sage #A9C1A2!)
    ctx.save();
    ctx.translate(headX, headY);
    // 왼쪽 쫑긋 귀
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, -7); ctx.lineTo(-17, -23); ctx.lineTo(-4, -12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(-13, -9); ctx.lineTo(-15, -19); ctx.lineTo(-6, -12);
    ctx.closePath(); ctx.fill();

    // 오른쪽 끝이 접힌 귀
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(4, -12); ctx.lineTo(13, -22); ctx.lineTo(20, -14); ctx.lineTo(15, -6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(6, -12); ctx.lineTo(12, -18); ctx.lineTo(16, -13); ctx.lineTo(13, -8);
    ctx.closePath(); ctx.fill();

    // 길쭉한 고양이 얼굴
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 14, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 띵띵이 특유의 시크 반눈 (떨어뜨릴 캐릭터 쪽을 응시!)
    const lookDx = Math.max(-2.5, Math.min(2.5, (x - headX) * 0.05));
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -1); ctx.lineTo(-3, -1);
    ctx.moveTo(3, -1); ctx.lineTo(10, -1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6.5 + lookDx * 0.6, 1.5, 1.7, 0, Math.PI * 2);
    ctx.arc(6.5 + lookDx * 0.6, 1.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
    // 무표정 일자 입
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3.5, 7); ctx.lineTo(3.5, 7);
    ctx.stroke();
    ctx.restore();

    // 3. 들고 있는 캐릭터 (손보다 먼저 그려서 앞발이 살짝 감싸게)
    const pieceR = TIERS[tier].r;
    if (holding) {
      const dummy = {
        tier, x, y: y + pieceR * 0.45, r: pieceR,
        ang: Math.sin(t * 3.0) * 0.06,
        sx: 1, sy: 1, mood: "idle",
        blink: (Math.sin(t * 1.7) > 0.96),
        phase: 0, actionTimer: 0, shellHide: 0, cheekPuff: 0.3,
        lookX: 0, lookY: 0.4, panic: false, vx: 0, vy: 0
      };
      drawCharacter(ctx, dummy, t, false);
    }

    // 4. 국수팔 끝 앙증맞은 고양이 손 (놓으면 확 벌어짐!)
    const spread = releaseAnim > 0 ? 15 * releaseAnim : 0;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    // 왼쪽 손가락/발바닥
    ctx.beginPath();
    ctx.ellipse(x - 10 - spread * 0.6, gripY + 4, 7.5, 9.5, -0.35 - spread * 0.04, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 오른쪽 손가락/발바닥
    ctx.beginPath();
    ctx.ellipse(x + 10 + spread * 0.6, gripY + 4, 7.5, 9.5, 0.35 + spread * 0.04, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 세이지그린 젤리 패드
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.arc(x - 10 - spread * 0.6, gripY + 5, 2.8, 0, Math.PI * 2);
    ctx.arc(x + 10 + spread * 0.6, gripY + 5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /* ============================================================
     띵띵이 국수팔 당기기 연출 (캐릭터 위에 그려서 확실히 보이게!)
     ============================================================ */
  function drawDingNoodleArm(ctx, from, to, progress) {
    if (!from || !to || progress <= 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist, ny = dy / dist;
    const px = -ny, py = nx;

    // 띵띵이 어깨 부근에서 출발
    const startX = from.x + nx * (from.r * 0.42);
    const startY = from.y - from.r * 0.12 + ny * (from.r * 0.35);
    // 빠르게 쭉 뻗었다가 잡고 당기는 탄성 곡선
    const reach = progress < 0.35 ? (progress / 0.35) : 1.0;
    const endX = startX + (to.x - nx * to.r * 0.48 - startX) * reach;
    const endY = startY + (to.y - ny * to.r * 0.48 - startY) * reach;

    const wave = Math.sin(progress * Math.PI * 2.5) * 16 * (1 - progress * 0.45);
    const c1x = startX + (endX - startX) * 0.33 + px * wave;
    const c1y = startY + (endY - startY) * 0.33 + py * wave;
    const c2x = startX + (endX - startX) * 0.67 - px * wave * 0.7;
    const c2y = startY + (endY - startY) * 0.67 - py * wave * 0.7;

    // 탄성 당김 효과선 (세이지그린)
    ctx.strokeStyle = "rgba(169, 193, 162, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(startX + px * 11, startY + py * 11);
    ctx.lineTo(endX + px * 11, endY + py * 11);
    ctx.moveTo(startX - px * 11, startY - py * 11);
    ctx.lineTo(endX - px * 11, endY - py * 11);
    ctx.stroke();
    ctx.setLineDash([]);

    // 굵은 검정 마커 외곽선 (국수팔)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
    ctx.stroke();

    // 새하얀 국수팔 본체
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
    ctx.stroke();

    // 끝에 꽉 잡은 고양이 앞발 + 세이지그린 젤리!
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(endX, endY, 9.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 발가락 3개 표현
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.arc(endX, endY + 1, 3.6, 0, Math.PI * 2);
    ctx.arc(endX - 3.5, endY - 3, 1.8, 0, Math.PI * 2);
    ctx.arc(endX + 3.5, endY - 3, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // 코믹 효과음 말풍선 ("쓱~!")
    if (progress > 0.25 && progress < 0.88) {
      const mx = (startX + endX) * 0.5;
      const my = (startY + endY) * 0.5 - 18;
      ctx.font = "bold 14px 'DoHyeon', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "#FFFDF7";
      ctx.strokeText("국수팔 쓱~!", mx, my);
      ctx.fillStyle = "#2A9D8F";
      ctx.fillText("국수팔 쓱~!", mx, my);
    }
    ctx.restore();
  }

  /* ============================================================
     공통 헬퍼
     ============================================================ */
  function drawSweat(ctx, x, y, t) {
    const drop = (t * 28) % 10;
    ctx.save();
    ctx.translate(x, y + drop);
    ctx.fillStyle = "#7AD1F7";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(5, 1, 0, 5);
    ctx.quadraticCurveTo(-5, 1, 0, -6);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 메인 캐릭터 드로잉
  function drawCharacter(ctx, p, t, isMini) {
    const tier = TIERS[p.tier];
    const r = p.r || tier.r;
    const breath = isMini ? 0 : Math.sin(t * 3.4 + (p.phase || 0)) * 0.025;
    const sx = (p.sx || 1) + breath;
    const sy = (p.sy || 1) - breath;
    const panicShake = p.panic && !isMini ? Math.sin(t * 38 + (p.phase || 0)) * 1.6 : 0;
    const lw = isMini ? Math.max(1.5, r * 0.11) : Math.max(2.4, Math.min(3.8, r * 0.068));

    ctx.save();
    ctx.translate(p.x + panicShake, p.y);
    ctx.rotate(p.ang || 0);
    ctx.scale(sx, sy);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    switch (p.tier) {
      case 0: drawHamster(ctx, r, lw, p, t, isMini); break;
      case 1: drawTurtle(ctx, r, lw, p, t, isMini); break;
      case 2: drawDerp(ctx, r, lw, p, t, isMini); break;
      case 3: drawDing(ctx, r, lw, p, t, isMini); break;
      case 4: drawVacuum(ctx, r, lw, p, t, isMini); break;
      case 5: drawSnowman(ctx, r, lw, p, t, isMini); break;
    }

    if (p.mood === "merging" && !isMini) {
      ctx.fillStyle = "#FFD166";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      const sp = 0.8 + 0.3 * Math.sin(t * 30);
      ctx.beginPath();
      ctx.arc(r * 0.65, -r * 0.65, 5 * sp, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    if (p.panic && !isMini) {
      drawSweat(ctx, r * 0.62, -r * 0.62, t);
    }

    ctx.restore();
  }

  /* ============================================================
     TIER 0: 볼빵이 (Hamster) - 빵빵 볼주머니 + 둥근 햄스터 귀 + 해바라기씨!
     ============================================================ */
  function drawHamster(ctx, r, lw, p, t, isMini) {
    const puff = isMini ? 0.35 : (p.cheekPuff || 0.25);
    const run = !isMini && p.actionTimer > 0;
    const legSwing = run ? Math.sin(t * 36) * r * 0.16 : 0;

    // 작은 솜털 꼬리
    ctx.fillStyle = "#FFE5D9";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.arc(-r * 0.85, r * 0.35, r * 0.20, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 동그란 햄스터 귀 (양쪽 큼직하게!)
    ctx.fillStyle = "#F7C59F";
    ctx.beginPath();
    ctx.arc(-r * 0.64, -r * 0.66, r * 0.30, 0, Math.PI * 2);
    ctx.arc(r * 0.64, -r * 0.66, r * 0.30, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#FF9E9E";
    ctx.beginPath();
    ctx.arc(-r * 0.64, -r * 0.66, r * 0.16, 0, Math.PI * 2);
    ctx.arc(r * 0.64, -r * 0.66, r * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // 총총 발 2개
    ctx.fillStyle = "#FFCAB8";
    ctx.beginPath();
    ctx.ellipse(-r * 0.42 + legSwing, r * 0.86, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.42 - legSwing, r * 0.86, r * 0.22, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 복숭아빛 햄스터 몸통 (볼이 양옆으로 볼록!)
    const cheekBulge = r * (0.14 + puff * 0.16);
    ctx.fillStyle = "#FFF1E6";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.94);
    ctx.bezierCurveTo(r * 0.78, -r * 0.94, r * 0.96, -r * 0.35, r * 0.96 + cheekBulge, r * 0.16);
    ctx.bezierCurveTo(r * 1.02 + cheekBulge, r * 0.76, r * 0.56, r * 0.94, 0, r * 0.94);
    ctx.bezierCurveTo(-r * 0.56, r * 0.94, -r * 1.02 - cheekBulge, r * 0.76, -r * 0.96 - cheekBulge, r * 0.16);
    ctx.bezierCurveTo(-r * 0.96, -r * 0.35, -r * 0.78, -r * 0.94, 0, -r * 0.94);
    ctx.closePath();
    ctx.fill();

    // 이마 카라멜 무늬 (햄스터 특징!)
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#F4B886";
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.74, r * 0.68, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    // 하얀 배
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.56, r * 0.56, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 외곽선 다시 깔끔하게
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.94);
    ctx.bezierCurveTo(r * 0.78, -r * 0.94, r * 0.96, -r * 0.35, r * 0.96 + cheekBulge, r * 0.16);
    ctx.bezierCurveTo(r * 1.02 + cheekBulge, r * 0.76, r * 0.56, r * 0.94, 0, r * 0.94);
    ctx.bezierCurveTo(-r * 0.56, r * 0.94, -r * 1.02 - cheekBulge, r * 0.76, -r * 0.96 - cheekBulge, r * 0.16);
    ctx.bezierCurveTo(-r * 0.96, -r * 0.35, -r * 0.78, -r * 0.94, 0, -r * 0.94);
    ctx.closePath();
    ctx.stroke();

    // 빵빵 홍조 볼!
    ctx.fillStyle = "rgba(255, 134, 128, 0.72)";
    const br = r * (0.24 + puff * 0.09);
    ctx.beginPath();
    ctx.ellipse(-r * 0.60, r * 0.22, br, br * 0.78, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.60, r * 0.22, br, br * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // 햄스터 수염
    if (!isMini) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.55;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.08); ctx.lineTo(-r * 1.06, r * 0.02);
      ctx.moveTo(-r * 0.78, r * 0.24); ctx.lineTo(-r * 1.05, r * 0.28);
      ctx.moveTo(r * 0.78, r * 0.08); ctx.lineTo(r * 1.06, r * 0.02);
      ctx.moveTo(r * 0.78, r * 0.24); ctx.lineTo(r * 1.05, r * 0.28);
      ctx.stroke();
    }

    // 초롱초롱 눈
    const lx = (p.lookX || 0) * r * 0.07;
    const ly = (p.lookY || 0) * r * 0.05;
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.75;
    if (p.blink) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.14); ctx.lineTo(-r * 0.20, -r * 0.14);
      ctx.moveTo(r * 0.20, -r * 0.14); ctx.lineTo(r * 0.44, -r * 0.14);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-r * 0.32 + lx, -r * 0.15 + ly, r * 0.13, 0, Math.PI * 2);
      ctx.arc(r * 0.32 + lx, -r * 0.15 + ly, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-r * 0.36 + lx, -r * 0.19 + ly, r * 0.05, 0, Math.PI * 2);
      ctx.arc(r * 0.28 + lx, -r * 0.19 + ly, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 분홍 코 & 앙증맞은 w 입
    ctx.fillStyle = "#FF7E8A";
    ctx.beginPath();
    ctx.arc(0, r * 0.02, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * 0.14);
    ctx.quadraticCurveTo(-r * 0.08, r * 0.25, 0, r * 0.14);
    ctx.quadraticCurveTo(r * 0.08, r * 0.25, r * 0.16, r * 0.14);
    ctx.stroke();

    // 달릴 때 작은 해바라기씨 쥐고 있기!
    if (run) {
      ctx.fillStyle = "#4A4A55";
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.55;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.50, r * 0.13, r * 0.20, 0.2, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.36); ctx.lineTo(0, r * 0.62);
      ctx.stroke();
    }
  }

  /* ============================================================
     TIER 1: 느긋이 (Turtle) - 뚜렷한 육각 등껍질 + 쏙 내민 거북이 머리 & 네 다리!
     ============================================================ */
  function drawTurtle(ctx, r, lw, p, t, isMini) {
    const hiding = !isMini && p.shellHide > 0;
    const peekOut = hiding ? 0.22 : 1.0;

    // 1. 4개의 통통 거북이 다리 (등껍질 밖으로 쏙!)
    if (!hiding) {
      const waddle = isMini ? 0 : Math.sin(t * 2.5 + (p.phase || 0)) * r * 0.05;
      ctx.fillStyle = "#D4E8C2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.9;
      // 앞다리 2개 + 뒷다리 2개
      ctx.beginPath();
      ctx.ellipse(-r * 0.72, r * 0.52 + waddle, r * 0.24, r * 0.18, -0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(r * 0.72, r * 0.52 - waddle, r * 0.24, r * 0.18, 0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.80, -r * 0.12 - waddle, r * 0.20, r * 0.16, 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // 작은 꼬리
      ctx.beginPath();
      ctx.moveTo(-r * 0.88, r * 0.22);
      ctx.lineTo(-r * 1.10, r * 0.28);
      ctx.lineTo(-r * 0.86, r * 0.36);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 2. 거북이 돔형 등껍질 (라벤더 보라 + 크림 테두리 + 육각 무늬!)
    // 등껍질 테두리(림)
    ctx.fillStyle = "#FFF4DB";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(-r * 0.06, r * 0.12, r * 0.92, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 볼록 솟은 메인 껍질
    ctx.fillStyle = "#C8B6E2";
    ctx.beginPath();
    ctx.ellipse(-r * 0.08, r * 0.04, r * 0.80, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 육각형 거북이 등껍질 패턴!
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-r * 0.08, r * 0.04, r * 0.78, r * 0.66, 0, 0, Math.PI * 2);
    ctx.clip();

    // 껍질 하단 그림자
    ctx.fillStyle = "rgba(116, 86, 166, 0.22)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.08, r * 0.38, r * 0.82, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // 중앙 육각판
    ctx.fillStyle = "#AE96D4";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.68;
    const hx = -r * 0.08, hy = r * 0.02, hr = r * 0.34;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const px = hx + Math.cos(a) * hr;
      const py = hy + Math.sin(a) * hr * 0.88;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 바깥쪽으로 뻗는 껍질 분할선
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(hx + Math.cos(a) * hr, hy + Math.sin(a) * hr * 0.88);
      ctx.lineTo(hx + Math.cos(a) * r * 0.9, hy + Math.sin(a) * r * 0.82);
      ctx.stroke();
    }
    // 껍질 광택
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.30, r * 0.20, r * 0.11, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. 거북이 머리 (오른쪽 위로 쏙 내민 귀여운 연두색 머리!)
    const headX = r * (0.42 + 0.34 * peekOut);
    const headY = -r * (0.28 + 0.18 * peekOut);
    const headR = r * (hiding ? 0.28 : 0.40);

    // 목
    if (!hiding) {
      ctx.fillStyle = "#D4E8C2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.ellipse(r * 0.46, -r * 0.18, r * 0.22, r * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // 머리 본체
    ctx.fillStyle = "#D4E8C2";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(headX, headY, headR * 1.06, headR * 0.92, -0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 느긋한 반눈 + 미소
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = lw * 0.72;
    if (hiding) {
      // 등껍질에 숨어서 빼꼼!
      ctx.beginPath();
      ctx.arc(headX - headR * 0.15, headY, headR * 0.14, 0, Math.PI * 2);
      ctx.arc(headX + headR * 0.30, headY, headR * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 느긋~ 반쯤 감긴 눈
      ctx.beginPath();
      ctx.moveTo(headX - headR * 0.42, headY - headR * 0.10);
      ctx.lineTo(headX - headR * 0.04, headY - headR * 0.10);
      ctx.moveTo(headX + headR * 0.12, headY - headR * 0.10);
      ctx.lineTo(headX + headR * 0.50, headY - headR * 0.10);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(headX - headR * 0.22, headY + headR * 0.02, headR * 0.11, 0, Math.PI * 2);
      ctx.arc(headX + headR * 0.30, headY + headR * 0.02, headR * 0.11, 0, Math.PI * 2);
      ctx.fill();
      // 순한 미소
      ctx.beginPath();
      ctx.arc(headX + headR * 0.06, headY + headR * 0.22, headR * 0.20, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 작은 볼터치
      ctx.fillStyle = "rgba(255, 160, 150, 0.55)";
      ctx.beginPath();
      ctx.arc(headX - headR * 0.35, headY + headR * 0.22, headR * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ============================================================
     TIER 2: 헤벌멍 (Derp) - 통통 감자 강아지!
     1 긴 처진 귀 + 1 말린 귀 + 네모 뻐드렁니 1개 + 하늘색(#ACD4EE) 배
     ============================================================ */
  function drawDerp(ctx, r, lw, p, t, isMini) {
    const earFlap = isMini ? 0 : Math.sin(t * 6.5 + (p.phase || 0)) * 0.18 + (p.vx || 0) * 0.002;
    const nudge = !isMini && p.actionTimer > 0;
    const tailWag = isMini ? 0 : Math.sin(t * 15 + (p.phase || 0)) * 0.25;

    // 1. 짧고 통통한 꼬리 (뒤쪽 흔들흔들)
    ctx.save();
    ctx.translate(-r * 0.90, r * 0.22);
    ctx.rotate(-0.35 + tailWag);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.88;
    ctx.beginPath();
    ctx.ellipse(-r * 0.14, 0, r * 0.20, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 2. 왼쪽 말린/접힌 짧은 귀 (curled ear)
    ctx.save();
    ctx.translate(-r * 0.64, -r * 0.66);
    ctx.rotate(-0.35 - earFlap * 0.4);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.24, r * 0.18, -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 말린 안쪽 선
    ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    ctx.arc(r * 0.02, 0, r * 0.10, 0.2, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    // 3. 짧은 감자 다리 2개
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.92;
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, r * 0.88, r * 0.20, r * 0.15, 0.1, 0, Math.PI * 2);
    ctx.ellipse(r * 0.42, r * 0.88, r * 0.20, r * 0.15, -0.1, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 4. 통통 감자 강아지 몸통 (아래가 더 푸짐한 감자 실루엣!)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.bezierCurveTo(r * 0.68, -r * 0.92, r * 0.98, -r * 0.42, r * 1.02, r * 0.18);
    ctx.bezierCurveTo(r * 1.06, r * 0.76, r * 0.64, r * 0.96, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 0.64, r * 0.96, -r * 1.06, r * 0.76, -r * 1.02, r * 0.18);
    ctx.bezierCurveTo(-r * 0.98, -r * 0.42, -r * 0.68, -r * 0.92, 0, -r * 0.92);
    ctx.closePath();
    ctx.fill();

    // 내부 셰이딩 + 시그니처 하늘색(#ACD4EE) 통통 배!
    ctx.save();
    ctx.clip();
    // 우하단 연한 그림자
    ctx.fillStyle = "rgba(172, 212, 238, 0.22)";
    ctx.beginPath();
    ctx.arc(r * 0.28, r * 0.28, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    // 시그니처 하늘색 #ACD4EE 배 패치 (크고 또렷하게!)
    ctx.fillStyle = DERP_BLUE;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.56, r * 0.60, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 외곽선 마감
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.92);
    ctx.bezierCurveTo(r * 0.68, -r * 0.92, r * 0.98, -r * 0.42, r * 1.02, r * 0.18);
    ctx.bezierCurveTo(r * 1.06, r * 0.76, r * 0.64, r * 0.96, 0, r * 0.96);
    ctx.bezierCurveTo(-r * 0.64, r * 0.96, -r * 1.06, r * 0.76, -r * 1.02, r * 0.18);
    ctx.bezierCurveTo(-r * 0.98, -r * 0.42, -r * 0.68, -r * 0.92, 0, -r * 0.92);
    ctx.closePath();
    ctx.stroke();

    // 5. 오른쪽 길~게 처진 귀 (long floppy ear - 실루엣 바깥으로 축!)
    ctx.save();
    ctx.translate(r * 0.78, -r * 0.44);
    ctx.rotate(0.24 + earFlap);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.34, r * 0.24, r * 0.48, -0.08, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 통통 짧은 앞발 (배 옆에 콕!)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.ellipse(-r * 0.56, r * 0.38, r * 0.16, r * 0.12, 0.4, 0, Math.PI * 2);
    ctx.ellipse(r * 0.56, r * 0.38, r * 0.16, r * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 6. 헤벌쭉 멍~한 두 눈 (살짝 짝눈 느낌으로 개성 UP!)
    const lx = (p.lookX || 0) * r * 0.08;
    const ly = (p.lookY || 0) * r * 0.06;
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.82;
    ctx.beginPath();
    ctx.arc(-r * 0.27, -r * 0.24, r * 0.21, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.25, -r * 0.26, r * 0.23, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    if (p.blink) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.40, -r * 0.24); ctx.lineTo(-r * 0.14, -r * 0.24);
      ctx.moveTo(r * 0.10, -r * 0.26); ctx.lineTo(r * 0.40, -r * 0.26);
      ctx.stroke();
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-r * 0.25 + lx, -r * 0.24 + ly, r * 0.085, 0, Math.PI * 2);
      ctx.arc(r * 0.23 + lx, -r * 0.22 + ly, r * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-r * 0.28 + lx, -r * 0.28 + ly, r * 0.032, 0, Math.PI * 2);
      ctx.arc(r * 0.20 + lx, -r * 0.26 + ly, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }

    // 동그란 까만 강아지 코
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.02, r * 0.13, r * 0.095, 0, 0, Math.PI * 2);
    ctx.fill();

    // 헤벌쭉 입 + 시그니처 네모 뻐드렁니 1개!
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.arc(0, r * 0.05, r * 0.28, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();

    // 네모 뻐드렁니 (뚜렷하게!)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.72;
    roundRect(ctx, r * 0.02, r * 0.22, r * 0.19, r * 0.22, 2.5);
    ctx.fill(); ctx.stroke();

    // 톡 밀거나 신날 때 핑크 혀 낼름!
    if (nudge || p.panic) {
      ctx.fillStyle = "#FF8FA3";
      ctx.beginPath();
      ctx.ellipse(-r * 0.13, r * 0.34, r * 0.11, r * 0.14, 0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }

  /* ============================================================
     TIER 3: 띵띵이 (Ding) - 초-길쭉 하얀 고양이!
     물리 원(r) 바깥으로 길쭉한 몸통 + 1 쫑긋귀/1 접힌귀 +
     세이지그린(#A9C1A2) 귓속 & 꼬리끝 + 무릎까지 내려오는 긴 국수팔!
     ============================================================ */
  function drawDing(ctx, r, lw, p, t, isMini) {
    ctx.save();
    if (isMini) {
      // 미니 아이콘(NEXT / 체인 바) 안에서도 길쭉 실루엣이 안 잘리게 살짝 축소
      ctx.scale(0.80, 0.80);
    }

    const sway = isMini ? 0 : Math.sin(t * 4.4 + (p.phase || 0)) * r * 0.12;
    const tailWave = isMini ? 0 : Math.sin(t * 3.6 + (p.phase || 0)) * 0.22;
    const pulling = !isMini && p.actionTimer > 0;

    // 0. 물리 영역을 부드럽게 감싸는 은은한 세이지 파스텔 후광 (겹침 시 가독성 UP)
    if (!isMini) {
      ctx.fillStyle = "rgba(169, 193, 162, 0.16)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. 길쭉하게 말린 고양이 꼬리 + 세이지그린(#A9C1A2) 꼬리 끝!
    ctx.save();
    ctx.translate(r * 0.36, r * 0.62);
    ctx.rotate(tailWave);
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(4, r * 0.22);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.56, r * 0.08, r * 0.72, -r * 0.42, r * 0.46, -r * 0.62);
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = Math.max(2.2, r * 0.13);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.56, r * 0.08, r * 0.72, -r * 0.42, r * 0.46, -r * 0.62);
    ctx.stroke();
    // 세이지그린 꼬리 끝!
    ctx.fillStyle = SAGE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.75;
    ctx.beginPath();
    ctx.arc(r * 0.46, -r * 0.62, r * 0.13, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // 2. 길쭉한 하얀 고양이 다리 2개
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    roundRect(ctx, -r * 0.32, r * 0.72, r * 0.22, r * 0.40, r * 0.11);
    ctx.fill(); ctx.stroke();
    roundRect(ctx, r * 0.10, r * 0.72, r * 0.22, r * 0.40, r * 0.11);
    ctx.fill(); ctx.stroke();

    // 3. 왼쪽 쫑긋 선 귀 (upright ear) + 오른쪽 끝이 접힌 귀 (folded ear tip)
    // 왼쪽 쫑긋 귀
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.88);
    ctx.lineTo(-r * 0.48, -r * 1.44);
    ctx.lineTo(-r * 0.10, -r * 1.04);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 왼쪽 세이지그린(#A9C1A2) 귓속!
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(-r * 0.37, -r * 0.96);
    ctx.lineTo(-r * 0.42, -r * 1.30);
    ctx.lineTo(-r * 0.16, -r * 1.04);
    ctx.closePath();
    ctx.fill();

    // 오른쪽 끝이 접힌 귀 (folded ear tip!)
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(r * 0.10, -r * 1.04);
    ctx.lineTo(r * 0.38, -r * 1.38);
    ctx.lineTo(r * 0.58, -r * 1.12);
    ctx.lineTo(r * 0.42, -r * 0.86);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 접힌 귀 끝 꺾임 선
    ctx.lineWidth = lw * 0.75;
    ctx.beginPath();
    ctx.moveTo(r * 0.38, -r * 1.38);
    ctx.lineTo(r * 0.35, -r * 1.12);
    ctx.lineTo(r * 0.58, -r * 1.12);
    ctx.stroke();
    // 오른쪽 세이지그린(#A9C1A2) 귓속!
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(r * 0.16, -r * 1.02);
    ctx.lineTo(r * 0.34, -r * 1.24);
    ctx.lineTo(r * 0.44, -r * 1.04);
    ctx.lineTo(r * 0.36, -r * 0.92);
    ctx.closePath();
    ctx.fill();

    // 4. 초-길쭉한 하얀 고양이 몸통 (ultra-lanky body extending out of the circle!)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.08);
    // 머리 → 좁고 길쭉한 허리 → 엉덩이
    ctx.bezierCurveTo(r * 0.52, -r * 1.08, r * 0.56, -r * 0.62, r * 0.46, -r * 0.25);
    ctx.bezierCurveTo(r * 0.44, r * 0.18, r * 0.52, r * 0.68, r * 0.44, r * 0.86);
    ctx.bezierCurveTo(r * 0.36, r * 0.98, -r * 0.36, r * 0.98, -r * 0.44, r * 0.86);
    ctx.bezierCurveTo(-r * 0.52, r * 0.68, -r * 0.44, r * 0.18, -r * 0.46, -r * 0.25);
    ctx.bezierCurveTo(-r * 0.56, -r * 0.62, -r * 0.52, -r * 1.08, 0, -r * 1.08);
    ctx.closePath();
    ctx.fill();

    // 은은한 세이지 톤 셀 셰이딩
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "rgba(169, 193, 162, 0.20)";
    ctx.beginPath();
    ctx.ellipse(r * 0.26, r * 0.12, r * 0.38, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 길쭉 몸통 외곽선 마감
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.08);
    ctx.bezierCurveTo(r * 0.52, -r * 1.08, r * 0.56, -r * 0.62, r * 0.46, -r * 0.25);
    ctx.bezierCurveTo(r * 0.44, r * 0.18, r * 0.52, r * 0.68, r * 0.44, r * 0.86);
    ctx.bezierCurveTo(r * 0.36, r * 0.98, -r * 0.36, r * 0.98, -r * 0.44, r * 0.86);
    ctx.bezierCurveTo(-r * 0.52, r * 0.68, -r * 0.44, r * 0.18, -r * 0.46, -r * 0.25);
    ctx.bezierCurveTo(-r * 0.56, -r * 0.62, -r * 0.52, -r * 1.08, 0, -r * 1.08);
    ctx.closePath();
    ctx.stroke();

    // 5. 무릎까지 길~게 늘어진 양쪽 국수팔 (knee-length noodle arms!)
    const armOuterW = Math.max(5.5, r * 0.23);
    const armInnerW = Math.max(2.8, r * 0.13);

    // 왼쪽 긴 국수팔 (어깨 y=-0.26r → 무릎 아래 y=+0.88r 까지 길게!)
    const lEndX = -r * 0.72 + sway;
    const lEndY = r * 0.86;
    ctx.strokeStyle = INK;
    ctx.lineWidth = armOuterW;
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.26);
    ctx.bezierCurveTo(-r * 0.84, r * 0.08, -r * 0.86 + sway, r * 0.52, lEndX, lEndY);
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = armInnerW;
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.26);
    ctx.bezierCurveTo(-r * 0.84, r * 0.08, -r * 0.86 + sway, r * 0.52, lEndX, lEndY);
    ctx.stroke();
    // 왼쪽 고양이 발바닥 + 세이지 젤리
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath(); ctx.arc(lEndX, lEndY, r * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath(); ctx.arc(lEndX, lEndY, r * 0.045, 0, Math.PI * 2); ctx.fill();

    // 오른쪽 긴 국수팔 (당길 때는 살짝 바깥으로 뻗음!)
    const rEndX = r * (pulling ? 0.94 : 0.72) - sway;
    const rEndY = r * (pulling ? 0.42 : 0.86);
    ctx.strokeStyle = INK;
    ctx.lineWidth = armOuterW;
    ctx.beginPath();
    ctx.moveTo(r * 0.44, -r * 0.26);
    ctx.bezierCurveTo(r * 0.84, r * 0.08, r * 0.86 - sway, r * 0.48, rEndX, rEndY);
    ctx.stroke();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = armInnerW;
    ctx.beginPath();
    ctx.moveTo(r * 0.44, -r * 0.26);
    ctx.bezierCurveTo(r * 0.84, r * 0.08, r * 0.86 - sway, r * 0.48, rEndX, rEndY);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath(); ctx.arc(rEndX, rEndY, r * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath(); ctx.arc(rEndX, rEndY, r * 0.045, 0, Math.PI * 2); ctx.fill();

    // 6. 띵띵이 시그니처 시크·무표정 얼굴 (머리 위쪽 y = -0.68r)
    const fy = -r * 0.66;
    const lx = (p.lookX || 0) * r * 0.05;
    const ly = (p.lookY || 0) * r * 0.04;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = lw * 0.82;

    if (p.panic) {
      // 패닉 시 동그란 눈
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-r * 0.20, fy, r * 0.11, 0, Math.PI * 2);
      ctx.arc(r * 0.20, fy, r * 0.11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-r * 0.20, fy, r * 0.045, 0, Math.PI * 2);
      ctx.arc(r * 0.20, fy, r * 0.045, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.blink) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.30, fy); ctx.lineTo(-r * 0.10, fy);
      ctx.moveTo(r * 0.10, fy); ctx.lineTo(r * 0.30, fy);
      ctx.stroke();
    } else {
      // 일자 눈꺼풀 + 점 눈동자 (시크 반눈)
      ctx.beginPath();
      ctx.moveTo(-r * 0.31, fy - r * 0.04); ctx.lineTo(-r * 0.09, fy - r * 0.04);
      ctx.moveTo(r * 0.09, fy - r * 0.04); ctx.lineTo(r * 0.31, fy - r * 0.04);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.20 + lx, fy + r * 0.02 + ly, r * 0.055, 0, Math.PI * 2);
      ctx.arc(r * 0.20 + lx, fy + r * 0.02 + ly, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }

    // 작은 고양이 코 & 시크 일자 입
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, fy + r * 0.10, r * 0.036, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = lw * 0.72;
    ctx.beginPath();
    ctx.moveTo(-r * 0.11, fy + r * 0.21);
    ctx.lineTo(r * 0.11, fy + r * 0.21);
    ctx.stroke();

    // 고양이 수염
    if (!isMini) {
      ctx.lineWidth = lw * 0.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, fy + r * 0.08); ctx.lineTo(-r * 0.56, fy + r * 0.04);
      ctx.moveTo(-r * 0.38, fy + r * 0.18); ctx.lineTo(-r * 0.56, fy + r * 0.20);
      ctx.moveTo(r * 0.38, fy + r * 0.08); ctx.lineTo(r * 0.56, fy + r * 0.04);
      ctx.moveTo(r * 0.38, fy + r * 0.18); ctx.lineTo(r * 0.56, fy + r * 0.20);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ============================================================
     TIER 4: 로봇청소기 (Roomba) - 민트 LED 링 + 회전 사이드 브러시 + 디지털 표정!
     ============================================================ */
  function drawVacuum(ctx, r, lw, p, t, isMini) {
    const spin = isMini ? 0 : t * 9;

    // 양옆 회전 사이드 브러시 (실루엣 바깥으로!)
    if (!isMini) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.65;
      for (const side of [-1, 1]) {
        const bx = side * r * 0.88;
        const by = r * 0.42;
        for (let i = 0; i < 3; i++) {
          const a = spin * side + (i * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a) * r * 0.26, by + Math.sin(a) * r * 0.26);
          ctx.stroke();
        }
      }
    }

    // 본체 (다크 슬레이트)
    ctx.fillStyle = "#3A3F4B";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 상단 밝은 화이트-실버 커버
    ctx.fillStyle = "#F4F7FA";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 빛나는 민트 LED 링
    ctx.strokeStyle = "#4ECDC4";
    ctx.lineWidth = Math.max(2.5, r * 0.11);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
    ctx.stroke();

    // 중앙 디지털 스크린
    ctx.fillStyle = "#232833";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.72;
    roundRect(ctx, -r * 0.42, -r * 0.20, r * 0.84, r * 0.44, r * 0.20);
    ctx.fill(); ctx.stroke();

    // 디지털 눈 표정 (^ ^ / > <)
    ctx.strokeStyle = "#6EF3E8";
    ctx.lineWidth = Math.max(2, lw * 0.82);
    if (p.panic) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, -r * 0.06); ctx.lineTo(-r * 0.12, r * 0.02); ctx.lineTo(-r * 0.24, r * 0.10);
      ctx.moveTo(r * 0.24, -r * 0.06); ctx.lineTo(r * 0.12, r * 0.02); ctx.lineTo(r * 0.24, r * 0.10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-r * 0.17, r * 0.04, r * 0.09, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.17, r * 0.04, r * 0.09, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // 상단 노란 전원 버튼
    ctx.fillStyle = "#FFD166";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.arc(0, -r * 0.40, r * 0.11, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  /* ============================================================
     TIER 5: 2단 합체 눈사람 (Snowman)
     아래 단: 통통 헤벌멍 눈몸통 (처진귀 + 하늘색 배 + 뻐드렁니)
     가운데: 코랄-세이지 줄무늬 목도리
     위 단: 띵띵이 눈머리 (쫑긋귀+접힌귀 + 세이지 귓속 + 당근코 + 국수 나뭇가지 팔!)
     ============================================================ */
  function drawSnowman(ctx, r, lw, p, t, isMini) {
    ctx.save();
    if (isMini) {
      ctx.scale(0.76, 0.76);
    }

    const botY = r * 0.34;
    const botRx = r * 0.80;
    const botRy = r * 0.66;
    const topY = -r * 0.56;
    const topRx = r * 0.54;
    const topRy = r * 0.50;
    const armWave = isMini ? 0 : Math.sin(t * 4.2 + (p.phase || 0)) * 0.14;

    // 1. 띵띵이 국수 나뭇가지 팔 (2단 눈사람 양옆으로 길쭉하게!)
    ctx.save();
    ctx.strokeStyle = "#6F4E37";
    ctx.lineWidth = Math.max(3, lw * 1.15);
    // 왼쪽 나뭇가지 국수팔
    ctx.beginPath();
    ctx.moveTo(-topRx * 0.88, topY + r * 0.16);
    ctx.quadraticCurveTo(-r * 0.92, topY + r * 0.02 - armWave * 40, -r * 1.12, topY - r * 0.16 - armWave * 50);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, lw * 0.75);
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, topY - r * 0.08 - armWave * 42);
    ctx.lineTo(-r * 1.16, topY - r * 0.02 - armWave * 45);
    ctx.stroke();
    // 오른쪽 나뭇가지 국수팔
    ctx.lineWidth = Math.max(3, lw * 1.15);
    ctx.beginPath();
    ctx.moveTo(topRx * 0.88, topY + r * 0.16);
    ctx.quadraticCurveTo(r * 0.92, topY + r * 0.02 + armWave * 40, r * 1.12, topY - r * 0.16 + armWave * 50);
    ctx.stroke();
    ctx.lineWidth = Math.max(2, lw * 0.75);
    ctx.beginPath();
    ctx.moveTo(r * 1.02, topY - r * 0.08 + armWave * 42);
    ctx.lineTo(r * 1.16, topY - r * 0.02 + armWave * 45);
    ctx.stroke();
    ctx.restore();

    // 2. [아래 단] 헤벌멍 눈몸통!
    // 헤벌멍 왼쪽 말린 눈귀
    ctx.fillStyle = "#F0F9FF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(-botRx * 0.84, botY - botRy * 0.52, r * 0.18, r * 0.13, -0.4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 헤벌멍 눈몸통 본체
    const snowGradBot = ctx.createRadialGradient(-botRx * 0.25, botY - botRy * 0.25, r * 0.1, 0, botY, botRx * 1.1);
    snowGradBot.addColorStop(0, "#FFFFFF");
    snowGradBot.addColorStop(0.7, "#EEF8FF");
    snowGradBot.addColorStop(1, "#D6EEFC");
    ctx.fillStyle = snowGradBot;
    ctx.beginPath();
    ctx.ellipse(0, botY, botRx, botRy, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 헤벌멍 하늘색(#ACD4EE) 배 패치
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, botY, botRx - 1, botRy - 1, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = DERP_BLUE;
    ctx.beginPath();
    ctx.ellipse(0, botY + botRy * 0.54, botRx * 0.58, botRy * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 헤벌멍 오른쪽 길쭉 처진 눈귀
    ctx.fillStyle = "#F0F9FF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(botRx * 0.92, botY - botRy * 0.08, r * 0.18, r * 0.36, 0.22, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 헤벌멍 얼굴 (아래 단 눈몸통 위!)
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = lw * 0.78;
    ctx.beginPath();
    ctx.arc(-r * 0.20, botY - r * 0.08, r * 0.15, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.19, botY - r * 0.09, r * 0.16, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-r * 0.19, botY - r * 0.08, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.18, botY - r * 0.08, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    // 코
    ctx.beginPath();
    ctx.ellipse(0, botY + r * 0.08, r * 0.09, r * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    // 입 + 네모 뻐드렁니 1개!
    ctx.beginPath();
    ctx.arc(0, botY + r * 0.14, r * 0.20, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.lineWidth = lw * 0.68;
    roundRect(ctx, r * 0.01, botY + r * 0.26, r * 0.14, r * 0.16, 2);
    ctx.fill(); ctx.stroke();

    // 3. [위 단] 띵띵이 눈머리!
    // 띵띵이 쫑긋 귀 (왼쪽) + 접힌 귀 (오른쪽) + 세이지그린(#A9C1A2) 귓속!
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    // 왼쪽 쫑긋 귀
    ctx.beginPath();
    ctx.moveTo(-topRx * 0.72, topY - topRy * 0.56);
    ctx.lineTo(-topRx * 0.86, topY - topRy * 1.44);
    ctx.lineTo(-topRx * 0.18, topY - topRy * 0.86);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(-topRx * 0.64, topY - topRy * 0.68);
    ctx.lineTo(-topRx * 0.74, topY - topRy * 1.24);
    ctx.lineTo(-topRx * 0.28, topY - topRy * 0.86);
    ctx.closePath();
    ctx.fill();

    // 오른쪽 끝이 접힌 귀
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(topRx * 0.18, topY - topRy * 0.86);
    ctx.lineTo(topRx * 0.66, topY - topRy * 1.38);
    ctx.lineTo(topRx * 0.96, topY - topRy * 0.94);
    ctx.lineTo(topRx * 0.72, topY - topRy * 0.56);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.moveTo(topRx * 0.28, topY - topRy * 0.84);
    ctx.lineTo(topRx * 0.60, topY - topRy * 1.18);
    ctx.lineTo(topRx * 0.78, topY - topRy * 0.90);
    ctx.lineTo(topRx * 0.62, topY - topRy * 0.68);
    ctx.closePath();
    ctx.fill();

    // 띵띵이 위 단 눈머리 본체
    const snowGradTop = ctx.createRadialGradient(-topRx * 0.22, topY - topRy * 0.22, r * 0.06, 0, topY, topRx * 1.15);
    snowGradTop.addColorStop(0, "#FFFFFF");
    snowGradTop.addColorStop(0.75, "#F0F9FF");
    snowGradTop.addColorStop(1, "#D8EFFC");
    ctx.fillStyle = snowGradTop;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(0, topY, topRx, topRy, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 띵띵이 시크 반눈
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.30, topY - r * 0.08); ctx.lineTo(-r * 0.09, topY - r * 0.08);
    ctx.moveTo(r * 0.09, topY - r * 0.08); ctx.lineTo(r * 0.30, topY - r * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.19, topY - r * 0.03, r * 0.048, 0, Math.PI * 2);
    ctx.arc(r * 0.19, topY - r * 0.03, r * 0.048, 0, Math.PI * 2);
    ctx.fill();

    // 당근 코!
    ctx.fillStyle = "#FF8C42";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, topY + r * 0.04);
    ctx.lineTo(r * 0.28, topY + r * 0.11);
    ctx.lineTo(0, topY + r * 0.17);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // 4. [연결부 목도리] 두 눈몸통 사이를 감싸는 줄무늬 목도리!
    const scarfY = -r * 0.15;
    ctx.fillStyle = "#E76F51";
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.88;
    roundRect(ctx, -r * 0.56, scarfY - r * 0.09, r * 1.12, r * 0.21, r * 0.09);
    ctx.fill(); ctx.stroke();
    // 목도리 세이지그린 줄무늬
    ctx.fillStyle = SAGE;
    ctx.fillRect(-r * 0.30, scarfY - r * 0.075, r * 0.14, r * 0.18);
    ctx.fillRect(r * 0.10, scarfY - r * 0.075, r * 0.14, r * 0.18);
    // 목도리 끝자락
    ctx.fillStyle = "#E76F51";
    roundRect(ctx, r * 0.26, scarfY + r * 0.06, r * 0.18, r * 0.32, r * 0.06);
    ctx.fill(); ctx.stroke();

    // 반짝 눈 결정 포인트 (미니 제외)
    if (!isMini) {
      const tw = 0.7 + 0.3 * Math.sin(t * 5);
      ctx.strokeStyle = "#7AD1F7";
      ctx.lineWidth = 2;
      for (const [sx, sy] of [[-r * 0.85, -r * 0.75], [r * 0.88, -r * 0.60], [r * 0.78, r * 0.68]]) {
        const s = 5 * tw;
        ctx.beginPath();
        ctx.moveTo(sx - s, sy); ctx.lineTo(sx + s, sy);
        ctx.moveTo(sx, sy - s); ctx.lineTo(sx, sy + s);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  window.DDChars = {
    INK,
    PAPER,
    TIERS,
    roundRect,
    drawBackground,
    drawContainerBack,
    drawContainerFront,
    drawObstacle,
    drawDustBunny,
    drawDropper,
    drawDingNoodleArm,
    drawCharacter,
  };
})();
