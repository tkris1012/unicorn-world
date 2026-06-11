// フィールド(地形・木・花・池・にじ・くも・ちょうちょ)
import * as THREE from 'three';

export const FIELD_RADIUS = 180; // 移動できる範囲
export const POND = { x: 60, z: -50, r: 22 };

// なだらかな丘の高さ。池のまわりはくぼませる
export function getHeight(x, z) {
  let h =
    2.2 * Math.sin(x * 0.018) * Math.cos(z * 0.022) +
    1.4 * Math.sin(x * 0.045 + 1.3) * Math.sin(z * 0.038 + 0.7) +
    0.5 * Math.sin(x * 0.11 + 2.1) * Math.cos(z * 0.09);
  const dx = x - POND.x;
  const dz = z - POND.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d < POND.r * 1.6) {
    const t = Math.max(0, 1 - d / (POND.r * 1.6));
    h -= 3.5 * t * t;
  }
  return h;
}

const WATER_LEVEL = getHeight(POND.x, POND.z) + 1.2;

export function isInPond(x, z) {
  const dx = x - POND.x;
  const dz = z - POND.z;
  return Math.sqrt(dx * dx + dz * dz) < POND.r && getHeight(x, z) < WATER_LEVEL - 0.3;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

// フィールド内のランダムな場所(池の中は避ける)
export function randomFieldPos(maxR = FIELD_RADIUS * 0.92) {
  for (let i = 0; i < 20; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * maxR;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!isInPond(x, z)) return { x, z };
  }
  return { x: 0, z: 0 };
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;
    this.butterflies = [];

    this.buildLights();
    this.buildTerrain();
    this.buildWater();
    this.buildTrees();
    this.buildFlowers();
    this.buildGrassTufts();
    this.buildRocks();
    this.buildRainbow();
    this.buildClouds();
    this.buildButterflies();
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xfff3e0, 0x88c070, 0.95));
    const sun = new THREE.DirectionalLight(0xfff5d6, 1.1);
    sun.position.set(60, 100, 40);
    this.scene.add(sun);
  }

  buildTerrain() {
    const size = FIELD_RADIUS * 2.6;
    const seg = 130;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = [];
    const grassLow = new THREE.Color(0x7ed26a);
    const grassHigh = new THREE.Color(0xb6ef8e);
    const sand = new THREE.Color(0xf2e3a8);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = getHeight(x, z);
      pos.setY(i, h);
      const c = new THREE.Color();
      if (h < WATER_LEVEL + 0.5) {
        c.copy(sand);
      } else {
        c.lerpColors(grassLow, grassHigh, THREE.MathUtils.clamp((h + 2) / 7, 0, 1));
        // ほんのり色むらをつける
        c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.04);
      }
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.scene.add(new THREE.Mesh(geo, mat));
  }

  buildWater() {
    const geo = new THREE.CircleGeometry(POND.r, 36);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({
      color: 0x6fd2ff,
      transparent: true,
      opacity: 0.8,
    });
    this.water = new THREE.Mesh(geo, mat);
    this.water.position.set(POND.x, WATER_LEVEL, POND.z);
    this.scene.add(this.water);
  }

  buildTrees() {
    const count = 55;
    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.65, 3.2, 7);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0xa9745c });
    const leavesGeo = new THREE.SphereGeometry(2.6, 9, 8);
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const leaves = new THREE.InstancedMesh(
      leavesGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      count
    );
    const leafColors = [0x6fce5f, 0x8fdd72, 0xffb7d9, 0x7fd9a8]; // 桜の木も混ぜる
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = randomFieldPos(FIELD_RADIUS * 0.95);
      const h = getHeight(p.x, p.z);
      const scale = rand(0.8, 1.5);
      s.setScalar(scale);
      m.compose(new THREE.Vector3(p.x, h + 1.6 * scale, p.z), q, s);
      trunks.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(p.x, h + (3.2 + 1.6) * scale, p.z), q, s);
      leaves.setMatrixAt(i, m);
      leaves.setColorAt(
        i,
        new THREE.Color(leafColors[Math.floor(Math.random() * leafColors.length)])
      );
    }
    this.scene.add(trunks, leaves);
  }

  buildFlowers() {
    const count = 350;
    const geo = new THREE.ConeGeometry(0.28, 0.5, 6);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const palette = [0xff8fb5, 0xffd76e, 0xc59bff, 0xff9d76, 0xffffff, 0x8fd9ff];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < count; i++) {
      const p = randomFieldPos();
      m.compose(new THREE.Vector3(p.x, getHeight(p.x, p.z) + 0.25, p.z), q, s);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new THREE.Color(palette[Math.floor(Math.random() * palette.length)]));
    }
    this.scene.add(mesh);
  }

  buildGrassTufts() {
    const count = 500;
    const geo = new THREE.ConeGeometry(0.18, 0.9, 4);
    const mat = new THREE.MeshLambertMaterial({ color: 0x5fbf52 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = randomFieldPos();
      e.set(rand(-0.2, 0.2), rand(0, Math.PI), rand(-0.2, 0.2));
      q.setFromEuler(e);
      s.setScalar(rand(0.7, 1.4));
      m.compose(new THREE.Vector3(p.x, getHeight(p.x, p.z) + 0.35, p.z), q, s);
      mesh.setMatrixAt(i, m);
    }
    this.scene.add(mesh);
  }

  buildRocks() {
    const count = 40;
    const geo = new THREE.DodecahedronGeometry(0.7);
    const mat = new THREE.MeshLambertMaterial({ color: 0xc9c4d6, flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const m = new THREE.Matrix4();
    const e = new THREE.Euler();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const p = randomFieldPos();
      e.set(rand(0, 3), rand(0, 3), rand(0, 3));
      q.setFromEuler(e);
      s.setScalar(rand(0.5, 1.6));
      m.compose(new THREE.Vector3(p.x, getHeight(p.x, p.z) + 0.2, p.z), q, s);
      mesh.setMatrixAt(i, m);
    }
    this.scene.add(mesh);
  }

  buildRainbow() {
    const colors = [0xff5f6d, 0xff9d5c, 0xffd76e, 0x8af09a, 0x7fd9ff, 0x9bb0ff, 0xc59bff];
    const group = new THREE.Group();
    colors.forEach((c, i) => {
      const geo = new THREE.TorusGeometry(46 - i * 2.2, 1.0, 8, 48, Math.PI);
      const mat = new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.55,
      });
      group.add(new THREE.Mesh(geo, mat));
    });
    group.position.set(-90, 0, -110);
    group.rotation.y = 0.5;
    this.scene.add(group);
  }

  buildClouds() {
    const group = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    for (let i = 0; i < 14; i++) {
      const cloud = new THREE.Group();
      const n = 3 + Math.floor(Math.random() * 3);
      for (let j = 0; j < n; j++) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(rand(3, 5.5), 8, 7), mat);
        ball.position.set(j * rand(3, 4.5), rand(-0.5, 1), rand(-1.5, 1.5));
        ball.scale.y = 0.6;
        cloud.add(ball);
      }
      const a = Math.random() * Math.PI * 2;
      const r = rand(60, FIELD_RADIUS * 1.3);
      cloud.position.set(Math.cos(a) * r, rand(38, 60), Math.sin(a) * r);
      group.add(cloud);
    }
    this.clouds = group;
    this.scene.add(group);
  }

  buildButterflies() {
    const colors = [0xffb0d8, 0xfff08a, 0x9fdcff, 0xd0a8ff];
    const wingGeo = new THREE.CircleGeometry(0.45, 8);
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const left = new THREE.Mesh(wingGeo, mat);
      const right = new THREE.Mesh(wingGeo, mat);
      left.position.x = -0.4;
      right.position.x = 0.4;
      g.add(left, right);
      const p = randomFieldPos();
      g.position.set(p.x, getHeight(p.x, p.z) + rand(2, 4), p.z);
      g.userData = {
        left,
        right,
        angle: Math.random() * Math.PI * 2,
        speed: rand(1.5, 3),
        turn: rand(-0.5, 0.5),
        phase: Math.random() * 10,
      };
      this.butterflies.push(g);
      this.scene.add(g);
    }
  }

  update(dt) {
    this.time += dt;
    // ちょうちょをひらひら飛ばす
    for (const b of this.butterflies) {
      const u = b.userData;
      u.angle += u.turn * dt;
      if (Math.random() < 0.01) u.turn = rand(-0.8, 0.8);
      b.position.x += Math.cos(u.angle) * u.speed * dt;
      b.position.z += Math.sin(u.angle) * u.speed * dt;
      const dist = Math.hypot(b.position.x, b.position.z);
      if (dist > FIELD_RADIUS) u.angle += Math.PI; // 端まで来たら引き返す
      const groundY = getHeight(b.position.x, b.position.z);
      b.position.y = groundY + 2.5 + Math.sin(this.time * 1.3 + u.phase) * 1.2;
      const flap = Math.sin(this.time * 14 + u.phase) * 0.85;
      u.left.rotation.y = flap;
      u.right.rotation.y = -flap;
      b.rotation.y = -u.angle + Math.PI / 2;
    }
    // くもをゆっくり流す
    if (this.clouds) this.clouds.rotation.y += dt * 0.004;
    // 水面をきらきらさせる
    if (this.water) {
      this.water.material.opacity = 0.72 + Math.sin(this.time * 1.8) * 0.08;
    }
  }
}
