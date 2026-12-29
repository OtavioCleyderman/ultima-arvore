// Céu, chão, vegetação rasteira e horizonte.
import * as THREE from 'three';
import { mat, mesh, ball } from './actors.js';

// Sorteio próprio (com semente): o cenário é sempre igual para o mesmo lugar
// e não interfere no sorteio do dia.
function seeded(text) {
  let s = [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const DUSK_TOP = new THREE.Color(0x5b5b96);
const DUSK_HORIZON = new THREE.Color(0xffa463);
const WHITE = new THREE.Color(0xffffff);

export function createSky(scene) {
  const uniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    sunColor: { value: new THREE.Color(0xfff2c4) },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      vertexShader: `
        varying vec3 dir;
        void main() {
          dir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 top, horizon, sunColor, sunDir;
        varying vec3 dir;
        void main() {
          vec3 color = mix(horizon, top, smoothstep(0.0, 0.32, dir.y));
          float s = max(dot(normalize(dir), sunDir), 0.0);
          color += sunColor * (smoothstep(0.9993, 0.9996, s) + pow(s, 60.0) * 0.25);
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  const fog = new THREE.Fog(0xffffff, 19, 70);
  scene.fog = fog;

  const clouds = new THREE.Group();
  const rng = seeded('nuvens');
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.75 });
  const puff = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 7; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 5; j++) {
      const p = new THREE.Mesh(puff, cloudMat);
      p.position.set(j * 1.5 - 3, rng() * 0.6, rng());
      p.scale.set(1.2 + rng(), 0.5 + rng() * 0.6, 1);
      cloud.add(p);
    }
    cloud.position.set(rng() * 90 - 45, 7 + rng() * 9, -45 - rng() * 15);
    clouds.add(cloud);
  }
  scene.add(dome, clouds);

  return {
    update(base, dusk, sunDir, dt) {
      uniforms.top.value.copy(base).multiplyScalar(0.72).lerp(DUSK_TOP, dusk * 0.8);
      uniforms.horizon.value.copy(base).lerp(WHITE, 0.45).lerp(DUSK_HORIZON, dusk * 0.85);
      uniforms.sunDir.value.copy(sunDir);
      fog.color.copy(uniforms.horizon.value);
      cloudMat.color.copy(WHITE).lerp(DUSK_HORIZON, dusk * 0.6);
      for (const c of clouds.children) c.position.x = ((c.position.x + dt * 0.35 + 50) % 100) - 50;
    },
  };
}

// O centro é plano (é onde tudo acontece); os morros começam longe.
const height = (x, z) => {
  const d = Math.max(0, Math.hypot(x, z) - 14);
  return Math.min(1, d / 14) * (1.6 + Math.sin(x * 0.19) * 1.3 + Math.cos(z * 0.23 + x * 0.07) * 1.1);
};

function terrain(rng, flat) {
  const geometry = new THREE.PlaneGeometry(150, 110, 90, 66);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -30);
  const pos = geometry.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, flat ? 0 : height(x, z));
    // Manchas claras e escuras, que multiplicam a cor do chão do lugar.
    const shade = 0.9 + Math.sin(x * 0.7) * Math.cos(z * 0.9) * 0.07 + rng() * 0.08;
    colors.push(shade, shade, shade);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  const m = new THREE.Mesh(geometry, material);
  m.receiveShadow = true;
  return m;
}

// Muitas cópias de uma forma, desenhadas de uma vez só (leve no celular).
function scatter(geometry, material, count, rng, place) {
  const inst = new THREE.InstancedMesh(geometry, material, count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    place(o, rng, i);
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  }
  inst.receiveShadow = true;
  return inst;
}

const around = (o, rng, min, max) => {
  const a = rng() * Math.PI * 2;
  const r = min + Math.sqrt(rng()) * (max - min);
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r * 0.8 - 2;
  o.position.set(x, height(x, z), z);
  o.rotation.set(0, rng() * Math.PI, 0);
};

// Capim que balança com o vento.
function grassMaterial(wind) {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = `uniform float wind;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      transformed.x += sin(wind * 2.0 + instanceMatrix[3].x * 0.8 + instanceMatrix[3].z) * position.y * 0.25;`,
    );
  };
  return material;
}

function tuftGeometry() {
  const positions = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    const dx = Math.cos(a) * 0.09;
    const dz = Math.sin(a) * 0.09;
    const [p, q, tip] = [[-dx, 0, -dz], [dx, 0, dz], [dx * 0.6, 0.32, dz * 0.6]];
    positions.push(...p, ...q, ...tip, ...q, ...p, ...tip);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Normais para cima: o capim recebe a mesma luz do chão.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

// empty: quanto do verde ao fundo já se perdeu (0 a 0.9).
export function createLand(place, empty = 0) {
  const rng = seeded(place.id);
  const group = new THREE.Group();
  const wind = { value: 0 };
  const city = place.decor === 'cidade';
  const ground = terrain(rng, city);
  group.add(ground);

  const grass = grassMaterial(wind);
  const density = { cidade: 0, floresta: 2600, pasto: 2000, cerrado: 1100 }[place.decor];
  if (density) {
    group.add(scatter(tuftGeometry(), grass, density, rng, (o, r) => {
      around(o, r, 1.2, 24);
      o.scale.setScalar(0.6 + r() * 0.9);
    }));
    group.add(scatter(new THREE.IcosahedronGeometry(0.16, 0), mat(0x8c8880), 35, rng, (o, r) => {
      around(o, r, 2.5, 20);
      o.scale.set(0.5 + r() * 1.5, 0.4 + r() * 0.8, 0.5 + r());
    }));
  }
  if (place.decor === 'floresta' || place.decor === 'pasto') {
    for (const color of [0xffffff, 0xf2c94c, 0xc77dd6]) {
      group.add(scatter(new THREE.IcosahedronGeometry(0.05, 0), mat(color), 40, rng, (o, r) => {
        around(o, r, 2, 14);
        o.position.y += 0.18;
      }));
    }
  }

  // Árvores ou prédios distantes, para dar profundidade.
  if (place.decor === 'floresta') {
    const far = (o, r) => {
      const x = r() * 90 - 45;
      const z = -13 - r() * 28;
      o.position.set(x, height(x, z) + 1, z);
      o.scale.set(0.7 + r() * 0.8, 0.8 + r() * 1.3, 0.7 + r() * 0.8);
    };
    // Tons claros e azulados ao fundo, para a árvore principal se destacar.
    for (const color of [0x6a9a7a, 0x7fae86, 0x5d8a74]) {
      const woods = scatter(new THREE.IcosahedronGeometry(1, 0), mat(color), 110, rng, far);
      woods.count = Math.round(110 * (1 - empty)); // o resto continua no mesmo lugar
      group.add(woods);
    }
  } else if (city) {
    for (let i = 0; i < 46; i++) {
      const h = 3 + rng() * 8;
      const x = rng() * 80 - 40;
      group.add(mesh(new THREE.BoxGeometry(1.5 + rng() * 2, h, 1.5), [0x8d9aab, 0xa9a59d, 0x9c8f86][i % 3], x, h / 2, -16 - rng() * 22));
    }
    // Meio-fio, rua e canteiro em volta do tronco.
    group.add(mesh(new THREE.BoxGeometry(80, 0.12, 0.25), 0xd8d5cc, 0, 0.06, 2.6));
    group.add(mesh(new THREE.BoxGeometry(80, 0.03, 2.6), 0x34363a, 0, 0.015, 4.1));
    for (let x = -30; x <= 30; x += 3) group.add(mesh(new THREE.BoxGeometry(1.3, 0.035, 0.1), 0xf2d45c, x, 0.02, 4.1));
    group.add(mesh(new THREE.BoxGeometry(2.1, 0.06, 2.1), 0x5b412b, 0, 0.03, 0));
    for (let x = -12; x <= 12; x += 6) {
      group.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 6), 0x45484d, x, 1.3, -2.2), ball(0.18, 0xfff0b0, x, 2.7, -2.2));
    }
  } else {
    for (let i = 0; i < 60; i++) {
      const x = rng() * 90 - 45;
      const z = -14 - rng() * 26;
      const y = height(x, z);
      const bush = ball(0.5 + rng() * 0.7, place.decor === 'cerrado' ? 0x7d7a34 : 0x55732f, x, y + 0.6, z);
      if (i % 10 >= Math.round(empty * 10)) group.add(bush);
    }
  }

  return {
    group,
    // A cor do chão muda na seca e depois do fogo.
    update(time, color) {
      wind.value = time;
      ground.material.color.copy(color);
      grass.color.copy(color).multiplyScalar(1.12);
    },
  };
}
