import * as THREE from 'three';

const mat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 });

function mesh(geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  return m;
}

// Cilindro ligando dois pontos (tronco e galhos).
function limb(a, b, r0, r1, color) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = mesh(new THREE.CylinderGeometry(r1, r0, dir.length(), 6), color);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return m;
}

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const blob = (r, color, p) => mesh(new THREE.IcosahedronGeometry(r, 0), color, p.x, p.y, p.z);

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
      tree.add(fan);
    }
    for (let i = 0; i < 5; i++) tree.add(blob(0.2, 0x9a4a22, v(Math.cos(i) * 0.35, 4.6, Math.sin(i) * 0.35)));
  },
};

function threatModel(type) {
  const g = new THREE.Group();
  if (type === 'motosserra') {
    g.add(
      mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), 0x33415c, -0.15, 0.35, 0),
      mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), 0x33415c, 0.15, 0.35, 0),
      mesh(new THREE.BoxGeometry(0.65, 0.8, 0.4), 0xc0392b, 0, 1.1, 0),
      blob(0.28, 0xe0ac7e, v(0, 1.78, 0)),
      mesh(new THREE.BoxGeometry(0.35, 0.3, 0.3), 0xf39c12, -0.55, 1.05, 0.2),
      mesh(new THREE.BoxGeometry(0.8, 0.12, 0.05), 0xd0d0d0, -1.1, 1.05, 0.2),
    );
  } else if (type === 'obra') {
    g.add(
      mesh(new THREE.BoxGeometry(2, 0.5, 1.3), 0x333333, 0, 0.3, 0),
      mesh(new THREE.BoxGeometry(1.5, 0.6, 1.1), 0xf2b705, 0.1, 0.85, 0),
      mesh(new THREE.BoxGeometry(0.7, 0.8, 0.9), 0x8fb8c9, 0.45, 1.55, 0),
      mesh(new THREE.BoxGeometry(0.18, 1, 1.8), 0xd99e00, -1.2, 0.55, 0),
    );
  } else {
    for (let i = 0; i < 14; i++) {
      const h = 0.7 + (i % 4) * 0.35;
      const flame = mesh(new THREE.ConeGeometry(0.3, h, 5), i % 2 ? 0xff6a00 : 0xffb000, (i % 5) * 0.4 - 0.8, h / 2, (i % 3) * 0.6 - 0.6);
      flame.material.emissive.set(0x883300);
      g.add(flame);
    }
  }
  return g;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fd4e8);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x556644, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.6);
  sun.position.set(5, 10, 6);
  scene.add(sun);

  const ground = mesh(new THREE.CylinderGeometry(9, 9, 0.6, 24), 0x3f7a3a, 0, -0.3, 0);
  scene.add(ground);

  let pivot = new THREE.Group();
  scene.add(pivot);
  let threat = null;
  let threatType = null;
  let fall = 0;

  // Libera a memória da GPU ao trocar de árvore ou ameaça.
  const drop = (obj) => {
    scene.remove(obj);
    obj.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  };

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em telas estreitas (celular em pé) a câmera recua para a copa caber.
    const d = 15 * Math.max(1, 0.85 / camera.aspect);
    camera.position.set(0, 3 + d * 0.3, d);
    camera.lookAt(0, 3, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  return {
    plant(shape, place) {
      drop(pivot);
      pivot = new THREE.Group();
      SHAPES[shape](pivot);
      scene.add(pivot);
      fall = 0;
      scene.background.set(place.sky);
      ground.material.color.set(place.ground);
      this.setThreat(null);
    },
    setThreat(type) {
      if (type === threatType) return;
      if (threat) drop(threat);
      threatType = type;
      threat = type ? threatModel(type) : null;
      if (threat) scene.add(threat);
    },
    // progress: 0 (ameaça acabou de chegar) até 1 (alcançou a árvore).
    render(time, { progress = 0, dead = false, dt = 0 } = {}) {
      if (threat) {
        threat.position.x = 6.5 - 5 * Math.min(1, progress);
        threat.position.z = 1;
        threat.position.y = Math.abs(Math.sin(time * 14)) * 0.06;
      }
      if (dead) {
        fall = Math.min(1, fall + dt * 0.7);
        pivot.rotation.z = fall * fall * (Math.PI / 2 - 0.12);
      } else {
        pivot.rotation.z = Math.sin(time * 1.3) * 0.012 + (threat ? Math.sin(time * 40) * 0.01 * progress : 0);
        pivot.rotation.y = Math.sin(time * 0.15) * 0.5;
      }
      renderer.render(scene, camera);
    },
  };
}
