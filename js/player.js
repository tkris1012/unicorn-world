// 女の子がユニコーンに乗った主人公キャラクター
import * as THREE from 'three';
import { getHeight, FIELD_RADIUS } from './world.js';

export const MANE_COLORS = {
  pink: 0xff8fc7,
  aqua: 0x7fd9ff,
  purple: 0xc59bff,
  gold: 0xffd76e,
  rainbow: 'rainbow',
};
export const DRESS_COLORS = {
  pink: 0xff9ec9,
  aqua: 0x8fe0ff,
  yellow: 0xffe48a,
  purple: 0xcaa6ff,
  mint: 0x9af0c8,
};
const RAINBOW = [0xff5f6d, 0xff9d5c, 0xffd76e, 0x8af09a, 0x7fd9ff, 0x9bb0ff, 0xc59bff];

export class Player {
  constructor(scene) {
    this.group = new THREE.Group();
    this.angle = 0; // 向き(Y軸回転)
    this.speed = 0;
    this.animTime = 0;
    this.legs = [];
    this.maneBalls = [];
    this.tailBalls = [];

    this.buildUnicorn();
    this.buildGirl();
    this.buildShadow(scene);

    this.group.position.set(0, getHeight(0, 0), 0);
    scene.add(this.group);
  }

  buildUnicorn() {
    const white = new THREE.MeshLambertMaterial({ color: 0xfffafd });
    const gold = new THREE.MeshLambertMaterial({ color: 0xffd76e });
    this.maneMat = new THREE.MeshLambertMaterial({ color: MANE_COLORS.pink });

    const uni = new THREE.Group();

    // 胴体
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), white);
    body.scale.set(1.05, 0.95, 1.6);
    body.position.y = 1.7;
    uni.add(body);

    // 首と頭
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 1.2, 10), white);
    neck.position.set(0, 2.6, 1.25);
    neck.rotation.x = -0.45;
    uni.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), white);
    head.position.set(0, 3.25, 1.6);
    uni.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), white);
    snout.scale.set(0.8, 0.7, 1.1);
    snout.position.set(0, 3.1, 2.1);
    uni.add(snout);

    // つの(ユニコーンのしるし)
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), gold);
    horn.position.set(0, 3.95, 1.7);
    horn.rotation.x = 0.25;
    uni.add(horn);

    // 耳
    const earGeo = new THREE.ConeGeometry(0.12, 0.32, 6);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, white);
      ear.position.set(sx * 0.28, 3.7, 1.4);
      uni.add(ear);
    }

    // 目
    const eyeGeo = new THREE.SphereGeometry(0.07, 8, 6);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x3a2b3a });
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sx * 0.32, 3.35, 1.95);
      uni.add(eye);
    }

    // ほっぺ
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xffb7c9 });
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), cheekMat);
      cheek.scale.z = 0.4;
      cheek.position.set(sx * 0.4, 3.12, 1.85);
      uni.add(cheek);
    }

    // たてがみ(あとで色を変えられる)
    const manePositions = [
      [0, 3.8, 1.25],
      [0, 3.55, 0.95],
      [0, 3.25, 0.7],
      [0, 2.9, 0.55],
      [0, 2.55, 0.45],
    ];
    manePositions.forEach((p) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 8), this.maneMat.clone());
      ball.position.set(...p);
      this.maneBalls.push(ball);
      uni.add(ball);
    });

    // しっぽ
    const tailPositions = [
      [0, 1.95, -1.55],
      [0, 1.6, -1.85],
      [0, 1.2, -2.0],
    ];
    tailPositions.forEach((p, i) => {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.3 - i * 0.05, 9, 8),
        this.maneMat.clone()
      );
      ball.position.set(...p);
      this.tailBalls.push(ball);
      uni.add(ball);
    });

    // 脚(つけねを支点に振る)
    const legGeo = new THREE.CylinderGeometry(0.16, 0.13, 1.4, 8);
    legGeo.translate(0, -0.7, 0);
    const hoofGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.2, 8);
    hoofGeo.translate(0, -1.45, 0);
    for (const [sx, sz] of [[-0.5, 0.9], [0.5, 0.9], [-0.5, -0.9], [0.5, -0.9]]) {
      const leg = new THREE.Group();
      leg.add(new THREE.Mesh(legGeo, white));
      leg.add(new THREE.Mesh(hoofGeo, gold));
      leg.position.set(sx, 1.6, sz);
      this.legs.push(leg);
      uni.add(leg);
    }

    this.unicorn = uni;
    this.group.add(uni);
  }

  buildGirl() {
    const skin = new THREE.MeshLambertMaterial({ color: 0xffe0c2 });
    const hair = new THREE.MeshLambertMaterial({ color: 0x8a5a3a });
    this.dressMat = new THREE.MeshLambertMaterial({ color: DRESS_COLORS.pink });

    const girl = new THREE.Group();

    // ワンピース(からだ)
    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 10), this.dressMat);
    dress.position.y = 0.45;
    girl.add(dress);

    // 顔
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), skin);
    head.position.y = 1.15;
    girl.add(head);

    // かみのけ
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 10), hair);
    hairBack.position.set(0, 1.22, -0.06);
    hairBack.scale.set(1, 1, 0.95);
    girl.add(hairBack);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), skin);
    face.position.set(0, 1.12, 0.1);
    girl.add(face);
    // おさげ
    for (const sx of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), hair);
      tail.scale.y = 1.8;
      tail.position.set(sx * 0.34, 0.95, -0.1);
      girl.add(tail);
    }

    // 目とほっぺ
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x3a2b3a });
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
      eye.position.set(sx * 0.12, 1.18, 0.38);
      girl.add(eye);
    }
    const cheekMat = new THREE.MeshBasicMaterial({ color: 0xffb7c9 });
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), cheekMat);
      cheek.scale.z = 0.4;
      cheek.position.set(sx * 0.2, 1.08, 0.34);
      girl.add(cheek);
    }

    // うで(たづなを持つポーズ)
    const armGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.5, 6);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, skin);
      arm.position.set(sx * 0.3, 0.72, 0.25);
      arm.rotation.x = -1.0;
      arm.rotation.z = sx * 0.4;
      girl.add(arm);
    }

    // ぼうし(きせかえ用に全種類作って表示を切り替える)
    this.hats = {};
    const ribbon = new THREE.Group();
    const ribMat = new THREE.MeshLambertMaterial({ color: 0xff6fa5 });
    for (const sx of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 7), ribMat);
      loop.scale.set(1.3, 0.8, 0.5);
      loop.position.set(sx * 0.15, 1.5, 0);
      ribbon.add(loop);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 7), ribMat);
    knot.position.set(0, 1.5, 0);
    ribbon.add(knot);
    this.hats.ribbon = ribbon;

    const flower = new THREE.Group();
    const petalMat = new THREE.MeshLambertMaterial({ color: 0xffa8c8 });
    const centerMat = new THREE.MeshLambertMaterial({ color: 0xffe48a });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), petalMat);
      petal.position.set(Math.cos(a) * 0.32, 1.5, Math.sin(a) * 0.32);
      flower.add(petal);
      const fc = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), centerMat);
      fc.position.set(Math.cos(a) * 0.32, 1.56, Math.sin(a) * 0.32);
      flower.add(fc);
    }
    this.hats.flower = flower;

    const crown = new THREE.Group();
    const crownMat = new THREE.MeshLambertMaterial({ color: 0xffd24e });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.12, 10), crownMat);
    band.position.y = 1.5;
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), crownMat);
      spike.position.set(Math.cos(a) * 0.25, 1.63, Math.sin(a) * 0.25);
      crown.add(spike);
    }
    this.hats.crown = crown;

    for (const h of Object.values(this.hats)) {
      h.visible = false;
      girl.add(h);
    }

    girl.position.set(0, 2.35, -0.1);
    this.girl = girl;
    this.group.add(girl);
  }

  buildShadow(scene) {
    const geo = new THREE.CircleGeometry(1.4, 20);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x3a6b3a,
      transparent: true,
      opacity: 0.25,
    });
    this.shadow = new THREE.Mesh(geo, mat);
    scene.add(this.shadow);
  }

  setOutfit(outfit) {
    // たてがみ・しっぽ
    const mane = MANE_COLORS[outfit.mane] ?? MANE_COLORS.pink;
    const balls = [...this.maneBalls, ...this.tailBalls];
    balls.forEach((ball, i) => {
      ball.material.color.set(mane === 'rainbow' ? RAINBOW[i % RAINBOW.length] : mane);
    });
    // ドレス
    this.dressMat.color.set(DRESS_COLORS[outfit.dress] ?? DRESS_COLORS.pink);
    // ぼうし
    for (const [name, h] of Object.entries(this.hats)) {
      h.visible = name === outfit.hat;
    }
  }

  // moveDir: ワールド座標の移動方向(長さ0〜1)
  update(dt, moveDir) {
    const moving = moveDir.lengthSq() > 0.001;
    const targetSpeed = moving ? 10 * Math.min(1, moveDir.length()) : 0;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 8);

    if (moving) {
      const target = Math.atan2(moveDir.x, moveDir.z);
      let diff = target - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 10);
      const dir = new THREE.Vector3(Math.sin(this.angle), 0, Math.cos(this.angle));
      this.group.position.addScaledVector(dir, this.speed * dt);
      // フィールドの外に出ないように
      const dist = Math.hypot(this.group.position.x, this.group.position.z);
      if (dist > FIELD_RADIUS) {
        this.group.position.x *= FIELD_RADIUS / dist;
        this.group.position.z *= FIELD_RADIUS / dist;
      }
    }

    const { x, z } = this.group.position;
    this.group.position.y = getHeight(x, z);
    this.group.rotation.y = this.angle;

    // 走るアニメーション
    this.animTime += dt * (2 + this.speed * 1.1);
    const swing = this.speed > 0.5 ? Math.sin(this.animTime * 4) * 0.55 : 0;
    this.legs.forEach((leg, i) => {
      leg.rotation.x = swing * (i % 2 === 0 ? 1 : -1) * (i < 2 ? 1 : -1);
    });
    const bob = this.speed > 0.5 ? Math.abs(Math.sin(this.animTime * 4)) * 0.25 : 0;
    this.unicorn.position.y = bob;
    this.girl.position.y = 2.35 + bob;
    // しっぽとたてがみを揺らす
    this.tailBalls.forEach((ball, i) => {
      ball.position.x = Math.sin(this.animTime * 2 + i) * 0.12;
    });

    // 影を地面に沿わせる
    this.shadow.position.set(x, this.group.position.y + 0.08, z);
  }

  get position() {
    return this.group.position;
  }
}
