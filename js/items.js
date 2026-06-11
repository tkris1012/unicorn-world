// たからもの(収集アイテム)の定義・配置・取得判定
import * as THREE from 'three';
import { getHeight, randomFieldPos, POND } from './world.js';

export const ITEM_TYPES = [
  { id: 'ruby',       name: 'ルビー',       emoji: '💎', color: 0xff4466, kind: 'gem',    count: 6 },
  { id: 'sapphire',   name: 'サファイア',   emoji: '🔷', color: 0x4f7dff, kind: 'gem',    count: 6 },
  { id: 'emerald',    name: 'エメラルド',   emoji: '💚', color: 0x3fd97f, kind: 'gem',    count: 6 },
  { id: 'amethyst',   name: 'アメジスト',   emoji: '💜', color: 0xb06fff, kind: 'gem',    count: 6 },
  { id: 'star',       name: 'おほしさま',   emoji: '⭐', color: 0xffe066, kind: 'star',   count: 6 },
  { id: 'heart',      name: 'ハートストーン', emoji: '💗', color: 0xff7fb5, kind: 'heart', count: 5 },
  { id: 'tulip',      name: 'チューリップ', emoji: '🌷', color: 0xff5f7d, kind: 'tulip',  count: 8 },
  { id: 'sunflower',  name: 'ひまわり',     emoji: '🌻', color: 0xffc93d, kind: 'sunflower', count: 8 },
  { id: 'sakura',     name: 'さくら',       emoji: '🌸', color: 0xffb7d9, kind: 'sakura', count: 8 },
  { id: 'apple',      name: 'りんご',       emoji: '🍎', color: 0xff4040, kind: 'apple',  count: 8 },
  { id: 'strawberry', name: 'いちご',       emoji: '🍓', color: 0xff4f6e, kind: 'strawberry', count: 8 },
  { id: 'mushroom',   name: 'きのこ',       emoji: '🍄', color: 0xff6f5e, kind: 'mushroom', count: 8 },
  { id: 'drop',       name: 'しずくのたから', emoji: '💧', color: 0x7fd9ff, kind: 'drop', count: 6, nearPond: true },
  { id: 'feather',    name: 'にじのはね',   emoji: '🪶', color: 0xffffff, kind: 'feather', count: 1, rare: true },
];

const PICKUP_DIST = 2.6;
const RESPAWN_SEC = [18, 40]; // ふつうのアイテム
const RESPAWN_RARE = 75;      // にじのはね

function buildMesh(type) {
  const g = new THREE.Group();
  const lam = (color, opts = {}) => new THREE.MeshLambertMaterial({ color, ...opts });

  switch (type.kind) {
    case 'gem': {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55),
        new THREE.MeshLambertMaterial({
          color: type.color,
          emissive: type.color,
          emissiveIntensity: 0.25,
        })
      );
      gem.scale.y = 1.4;
      g.add(gem);
      break;
    }
    case 'star': {
      const shape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 0.6 : 0.26;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = -Math.sin(a) * r;
        i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y);
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false });
      const star = new THREE.Mesh(
        geo,
        new THREE.MeshLambertMaterial({
          color: type.color,
          emissive: 0xaa8800,
          emissiveIntensity: 0.3,
        })
      );
      g.add(star);
      break;
    }
    case 'heart': {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.45);
      shape.bezierCurveTo(0.55, -0.05, 0.5, 0.45, 0, 0.18);
      shape.bezierCurveTo(-0.5, 0.45, -0.55, -0.05, 0, -0.45);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
      geo.scale(1.1, 1.1, 1);
      const heart = new THREE.Mesh(
        geo,
        new THREE.MeshLambertMaterial({
          color: type.color,
          emissive: type.color,
          emissiveIntensity: 0.2,
        })
      );
      heart.rotation.z = Math.PI;
      g.add(heart);
      break;
    }
    case 'tulip': {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), lam(0x5fbf52));
      stem.position.y = -0.4;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 8), lam(type.color));
      bloom.scale.y = 1.25;
      bloom.position.y = 0.15;
      g.add(stem, bloom);
      break;
    }
    case 'sunflower': {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), lam(0x5fbf52));
      stem.position.y = -0.45;
      const petals = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), lam(type.color));
      petals.scale.z = 0.35;
      petals.position.y = 0.15;
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), lam(0x8a5a3a));
      center.position.set(0, 0.15, 0.14);
      g.add(stem, petals, center);
      break;
    }
    case 'sakura': {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), lam(type.color));
        petal.scale.z = 0.5;
        petal.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
        g.add(petal);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), lam(0xfff3c9));
      c.position.z = 0.08;
      g.add(c);
      break;
    }
    case 'apple': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 9), lam(type.color));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.25, 5), lam(0x8a5a3a));
      stem.position.y = 0.5;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), lam(0x5fbf52));
      leaf.scale.set(1.4, 0.5, 0.7);
      leaf.position.set(0.12, 0.52, 0);
      g.add(body, stem, leaf);
      break;
    }
    case 'strawberry': {
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.65, 9), lam(type.color));
      body.rotation.x = Math.PI;
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), lam(0x5fbf52));
      top.scale.y = 0.5;
      top.position.y = 0.32;
      g.add(body, top);
      break;
    }
    case 'mushroom': {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), lam(0xfff3e0));
      stalk.position.y = -0.2;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(type.color));
      cap.position.y = 0.05;
      const dotMat = lam(0xffffff);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), dotMat);
        dot.position.set(Math.cos(a) * 0.28, 0.28, Math.sin(a) * 0.28);
        g.add(dot);
      }
      g.add(stalk, cap);
      break;
    }
    case 'drop': {
      const drop = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 10, 9),
        new THREE.MeshLambertMaterial({
          color: type.color,
          transparent: true,
          opacity: 0.85,
          emissive: 0x2288cc,
          emissiveIntensity: 0.3,
        })
      );
      drop.scale.y = 1.35;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 8), lam(type.color, { transparent: true, opacity: 0.85 }));
      tip.position.y = 0.6;
      g.add(drop, tip);
      break;
    }
    case 'feather': {
      // 7色のはねを扇形にならべる
      const RAINBOW = [0xff5f6d, 0xff9d5c, 0xffd76e, 0x8af09a, 0x7fd9ff, 0x9bb0ff, 0xc59bff];
      RAINBOW.forEach((c, i) => {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 1.0, 0.04),
          new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 })
        );
        const a = (i - 3) * 0.28;
        blade.position.set(Math.sin(a) * 0.35, 0.2, 0);
        blade.rotation.z = -a;
        g.add(blade);
      });
      break;
    }
  }
  return g;
}

// 池のほとりのランダムな位置
function pondSidePos() {
  const a = Math.random() * Math.PI * 2;
  const r = POND.r + 2 + Math.random() * 6;
  return { x: POND.x + Math.cos(a) * r, z: POND.z + Math.sin(a) * r };
}

export class ItemManager {
  // onCollect(type, isNew) を呼ぶ
  constructor(scene, onCollect) {
    this.scene = scene;
    this.onCollect = onCollect;
    this.items = [];   // { type, mesh, alive, respawnAt, phase }
    this.bursts = [];  // キラキラエフェクト
    this.time = 0;

    for (const type of ITEM_TYPES) {
      for (let i = 0; i < type.count; i++) this.spawn(type);
    }
  }

  spawn(type) {
    const p = type.nearPond ? pondSidePos() : randomFieldPos();
    const mesh = buildMesh(type);
    mesh.position.set(p.x, getHeight(p.x, p.z) + 1.1, p.z);
    this.scene.add(mesh);
    this.items.push({
      type,
      mesh,
      alive: true,
      respawnAt: 0,
      phase: Math.random() * 10,
    });
  }

  respawn(item) {
    const p = item.type.nearPond ? pondSidePos() : randomFieldPos();
    item.mesh.position.set(p.x, getHeight(p.x, p.z) + 1.1, p.z);
    item.mesh.visible = true;
    item.alive = true;
  }

  burst(pos, color) {
    const n = 22;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(n * 3);
    const velocities = [];
    for (let i = 0; i < n; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const up = 2 + Math.random() * 4;
      velocities.push(new THREE.Vector3(Math.cos(a) * (1 + Math.random() * 2), up, Math.sin(a) * (1 + Math.random() * 2)));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size: 0.35,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 0.8 });
  }

  update(dt, playerPos) {
    this.time += dt;

    for (const item of this.items) {
      if (!item.alive) {
        if (this.time >= item.respawnAt) this.respawn(item);
        continue;
      }
      // ふわふわ回転させる
      item.mesh.rotation.y += dt * 1.5;
      const baseY = getHeight(item.mesh.position.x, item.mesh.position.z) + 1.1;
      item.mesh.position.y = baseY + Math.sin(this.time * 2 + item.phase) * 0.25;

      // 取得判定
      const d = item.mesh.position.distanceTo(playerPos);
      if (d < PICKUP_DIST) {
        item.alive = false;
        item.mesh.visible = false;
        item.respawnAt =
          this.time +
          (item.type.rare
            ? RESPAWN_RARE
            : RESPAWN_SEC[0] + Math.random() * (RESPAWN_SEC[1] - RESPAWN_SEC[0]));
        this.burst(item.mesh.position, item.type.color);
        const isNew = this.onCollect(item.type);
        void isNew;
      }
    }

    // キラキラエフェクトの更新
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      const pos = b.points.geometry.attributes.position;
      for (let j = 0; j < b.velocities.length; j++) {
        const v = b.velocities[j];
        pos.setXYZ(j, pos.getX(j) + v.x * dt, pos.getY(j) + v.y * dt, pos.getZ(j) + v.z * dt);
        v.y -= 9 * dt;
      }
      pos.needsUpdate = true;
      b.points.material.opacity = Math.max(0, b.life / 0.8);
      if (b.life <= 0) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        b.points.material.dispose();
        this.bursts.splice(i, 1);
      }
    }
  }
}
