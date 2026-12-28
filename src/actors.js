// Bichos, pessoas, máquinas e cenário, todos montados com formas simples.
// Todo modelo "olha" para +x.
import * as THREE from 'three';

export const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 });

export function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  return m;
}
const box = (w, h, d, c, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z);
export const ball = (r, c, x, y, z) => mesh(new THREE.IcosahedronGeometry(r, 0), c, x, y, z);
const cyl = (r0, r1, h, c, x, y, z) => mesh(new THREE.CylinderGeometry(r1, r0, h, 7), c, x, y, z);
const group = (...children) => new THREE.Group().add(...children);

// Peça que balança a partir do topo (perna, braço).
function swinging(w, h, color, x, y, z) {
  const pivot = group(box(w, h, w, color, 0, -h / 2, 0));
  pivot.position.set(x, y, z);
  return pivot;
}

function person({ shirt, pants = 0x2f3b52, skin = 0xd9a074, scale = 1, hat }) {
  const legs = [swinging(0.18, 0.7, pants, 0, 0.7, -0.13), swinging(0.18, 0.7, pants, 0, 0.7, 0.13)];
  const arms = [swinging(0.12, 0.6, shirt, 0, 1.38, -0.34), swinging(0.12, 0.6, shirt, 0, 1.38, 0.34)];
  const g = group(...legs, ...arms, box(0.32, 0.7, 0.5, shirt, 0, 1.05, 0), ball(0.24, skin, 0, 1.65, 0));
  if (hat) g.add(cyl(0.29, 0.2, 0.18, hat, 0, 1.85, 0));
  g.scale.setScalar(scale);
  g.userData.walk = (t, moving) => {
    const s = moving ? Math.sin(t * 8) * 0.6 : 0;
    legs[0].rotation.z = s;
    legs[1].rotation.z = -s;
    arms[0].rotation.z = -s * 0.7;
    arms[1].rotation.z = s * 0.7;
  };
  return g;
}

function quadruped({ body, head = body, l = 1, h = 0.5, legH = 0.35, snout = 0.2, tail = 0 }) {
  const legs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => swinging(0.13, legH, body, sx * l * 0.36, legH, sz * h * 0.3)));
  const g = group(
    ...legs,
    box(l, h, h * 0.75, body, 0, legH + h / 2, 0),
    box(h * 0.7, h * 0.65, h * 0.55, head, l / 2 + h * 0.2, legH + h * 0.85, 0),
    box(snout, h * 0.28, h * 0.3, head, l / 2 + h * 0.55 + snout / 2, legH + h * 0.75, 0),
  );
  if (tail) {
    const t = box(tail, h * 0.3, h * 0.3, body, -l / 2 - tail / 2, legH + h * 0.8, 0);
    t.rotation.z = -0.5;
    g.add(t);
  }
  g.userData.walk = (t, moving) => legs.forEach((leg, i) => (leg.rotation.z = moving ? Math.sin(t * 9 + (i % 3 ? Math.PI : 0)) * 0.5 : 0));
  return g;
}

function bird(color) {
  const wings = [-1, 1].map((s) => {
    const w = group(box(0.18, 0.03, 0.34, color, 0, 0, s * 0.17));
    w.userData.side = s;
    return w;
  });
  const g = group(ball(0.14, color, 0, 0, 0), ball(0.09, color, 0.15, 0.08, 0), box(0.09, 0.03, 0.03, 0xffa000, 0.27, 0.07, 0), ...wings);
  g.userData.walk = (t) => wings.forEach((w) => (w.rotation.x = w.userData.side * Math.sin(t * 16) * 0.8));
  return g;
}

function flock(color, n = 4) {
  const birds = Array.from({ length: n }, (_, i) => {
    const b = bird(color);
    b.position.set(-i * 0.6, (i % 2) * 0.35, (i % 3) * 0.5 - 0.5);
    return b;
  });
  const g = group(...birds);
  g.userData.walk = (t) => birds.forEach((b, i) => b.userData.walk(t + i * 0.13));
  g.userData.flies = true;
  return g;
}

const carrying = (g, ...items) => (g.add(...items), g);

export const ACTORS = {
  caminhante: () => person({ shirt: 0x3d7dca }),
  descanso: () => person({ shirt: 0x9b59b6, hat: 0xe8d8a8 }),
  crianca: () => person({ shirt: 0xff6f61, scale: 0.65 }),
  sujao: () => carrying(person({ shirt: 0x777f55 }), ball(0.2, 0xeeeeee, 0.25, 0.85, 0.35)),
  fumante: () => carrying(person({ shirt: 0x555555 }), box(0.18, 0.04, 0.04, 0xffffff, 0.3, 1.6, 0), ball(0.04, 0xff5500, 0.4, 1.6, 0)),
  empreiteiro: () => carrying(person({ shirt: 0xff8c1a, hat: 0xffe21f }), box(0.05, 0.42, 0.32, 0xf5f5f5, 0.3, 1.1, 0.25)),
  garimpeiro: () => carrying(person({ shirt: 0x8a6a3a, pants: 0x4a3a28, hat: 0x5c4326 }), cyl(0.32, 0.45, 0.1, 0x9a9a9a, -0.28, 1.2, 0), box(0.07, 1.3, 0.07, 0x6b4a30, -0.2, 1.3, 0.3)),
  lenhador: () => carrying(person({ shirt: 0xb03a2e }), box(0.07, 0.8, 0.07, 0x6b4a30, 0.25, 1.0, 0.42), box(0.28, 0.2, 0.08, 0xc0c0c0, 0.35, 1.4, 0.42)),
  motosserra: () => carrying(person({ shirt: 0xc0392b, hat: 0xf39c12 }), box(0.35, 0.3, 0.3, 0xf39c12, 0.45, 1, 0.1), box(0.9, 0.12, 0.05, 0xd0d0d0, 1.05, 1, 0.1)),
  veneno: () => {
    const g = person({ shirt: 0x2c2c34, pants: 0x1c1c22, hat: 0x1c1c22 });
    return carrying(g, box(0.3, 0.36, 0.22, 0x3fbf3f, 0.45, 0.85, 0.2));
  },
  passaros: () => flock(0xd94f30),
  gralha: () => flock(0x2456a6, 2),
  cachorro: () => quadruped({ body: 0xb5793a, l: 0.7, h: 0.38, tail: 0.3 }),
  capivara: () => group(...[0, 1].map((i) => {
    const c = quadruped({ body: 0x8a6038, l: 0.95, h: 0.55, legH: 0.22 });
    c.position.x = -i * 1.4;
    c.scale.setScalar(1 - i * 0.3);
    return c;
  })),
  macaco: () => quadruped({ body: 0x4a3226, head: 0xc9a074, l: 0.5, h: 0.34, tail: 0.6 }),
  anta: () => quadruped({ body: 0x4b4446, l: 1.3, h: 0.75, legH: 0.45, snout: 0.3 }),
  boi: () => quadruped({ body: 0xe9e4da, l: 1.4, h: 0.8, legH: 0.55, tail: 0.3 }),
  seriema: () => quadruped({ body: 0xa89880, l: 0.45, h: 0.35, legH: 0.6, tail: 0.5 }),
  tamandua: () => quadruped({ body: 0x3b3530, head: 0x8a7a68, l: 1.0, h: 0.42, snout: 0.55, tail: 0.8 }),
  obra: () => group(
    box(2.2, 0.55, 1.4, 0x333333, 0, 0.3, 0),
    box(1.6, 0.65, 1.2, 0xf2b705, -0.1, 0.9, 0),
    box(0.75, 0.85, 1, 0x8fb8c9, -0.45, 1.65, 0),
    box(0.2, 1.1, 2, 0xd99e00, 1.35, 0.6, 0),
  ),
  garimpo: () => {
    const arm = box(2, 0.22, 0.22, 0xd35400, 1.2, 1.6, 0);
    arm.rotation.z = -0.35;
    return group(box(1.8, 0.45, 1.3, 0x333333, 0, 0.25, 0), box(1.2, 0.9, 1.1, 0xd35400, -0.2, 0.95, 0), arm, box(0.6, 0.45, 0.6, 0x555555, 2.2, 1.1, 0));
  },
};

export function trash() {
  const colors = [0xeeeeee, 0x2e86de, 0xe74c3c, 0x9aa0a6];
  const g = group(...colors.map((c, i) => (i % 2 ? ball(0.14, c, i * 0.22 - 0.3, 0.1, (i % 3) * 0.2) : cyl(0.08, 0.08, 0.32, c, i * 0.2 - 0.3, 0.08, -0.1))));
  g.children[0].rotation.z = 1.4;
  return g;
}

export const butt = () => group(box(0.22, 0.05, 0.05, 0xf4f4f4, 0, 0.05, 0), ball(0.05, 0xff5500, 0.13, 0.06, 0));

export function flame(h) {
  const f = mesh(new THREE.ConeGeometry(h * 0.3, h, 5), Math.random() < 0.5 ? 0xff6a00 : 0xffb000, 0, h / 2, 0);
  f.material.emissive.set(0x993300);
  return f;
}

// Cenário fixo ao fundo, para o lugar ter cara de lugar.
export function decor(type) {
  const g = new THREE.Group();
  const spot = (i, n) => [(i / (n - 1)) * 13 - 6.5 + (i % 3) * 0.3, -3.5 - (i % 3) * 1.3];
  for (let i = 0; i < 11; i++) {
    const [x, z] = spot(i, 11);
    if (type === 'cidade') {
      const h = 1.6 + (i % 4) * 0.7;
      g.add(box(0.95, h, 0.9, [0xb8b2a7, 0x9aa7b5, 0xc7a58b][i % 3], x, h / 2, z - 1));
      for (let y = 0.5; y < h - 0.3; y += 0.6) g.add(box(0.6, 0.25, 0.05, 0x5a6b7d, x, y, z - 0.53));
    } else if (type === 'floresta') {
      const h = 0.8 + (i % 4) * 0.3;
      g.add(cyl(0.14, 0.1, h, 0x5a4030, x, h / 2, z), ball(0.65 + (i % 3) * 0.2, [0x2f6b35, 0x3d7d3a, 0x27562e][i % 3], x, h + 0.4, z));
    } else {
      g.add(ball(0.25 + (i % 3) * 0.12, type === 'cerrado' ? 0x8a7a30 : 0x6f8f35, x, 0.15, z));
      if (type === 'pasto') g.add(box(0.08, 0.6, 0.08, 0x6b4a30, x + 0.5, 0.3, -2.8), box(1.3, 0.05, 0.04, 0x6b4a30, x + 0.5, 0.5, -2.8));
    }
  }
  if (type === 'cidade') g.add(box(16, 0.04, 1.4, 0x3a3a3a, 0, 0.02, 3.4));
  return g;
}
