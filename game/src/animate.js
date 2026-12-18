// Lanternfall Duel — motion: floating damage numbers, the table shake on a big
// hit, the banner that calls out Resonance, and the win confetti. Cosmetic only;
// the game never waits on an animation to change state.

const CONFETTI_COLORS = ['#f2b544', '#e5484d', '#3e8fdd', '#46a758', '#8e6fd8', '#ffd97a'];

/** A floating "-7" / "+4" / "Block 5" over a fighter's portrait. */
export function floatNumber(target, text, kind = '') {
  const box = document.getElementById(target === 'foe' ? 'foe-box' : 'you-box');
  if (!box) return;
  const rect = box.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - 20}px`;
  el.style.top = `${rect.top + rect.height / 2 - 10}px`;
  document.getElementById('floaters').appendChild(el);
  window.setTimeout(() => el.remove(), 1150);
}

/** Shake a fighter's box — a hit that lands with weight. */
export function shakeBox(target) {
  const box = document.getElementById(target === 'foe' ? 'foe-box' : 'you-box');
  if (!box) return;
  box.classList.remove('shake');
  void box.offsetWidth; // restart the animation
  box.classList.add('shake');
}

/** The centre banner: a one-line callout, cleared after a beat. */
export function showBanner(html, ms = 1600) {
  const banner = document.getElementById('banner');
  banner.innerHTML = html;
  window.clearTimeout(showBanner.timer);
  showBanner.timer = window.setTimeout(() => { banner.innerHTML = ''; }, ms);
}

/** A short burst of coloured confetti for the win screen. */
export function confettiBurst(count = 90) {
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.animationDuration = `${2.2 + Math.random() * 1.8}s`;
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    document.body.appendChild(piece);
    window.setTimeout(() => piece.remove(), 5000);
  }
}

/** A dealt card gets the deal-in animation on its next render. */
export function markDealt(game, index) {
  game.justDealt = index;
}
