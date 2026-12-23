// ============================================================
//  game.js  -  반찬 탈출! v2 (고속 추격전 + 5종 반찬 고유 능력)
// ============================================================

const W = 720, H = 1280;
const GROUND = 1000;
const GRAVITY = 2950;
const JUMP_V = 1040;
const DOUBLE_JUMP_V = 930;
const TRIPLE_JUMP_V = 860;
const START_SPEED = 540;
const MAX_SPEED = 1160;
const SPEED_UP = 14;
const GOAL_METERS = 1200;
const COIN_SCORE = 10;
const GOAL_BONUS = 600;

const PX = 230;
const GOAL_STOP_X = 460;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } },
};

let soundOn = store.get('banchan_sound', '1') !== '0';
let selectedId = store.get('banchan_dish', DISHES[0].id);
if (!DISHES.some(d => d.id === selectedId)) selectedId = DISHES[0].id;
function currentDish() { return DISHES.find(d => d.id === selectedId) || DISHES[0]; }

// ---------- 오프라인 Web Audio 효과음 & 박진감 BGM ----------
const AudioEngine = {
  ctx: null,
  bgmTimer: null,
  step: 0,
  bpm: 136,
  playing: false,

  ensure(scene) {
    if (!this.ctx) {
      const sctx = scene && scene.sound && scene.sound.context;
      if (sctx) this.ctx = sctx;
      else if (window.AudioContext || window.webkitAudioContext) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      try { this.ctx.resume(); } catch (e) { }
    }
    return this.ctx;
  },

  tone(scene, f0, f1, dur, type = 'square', vol = 0.11, delay = 0) {
    if (!soundOn) return;
    const ctx = this.ensure(scene);
    if (!ctx) return;
    try {
      const t = ctx.currentTime + delay;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(30, f0), t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { }
  },

  noise(scene, dur = 0.08, vol = 0.08, delay = 0) {
    if (!soundOn) return;
    const ctx = this.ensure(scene);
    if (!ctx) return;
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      const t = ctx.currentTime + delay;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(g); g.connect(ctx.destination);
      src.start(t);
    } catch (e) { }
  },

  startBgm(scene) {
    this.stopBgm();
    this.playing = true;
    this.step = 0;
    const bass = [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0];
    const lead = [523.3, 0, 659.3, 784.0, 659.3, 587.3, 523.3, 659.3,
                  587.3, 0, 698.5, 880.0, 784.0, 659.3, 587.3, 784.0];
    const tick = () => {
      if (!this.playing) return;
      if (soundOn) {
        const ctx = this.ensure(scene);
        if (ctx && ctx.state === 'running') {
          const s = this.step;
          const b = bass[s % bass.length];
          const l = lead[s % lead.length];
          // 박진감 있는 베이스
          this.tone(scene, b, b * 0.96, 0.11, 'triangle', 0.065);
          // 신나는 멜로디
          if (l > 0) this.tone(scene, l, l, 0.09, 'square', 0.032);
          // 킥 / 하이햇 리듬
          if (s % 4 === 0) this.tone(scene, 145, 48, 0.08, 'sine', 0.09);
          if (s % 2 === 1) this.noise(scene, 0.03, 0.025);
          this.step++;
        }
      }
      const interval = Math.max(90, Math.round((60000 / this.bpm) / 2));
      this.bgmTimer = setTimeout(tick, interval);
    };
    tick();
  },

  setBpm(bpm) {
    this.bpm = Phaser.Math.Clamp(bpm, 132, 182);
  },

  stopBgm() {
    this.playing = false;
    if (this.bgmTimer) { clearTimeout(this.bgmTimer); this.bgmTimer = null; }
  },
};

const SFX = {
  jump: (s, n = 1) => {
    const base = n === 1 ? 310 : (n === 2 ? 460 : 620);
    AudioEngine.tone(s, base, base * 1.9, 0.12, 'square', 0.095);
  },
  coin: (s, combo = 1) => {
    const pitch = Math.min(1.65, 1 + (combo - 1) * 0.05);
    AudioEngine.tone(s, 740 * pitch, 1080 * pitch, 0.08, 'sine', 0.10);
    AudioEngine.tone(s, 1080 * pitch, 1420 * pitch, 0.09, 'sine', 0.07, 0.045);
  },
  nearMiss: (s) => {
    AudioEngine.tone(s, 660, 1320, 0.11, 'triangle', 0.12);
    AudioEngine.tone(s, 990, 1560, 0.10, 'sine', 0.09, 0.06);
  },
  skill: (s) => {
    AudioEngine.tone(s, 260, 980, 0.18, 'sawtooth', 0.11);
    AudioEngine.tone(s, 520, 1280, 0.16, 'triangle', 0.09, 0.07);
    AudioEngine.noise(s, 0.12, 0.07);
  },
  smash: (s) => {
    AudioEngine.noise(s, 0.14, 0.13);
    AudioEngine.tone(s, 300, 90, 0.14, 'sawtooth', 0.12);
    AudioEngine.tone(s, 540, 880, 0.09, 'square', 0.07, 0.05);
  },
  shield: (s) => {
    AudioEngine.tone(s, 420, 760, 0.15, 'sine', 0.13);
    AudioEngine.tone(s, 640, 320, 0.14, 'triangle', 0.10, 0.08);
  },
  warn: (s) => {
    AudioEngine.tone(s, 640, 440, 0.10, 'sawtooth', 0.06);
  },
  hit: (s) => {
    AudioEngine.noise(s, 0.22, 0.16);
    AudioEngine.tone(s, 260, 62, 0.28, 'sawtooth', 0.15);
  },
  clear: (s) => [523, 659, 784, 1046, 1318].forEach((f, i) => AudioEngine.tone(s, f, f * 1.03, 0.18, 'triangle', 0.13, i * 0.085)),
  click: (s) => AudioEngine.tone(s, 560, 780, 0.06, 'sine', 0.09),
  select: (s) => {
    AudioEngine.tone(s, 480, 720, 0.07, 'triangle', 0.10);
    AudioEngine.tone(s, 720, 960, 0.08, 'sine', 0.09, 0.05);
  },
};

// ---------- 공통 UI 헬퍼 ----------
function txt(scene, x, y, str, size, color, extra = {}) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT, fontSize: size + 'px', fontStyle: 'bold',
    color, stroke: INK, strokeThickness: Math.max(4, Math.round(size * 0.18)),
    align: 'center', ...extra,
  }).setOrigin(0.5);
}

function makeButton(scene, x, y, w, h, label, color, cb, fontSize = 38, depth = 60) {
  const c = scene.add.container(x, y).setDepth(depth);
  const g = scene.add.graphics();
  const draw = (pressed) => {
    g.clear();
    // 하단 입체 그림자
    if (!pressed) {
      g.fillStyle(0x3b2314, 0.35);
      g.fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 24);
    }
    g.fillStyle(color, 1);
    g.lineStyle(6, 0x3b2314, 1);
    g.fillRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 24);
    g.strokeRoundedRect(-w / 2, -h / 2 + (pressed ? 4 : 0), w, h, 24);
    g.fillStyle(0xffffff, 0.25);
    g.fillRoundedRect(-w / 2 + 12, -h / 2 + 8 + (pressed ? 4 : 0), w - 24, h * 0.36, 14);
  };
  draw(false);
  const t = txt(scene, 0, -2, label, fontSize, '#ffffff');
  c.add([g, t]);
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerdown', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); draw(true); t.y = 2; });
  c.on('pointerout', () => { draw(false); t.y = -2; });
  c.on('pointerup', (p, lx, ly, ev) => { if (ev) ev.stopPropagation(); draw(false); t.y = -2; SFX.click(scene); cb(); });
  return c;
}

function soundToggle(scene, x, y, depth = 75) {
  const btn = txt(scene, x, y, soundOn ? '🔊 소리 ON' : '🔇 소리 OFF', 24, '#ffffff').setDepth(depth).setInteractive({ useHandCursor: true });
  btn.on('pointerdown', (p, lx, ly, ev) => {
    if (ev) ev.stopPropagation();
    soundOn = !soundOn;
    store.set('banchan_sound', soundOn ? '1' : '0');
    btn.setText(soundOn ? '🔊 소리 ON' : '🔇 소리 OFF');
    if (soundOn) SFX.click(scene);
  });
  return btn;
}

function addBackdrop(scene) {
  scene.add.image(W / 2, H / 2, 'bg').setDepth(0);
  scene.far = scene.add.tileSprite(0, 120, W, 800, 'far').setOrigin(0, 0).setDepth(1);
  scene.mid = scene.add.tileSprite(0, 480, W, 500, 'mid').setOrigin(0, 0).setDepth(1.5).setAlpha(0.7);
  scene.floor = scene.add.tileSprite(0, GROUND, W, H - GROUND, 'floor').setOrigin(0, 0).setDepth(2);
}

// ============================================================
//  1. Boot 씬
// ============================================================
class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    buildTextures(this);
    this.scene.start('Menu');
  }
}

// ============================================================
//  2. Menu 씬 (메인 타이틀 + 캐릭터 쇼케이스 + 반찬 선택 진입)
// ============================================================
class Menu extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    window.__scene = this;
    AudioEngine.stopBgm();
    addBackdrop(this);
    soundToggle(this, W - 108, 44);

    // 스피드 라인 연출 (배경)
    this.speedGfx = this.add.graphics().setDepth(3);

    // 타이틀 배너
    txt(this, W / 2, 132, '반찬 탈출!', 84, '#ffd43b', { strokeThickness: 13 });
    txt(this, W / 2, 208, '유통기한 괴물을 피해 냉장고를 탈출하라!', 27, '#ffffff', { strokeThickness: 6 });

    // 최고 기록 배지
    const best = parseInt(store.get('banchan_best', '0'), 10);
    const badge = this.add.graphics().setDepth(10);
    badge.fillStyle(0x3b2314, 0.82);
    badge.fillRoundedRect(W / 2 - 150, 246, 300, 48, 24);
    txt(this, W / 2, 270, `🏆 최고 기록  ${best.toLocaleString()}점`, 26, '#ffe066', { strokeThickness: 4 }).setDepth(11);

    // 현재 선택된 반찬 달리기 쇼케이스 (터치하면 선택 화면으로)
    const d = currentDish();
    this.hero = this.add.image(205, GROUND - 80, `${d.id}_run1`).setScale(1.12).setDepth(12)
      .setInteractive({ useHandCursor: true });
    this.hero.on('pointerdown', () => { SFX.click(this); this.scene.start('Select'); });

    // 현재 반찬 이름 + 능력 말풍선
    const tagBg = this.add.graphics().setDepth(11);
    tagBg.fillStyle(0xffffff, 0.94);
    tagBg.lineStyle(4, 0x3b2314, 1);
    tagBg.fillRoundedRect(70, GROUND - 242, 280, 74, 18);
    tagBg.strokeRoundedRect(70, GROUND - 242, 280, 74, 18);
    txt(this, 210, GROUND - 216, `[${d.name}] ${d.traitName}`, 22, '#d9480f', { strokeThickness: 0 }).setDepth(12);
    txt(this, 210, GROUND - 186, '눌러서 다른 반찬 고르기 👆', 18, '#5c3b1e', { strokeThickness: 0 }).setDepth(12);

    // 뒤에서 슬쩍 보이는 추격자 실루엣
    this.chaserPeek = this.add.image(42, GROUND - 135, 'chaser0').setScale(0.62).setAlpha(0.88).setDepth(9);

    // 오른쪽에서 손 흔드는 박스씨
    this.boxssi = this.add.image(W - 115, GROUND - 95, 'boxssi0').setScale(0.82).setDepth(10);
    const b = this.add.graphics().setDepth(11);
    b.fillStyle(0xffffff, 1).lineStyle(4, 0x3b2314, 1);
    b.fillRoundedRect(W - 262, GROUND - 270, 232, 76, 18);
    b.strokeRoundedRect(W - 262, GROUND - 270, 232, 76, 18);
    txt(this, W - 146, GROUND - 232, '여기야~!\n우리 집으로 와!', 21, INK, { strokeThickness: 0 }).setDepth(12);

    // 메인 버튼 2개: 달리기 시작 + 반찬 선택 (5종)
    makeButton(this, W / 2, 392, 460, 104, '🏃 달리기 시작!', 0xe64935, () => this.go(), 46, 20);
    makeButton(this, W / 2, 520, 460, 92, `🍱 반찬 선택 (5종) · ${d.name}`, 0x228be6, () => this.scene.start('Select'), 32, 20);

    // 5종 미니 미리보기 줄 (클릭 시 바로 선택 화면으로)
    const miniY = 642;
    txt(this, W / 2, miniY - 46, '출전 가능한 냉장고 반찬들 (터치해서 선택!)', 21, '#3b2314', { stroke: '#ffffff', strokeThickness: 5 }).setDepth(12);
    DISHES.forEach((dish, i) => {
      const mx = 112 + i * 124;
      const isSel = dish.id === selectedId;
      const card = this.add.graphics().setDepth(11);
      card.fillStyle(isSel ? 0xfff3bf : 0xffffff, 0.94);
      card.lineStyle(isSel ? 5 : 3, isSel ? 0xf08c00 : 0x3b2314, 1);
      card.fillRoundedRect(mx - 52, miniY - 22, 104, 104, 18);
      card.strokeRoundedRect(mx - 52, miniY - 22, 104, 104, 18);
      const img = this.add.image(mx, miniY + 26, `${dish.id}_idle`).setScale(0.52).setDepth(12)
        .setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => {
        selectedId = dish.id;
        store.set('banchan_dish', selectedId);
        SFX.select(this);
        this.scene.start('Select');
      });
    });

    // 조작 안내
    txt(this, W / 2, GROUND + 92, '화면 터치 / 스페이스 = 점프 (공중 2~3단 점프!)', 24, '#ffffff', { strokeThickness: 5 }).setDepth(12);
    txt(this, W / 2, GROUND + 134, '오른쪽 아래 스킬 버튼 / Shift = 반찬 고유 스킬!', 24, '#ffe066', { strokeThickness: 5 }).setDepth(12);
    txt(this, W / 2, H - 36, '반찬들의 하루 × 박스씨의 하루  |  v2.0', 20, '#d7f0fc', { strokeThickness: 4 }).setDepth(12);

    this.animT = 0;
    this.input.keyboard.once('keydown-SPACE', () => this.go());
    this.input.keyboard.once('keydown-ENTER', () => this.go());
  }

  go() {
    this.scene.start('Game');
  }

  update(t, dt) {
    const s = dt / 1000;
    this.animT += s;
    this.far.tilePositionX += 55 * s;
    this.mid.tilePositionX += 140 * s;
    this.floor.tilePositionX += 290 * s;

    const d = currentDish();
    const runFrames = ['run1', 'run2', 'run3', 'run4'];
    const rf = runFrames[Math.floor(this.animT * 10) % 4];
    this.hero.setTexture(`${d.id}_${rf}`);
    this.hero.y = GROUND - 80 + Math.sin(this.animT * 12) * 5;

    this.boxssi.setTexture(Math.floor(t / 340) % 2 ? 'boxssi0' : 'boxssi1');
    this.chaserPeek.setTexture(Math.floor(t / 280) % 2 ? 'chaser0' : 'chaser1');
    this.chaserPeek.x = 38 + Math.sin(this.animT * 5) * 8;

    // 가벼운 스피드 라인
    this.speedGfx.clear();
    this.speedGfx.lineStyle(3, 0xffffff, 0.35);
    for (let i = 0; i < 6; i++) {
      const lx = W - ((t * 0.6 + i * 190) % (W + 220));
      const ly = 720 + (i * 45) % 240;
      this.speedGfx.lineBetween(lx, ly, lx + 95, ly);
    }
  }
}

// ============================================================
//  3. Select 씬 (전용 반찬 선택 화면 - 5종 애니메이션 & 특성 카드)
// ============================================================
class Select extends Phaser.Scene {
  constructor() { super('Select'); }

  create() {
    window.__scene = this;
    addBackdrop(this);
    soundToggle(this, W - 108, 44);

    // 뒤로 가기 버튼
    makeButton(this, 102, 52, 152, 58, '← 메인', 0x6c757d, () => this.scene.start('Menu'), 24, 30);

    // 상단 타이틀
    txt(this, W / 2, 118, '달릴 반찬을 골라요!', 52, '#ffd43b', { strokeThickness: 10 });
    txt(this, W / 2, 168, '반찬마다 고유 능력과 필살 스킬이 달라요!', 24, '#ffffff', { strokeThickness: 5 });

    // 중앙 캐릭터 애니메이션 스테이지 배경
    const stageG = this.add.graphics().setDepth(5);
    stageG.fillStyle(0xffffff, 0.92);
    stageG.lineStyle(6, 0x3b2314, 1);
    stageG.fillRoundedRect(46, 204, W - 92, 344, 30);
    stageG.strokeRoundedRect(46, 204, W - 92, 344, 30);

    // 무대 스포트라이트
    this.stageGlow = this.add.graphics().setDepth(6);

    // 선택된 캐릭터 대형 라이브 애니메이션
    this.previewSprite = this.add.image(205, 392, `${selectedId}_run1`).setScale(1.52).setDepth(10);

    // 말풍선
    const qBg = this.add.graphics().setDepth(9);
    qBg.fillStyle(0xfff9db, 1);
    qBg.lineStyle(4, 0x3b2314, 1);
    qBg.fillRoundedRect(74, 224, 290, 56, 16);
    qBg.strokeRoundedRect(74, 224, 290, 56, 16);
    this.quoteText = txt(this, 219, 252, '', 19, INK, { strokeThickness: 0 }).setDepth(10);

    // 오른쪽: 이름 / 고유능력 / 스킬 / 스탯 바
    this.nameText = txt(this, 505, 252, '', 42, '#e64935', { strokeThickness: 7 }).setDepth(10);
    this.traitTitle = txt(this, 505, 308, '', 23, '#1971c2', { strokeThickness: 0 }).setDepth(10);
    this.traitDesc = this.add.text(505, 344, '', {
      fontFamily: FONT, fontSize: '18px', fontStyle: 'bold', color: '#3b2314',
      align: 'center', wordWrap: { width: 310 },
    }).setOrigin(0.5).setDepth(10);

    this.skillTitle = txt(this, 505, 398, '', 22, '#d9480f', { strokeThickness: 0 }).setDepth(10);
    this.skillDesc = this.add.text(505, 434, '', {
      fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#5c3b1e',
      align: 'center', wordWrap: { width: 310 },
    }).setOrigin(0.5).setDepth(10);

    // 스탯 바 그래픽 + 라벨
    this.statGfx = this.add.graphics().setDepth(10);
    const statLabels = ['스피드', '점프력', '생존력'];
    statLabels.forEach((lbl, idx) => {
      txt(this, 396, 482 + idx * 24, lbl, 17, '#3b2314', { strokeThickness: 0 }).setOrigin(0, 0.5).setDepth(10);
    });

    // ----- 5종 반찬 선택 카드 (김치, 계란말이, 멸치, 시금치, 두부) -----
    this.cards = [];
    const cardW = 124, cardH = 178, gap = 12;
    const totalW = DISHES.length * cardW + (DISHES.length - 1) * gap;
    const startX = (W - totalW) / 2 + cardW / 2;
    const cardY = 690;

    DISHES.forEach((dish, i) => {
      const cx = startX + i * (cardW + gap);
      const container = this.add.container(cx, cardY).setDepth(15);
      const bg = this.add.graphics();
      const sprite = this.add.image(0, -18, `${dish.id}_idle`).setScale(0.62);
      const nameLbl = txt(this, 0, 52, dish.name, 22, '#3b2314', { strokeThickness: 0 });
      const traitMini = txt(this, 0, 74, dish.traitName, 14, '#5c3b1e', { strokeThickness: 0 });
      const selBadge = txt(this, 0, -96, '★ 선택됨', 17, '#ffffff', { stroke: '#d9480f', strokeThickness: 5 });

      container.add([bg, sprite, nameLbl, traitMini, selBadge]);
      container.setSize(cardW, cardH).setInteractive({ useHandCursor: true });
      container.on('pointerdown', () => {
        selectedId = dish.id;
        store.set('banchan_dish', selectedId);
        SFX.select(this);
        this.refreshSelection();
      });

      this.cards.push({ dish, container, bg, sprite, nameLbl, selBadge, w: cardW, h: cardH });
    });

    // 하단 큰 출발 버튼
    this.startBtn = makeButton(this, W / 2, 878, 520, 104, '🚀 이 반찬으로 탈출 시작!', 0xe64935, () => {
      this.scene.start('Game');
    }, 38, 25);

    // 팁 안내
    txt(this, W / 2, 976, '◀ ▶ 키로 반찬 변경 · 스페이스/엔터로 바로 시작!', 21, '#ffffff', { strokeThickness: 5 }).setDepth(15);

    this.animT = 0;
    this.refreshSelection();

    // 키보드 선택 지원
    this.input.keyboard.on('keydown-LEFT', () => this.shiftSelection(-1));
    this.input.keyboard.on('keydown-RIGHT', () => this.shiftSelection(1));
    this.input.keyboard.on('keydown-SPACE', () => this.scene.start('Game'));
    this.input.keyboard.on('keydown-ENTER', () => this.scene.start('Game'));
  }

  shiftSelection(dir) {
    const idx = DISHES.findIndex(d => d.id === selectedId);
    const next = (idx + dir + DISHES.length) % DISHES.length;
    selectedId = DISHES[next].id;
    store.set('banchan_dish', selectedId);
    SFX.select(this);
    this.refreshSelection();
  }

  refreshSelection() {
    const d = currentDish();
    this.quoteText.setText(`"${d.quote}"`);
    this.nameText.setText(d.name).setColor(d.body === '#faf5ea' ? '#5c6f85' : d.body);
    this.traitTitle.setText(`✨ 고유 능력: ${d.traitName}`);
    this.traitDesc.setText(d.traitDesc);
    this.skillTitle.setText(`🔥 스킬: ${d.skillName}`);
    this.skillDesc.setText(d.skillDesc);

    // 무대 배경 원
    this.stageGlow.clear();
    const col = Phaser.Display.Color.HexStringToColor(d.accent).color;
    this.stageGlow.fillStyle(col, 0.28);
    this.stageGlow.fillCircle(205, 396, 118);

    // 스탯 바 그리기
    this.statGfx.clear();
    const vals = [d.stats.speed, d.stats.jump, d.stats.survive];
    const colors = [0xff6b6b, 0x339af0, 0x51cf66];
    vals.forEach((v, idx) => {
      const y = 474 + idx * 24;
      for (let s = 0; s < 5; s++) {
        this.statGfx.fillStyle(s < v ? colors[idx] : 0xe9ecef, 1);
        this.statGfx.lineStyle(2, 0x3b2314, 0.6);
        this.statGfx.fillRoundedRect(468 + s * 36, y, 30, 15, 5);
        this.statGfx.strokeRoundedRect(468 + s * 36, y, 30, 15, 5);
      }
    });

    // 5장 카드 하이라이트 갱신
    for (const c of this.cards) {
      const isSel = c.dish.id === selectedId;
      c.bg.clear();
      c.bg.fillStyle(isSel ? 0xfff3bf : 0xffffff, isSel ? 1 : 0.92);
      c.bg.lineStyle(isSel ? 7 : 4, isSel ? 0xf08c00 : 0x3b2314, 1);
      c.bg.fillRoundedRect(-c.w / 2, -c.h / 2, c.w, c.h, 22);
      c.bg.strokeRoundedRect(-c.w / 2, -c.h / 2, c.w, c.h, 22);
      c.selBadge.setVisible(isSel);
      c.container.setScale(isSel ? 1.07 : 0.96);
      c.container.setDepth(isSel ? 20 : 15);
    }
  }

  update(t, dt) {
    const s = dt / 1000;
    this.animT += s;
    this.far.tilePositionX += 35 * s;
    this.mid.tilePositionX += 90 * s;
    this.floor.tilePositionX += 180 * s;

    // 대형 미리보기: 달리기 -> 점프 -> 스킬 시연 순환!
    const d = currentDish();
    const cycle = this.animT % 4.0;
    let frame = 'run1';
    let py = 396;
    if (cycle < 2.2) {
      const rf = ['run1', 'run2', 'run3', 'run4'];
      frame = rf[Math.floor(this.animT * 10) % 4];
      py = 396 + Math.sin(this.animT * 14) * 5;
    } else if (cycle < 3.0) {
      frame = 'jump';
      const p = (cycle - 2.2) / 0.8;
      py = 396 - Math.sin(p * Math.PI) * 52;
    } else {
      frame = 'skill';
      py = 392 + Math.sin(this.animT * 24) * 4;
    }
    this.previewSprite.setTexture(`${d.id}_${frame}`);
    this.previewSprite.y = py;

    // 카드 아이콘 살짝 톡톡 튀기
    for (const c of this.cards) {
      const isSel = c.dish.id === selectedId;
      if (isSel) {
        const rf = ['run1', 'run2', 'run3', 'run4'];
        c.sprite.setTexture(`${c.dish.id}_${rf[Math.floor(this.animT * 8) % 4]}`);
        c.sprite.y = -20 + Math.sin(this.animT * 10) * 4;
      } else {
        c.sprite.setTexture(`${c.dish.id}_idle`);
        c.sprite.y = -18;
      }
    }
  }
}

// ============================================================
//  4. Game 씬 (본 게임: 속도감, 추격전, 고유 스킬, 콤보, 아슬아슬!)
// ============================================================
class Game extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    window.__scene = this;
    addBackdrop(this);
    this.dish = currentDish();
    this.dishId = this.dish.id;

    // 게임 상태
    this.state = 'play';
    this.speed = START_SPEED * this.dish.speedMul;
    this.speedMul = 1;
    this.dist = 0;
    this.coins = 0;
    this.bonus = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.nearMisses = 0;
    this.runTime = 0;
    this.hitStopTimer = 0;
    this.invulnTimer = 0;
    this.retried = false;

    // 추격자 위험도 (0.0 = 안전 ~ 1.0 = 잡힘!)
    this.danger = 0.24;
    this.warnCooldown = 0;

    // 캐릭터 스킬 & 보호막
    this.skillCharge = 100;       // 시작 시 100% 충전! 바로 써볼 수 있음
    this.skillActive = 0;         // 스킬 지속시간
    this.hasShield = !!this.dish.startShield;
    this.tofuDropCount = 0;
    this.springSlamReady = false;

    // 무한 모드 / 골
    this.endless = false;
    this.goalSpawned = false;
    this.nextSpawn = 0.65;
    this.pattern = 0;

    // 플레이어 물리
    this.px = PX;
    this.py = GROUND;
    this.vy = 0;
    this.jumps = 0;
    this.onGround = true;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.animT = 0;
    this.afterimageTimer = 0;

    // 오브젝트 리스트
    this.obs = [];
    this.pits = [];
    this.items = [];
    this.goal = null;

    // 플레이어 스프라이트
    this.player = this.add.image(this.px, this.py, `${this.dishId}_run1`).setOrigin(0.5, 0.94).setDepth(12);
    this.shieldGfx = this.add.graphics().setDepth(13);

    // 추격자 (유통기한 대왕 괴물 + 닫히는 냉장고 문)
    this.chaser = this.add.image(-120, GROUND - 150, 'chaser0').setDepth(14).setScale(1.06);

    // 스피드 라인 & 위험 비네트 오버레이
    this.speedGfx = this.add.graphics().setDepth(18);
    this.dangerGfx = this.add.graphics().setDepth(45);
    this.flashRect = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0).setDepth(46);

    // ---------- HUD ----------
    this.scoreTxt = txt(this, 24, 34, '점수 0', 38, '#ffffff').setOrigin(0, 0.5).setDepth(50);
    this.bestTxt = txt(this, W - 24, 30, `최고 ${parseInt(store.get('banchan_best', '0'), 10).toLocaleString()}`, 24, '#ffe066').setOrigin(1, 0.5).setDepth(50);

    // 속도 단계 & 배속 표시
    this.levelTxt = txt(this, W - 24, 64, 'LV.1 냉장고 탈출 · x1.0', 20, '#a5d8ff').setOrigin(1, 0.5).setDepth(50);

    // 참기름 카운트 + 콤보
    this.add.image(38, 84, 'drop').setScale(0.75).setDepth(50);
    this.coinTxt = txt(this, 64, 84, '0', 28, '#ffd43b').setOrigin(0, 0.5).setDepth(50);
    this.comboTxt = txt(this, W / 2, 186, '', 36, '#ffec99', { stroke: '#c92a2a', strokeThickness: 8 }).setDepth(52).setAlpha(0);

    // 위험 경고 배너 — 콤보 문구와 겹치지 않도록 아래쪽에 둔다
    this.warnTxt = txt(this, W / 2, 268, '⚠️ 위험! 유통기한 괴물이 바짝 쫓아온다!', 24, '#ff6b6b', { stroke: '#3b0a0a', strokeThickness: 6 }).setDepth(52).setAlpha(0);

    // 진행도 바 (반찬 -> 박스씨네 집)
    this.barX = 72; this.barY = 132; this.barW = W - 144;
    this.barBg = this.add.graphics().setDepth(50);
    this.barBg.fillStyle(0x3b2314, 0.55).fillRoundedRect(this.barX, this.barY, this.barW, 16, 8);
    this.barBg.lineStyle(3, 0x3b2314, 1).strokeRoundedRect(this.barX, this.barY, this.barW, 16, 8);
    this.barFill = this.add.graphics().setDepth(51);
    this.barIcon = this.add.image(this.barX, this.barY + 8, `${this.dishId}_idle`).setScale(0.28).setDepth(52);
    this.barHouse = this.add.image(this.barX + this.barW, this.barY + 4, 'boxssi0').setScale(0.24).setDepth(52);

    // 스킬 버튼 (오른쪽 하단)
    this.createSkillButton();

    // 사운드 토글 (왼쪽 하단)
    soundToggle(this, 100, H - 44, 70);

    // 시작 시 캐릭터 고유 능력 토스트 알림
    this.toast(`${this.dish.name} 출격! [${this.dish.traitName}]`, '#ffe066', 32, 340);

    // 입력 연결
    this.input.on('pointerdown', (p) => {
      if (this.state !== 'play') return;
      // 오른쪽 하단 스킬 버튼 영역이면 점프 대신 스킬 버튼 핸들러가 처리
      if (p.x > W - 210 && p.y > H - 210) return;
      this.pressJump();
    });
    this.input.keyboard.on('keydown-SPACE', () => this.pressJump());
    this.input.keyboard.on('keydown-UP', () => this.pressJump());
    this.input.keyboard.on('keydown-W', () => this.pressJump());
    this.input.keyboard.on('keydown-SHIFT', () => this.useSkill());
    this.input.keyboard.on('keydown-DOWN', () => this.useSkill());
    this.input.keyboard.on('keydown-S', () => this.useSkill());
    this.input.keyboard.on('keydown-E', () => this.useSkill());

    // BGM 시작
    AudioEngine.startBgm(this);
  }

  createSkillButton() {
    this.skillBtn = this.add.container(W - 108, H - 108).setDepth(65);
    this.skillRing = this.add.graphics();
    this.skillLabel = txt(this, 0, -10, this.dish.skillName.split(' ')[0], 22, '#ffffff', { strokeThickness: 5 });
    this.skillSub = txt(this, 0, 20, 'READY!', 18, '#fff3bf', { strokeThickness: 4 });
    this.skillBtn.add([this.skillRing, this.skillLabel, this.skillSub]);
    this.skillBtn.setSize(164, 164).setInteractive({ useHandCursor: true });
    this.skillBtn.on('pointerdown', (p, lx, ly, ev) => {
      if (ev) ev.stopPropagation();
      this.useSkill();
    });
    this.drawSkillButton();
  }

  drawSkillButton() {
    const ready = this.skillCharge >= 100 && this.skillActive <= 0;
    const g = this.skillRing;
    g.clear();
    // 배경 원
    g.fillStyle(ready ? 0xf76707 : 0x343a40, ready ? 0.96 : 0.78);
    g.lineStyle(6, ready ? 0xffe066 : 0x3b2314, 1);
    g.fillCircle(0, 0, 72);
    g.strokeCircle(0, 0, 72);

    // 충전 아크
    const pct = Phaser.Math.Clamp(this.skillCharge / 100, 0, 1);
    if (pct > 0 && !ready) {
      g.lineStyle(9, 0x74c0fc, 1);
      g.beginPath();
      g.arc(0, 0, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      g.strokePath();
    } else if (ready) {
      g.lineStyle(5, 0xffffff, 0.5);
      g.strokeCircle(0, 0, 62);
    }

    if (this.skillActive > 0) {
      this.skillSub.setText('발동 중!').setColor('#74c0fc');
    } else if (ready) {
      this.skillSub.setText('SHIFT / 탭!').setColor('#fff3bf');
    } else {
      this.skillSub.setText(`${Math.floor(this.skillCharge)}%`).setColor('#dee2e6');
    }
  }

  pressJump() {
    if (this.state !== 'play') return;
    if (this.onGround || this.coyote > 0) {
      this.doJump(JUMP_V * this.dish.jumpMul, 1);
    } else if (this.jumps < this.dish.maxJumps) {
      const v = this.jumps === 1 ? DOUBLE_JUMP_V : TRIPLE_JUMP_V;
      this.doJump(v * this.dish.jumpMul, this.jumps + 1);
    } else {
      this.jumpBuf = 0.14;
    }
  }

  doJump(v, n) {
    this.vy = -v;
    this.onGround = false;
    this.coyote = 0;
    this.jumps = n;
    this.jumpBuf = 0;
    SFX.jump(this, n);

    const col = this.dishId === 'spinach' ? 0x69db7c : (this.dishId === 'myeolchi' && n === 3 ? 0x74c0fc : 0xffffff);
    this.puff(this.px, this.py - 12, col, n >= 2 ? 11 : 7);
    if (n === 3) this.floatText(this.px, this.py - 120, '3단 점프!!', '#74c0fc', 28);
    this.tweens.add({ targets: this.player, scaleX: 0.86, scaleY: 1.18, duration: 90, yoyo: true });
  }

  useSkill() {
    if (this.state !== 'play') return;
    if (this.skillCharge < 100 || this.skillActive > 0) return;

    this.skillCharge = 0;
    SFX.skill(this);
    this.flash(0xffe066, 0.25, 180);
    this.cameras.main.shake(150, 0.008);

    const t = this.dish.skillType;
    if (t === 'flame_dash') {
      this.skillActive = 0.95;
      this.invulnTimer = Math.max(this.invulnTimer, 1.15);
      this.danger = Math.max(0, this.danger - 0.30);
      this.toast('🔥 불꽃 대시!! 장애물 돌파!', '#ff922b', 34, 300);
      this.puff(this.px, this.py - 60, 0xff6b6b, 18);
    } else if (t === 'egg_roll') {
      this.skillActive = 1.05;
      this.invulnTimer = Math.max(this.invulnTimer, 1.2);
      this.danger = Math.max(0, this.danger - 0.26);
      this.toast('🍳 대굴대굴 롤링!!', '#ffd43b', 34, 300);
      this.puff(this.px, this.py - 50, 0xffd43b, 16);
    } else if (t === 'wind_step') {
      this.skillActive = 0.85;
      this.invulnTimer = Math.max(this.invulnTimer, 1.05);
      this.vy = -520;
      this.onGround = false;
      this.jumps = 1;
      this.danger = Math.max(0, this.danger - 0.32);
      this.toast('💨 질풍 스텝!! 광속 질주!', '#74c0fc', 34, 300);
      this.puff(this.px, this.py - 50, 0x74c0fc, 16);
    } else if (t === 'spring_bounce') {
      this.skillActive = 1.0;
      this.invulnTimer = Math.max(this.invulnTimer, 1.25);
      this.vy = -1260;
      this.onGround = false;
      this.jumps = 1;
      this.springSlamReady = true;
      this.danger = Math.max(0, this.danger - 0.25);
      this.toast('🌱 새싹 슈퍼점프!!', '#69db7c', 34, 300);
      this.puff(this.px, this.py - 20, 0x69db7c, 18);
    } else if (t === 'tofu_shield') {
      this.skillActive = 0.7;
      this.hasShield = true;
      this.invulnTimer = Math.max(this.invulnTimer, 1.0);
      this.danger = Math.max(0, this.danger - 0.30);
      this.clearNearbyObstacles(300, '말랑 충격파!');
      this.toast('🛡️ 말랑 젤리 배리어!!', '#a5d8ff', 34, 300);
      this.puff(this.px, this.py - 60, 0xa5d8ff, 18);
    }
    this.drawSkillButton();
  }

  clearNearbyObstacles(radius, label) {
    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i];
      if (Math.abs(o.x - this.px) < radius) {
        this.smashObstacle(i, label);
      }
    }
  }

  smashObstacle(idx, label = '파괴! +80') {
    const o = this.obs[idx];
    if (!o) return;
    const ox = o.x, oy = o.y - o.height * 0.4;
    o.destroy();
    this.obs.splice(idx, 1);
    this.bonus += 80;
    this.addCombo(1);
    this.danger = Math.max(0, this.danger - 0.08);
    this.hitStopTimer = 0.055;
    SFX.smash(this);
    this.cameras.main.shake(130, 0.009);
    this.puff(ox, oy, 0xff922b, 16);
    this.floatText(ox, oy - 30, label, '#ff922b', 30);
  }

  addCombo(n = 1) {
    this.combo += n;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.comboTimer = 3.2;
    this.comboTxt.setText(this.combo >= 10 ? `🔥 ${this.combo} COMBO! FEVER!` : `${this.combo} COMBO!`);
    this.comboTxt.setAlpha(1).setScale(1.22);
    this.tweens.add({ targets: this.comboTxt, scale: 1, duration: 140 });
  }

  flash(color, alpha = 0.3, dur = 160) {
    this.flashRect.setFillStyle(color, alpha).setAlpha(1);
    this.tweens.killTweensOf(this.flashRect);
    this.tweens.add({ targets: this.flashRect, alpha: 0, duration: dur });
  }

  toast(msg, color = '#ffe066', size = 32, y = 320) {
    const t = txt(this, W / 2, y, msg, size, color, { strokeThickness: 7 }).setDepth(58);
    this.tweens.add({
      targets: t, y: y - 42, alpha: 0, duration: 1050, ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  floatText(x, y, msg, color = '#fff', size = 26) {
    const t = txt(this, x, y, msg, size, color, { strokeThickness: 6 }).setDepth(56);
    this.tweens.add({
      targets: t, y: y - 64, alpha: 0, duration: 760, ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  getDifficultyLevel() {
    const m = this.dist / 20;
    if (m < 200) return { lv: 1, name: '냉장고 탈출' };
    if (m < 450) return { lv: 2, name: '추격 개시!' };
    if (m < 750) return { lv: 3, name: '위험 경보!' };
    if (m < 1050) return { lv: 4, name: '극한 질주!' };
    return { lv: 5, name: '광속 탈출!' };
  }

  update(time, delta) {
    const rawDt = Math.min(delta, 40) / 1000;

    if (this.state === 'celebrate') {
      if (this.goal) this.goal.boxssi.setTexture(Math.floor(time / 240) % 2 ? 'boxssi0' : 'boxssi1');
      return;
    }
    if (this.state !== 'play' && this.state !== 'arrive') return;

    // 히트스톱 (타격감 프리즈)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= rawDt;
      return;
    }

    const dt = rawDt;
    this.runTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.warnCooldown > 0) this.warnCooldown -= dt;

    // 콤보 타이머
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTxt.setAlpha(0);
      }
    }

    // 스킬 지속 & 충전
    let skillBoost = 0;
    if (this.skillActive > 0) {
      this.skillActive -= dt;
      if (this.dish.skillType === 'flame_dash') skillBoost = 320;
      else if (this.dish.skillType === 'egg_roll') skillBoost = 250;
      else if (this.dish.skillType === 'wind_step') skillBoost = 300;
      else if (this.dish.skillType === 'spring_bounce') skillBoost = 120;
      if (this.skillActive <= 0) {
        this.player.setAngle(0);
      }
    } else if (this.state === 'play') {
      this.skillCharge = Math.min(100, this.skillCharge + dt * 11.5);
    }
    this.drawSkillButton();

    // 속도 증가
    const maxS = MAX_SPEED * this.dish.speedMul;
    const baseS = Math.min(maxS, START_SPEED * this.dish.speedMul + this.runTime * SPEED_UP);
    this.speed = baseS + skillBoost;

    // BGM 템포 가속
    const speedRatio = (this.speed - START_SPEED) / (MAX_SPEED - START_SPEED);
    AudioEngine.setBpm(136 + speedRatio * 42 + (this.danger > 0.65 ? 10 : 0));

    const dx = this.speed * this.speedMul * dt;
    this.dist += dx;

    this.scrollWorld(dx);
    this.playerPhysics(dt);
    this.updateChaser(dt, time);
    this.drawEffects(time, dt, speedRatio);

    if (this.state === 'play') {
      // 골 체크
      if (!this.endless && !this.goalSpawned && this.dist / 20 >= GOAL_METERS) {
        this.spawnGoal();
      }
      if (!this.goalSpawned) {
        this.nextSpawn -= dt;
        if (this.nextSpawn <= 0) this.spawner();
      }
      this.collisions();
      if (this.goal && this.goal.x <= GOAL_STOP_X) this.arrive();
    } else if (this.state === 'arrive') {
      this.speedMul = Math.max(0, this.speedMul - dt * 1.45);
      if (this.speedMul <= 0.02 && this.onGround) this.celebrate();
    }

    this.updateHud();
  }

  updateChaser(dt, time) {
    if (this.state !== 'play') {
      this.chaser.x = Phaser.Math.Linear(this.chaser.x, -260, dt * 4);
      return;
    }
    // 난이도가 오를수록 추격자가 조금씩 더 빨리 다가옴
    const lv = this.getDifficultyLevel().lv;
    const creep = (0.026 + lv * 0.008) * (this.skillActive > 0 ? 0 : 1);
    this.danger = Phaser.Math.Clamp(this.danger + creep * dt, 0, 1.05);

    // 추격자 X 위치 (-120 안전 ~ PX-65 코앞!)
    const targetX = -115 + this.danger * (PX + 35);
    this.chaser.x = Phaser.Math.Linear(this.chaser.x, targetX, dt * 6);
    this.chaser.y = GROUND - 154 + Math.sin(time * 0.015) * 10;
    const chompRate = this.danger > 0.65 ? 140 : 260;
    this.chaser.setTexture(Math.floor(time / chompRate) % 2 ? 'chaser0' : 'chaser1');

    // 위험 경고 연출
    if (this.danger > 0.65) {
      const pulse = 0.45 + 0.55 * Math.sin(time * 0.018);
      this.warnTxt.setAlpha(pulse);
      if (this.warnCooldown <= 0) {
        SFX.warn(this);
        this.warnCooldown = 0.9;
      }
    } else {
      this.warnTxt.setAlpha(0);
    }

    // 추격자에게 잡힘!
    if (this.danger >= 1.0) {
      if (this.hasShield || this.invulnTimer > 0) {
        this.consumeShield('유통기한 괴물 격퇴!');
        this.danger = 0.35;
      } else {
        this.die('유통기한 괴물에게 잡혔어요!');
      }
    }
  }

  drawEffects(time, dt, speedRatio) {
    // 1) 스피드 라인 (속도가 높거나 스킬 발동 중 강해짐)
    this.speedGfx.clear();
    const intensity = Phaser.Math.Clamp(speedRatio + (this.skillActive > 0 ? 0.65 : 0), 0.15, 1.3);
    const count = Math.floor(6 + intensity * 14);
    for (let i = 0; i < count; i++) {
      const seed = i * 173.7;
      const lx = W - ((time * (1.2 + intensity * 0.9) + seed * 11) % (W + 300));
      const ly = 160 + ((seed * 37) % (GROUND - 190));
      const len = 70 + intensity * 130;
      const col = this.skillActive > 0
        ? Phaser.Display.Color.HexStringToColor(this.dish.accent).color
        : 0xffffff;
      this.speedGfx.lineStyle(this.skillActive > 0 ? 4 : 2.5, col, Math.min(0.65, 0.18 + intensity * 0.32));
      this.speedGfx.lineBetween(lx, ly, lx + len, ly);
    }

    // 2) 고속/스킬 잔상 (Afterimage)
    this.afterimageTimer -= dt;
    if ((speedRatio > 0.45 || this.skillActive > 0) && this.afterimageTimer <= 0) {
      this.afterimageTimer = this.skillActive > 0 ? 0.045 : 0.085;
      const ghost = this.add.image(this.player.x, this.player.y, this.player.texture.key)
        .setOrigin(0.5, 0.94).setDepth(11)
        .setAngle(this.player.angle)
        .setAlpha(this.skillActive > 0 ? 0.5 : 0.25)
        .setTint(Phaser.Display.Color.HexStringToColor(this.dish.accent).color);
      this.tweens.add({
        targets: ghost, x: ghost.x - 75, alpha: 0, duration: 220,
        onComplete: () => ghost.destroy(),
      });
    }

    // 3) 두부/보호막 젤리 링
    this.shieldGfx.clear();
    if (this.hasShield) {
      const r = 74 + Math.sin(time * 0.01) * 4;
      this.shieldGfx.fillStyle(0xa5d8ff, 0.22);
      this.shieldGfx.lineStyle(5, 0x74c0fc, 0.85);
      this.shieldGfx.fillCircle(this.px, this.py - 68, r);
      this.shieldGfx.strokeCircle(this.px, this.py - 68, r);
    }

    // 4) 위험 비네트 (화면 가장자리 붉은 경고)
    this.dangerGfx.clear();
    if (this.danger > 0.6) {
      const a = (this.danger - 0.6) * 1.1 * (0.65 + 0.35 * Math.sin(time * 0.016));
      this.dangerGfx.lineStyle(26, 0xff2b2b, Math.min(0.65, a));
      this.dangerGfx.strokeRect(0, 0, W, H);
    }
  }

  scrollWorld(dx) {
    this.far.tilePositionX += dx * 0.2;
    this.mid.tilePositionX += dx * 0.5;
    this.floor.tilePositionX += dx;

    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i];
      o.x -= dx * (o.extraSpeed || 1);
      if (o.bob) o.y = o.baseY + Math.sin(this.runTime * 7 + o.bobPhase) * 18;
      if (o.x < -220) { o.destroy(); this.obs.splice(i, 1); }
    }
    for (let i = this.pits.length - 1; i >= 0; i--) {
      const p = this.pits[i];
      p.x -= dx;
      p.img.x = p.x;
      if (p.x + p.w < -60) { p.img.destroy(); this.pits.splice(i, 1); }
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const c = this.items[i];
      c.x -= dx;
      if (c.x < -80) { c.destroy(); this.items.splice(i, 1); }
    }
    if (this.goal) {
      this.goal.x -= dx;
      this.goal.house.x = this.goal.x + 185;
      this.goal.boxssi.x = this.goal.x - 16;
    }
  }

  spawner() {
    const lv = this.getDifficultyLevel().lv;
    const x = W + 150;
    const p = this.pattern++;
    const gapTime = Math.max(0.72, 1.38 - lv * 0.12 - (this.speed - START_SPEED) / 1900);

    const roll = Phaser.Math.Between(0, 99);
    if (p === 0) {
      // 초반 워밍업: 스티커 + 참기름 아크
      this.spawnObstacle('sticker', x);
      this.coinArc(x, 5, 250, 170);
      this.nextSpawn = 1.25;
    } else if (roll < 22) {
      // 스티커 + 동전
      this.spawnObstacle('sticker', x);
      this.coinArc(x, 5, 260, 185);
      this.nextSpawn = gapTime;
    } else if (roll < 42) {
      // 날아오는 숟가락 (LV 2부터 더 빠르게!)
      const sp = this.spawnObstacle('spoon', x);
      if (lv >= 2) { sp.extraSpeed = 1.18; this.showWarningMark(GROUND - 90); }
      this.coinArc(x, 5, 260, 210);
      this.nextSpawn = gapTime;
    } else if (roll < 58) {
      // 주방 랩 + 연속 스티커
      this.spawnObstacle('wrap', x);
      if (lv >= 3) this.spawnObstacle('sticker', x + 310);
      this.coinLine(x - 40, 4, 58, GROUND - 150);
      this.nextSpawn = gapTime + (lv >= 3 ? 0.35 : 0);
    } else if (roll < 74) {
      // 선반 구멍 점프
      const pw = lv >= 3 ? 280 : 220;
      this.spawnPit(pw, x);
      this.coinArc(x + pw / 2, 5, pw + 90, 185);
      this.nextSpawn = gapTime + 0.25;
    } else if (roll < 88) {
      // 공중 부유 숟가락 + 바닥 장애물 콤보!
      const highSpoon = this.spawnObstacle('spoon', x);
      highSpoon.y = GROUND - 205;
      highSpoon.baseY = highSpoon.y;
      highSpoon.bob = true;
      highSpoon.bobPhase = Math.random() * 6;
      this.coinLine(x - 60, 4, 54, GROUND - 65);
      this.nextSpawn = gapTime;
    } else {
      // 고속 2연속 장애물!
      this.spawnObstacle('sticker', x);
      this.spawnObstacle('wrap', x + 340);
      this.coinArc(x + 170, 5, 260, 200);
      this.nextSpawn = gapTime + 0.42;
    }
  }

  showWarningMark(y) {
    const w = txt(this, W - 44, y, '⚠️', 42, '#ffec99').setDepth(55);
    this.tweens.add({ targets: w, alpha: 0, scale: 1.3, duration: 480, onComplete: () => w.destroy() });
  }

  spawnObstacle(type, x) {
    const o = this.add.image(x, GROUND, type).setOrigin(0.5, 1).setDepth(6);
    o.obsType = type;
    o.nearMissed = false;
    o.extraSpeed = 1;
    if (type === 'sticker') { o.hw = 38; o.hh = 112; }
    else if (type === 'spoon') { o.hw = 28; o.hh = 136; }
    else { o.hw = 66; o.hh = 62; }
    this.obs.push(o);
    return o;
  }

  spawnPit(w, x) {
    const img = this.add.image(x, GROUND, w >= 260 ? 'pit280' : 'pit220').setOrigin(0, 0).setDepth(3);
    this.pits.push({ x, w, img, nearMissed: false });
  }

  coinAt(x, y) {
    const c = this.add.image(x, y, 'drop').setDepth(5);
    this.items.push(c);
  }

  coinArc(cx, n, span, peak) {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      this.coinAt(cx + u * span / 2, GROUND - 65 - (1 - u * u) * peak);
    }
  }

  coinLine(x, n, gap, y = GROUND - 70) {
    for (let i = 0; i < n; i++) this.coinAt(x + i * gap, y);
  }

  spawnGoal() {
    this.goalSpawned = true;
    const gx = W + 220;
    const house = this.add.image(gx + 185, GROUND + 10, 'house').setOrigin(0.5, 1).setDepth(4);
    const boxssi = this.add.image(gx - 16, GROUND + 6, 'boxssi0').setOrigin(0.5, 1).setScale(0.84).setDepth(7);
    this.goal = { x: gx, house, boxssi };
  }

  overGap() {
    return this.pits.some(p => this.px > p.x + 22 && this.px < p.x + p.w - 22);
  }

  playerPhysics(dt) {
    if (this.jumpBuf > 0) this.jumpBuf -= dt;
    const gap = this.overGap();

    if (this.onGround && gap) {
      this.onGround = false;
      this.coyote = 0.09;
    }

    if (!this.onGround) {
      if (this.coyote > 0) this.coyote -= dt;
      this.vy += GRAVITY * dt;
      const prevY = this.py;
      this.py += this.vy * dt;
      if (!gap && prevY <= GROUND + 14 && this.py >= GROUND) {
        this.py = GROUND;
        this.land();
      }
      if (this.py > H + 120) {
        if (this.hasShield) {
          this.consumeShield('말랑 구출 점프!');
          this.py = GROUND - 40;
          this.vy = -1050;
          this.jumps = 1;
        } else {
          this.die('냉장고 틈으로 떨어졌어요!');
        }
      }
    }

    this.player.x = this.px;
    this.player.y = this.py;

    // 캐릭터 살아있는 애니메이션!
    if (this.state === 'dead') {
      this.player.setTexture(`${this.dishId}_dead`);
    } else if (this.skillActive > 0) {
      this.player.setTexture(`${this.dishId}_skill`);
      if (this.dishId === 'egg') this.player.angle += 920 * dt;
      else this.player.setAngle(10);
    } else if (!this.onGround) {
      this.player.setTexture(`${this.dishId}_jump`);
      this.player.setAngle(Phaser.Math.Clamp(this.vy * 0.012, -12, 12));
    } else {
      this.animT += dt * (this.speed / 58);
      const frames = ['run1', 'run2', 'run3', 'run4'];
      this.player.setTexture(`${this.dishId}_${frames[Math.floor(this.animT) % 4]}`);
      this.player.setAngle(3 + Math.sin(this.animT * 1.5) * 3);
    }

    // 무적 깜빡임
    this.player.setAlpha(this.invulnTimer > 0 && this.skillActive <= 0 ? (Math.floor(this.runTime * 18) % 2 ? 0.55 : 1) : 1);
  }

  land() {
    this.vy = 0;
    this.onGround = true;
    this.jumps = 0;
    this.coyote = 0;
    this.puff(this.px, GROUND - 4, this.dishId === 'spinach' ? 0x69db7c : 0xd0ebff, 6);
    this.tweens.add({ targets: this.player, scaleX: 1.14, scaleY: 0.86, duration: 85, yoyo: true });

    // 시금치 새싹 슈퍼점프 착지 충격파!
    if (this.springSlamReady) {
      this.springSlamReady = false;
      this.cameras.main.shake(150, 0.008);
      this.clearNearbyObstacles(260, '새싹 충격파!');
      this.puff(this.px, GROUND - 10, 0x69db7c, 16);
    }

    if (this.jumpBuf > 0) this.pressJump();
  }

  consumeShield(msg = '말랑 보호막 방어!') {
    this.hasShield = false;
    this.invulnTimer = 1.25;
    this.hitStopTimer = 0.065;
    SFX.shield(this);
    this.flash(0xa5d8ff, 0.35, 200);
    this.cameras.main.shake(180, 0.011);
    this.puff(this.px, this.py - 60, 0x74c0fc, 20);
    this.floatText(this.px, this.py - 125, msg, '#74c0fc', 30);
  }

  collisions() {
    const px = this.px, py = this.py - 56;
    const prx = 34, pry = 48;

    // 1) 참기름 방울 획득
    for (let i = this.items.length - 1; i >= 0; i--) {
      const c = this.items[i];
      if (Math.abs(c.x - px) < 62 && Math.abs(c.y - py) < 68) {
        this.coins++;
        this.bonus += Math.round(COIN_SCORE * (this.dish.coinMul - 1));
        this.addCombo(1);
        this.skillCharge = Math.min(100, this.skillCharge + 6.5);
        this.danger = Math.max(0, this.danger - 0.018);

        // 두부: 12개마다 보호막 자동 재충전!
        if (this.dishId === 'tofu' && !this.hasShield) {
          this.tofuDropCount++;
          if (this.tofuDropCount >= 12) {
            this.tofuDropCount = 0;
            this.hasShield = true;
            SFX.shield(this);
            this.floatText(this.px, this.py - 130, '🛡️ 말랑 보호막 충전!', '#74c0fc', 26);
          }
        }

        SFX.coin(this, this.combo);
        this.puff(c.x, c.y, 0xffd43b, 6);
        c.destroy();
        this.items.splice(i, 1);
      }
    }

    // 2) 장애물 충돌 & 아슬아슬(Near-Miss) & 시금치 밟기
    const nearMargin = this.dishId === 'myeolchi' ? 105 : 78;
    for (let i = this.obs.length - 1; i >= 0; i--) {
      const o = this.obs[i];
      const oy = o.y - o.hh / 2;
      const dx = Math.abs(o.x - px);
      const dy = Math.abs(oy - py);

      // 충돌 판정
      if (dx < prx + o.hw && dy < pry + o.hh / 2) {
        // 김치/계란말이 스킬 돌진 시 장애물 파괴!
        if (this.skillActive > 0 && (this.dish.skillType === 'flame_dash' || this.dish.skillType === 'egg_roll')) {
          this.smashObstacle(i, this.dishId === 'kimchi' ? '🔥 불꽃 돌파! +80' : '🍳 롤링 격파! +80');
          continue;
        }
        // 시금치: 위에서 내려오며 장애물 밟기 -> 탱글 바운스!
        if (this.dishId === 'spinach' && this.vy > 0 && this.py < o.y - o.hh * 0.35) {
          this.vy = -JUMP_V * 1.12;
          this.jumps = 1;
          this.smashObstacle(i, '🌱 탱글 바운스! +80');
          continue;
        }
        // 무적 상태면 통과
        if (this.invulnTimer > 0) continue;

        // 보호막 방어
        if (this.hasShield) {
          this.consumeShield();
          this.smashObstacle(i, '🛡️ 방어 반격!');
          continue;
        }

        // 충돌 사망!
        this.die(o.obsType === 'sticker' ? '유통기한 D-0에 부딪혔어요!' :
                 o.obsType === 'spoon' ? '화난 숟가락에 부딪혔어요!' : '주방 랩에 걸렸어요!');
        return;
      }

      // 아슬아슬! (Near-Miss): 장애물을 막 스쳐 지나갈 때!
      if (!o.nearMissed && o.x < px - 15 && o.x > px - 95) {
        if (dy < pry + o.hh / 2 + nearMargin) {
          o.nearMissed = true;
          this.nearMisses++;
          const bonusPts = this.dishId === 'myeolchi' ? 75 : 50;
          this.bonus += bonusPts;
          this.addCombo(1);
          this.danger = Math.max(0, this.danger - 0.12);
          this.skillCharge = Math.min(100, this.skillCharge + 10);
          SFX.nearMiss(this);
          this.flash(0x74c0fc, 0.18, 120);
          this.floatText(this.px + 20, this.py - 125, `⚡ 아슬아슬! +${bonusPts}`, '#74c0fc', 28);
        }
      }
    }
  }

  die(cause) {
    if (this.state === 'dead') return;
    this.state = 'dead';
    this.hitStopTimer = 0.085;
    AudioEngine.stopBgm();
    this.player.setTexture(`${this.dishId}_dead`);
    this.player.setAlpha(1);
    SFX.hit(this);
    this.flash(0xff2b2b, 0.42, 260);
    this.cameras.main.shake(280, 0.018);
    this.puff(this.px, this.py - 50, 0xff6b6b, 20);
    this.time.delayedCall(560, () => this.gameOver(cause));
  }

  gameOver(cause) {
    const sc = this.score();
    const best = parseInt(store.get('banchan_best', '0'), 10);
    const isNew = sc > best;
    if (isNew) store.set('banchan_best', sc);

    this.showPanel({
      title: '앗, 잡혔다!',
      titleColor: '#ff6b6b',
      sub: cause || `${this.dish.name}가 냉장고에서 넘어진 것 같아요...`,
      lines: [
        `점수  ${sc.toLocaleString()}점${isNew ? '  🎉 신기록!' : ''}`,
        `최고 기록  ${Math.max(sc, best).toLocaleString()}점`,
        `참기름 ${this.coins}개 · 아슬아슬 ${this.nearMisses}회 · 최대 ${this.maxCombo}콤보`,
      ],
      buttons: [
        { label: '🔄 다시 달리기', color: 0xe64935, cb: () => this.retry() },
        { label: '🍱 반찬 바꾸기', color: 0x228be6, cb: () => this.scene.start('Select') },
        { label: '🏠 메인으로', color: 0x6c757d, cb: () => this.scene.start('Menu') },
      ],
    });
    this.input.keyboard.once('keydown-SPACE', () => this.retry());
  }

  retry() {
    if (this.retried) return;
    this.retried = true;
    this.scene.restart();
  }

  arrive() {
    this.state = 'arrive';
    this.obs.forEach(o => o.destroy()); this.obs = [];
    this.items.forEach(c => c.destroy()); this.items = [];
    this.danger = 0;
    this.warnTxt.setAlpha(0);
  }

  celebrate() {
    this.state = 'celebrate';
    AudioEngine.stopBgm();
    this.bonus += GOAL_BONUS;
    SFX.clear(this);
    this.player.setTexture(`${this.dishId}_idle`).setAngle(0);
    this.tweens.add({ targets: this.player, y: GROUND - 38, duration: 220, yoyo: true, repeat: 4 });
    for (let i = 0; i < 6; i++) {
      this.time.delayedCall(i * 150, () => {
        this.puff(Phaser.Math.Between(120, W - 120), Phaser.Math.Between(240, 620),
          [0xff6b6b, 0xffd43b, 0x69db7c, 0x74c0fc, 0xff922b][i % 5], 16);
      });
    }
    const sc = this.score();
    const best = parseInt(store.get('banchan_best', '0'), 10);
    if (sc > best) store.set('banchan_best', sc);

    this.time.delayedCall(1050, () => {
      this.showPanel({
        title: '🎉 탈출 성공!!',
        titleColor: '#ffd43b',
        sub: `${this.dish.name}가 박스씨네 집에 무사히 도착했어요!`,
        lines: [
          `보너스 +${GOAL_BONUS}점 포함  총 ${sc.toLocaleString()}점`,
          `참기름 ${this.coins}개 · 아슬아슬 ${this.nearMisses}회 · 최대 ${this.maxCombo}콤보`,
        ],
        buttons: [
          { label: '⚡ 계속 달리기 (무한)', color: 0x37b24d, cb: () => this.continueRun() },
          { label: '🍱 다른 반찬으로 도전', color: 0x228be6, cb: () => this.scene.start('Select') },
          { label: '🏠 메인으로', color: 0x6c757d, cb: () => this.scene.start('Menu') },
        ],
      });
    });
  }

  continueRun() {
    this.panel.destroy();
    if (this.goal) { this.goal.house.destroy(); this.goal.boxssi.destroy(); this.goal = null; }
    this.endless = true;
    this.goalSpawned = false;
    this.speedMul = 1;
    this.danger = 0.25;
    this.state = 'play';
    this.nextSpawn = 0.9;
    AudioEngine.startBgm(this);
  }

  showPanel(o) {
    this.panel = this.add.container(0, 0).setDepth(80);
    this.panel.add(this.add.rectangle(W / 2, H / 2, W, H, 0x0e1824, 0.62));
    const pw = 610, ph = 290 + o.lines.length * 46 + o.buttons.length * 94;
    const py = H / 2;
    const box = this.add.graphics();
    box.fillStyle(0xfffef8, 1).lineStyle(8, 0x3b2314, 1);
    box.fillRoundedRect(W / 2 - pw / 2, py - ph / 2, pw, ph, 32);
    box.strokeRoundedRect(W / 2 - pw / 2, py - ph / 2, pw, ph, 32);
    this.panel.add(box);

    let y = py - ph / 2 + 70;
    this.panel.add(txt(this, W / 2, y, o.title, 54, o.titleColor, { strokeThickness: 9 }));
    y += 58;
    this.panel.add(txt(this, W / 2, y, o.sub, 23, INK, { strokeThickness: 0 }));
    y += 54;
    for (const line of o.lines) {
      this.panel.add(txt(this, W / 2, y, line, 24, '#4a321e', { strokeThickness: 0 }));
      y += 44;
    }
    y += 38;
    for (const b of o.buttons) {
      const btn = makeButton(this, W / 2, y, 450, 78, b.label, b.color, b.cb, 30, 85);
      this.panel.add(btn);
      y += 92;
    }
  }

  score() {
    const feverBonus = this.combo >= 10 ? 1.2 : 1.0;
    return Math.floor((Math.floor(this.dist / 20) + this.coins * COIN_SCORE + this.bonus) * feverBonus);
  }

  updateHud() {
    const sc = this.score();
    this.scoreTxt.setText(`점수 ${sc.toLocaleString()}`);
    const best = Math.max(sc, parseInt(store.get('banchan_best', '0'), 10));
    this.bestTxt.setText(`최고 ${best.toLocaleString()}`);
    this.coinTxt.setText(String(this.coins));

    const lvInfo = this.getDifficultyLevel();
    const mul = (this.speed / START_SPEED).toFixed(1);
    this.levelTxt.setText(`LV.${lvInfo.lv} ${lvInfo.name} · x${mul}`);

    const p = this.endless ? 1 : Math.min(1, (this.dist / 20) / GOAL_METERS);
    this.barFill.clear();
    if (p > 0.01) {
      this.barFill.fillStyle(0xffd43b, 1).fillRoundedRect(this.barX + 2, this.barY + 2, (this.barW - 4) * p, 12, 6);
    }
    this.barIcon.x = this.barX + this.barW * p;
  }

  puff(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const c = this.add.circle(x, y, Phaser.Math.Between(5, 11), color, 0.92).setDepth(30);
      const a = Math.random() * Math.PI * 2;
      const spd = Phaser.Math.Between(50, 175);
      this.tweens.add({
        targets: c,
        x: x + Math.cos(a) * spd,
        y: y + Math.sin(a) * spd - 20,
        alpha: 0, scale: 0.2, duration: Phaser.Math.Between(240, 420),
        onComplete: () => c.destroy(),
      });
    }
  }
}

// ============================================================
//  게임 시작
// ============================================================
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W, height: H,
  backgroundColor: '#dff3fc',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Boot, Menu, Select, Game],
});
window.__game = game;
