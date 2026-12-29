// Efeitos das mortes: fumaça, fogo, brasas, lascas, terra, lama e poeira.
import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const GRAY = new THREE.Color();

// Partículas macias (pontos redondos), todas desenhadas de uma vez.
// Contornos de cada partícula dentro do seu quadrado.
const ROUND = `float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = vAlpha * smoothstep(1.0, 0.25, d);`;
// Labareda: larga embaixo, pontuda em cima e mais clara no miolo.
const FLAME = `vec2 q = gl_PointCoord - vec2(0.5, 0.68);
        float up = max(-q.y, 0.0);
        q.x += sin(up * 14.0 + vAlpha * 20.0) * up * 0.12;
        float width = q.y > 0.0 ? sqrt(max(0.09 - q.y * q.y, 0.0)) : 0.3 * max(1.0 - up / 0.66, 0.0);
        float a = vAlpha * smoothstep(0.0, 0.09, width - abs(q.x));
        float core = smoothstep(0.22, 0.02, length(q * vec2(1.6, 1.0)));`;

function softParticles(count, blending, flame = false) {
  const geometry = new THREE.BufferGeometry();
  const attr = (name, size) => {
    const a = new THREE.BufferAttribute(new Float32Array(count * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const position = attr('position', 3);
  const color = attr('color', 3);
  const size = attr('size', 1);
  const alpha = attr('alpha', 1);
  const scale = { value: 600 };
  const material = new THREE.ShaderMaterial({
    uniforms: { scale },
    transparent: true,
    depthWrite: false,
    blending,
    vertexShader: `
      attribute float size, alpha;
      attribute vec3 color;
      uniform float scale;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = alpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * scale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        ${flame ? FLAME : ROUND}
        if (a < 0.01) discard;
        gl_FragColor = vec4(${flame ? 'mix(vColor, vec3(1.0, 0.85, 0.3), core)' : 'vColor'}, a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  const list = Array.from({ length: count }, () => ({ life: 0 }));
  let next = 0;

  return {
    points,
    scale,
    emit({ p, v = [0, 0, 0], life = 1, size: s = 0.5, grow = 0, color: c, alpha: a = 1, gravity = 0, drag = 0 }) {
      const part = list[next];
      next = (next + 1) % count;
      Object.assign(part, { x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], life, max: life, s, grow, a, gravity, drag });
      part.color = GRAY.set(c).clone();
    },
    update(dt) {
      list.forEach((part, i) => {
        if (part.life <= 0) {
          alpha.array[i] = 0;
          return;
        }
        part.life -= dt;
        const k = 1 - Math.max(0, part.life) / part.max;
        const slow = 1 - part.drag * dt;
        part.vx *= slow;
        part.vz *= slow;
        part.vy = part.vy * slow - part.gravity * dt;
        part.x += part.vx * dt;
        part.y = Math.max(0.03, part.y + part.vy * dt);
        part.z += part.vz * dt;
        position.setXYZ(i, part.x, part.y, part.z);
        color.setXYZ(i, part.color.r, part.color.g, part.color.b);
        size.array[i] = part.s + part.grow * k;
        alpha.array[i] = part.a * Math.min(1, k * 8) * (1 - k);
      });
      position.needsUpdate = color.needsUpdate = size.needsUpdate = alpha.needsUpdate = true;
    },
  };
}

// Pedaços sólidos (lascas, torrões, gotas de lama) que caem e ficam no chão.
function debris(count) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), count);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const o = new THREE.Object3D();
  const color = new THREE.Color();
  o.scale.setScalar(0);
  o.updateMatrix();
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, color);
  }
  const list = [];
  let next = 0;
  return {
    mesh,
    emit({ p, v, size, color: c }) {
      const i = next;
      next = (next + 1) % count;
      list[i] = { x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], size, spin: rand(4, 12), angle: rand(0, 6), still: false };
      mesh.setColorAt(i, color.set(c));
      mesh.instanceColor.needsUpdate = true;
    },
    update(dt) {
      list.forEach((d, i) => {
        if (!d || d.still) return;
        d.vy -= 9 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.angle += d.spin * dt;
        if (d.y <= d.size[1] / 2) {
          d.y = d.size[1] / 2;
          d.still = true;
        }
        o.position.set(d.x, d.y, d.z);
        o.rotation.set(d.still ? 0 : d.angle, d.angle, d.still ? 0 : d.angle * 0.5);
        o.scale.set(...d.size);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// Mancha no chão que cresce (lama, veneno).
function stain(color, x, z, r, opacity) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshStandardMaterial({ color, roughness: 0.4, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, z);
  m.scale.setScalar(0.001);
  m.receiveShadow = true;
  return m;
}

// Raízes e torrão que aparecem quando a árvore é arrancada.
function rootBall() {
  const g = new THREE.Group();
  const soil = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1, flatShading: true });
  const root = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 1 });
  for (let i = 0; i < 9; i++) {
    const lump = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.18, 0.32), 0), soil);
    lump.position.set(rand(-0.4, 0.4), rand(-0.35, 0), rand(-0.4, 0.4));
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.05, rand(0.5, 1), 5), root);
    const a = (i / 9) * Math.PI * 2;
    r.position.set(Math.cos(a) * 0.45, rand(-0.45, -0.1), Math.sin(a) * 0.45);
    r.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    g.add(lump, r);
  }
  return g;
}

// Emite `rate` partículas por segundo, sem depender dos quadros.
function stream() {
  let pending = 0;
  return (rate, dt, emit) => {
    pending += rate * dt;
    for (; pending >= 1; pending--) emit();
  };
}

// Coreografia de cada morte. `spark`: onde caiu a última bituca ou lixo.
export function createDeathFx(cause, { tree, spark, phone }) {
  const soft = softParticles(phone ? 600 : 1100, THREE.NormalBlending);
  const glow = softParticles(phone ? 200 : 350, THREE.AdditiveBlending);
  const bits = debris(phone ? 160 : 260);
  const fire = cause === 'fogo' ? softParticles(phone ? 260 : 450, THREE.NormalBlending, true) : null;
  const group = new THREE.Group().add(soft.points, glow.points, bits.mesh);
  if (fire) group.add(fire.points);
  const streams = Array.from({ length: 6 }, stream);
  const once = new Set();
  const first = (key) => !once.has(key) && once.add(key);
  const marks = [];
  const scale = phone ? 0.65 : 1; // menos partículas no celular

  const dust = (x, z, n, color = 0xc9b48c, spread = 1) => {
    for (let i = 0; i < n * scale; i++) {
      soft.emit({ p: [x + rand(-0.4, 0.4), rand(0.1, 0.5), z + rand(-0.4, 0.4)], v: [rand(-2, 2) * spread, rand(0.1, 1.2), rand(-1.2, 1.2) * spread], life: rand(1.6, 3), size: 0.5, grow: rand(1, 2.2), color, alpha: 0.55, drag: 1.4 });
    }
  };
  const chips = (from, n, colors, size, vx, vy, vz) => {
    for (let i = 0; i < n * scale; i++) {
      const s = rand(size * 0.5, size);
      bits.emit({ p: from, v: [rand(...vx), rand(...vy), rand(...vz)], size: [s * 1.8, s * 0.5, s], color: colors[i % colors.length] });
    }
  };

  const choreography = {
    correntao(t, dt) {
      choreography.obra(t, dt);
      // Poeira e torrões ao longo de toda a corrente.
      const x = t < 0 ? -20 : Math.min(t * 2.8, 8);
      if (t > -0.5 && t < 3) {
        streams[0](60 * scale, dt, () => soft.emit({ p: [x - 0.3, 0.2, rand(-2.8, 2.8)], v: [rand(-0.6, 0.4), rand(0.3, 1.2), 0], life: rand(1.4, 2.4), size: 0.5, grow: 1.5, color: 0xa8855a, alpha: 0.5 }));
        streams[1](35, dt, () => chips([x, 0.3, rand(-2.8, 2.8)], 1, [0x6b4a30, 0x4a3524, 0x5c7a32], 0.14, [0.5, 2.5], [1, 3], [-1, 1]));
      }
    },
    motosserra(t, dt) {
      // Serragem e lascas saindo do corte enquanto a motosserra trabalha.
      if (t > 0 && t < 1.1) {
        streams[0](70, dt, () => chips([-0.3, 0.75, 0.35], 1, [0xe8c48a, 0xd2a467, 0xf0d6a8], 0.11, [-3.5, -0.5], [0.5, 3.5], [-0.5, 2]));
        streams[1](45, dt, () => soft.emit({ p: [-0.35, 0.75, 0.4], v: [rand(-1.5, 0), rand(0, 1), rand(0, 1)], life: 1, size: 0.2, grow: 0.7, color: 0xd9bd8a, alpha: 0.7 }));
      }
      if (t > 2.05 && first('chao')) for (let x = 1; x <= 6; x += 1) dust(x, 0.3, 14);
    },
    obra(t) {
      if (t > 0 && first('raiz')) {
        const roots = rootBall();
        tree.add(roots);
        chips([0, 0.3, 0], 90, [0x4a3524, 0x6b4a30, 0x35251a], 0.22, [-2.5, 3], [1.5, 5], [-2, 2.5]);
        dust(0, 0.4, 26, 0x9c8264);
      }
      if (t > 1.4 && first('chao')) for (let x = 2; x <= 7; x += 1) dust(x, 0.3, 14);
    },
    fogo(t, dt, time) {
      const lead = t + 1.4; // começa junto com o aviso
      // O fogo nasce onde caiu a bituca, corre até o tronco e sobe.
      const reach = clamp01(lead / 1.4);
      const front = [spark.x * (1 - reach), spark.z * (1 - reach)];
      const radius = 0.3 + clamp01(lead / 4) * 4;
      const fading = 1 - clamp01((t - 3.2) / 3) * 0.8;
      const flame = (x, y, z, s) => {
        const big = s * 2.1;
        fire.emit({ p: [x, y + big * 0.2, z], v: [rand(-0.2, 0.2), rand(0.7, 1.8), rand(-0.2, 0.2)], life: rand(0.4, 0.85), size: big, grow: -big * 0.5, color: Math.random() < 0.5 ? 0xf23c00 : 0xff7300, alpha: 1 });
        if (Math.random() < 0.3) glow.emit({ p: [x, y + 0.15, z], v: [0, rand(1, 2), 0], life: 0.4, size: s * 0.6, color: 0xffc040, alpha: 0.8 });
      };
      streams[0](150 * scale * fading, dt, () => {
        const a = rand(0, 6.28);
        const r = Math.sqrt(Math.random()) * radius;
        const toSpark = Math.random() < 1 - reach;
        const x = toSpark ? spark.x + (front[0] - spark.x) * Math.random() : Math.cos(a) * r * reach + front[0];
        const z = toSpark ? spark.z + (front[1] - spark.z) * Math.random() : Math.sin(a) * r * 0.7 * reach + front[1];
        flame(x, 0.15, z, rand(0.35, 0.8));
      });
      const climb = clamp01((lead - 1.2) / 2) * 5;
      if (climb > 0) streams[1](90 * scale * fading, dt, () => flame(rand(-0.3, 0.3), rand(0, climb), rand(-0.1, 0.45), rand(0.45, 0.9)));
      streams[2](28 * scale, dt, () => soft.emit({ p: [rand(-1.5, 1.5) * reach, rand(1, climb + 1), rand(-1, 0.5)], v: [rand(0.1, 0.9), rand(1.2, 2.2), 0], life: rand(2.5, 4), size: 0.8, grow: 2.6, color: Math.random() < 0.5 ? 0x2a2522 : 0x55504c, alpha: 0.55 }));
      streams[3](40 * scale * fading, dt, () => glow.emit({ p: [rand(-radius, radius), rand(0.2, climb), rand(-1, 1)], v: [rand(-0.6, 1.2), rand(1, 3), rand(-0.4, 0.4)], life: rand(1, 2.2), size: 0.09, color: 0xffb030, alpha: 1 }));
      if (t > 2) streams[4](30 * scale, dt, () => soft.emit({ p: [rand(-4, 4), rand(4, 7), rand(-2, 2)], v: [rand(-0.2, 0.4), rand(-0.8, -0.3), 0], life: 3, size: 0.08, color: 0x8a847e, alpha: 0.9 }));
    },
    garimpo(t, dt) {
      if (first('lama')) {
        for (let i = 0; i < 7; i++) {
          const m = stain(i % 2 ? 0x5e4420 : 0x8a7434, i ? Math.cos(i) * 2.4 : 0, i ? Math.sin(i) * 2 : 0, i ? rand(0.9, 1.4) : 1.8, 0.95);
          m.position.y += i * 0.003;
          group.add(m);
          marks.push({ m, delay: i * 0.18 });
        }
      }
      for (const { m, delay } of marks) m.scale.setScalar(clamp01((t + 1.4 - delay) / 2) || 0.001);
      if (t > -0.3 && t < 3) {
        streams[0](55, dt, () => chips([rand(-1.6, 0.2), 0.2, rand(-0.8, 0.8)], 1, [0x6b4e24, 0x8a7434, 0x4f3a1a], 0.13, [-1.2, 1.2], [1.5, 4.5], [-1, 1.4]));
        streams[1](16, dt, () => soft.emit({ p: [rand(-2.5, 2), 0.2, rand(-1.5, 1.5)], v: [0, rand(0.2, 0.8), 0], life: 1.8, size: 0.5, grow: 1.2, color: 0x7a6236, alpha: 0.45 }));
      }
    },
    veneno(t, dt) {
      if (first('mancha')) {
        const m = stain(0x2b2410, 0, 0.1, 2.6, 0.8);
        group.add(m);
        marks.push({ m });
      }
      marks[0].m.scale.setScalar(clamp01(t / 3.5) || 0.001);
      if (t > 0 && t < 1.2) streams[0](50, dt, () => soft.emit({ p: [-0.5, 0.8, 0.3], v: [rand(0.4, 1), rand(-0.5, 0.2), 0], life: 0.6, size: 0.14, color: 0x6fd13a, alpha: 0.95, gravity: 4 }));
      if (t > 0.2) streams[1](22 * scale, dt, () => soft.emit({ p: [rand(-1.6, 1.6), 0.1, rand(-0.9, 1.1)], v: [rand(-0.15, 0.15), rand(0.4, 1.1), 0], life: rand(1.6, 2.6), size: 0.25, grow: 0.9, color: Math.random() < 0.5 ? 0x8fae4a : 0x6a5a7a, alpha: 0.4 }));
    },
    seca(t, dt) {
      // Vento quente arrastando poeira e um redemoinho passando pela árvore.
      streams[0](34 * scale, dt, () => soft.emit({ p: [rand(-10, 2), rand(0.1, 1.2), rand(-4, 4)], v: [rand(3, 6), rand(-0.1, 0.4), 0], life: rand(1.5, 2.5), size: 0.4, grow: 1.4, color: 0xd6a868, alpha: 0.4 }));
      const x = -5 + clamp01((t + 1.4) / 6) * 8;
      streams[1](90 * scale, dt, () => {
        const h = rand(0, 4);
        const a = rand(0, 6.28);
        const r = 0.2 + h * 0.22;
        soft.emit({ p: [x + Math.cos(a) * r, h, 1.6 + Math.sin(a) * r], v: [-Math.sin(a) * 3 + 1.2, rand(0.3, 1), Math.cos(a) * 3], life: 0.55, size: 0.3, grow: 0.4, color: 0xc99a5c, alpha: 0.6 });
      });
      if (t > 1) streams[2](12, dt, () => glow.emit({ p: [rand(-3, 3), 0.1, rand(-2, 2)], v: [0, rand(0.3, 0.9), 0], life: 1.4, size: 0.7, color: 0xff7a20, alpha: 0.18 }));
    },
  };

  return {
    group,
    update(t, dt, time, pixelScale) {
      soft.scale.value = glow.scale.value = pixelScale;
      if (fire) fire.scale.value = pixelScale;
      choreography[cause](t, dt, time);
      soft.update(dt);
      glow.update(dt);
      fire?.update(dt);
      bits.update(dt);
    },
  };
}
