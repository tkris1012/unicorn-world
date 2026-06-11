// localStorage セーブデータ管理
const KEY = 'unicorn-world-save-v1';

const DEFAULTS = {
  totalCollected: 0,
  collected: {},   // itemId -> 個数
  outfit: {
    mane: 'pink',
    dress: 'pink',
    hat: 'none',
  },
};

export const Save = {
  data: structuredClone(DEFAULTS),

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.data = {
          ...structuredClone(DEFAULTS),
          ...parsed,
          outfit: { ...DEFAULTS.outfit, ...(parsed.outfit || {}) },
          collected: parsed.collected || {},
        };
      }
    } catch (e) {
      console.warn('セーブデータの読み込みに失敗:', e);
    }
    return this.data;
  },

  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('セーブに失敗:', e);
    }
  },

  // アイテムを拾ったとき。初めての種類なら true を返す
  addCollect(itemId) {
    const isNew = !this.data.collected[itemId];
    this.data.collected[itemId] = (this.data.collected[itemId] || 0) + 1;
    this.data.totalCollected++;
    this.save();
    return isNew;
  },

  setOutfit(part, value) {
    this.data.outfit[part] = value;
    this.save();
  },
};
