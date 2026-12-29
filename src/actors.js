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
// (o Three.js reclama de add() sem argumentos)
const group = (...children) => {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
};

// Formas arredondadas, usadas por pessoas e bichos.
const capsule = (r, len, c, x = 0, y = 0, z = 0) => mesh(new THREE.CapsuleGeometry(r, len, 3, 8), c, x, y, z);
const orb = (rx, ry, rz, c, x = 0, y = 0, z = 0) => {
  const m = mesh(new THREE.SphereGeometry(1, 10, 8), c, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
};
const cone = (r, h, c, x, y, z) => mesh(new THREE.ConeGeometry(r, h, 7), c, x, y, z);
const at = (x, y, z, ...children) => {
  const g = group(...children);
  g.position.set(x, y, z);
  return g;
};
const tilt = (obj, z, x = 0) => {
  obj.rotation.z = z;
  obj.rotation.x = x;
  return obj;
};
const any = (list) => list[Math.floor(Math.random() * list.length)];

const SKIN = [0xf1c7a3, 0xd9a074, 0xa86b43, 0x7a4a2e];
const HAIR = [0x1d1410, 0x3b2415, 0x6b4320, 0x8a8a8a];

// Membro com duas partes (coxa e canela, braço e antebraço).
function joint(r, upper, lower, color, color2, x, y, z) {
  const end = at(0, -upper, 0, capsule(r * 0.85, lower - r, color2, 0, -lower / 2, 0));
  const root = at(x, y, z, capsule(r, upper - r, color, 0, -upper / 2, 0), end);
  return { root, end, lower };
}

function person({ shirt, pants = 0x2f3b52, scale = 1, hat, hatColor = 0xe8d8a8, hair = any(HAIR), long = false, skin = any(SKIN) }) {
  const legs = [-1, 1].map((s) => joint(0.095, 0.4, 0.4, pants, pants, 0, 0.84, s * 0.12));
  legs.forEach((leg) => leg.end.add(orb(0.14, 0.065, 0.085, 0x2a211c, 0.06, -leg.lower, 0)));
  const arms = [-1, 1].map((s) => joint(0.075, 0.3, 0.3, shirt, skin, 0, 0.55, s * 0.27));
  arms.forEach((arm) => arm.end.add(orb(0.065, 0.075, 0.055, skin, 0, -arm.lower, 0)));

  const head = at(0, 0.82, 0,
    orb(0.17, 0.19, 0.165, skin),
    orb(0.022, 0.026, 0.022, 0x20150f, 0.158, 0.025, -0.06),
    orb(0.022, 0.026, 0.022, 0x20150f, 0.158, 0.025, 0.06),
    orb(0.04, 0.035, 0.03, skin, 0.17, -0.035, 0),
    orb(0.18, 0.13, 0.175, hair, -0.025, 0.095, 0),
  );
  if (long) head.add(orb(0.11, 0.24, 0.16, hair, -0.11, -0.06, 0));
  if (hat === 'palha') head.add(cyl(0.34, 0.33, 0.025, hatColor, 0, 0.16, 0), cyl(0.18, 0.13, 0.14, hatColor, 0, 0.23, 0));
  if (hat === 'capacete') head.add(orb(0.21, 0.14, 0.2, hatColor, 0, 0.14, 0), cyl(0.23, 0.23, 0.025, hatColor, 0.02, 0.12, 0));
  if (hat === 'bone') head.add(orb(0.185, 0.1, 0.18, hatColor, 0, 0.14, 0), orb(0.12, 0.02, 0.11, hatColor, 0.2, 0.12, 0));

  const torso = capsule(0.19, 0.3, shirt, 0, 0.34, 0);
  torso.scale.set(0.82, 1, 1.12);
  const chest = at(0, 0.84, 0, torso, orb(0.165, 0.11, 0.21, pants, 0, 0.05, 0), capsule(0.06, 0.06, skin, 0, 0.66, 0), head, arms[0].root, arms[1].root);
  const rig = group(legs[0].root, legs[1].root, chest);
  const g = group(rig);
  g.scale.setScalar(scale);

  // pose: o que a pessoa está fazendo quando para (ou enquanto passa).
  g.userData.walk = (t, moving, pose) => {
    rig.position.set(0, 0, 0);
    chest.position.y = 0.84;
    chest.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    const step = moving ? t * 7.5 : 0;
    legs.forEach((leg, i) => {
      const s = moving ? Math.sin(step + i * Math.PI) : 0;
      leg.root.rotation.set(0, 0, s * 0.55);
      leg.end.rotation.z = moving ? -Math.max(0, Math.cos(step + i * Math.PI)) * 0.8 : 0;
    });
    arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      arm.root.rotation.set(-side * 0.08, 0, moving ? -Math.sin(step + i * Math.PI) * 0.45 : 0);
      arm.end.rotation.z = moving ? 0.35 : 0.08;
    });
    if (moving) rig.position.y = Math.abs(Math.cos(step)) * 0.045;
    else chest.scale.y = 1 + Math.sin(t * 2) * 0.008;

    const reach = (i, shoulder, elbow) => {
      arms[i].root.rotation.z = shoulder;
      arms[i].end.rotation.z = elbow;
    };
    if (pose === 'senta') {
      rig.position.y = -0.68;
      chest.rotation.z = 0.28;
      legs.forEach((leg, i) => {
        leg.root.rotation.z = 1.5 + i * 0.12;
        leg.end.rotation.z = -i * 1.1;
      });
      reach(0, -0.5, 0.1);
      reach(1, -0.5, 0.1);
      head.rotation.z = 0.15 + Math.sin(t * 0.8) * 0.08;
    } else if (pose === 'brinca') {
      // Correndo de braços abertos.
      arms.forEach((arm, i) => (arm.root.rotation.x = (i ? -1 : 1) * 1.2));
    } else if (pose === 'chora') {
      chest.rotation.z = -0.2;
      head.rotation.z = -0.45;
      chest.position.y = 0.84 + Math.abs(Math.sin(t * 7)) * 0.015; // soluços
      reach(0, 0.75, 2.2);
      reach(1, 0.75, 2.2);
    } else if (pose === 'lamenta') {
      arms.forEach((arm, i) => (arm.root.rotation.x = (i ? -1 : 1) * 0.5));
      reach(0, 2.3, 1.7);
      reach(1, 2.3, 1.7);
      head.rotation.z = -0.1;
    } else if (pose === 'olha') {
      head.rotation.z = 0.35 + Math.sin(t * 1.3) * 0.18;
    } else if (pose === 'anota') {
      reach(0, 0.45, 1.2);
      reach(1, 0.55, 1.35 + Math.sin(t * 14) * 0.08);
      head.rotation.z = Math.sin(t * 1.1) > 0 ? 0.3 : -0.3;
    } else if (pose === 'serra') {
      chest.rotation.z = -0.22;
      reach(0, 0.75 + Math.sin(t * 30) * 0.04, 0.8);
      reach(1, 0.75 + Math.sin(t * 30) * 0.04, 0.8);
      legs[0].root.rotation.z = 0.35;
      legs[1].root.rotation.z = -0.3;
    } else if (pose === 'despeja') {
      chest.rotation.z = -0.55;
      reach(1, 1.1, 0.4);
      head.rotation.z = -0.2;
    } else if (pose === 'fuma') {
      const drag = Math.max(0, Math.sin(t * 1.8));
      reach(1, drag * 0.7, 0.2 + drag * 2.1);
    } else if (pose === 'joga') {
      reach(1, 1.3, 0.3);
    }
  };
  // Coisas seguradas vão para a mão direita.
  g.userData.hold = (...items) => (arms[1].end.add(at(0, -arms[1].lower, 0, ...items)), g);
  g.userData.walk(0, false);
  return g;
}

const stick = (len, x, y, z) => box(0.045, len, 0.045, 0x6b4a30, x, y, z);

// ---------- Bichos ----------

// Quadrúpede: o tronco, a cabeça e o rabo são diferentes em cada bicho.
function quadruped({ color, legColor = color, legH, legR, rx, ry, rz, head, neck = [rx * 0.95, legH + ry * 1.5], tail }) {
  const legs = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) =>
      at(sx * rx * 0.62, legH + ry * 0.35, sz * rz * 0.55,
        capsule(legR, legH, legColor, 0, -(legH + ry * 0.35) / 2, 0),
        orb(legR * 1.4, legR * 0.7, legR * 1.2, 0x2a211c, legR * 0.4, -(legH + ry * 0.35) + legR * 0.5, 0))));
  const headG = at(neck[0], neck[1], 0, ...head);
  const tailG = at(-rx * 0.92, legH + ry * 1.25, 0, ...(tail ?? []));
  const trunk = orb(rx, ry, rz, color, 0, legH + ry, 0);
  const g = group(...legs, trunk, headG, tailG);
  g.userData.walk = (t, moving, pose) => {
    legs.forEach((leg, i) => (leg.rotation.z = moving ? Math.sin(t * 8 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.45 : 0));
    headG.rotation.z = pose === 'fareja' ? -0.7 + Math.sin(t * 9) * 0.1 : Math.sin(t * (moving ? 8 : 1.5)) * 0.06;
    tailG.rotation.y = Math.sin(t * (pose === 'fareja' ? 14 : 4)) * 0.3;
  };
  g.userData.trunk = trunk;
  return g;
}

const eyes = (x, y, z, r = 0.03) => [-1, 1].map((s) => orb(r, r, r, 0x140d09, x, y, s * z));
const ears = (x, y, z, rx, ry, color, lean = 0) => [-1, 1].map((s) => tilt(orb(rx, ry, rx * 0.6, color, x, y, s * z), 0, s * lean));

const dog = () => {
  const color = any([0xb5793a, 0x3a2c22, 0xd8b98a]);
  return quadruped({
    color, legH: 0.24, legR: 0.055, rx: 0.36, ry: 0.19, rz: 0.17,
    head: [orb(0.17, 0.15, 0.14, color, 0.08, 0.05, 0), orb(0.13, 0.08, 0.08, color, 0.23, 0, 0), orb(0.035, 0.03, 0.035, 0x140d09, 0.36, 0.02, 0),
      ...eyes(0.2, 0.1, 0.08), ...ears(0.03, 0.08, 0.15, 0.06, 0.13, 0x6b4526, -0.3)],
    tail: [tilt(capsule(0.04, 0.3, color, -0.1, 0.12, 0), 0.8)],
  });
};

const capybara = () => {
  const color = 0x8a6038;
  return quadruped({
    color, legColor: 0x6e4b2c, legH: 0.14, legR: 0.075, rx: 0.52, ry: 0.3, rz: 0.27, neck: [0.48, 0.55],
    head: [capsule(0.16, 0.18, color, 0.1, 0.02, 0).rotateZ(1.45), orb(0.1, 0.12, 0.13, 0x5f4128, 0.3, 0, 0),
      ...eyes(0.14, 0.11, 0.13, 0.028), ...ears(-0.04, 0.17, 0.11, 0.045, 0.065, 0x5f4128)],
  });
};

const tapir = () => {
  const color = 0x4b4145;
  return quadruped({
    color, legH: 0.36, legR: 0.095, rx: 0.68, ry: 0.4, rz: 0.33, neck: [0.62, 0.92],
    head: [orb(0.26, 0.21, 0.17, color, 0.1, 0.02, 0), tilt(capsule(0.075, 0.26, color, 0.38, -0.08, 0), 0.9),
      ...eyes(0.24, 0.08, 0.14), ...ears(-0.02, 0.24, 0.11, 0.05, 0.11, 0x8a7f80, 0.3), box(0.34, 0.14, 0.05, 0x241d20, -0.12, 0.2, 0)],
    tail: [orb(0.08, 0.06, 0.06, color)],
  });
};

const zebu = () => {
  // Pelagens de gado: marrom, preto e o branco do nelore.
  const color = any([0x8a4f2a, 0x8a4f2a, 0x3a302b, 0xd8d0c0]);
  const g = quadruped({
    color, legH: 0.52, legR: 0.085, rx: 0.72, ry: 0.4, rz: 0.32, neck: [0.68, 1.22],
    head: [tilt(orb(0.3, 0.17, 0.16, color, 0.18, -0.02, 0), -0.5), orb(0.13, 0.11, 0.13, 0x2e2824, 0.42, -0.17, 0),
      ...eyes(0.25, 0.07, 0.14, 0.035), ...ears(0.03, 0.04, 0.24, 0.07, 0.16, 0xc9bfae, -1.2),
      ...[-1, 1].map((s) => tilt(cone(0.06, 0.46, 0xf1e6c8, 0.05, 0.27, s * 0.2), 0, s * 0.95))],
    tail: [capsule(0.025, 0.6, color, -0.05, -0.34, 0), orb(0.06, 0.12, 0.06, 0x3a322c, -0.05, -0.72, 0)],
  });
  // Cupim nas costas e barbela no pescoço.
  g.add(orb(0.24, 0.2, 0.2, color, 0.3, 1.27, 0), tilt(orb(0.3, 0.2, 0.06, color, 0.62, 0.86, 0), 0.7));
  return g;
};

const anteater = () => {
  const color = 0x6b5c4e;
  const g = quadruped({
    color, legColor: 0x2c2521, legH: 0.24, legR: 0.085, rx: 0.55, ry: 0.27, rz: 0.22, neck: [0.52, 0.56],
    head: [orb(0.19, 0.13, 0.12, color, 0.08, 0.02, 0), tilt(mesh(new THREE.CylinderGeometry(0.03, 0.09, 0.52, 7), 0x7d6e5e, 0.42, -0.09, 0), -1.85),
      orb(0.035, 0.035, 0.035, 0x140d09, 0.67, -0.16, 0), ...eyes(0.18, 0.07, 0.1, 0.025), ...ears(0, 0.14, 0.09, 0.035, 0.06, 0x3b312a)],
    tail: [tilt(orb(0.55, 0.24, 0.1, 0x3d342d, -0.4, 0.02, 0), 0.18)],
  });
  // Faixa escura característica, do peito às costas.
  g.add(tilt(orb(0.1, 0.33, 0.232, 0x17120f, 0.18, 0.52, 0), 0.75));
  return g;
};

const monkey = () => {
  const color = 0x4a3226;
  const curl = [[0, 0], [-0.2, 0.05], [-0.36, 0.2], [-0.4, 0.4], [-0.3, 0.54], [-0.18, 0.5]];
  return quadruped({
    color, legH: 0.26, legR: 0.045, rx: 0.27, ry: 0.17, rz: 0.14, neck: [0.27, 0.62],
    head: [orb(0.15, 0.15, 0.14, color, 0.03, 0.03, 0), orb(0.07, 0.1, 0.11, 0xcfa67c, 0.13, 0, 0),
      ...eyes(0.19, 0.04, 0.045, 0.024), ...ears(0.01, 0.05, 0.15, 0.04, 0.06, 0xcfa67c)],
    tail: curl.map(([x, y], i) => orb(0.055 - i * 0.004, 0.055 - i * 0.004, 0.05, color, x, y, 0)).concat(
      curl.slice(1).map(([x, y], i) => orb(0.05, 0.05, 0.045, color, (x + curl[i][0]) / 2, (y + curl[i][1]) / 2, 0))),
  });
};

// Seriema: duas pernas compridas, pescoço em pé e um topete.
function seriema() {
  const color = 0xa8977c;
  const legs = [-1, 1].map((s) => at(0, 0.56, s * 0.08, capsule(0.022, 0.52, 0xd9663a, 0, -0.27, 0), orb(0.09, 0.02, 0.05, 0xd9663a, 0.05, -0.55, 0)));
  const head = at(0.28, 1.14, 0, orb(0.11, 0.09, 0.085, color), cone(0.035, 0.14, 0xd9663a, 0.15, -0.02, 0).rotateZ(-1.6),
    tilt(cone(0.03, 0.17, 0x7d6e58, 0.05, 0.13, 0), -0.4), ...eyes(0.07, 0.02, 0.07, 0.02));
  const neck = tilt(capsule(0.06, 0.36, color, 0.22, 0.9, 0), -0.3);
  const g = group(...legs, orb(0.3, 0.2, 0.17, color, 0, 0.68, 0), neck, head, tilt(orb(0.3, 0.06, 0.08, 0x7d6e58, -0.4, 0.62, 0), 0.3));
  g.userData.walk = (t, moving) => {
    legs.forEach((leg, i) => (leg.rotation.z = moving ? Math.sin(t * 9 + i * Math.PI) * 0.55 : 0));
    head.position.x = 0.28 + (moving ? Math.sin(t * 18) * 0.03 : 0);
  };
  return g;
}

// ---------- Pássaros ----------

function bird(body, headColor, belly) {
  const wings = [-1, 1].map((side) => {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute([0.08, 0, 0, -0.1, 0, 0, -0.08, 0, side * 0.4], 3));
    shape.computeVertexNormals();
    const w = mesh(shape, body);
    w.material.side = THREE.DoubleSide;
    w.position.set(0, 0.03, side * 0.06);
    w.userData.side = side;
    return w;
  });
  const g = group(orb(0.16, 0.1, 0.09, body), orb(0.11, 0.07, 0.075, belly, 0.04, -0.035, 0), orb(0.08, 0.075, 0.07, headColor, 0.15, 0.07, 0),
    cone(0.025, 0.09, 0xffa000, 0.26, 0.06, 0).rotateZ(-1.57), tilt(orb(0.13, 0.015, 0.05, headColor, -0.23, 0.02, 0), -0.25),
    ...eyes(0.2, 0.085, 0.052, 0.015), ...wings);
  g.userData.walk = (t) => wings.forEach((w) => (w.rotation.x = -w.userData.side * Math.sin(t * 17) * 0.85));
  return g;
}

function flock(colors, n = 5) {
  const birds = Array.from({ length: n }, (_, i) => at(-i * 0.55, (i % 2) * 0.35, (i % 3) * 0.55 - 0.55, bird(...colors)));
  const g = group(...birds);
  g.userData.walk = (t) => birds.forEach((b, i) => {
    b.children[0].userData.walk(t + i * 0.11);
    b.children[0].position.y = Math.sin(t * 5 + i) * 0.07;
  });
  g.userData.flies = true;
  return g;
}

// ---------- Máquinas ----------

// Esteira com rodas.
function track(z, len) {
  const g = group(box(len, 0.42, 0.34, 0x26282b, 0, 0.3, z));
  for (const s of [-1, 1]) g.add(tilt(cyl(0.21, 0.21, 0.34, 0x26282b, (s * len) / 2, 0.3, z), 0, Math.PI / 2));
  for (let i = 0; i < 4; i++) g.add(tilt(cyl(0.13, 0.13, 0.38, 0x8a8f96, (i / 3 - 0.5) * len * 0.92, 0.28, z), 0, Math.PI / 2));
  return g;
}

function bulldozer() {
  const yellow = 0xf2b705;
  const smoke = [0, 1, 2].map(() => orb(0.12, 0.12, 0.12, 0x6d6d6d, 0.55, 2, 0.3));
  const g = group(track(-0.55, 1.7), track(0.55, 1.7),
    box(1.5, 0.5, 0.8, yellow, 0.05, 0.75, 0), box(0.6, 0.35, 0.7, yellow, 0.55, 1.15, 0),
    box(0.7, 0.75, 0.75, 0x35505e, -0.4, 1.4, 0), box(0.85, 0.1, 0.9, yellow, -0.4, 1.83, 0),
    cyl(0.07, 0.07, 0.7, 0x333333, 0.55, 1.6, 0.3), box(0.16, 0.85, 2, 0xd99e00, 1.4, 0.55, 0), box(0.1, 0.12, 2, 0xc0c4c8, 1.45, 0.14, 0),
    ...[-0.62, 0.62].map((z) => box(0.9, 0.12, 0.1, 0x8a8f96, 0.95, 0.55, z)), ...smoke);
  g.userData.walk = (t) => smoke.forEach((p, i) => {
    const k = (t * 0.9 + i / 3) % 1;
    p.position.set(0.55 - k * 0.6, 2 + k * 1.1, 0.3);
    p.scale.setScalar(0.07 + k * 0.2);
  });
  return g;
}

function excavator() {
  const orange = 0xd35400;
  const bucket = at(1.15, -0.05, 0, box(0.55, 0.4, 0.6, 0x55585c, 0.1, -0.2, 0), ...[-0.2, 0, 0.2].map((z) => tilt(cone(0.05, 0.18, 0xc0c4c8, 0.42, -0.34, z), -2)));
  const forearm = at(1.3, 0, 0, box(1.2, 0.18, 0.2, orange, 0.6, 0, 0), bucket);
  const boom = at(0.3, 1.1, 0, box(1.35, 0.24, 0.26, orange, 0.65, 0, 0), forearm);
  const g = group(track(-0.5, 1.5), track(0.5, 1.5), box(1.3, 0.55, 1.1, orange, -0.2, 0.85, 0),
    box(0.65, 0.65, 0.55, 0x35505e, 0.05, 1.45, -0.25), box(0.5, 0.45, 0.9, 0x55585c, -0.75, 1.3, 0), boom);
  g.userData.walk = (t) => {
    boom.rotation.z = 0.45 + Math.sin(t * 2.4) * 0.25;
    forearm.rotation.z = -1.25 + Math.sin(t * 2.4 + 1) * 0.4;
    bucket.rotation.z = Math.sin(t * 2.4 + 2) * 0.5;
  };
  g.userData.walk(0);
  return g;
}

// Correntão: dois tratores arrastando uma corrente grossa entre eles.
// A origem é o meio da corrente; os tratores vão à frente, um de cada lado.
function correntao() {
  const tractors = [-2.7, 2.7].map((z) => {
    const t = bulldozer();
    t.scale.setScalar(0.85);
    t.position.set(2.6, 0, z);
    return t;
  });
  const links = Array.from({ length: 34 }, (_, i) => {
    const k = (i / 33) * 2 - 1;
    const link = mesh(new THREE.TorusGeometry(0.13, 0.045, 5, 8), 0x3a3d42, 1.9 * k * k, 0.55 + 0.25 * k * k, k * 2.7);
    link.rotation.set(i % 2 ? Math.PI / 2 : 0, Math.PI / 2 - Math.atan(k * 1.4), 0);
    return link;
  });
  const g = group(...tractors, ...links);
  g.userData.walk = (t) => tractors.forEach((tractor) => tractor.userData.walk(t));
  return g;
}

export const ACTORS = {
  correntao,
  caminhante: () => person({ shirt: any([0x3d7dca, 0x2a9d8f, 0xe9c46a]), long: Math.random() < 0.5 }),
  descanso: () => person({ shirt: 0x9b59b6, hat: 'palha', long: Math.random() < 0.5 }),
  crianca: () => person({ shirt: 0xff6f61, pants: 0x3b6ea5, scale: 0.68, hat: 'bone', hatColor: 0x2a9d8f }),
  sujao: () => person({ shirt: 0x777f55, hat: 'bone', hatColor: 0x333333 }).userData.hold(orb(0.14, 0.17, 0.14, 0xeeeeee, 0, -0.16, 0)),
  fumante: () => person({ shirt: 0x555a60 }).userData.hold(box(0.16, 0.028, 0.028, 0xffffff, 0.08, 0, 0), ball(0.028, 0xff5500, 0.17, 0, 0)),
  empreiteiro: () => person({ shirt: 0xff8c1a, pants: 0x4a4a4a, hat: 'capacete', hatColor: 0xffe21f }).userData.hold(box(0.05, 0.34, 0.26, 0xf5f5f5, 0.1, 0.02, 0), box(0.06, 0.06, 0.12, 0x333333, 0.1, 0.19, 0)),
  garimpeiro: () => {
    const g = person({ shirt: 0x8a6a3a, pants: 0x4a3a28, hat: 'palha', hatColor: 0x5c4326 });
    g.add(tilt(cyl(0.3, 0.42, 0.09, 0x9a9a9a, -0.26, 1.18, 0), 1.3), capsule(0.17, 0.2, 0x5c4326, -0.3, 1.25, 0));
    return g.userData.hold(stick(1.2, 0, 0.3, 0), orb(0.16, 0.03, 0.12, 0x8a8f96, 0, -0.32, 0));
  },
  lenhador: () => person({ shirt: 0xb03a2e, hat: 'bone', hatColor: 0x2b2b2b }).userData.hold(stick(0.8, 0.02, -0.18, 0), box(0.24, 0.17, 0.05, 0xc0c4c8, 0.1, -0.5, 0)),
  motosserra: () => {
    const g = person({ shirt: 0xc0392b, pants: 0x33415c, hat: 'capacete', hatColor: 0xf39c12 });
    g.add(at(0.5, 1.05, 0, box(0.3, 0.24, 0.24, 0xf39c12, 0, 0, 0), box(0.85, 0.11, 0.04, 0xd0d4d8, 0.55, -0.02, 0), box(0.06, 0.12, 0.26, 0x222222, -0.18, 0.06, 0)));
    return g;
  },
  veneno: () => person({ shirt: 0x2c2c34, pants: 0x1c1c22, hat: 'bone', hatColor: 0x14141a }).userData.hold(box(0.24, 0.3, 0.17, 0x3fbf3f, 0.04, -0.16, 0), box(0.14, 0.04, 0.05, 0x2a8a2a, 0.04, 0.02, 0), cone(0.03, 0.12, 0x222222, 0.2, -0.02, 0).rotateZ(-1.2)),
  passaros: () => flock(any([[0xd94f30, 0x9c2f1a, 0xf3a683], [0xf2c230, 0x2b2b2b, 0xf7dd72], [0x3f9e54, 0x2d7a3e, 0xbfe3a0]])),
  gralha: () => flock([0x2456a6, 0x10131c, 0x3b72c4], 2),
  cachorro: dog,
  capivara: () => {
    const family = [0, 1].map((i) => {
      const c = capybara();
      c.position.x = -i * 1.3;
      c.scale.setScalar(1 - i * 0.4);
      return c;
    });
    const g = group(...family);
    g.userData.walk = (t, moving, pose) => family.forEach((c, i) => c.userData.walk(t + i * 0.3, moving, pose));
    return g;
  },
  macaco: monkey,
  anta: tapir,
  boi: zebu,
  seriema,
  tamandua: anteater,
  obra: bulldozer,
  garimpo: excavator,
};

export function trash() {
  const colors = [0xeeeeee, 0x2e86de, 0xe74c3c, 0x9aa0a6];
  const g = group(...colors.map((c, i) => (i % 2 ? ball(0.14, c, i * 0.22 - 0.3, 0.1, (i % 3) * 0.2) : cyl(0.08, 0.08, 0.32, c, i * 0.2 - 0.3, 0.08, -0.1))));
  g.children[0].rotation.z = 1.4;
  return g;
}

export const butt = () => group(box(0.22, 0.05, 0.05, 0xf4f4f4, 0, 0.05, 0), ball(0.05, 0xff5500, 0.13, 0.06, 0));

// Cenário fixo ao fundo, para o lugar ter cara de lugar.
// Um toco para cada árvore perdida, espalhados em volta, longe do tronco.
export function stumps(n) {
  const g = new THREE.Group();
  for (let i = 0; i < Math.min(n, 40); i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (2.6 + ((i * 1.7) % 5.5));
    const z = 0.6 - ((i * 1.3) % 4.2);
    g.add(cyl(0.3, 0.36, 0.4, 0x6b5240, x, 0.2, z), cyl(0.29, 0.29, 0.03, 0xe0b878, x, 0.41, z));
  }
  return g;
}

export function decor(type, empty = 0) {
  const g = new THREE.Group();
  const spot = (i, n) => [(i / (n - 1)) * 17 - 8.5 + (i % 3) * 0.3, -3.5 - (i % 3) * 1.3];
  const gone = Math.round(empty * 11);
  const order = [5, 1, 8, 3, 10, 0, 6, 2, 9, 4, 7]; // quem some primeiro
  for (let i = 0; i < 11; i++) {
    const [x, z] = spot(i, 11);
    // Os prédios ficam; o verde vai embora.
    if (type !== 'cidade' && order.indexOf(i) < gone) continue;
    if (type === 'cidade') {
      const h = 1.6 + (i % 4) * 0.7;
      g.add(box(0.95, h, 0.9, [0xb8b2a7, 0x9aa7b5, 0xc7a58b][i % 3], x, h / 2, z - 1));
      for (let y = 0.5; y < h - 0.3; y += 0.6) g.add(box(0.6, 0.25, 0.05, 0x5a6b7d, x, y, z - 0.53));
    } else if (type === 'floresta') {
      const h = 0.8 + (i % 4) * 0.3;
      const back = z - 3.5;
      g.add(cyl(0.14, 0.1, h, 0x6b5545, x, h / 2, back), ball(0.65 + (i % 3) * 0.2, [0x5c9460, 0x6ea568, 0x4f8458][i % 3], x, h + 0.4, back));
    } else {
      g.add(ball(0.25 + (i % 3) * 0.12, type === 'cerrado' ? 0x8a7a30 : 0x6f8f35, x, 0.15, z));
      if (type === 'pasto') g.add(box(0.08, 0.6, 0.08, 0x6b4a30, x + 0.5, 0.3, -2.8), box(1.3, 0.05, 0.04, 0x6b4a30, x + 0.5, 0.5, -2.8));
    }
  }
  return g;
}
