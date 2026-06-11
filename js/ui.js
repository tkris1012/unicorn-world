// HUD・ジョイスティック・ずかん・きせかえ・ポップアップ
import { ITEM_TYPES } from './items.js';
import { Save } from './save.js';
import { speak, playUnlock } from './audio.js';

// きせかえの開放条件(あつめた かず)
export const UNLOCKS = {
  mane: [
    { id: 'pink',    label: 'ピンク',   need: 0 },
    { id: 'aqua',    label: 'みずいろ', need: 5 },
    { id: 'purple',  label: 'むらさき', need: 15 },
    { id: 'gold',    label: 'きんいろ', need: 30 },
    { id: 'rainbow', label: 'にじいろ', need: 50 },
  ],
  dress: [
    { id: 'pink',   label: 'ピンク',   need: 0 },
    { id: 'aqua',   label: 'みずいろ', need: 0 },
    { id: 'yellow', label: 'きいろ',   need: 10 },
    { id: 'purple', label: 'むらさき', need: 20 },
    { id: 'mint',   label: 'ミント',   need: 35 },
  ],
  hat: [
    { id: 'none',   label: 'なし',     need: 0, emoji: '🚫' },
    { id: 'ribbon', label: 'リボン',   need: 8, emoji: '🎀' },
    { id: 'flower', label: 'おはな',   need: 25, emoji: '🌼' },
    { id: 'crown',  label: 'おうかん', need: 40, emoji: '👑' },
  ],
};

const SWATCH_CSS = {
  pink: '#ff8fc7',
  aqua: '#7fd9ff',
  purple: '#c59bff',
  gold: '#ffd76e',
  yellow: '#ffe48a',
  mint: '#9af0c8',
  rainbow: 'rainbow',
};

const SECTION_TITLES = { mane: '🦄 たてがみ', dress: '👗 ドレス', hat: '🎀 ぼうし' };

export class UI {
  constructor({ onOutfitChange }) {
    this.onOutfitChange = onOutfitChange;
    this.move = { x: 0, y: 0 };   // ジョイスティック入力(-1〜1)
    this.camDX = 0;               // カメラ回転の入力(フレームごとに消費)
    this.camDY = 0;
    this.keys = {};
    this.joyPointer = null;
    this.camPointer = null;
    this.joyOrigin = { x: 0, y: 0 };

    this.el = {
      hud: document.getElementById('hud'),
      count: document.getElementById('collect-count'),
      joystick: document.getElementById('joystick'),
      joyBase: document.getElementById('joystick-base'),
      joyStick: document.getElementById('joystick-stick'),
      popups: document.getElementById('popup-container'),
      dexPanel: document.getElementById('panel-dex'),
      dexGrid: document.getElementById('dex-grid'),
      dressPanel: document.getElementById('panel-dress'),
      dressContent: document.getElementById('dress-content'),
    };

    this.bindInput();
    this.bindPanels();
  }

  // ---------- 入力 ----------
  bindInput() {
    const canvas = document.getElementById('game');

    canvas.addEventListener('pointerdown', (e) => {
      if (e.clientX < window.innerWidth * 0.45 && this.joyPointer === null) {
        this.joyPointer = e.pointerId;
        this.joyOrigin = { x: e.clientX, y: e.clientY };
        this.el.joystick.classList.remove('hidden');
        this.el.joyBase.style.left = `${e.clientX}px`;
        this.el.joyBase.style.top = `${e.clientY}px`;
        this.moveStick(e.clientX, e.clientY);
      } else if (this.camPointer === null) {
        this.camPointer = e.pointerId;
        this.camLast = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.joyPointer) {
        this.moveStick(e.clientX, e.clientY);
      } else if (e.pointerId === this.camPointer) {
        this.camDX += e.clientX - this.camLast.x;
        this.camDY += e.clientY - this.camLast.y;
        this.camLast = { x: e.clientX, y: e.clientY };
      }
    });

    const release = (e) => {
      if (e.pointerId === this.joyPointer) {
        this.joyPointer = null;
        this.move = { x: 0, y: 0 };
        this.el.joystick.classList.add('hidden');
      } else if (e.pointerId === this.camPointer) {
        this.camPointer = null;
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    // PCでのテスト用(WASD・矢印キー)
    window.addEventListener('keydown', (e) => (this.keys[e.key.toLowerCase()] = true));
    window.addEventListener('keyup', (e) => (this.keys[e.key.toLowerCase()] = false));
  }

  moveStick(cx, cy) {
    const max = 55;
    let dx = cx - this.joyOrigin.x;
    let dy = cy - this.joyOrigin.y;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx *= max / len;
      dy *= max / len;
    }
    this.el.joyStick.style.left = `${this.joyOrigin.x + dx}px`;
    this.el.joyStick.style.top = `${this.joyOrigin.y + dy}px`;
    this.move = { x: dx / max, y: -dy / max }; // 上に倒すと前進
  }

  // キーボード入力もジョイスティックと同じ形で返す
  getMove() {
    let { x, y } = this.move;
    if (this.keys['w'] || this.keys['arrowup']) y = 1;
    if (this.keys['s'] || this.keys['arrowdown']) y = -1;
    if (this.keys['a'] || this.keys['arrowleft']) x = -1;
    if (this.keys['d'] || this.keys['arrowright']) x = 1;
    return { x, y };
  }

  consumeCamDelta() {
    const d = { x: this.camDX, y: this.camDY };
    this.camDX = 0;
    this.camDY = 0;
    return d;
  }

  // ---------- パネル ----------
  bindPanels() {
    document.getElementById('btn-dex').addEventListener('click', () => {
      this.renderDex();
      this.el.dexPanel.classList.remove('hidden');
    });
    document.getElementById('btn-dress').addEventListener('click', () => {
      this.renderDress();
      this.el.dressPanel.classList.remove('hidden');
    });
    document.querySelectorAll('.close-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
      });
    });
  }

  renderDex() {
    const grid = this.el.dexGrid;
    grid.innerHTML = '';
    const found = ITEM_TYPES.filter((t) => Save.data.collected[t.id]).length;
    const progress = document.createElement('div');
    progress.className = 'dex-progress';
    progress.textContent = `みつけた たからもの: ${found} / ${ITEM_TYPES.length}`;
    grid.appendChild(progress);

    for (const type of ITEM_TYPES) {
      const count = Save.data.collected[type.id] || 0;
      const card = document.createElement('div');
      card.className = 'dex-card' + (count ? '' : ' locked') + (type.rare ? ' rare' : '');
      card.innerHTML = count
        ? `<span class="emoji">${type.emoji}</span><span class="name">${type.name}</span><span class="count">×${count}</span>`
        : `<span class="emoji">${type.emoji}</span><span class="name">???</span><span class="count">まだみつけてない</span>`;
      if (count) {
        // タップすると なまえを よみあげる(さりげない ことばの学習)
        card.addEventListener('click', () => speak(type.name));
      }
      grid.appendChild(card);
    }
  }

  renderDress() {
    const root = this.el.dressContent;
    root.innerHTML = '';
    const total = Save.data.totalCollected;

    for (const [part, options] of Object.entries(UNLOCKS)) {
      const section = document.createElement('div');
      section.className = 'dress-section';
      const h = document.createElement('h3');
      h.textContent = SECTION_TITLES[part];
      section.appendChild(h);
      const wrap = document.createElement('div');
      wrap.className = 'dress-options';

      for (const opt of options) {
        const unlocked = total >= opt.need;
        const btn = document.createElement('button');
        btn.className =
          'dress-opt' +
          (Save.data.outfit[part] === opt.id ? ' selected' : '') +
          (unlocked ? '' : ' locked');
        const visual = opt.emoji
          ? `<span class="big-emoji">${unlocked ? opt.emoji : '🔒'}</span>`
          : `<span class="swatch ${SWATCH_CSS[opt.id] === 'rainbow' ? 'rainbow' : ''}" style="${
              SWATCH_CSS[opt.id] !== 'rainbow' ? `background:${SWATCH_CSS[opt.id]}` : ''
            }"></span>`;
        btn.innerHTML =
          visual +
          opt.label +
          (unlocked ? '' : `<span class="lock-label">あと${opt.need - total}こ あつめてね</span>`);
        if (unlocked) {
          btn.addEventListener('click', () => {
            Save.setOutfit(part, opt.id);
            this.onOutfitChange(Save.data.outfit);
            speak(opt.label);
            this.renderDress();
          });
        }
        wrap.appendChild(btn);
      }
      section.appendChild(wrap);
      root.appendChild(section);
    }
  }

  // ---------- 表示 ----------
  showHUD() {
    this.el.hud.classList.remove('hidden');
    this.updateCounter();
  }

  updateCounter() {
    this.el.count.textContent = Save.data.totalCollected;
  }

  showPopup(text, big = false) {
    const div = document.createElement('div');
    div.className = 'popup' + (big ? ' big' : '');
    div.textContent = text;
    this.el.popups.appendChild(div);
    setTimeout(() => div.remove(), big ? 3200 : 2300);
  }

  // 新しく開放されたきせかえがあれば知らせる
  checkUnlocks(prevTotal, newTotal) {
    for (const options of Object.values(UNLOCKS)) {
      for (const opt of options) {
        if (opt.need > prevTotal && opt.need <= newTotal) {
          playUnlock();
          this.showPopup(`👗 きせかえが ふえたよ! 「${opt.label}」`, true);
          speak(`きせかえが ふえたよ! ${opt.label}!`);
        }
      }
    }
  }
}
