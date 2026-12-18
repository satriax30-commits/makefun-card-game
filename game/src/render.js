// Lanternfall Duel — everything the player sees: hands, life bars, ember pips,
// the arena, the log and the title/win/loss overlays. Reads game state, never
// changes it.

import { SUITS, valueLabel, kindVerb } from './cards.js';
import { currentIntent } from './state.js';

const $ = (id) => document.getElementById(id);

/** One SVG glyph for a suit: colour + shape, never text alone. */
export function suitGlyph(suit, size = 46) {
  const s = SUITS[suit];
  return `<svg viewBox="0 0 50 50" width="${size}" height="${size}" aria-hidden="true"><path d="${s.glyph}" fill="${s.color}"/></svg>`;
}

/** A face-up card element. `faceDown` renders Vex's hidden hand instead. */
export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  if (opts.faceDown) {
    el.className = 'card back';
    el.setAttribute('aria-label', 'A face-down card in Vex’s hand');
    return el;
  }
  el.className = `card suit-${card.suit}`;
  if (opts.dealt) el.classList.add('dealt');
  if (opts.resonant) el.classList.add('resonant');
  if (opts.affordable === false) el.classList.add('unaffordable');
  if (opts.affordable === true) el.classList.add('playable');
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  el.setAttribute('aria-label', `${card.name}: ${card.text} Costs ${card.cost} ember.`);
  el.innerHTML =
    `<span class="cost">${card.cost}</span>` +
    `<div class="suit-band"></div>` +
    `<div class="glyph">${suitGlyph(card.suit)}</div>` +
    `<div class="value">${card.value}</div>` +
    `<div class="value-label">${valueLabel(card)}</div>` +
    `<div class="card-name">${card.name}</div>` +
    `<div class="card-text">${card.text}</div>` +
    `<span class="suit-word">${SUITS[card.suit].name}</span>`;
  return el;
}

/** Rebuild the whole table from the current game state. */
export function renderAll(game) {
  renderLife(game);
  renderHands(game);
  renderArena(game);
  renderEmber(game);
  renderMeta(game);
  renderOverlay(game);
}

export function renderLife(game) {
  $('you-life-fill').style.width = `${(game.youLife / 20) * 100}%`;
  $('foe-life-fill').style.width = `${(game.foeLife / 20) * 100}%`;
  $('you-life-text').textContent = `♥ ${game.youLife} / 20`;
  $('foe-life-text').textContent = `♥ ${game.foeLife} / 20`;
  $('you-block-line').textContent = game.youBlock > 0 ? `🛡 Block ${game.youBlock}` : '';
  $('foe-block-line').textContent = game.foeBlock > 0 ? `🛡 Block ${game.foeBlock}` : '';
  $('foe-intent').innerHTML = game.screen === 'play' && !game.over
    ? `<b>Intent</b> — ${currentIntent(game)}`
    : '';
}

export function renderHands(game) {
  const foeHand = $('foe-hand');
  foeHand.replaceChildren();
  for (const card of game.foeHand) foeHand.appendChild(cardElement(card, { faceDown: true }));

  const youHand = $('you-hand');
  youHand.replaceChildren();
  game.hand.forEach((card, i) => {
    const el = cardElement(card, { dealt: game.justDealt === i, affordable: card.cost <= game.youEmber });
    el.addEventListener('click', () => window.__lanternfall.playFromHand(i));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.__lanternfall.playFromHand(i); }
    });
    youHand.appendChild(el);
  });
  game.justDealt = -1;
}

export function renderArena(game) {
  const you = $('played-you');
  you.replaceChildren();
  for (const card of game.playedYou.slice(-3)) you.appendChild(cardElement(card, { resonant: false }));
  const foe = $('played-foe');
  foe.replaceChildren();
  for (const card of game.playedFoe.slice(-3)) foe.appendChild(cardElement(card));
}

export function renderEmber(game) {
  const pips = $('ember-pips');
  pips.replaceChildren();
  for (let i = 0; i < game.emberMax; i++) {
    const pip = document.createElement('span');
    pip.className = 'ember-pip' + (i < game.youEmber ? '' : ' spent');
    pips.appendChild(pip);
  }
  $('end-turn').disabled = game.screen !== 'play' || game.over;
}

export function renderMeta(game) {
  $('turn-label').textContent = `ROUND ${game.round}`;
  $('deck-num').textContent = game.deck.length;
  $('discard-num').textContent = game.discard.length;
  const log = $('log');
  log.replaceChildren();
  for (const line of game.log.slice(0, 3)) {
    const div = document.createElement('div');
    div.textContent = line;
    log.appendChild(div);
  }
}

/** Title, win and loss screens live in the overlay; hidden during play. */
export function renderOverlay(game) {
  const overlay = $('overlay');
  const card = $('overlay-card');
  if (game.screen === 'play') {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');
  if (game.screen === 'title') {
    card.className = '';
    card.innerHTML =
      `<div class="big-emoji">🏮</div>` +
      `<h1>LANTERNFALL DUEL</h1>` +
      `<h2>A card battle for the last light</h2>` +
      `<p>Vex, the Moth King, has come to snuff the Last Lantern. You are <b>Wren</b>, its keeper — and your deck is all that stands between the town and the dark.</p>` +
      `<div class="rules">` +
      `<b>How to play:</b> each round you gain ember and draw a card. Click a card to play it if you can afford it, then <b>End Turn</b> and Vex answers. ` +
      `Play two cards of one suit in a turn for <b>Resonance +2</b>. Watch Vex's <b>Intent</b> — he tells you his next move. First to 0 life loses.` +
      `</div>` +
      `<button type="button" id="start-btn">LIGHT THE LANTERN ▸</button>` +
      `<div class="fineprint">Keyboard: Tab to a card, Enter to play · E ends the turn · R restarts</div>`;
    $('start-btn').addEventListener('click', () => window.__lanternfall.startDuel());
  } else if (game.screen === 'win') {
    card.className = 'win';
    card.innerHTML =
      `<div class="big-emoji">🎉</div>` +
      `<h1>THE LIGHT HOLDS!</h1>` +
      `<h2>Vex dissolves into moths and moonlight. The lantern burns on.</h2>` +
      `<div class="stats">` +
      `Rounds fought: <b>${game.round}</b><br>` +
      `Cards played: <b>${game.stats.cardsPlayed}</b> · Damage dealt: <b>${game.stats.damageDealt}</b><br>` +
      `Life remaining: <b>${game.youLife} / 20</b>` +
      `</div>` +
      `<button type="button" id="again-btn">DUEL AGAIN ▸</button>`;
    $('again-btn').addEventListener('click', () => window.__lanternfall.restart());
  } else {
    card.className = 'loss';
    card.innerHTML =
      `<div class="big-emoji">🌑</div>` +
      `<h1>THE LIGHT GOES OUT</h1>` +
      `<h2>Vex folds his wings around the lantern. Darkness takes the town.</h2>` +
      `<div class="stats">` +
      `Rounds fought: <b>${game.round}</b><br>` +
      `Cards played: <b>${game.stats.cardsPlayed}</b> · Damage dealt: <b>${game.stats.damageDealt}</b><br>` +
      `Vex's remaining life: <b>${game.foeLife} / 20</b>` +
      `</div>` +
      `<button type="button" id="again-btn">TRY AGAIN ▸</button>`;
    $('again-btn').addEventListener('click', () => window.__lanternfall.restart());
  }
}

/** One battle-log line, newest first, kept to a short list. */
export function pushLog(game, line) {
  game.log.unshift(line);
  if (game.log.length > 12) game.log.length = 12;
}

/** A human sentence for a played card, for the log. */
export function describePlay(who, card, report) {
  const verb = kindVerb(card);
  let text = `${who} ${verb} ${card.name}`;
  if (report.damage > 0) text += ` — ${report.damage} damage`;
  if (report.block > 0) text += ` — ${report.block} block`;
  if (report.heal > 0) text += ` — healed ${report.heal}`;
  if (report.resonant) text += ` — RESONANCE +${report.bonus}!`;
  if (report.draw > 0) text += ` — drew ${report.draw}`;
  return text + '.';
}
