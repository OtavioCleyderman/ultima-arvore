import './style.css';
import { SPECIES, THREATS, MESSAGES } from './data.js';
import { ACTIONS, createGame, act, resist, step, age } from './game.js';
import { createScene } from './scene.js';

const $ = (id) => document.getElementById(id);
const scene = createScene($('scene'));

let species = SPECIES[0];
let place = species.places[0];
let game = null;
let ended = false;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function show(screen) {
  for (const id of ['menu', 'hud', 'end']) $(id).hidden = id !== screen;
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
  scene.plant(species.shape, place);
}

const actionButtons = Object.entries(ACTIONS).map(([id, a]) => {
  const button = el('button', { onclick: () => act(game, id) }, `${a.icon} ${a.label}`);
  $('actions').append(button);
  return [id, button];
});

function start() {
  game = createGame(place);
  ended = false;
  scene.plant(species.shape, place);
  show('hud');
}

function finish() {
  ended = true;
  const years = age(game);
  $('cause').textContent = `${THREATS[game.cause].icon} ${THREATS[game.cause].cause}.`;
  $('result').textContent = `Seu ${species.name} resistiu ${years} ${years === 1 ? 'ano' : 'anos'}, venceu ${game.repelled} ${game.repelled === 1 ? 'ataque' : 'ataques'} e espalhou ${game.seeds} ${game.seeds === 1 ? 'semente' : 'sementes'}.`;
  $('message').textContent = MESSAGES[Math.floor(Math.random() * MESSAGES.length)];
  // Espera a árvore cair antes de cobrir a tela.
  setTimeout(() => show('end'), 1600);
}

function updateHud() {
  $('years').textContent = age(game);
  $('seeds').textContent = game.seeds;
  $('health').value = game.health;
  $('water').value = game.water;
  $('heat').hidden = game.heatLeft <= 0;
  for (const [id, button] of actionButtons) button.disabled = game.cooldowns[id] > 0 || game.cause !== null;

  const t = game.cause ? null : game.threat;
  $('threat').hidden = !t;
  if (!t) return;
  $('warning').textContent = `${THREATS[t.type].icon} ${THREATS[t.type].warning}`;
  $('countdown').textContent = `${Math.ceil(t.left)}s`;
  $('resistance').value = t.unstoppable ? Math.min(0.9, t.taps / (t.taps + 20)) : t.taps / t.needed;
  $('hopeless').hidden = !(t.unstoppable && t.left < 2.5);
}

$('start').onclick = start;
$('again').onclick = () => {
  game = null;
  renderMenu();
  show('menu');
};
$('resist').onclick = () => resist(game);

let last = performance.now();
let threatType = null;
function loop(now) {
  // Limita o passo para a aba em segundo plano não matar a árvore de uma vez.
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  let progress = 0;
  if (game) {
    step(game, dt);
    if (game.threat) {
      threatType = game.threat.type;
      progress = 1 - game.threat.left / 5;
    } else if (!game.cause) {
      threatType = null;
    }
    if (game.cause && !ended) finish();
    updateHud();
  } else {
    threatType = null;
  }
  const dead = Boolean(game?.cause);
  scene.setThreat(threatType === 'seca' ? null : threatType);
  scene.render(now / 1000, { progress: dead ? 1 : progress, dead, dt });
  requestAnimationFrame(loop);
}

renderMenu();
show('menu');
requestAnimationFrame(loop);
