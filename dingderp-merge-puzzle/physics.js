/* ============================================================
   띵띵이·헤벌멍 합치기 퍼즐 - 물리 & 캐릭터 행동 엔진 (physics.js)
   ------------------------------------------------------------
   외부 라이브러리 없는 완전 오프라인 2D 원형 물리 엔진.
   서브스텝(6회)으로 안정적인 쌓기·구르기·합체·장애물 충돌을 처리하며,
   6종 캐릭터 각각의 개성 행동과 합체 직전 코믹 상호작용을 실행합니다.
   ============================================================ */
(function () {
  const TIERS = window.DDChars.TIERS;
  const GRAVITY = 960;
  const SUBSTEPS = 6;

  let nextId = 1;

  function createWorld(box) {
    return {
      box,
      pieces: [],
      merges: [],       // 합체 직전 상호작용 중인 쌍
      dusts: [],        // 로봇청소기가 빨아들이는 먼지 뭉치
      particles: [],    // 합체 팝·반짝이·눈송이 파티클
      rings: [],        // 코믹 팝 링
      popups: [],       // 점수·콤보·대사 팝업
      noodlePulls: [],  // 띵띵이 국수팔 당기기 연출
      obstacle: { active: false, x: box.left + box.width / 2, y: box.top + 145, w: 86, h: 16, dir: 1, speed: 78 },
      combo: 0,
      comboTimer: 0,
      shakeMag: 0,
      dustSpawnTimer: 3.0,
      time: 0,
      // 콜백
      onMerge: null,
      onDustVacuum: null,
    };
  }

  function spawnPiece(world, tier, x, y, opts) {
    const tDef = TIERS[tier];
    const p = {
      id: nextId++,
      tier,
      x, y,
      r: tDef.r,
      vx: (opts && opts.vx) || 0,
      vy: (opts && opts.vy) || 0,
      ang: (opts && opts.ang) || 0,
      angVel: 0,
      mass: tDef.mass,
      sx: (opts && opts.sx) || 1,
      sy: (opts && opts.sy) || 1,
      phase: Math.random() * Math.PI * 2,
      blinkTimer: 1.5 + Math.random() * 3.0,
      blink: false,
      mood: (opts && opts.mood) || "idle",
      moodTimer: (opts && opts.moodTimer) || 0,
      actionCooldown: 1.4 + Math.random() * 2.0,
      actionTimer: 0,
      shellHide: 0,
      cheekPuff: 0.25,
      driftDir: Math.random() < 0.5 ? -1 : 1,
      lookX: 0,
      lookY: 0,
      panic: false,
      merging: false,
      grounded: false,
      age: 0,
      dropGrace: (opts && opts.dropGrace) || 0, // 방금 떨어진 조각의 위험선 유예 시간
    };
    world.pieces.push(p);
    return p;
  }

  function addBurst(world, x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const sp = (speed || 180) * (0.5 + Math.random() * 0.7);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 35,
        r: 3.5 + Math.random() * 4.5,
        color,
        shape: i % 3 === 0 ? "star" : "dot",
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 10,
      });
    }
  }

  function addRing(world, x, y, r0, r1, color) {
    world.rings.push({ x, y, r: r0, r0, r1, color, life: 0.34, maxLife: 0.34 });
  }

  function addPopup(world, x, y, text, color, scale) {
    world.popups.push({
      x, y, vy: -52, text,
      color: color || "#1E1E24",
      scale: scale || 1,
      life: 0.95, maxLife: 0.95,
    });
  }

  function spawnDust(world) {
    if (world.dusts.length >= 4) return;
    const b = world.box;
    const x = b.left + 30 + Math.random() * (b.width - 60);
    world.dusts.push({
      x, y: b.bottom - 9,
      r: 7 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
      suckedBy: null,
    });
  }

  // 합체 직전 상호작용 시작!
  function startMerge(world, a, b) {
    if (a.merging || b.merging) return;
    a.merging = true;
    b.merging = true;
    a.mood = "merging";
    b.mood = "merging";
    world.merges.push({
      a, b,
      tier: a.tier,
      timer: 0,
      dur: 0.24,
      mx: (a.x + b.x) * 0.5,
      my: (a.y + b.y) * 0.5,
    });
    if (window.SFX) window.SFX.mergeStart();
  }

  // 합체 완료 팝!
  function finishMerge(world, m) {
    const { a, b, tier } = m;
    world.pieces = world.pieces.filter((p) => p !== a && p !== b);

    const mx = Math.max(world.box.left + 30, Math.min(world.box.right - 30, (a.x + b.x) * 0.5));
    const my = Math.max(world.box.top + 30, Math.min(world.box.bottom - 30, (a.y + b.y) * 0.5));

    // 콤보 갱신
    if (world.comboTimer > 0) world.combo += 1;
    else world.combo = 1;
    world.comboTimer = 2.6;

    const comboMult = 1 + Math.min(world.combo - 1, 5) * 0.25;

    if (tier >= TIERS.length - 1) {
      // 2단 눈사람 둘이 합체하면 대축포!
      const pts = Math.round(1500 * comboMult);
      addBurst(world, mx, my, "#8FD3F4", 26, 260);
      addBurst(world, mx, my, "#FFD166", 16, 210);
      addRing(world, mx, my, 30, 145, "#8FD3F4");
      addPopup(world, mx, my - 20, "눈사람 대축포! +" + pts, "#E76F51", 1.35);
      world.shakeMag = Math.max(world.shakeMag, 9);
      if (window.SFX) window.SFX.merge(5, world.combo);
      if (world.onMerge) world.onMerge(5, pts, world.combo, true);
      return;
    }

    const nextTier = tier + 1;
    const tDef = TIERS[nextTier];
    const safeX = Math.max(world.box.left + tDef.r + 2, Math.min(world.box.right - tDef.r - 2, mx));
    const safeY = Math.min(world.box.bottom - tDef.r - 2, my);

    const born = spawnPiece(world, nextTier, safeX, safeY, {
      vy: -55,
      sx: 1.36,
      sy: 0.68,
      mood: "happy",
      moodTimer: 1.1,
      dropGrace: 0.6,
    });

    // 주변 조각 살짝 밀어내는 통쾌한 팝 웨이브!
    for (const p of world.pieces) {
      if (p === born || p.merging) continue;
      const dx = p.x - born.x, dy = p.y - born.y;
      const d = Math.hypot(dx, dy) || 1;
      const range = born.r + p.r + 75;
      if (d < range) {
        const push = (1 - d / range) * 145;
        p.vx += (dx / d) * push;
        p.vy += (dy / d) * push - 25;
      }
    }

    const pts = Math.round(tDef.score * comboMult);
    addBurst(world, born.x, born.y, tDef.accent, 12 + nextTier * 3, 155 + nextTier * 18);
    addBurst(world, born.x, born.y, "#FFD166", 6, 130);
    addRing(world, born.x, born.y, born.r * 0.4, born.r * 1.65, tDef.accent);

    const label = world.combo >= 2
      ? ("+" + pts + "  COMBO x" + world.combo + "!")
      : ("+" + pts + "  " + tDef.name + "!");
    addPopup(world, born.x, born.y - born.r * 0.7, label, nextTier >= 4 ? "#E76F51" : "#1E1E24", nextTier >= 4 ? 1.2 : 1.0);

    world.shakeMag = Math.max(world.shakeMag, 2.5 + nextTier * 1.1);
    if (window.SFX) window.SFX.merge(nextTier, world.combo);
    if (world.onMerge) world.onMerge(nextTier, pts, world.combo, false);
  }

  // 상자 흔들기 아이템 효과!
  function triggerShake(world) {
    world.shakeMag = 14;
    for (const p of world.pieces) {
      if (p.merging) continue;
      p.vx += (Math.random() - 0.5) * 340;
      p.vy -= 210 + Math.random() * 140;
      p.angVel += (Math.random() - 0.5) * 8;
      p.sx = 0.85; p.sy = 1.22;
      if (p.tier === 1) p.shellHide = 0.9; // 느긋이는 깜짝 놀라 등껍질로!
    }
    addPopup(world, world.box.left + world.box.width / 2, world.box.top + 80, "우당탕 흔들기!", "#E76F51", 1.25);
    if (window.SFX) window.SFX.shake();
  }

  // 하나 지우기 아이템 효과 (띵띵이 국수팔 낚아채기 연출)
  function removePiece(world, piece) {
    const idx = world.pieces.indexOf(piece);
    if (idx < 0) return false;
    world.pieces.splice(idx, 1);
    const tDef = TIERS[piece.tier];
    addBurst(world, piece.x, piece.y, tDef.accent, 14, 170);
    addRing(world, piece.x, piece.y, 10, piece.r * 1.4, "#A9C1A2");
    addPopup(world, piece.x, piece.y - 16, "쓱싹 제거!", "#2A9D8F", 1.15);
    if (window.SFX) window.SFX.snatch();
    return true;
  }

  // 이어하기 (상단 위험 조각 정리)
  function clearTopDanger(world, dangerY) {
    const kept = [];
    let removed = 0;
    for (const p of world.pieces) {
      if (!p.merging && p.y - p.r < dangerY + 65) {
        addBurst(world, p.x, p.y, TIERS[p.tier].accent, 10, 150);
        removed++;
      } else {
        p.panic = false;
        kept.push(p);
      }
    }
    world.pieces = kept;
    if (removed === 0 && world.pieces.length > 0) {
      // 가장 높은 조각 2개 제거
      world.pieces.sort((a, b) => a.y - b.y);
      const cut = world.pieces.splice(0, Math.min(2, world.pieces.length));
      for (const p of cut) addBurst(world, p.x, p.y, TIERS[p.tier].accent, 10, 150);
    }
    addPopup(world, world.box.left + world.box.width / 2, dangerY + 20, "공간 확보 완료!", "#2A9D8F", 1.2);
  }

  // 1프레임 시뮬레이션
  function step(world, dt, dangerY) {
    const cdt = Math.min(dt, 0.033);
    world.time += cdt;

    if (world.comboTimer > 0) {
      world.comboTimer = Math.max(0, world.comboTimer - cdt);
      if (world.comboTimer === 0) world.combo = 0;
    }
    if (world.shakeMag > 0) {
      world.shakeMag = Math.max(0, world.shakeMag - cdt * 28);
    }

    // 이동 장애물 (레벨 3+ / 스테이지 3+)
    const obs = world.obstacle;
    if (obs.active) {
      obs.x += obs.dir * obs.speed * cdt;
      const minX = world.box.left + obs.w / 2 + 18;
      const maxX = world.box.right - obs.w / 2 - 18;
      if (obs.x < minX) { obs.x = minX; obs.dir = 1; }
      if (obs.x > maxX) { obs.x = maxX; obs.dir = -1; }
    }

    // 먼지 뭉치 스폰 (로봇청소기 먹이!)
    world.dustSpawnTimer -= cdt;
    if (world.dustSpawnTimer <= 0) {
      world.dustSpawnTimer = 4.2 + Math.random() * 2.5;
      if (world.pieces.some((p) => p.tier >= 3)) spawnDust(world);
    }

    // 합체 직전 코믹 상호작용 업데이트
    for (let i = world.merges.length - 1; i >= 0; i--) {
      const m = world.merges[i];
      m.timer += cdt;
      const u = Math.min(1, m.timer / m.dur);
      const { a, b } = m;
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      // 서로 빙글빙글 부둥켜안으며 중심으로 당겨짐!
      const pull = 0.24 + u * 0.35;
      a.x += (midX - a.x) * pull;
      a.y += (midY - a.y) * pull;
      b.x += (midX - b.x) * pull;
      b.y += (midY - b.y) * pull;
      a.ang += (m.tier === 2 ? 12 : 7) * cdt;
      b.ang -= (m.tier === 2 ? 12 : 7) * cdt;
      const swell = 1 + Math.sin(u * Math.PI) * 0.25;
      a.sx = swell; a.sy = 2 - swell;
      b.sx = 2 - swell; b.sy = swell;
      if (m.timer >= m.dur) {
        world.merges.splice(i, 1);
        finishMerge(world, m);
      }
    }

    // 띵띵이 국수팔 당기기 연출 업데이트
    for (let i = world.noodlePulls.length - 1; i >= 0; i--) {
      const np = world.noodlePulls[i];
      np.timer += cdt;
      if (np.timer >= np.dur || np.from.merging || np.to.merging ||
          !world.pieces.includes(np.from) || !world.pieces.includes(np.to)) {
        world.noodlePulls.splice(i, 1);
      } else {
        const dx = np.from.x - np.to.x;
        const dy = np.from.y - np.to.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = 140 * cdt;
        np.to.vx += (dx / d) * f;
        np.to.vy += (dy / d) * f * 0.7;
        np.from.vx -= (dx / d) * f * 0.35;
      }
    }

    // 캐릭터별 개성 행동 & 애니메이션 상태 업데이트
    for (const p of world.pieces) {
      if (p.merging) continue;
      p.age += cdt;
      if (p.dropGrace > 0) p.dropGrace = Math.max(0, p.dropGrace - cdt);

      // 스쿼시 & 스트레치 스프링 복귀
      p.sx += (1 - p.sx) * Math.min(1, cdt * 12);
      p.sy += (1 - p.sy) * Math.min(1, cdt * 12);

      // 눈 깜빡임
      p.blinkTimer -= cdt;
      if (p.blinkTimer <= 0) {
        p.blink = !p.blink;
        p.blinkTimer = p.blink ? 0.13 : (2.0 + Math.random() * 3.0);
      }

      if (p.moodTimer > 0) {
        p.moodTimer -= cdt;
        if (p.moodTimer <= 0 && p.mood === "happy") p.mood = "idle";
      }
      if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - cdt);
      if (p.shellHide > 0) p.shellHide = Math.max(0, p.shellHide - cdt);
      p.cheekPuff += (0.25 - p.cheekPuff) * Math.min(1, cdt * 3);

      // 패닉 판정 (위험선 근처)
      p.panic = (p.dropGrace <= 0 && (p.y - p.r) < dangerY + 34);

      // 시선 (가장 가까운 같은 티어 쪽으로 힐끔!)
      let near = null, nearD = 290;
      for (const o of world.pieces) {
        if (o === p || o.merging || o.tier !== p.tier) continue;
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < nearD) { nearD = d; near = o; }
      }
      if (near) {
        p.lookX = Math.max(-1, Math.min(1, (near.x - p.x) / 90));
        p.lookY = Math.max(-1, Math.min(1, (near.y - p.y) / 90));
      } else {
        p.lookX *= 0.94;
        p.lookY *= 0.94;
      }

      // === 티어별 고유 캐릭터 행동 ===
      p.actionCooldown -= cdt;
      if (p.tier === 0 && p.actionCooldown <= 0 && p.grounded) {
        // 볼빵이: 옆으로 총총 달리기 + 볼 빵빵 채우기!
        p.actionCooldown = 1.8 + Math.random() * 1.6;
        p.actionTimer = 0.55;
        p.cheekPuff = 1.0;
        const dir = near ? Math.sign(near.x - p.x || 1) : (Math.random() < 0.5 ? -1 : 1);
        p.vx += dir * 68;
        p.vy -= 26;
        p.sx = 1.18; p.sy = 0.85;
        addBurst(world, p.x, p.y + p.r * 0.7, "#FFADA0", 3, 55);
        if (window.SFX && Math.random() < 0.45) window.SFX.scurry();
      } else if (p.tier === 2 && p.actionCooldown <= 0 && p.age > 0.7) {
        // 헤벌멍: 통통 감자 배로 옆 친구를 톡 밀기!
        p.actionCooldown = 2.4 + Math.random() * 1.8;
        let nudged = false;
        for (const o of world.pieces) {
          if (o === p || o.merging) continue;
          const dx = o.x - p.x, dy = o.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < p.r + o.r + 14) {
            o.vx += (dx / d) * 72;
            o.vy -= 28;
            nudged = true;
          }
        }
        if (nudged) {
          p.actionTimer = 0.55;
          p.sx = 1.22; p.sy = 0.82;
          if (window.SFX && Math.random() < 0.55) window.SFX.nudge();
        }
      } else if (p.tier === 3 && p.actionCooldown <= 0 && near && nearD < p.r * 4.9) {
        // 띵띵이: 긴 국수팔을 쭉 뻗어 가까운 띵띵이를 끌어당김!
        p.actionCooldown = 1.8 + Math.random() * 1.0;
        p.actionTimer = 0.72;
        world.noodlePulls.push({ from: p, to: near, timer: 0, dur: 0.72 });
        if (window.SFX) window.SFX.pull();
      } else if (p.tier === 4) {
        // 로봇청소기: 바닥에 닿으면 좌우 드리프트 + 먼지 뭉치 흡입!
        if (p.y >= world.box.bottom - p.r - 8) {
          p.actionTimer = 0.25;
          const targetVx = p.driftDir * 68;
          p.vx += (targetVx - p.vx) * Math.min(1, cdt * 3.5);
          if (p.x <= world.box.left + p.r + 8) p.driftDir = 1;
          if (p.x >= world.box.right - p.r - 8) p.driftDir = -1;
        }
        // 먼지 흡입!
        for (let di = world.dusts.length - 1; di >= 0; di--) {
          const d = world.dusts[di];
          const dx = p.x - d.x, dy = p.y - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < p.r + 52) {
            d.x += (dx / dist) * 165 * cdt;
            d.y += (dy / dist) * 165 * cdt;
            if (dist < p.r + 8) {
              world.dusts.splice(di, 1);
              addBurst(world, p.x, p.y, "#4ECDC4", 5, 80);
              addPopup(world, p.x, p.y - p.r * 0.6, "윙윙 +15", "#2A9D8F", 0.9);
              if (window.SFX) window.SFX.vacuum();
              if (world.onDustVacuum) world.onDustVacuum(15);
            }
          }
        }
      } else if (p.tier === 5 && p.actionCooldown <= 0) {
        // 2단 눈사람: 반짝 눈송이 파티클
        p.actionCooldown = 1.1;
        addBurst(world, p.x + (Math.random() - 0.5) * p.r, p.y - p.r * 0.5, "#8FD3F4", 2, 45);
      }
    }

    // === 서브스텝 물리 시뮬레이션 ===
    const subDt = cdt / SUBSTEPS;
    const b = world.box;
    for (const p of world.pieces) p.grounded = false;

    for (let s = 0; s < SUBSTEPS; s++) {
      // 1. 적분
      for (const p of world.pieces) {
        if (p.merging) continue;
        const tDef = TIERS[p.tier];
        p.vy += GRAVITY * subDt;
        // 느긋이 등껍질 숨김 시 더 무겁고 안정적
        const damp = (p.tier === 1 && p.shellHide > 0) ? 0.985 : 0.997;
        p.vx *= damp;
        p.vy *= 0.999;
        p.x += p.vx * subDt;
        p.y += p.vy * subDt;
        p.ang += p.angVel * subDt;
        p.angVel *= Math.pow(tDef.rollDamp, 1 / SUBSTEPS);

        // 벽·바닥 충돌
        if (p.x - p.r < b.left) {
          p.x = b.left + p.r;
          if (p.vx < -90) { p.sx = 0.86; p.sy = 1.14; }
          p.vx = Math.abs(p.vx) * tDef.bounce;
        } else if (p.x + p.r > b.right) {
          p.x = b.right - p.r;
          if (p.vx > 90) { p.sx = 0.86; p.sy = 1.14; }
          p.vx = -Math.abs(p.vx) * tDef.bounce;
        }
        if (p.y + p.r > b.bottom) {
          p.y = b.bottom - p.r;
          p.grounded = true;
          const impact = Math.abs(p.vy);
          if (impact > 110) {
            p.sx = 1.20; p.sy = 0.82;
            if (window.SFX && s === 0) window.SFX.bounce(impact);
            if (p.tier === 1 && impact > 165) { p.shellHide = 1.25; if (window.SFX) window.SFX.shell(); }
          }
          p.vy = -Math.abs(p.vy) * tDef.bounce;
          if (Math.abs(p.vy) < 18) p.vy = 0;
          // 바닥 구르기 회전 연동
          p.angVel = p.vx / p.r;
          const floorFric = (p.tier === 2) ? 0.995 : (p.tier === 1 ? 0.93 : 0.975);
          p.vx *= floorFric;
        }

        // 이동 장애물 충돌
        if (obs.active) {
          const hw = obs.w / 2, hh = obs.h / 2;
          const cx = Math.max(obs.x - hw, Math.min(obs.x + hw, p.x));
          const cy = Math.max(obs.y - hh, Math.min(obs.y + hh, p.y));
          const dx = p.x - cx, dy = p.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < p.r && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            const overlap = p.r - dist;
            p.x += nx * overlap;
            p.y += ny * overlap;
            const vn = p.vx * nx + p.vy * ny;
            if (vn < 0) {
              p.vx -= (1.55) * vn * nx - obs.dir * 22;
              p.vy -= (1.55) * vn * ny;
              p.sx = 1.15; p.sy = 0.86;
            }
          }
        }
      }

      // 2. 원-원 충돌 & 같은 티어 합체 판정
      const n = world.pieces.length;
      for (let i = 0; i < n; i++) {
        const a = world.pieces[i];
        if (a.merging) continue;
        for (let j = i + 1; j < n; j++) {
          const p2 = world.pieces[j];
          if (p2.merging) continue;
          const dx = p2.x - a.x;
          const dy = p2.y - a.y;
          const minD = a.r + p2.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= minD * minD) continue;

          // 같은 티어끼리 닿으면 코믹 합체 상호작용 시작!
          if (a.tier === p2.tier) {
            startMerge(world, a, p2);
            continue;
          }

          const d = Math.sqrt(d2) || 0.001;
          const nx = dx / d, ny = dy / d;
          const overlap = minD - d;

          const invA = 1 / a.mass;
          const invB = 1 / p2.mass;
          const invSum = invA + invB;

          // 위치 보정
          const corr = overlap * 0.82;
          a.x -= nx * corr * (invA / invSum);
          a.y -= ny * corr * (invA / invSum);
          p2.x += nx * corr * (invB / invSum);
          p2.y += ny * corr * (invB / invSum);

          if (ny > 0.45) a.grounded = true;
          if (ny < -0.45) p2.grounded = true;

          // 속도 임펄스
          const rvx = p2.vx - a.vx;
          const rvy = p2.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const rest = Math.max(TIERS[a.tier].bounce, TIERS[p2.tier].bounce) * 0.85;
            const jImp = -(1 + rest) * vn / invSum;
            a.vx -= jImp * invA * nx;
            a.vy -= jImp * invA * ny;
            p2.vx += jImp * invB * nx;
            p2.vy += jImp * invB * ny;

            // 접선 마찰 & 구르기 토크
            const tx = -ny, ty = nx;
            const vt = rvx * tx + rvy * ty;
            const fric = (a.tier === 2 || p2.tier === 2) ? 0.08 : 0.22;
            const jt = -vt * fric / invSum;
            a.vx -= jt * invA * tx;
            a.vy -= jt * invA * ty;
            p2.vx += jt * invB * tx;
            p2.vy += jt * invB * ty;
            a.angVel += (vt * 0.008) / a.r;
            p2.angVel -= (vt * 0.008) / p2.r;

            const impact = -vn;
            if (impact > 115 && s === 0) {
              a.sx = 1.14; a.sy = 0.88;
              p2.sx = 1.14; p2.sy = 0.88;
              if (window.SFX) window.SFX.bounce(impact);
              // 느긋이: 강하게 부딪히면 등껍질로 쏙 숨음!
              if (a.tier === 1 && impact > 140) { a.shellHide = 1.3; if (window.SFX) window.SFX.shell(); }
              if (p2.tier === 1 && impact > 140) { p2.shellHide = 1.3; if (window.SFX) window.SFX.shell(); }
            }
          }
        }
      }
    }

    // 파티클·링·팝업 업데이트
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.life -= cdt;
      if (pt.life <= 0) { world.particles.splice(i, 1); continue; }
      pt.vy += 320 * cdt;
      pt.x += pt.vx * cdt;
      pt.y += pt.vy * cdt;
      pt.rot += pt.rotV * cdt;
    }
    for (let i = world.rings.length - 1; i >= 0; i--) {
      const rg = world.rings[i];
      rg.life -= cdt;
      if (rg.life <= 0) { world.rings.splice(i, 1); continue; }
      const u = 1 - rg.life / rg.maxLife;
      rg.r = rg.r0 + (rg.r1 - rg.r0) * (1 - Math.pow(1 - u, 3));
    }
    for (let i = world.popups.length - 1; i >= 0; i--) {
      const pp = world.popups[i];
      pp.life -= cdt;
      if (pp.life <= 0) { world.popups.splice(i, 1); continue; }
      pp.y += pp.vy * cdt;
      pp.vy *= 0.94;
    }
  }

  window.DDPhysics = {
    createWorld,
    spawnPiece,
    triggerShake,
    removePiece,
    clearTopDanger,
    addBurst,
    addRing,
    addPopup,
    step,
  };
})();
