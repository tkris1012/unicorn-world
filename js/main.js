// ゲーム全体の起動とメインループ
import * as THREE from 'three';
import { World } from './world.js';
import { Player } from './player.js';
import { ItemManager } from './items.js';
import { UI } from './ui.js';
import { Save } from './save.js';
import { initAudio, playPickup, playDiscover, speak } from './audio.js';

// ---------- 基本セットアップ ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3ff);
scene.fog = new THREE.Fog(0xcfe9ff, 70, 240);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  600
);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- ゲームオブジェクト ----------
Save.load();

const world = new World(scene);
const player = new Player(scene);
player.setOutfit(Save.data.outfit);

const ui = new UI({
  onOutfitChange: (outfit) => player.setOutfit(outfit),
});

const items = new ItemManager(scene, (type) => {
  const prevTotal = Save.data.totalCollected;
  const isNew = Save.addCollect(type.id);
  ui.updateCounter();
  if (isNew) {
    playDiscover();
    ui.showPopup(`✨ あたらしい たからもの! ${type.emoji} ${type.name}`, true);
    speak(`${type.name}、みつけた!`); // ことばの読み上げ(学習要素)
  } else {
    playPickup();
    ui.showPopup(`${type.emoji} ${type.name}`);
    // ときどき なまえを よみあげる
    if (Math.random() < 0.25) speak(type.name);
  }
  ui.checkUnlocks(prevTotal, Save.data.totalCollected);
  return isNew;
});

// ---------- カメラ追従 ----------
let camYaw = Math.PI;     // プレイヤーの後ろから
let camPitch = 0.35;      // 見下ろし角度
const camPos = new THREE.Vector3(0, 8, -12);

function updateCamera(dt) {
  const d = ui.consumeCamDelta();
  camYaw -= d.x * 0.006;
  camPitch = THREE.MathUtils.clamp(camPitch + d.y * 0.004, 0.12, 0.9);

  const dist = 13;
  const target = player.position;
  const offX = Math.sin(camYaw) * Math.cos(camPitch) * dist;
  const offY = Math.sin(camPitch) * dist + 2.5;
  const offZ = Math.cos(camYaw) * Math.cos(camPitch) * dist;
  const desired = new THREE.Vector3(target.x + offX, target.y + offY, target.z + offZ);
  camPos.lerp(desired, Math.min(1, dt * 5));
  camera.position.copy(camPos);
  camera.lookAt(target.x, target.y + 3, target.z);
}

// ---------- メインループ ----------
const clock = new THREE.Clock();
let started = false;

function tick(dt) {
  if (started) {
    const mv = ui.getMove();
    // ジョイスティックの向きをカメラ基準のワールド方向へ変換
    const moveDir = new THREE.Vector3(mv.x, 0, mv.y);
    if (moveDir.lengthSq() > 1) moveDir.normalize();
    moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), camYaw + Math.PI);
    player.update(dt, moveDir);
    items.update(dt, player.position);
  }

  world.update(dt);
  updateCamera(dt);
  renderer.render(scene, camera);
}

function loop() {
  requestAnimationFrame(loop);
  tick(Math.min(clock.getDelta(), 0.05));
}
loop();

// 開発・テスト用フック(rAFが止まる環境でも手動でフレームを進められる)
window.__game = {
  tick,
  renderer,
  scene,
  camera,
  player,
  items,
  ui,
  save: Save,
  isStarted: () => started,
};

// ---------- スタート画面 ----------
document.getElementById('start-btn').addEventListener('click', () => {
  initAudio();
  // スマホで全画面+横向きに固定(できる端末のみ。失敗してもゲームはすぐ始める)
  if (document.documentElement.requestFullscreen) {
    document.documentElement
      .requestFullscreen()
      .then(() => screen.orientation.lock('landscape'))
      .catch(() => {
        /* 非対応の端末では何もしない */
      });
  }
  document.getElementById('start-overlay').classList.add('hidden');
  ui.showHUD();
  started = true;
  speak('ようこそ、ユニコーンワールドへ!たからものを あつめよう!');
});
