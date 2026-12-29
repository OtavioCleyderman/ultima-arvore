// Gerador das três árvores: madeira em uma única malha e folhas/flores
// instanciadas, para cada uma poder balançar, secar e cair sozinha.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const FRONT = new THREE.Vector3(0, 0, 1);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.max(0, Math.min(1, x));

function seeded(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

// Junta todos os troncos e galhos numa malha só, com cor por vértice.
function woodBuilder(rng) {
  const positions = [];
  const colors = [];
  const color = new THREE.Color();

  // Tubo que passa pelos pontos, afinando de r0 até r1.
  function tube(points, r0, r1, base, { sides = 7, rings = 0 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points);
    const steps = Math.max(3, Math.round(curve.getLength() * (rings ? 8 : 3.5)));
    let previous = null;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const center = curve.getPoint(t);
      const dir = curve.getTangent(t);
      const side = v(1, 0, 0).cross(dir).lengthSq() < 0.01 ? v(0, 0, 1) : v(1, 0, 0);
      const a = side.cross(dir).normalize();
      const b = dir.clone().cross(a);
      let r = THREE.MathUtils.lerp(r0, r1, t);
      if (rings && i % 2) r *= 1.08; // cicatrizes do tronco da palmeira
      const ring = Array.from({ length: sides }, (_, s) => {
        const angle = (s / sides) * Math.PI * 2;
        return center.clone().addScaledVector(a, Math.cos(angle) * r).addScaledVector(b, Math.sin(angle) * r);
      });
      if (previous) {
        for (let s = 0; s < sides; s++) {
          const n = (s + 1) % sides;
          color.set(base).multiplyScalar(0.8 + rng() * 0.35);
          if (rings && i % 2) color.multiplyScalar(0.7);
          for (const p of [previous[s], previous[n], ring[n], previous[s], ring[n], ring[s]]) {
            positions.push(p.x, p.y, p.z);
            colors.push(color.r, color.g, color.b);
          }
        }
      }
      previous = ring;
    }
  }

  function build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  return { tube, build };
}

// Triângulos visíveis dos dois lados, sem escurecer o verso.
function flatGeometry(triangles) {
  const positions = [];
  for (const [a, b, c] of triangles) positions.push(...a, ...b, ...c, ...a, ...c, ...b);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  return g;
}

// Flor de cinco pétalas, virada para +z.
function flowerGeometry() {
  const tris = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = (angle, r, z) => [Math.cos(angle) * r, Math.sin(angle) * r, z];
    tris.push([[0, 0, -0.03], p(a - 0.55, 0.11, 0.02), p(a, 0.16, 0.05)], [[0, 0, -0.03], p(a, 0.16, 0.05), p(a + 0.55, 0.11, 0.02)]);
  }
  return flatGeometry(tris);
}

// Tufo de agulhas da araucária.
function needleGeometry(rng) {
  const tris = [];
  for (let i = 0; i < 26; i++) {
    const d = v(rng() * 2 - 1, rng() * 1.6 - 0.6, rng() * 2 - 1).normalize();
    const side = d.clone().cross(UP).normalize().multiplyScalar(0.035);
    const tip = d.multiplyScalar(0.27 + rng() * 0.1);
    tris.push([side.toArray(), side.clone().negate().toArray(), tip.toArray()]);
  }
  return flatGeometry(tris);
}

// Segmento de uma folha em leque: nasce na origem, cresce em +y e verga na ponta.
const bladeGeometry = () =>
  flatGeometry([
    [[0, 0, 0], [0.075, 0.55, 0.02], [-0.075, 0.55, 0.02]],
    [[-0.075, 0.55, 0.02], [0.075, 0.55, 0.02], [0, 0.98, -0.07]],
    [[-0.022, 0.93, -0.055], [0.022, 0.93, -0.055], [0, 1.3, -0.34]],
  ]);

// Folhas instanciadas, com queda, secagem e balanço.
function foliage(geometry, items, wind) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = `uniform float wind;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `transformed.x += sin(wind * 2.6 + instanceMatrix[3].x * 2.0 + instanceMatrix[3].y * 3.0) * 0.022;
      #include <project_vertex>`,
    );
  };
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  mesh.castShadow = true;
  const o = new THREE.Object3D();
  items.forEach((it, i) => {
    o.position.copy(it.p);
    o.quaternion.copy(it.q);
    o.scale.copy(it.s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, it.color);
  });
  mesh.computeBoundingSphere();
  mesh.frustumCulled = false;
  return mesh;
}

// Folha virada para fora do centro do seu cacho, o que dá volume à copa.
function facing(position, center, rng) {
  const n = position.clone().sub(center).normalize().addScaledVector(UP, 0.45).add(v(0, 0, 0.35)).normalize();
  return new THREE.Quaternion().setFromUnitVectors(FRONT, n).multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, rng() * 6));
}

const uniform = (s) => v(s, s, s);
const inBall = (rng, r) => {
  const d = v(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1);
  return d.lengthSq() > 1 ? inBall(rng, r) : d.multiplyScalar(r);
};

function ipe(rng, wood) {
  const items = [];
  const tones = [0xffd60a, 0xffc300, 0xffe34d, 0xf2a900, 0xffea70];
  const cluster = (center, count, radius) => {
    for (let i = 0; i < count; i++) {
      const offset = inBall(rng, radius);
      offset.y *= 0.75;
      const p = center.clone().add(offset);
      items.push({ p, q: facing(p, center, rng), s: uniform(0.8 + rng() * 0.5), color: new THREE.Color(tones[Math.floor(rng() * tones.length)]) });
    }
  };
  const bark = 0x6b5240;
  wood.tube([v(0, 0, 0), v(0.06, 0.9, 0.02), v(-0.08, 1.7, 0), v(0, 2.4, 0)], 0.36, 0.22, bark, { sides: 9 });
  // Raízes aparentes.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    wood.tube([v(Math.cos(a) * 0.12, 0.45, Math.sin(a) * 0.12), v(Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42), v(Math.cos(a) * 0.75, -0.05, Math.sin(a) * 0.75)], 0.14, 0.03, bark);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rng() * 0.5;
    const reach = 1.3 + rng() * 0.6;
    const start = v(0, 1.8 + (i % 3) * 0.3, 0);
    const mid = v(Math.cos(a) * reach * 0.5, 3.1 + rng() * 0.4, Math.sin(a) * reach * 0.5);
    const end = v(Math.cos(a) * reach, 3.8 + rng() * 0.9, Math.sin(a) * reach);
    wood.tube([start, mid, end], 0.15, 0.05, bark);
    cluster(end, 90, 0.68);
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.9 + rng() * 0.3;
      const tip = mid.clone().add(v(Math.cos(b) * 0.75, 0.55 + rng() * 0.8, Math.sin(b) * 0.75));
      wood.tube([mid, mid.clone().lerp(tip, 0.5).add(v(0, 0.12, 0)), tip], 0.065, 0.02, bark, { sides: 5 });
      cluster(tip, 55, 0.55);
    }
  }
  wood.tube([v(0, 2.3, 0), v(0.1, 3.8, -0.1), v(0, 4.9, 0)], 0.16, 0.04, bark);
  cluster(v(0, 5, 0), 140, 0.85);
  return { geometry: flowerGeometry(), items, petals: true };
}

function araucaria(rng, wood) {
  const items = [];
  const tones = [0x24552f, 0x2f6b38, 0x3a7a3f, 0x1f4a2b];
  const tuft = (center, size) => {
    for (let i = 0; i < 4; i++) {
      const p = center.clone().add(inBall(rng, 0.22));
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rng() * 0.5 - 0.25, rng() * 6, rng() * 0.5 - 0.25));
      items.push({ p, q, s: uniform(size * (0.85 + rng() * 0.4)), color: new THREE.Color(tones[Math.floor(rng() * tones.length)]) });
    }
  };
  const bark = 0x5a3f30;
  wood.tube([v(0, 0, 0), v(0.03, 2.2, 0), v(-0.02, 4.4, 0.02), v(0, 6.5, 0)], 0.36, 0.11, bark, { sides: 9 });
  // Andares de galhos que saem quase retos e sobem na ponta, como um candelabro.
  [[3.3, 2.5, 6], [4.25, 2.25, 6], [5.1, 1.85, 6], [5.85, 1.35, 5], [6.35, 0.75, 4]].forEach(([y, len, n], row) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + row * 0.55 + rng() * 0.2;
      const l = len * (0.9 + rng() * 0.2);
      const at = (k, h) => v(Math.cos(a) * l * k, y + h, Math.sin(a) * l * k);
      wood.tube([v(0, y, 0), at(0.55, -0.12), at(0.88, 0.08), at(1, 0.55)], 0.1, 0.045, bark, { sides: 5 });
      tuft(at(1, 0.65), 1.15);
      tuft(at(0.82, 0.14), 0.75);
    }
  });
  tuft(v(0, 6.65, 0), 1.2);
  return { geometry: needleGeometry(rng), items };
}

function palmeira(rng, wood) {
  const items = [];
  wood.tube([v(0, 0, 0), v(0.08, 1.6, 0), v(-0.03, 3.4, 0), v(0, 5.1, 0)], 0.29, 0.22, 0x9a8a70, { sides: 10, rings: true });
  const top = v(0, 5.05, 0);

  // Uma folha em leque: cabo e segmentos abertos em volta da ponta.
  function fan(angle, lift, length, tones, count, size) {
    const out = v(Math.cos(angle), 0, Math.sin(angle));
    const tip = top.clone().addScaledVector(out, length).add(v(0, lift, 0));
    wood.tube([top, top.clone().addScaledVector(out, length * 0.5).add(v(0, lift * 0.75 + 0.12, 0)), tip], 0.06, 0.028, 0x7d9a34, { sides: 4 });
    const axis = out.clone().add(v(0, lift * 0.45, 0)).normalize();
    const side = axis.clone().cross(UP).normalize();
    const normal = side.clone().cross(axis).normalize();
    for (let i = 0; i < count; i++) {
      const spread = (i / (count - 1) - 0.5) * 3.9;
      const dir = axis.clone().multiplyScalar(Math.cos(spread)).addScaledVector(side, Math.sin(spread)).normalize();
      const x = dir.clone().cross(normal).normalize();
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, x.clone().cross(dir)));
      const s = size * (1 - Math.abs(spread) * 0.12) * (0.9 + rng() * 0.2);
      items.push({ p: tip.clone(), q, s: v(1, s, 1), color: new THREE.Color(tones[i % tones.length]) });
    }
  }
  const green = [0x3f8f35, 0x55a63c, 0x2f7a30];
  for (let i = 0; i < 16; i++) {
    const lift = [1.35, 0.75, 0.2, -0.15][i % 4];
    fan((i / 16) * Math.PI * 2 + rng() * 0.2, lift, lift > 1 ? 0.8 : 1.15, green, 21, 1.05);
  }
  // Folhas velhas penduradas e cachos de frutos.
  for (let i = 0; i < 5; i++) fan((i / 5) * Math.PI * 2 + 0.3, -1.1, 0.55, [0x9a7b42, 0x86682f], 11, 0.75);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.8;
    const end = v(Math.cos(a) * 0.55, 4.25, Math.sin(a) * 0.55);
    wood.tube([top, v(Math.cos(a) * 0.45, 4.9, Math.sin(a) * 0.45), end], 0.04, 0.02, 0xa07a30, { sides: 4 });
    for (let j = 0; j < 14; j++) {
      const p = end.clone().add(inBall(rng, 0.16)).add(v(0, rng() * 0.45, 0));
      wood.tube([p, p.clone().add(v(0, 0.06, 0)), p.clone().add(v(0, 0.12, 0))], 0.06, 0.04, 0xa4461f, { sides: 5 });
    }
  }
  return { geometry: bladeGeometry(), items };
}

const SHAPES = { ipe, araucaria, palmeira };
const WHITE = new THREE.Color(0xffffff);
const DEAD = { fogo: [0x1c1512, 0x241c18], veneno: [0x7a5a2c, 0x9a8a70], seca: [0x8a5a20, 0xb59a78], garimpo: [0x75702c, 0xb0a48a] };

export function createTree(shape) {
  const rng = seeded(shape.length * 977 + shape.charCodeAt(0));
  const builder = woodBuilder(rng);
  const { geometry, items, petals } = SHAPES[shape](rng, builder);
  const wind = { value: 0 };
  const wood = builder.build();
  const leaves = foliage(geometry, items, wind);
  const group = new THREE.Group().add(wood, leaves);
  for (const it of items) Object.assign(it, { delay: rng(), drift: inBall(rng, 0.9), rest: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, rng() * 6)) });

  // Algumas flores caindo o dia todo (só no ipê).
  const falling = petals
    ? foliage(flowerGeometry(), Array.from({ length: 24 }, (_, i) => ({ p: v(0, -1, 0), q: new THREE.Quaternion(), s: uniform(0.8), color: items[i * 7].color })), wind)
    : null;
  if (falling) group.add(falling);

  const o = new THREE.Object3D();
  const color = new THREE.Color();

  return {
    group,
    leaves: items,
    sway(time) {
      wind.value = time;
      if (!falling?.visible) return;
      for (let i = 0; i < falling.count; i++) {
        const k = (time * 0.12 + i / falling.count) % 1;
        const from = items[(i * 41) % items.length].p;
        o.position.set(from.x + Math.sin(time + i) * 0.4 + k, from.y * (1 - k) + 0.05, from.z + Math.cos(time * 0.7 + i) * 0.4);
        o.rotation.set(k < 0.9 ? time * 2 + i : -Math.PI / 2, i, k < 0.9 ? time : 0);
        o.scale.setScalar(0.8);
        o.updateMatrix();
        falling.setMatrixAt(i, o.matrix);
      }
      falling.instanceMatrix.needsUpdate = true;
    },
    // t: segundos desde o golpe.
    die(cause, t) {
      if (falling) falling.visible = false;
      const tones = DEAD[cause];
      if (!tones || t <= 0) return;
      const after = clamp01(t / 2.6);
      const drops = cause !== 'garimpo';
      wood.material.color.copy(WHITE).lerp(color.set(tones[1]), after);
      items.forEach((it, i) => {
        leaves.setColorAt(i, color.copy(it.color).lerp(new THREE.Color(tones[0]), after));
        if (!drops) return;
        const f = clamp01((t - 0.3 - it.delay * 2) / 1.5);
        o.position.copy(it.p).addScaledVector(it.drift, f);
        o.position.y = THREE.MathUtils.lerp(it.p.y, 0.05 + it.delay * 0.08, f * f);
        o.quaternion.copy(it.q).slerp(it.rest, f);
        o.scale.copy(it.s);
        if (cause === 'fogo') o.scale.multiplyScalar(1 - clamp01((t - it.delay) / 2) * 0.75);
        o.updateMatrix();
        leaves.setMatrixAt(i, o.matrix);
      });
      leaves.instanceColor.needsUpdate = true;
      leaves.instanceMatrix.needsUpdate = true;
    },
  };
}

// Folhas arrancadas e poeira no momento da queda, soltas no mundo.
export function createBurst(tree, rng = Math.random) {
  tree.group.updateMatrixWorld();
  const picks = Array.from({ length: 260 }, () => tree.leaves[Math.floor(rng() * tree.leaves.length)]);
  const parts = picks.map((it) => ({
    p: it.p.clone().applyMatrix4(tree.group.matrixWorld),
    speed: v(rng() * 3 - 1.5, rng() * 2.5, rng() * 3 - 1.5),
    color: it.color,
  }));
  const chips = foliage(flowerGeometry(), parts.map((p) => ({ p: p.p, q: new THREE.Quaternion(), s: uniform(0.9), color: p.color })), { value: 0 });
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xcdbb98, transparent: true, opacity: 0, depthWrite: false });
  const puff = new THREE.IcosahedronGeometry(0.5, 1);
  const dust = Array.from({ length: 16 }, () => {
    const m = new THREE.Mesh(puff, dustMat);
    m.position.set(rng() * 6 - 3, 0.2, rng() * 2 - 1);
    return m;
  });
  const group = new THREE.Group().add(chips, ...dust);
  const o = new THREE.Object3D();

  return {
    group,
    // t: segundos desde o golpe; a árvore chega ao chão por volta de 1,8 s.
    update(t) {
      const s = Math.max(0, t);
      parts.forEach((part, i) => {
        o.position.copy(part.p).addScaledVector(part.speed, Math.min(s, 1.2));
        o.position.y = Math.max(0.05, o.position.y - s * s * 0.9);
        o.rotation.set(o.position.y > 0.05 ? s * 5 + i : -Math.PI / 2, i, 0);
        o.scale.setScalar(t > 0 ? 0.9 : 0);
        o.updateMatrix();
        chips.setMatrixAt(i, o.matrix);
      });
      chips.instanceMatrix.needsUpdate = true;
      const k = clamp01((t - 1.4) / 2);
      dustMat.opacity = k > 0 ? 0.6 * (1 - k) : 0;
      for (const d of dust) d.scale.setScalar(0.3 + k * 2.6);
    },
  };
}
