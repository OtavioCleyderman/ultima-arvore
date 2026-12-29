import './style.css';
import { SPECIES, CAUSES, CLOSINGS } from './data.js';
import { createStory, textFor } from './story.js';
import { createScene, STRIKE } from './scene.js';
import { initSound, toggleMute, chirp, strike, impact } from './sound.js';

const $ = (id) => document.getElementById(id);
const scene = createScene($('scene'));

let species = SPECIES[0];
let place = species.places[0];
let run = null; // o dia em andamento

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function show(screen) {
  for (const id of ['menu', 'hud', 'end']) $(id).hidden = id !== screen;
  scene.setMenuWidth(screen === 'menu' ? $('menu').offsetWidth : 0);
}

function card(item, selected, onclick, ...children) {
  return el('button', { className: 'card', ariaPressed: String(item === selected), onclick }, ...children);
}

function renderMenu() {
  $('species').replaceChildren(
    ...SPECIES.map((s) =>
      card(s, species, () => {
        species = s;
        place = s.places[0];
        renderMenu();
      }, el('strong', { textContent: s.name }), el('em', { textContent: s.latin })),
    ),
  );
  $('info').textContent = species.info;
  $('places').replaceChildren(
    ...species.places.map((p) =>
      card(p, place, () => {
        place = p;
        renderMenu();
      }, el('strong', { textContent: p.name }), el('span', { textContent: p.desc })),
    ),
  );
  scene.reset(species.shape, place);
}

function start() {
  initSound();
  const story = createStory(species, place);
  run = { story, time: 0, next: 0, striking: false, hit: false, landed: false, ending: false };
  scene.reset(species.shape, place);
  $('where').textContent = `${species.name} · ${place.name}`;
  $('caption').textContent = 'Um dia comum.';
  show('hud');
}

// Frases do final, reveladas uma a uma.
function finish() {
  const { cause, years } = run.story;
  const lines = [
    el('h2', { textContent: CAUSES[cause].title }),
    el('p', { textContent: `${years} anos de vida. Segundos para morrer.` }),
    el('p', { className: 'big', textContent: 'Ela não gritou. Não correu. Não pôde se defender.' }),
    el('blockquote', { textContent: CAUSES[cause].message.replace('{anos}', years) }),
    el('p', { className: 'fact' }, CAUSES[cause].fact,
      ...[CAUSES[cause], CAUSES[cause].extra].filter(Boolean).map(({ source, url }) =>
        el('a', { href: url, target: '_blank', rel: 'noopener', textContent: `Fonte: ${source}` }))),
    el('p', { textContent: CLOSINGS[Math.floor(Math.random() * CLOSINGS.length)] }),
    el('p', { className: 'call', textContent: 'Plante. Cuide. Proteja.' }),
    el('p', { className: 'small', textContent: 'Viu desmatamento ou queimada? Denuncie ao Ibama: 0800 061 8080. Fogo agora? Bombeiros: 193.' }),
    el('button', { className: 'primary', textContent: 'Viver outro dia', onclick: backToMenu }),
  ];
  lines.forEach((line, i) => (line.style.animationDelay = `${0.4 + i * 1.3}s`));
  $('ending').replaceChildren(...lines);
  show('end');
}

function backToMenu() {
  run = null;
  renderMenu();
  show('menu');
}

function tick(dt) {
  const { story } = run;
  run.time += dt;

  while (run.next < story.events.length && story.events[run.next].time <= run.time) {
    const event = story.events[run.next++];
    scene.spawn(event);
    $('caption').textContent = textFor(event.kind);
    if (event.kind === 'passaros' || event.kind === 'gralha') chirp();
  }
  if (!run.striking && run.time >= story.deathAt - STRIKE) {
    run.striking = true;
    $('caption').textContent = '';
    scene.startDeath(story.cause);
    strike(story.cause);
  }
  if (!run.hit && run.time >= story.deathAt) {
    run.hit = true;
    impact();
    $('flash').classList.remove('on');
    void $('flash').offsetWidth; // reinicia a animação
    $('flash').classList.add('on');
  }
  // Deixa a morte acontecer, faz um silêncio e só então mostra a mensagem.
  // O baque do tronco no chão vem depois do golpe.
  const fall = { motosserra: 2.05, obra: 1.4, correntao: 1.5 }[story.cause];
  if (!run.landed && fall && run.time >= story.deathAt + fall) {
    run.landed = true;
    impact();
  }
  if (!run.ending && run.time >= story.deathAt + 6.5) {
    run.ending = true;
    finish();
  }
  // O relógio marca das 6h até perto das 18h.
  const day = Math.min(1, run.time / 60);
  const minutes = 360 + Math.floor((Math.min(run.time, story.deathAt) / 60) * 720);
  $('clock').textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return day;
}

$('start').onclick = start;
$('mute').onclick = () => ($('mute').textContent = toggleMute() ? '🔇' : '🔊');

let last = performance.now();
function loop(now) {
  // Limita o passo: a aba em segundo plano não pula o dia inteiro.
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const day = run ? tick(dt) : 0.25;
  scene.render(now / 1000, dt, day);
  requestAnimationFrame(loop);
}

renderMenu();
show('menu');
requestAnimationFrame(loop);
