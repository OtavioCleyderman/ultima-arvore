import * as THREE from 'three';
import { ACTORS, mat, mesh, ball, trash, butt, flame, decor } from './actors.js';
import { PEOPLE } from './story.js';

// Cilindro ligando dois pontos (tronco e galhos).
function limb(a, b, r0, r1, color) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = mesh(new THREE.CylinderGeometry(r1, r0, dir.length(), 6), color);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return m;
}

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const blob = (r, color, p) => {
  const m = ball(r, color, p.x, p.y, p.z);
  m.userData.leaf = true;
  return m;
};

const SHAPES = {
  ipe(tree) {
    const wood = 0x6b4a30;
    tree.add(limb(v(0, 0, 0), v(0, 2.6, 0), 0.38, 0.24, wood));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const tip = v(Math.cos(a) * 1.5, 3.8 + (i % 3) * 0.35, Math.sin(a) * 1.5);
      tree.add(limb(v(0, 2.3, 0), tip, 0.16, 0.07, wood));
      tree.add(blob(0.95, i % 2 ? 0xffd21f : 0xf4b400, tip));
    }
    tree.add(blob(1.3, 0xffdd33, v(0, 4.7, 0)));
  },
  araucaria(tree) {
    const wood = 0x5a3d2b;
    tree.add(limb(v(0, 0, 0), v(0, 6, 0), 0.36, 0.15, wood));
    [[3.6, 2.4], [4.7, 2.0], [5.7, 1.5]].forEach(([y, len], row) => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + row * 0.5;
        const mid = v(Math.cos(a) * len * 0.75, y - 0.1, Math.sin(a) * len * 0.75);
        const tip = v(Math.cos(a) * len, y + 0.55, Math.sin(a) * len);
        tree.add(limb(v(0, y, 0), mid, 0.1, 0.08, wood), limb(mid, tip, 0.08, 0.05, wood));
        const tuft = blob(0.45, 0x2f5d34, tip);
        tuft.scale.y = 0.65;
        tree.add(tuft);
      }
    });
    tree.add(blob(0.6, 0x2f5d34, v(0, 6.2, 0)));
  },
  palmeira(tree) {
    tree.add(limb(v(0, 0, 0), v(0, 5, 0), 0.34, 0.27, 0x8a7a62));
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const lift = i % 2 ? 1.1 : 0.4;
      const end = v(Math.cos(a) * 1.3, 5 + lift, Math.sin(a) * 1.3);
      tree.add(limb(v(0, 5, 0), end, 0.08, 0.04, 0x6f8f2f));
      const fan = mesh(new THREE.CircleGeometry(1, 7, 0, Math.PI * 1.5), i % 2 ? 0x3f8f3a : 0x5aa83f);
      fan.material.side = THREE.DoubleSide;
      fan.position.copy(end);
      fan.rotation.set(-Math.PI / 2.4, -a + Math.PI / 2, 0, 'YXZ');
      fan.userData.leaf = true;
      tree.add(fan);
    }
    for (let i = 0; i < 5; i++) tree.add(blob(0.2, 0x9a4a22, v(Math.cos(i) * 0.35, 4.6, Math.sin(i) * 0.35)));
  },
};

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = THREE.MathUtils.lerp;
const EDGE = 8.5;

// Segundos entre o agressor aparecer e o golpe.
export const STRIKE = 1.4;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4e8);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x556644, 1.6);
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
  sun.position.set(5, 10, 6);
  const ground = mesh(new THREE.CylinderGeometry(9, 9, 0.6, 28), 0x3f7a3a, 0, -0.3, 0);
  scene.add(hemi, sun, ground);

  let world = new THREE.Group();
  let tree = new THREE.Group();
  let walkers = [];
  let dying = null;
  let marked = false;
  let distance = 15;
  const sky = new THREE.Color();
  const groundColor = new THREE.Color();
  scene.add(world);

  // Libera a memória da GPU ao recomeçar o dia.
  const drop = (obj) => {
    obj.removeFromParent();
    obj.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  };

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em telas estreitas (celular em pé) a câmera recua para a cena caber.
    distance = 15 * Math.max(1, 0.85 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function spawn(event) {
    const { kind, from, lane } = event;
    const model = ACTORS[kind]();
    const action = PEOPLE[kind]?.action ?? (kind === 'passaros' || kind === 'gralha' ? 'pousa' : 'passa');
    const stops = { descansa: 3.5, analisa: 2.8, pousa: 2.5 }[action] ?? 0;
    // Quem para chega perto do tronco; quem só passa vai na frente ou atrás.
    const z = stops ? 1.2 : lane < 0.6 ? 1.2 + lane * 3 : -1.5 - (lane - 0.6) * 2;
    model.rotation.y = from > 0 ? Math.PI : 0;
    world.add(model);
    walkers.push({ model, action, stops, from, z, stopX: from * 1.2, age: 0, done: false });
  }

  function leave(walker) {
    if (walker.action === 'lixo') {
      const t = trash();
      t.position.set(walker.model.position.x, 0, walker.z - 0.5);
      world.add(t);
    } else if (walker.action === 'bituca') {
      const b = butt();
      b.position.set(walker.model.position.x, 0, walker.z - 0.4);
      world.add(b);
    } else if (walker.model.userData.marks) {
      // X vermelho no tronco: um mau sinal que pode ou não se cumprir.
      for (const r of [0.8, -0.8]) {
        const bar = mesh(new THREE.BoxGeometry(0.1, 0.6, 0.05), 0xe00000, 0, 1.2, 0.42);
        bar.rotation.z = r;
        tree.add(bar);
      }
    }
  }

  function updateWalkers(dt, time) {
    for (const w of [...walkers]) {
      w.age += dt;
      const flies = w.model.userData.flies;
      const speed = flies ? 4.5 : 2.6;
      const travel = w.from * EDGE - w.stopX;
      const arrive = Math.abs(travel) / speed;
      let x;
      let moving = true;
      if (w.stops && w.age > arrive && w.age < arrive + w.stops) {
        x = w.stopX;
        moving = false;
      } else {
        const walked = w.stops && w.age >= arrive + w.stops ? w.age - w.stops : w.age;
        x = w.from * EDGE - w.from * speed * walked;
      }
      // Lixo e bituca caem quando a pessoa passa pelo meio; os outros marcam ao parar.
      const trigger = w.stops ? !moving : x * w.from < 1.5;
      if (trigger && !w.done) {
        w.done = true;
        leave(w);
      }
      const y = flies ? (moving ? 5.2 + Math.sin(time * 2) * 0.3 : 4.9) : 0;
      w.model.position.set(x, y, flies && !moving ? 1.9 : w.z);
      w.model.userData.walk?.(time, moving || flies);
      if (x * w.from < -EDGE - 2) {
        drop(w.model);
        walkers.splice(walkers.indexOf(w), 1);
      }
    }
  }

  // ---------- Mortes ----------

  function startDeath(cause) {
    dying = { cause, t: -STRIKE, extras: [], parts: [] };
    tree.traverse((o) => {
      if (o.isMesh) dying.parts.push({ o, color: o.material.color.clone(), y: o.position.y, leaf: o.userData.leaf, delay: Math.random() });
    });
    const add = (obj, x, y, z) => {
      obj.position.set(x, y, z);
      world.add(obj);
      return obj;
    };
    if (cause === 'motosserra') dying.killer = add(ACTORS.motosserra(), -EDGE, 0, 0.3);
    if (cause === 'obra') dying.killer = add(ACTORS.obra(), -EDGE - 1, 0, 0.3);
    if (cause === 'veneno') dying.killer = add(ACTORS.veneno(), -EDGE, 0, 0.3);
    if (cause === 'garimpo') {
      dying.killer = add(ACTORS.garimpo(), -EDGE - 1, 0, -0.8);
      for (let i = 0; i < 6; i++) {
        const mud = add(mesh(new THREE.CircleGeometry(1.1, 9), i % 2 ? 0x6b4a22 : 0x8a7a3a), Math.cos(i) * 2.6, 0.02 + i * 0.002, Math.sin(i) * 2.2);
        mud.rotation.x = -Math.PI / 2;
        mud.scale.setScalar(0.01);
        dying.extras.push(mud);
      }
    }
    if (cause === 'fogo') {
      for (let i = 0; i < 46; i++) {
        const r = i < 14 ? 0.7 : 1 + Math.random() * 3.5;
        const a = Math.random() * Math.PI * 2;
        const f = add(flame(0.6 + Math.random() * 1.6), Math.cos(a) * r, 0, Math.sin(a) * r * 0.7);
        f.userData.base = i < 14 ? Math.random() * 4.5 : 0;
        f.position.y += f.userData.base;
        f.scale.setScalar(0.01);
        dying.extras.push(f);
      }
    }
    if (cause === 'seca') {
      for (let i = 0; i < 18; i++) {
        const crack = add(mesh(new THREE.BoxGeometry(1 + Math.random() * 2, 0.02, 0.07), 0x4a3420), Math.random() * 12 - 6, 0.02, Math.random() * 8 - 4);
        crack.rotation.y = Math.random() * Math.PI;
        crack.scale.x = 0.01;
        dying.extras.push(crack);
      }
    }
  }

  function updateDeath(dt, time) {
    const d = dying;
    d.t += dt;
    const approach = clamp01(1 + d.t / STRIKE);
    const after = clamp01(d.t / 3.2); // progresso depois do golpe

    if (d.killer) {
      const stop = { motosserra: -1.5, obra: -1.8, veneno: -0.9, garimpo: -3.6 }[d.cause];
      d.killer.position.x = lerp(-EDGE, stop, approach) + (d.cause === 'obra' ? clamp01(d.t * 3) * 0.9 : 0);
      d.killer.position.y = d.cause === 'motosserra' && d.t > 0 && d.t < 1.2 ? Math.random() * 0.08 : 0;
      d.killer.userData.walk?.(time, approach < 1);
    }

    if (d.cause === 'motosserra') {
      const f = clamp01((d.t - 0.5) / 1.6);
      tree.rotation.z = -f * f * (Math.PI / 2 - 0.1);
    } else if (d.cause === 'obra') {
      const f = clamp01(d.t / 1.4);
      tree.rotation.z = -f * f * (Math.PI / 2 - 0.25);
      tree.position.set(f * 1.2, Math.sin(f * Math.PI) * 1.2 + f * 0.3, 0);
    } else if (d.cause === 'garimpo') {
      d.extras.forEach((mud, i) => mud.scale.setScalar(clamp01((d.t + STRIKE - i * 0.2) / 2) || 0.01));
      tree.position.y = -after * 2.2;
      tree.rotation.z = after * 0.55;
    } else if (d.cause === 'fogo') {
      d.extras.forEach((f, i) => {
        const grow = clamp01((d.t + STRIKE * 0.6 - (i % 10) * 0.08) * 1.4);
        const die = 1 - clamp01((d.t - 3) / 2) * 0.85;
        f.scale.set(grow * die || 0.01, grow * die * (1 + Math.sin(time * 17 + i) * 0.25) || 0.01, grow * die || 0.01);
      });
    } else if (d.cause === 'seca') {
      d.extras.forEach((c, i) => (c.scale.x = clamp01((d.t + STRIKE - i * 0.05) * 1.2) || 0.01));
      sky.lerp(new THREE.Color(0xe8641e), dt * 1.5);
      groundColor.lerp(new THREE.Color(0xb08a55), dt * 1.2);
    }

    // Cor e folhas: cada causa deixa a árvore de um jeito.
    const dead = { fogo: 0x141010, veneno: 0x6a5a40, seca: 0x7a5a30, garimpo: 0x6b5a30 }[d.cause];
    for (const p of d.parts) {
      if (dead !== undefined) p.o.material.color.copy(p.color).lerp(new THREE.Color(dead), after);
      const falls = p.leaf && (d.cause === 'veneno' || d.cause === 'seca' || d.cause === 'fogo');
      if (falls) {
        const f = clamp01((d.t - p.delay * 1.8) / 1.4);
        p.o.position.y = lerp(p.y, 0.1, f * f);
        if (d.cause === 'fogo') p.o.scale.setScalar(1 - f * 0.9);
      }
    }
  }

  return {
    reset(shape, place) {
      drop(world);
      world = new THREE.Group();
      tree = new THREE.Group();
      SHAPES[shape](tree);
      world.add(tree, decor(place.decor));
      scene.add(world);
      walkers = [];
      dying = null;
      marked = false;
      sky.set(place.sky);
      groundColor.set(place.ground);
    },
    spawn(event) {
      spawn(event);
      // Só às vezes o empreiteiro deixa o X, e no máximo um por dia.
      if (event.kind === 'empreiteiro' && event.lane < 0.3 && !marked) {
        marked = true;
        walkers.at(-1).model.userData.marks = true;
      }
    },
    startDeath,
    // day: 0 (manhã) a 1 (fim de tarde).
    render(time, dt, day = 0.25) {
      updateWalkers(dt, time);
      if (dying) updateDeath(dt, time);
      else {
        tree.rotation.z = Math.sin(time * 1.3) * 0.012;
        tree.rotation.y = Math.sin(time * 0.15) * 0.3;
      }
      const dusk = clamp01((day - 0.55) / 0.45);
      scene.background.copy(sky).lerp(new THREE.Color(0xe59a6a), dusk * 0.6);
      ground.material.color.copy(groundColor);
      sun.position.x = lerp(7, -7, clamp01(day));
      hemi.intensity = 1.6 - dusk * 0.4;

      const shake = dying && dying.t > 0 && dying.t < 0.5 && !matchMedia('(prefers-reduced-motion: reduce)').matches ? (0.5 - dying.t) * 0.7 : 0;
      camera.position.set((Math.random() - 0.5) * shake, 3 + distance * 0.3 + (Math.random() - 0.5) * shake, distance);
      camera.lookAt(0, 2.6, 0);
      renderer.render(scene, camera);
    },
  };
}
