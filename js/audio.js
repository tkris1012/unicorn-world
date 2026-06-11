// 効果音(WebAudio)と ことばの読み上げ(speechSynthesis)
let ctx = null;

export function initAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('WebAudio が使えません:', e);
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.05);
}

// ふつうのアイテムを拾ったときのチャイム
export function playPickup() {
  if (!ctx) return;
  tone(880, 0, 0.18, 'sine');
  tone(1320, 0.07, 0.22, 'sine', 0.12);
}

// 新しい種類を見つけたときのファンファーレ
export function playDiscover() {
  if (!ctx) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => tone(f, i * 0.09, 0.3, 'triangle', 0.16));
  tone(1568, 0.4, 0.5, 'sine', 0.1);
}

// きせかえが増えたときのキラキラ音
export function playUnlock() {
  if (!ctx) return;
  const notes = [784, 988, 1175, 1568, 1976];
  notes.forEach((f, i) => tone(f, i * 0.07, 0.25, 'sine', 0.13));
}

// ことばの読み上げ(さりげない学習要素)
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 0.95;
    u.pitch = 1.15;
    const voice = speechSynthesis
      .getVoices()
      .find((v) => v.lang && v.lang.startsWith('ja'));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  } catch (e) {
    console.warn('読み上げに失敗:', e);
  }
}
