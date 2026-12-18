// Lanternfall Duel — boot and wiring: the table's buttons, the keyboard, the
// end-turn sequence (Vex answers card by card, then a new round), and the
// ?shot= scenes the screenshots are taken from.
//
// ?seed=N fixes the shuffle. ?shot=title|table|win|loss stages that scene
// through the real rules and sets window.__shotReady once it is painted.

import { beginDuel, checkEnd, createGame, enemyTurn, nextRound, playCard } from './state.js';
import { describePlay, pushLog, renderAll } from './render.js';
import { confettiBurst, floatNumber, shakeBox, showBanner } from './animate.js';
import { isMuted, playSound, setMuted, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let game = shot ? stageShot(shot, seed) : createGame(seed);
let busy = false;

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const $ = (id) => document.getElementById(id);

function announce(message) {
  $('status').textContent = message;
}

/** The bridge render.js calls: play the card at hand index `i`. */
function playFromHand(i) {
  if (busy || game.screen !== 'play' || game.over) return;
  const card = game.hand[i];
  if (!card) return;
  unlockAudio();
  const report = playCard(game, card);
  if (!report) return;
  if (report.damage > 0) {
    floatNumber('foe', `-${report.damage}`, '');
    shakeBox('foe');
    playSound('hit');
  }
  if (report.block > 0) { floatNumber('you', `+${report.block} block`, 'block'); playSound('guard'); }
  if (report.heal > 0) { floatNumber('you', `+${report.heal}`, 'heal'); playSound('heal'); }
  if (report.draw > 0) playSound('draw');
  if (report.resonant) showBanner(`<span class="resonance">✦ RESONANCE +${report.bonus} ✦</span>`);
  if (!report.damage && !report.block && !report.heal) playSound('play');
  pushLog(game, describePlay('You', card, report));
  if (game.screen === 'win') return endDuel(true);
  if (game.screen === 'loss') return endDuel(false);
  renderAll(game);
}

/** End the turn: Vex answers card by card, then a new round opens. */
async function endTurn() {
  if (busy || game.screen !== 'play' || game.over) return;
  busy = true;
  unlockAudio();
  $('end-turn').disabled = true;
  renderAll(game);
  const reports = enemyTurn(game);
  for (const report of reports) {
    await sleep(650);
    const card = report.card;
    if (report.damage > 0) {
      floatNumber('you', `-${report.damage}`, '');
      shakeBox('you');
      playSound('hit');
    }
    if (report.block > 0) { floatNumber('foe', `+${report.block} block`, 'block'); playSound('guard'); }
    if (report.heal > 0) { floatNumber('foe', `+${report.heal}`, 'heal'); playSound('heal'); }
    pushLog(game, describePlay('Vex', card, report));
    renderAll(game);
    if (game.over) break;
  }
  if (game.screen === 'win') return endDuel(true);
  if (game.screen === 'loss') return endDuel(false);
  await sleep(450);
  const before = game.hand.length;
  nextRound(game);
  if (game.hand.length > before) game.justDealt = game.hand.length - 1;
  pushLog(game, `Round ${game.round} — you draw a card and gain ember.`);
  playSound('turn');
  busy = false;
  $('end-turn').disabled = false;
  renderAll(game);
  announce(`Round ${game.round}. ${game.youEmber} ember. Vex plans: ${game.planned.map((c) => c.name).join(', ') || 'nothing'}.`);
}

function endDuel(won) {
  busy = false;
  checkEnd(game);
  renderAll(game);
  if (won) {
    playSound('win');
    confettiBurst(110);
    showBanner('🎉 THE LIGHT HOLDS! 🎉', 3000);
    announce(`You win! Vex is defeated in ${game.round} rounds.`);
  } else {
    playSound('loss');
    announce('You lose. The light goes out.');
  }
}

function startDuel() {
  unlockAudio();
  beginDuel(game);
  playSound('turn');
  renderAll(game);
  announce('The duel begins. Your move, keeper.');
}

function restart() {
  game = createGame(Math.floor(Math.random() * 4294967296));
  busy = false;
  renderAll(game);
  announce('A new duel. Vex shuffles his wings.');
}

window.__lanternfall = { playFromHand, startDuel, restart, endTurn };

$('end-turn').addEventListener('click', () => void endTurn());
$('restart').addEventListener('click', restart);
$('sound-toggle').addEventListener('click', () => {
  setMuted(!isMuted());
  $('sound-toggle').textContent = isMuted() ? 'SOUND: OFF' : 'SOUND: ON';
  $('sound-toggle').setAttribute('aria-pressed', String(!isMuted()));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'e' || e.key === 'E') void endTurn();
  if (e.key === 'r' || e.key === 'R') restart();
});

if (shot) {
  // A staged scene: paint once, flag it ready, and stop — no timers running.
  renderAll(game);
  if (game.screen === 'win') confettiBurst(40);
  announce(`Lanternfall Duel — ${shot} scene.`);
  window.__shotReady = true;
} else {
  renderAll(game);
  announce('Lanternfall Duel. Light the lantern to begin.');
}
