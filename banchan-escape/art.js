// ============================================================
//  art.js  -  반찬 탈출 v2 고퀄리티 프로시저럴 아트
//  (이미지 파일 없이 코드로 그려 index.html 더블클릭으로 오프라인 실행)
// ============================================================

const INK = '#3b2314';          // 반찬들의 하루 시그니처 진한 갈색 윤곽선
const BOX_INK = '#52341b';      // 박스씨 윤곽선 색
const FONT = "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR','NanumGothic','Noto Sans CJK KR',sans-serif";

// 플레이 가능한 반찬 5종 (반찬들의 하루 채널 캐릭터)
const DISHES = [
  {
    id: 'kimchi',
    name: '김치',
    body: '#e63b33',
    bodyDark: '#bf2620',
    cap: '#b01e18',
    capDark: '#871410',
    accent: '#ff922b',
    capFont: 25,
    quote: '매운맛으로 다 뚫고 간다!!',
    traitName: '불꽃 돌파',
    traitDesc: '기본 속도 +5%, 불꽃 대시로 장애물 파괴!',
    skillName: '불꽃 대시',
    skillDesc: '전방 장애물을 부수며 고속 돌진 + 추격자 격퇴',
    stats: { speed: 5, jump: 3, survive: 4 },
    speedMul: 1.05,
    jumpMul: 1.0,
    maxJumps: 2,
    coinMul: 1.0,
    startShield: false,
    skillType: 'flame_dash',
  },
  {
    id: 'egg',
    name: '계란말이',
    body: '#ffd54f',
    bodyDark: '#e8b325',
    cap: '#e5a817',
    capDark: '#bf870c',
    accent: '#fff3b0',
    capFont: 19,
    quote: '데굴데굴 굴러서 금방 갈게~!',
    traitName: '황금 구르기',
    traitDesc: '참기름 점수 +30%, 구르기 충격파 발사!',
    skillName: '대굴대굴 롤링',
    skillDesc: '몸을 말아 고속 회전 돌진 + 주변 장애물 튕겨냄',
    stats: { speed: 4, jump: 4, survive: 4 },
    speedMul: 1.02,
    jumpMul: 1.02,
    maxJumps: 2,
    coinMul: 1.3,
    startShield: false,
    skillType: 'egg_roll',
  },
  {
    id: 'myeolchi',
    name: '멸치',
    body: '#bc834f',
    bodyDark: '#966131',
    cap: '#7e4b21',
    capDark: '#5c3312',
    accent: '#74c0fc',
    capFont: 25,
    quote: '가볍고 빠르게! 3단 점프 가즈아!',
    traitName: '번개 3단 점프',
    traitDesc: '최고 속도 +10%, 공중 3단 점프 & 아슬아슬 보너스!',
    skillName: '질풍 스텝',
    skillDesc: '순간 가속 + 공중 무적 도약 + 추격자 대폭 밀침',
    stats: { speed: 5, jump: 5, survive: 3 },
    speedMul: 1.1,
    jumpMul: 0.98,
    maxJumps: 3,
    coinMul: 1.05,
    startShield: false,
    skillType: 'wind_step',
  },
  {
    id: 'spinach',
    name: '시금치',
    body: '#5bc264',
    bodyDark: '#3f9c47',
    cap: '#2f8a38',
    capDark: '#1e6926',
    accent: '#b2f2bb',
    capFont: 22,
    quote: '탱글탱글 점프력은 내가 1등!',
    traitName: '탱글 스프링',
    traitDesc: '점프력 +15%, 장애물 밟고 튕겨 오르는 탄성!',
    skillName: '새싹 슈퍼점프',
    skillDesc: '하늘 높이 탄성 도약 + 착지 충격파로 장애물 제거',
    stats: { speed: 3, jump: 5, survive: 4 },
    speedMul: 1.0,
    jumpMul: 1.15,
    maxJumps: 2,
    coinMul: 1.05,
    startShield: false,
    skillType: 'spring_bounce',
  },
  {
    id: 'tofu',
    name: '두부',
    body: '#faf5ea',
    bodyDark: '#dfd6c5',
    cap: '#7b90a8',
    capDark: '#5b6f86',
    accent: '#a5d8ff',
    capFont: 25,
    quote: '말랑말랑해서 부딪혀도 괜찮아~',
    traitName: '말랑 보호막',
    traitDesc: '시작 시 보호막 보유! 참기름 12개마다 자동 재충전',
    skillName: '말랑 젤리 배리어',
    skillDesc: '즉시 보호막 생성 + 말랑 충격파로 추격자 밀어냄',
    stats: { speed: 3, jump: 4, survive: 5 },
    speedMul: 0.98,
    jumpMul: 1.04,
    maxJumps: 2,
    coinMul: 1.1,
    startShield: true,
    skillType: 'tofu_shield',
  },
];

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fillStroke(ctx, fill, stroke, lw) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) {
    ctx.lineWidth = lw || 6;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function mkCanvas(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  drawFn(ctx, w, h);
  tex.refresh();
}

// ---------- 반찬 캐릭터 (180x180) ----------
// frame: idle | blink | run1 | run2 | run3 | run4 | jump | skill | dead
function drawDish(ctx, d, frame) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 프레임별 몸통 기울기 & 위아래 바운스 & 팔다리 포즈
  let bobY = 0;
  let tilt = 0;
  let sx = 1, sy = 1;
  let lLeg = { x: 66, y: 146, a: 0.05 };
  let rLeg = { x: 114, y: 146, a: -0.05 };
  let lArm = { x: 38, y: 102, a: 0.45 };
  let rArm = { x: 142, y: 102, a: -0.45 };

  if (frame === 'run1') {
    bobY = -5; tilt = 0.09; sx = 1.03; sy = 0.97;
    lLeg = { x: 56, y: 144, a: 0.65 };
    rLeg = { x: 122, y: 142, a: -0.68 };
    lArm = { x: 36, y: 98, a: -0.85 };
    rArm = { x: 144, y: 98, a: 0.9 };
  } else if (frame === 'run2') {
    bobY = 2; tilt = 0.06; sx = 1.05; sy = 0.95;
    lLeg = { x: 74, y: 148, a: 0.15 };
    rLeg = { x: 106, y: 138, a: -0.25 };
    lArm = { x: 38, y: 102, a: -0.15 };
    rArm = { x: 142, y: 102, a: 0.15 };
  } else if (frame === 'run3') {
    bobY = -6; tilt = 0.1; sx = 1.02; sy = 0.98;
    lLeg = { x: 118, y: 142, a: -0.65 };
    rLeg = { x: 60, y: 144, a: 0.68 };
    lArm = { x: 36, y: 98, a: 0.88 };
    rArm = { x: 144, y: 98, a: -0.88 };
  } else if (frame === 'run4') {
    bobY = 2; tilt = 0.05; sx = 1.05; sy = 0.95;
    lLeg = { x: 104, y: 138, a: -0.2 };
    rLeg = { x: 76, y: 148, a: 0.2 };
    lArm = { x: 38, y: 102, a: 0.2 };
    rArm = { x: 142, y: 102, a: -0.2 };
  } else if (frame === 'jump') {
    bobY = -8; tilt = -0.06; sx = 0.93; sy = 1.08;
    lLeg = { x: 64, y: 142, a: 0.45 };
    rLeg = { x: 116, y: 142, a: -0.45 };
    lArm = { x: 38, y: 88, a: -1.15 };
    rArm = { x: 142, y: 88, a: 1.15 };
  } else if (frame === 'skill') {
    bobY = -6; tilt = 0.16; sx = 1.08; sy = 0.94;
    lLeg = { x: 52, y: 142, a: 0.85 };
    rLeg = { x: 126, y: 140, a: -0.85 };
    lArm = { x: 34, y: 96, a: -1.1 };
    rArm = { x: 146, y: 92, a: 1.2 };
  } else if (frame === 'dead') {
    bobY = 6; tilt = -0.18; sx = 1.06; sy = 0.92;
    lLeg = { x: 64, y: 148, a: 0.35 };
    rLeg = { x: 116, y: 148, a: -0.35 };
    lArm = { x: 36, y: 108, a: 0.9 };
    rArm = { x: 144, y: 108, a: -0.9 };
  }

  // 스킬 전용 배경 오라
  if (frame === 'skill') {
    const aura = ctx.createRadialGradient(90, 96, 18, 90, 96, 84);
    aura.addColorStop(0, d.accent + 'dd');
    aura.addColorStop(0.65, d.body + '66');
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(90, 96, 84, 0, Math.PI * 2); ctx.fill();
  }

  // 계란말이 스킬은 대굴대굴 회전 롤링 포즈
  if (frame === 'skill' && d.id === 'egg') {
    ctx.translate(90, 98);
    ctx.rotate(0.45);
    // 황금 회전 링
    ctx.strokeStyle = '#ff922b';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0.3, Math.PI * 1.65); ctx.stroke();
    // 둥근 계란말이 몸통
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2);
    fillStroke(ctx, d.body, INK, 6);
    // 계란말이 소용돌이 무늬
    ctx.strokeStyle = '#e09100';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.4; a += 0.2) {
      const r = 7 + a * 3.9;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // 라벨 띠
    rr(ctx, -46, -15, 92, 30, 11);
    fillStroke(ctx, d.cap, INK, 4.5);
    ctx.fillStyle = '#fff';
    ctx.font = `900 17px ${FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(d.name, 0, 1);
    ctx.restore();
    return;
  }

  // 바닥 그림자 (idle/run일 때)
  if (frame !== 'jump') {
    ctx.fillStyle = 'rgba(40, 24, 12, 0.16)';
    ctx.beginPath(); ctx.ellipse(90, 166, 44, 8, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.translate(90, 96 + bobY);
  ctx.rotate(tilt);
  ctx.scale(sx, sy);
  ctx.translate(-90, -96);

  // ----- 1) 뒤쪽 팔 & 다리 (달리는 모션) -----
  const drawLimbLeg = (leg, isFront) => {
    ctx.save();
    ctx.translate(leg.x, 134);
    ctx.rotate(leg.a);
    // 다리 줄기
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 20); ctx.stroke();
    // 통통한 신발/발
    rr(ctx, -14, 14, 30, 16, 8);
    fillStroke(ctx, isFront ? INK : '#5a3a22', INK, 3);
    // 발 하이라이트
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.ellipse(2, 19, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  const drawLimbArm = (arm, side) => {
    ctx.save();
    ctx.translate(arm.x, arm.y);
    ctx.rotate(arm.a);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 12, 8, side * 18, 16);
    ctx.stroke();
    // 귀여운 동글 손
    ctx.beginPath(); ctx.arc(side * 19, 17, 7, 0, Math.PI * 2);
    fillStroke(ctx, d.body, INK, 4);
    ctx.restore();
  };

  // 멸치 전용 휘날리는 바람 스카프 (몸통 뒤)
  if (d.id === 'myeolchi') {
    ctx.save();
    const wave = (frame === 'run1' || frame === 'run3' || frame === 'skill') ? -9 : 5;
    ctx.beginPath();
    ctx.moveTo(38, 66);
    ctx.quadraticCurveTo(10, 62 + wave, 6, 78 + wave);
    ctx.quadraticCurveTo(16, 90 + wave * 0.5, 38, 80);
    ctx.closePath();
    fillStroke(ctx, '#4dabf7', INK, 4);
    ctx.restore();
  }

  drawLimbLeg(lLeg, false);
  drawLimbLeg(rLeg, true);
  drawLimbArm(lArm, -1);
  drawLimbArm(rArm, 1);

  // ----- 2) 반찬통 몸통 (그라데이션 + 입체감 + 두꺼운 갈색 윤곽선) -----
  rr(ctx, 36, 48, 108, 96, 28);
  const bodyGrad = ctx.createLinearGradient(36, 48, 36, 144);
  bodyGrad.addColorStop(0, d.body);
  bodyGrad.addColorStop(0.75, d.body);
  bodyGrad.addColorStop(1, d.bodyDark);
  fillStroke(ctx, bodyGrad, INK, 6.5);

  // 몸통 좌상단 플라스틱 광택
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  rr(ctx, 46, 58, 14, 40, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(53, 108, 4.5, 0, Math.PI * 2); ctx.fill();

  // 캐릭터별 몸통 디테일
  if (d.id === 'egg') {
    // 계란말이 속 당근/파 점 포인트 (은은하게)
    ctx.fillStyle = 'rgba(235, 110, 40, 0.35)';
    ctx.beginPath(); ctx.arc(124, 124, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(65, 175, 85, 0.35)';
    ctx.beginPath(); ctx.arc(56, 126, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (d.id === 'tofu') {
    // 두부 큐브 모서리 결 + 반짝 물방울
    ctx.strokeStyle = 'rgba(180, 170, 152, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(46, 132); ctx.lineTo(134, 132); ctx.stroke();
    ctx.fillStyle = '#74c0fc';
    ctx.beginPath();
    ctx.moveTo(130, 62); ctx.quadraticCurveTo(137, 72, 130, 76); ctx.quadraticCurveTo(123, 72, 130, 62);
    ctx.fill();
  } else if (d.id === 'kimchi') {
    // 김치 불꽃 포인트 (하단 은은한 열기)
    ctx.fillStyle = 'rgba(255, 180, 60, 0.25)';
    ctx.beginPath(); ctx.ellipse(90, 134, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
  }

  // ----- 3) 반찬통 뚜껑 + 이름 라벨 -----
  ctx.save();
  if (frame === 'dead') {
    // 부딪히면 뚜껑이 살짝 들썩!
    ctx.translate(90, 32); ctx.rotate(-0.18); ctx.translate(-90, -38);
  }

  // 시금치 전용 뚜껑 위 새싹!
  if (d.id === 'spinach') {
    ctx.save();
    const sway = (frame === 'run1' || frame === 'jump') ? 0.2 : -0.1;
    ctx.translate(90, 16);
    ctx.rotate(sway);
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(2, -10, 0, -14); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-11, -12, 12, 6.5, -0.45, 0, Math.PI * 2);
    fillStroke(ctx, '#69db7c', INK, 4);
    ctx.beginPath(); ctx.ellipse(11, -12, 12, 6.5, 0.45, 0, Math.PI * 2);
    fillStroke(ctx, '#40c057', INK, 4);
    ctx.restore();
  }

  // 김치 전용 열혈 불꽃 머리띠 포인트
  if (d.id === 'kimchi' && (frame === 'skill' || frame === 'run1' || frame === 'run3')) {
    ctx.beginPath();
    ctx.moveTo(148, 28); ctx.lineTo(170, 20); ctx.lineTo(160, 33); ctx.lineTo(173, 41); ctx.lineTo(148, 40);
    ctx.closePath();
    fillStroke(ctx, '#ff922b', INK, 3.5);
  }

  // 뚜껑 양옆 밀폐 클립
  rr(ctx, 18, 30, 14, 22, 6); fillStroke(ctx, d.capDark, INK, 4.5);
  rr(ctx, 148, 30, 14, 22, 6); fillStroke(ctx, d.capDark, INK, 4.5);

  // 뚜껑 본체
  rr(ctx, 22, 14, 136, 42, 15);
  const capGrad = ctx.createLinearGradient(22, 14, 22, 56);
  capGrad.addColorStop(0, d.cap);
  capGrad.addColorStop(1, d.capDark);
  fillStroke(ctx, capGrad, INK, 6.5);

  // 뚜껑 상단 하이라이트 라인
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  rr(ctx, 34, 19, 112, 7, 3.5); ctx.fill();

  // 뚜껑 라벨 글자
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${d.capFont}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(59, 35, 20, 0.55)';
  ctx.strokeText(d.name, 90, 36);
  ctx.fillText(d.name, 90, 36);
  ctx.restore();

  // ----- 4) 살아있는 얼굴 표정 -----
  // 볼터치
  const blushColor = d.id === 'kimchi' ? 'rgba(255, 210, 160, 0.45)' : 'rgba(255, 115, 135, 0.5)';
  ctx.fillStyle = blushColor;
  ctx.beginPath(); ctx.ellipse(54, 108, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(126, 108, 10, 6, 0, 0, Math.PI * 2); ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;

  if (frame === 'jump') {
    // 채널 시그니처 놀란/신난 동그란 눈 + O 입!
    for (const ex of [68, 112]) {
      // 눈썹
      ctx.beginPath(); ctx.arc(ex, 76, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(ex, 92, 12.5, 0, Math.PI * 2); fillStroke(ctx, '#fff', INK, 3.8);
      ctx.beginPath(); ctx.arc(ex + 2, 92, 5.5, 0, Math.PI * 2); fillStroke(ctx, INK, null);
      ctx.beginPath(); ctx.arc(ex + 4, 89, 2.2, 0, Math.PI * 2); fillStroke(ctx, '#fff', null);
    }
    ctx.beginPath(); ctx.ellipse(90, 118, 9, 12, 0, 0, Math.PI * 2); fillStroke(ctx, INK, null);
    ctx.beginPath(); ctx.ellipse(90, 123, 5, 4, 0, 0, Math.PI * 2); fillStroke(ctx, '#ff6b81', null);
  } else if (frame === 'dead') {
    // X 눈 + 울상 + 땀방울
    ctx.lineWidth = 5.5;
    for (const ex of [68, 112]) {
      ctx.beginPath();
      ctx.moveTo(ex - 9, 82); ctx.lineTo(ex + 9, 100);
      ctx.moveTo(ex + 9, 82); ctx.lineTo(ex - 9, 100);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(70, 123); ctx.quadraticCurveTo(90, 106, 110, 123);
    ctx.stroke();
    // 땀방울
    ctx.beginPath();
    ctx.moveTo(136, 68); ctx.quadraticCurveTo(145, 82, 136, 86); ctx.quadraticCurveTo(127, 82, 136, 68);
    fillStroke(ctx, '#74c0fc', INK, 3);
  } else if (frame === 'skill') {
    // 열혈 결의 눈 + 당찬 함성!
    for (const [idx, ex] of [[0, 68], [1, 112]]) {
      ctx.beginPath(); ctx.arc(ex, 92, 12, 0, Math.PI * 2); fillStroke(ctx, '#fff', INK, 3.8);
      ctx.beginPath(); ctx.arc(ex + 3, 92, 6, 0, Math.PI * 2); fillStroke(ctx, INK, null);
      ctx.beginPath(); ctx.arc(ex + 5, 89, 2.5, 0, Math.PI * 2); fillStroke(ctx, '#fff', null);
      // 비장한 눈썹
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      if (idx === 0) { ctx.moveTo(ex - 11, 74); ctx.lineTo(ex + 10, 81); }
      else { ctx.moveTo(ex + 11, 74); ctx.lineTo(ex - 10, 81); }
      ctx.stroke();
    }
    // 크게 벌린 입
    ctx.beginPath();
    ctx.moveTo(72, 110); ctx.lineTo(108, 110);
    ctx.quadraticCurveTo(90, 138, 72, 110);
    ctx.closePath();
    fillStroke(ctx, INK, INK, 3);
    ctx.beginPath(); ctx.ellipse(90, 122, 9, 5, 0, 0, Math.PI * 2); fillStroke(ctx, '#ff6b81', null);
  } else if (frame === 'blink') {
    // 깜빡이는 눈 (- -)
    ctx.lineWidth = 5;
    for (const ex of [68, 112]) {
      ctx.beginPath(); ctx.moveTo(ex - 10, 92); ctx.lineTo(ex + 10, 92); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(74, 112); ctx.quadraticCurveTo(90, 126, 106, 112);
    ctx.stroke();
  } else if (frame.startsWith('run')) {
    // 달릴 때: 생동감 있는 반짝 눈 + 신나게 달리는 입!
    for (const ex of [68, 112]) {
      ctx.beginPath(); ctx.arc(ex, 92, 11, 0, Math.PI * 2); fillStroke(ctx, '#fff', INK, 3.6);
      ctx.beginPath(); ctx.arc(ex + 3, 92, 5.5, 0, Math.PI * 2); fillStroke(ctx, INK, null);
      ctx.beginPath(); ctx.arc(ex + 5, 89, 2.2, 0, Math.PI * 2); fillStroke(ctx, '#fff', null);
    }
    // 앞을 향한 당찬 눈썹
    ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(57, 77); ctx.lineTo(77, 80); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(123, 77); ctx.lineTo(103, 80); ctx.stroke();
    // 활짝 벌린 달리기 입
    ctx.beginPath();
    ctx.moveTo(74, 110); ctx.lineTo(106, 110);
    ctx.quadraticCurveTo(90, 134, 74, 110);
    ctx.closePath();
    fillStroke(ctx, INK, INK, 2.8);
    ctx.beginPath(); ctx.ellipse(90, 120, 8, 4.5, 0, 0, Math.PI * 2); fillStroke(ctx, '#ff6b81', null);
  } else {
    // idle: 채널 시그니처 ^ ^ 웃는 눈 + 활짝 웃는 입
    ctx.lineWidth = 5.5;
    for (const ex of [68, 112]) {
      ctx.beginPath(); ctx.arc(ex, 96, 11, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(71, 108); ctx.lineTo(109, 108);
    ctx.quadraticCurveTo(90, 138, 71, 108);
    ctx.closePath();
    fillStroke(ctx, INK, INK, 3);
    ctx.beginPath(); ctx.ellipse(90, 121, 9.5, 5.5, 0, 0, Math.PI * 2); fillStroke(ctx, '#ff6b81', null);
  }

  ctx.restore();
}

// ---------- 추격자: 유통기한 대왕 괴물 + 닫히는 냉장고 문 (260x360) ----------
function drawChaser(ctx, chomp) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // 왼쪽 닫히는 어두운 냉장고 문 그림자 + 냉기 안개
  const doorGrad = ctx.createLinearGradient(0, 0, 210, 0);
  doorGrad.addColorStop(0, 'rgba(14, 24, 38, 0.96)');
  doorGrad.addColorStop(0.65, 'rgba(28, 44, 66, 0.85)');
  doorGrad.addColorStop(1, 'rgba(28, 44, 66, 0)');
  ctx.fillStyle = doorGrad;
  ctx.fillRect(0, 0, 210, 360);

  // 위험한 붉은 경고 광선
  const glow = ctx.createRadialGradient(130, 195, 20, 130, 195, 130);
  glow.addColorStop(0, 'rgba(255, 50, 50, 0.55)');
  glow.addColorStop(1, 'rgba(255, 50, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(130, 195, 130, 0, Math.PI * 2); ctx.fill();

  // 거대한 유통기한 스티커 괴물 본체
  const bx = 26, by = 78;
  rr(ctx, bx, by, 186, 216, 28);
  const bg = ctx.createLinearGradient(bx, by, bx + 186, by + 216);
  bg.addColorStop(0, '#fff5f5');
  bg.addColorStop(1, '#ffd6d6');
  fillStroke(ctx, bg, '#c91822', 9);

  // 상단 붉은 띠
  rr(ctx, bx + 12, by + 12, 162, 46, 12);
  fillStroke(ctx, '#e02424', null);
  ctx.fillStyle = '#fff';
  ctx.font = `900 28px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('유통기한 만료!', bx + 93, by + 36);

  // 경고 D-0 글자
  ctx.fillStyle = '#c91822';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText('D-0', bx + 93, by + 98);

  // 사나운 눈썹 + 노란 빛나는 눈
  for (const [idx, ex] of [[0, bx + 60], [1, bx + 126]]) {
    ctx.beginPath(); ctx.arc(ex, by + 144, 15, 0, Math.PI * 2);
    fillStroke(ctx, '#ffec99', INK, 4);
    ctx.beginPath(); ctx.arc(ex + 4, by + 144, 6.5, 0, Math.PI * 2);
    fillStroke(ctx, '#c91822', null);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath();
    if (idx === 0) { ctx.moveTo(ex - 16, by + 120); ctx.lineTo(ex + 14, by + 132); }
    else { ctx.moveTo(ex + 16, by + 120); ctx.lineTo(ex - 14, by + 132); }
    ctx.stroke();
  }

  // 쩍 벌어지는 톱니 입!
  const mouthH = chomp ? 38 : 18;
  rr(ctx, bx + 36, by + 168, 114, mouthH, 10);
  fillStroke(ctx, '#4a0d12', INK, 4.5);
  // 하얀 톱니 이빨
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) {
    const tx = bx + 46 + i * 24;
    ctx.beginPath();
    ctx.moveTo(tx, by + 168); ctx.lineTo(tx + 10, by + 168 + (chomp ? 16 : 9)); ctx.lineTo(tx + 20, by + 168);
    ctx.closePath(); ctx.fill();
  }
  if (chomp) {
    for (let i = 0; i < 3; i++) {
      const tx = bx + 58 + i * 24;
      ctx.beginPath();
      ctx.moveTo(tx, by + 168 + mouthH); ctx.lineTo(tx + 10, by + 168 + mouthH - 14); ctx.lineTo(tx + 20, by + 168 + mouthH);
      ctx.closePath(); ctx.fill();
    }
  }

  // 앞쪽으로 뻗은 집게/손
  const reach = chomp ? 16 : 4;
  ctx.strokeStyle = '#c91822'; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(bx + 182, by + 152);
  ctx.quadraticCurveTo(bx + 210 + reach, by + 135, bx + 224 + reach, by + 160);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(bx + 226 + reach, by + 162, 12, 0, Math.PI * 2);
  fillStroke(ctx, '#ff6b6b', INK, 4);

  ctx.restore();
}

// ---------- 박스씨 (220x260) ----------
function drawBoxssi(ctx, wave) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const body = '#dda96a', bodyDark = '#c68c48', flap = '#c58a4e';
  // 다리
  ctx.strokeStyle = BOX_INK; ctx.lineWidth = 8;
  for (const x of [76, 144]) {
    ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x, 232); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + (x < 110 ? -6 : 6), 236, 18, 9, 0, 0, Math.PI * 2);
    fillStroke(ctx, BOX_INK, null);
  }
  // 팔
  ctx.lineWidth = 8;
  ctx.beginPath();
  if (wave) { ctx.moveTo(46, 148); ctx.quadraticCurveTo(16, 114, 24, 72); }
  else      { ctx.moveTo(46, 148); ctx.quadraticCurveTo(16, 134, 28, 98); }
  ctx.stroke();
  ctx.beginPath(); ctx.arc(wave ? 24 : 28, wave ? 70 : 96, 11, 0, Math.PI * 2); fillStroke(ctx, body, BOX_INK, 5);
  ctx.beginPath(); ctx.moveTo(174, 150); ctx.quadraticCurveTo(202, 168, 198, 196); ctx.stroke();
  ctx.beginPath(); ctx.arc(198, 198, 11, 0, Math.PI * 2); fillStroke(ctx, body, BOX_INK, 5);

  // 위쪽 열린 날개
  ctx.beginPath(); ctx.moveTo(46, 74); ctx.lineTo(14, 46); ctx.lineTo(86, 32); ctx.lineTo(110, 74); ctx.closePath();
  fillStroke(ctx, flap, BOX_INK, 6);
  ctx.beginPath(); ctx.moveTo(174, 74); ctx.lineTo(206, 46); ctx.lineTo(134, 32); ctx.lineTo(110, 74); ctx.closePath();
  fillStroke(ctx, flap, BOX_INK, 6);

  // 상자 몸통
  rr(ctx, 44, 72, 132, 130, 14);
  const bg = ctx.createLinearGradient(44, 72, 44, 202);
  bg.addColorStop(0, body); bg.addColorStop(1, bodyDark);
  fillStroke(ctx, bg, BOX_INK, 6);

  // 테이프 & 송장
  ctx.fillStyle = '#f1dbb3'; ctx.fillRect(98, 75, 24, 36);
  rr(ctx, 56, 164, 44, 26, 4); fillStroke(ctx, '#fff', BOX_INK, 4);
  ctx.strokeStyle = BOX_INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, 174); ctx.lineTo(90, 174); ctx.moveTo(64, 182); ctx.lineTo(84, 182); ctx.stroke();

  // 볼터치 & 얼굴
  ctx.fillStyle = '#f28b82';
  ctx.beginPath(); ctx.ellipse(68, 148, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(152, 148, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  for (const ex of [88, 132]) {
    ctx.beginPath(); ctx.arc(ex, 124, 16, 0, Math.PI * 2); fillStroke(ctx, '#fff', BOX_INK, 4);
    ctx.beginPath(); ctx.arc(ex + 2, 126, 8, 0, Math.PI * 2); fillStroke(ctx, '#2b1b0e', null);
    ctx.beginPath(); ctx.arc(ex + 5, 122, 3, 0, Math.PI * 2); fillStroke(ctx, '#fff', null);
  }
  ctx.strokeStyle = BOX_INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(88, 106, 13, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(132, 106, 13, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(94, 152); ctx.lineTo(126, 152); ctx.quadraticCurveTo(110, 174, 94, 152); ctx.closePath();
  fillStroke(ctx, '#7a2e2e', BOX_INK, 4);
  ctx.restore();
}

// ---------- 박스씨네 집 (380x440) ----------
function drawHouse(ctx) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 지붕
  ctx.beginPath(); ctx.moveTo(16, 175); ctx.lineTo(190, 26); ctx.lineTo(364, 175); ctx.closePath();
  fillStroke(ctx, '#c87e41', BOX_INK, 8);
  // 굴뚝
  rr(ctx, 272, 54, 42, 74, 6); fillStroke(ctx, '#b96d32', BOX_INK, 6);
  // 벽
  rr(ctx, 50, 170, 280, 250, 14);
  const wg = ctx.createLinearGradient(50, 170, 50, 420);
  wg.addColorStop(0, '#f3ca8b'); wg.addColorStop(1, '#dfa862');
  fillStroke(ctx, wg, BOX_INK, 8);
  // 문
  rr(ctx, 140, 272, 100, 148, 14); fillStroke(ctx, '#9f6030', BOX_INK, 6);
  ctx.beginPath(); ctx.arc(220, 350, 8, 0, Math.PI * 2); fillStroke(ctx, '#ffe082', BOX_INK, 3);
  // 따뜻한 창문
  for (const wx of [72, 260]) {
    rr(ctx, wx, 240, 48, 50, 8); fillStroke(ctx, '#fff3b0', BOX_INK, 5);
    ctx.strokeStyle = BOX_INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(wx + 24, 240); ctx.lineTo(wx + 24, 290); ctx.moveTo(wx, 265); ctx.lineTo(wx + 48, 265); ctx.stroke();
  }
  // 간판
  rr(ctx, 90, 184, 200, 46, 11); fillStroke(ctx, '#fffef7', BOX_INK, 5);
  ctx.fillStyle = BOX_INK; ctx.font = `900 24px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('박스씨네 집', 190, 208);
  ctx.restore();
}

// ---------- 장애물 & 아이템 ----------
// 1) 유통기한 D-0 스티커 (116x156)
function drawSticker(ctx) {
  ctx.save();
  rr(ctx, 24, 134, 24, 14, 5); fillStroke(ctx, INK, null);
  rr(ctx, 68, 134, 24, 14, 5); fillStroke(ctx, INK, null);
  rr(ctx, 10, 10, 96, 128, 18);
  const g = ctx.createLinearGradient(10, 10, 10, 138);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffe3e3');
  fillStroke(ctx, g, '#d92626', 6.5);
  rr(ctx, 20, 20, 76, 30, 8); fillStroke(ctx, '#e02424', null);
  ctx.fillStyle = '#fff'; ctx.font = `900 18px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('유통기한', 58, 36);
  ctx.fillStyle = '#d92626'; ctx.font = `900 32px ${FONT}`;
  ctx.fillText('D-0', 58, 78);
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(32, 99); ctx.lineTo(50, 106); ctx.moveTo(84, 99); ctx.lineTo(66, 106); ctx.stroke();
  ctx.beginPath(); ctx.arc(43, 113, 5, 0, Math.PI * 2); ctx.arc(73, 113, 5, 0, Math.PI * 2); fillStroke(ctx, INK, null);
  ctx.restore();
}

// 2) 날아오는 숟가락 (84x176)
function drawSpoon(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(34, 88); ctx.lineTo(50, 88); ctx.lineTo(46, 166); ctx.lineTo(38, 166); ctx.closePath();
  const sg = ctx.createLinearGradient(34, 88, 50, 88);
  sg.addColorStop(0, '#b8c6d4'); sg.addColorStop(0.5, '#eef5fc'); sg.addColorStop(1, '#8c9eb0');
  fillStroke(ctx, sg, '#4d5d6b', 5);
  ctx.beginPath(); ctx.ellipse(42, 50, 31, 41, 0, 0, Math.PI * 2);
  const hg = ctx.createLinearGradient(12, 12, 72, 90);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.5, '#cfdce8'); hg.addColorStop(1, '#9ab0c4');
  fillStroke(ctx, hg, '#4d5d6b', 5.5);
  // 하이라이트
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(29, 34, 7, 15, -0.35, 0, Math.PI * 2); ctx.fill();
  // 화난 얼굴
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(25, 42); ctx.lineTo(37, 48); ctx.moveTo(59, 42); ctx.lineTo(47, 48); ctx.stroke();
  ctx.beginPath(); ctx.arc(33, 55, 4.2, 0, Math.PI * 2); ctx.arc(51, 55, 4.2, 0, Math.PI * 2); fillStroke(ctx, INK, null);
  ctx.restore();
}

// 3) 주방 랩 상자 (176x86)
function drawWrap(ctx) {
  ctx.save();
  rr(ctx, 8, 18, 160, 62, 14);
  fillStroke(ctx, '#ffffff', INK, 6);
  ctx.fillStyle = '#339af0'; ctx.fillRect(11, 38, 154, 18);
  ctx.fillStyle = '#74c0fc'; ctx.fillRect(11, 38, 154, 5);
  // 톱니 커터
  ctx.fillStyle = '#adb5bd';
  for (let x = 22; x < 152; x += 12) {
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x + 6, 8); ctx.lineTo(x + 12, 18); ctx.closePath();
    fillStroke(ctx, '#ced4da', INK, 2);
  }
  ctx.fillStyle = '#fff'; ctx.font = `900 14px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('주방 랩', 88, 48);
  ctx.restore();
}

// 4) 참기름 방울 (44x56)
function drawDrop(ctx) {
  ctx.save();
  const glow = ctx.createRadialGradient(22, 34, 4, 22, 34, 22);
  glow.addColorStop(0, 'rgba(255, 212, 59, 0.55)');
  glow.addColorStop(1, 'rgba(255, 212, 59, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(22, 34, 22, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath();
  ctx.moveTo(22, 4);
  ctx.bezierCurveTo(38, 22, 40, 48, 22, 50);
  ctx.bezierCurveTo(4, 48, 6, 22, 22, 4);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 4, 0, 50);
  g.addColorStop(0, '#fff3bf'); g.addColorStop(0.55, '#fcc419'); g.addColorStop(1, '#e67700');
  fillStroke(ctx, g, INK, 4);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(16, 28, 3.5, 7.5, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- 배경 & 선반 ----------
function drawFloor(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#72b6d9'); g.addColorStop(0.18, '#5aa4ca'); g.addColorStop(1, '#3b7fa4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // 상단 강화유리 선반 엣지
  ctx.fillStyle = '#f2fbff'; ctx.fillRect(0, 0, w, 18);
  ctx.fillStyle = '#b6e2f5'; ctx.fillRect(0, 18, w, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(14, 42, 10, h - 56);
  ctx.fillRect(68, 56, 6, h - 76);
}

function drawPit(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0f202c'); g.addColorStop(0.5, '#193549'); g.addColorStop(1, '#09131a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // 양쪽 깨진/끊어진 선반 모서리
  ctx.fillStyle = '#b6e2f5'; ctx.fillRect(0, 0, 10, 26); ctx.fillRect(w - 10, 0, 10, 26);
  // 차가운 냉기 기둥
  ctx.fillStyle = 'rgba(130, 215, 255, 0.12)';
  for (let x = 28; x < w - 28; x += 48) {
    ctx.fillRect(x, 30, 14, h - 40);
  }
}

function drawFar(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  for (const sy of [230, 560]) {
    ctx.fillStyle = 'rgba(140, 200, 228, 0.35)';
    ctx.fillRect(0, sy, w, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(0, sy, w, 5);
  }
  const shapes = [
    [22, 128, 86, 102, '#ff8787', '#e03131'],
    [136, 146, 114, 84, '#ffd43b', '#f08c00'],
    [286, 86, 60, 144, '#74c0fc', '#1c7ed6'],
    [388, 152, 116, 78, '#ced4da', '#868e96'],
    [548, 124, 96, 106, '#8ce99a', '#2f9e44'],
    [46, 464, 110, 96, '#ffe066', '#f08c00'],
    [206, 424, 62, 136, '#a5d8ff', '#1971c2'],
    [332, 474, 124, 86, '#dee2e6', '#868e96'],
    [516, 452, 114, 108, '#b2f2bb', '#2b8a3e'],
  ];
  for (const [x, y, sw, sh, c1, c2] of shapes) {
    ctx.globalAlpha = 0.25;
    rr(ctx, x, y, sw, sh, 16); fillStroke(ctx, '#ffffff', c2, 4);
    ctx.fillStyle = c1; ctx.fillRect(x + 8, y + sh * 0.35, sw - 16, sh * 0.24);
  }
  ctx.globalAlpha = 1;
}

function drawMid(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  // 냉장고 내부 서리 기둥 & 메탈 선반 레일 (중간 시차 레이어)
  ctx.fillStyle = 'rgba(180, 226, 248, 0.28)';
  for (let x = 0; x < w; x += 240) {
    ctx.fillRect(x + 30, 0, 18, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 34, 0, 5, h);
    ctx.fillStyle = 'rgba(180, 226, 248, 0.28)';
  }
  // 서리 결정 점
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 18; i++) {
    const px = (i * 97 + 41) % w;
    const py = (i * 63 + 29) % h;
    ctx.beginPath(); ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}

function drawBg(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#f3fbff');
  g.addColorStop(0.55, '#daf1fc');
  g.addColorStop(1, '#bce3f7');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // 냉장고 상단 LED 조명
  const r = ctx.createRadialGradient(w / 2, 0, 30, w / 2, 0, 740);
  r.addColorStop(0, 'rgba(255,255,255,0.95)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, w, h);
}

// 모든 텍스처 생성
function buildTextures(scene) {
  mkCanvas(scene, 'bg', 720, 1280, drawBg);
  mkCanvas(scene, 'far', 720, 800, drawFar);
  mkCanvas(scene, 'mid', 720, 500, drawMid);
  mkCanvas(scene, 'floor', 120, 290, drawFloor);
  mkCanvas(scene, 'drop', 44, 56, drawDrop);
  mkCanvas(scene, 'sticker', 116, 156, drawSticker);
  mkCanvas(scene, 'spoon', 84, 176, drawSpoon);
  mkCanvas(scene, 'wrap', 176, 86, drawWrap);
  mkCanvas(scene, 'pit220', 220, 290, (c, w, h) => drawPit(c, w, h));
  mkCanvas(scene, 'pit280', 280, 290, (c, w, h) => drawPit(c, w, h));
  mkCanvas(scene, 'house', 380, 440, drawHouse);
  mkCanvas(scene, 'boxssi0', 220, 260, (c) => drawBoxssi(c, true));
  mkCanvas(scene, 'boxssi1', 220, 260, (c) => drawBoxssi(c, false));
  mkCanvas(scene, 'chaser0', 260, 360, (c) => drawChaser(c, false));
  mkCanvas(scene, 'chaser1', 260, 360, (c) => drawChaser(c, true));

  const frames = ['idle', 'blink', 'run1', 'run2', 'run3', 'run4', 'jump', 'skill', 'dead'];
  for (const d of DISHES) {
    for (const f of frames) {
      mkCanvas(scene, `${d.id}_${f}`, 180, 180, (c) => drawDish(c, d, f));
    }
  }
}
