import './style.css';
import { SPECIES, CAUSES, CLOSINGS } from './data.js';
import { createStory, textFor } from './story.js';
import { createScene, STRIKE } from './scene.js';
import { buildCard, shareCard } from './share.js';
import { initSound, toggleMute, chirp, strike, impact } from './sound.js';

const $ = (id) => document.getElementById(id);
const scene = createScene($('scene'));

let species = SPECIES[0];
let place = species.places[0];
let run = null; // o dia em andamento
let lastCause;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function show(screen) {
  for (const id of ['menu', 'hud', 'end']) $(id).hidden = id !== screen;
  scene.setMenuWidth(screen === 'menu' ? $('menu').offsetWidth : 0);
}

// Silhuetas das árvores no menu.
const ICONS = {
  ipe: '<path d="M22 46h4V30l8-7-2-2-6 5v-6h-4v9l-6-5-2 2 8 8z" fill="#9a7350"/><g fill="#ffd21f"><circle cx="24" cy="12" r="10"/><circle cx="13" cy="19" r="8"/><circle cx="35" cy="19" r="8"/></g>',
  araucaria: '<path d="M22 46h4V14h-4z" fill="#9a7350"/><g stroke="#4fa866" stroke-width="3" fill="none" stroke-linecap="round"><path d="M6 14q4 8 18 8t18-8M11 9q3 6 13 6t13-6M17 4q2 4 7 4t7-4"/></g>',
  palmeira: '<path d="M22 46h5l-1-28h-3z" fill="#9a7350"/><g stroke="#6fbf4a" stroke-width="3" fill="none" stroke-linecap="round"><path d="M24 17Q14 4 4 14M24 17Q34 4 44 14M24 17Q18 2 10 4M24 17Q30 2 38 4M24 17V3M24 17Q12 14 9 26M24 17q12-3 15 9"/></g>',
};
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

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
      }, el('span', { className: 'icon', innerHTML: `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[s.shape]}</svg>` }),
        el('strong', { textContent: s.name }), el('em', { textContent: s.latin })),
    ),
  );
  $('info').textContent = species.info;
  $('places').replaceChildren(
    ...species.places.map((p) =>
      card(p, place, () => {
        place = p;
        renderMenu();
      }, el('i', { className: 'swatch', style: `background: linear-gradient(${hex(p.sky)} 55%, ${hex(p.ground)} 55%)` }),
        el('strong', { textContent: p.name }), el('span', { textContent: p.desc })),
    ),
  );
  scene.reset(species.shape, place);
}

function start() {
  initSound();
  const story = createStory(species, place, Math.random, lastCause);
  lastCause = story.cause;
  run = { story, time: 0, next: 0, striking: false, hit: false, landed: false, ending: false };
  scene.reset(species.shape, place);
  $('where').textContent = `${species.name} · ${place.name}`;
  $('caption').textContent = 'Um dia comum.';
  show('hud');
}

// Frases do final, reveladas uma a uma.
function finish() {
  const { cause, years } = run.story;
  const { title, fact, source, url, extra, cityMessage } = CAUSES[cause];
  const message = (place.decor === 'cidade' && cityMessage) || CAUSES[cause].message;
  const sources = [{ source, url }, extra].filter(Boolean);
  const before = run.before;
  const after = scene.snapshot();
  const photo = (canvas, caption) => el('figure', {}, canvas, el('figcaption', { textContent: caption }));
  const status = el('p', { className: 'small', role: 'status' });
  const share = el('button', { className: 'primary', textContent: 'Compartilhar o que aconteceu' });
  share.onclick = async () => {
    share.disabled = true;
    const image = buildCard({ before, after, title, years, fact, subtitle: `${species.name} · ${place.name}`, source: sources.map((x) => x.source).join(' e ') });
    status.textContent = await shareCard(image, `Minha árvore viveu ${years} anos e morreu em segundos. Plante. Cuide. Proteja.`);
    share.disabled = false;
  };
  const lines = [
    el('h2', { textContent: title }),
    el('p', { className: 'where', textContent: `${species.name} · ${place.name}` }),
    el('div', { className: 'photos' }, photo(before, 'De manhã'), photo(after, 'Depois')),
    el('p', { textContent: `${years} anos de vida. Segundos para morrer.` }),
    el('p', { className: 'big', textContent: 'Ela não gritou. Não correu. Não pôde se defender.' }),
    el('blockquote', { textContent: message.replace('{anos}', years) }),
    el('p', { className: 'fact' }, fact,
      ...sources.map((x) => el('a', { href: x.url, target: '_blank', rel: 'noopener', textContent: `Fonte: ${x.source}` }))),
    el('p', { textContent: CLOSINGS[Math.floor(Math.random() * CLOSINGS.length)] }),
    el('p', { className: 'call', textContent: 'Plante. Cuide. Proteja.' }),
    el('div', { className: 'actions' }, share,
      el('button', { textContent: 'Viver outro dia', onclick: backToMenu }), status),
    el('p', { className: 'small', textContent: 'Viu desmatamento ou queimada? Denuncie ao Ibama: 0800 061 8080. Fogo agora? Bombeiros: 193.' }),
  ];
  lines.forEach((line, i) => (line.style.animationDelay = `${0.4 + i * 1.1}s`));
  $('ending').replaceChildren(...lines);
  $('end').classList.remove('all');
  show('end');
  $('end').scrollTop = 0;
}

// Um toque mostra o final inteiro, para quem não quer esperar.
$('end').addEventListener('click', () => $('end').classList.add('all'));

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
    run.before = scene.snapshot(); // a última foto dela viva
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
