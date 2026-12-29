import * as THREE from 'three';
import { ACTORS, mesh, trash, butt, decor } from './actors.js';
import { PEOPLE } from './story.js';
import { createSky, createLand } from './environment.js';
import { createTree, createBurst } from './trees.js';
import { createDeathFx } from './effects.js';

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = THREE.MathUtils.lerp;

const CANOPY = 4.3; // altura média da copa, para achar a sombra

// Segundos entre o agressor aparecer e o golpe.
export const STRIKE = 1.4;

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMappingExposure = 1.08;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x9a9070, 2.1);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2);
  sun.castShadow = true;
  const phone = Math.min(screen.width, screen.height) < 700;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 50 });
  sun.shadow.normalBias = 0.03;
  // A luz do fogo existe desde o começo (apagada) para não travar na hora.
  const fireLight = new THREE.PointLight(0xff7a20, 0, 18, 1.6);
  fireLight.position.set(0, 1.6, 1.4);
  scene.add(hemi, sun, fireLight);
  const spark = new THREE.Vector3(2.4, 0, 1.2); // onde um incêndio começaria
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const atmosphere = createSky(scene);
  const sunDir = new THREE.Vector3();
  let land = null;
  let edge = 9; // onde os visitantes entram e saem: sempre fora da tela

  // Faz um modelo projetar e receber sombra.
  const shadowed = (obj) => {
    obj.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh) o.castShadow = o.receiveShadow = true;
    });
    return obj;
  };

  let world = new THREE.Group();
  let tree = new THREE.Group();
  let model = null; // a árvore do dia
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

  let menuWidth = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em telas estreitas (celular em pé) a câmera recua para a cena caber.
    distance = 15 * Math.max(1, 0.85 / camera.aspect);
    // Com o menu aberto ao lado, centraliza a árvore no espaço livre.
    if (menuWidth && w > 700) camera.setViewOffset(w, h, -menuWidth / 2, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    edge = distance * Math.tan(THREE.MathUtils.degToRad(22.5)) * camera.aspect + 2;
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function spawn(event) {
    const { kind, lane } = event;
    let { from } = event;
    const model = ACTORS[kind]();
    const action = PEOPLE[kind]?.action ?? ({ passaros: 'pousa', gralha: 'pousa', cachorro: 'fareja' }[kind] ?? 'passa');
    let stops = { descansa: 4.5, analisa: 3, pousa: 2.5, fareja: 2.2 }[action] ?? 0;
    // Quem para chega perto do tronco; quem só passa vai na frente ou atrás.
    let z = stops ? 1.2 : lane < 0.6 ? 1.2 + lane * 3 : -1.5 - (lane - 0.6) * 2;
    let stopX = 1.2;
    if (kind === 'descanso') {
      // A sombra da copa cai do lado oposto ao sol: é lá que a pessoa senta.
      const reach = CANOPY / Math.max(sun.position.y, 1);
      const shadowX = -sun.position.x * reach;
      if (Math.abs(shadowX) > 0.4) from = Math.sign(shadowX);
      stopX = THREE.MathUtils.clamp(Math.abs(shadowX), 1.2, 1.8);
      z = THREE.MathUtils.clamp(-sun.position.z * reach, -2, -1);
      stops = 9;
    }
    if (kind === 'crianca') {
      z = 1.3;
      stops = 7;
    }
    model.rotation.y = from > 0 ? Math.PI : 0;
    model.position.set(from * edge, 0, z);
    world.add(shadowed(model));
    walkers.push({ model, kind, action, stops, from, z, edge, stopX: from * stopX, age: 0, done: false });
  }

  function leave(walker) {
    if (walker.action === 'lixo') {
      const t = trash();
      t.position.set(walker.model.position.x, 0, walker.z - 0.5);
      world.add(t);
      spark.copy(t.position);
    } else if (walker.action === 'bituca') {
      const b = butt();
      b.position.set(walker.model.position.x, 0, walker.z - 0.4);
      world.add(b);
      spark.copy(b.position);
    } else if (walker.model.userData.marks) {
      // X vermelho no tronco: um mau sinal que pode ou não se cumprir.
      for (const r of [0.8, -0.8]) {
        const bar = mesh(new THREE.BoxGeometry(0.1, 0.6, 0.05), 0xe00000, 0, 1.2, 0.34);
        bar.rotation.z = r;
        tree.add(bar);
      }
    }
  }

  function poseOf(w, moving, time) {
    if (w.kind === 'fumante') return 'fuma';
    if (w.action === 'lixo' && w.done && time - w.doneAt < 0.5) return 'joga';
    if (moving) return null;
    if (w.kind === 'descanso') return 'senta';
    if (w.kind === 'empreiteiro') return 'anota';
    return w.action === 'fareja' ? 'fareja' : 'olha';
  }

  // Quem estava curtindo a árvore reage quando começam a matá-la.
  function react(w, dt, time) {
    // Do fogo e do correntão, o jeito é correr.
    const drag = dying.cause === 'correntao';
    const fire = dying.cause === 'fogo' || drag;
    const child = w.kind === 'crianca';
    // Sai do caminho da queda (a árvore tomba para a direita); do fogo, foge.
    const tx = fire ? (drag ? 1 : w.from) * (w.edge + 4) : child ? -2.6 : w.model.position.x;
    const tz = child && !fire ? 2.2 : w.model.position.z;
    const dx = tx - w.model.position.x;
    const dz = tz - w.model.position.z;
    const far = Math.hypot(dx, dz);
    const moving = far > 0.08;
    if (moving) {
      const step = Math.min(far, (fire ? 5 : 3) * dt);
      w.model.position.x += (dx / far) * step;
      w.model.position.z += (dz / far) * step;
      w.model.rotation.y = Math.atan2(-dz, dx);
    } else {
      w.model.rotation.y = Math.atan2(w.model.position.z, -w.model.position.x);
    }
    w.model.userData.walk(time * (moving && fire ? 1.8 : 1), moving, moving ? null : child ? 'chora' : 'lamenta');
  }

  function updateWalkers(dt, time) {
    for (const w of [...walkers]) {
      // Depois que o fogo começa, quem está por perto aperta o passo.
      const fleeing = dying?.cause === 'fogo';
      w.age += fleeing ? dt * 2.2 : dt;
      const onScreen = Math.abs(w.model.position.x) < w.edge - 2;
      if (dying && onScreen && (w.kind === 'crianca' || w.kind === 'descanso')) {
        react(w, dt, time);
        continue;
      }
      if (fleeing && !w.model.userData.flies) w.stops = w.age < Math.abs(w.from * w.edge - w.stopX) / 2.6 ? 0 : w.stops;
      const flies = w.model.userData.flies;
      const speed = flies ? 4.5 : 2.6;
      const travel = w.from * w.edge - w.stopX;
      const arrive = Math.abs(travel) / speed;
      // Pássaros pousados fogem assim que o ataque começa.
      if (dying && flies && w.stops && w.age > arrive) w.stops = Math.min(w.stops, w.age - arrive);
      let x;
      let moving = true;
      if (w.stops && w.age > arrive && w.age < arrive + w.stops) {
        x = w.stopX;
        moving = false;
      } else {
        const walked = w.stops && w.age >= arrive + w.stops ? w.age - w.stops : w.age;
        x = w.from * w.edge - w.from * speed * walked;
      }
      // Lixo e bituca caem quando a pessoa passa pelo meio; os outros marcam ao parar.
      const trigger = w.stops ? !moving : x * w.from < 1.5;
      if (trigger && !w.done) {
        w.done = true;
        w.doneAt = time;
        leave(w);
      }
      const y = flies ? (moving ? 5.2 + Math.sin(time * 2) * 0.3 : 4.9) : 0;
      w.model.position.set(x, y, flies && !moving ? 1.9 : w.z);
      // Parado, olha para o tronco (quem descansa vira para a frente).
      const sits = w.kind === 'descanso';
      const toTree = Math.atan2(w.z, -w.stopX);
      w.model.rotation.y = moving ? (w.from > 0 ? Math.PI : 0) : sits ? -Math.PI / 2 + Math.sign(w.stopX) * 0.95 : toTree;
      // A criança dá duas voltas correndo em torno do tronco.
      const playing = w.kind === 'crianca' && !moving;
      if (playing) {
        const radius = Math.hypot(w.stopX, w.z);
        const angle = Math.atan2(w.z, w.stopX) + ((w.age - arrive) / w.stops) * Math.PI * 4;
        w.model.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
        w.model.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));
      }
      w.model.userData.walk?.(playing ? time * 1.6 : time, moving || flies || playing, playing ? 'brinca' : poseOf(w, moving, time));
      if (x * w.from < -w.edge - 2) {
        drop(w.model);
        walkers.splice(walkers.indexOf(w), 1);
      }
    }
  }

  // ---------- Mortes ----------

  // Coloca um objeto novo no cenário.
  const add = (obj, x, y, z) => {
    obj.position.set(x, y, z);
    world.add(shadowed(obj));
    return obj;
  };

  function startDeath(cause) {
    dying = { cause, t: -STRIKE, extras: [] };
    if (cause === 'motosserra') dying.killer = add(ACTORS.motosserra(), -edge, 0, 0.3);
    if (cause === 'correntao') dying.killer = add(ACTORS.correntao(), -edge - 5, 0, 0);
    if (cause === 'obra') dying.killer = add(ACTORS.obra(), -edge - 1, 0, 0.3);
    if (cause === 'veneno') dying.killer = add(ACTORS.veneno(), -edge, 0, 0.3);
    if (cause === 'garimpo') dying.killer = add(ACTORS.garimpo(), -edge - 1, 0, -0.8);
    dying.fx = createDeathFx(cause, { tree, spark, phone });
    world.add(dying.fx.group);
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

    if (d.cause === 'correntao') {
      // Os tratores chegam, atravessam a árvore e seguem sem parar.
      d.killer.position.x = d.t < 0 ? lerp(-edge - 5, -0.3, approach) : -0.3 + Math.min(d.t * 2.8, edge + 4);
      d.killer.userData.walk(time);
      // Depois chega o gado: o lugar virou pasto.
      if (d.t > 1.6 && !d.cattle) {
        d.cattle = [[-1.2, 0.9], [-3.8, -0.8], [-2.6, 2.4]].map(([stop, z], i) => ({ stop, model: add(ACTORS.boi(), -edge - i * 1.5, 0, z) }));
      }
      for (const cow of d.cattle ?? []) {
        const moving = cow.model.position.x < cow.stop;
        if (moving) cow.model.position.x += dt * 2.8;
        cow.model.userData.walk(time, moving, moving ? null : 'fareja');
      }
      groundColor.lerp(new THREE.Color(0x9c7a4c), clamp01(d.t) * dt * 0.8);
    } else if (d.killer) {
      const stop = { motosserra: -1.5, obra: -1.8, veneno: -0.9, garimpo: -3.6 }[d.cause];
      d.killer.position.x = lerp(-edge, stop, approach) + (d.cause === 'obra' ? clamp01(d.t * 3) * 0.9 : 0);
      d.killer.position.y = d.cause === 'motosserra' && d.t > 0 && d.t < 1.2 ? Math.random() * 0.08 : 0;
      d.killer.userData.walk?.(time, approach < 1, approach < 1 ? null : { motosserra: 'serra', veneno: 'despeja' }[d.cause]);
    }

    // Quando cai de uma vez, folhas voam e sobe poeira.
    if (d.t > 0 && !d.burst && ['motosserra', 'obra', 'correntao'].includes(d.cause)) {
      d.burst = createBurst(model);
      world.add(d.burst.group);
      if (d.cause === 'motosserra') {
        const stump = mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.55, 9), 0x6b5240, 0, 0.27, 0);
        const cut = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 9), 0xe0b878, 0, 0.56, 0);
        world.add(shadowed(stump), cut);
      }
    }
    d.burst?.update(d.t);

    if (d.cause === 'motosserra') {
      const f = clamp01((d.t - 0.5) / 1.6);
      tree.rotation.z = -f * f * (Math.PI / 2 - 0.1);
    } else if (d.cause === 'obra' || d.cause === 'correntao') {
      const f = clamp01(d.t / 1.4);
      tree.rotation.z = -f * f * (Math.PI / 2 - 0.25);
      tree.position.set(f * 1.2, Math.sin(f * Math.PI) * 1.2 + f * 0.3, 0);
    } else if (d.cause === 'garimpo') {
      tree.position.y = -after * 2.2;
      tree.rotation.z = after * 0.55;
    } else if (d.cause === 'fogo') {
      // Céu tomado de fumaça e o clarão tremulando.
      const k = clamp01((d.t + STRIKE) / 3);
      sky.lerp(new THREE.Color(0x6e4a3c), dt * 0.7);
      fireLight.intensity = k * (38 + Math.sin(time * 23) * 9 + Math.sin(time * 37) * 6) * (1 - clamp01((d.t - 3.5) / 3) * 0.8);
    } else if (d.cause === 'seca') {
      d.extras.forEach((c, i) => (c.scale.x = clamp01((d.t + STRIKE - i * 0.05) * 1.2) || 0.01));
      sky.lerp(new THREE.Color(0xe8641e), dt * 1.5);
      groundColor.lerp(new THREE.Color(0xb08a55), dt * 1.2);
    }

    // Cor e folhas: cada causa deixa a árvore de um jeito.
    model.die(d.cause, d.t);
    d.fx.update(d.t, dt, time, (canvas.height / 2) * camera.projectionMatrix.elements[5]);
  }

  return {
    reset(shape, place) {
      drop(world);
      world = new THREE.Group();
      model = createTree(shape);
      tree = model.group;
      land = createLand(place);
      world.add(tree, shadowed(decor(place.decor)), land.group);
      scene.add(world);
      walkers = [];
      dying = null;
      marked = false;
      fireLight.intensity = 0;
      spark.set(2.4, 0, 1.2);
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
    // Foto do momento, recortada em volta da árvore.
    // O enquadramento é próprio, para sair igual em qualquer tela.
    snapshot() {
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(960, 420, false);
      camera.clearViewOffset();
      camera.aspect = 960 / 420;
      camera.updateProjectionMatrix();
      camera.position.set(0.6, 5.7, 9.6);
      camera.lookAt(0.6, 2.7, 0);
      // As partículas mudam de tamanho junto com a foto.
      dying?.fx.update(dying.t, 0, 0, (420 / 2) * camera.projectionMatrix.elements[5]);
      renderer.render(scene, camera);
      const photo = Object.assign(document.createElement('canvas'), { width: 960, height: 420 });
      photo.getContext('2d').drawImage(renderer.domElement, 0, 0);
      renderer.setPixelRatio(ratio);
      resize();
      return photo;
    },
    setMenuWidth(width) {
      menuWidth = width;
      resize();
    },
    // day: 0 (manhã) a 1 (fim de tarde).
    render(time, dt, day = 0.25) {
      updateWalkers(dt, time);
      model.sway(time);
      if (dying) updateDeath(dt, time);
      else {
        tree.rotation.z = Math.sin(time * 1.3) * 0.012;
        tree.rotation.y = Math.sin(time * 0.15) * 0.3;
      }
      const dusk = clamp01((day - 0.55) / 0.45);
      // O sol cruza o céu; as sombras acompanham.
      sun.position.set(lerp(6, -6, clamp01(day)), lerp(15, 9, dusk), 6);
      sun.color.set(0xfff0d0).lerp(new THREE.Color(0xff9a50), dusk);
      sun.intensity = 2.2 - dusk * 0.6;
      hemi.intensity = 2.1 - dusk * 0.6;
      // No céu o sol aparece ao fundo, do mesmo lado de onde vem a luz.
      sunDir.set(lerp(0.45, -0.45, clamp01(day)), lerp(0.2, 0.05, dusk), -1).normalize();
      atmosphere.update(sky, dusk, sunDir, dt);
      // Depois do fogo o chão fica chamuscado.
      if (dying?.cause === 'fogo') groundColor.lerp(new THREE.Color(0x2a241c), clamp01(dying.t) * dt * 0.8);
      land.update(time, groundColor);

      const shake = dying && dying.t > 0 && dying.t < 0.5 && !calm.matches ? (0.5 - dying.t) * 0.7 : 0;
      // No golpe, a câmera se aproxima devagar e acompanha a queda.
      const near = dying && !calm.matches ? THREE.MathUtils.smoothstep(dying.t, -STRIKE, 2.6) : 0;
      const falls = ['motosserra', 'obra', 'correntao'].includes(dying?.cause);
      const d = distance * (1 - near * (dying?.cause === 'correntao' ? 0.04 : falls ? 0.17 : 0.3));
      const side = falls ? near * 2 : 0;
      const jitter = () => (shake ? (Math.random() - 0.5) * shake : 0);
      camera.position.set(side + jitter(), 3 + d * 0.3 - near * 0.4 + jitter(), d);
      camera.lookAt(side, 2.6 - near * (falls ? 1 : 0.4), 0);
      renderer.render(scene, camera);
    },
  };
}
