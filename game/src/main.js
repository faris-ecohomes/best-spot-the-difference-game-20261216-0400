// TIDEWRIGHT — game state and play.
//
// You are the customs inspector of twelve harbors. Each harbor hangs two
// paintings: the honest original and a forged copy with lies planted in it.
// THE TIDE runs its cycle over both: low water exposes the dock row for
// double points, high water drowns it beyond clicking and lights the
// lantern row instead. Your plan is never just "scan left to right" — the
// water decides which row is worth hunting, and the NEXT-FIX strip says so.

import { HARBORS, harborById } from './harbors.js';
import { buildScene, hashSeed, paintPanel, propRadius } from './scene.js';
import { FORGERY_KINDS, forgeScene, lieLabel } from './forgery.js';
import { TideClock } from './tide.js';
import { HarborSound } from './sound.js';

const MODES = {
  campaign: { label: 'Campaign', tide: true, blitzSeconds: 0 },
  blitz: { label: 'Blitz 90s', tide: true, blitzSeconds: 90 },
  zen: { label: 'Zen', tide: false, blitzSeconds: 0 },
  daily: { label: 'Daily Harbor', tide: true, blitzSeconds: 0 },
};

const els = {};
for (const id of [
  'found-count', 'remaining-count', 'score-count', 'clock-count', 'clock-label',
  'tide-phase', 'tide-fill', 'tide-next', 'next-fix-text', 'chain-pips',
  'chain-mult', 'message', 'hint-btn', 'hint-count', 'restart-btn', 'mute-btn',
  'harbor-grid', 'medal-total', 'lie-legend', 'harbor-name-left',
  'harbor-name-right', 'overlay', 'overlay-title', 'overlay-body',
  'overlay-medal', 'overlay-next', 'overlay-again',
]) {
  els[id] = document.getElementById(id);
}
const canvasLeft = document.getElementById('panel-left');
const canvasRight = document.getElementById('panel-right');
const ctxLeft = canvasLeft.getContext('2d');
const ctxRight = canvasRight.getContext('2d');
const sound = new HarborSound();

const state = {
  mode: 'campaign',
  harborIndex: 0,
  scene: null,
  lies: [],
  forgedProps: [],
  tide: new TideClock(true),
  chain: 0,
  bestChain: 0,
  score: 0,
  misses: 0,
  hintsLeft: 3,
  elapsed: 0,
  playing: false,
  finished: false,
  hintLieId: null,
  hintUntil: 0,
  splashes: [],
  caughtKinds: new Set(),
  ring: { x: 0.5, y: 0.5, panel: 'right', visible: false },
  roundSeed: 1,
};

function loadMedals() {
  try {
    return JSON.parse(localStorage.getItem('tidewright-medals') || '{}');
  } catch {
    return {};
  }
}

function saveMedal(harborId, medal) {
  const medals = loadMedals();
  const rank = { bronze: 1, silver: 2, gold: 3 };
  if (!medals[harborId] || rank[medal] > rank[medals[harborId]]) {
    medals[harborId] = medal;
    try {
      localStorage.setItem('tidewright-medals', JSON.stringify(medals));
    } catch {
      /* private mode: medals simply do not persist */
    }
  }
  return medals;
}

function medalForRound() {
  const par = state.lies.length * 14;
  if (state.misses === 0 && state.elapsed <= par) return 'gold';
  if (state.misses <= 2 && state.elapsed <= par * 1.8) return 'silver';
  return 'bronze';
}

function dailyHarborIndex() {
  const today = new Date();
  const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  return hashSeed(`tidewright-daily-${key}`) % HARBORS.length;
}

function startRound(harborIndex, seedOverride) {
  state.harborIndex = harborIndex;
  const harbor = HARBORS[harborIndex];
  const mode = MODES[state.mode];
  let seed = seedOverride ?? Math.floor(Math.random() * 0xffffffff);
  if (state.mode === 'daily') {
    const today = new Date();
    seed = hashSeed(`tidewright-daily-${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`);
  }
  state.roundSeed = seed;
  state.scene = buildScene(harbor, seed);
  const diffTotal = state.mode === 'blitz' ? Math.min(9, harbor.diffs + 2) : harbor.diffs;
  const forged = forgeScene(state.scene, diffTotal, seed);
  state.lies = forged.lies;
  state.forgedProps = forged.forgedProps;
  state.tide = new TideClock(mode.tide);
  state.chain = 0;
  state.bestChain = 0;
  state.score = 0;
  state.misses = 0;
  state.hintsLeft = 3;
  state.elapsed = 0;
  state.playing = true;
  state.finished = false;
  state.hintLieId = null;
  state.splashes = [];
  state.caughtKinds = new Set();
  els.overlay.hidden = true;
  els['harbor-name-left'].textContent = `${harbor.name} — ${harbor.epithet}`;
  els['harbor-name-right'].textContent =
    `${state.lies.length} lies planted · ${mode.label}`;
  setMessage(
    `<b>${harbor.name}.</b> ${state.lies.length} lies hide in the forged copy. ` +
      (mode.tide
        ? 'The tide is low: the dock row pays double — hunt low first.'
        : 'Zen water: no tide, no clock. Just the forgery.'),
  );
  renderHarborGrid();
  renderLegend();
  updateHud();
  draw();
}

function setMessage(html) {
  els.message.innerHTML = html;
}

function foundCount() {
  return state.lies.filter((lie) => lie.found).length;
}

function updateHud() {
  els['found-count'].textContent = String(foundCount());
  els['remaining-count'].textContent = String(state.lies.length - foundCount());
  els['score-count'].textContent = String(state.score);
  els['hint-count'].textContent = `(${state.hintsLeft})`;
  els['hint-btn'].disabled = state.hintsLeft <= 0 || state.finished;
  const chainShown = Math.min(state.chain, 5);
  els['chain-pips'].textContent = '●'.repeat(chainShown) + '○'.repeat(5 - chainShown);
  els['chain-mult'].textContent = `×${1 + Math.min(state.chain, 4)}`;
  const mode = MODES[state.mode];
  if (mode.blitzSeconds) {
    const left = Math.max(0, mode.blitzSeconds - state.elapsed);
    els['clock-count'].textContent = `0:${String(Math.ceil(left)).padStart(2, '0')}`;
    els['clock-label'].textContent = 'BLITZ LEFT';
  } else {
    const mins = Math.floor(state.elapsed / 60);
    const secs = Math.floor(state.elapsed % 60);
    els['clock-count'].textContent = `${mins}:${String(secs).padStart(2, '0')}`;
    els['clock-label'].textContent = 'ELAPSED';
  }
  const phase = state.tide.phase;
  els['tide-phase'].textContent = state.tide.enabled ? phase.label : 'ZEN WATER';
  els['tide-phase'].className =
    phase.id === 'high' ? 'high' : phase.id === 'rising' || phase.id === 'falling' ? 'warning' : '';
  els['tide-fill'].style.width = `${Math.round(state.tide.floodLevel * 100)}%`;
  els['tide-next'].textContent = state.tide.intentLine();
  els['next-fix-text'].textContent = state.tide.enabled
    ? phase.nextFix
    : 'No tide to outrun — clear the painting at your own pace.';
}

function renderHarborGrid() {
  const medals = loadMedals();
  const medalIcon = { gold: '🥇', silver: '🥈', bronze: '🥉' };
  els['harbor-grid'].innerHTML = '';
  HARBORS.forEach((harbor, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `harbor-btn${index === state.harborIndex && state.mode !== 'daily' ? ' active' : ''}`;
    btn.innerHTML =
      `${harbor.name}<span class="medal">${medalIcon[medals[harbor.id]] ?? ''}</span>` +
      `<small>${harbor.diffs} lies · ${harbor.epithet}</small>`;
    btn.addEventListener('click', () => {
      if (state.mode === 'daily') setMode('campaign');
      startRound(index);
    });
    els['harbor-grid'].appendChild(btn);
  });
  const earned = Object.keys(medals).length;
  els['medal-total'].textContent = `— ${earned}/12 harbors medalled, 36 medals in all`;
}

function renderLegend() {
  els['lie-legend'].innerHTML = FORGERY_KINDS.map(
    (kind) =>
      `<li class="${state.caughtKinds.has(kind.id) ? 'caught' : ''}">` +
      `<b>${state.caughtKinds.has(kind.id) ? '✓ ' : ''}${kind.label}</b> — ${kind.blurb}</li>`,
  ).join('');
}

function drawMarkers(ctx, now) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  for (const lie of state.lies) {
    if (!lie.found) continue;
    const x = lie.x * w;
    const y = lie.y * h;
    ctx.save();
    ctx.strokeStyle = '#57c785';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#57c785';
    ctx.beginPath();
    ctx.arc(x + 22, y - 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0b1526';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x + 17, y - 22);
    ctx.lineTo(x + 21, y - 18);
    ctx.lineTo(x + 28, y - 27);
    ctx.stroke();
    ctx.restore();
  }
  if (state.hintLieId && now < state.hintUntil) {
    const lie = state.lies.find((l) => l.id === state.hintLieId);
    if (lie) {
      const pulse = 30 + Math.sin(now / 130) * 8;
      ctx.save();
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(lie.x * w, lie.y * h, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const splash of state.splashes) {
    const age = (now - splash.at) / 650;
    if (age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.strokeStyle = splash.submerged ? '#8ad8ff' : '#e4572e';
    ctx.lineWidth = 3;
    const r = 10 + age * 20;
    ctx.beginPath();
    ctx.moveTo(splash.x * w - r * 0.6, splash.y * h - r * 0.6);
    ctx.lineTo(splash.x * w + r * 0.6, splash.y * h + r * 0.6);
    ctx.moveTo(splash.x * w + r * 0.6, splash.y * h - r * 0.6);
    ctx.lineTo(splash.x * w - r * 0.6, splash.y * h + r * 0.6);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRing(ctx) {
  if (!state.ring.visible) return;
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(state.ring.x * w, state.ring.y * h, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(state.ring.x * w - 28, state.ring.y * h);
  ctx.lineTo(state.ring.x * w - 12, state.ring.y * h);
  ctx.moveTo(state.ring.x * w + 12, state.ring.y * h);
  ctx.lineTo(state.ring.x * w + 28, state.ring.y * h);
  ctx.stroke();
  ctx.restore();
}

function draw() {
  if (!state.scene) return;
  const now = performance.now();
  const options = {
    floodLevel: state.tide.enabled ? state.tide.floodLevel : 0,
    lanternGlow: state.tide.enabled && state.tide.phase.lanternGlow,
    dockSubmerged: state.tide.enabled && !state.tide.dockClickable(),
  };
  paintPanel(ctxLeft, state.scene, state.scene.props, options);
  paintPanel(ctxRight, state.scene, state.forgedProps, options);
  drawMarkers(ctxLeft, now);
  drawMarkers(ctxRight, now);
  drawRing(state.ring.panel === 'left' ? ctxLeft : ctxRight);
}

function accuse(nx, ny) {
  if (!state.playing || state.finished) return;
  const now = performance.now();
  const hit = state.lies.find((lie) => {
    if (lie.found) return false;
    const prop = lie.honest ?? lie.forged;
    const radius = Math.max(0.052, propRadius(prop));
    return Math.hypot(lie.x - nx, (lie.y - ny) * (420 / 560)) <= radius;
  });
  if (hit && hit.band === 'dock' && !state.tide.dockClickable()) {
    sound.submerged();
    state.splashes.push({ x: nx, y: ny, at: now, submerged: true });
    setMessage(
      '<b>Submerged!</b> That dock-row lie is under the flood until the tide falls. ' +
        'Hunt the glowing lantern row meanwhile — it pays double.',
    );
    draw();
    return;
  }
  if (hit) {
    hit.found = true;
    state.chain += 1;
    state.bestChain = Math.max(state.bestChain, state.chain);
    state.caughtKinds.add(hit.kind);
    const chainMult = 1 + Math.min(state.chain - 1, 4);
    const bandMult = state.tide.bandMultiplier(hit.band);
    const points = 100 * chainMult * bandMult;
    state.score += points;
    if (state.hintLieId === hit.id) state.hintLieId = null;
    sound.found(state.chain);
    const bandName = { lantern: 'lantern row', sail: 'sail line', dock: 'dock row' }[hit.band];
    setMessage(
      `<b>${lieLabel(hit.kind)}!</b> +${points} on the ${bandName}` +
        (bandMult > 1 ? ' — tide bonus ×2' : '') +
        (chainMult > 1 ? `, chain ×${chainMult}` : '') +
        `. ${state.lies.length - foundCount()} still at large.`,
    );
    renderLegend();
    updateHud();
    draw();
    if (foundCount() === state.lies.length) finishRound(true);
    return;
  }
  // A miss: chain breaks, the splash hurries the tide.
  state.misses += 1;
  state.chain = 0;
  state.tide.splash();
  state.splashes.push({ x: nx, y: ny, at: now, submerged: false });
  sound.missed();
  setMessage(
    state.tide.enabled
      ? '<b>Honest paint.</b> Chain broken — and your splash hurries THE TIDE 3s toward its next shift.'
      : '<b>Honest paint.</b> Chain broken. Look again, slower.',
  );
  updateHud();
  draw();
}

function finishRound(cleared) {
  state.finished = true;
  state.playing = false;
  const harbor = HARBORS[state.harborIndex];
  if (cleared) {
    sound.cleared();
    const medal = state.mode === 'campaign' || state.mode === 'daily' ? medalForRound() : null;
    if (medal) saveMedal(harbor.id, medal);
    const mins = Math.floor(state.elapsed / 60);
    const secs = Math.floor(state.elapsed % 60);
    els['overlay-title'].textContent = `${harbor.name} cleared`;
    els['overlay-body'].innerHTML =
      `Every lie caught in ${mins}:${String(secs).padStart(2, '0')} — ` +
      `score <b>${state.score}</b>, best chain ×${1 + Math.min(state.bestChain - 1, 4)}, ` +
      `${state.misses} splash${state.misses === 1 ? '' : 'es'}.` +
      (medal ? `<br>The harbor awards you its <b>${medal}</b> medal.` : '');
    els['overlay-medal'].textContent =
      medal === 'gold' ? '🥇' : medal === 'silver' ? '🥈' : medal === 'bronze' ? '🥉' : '⚓';
    els['overlay-next'].textContent =
      state.harborIndex + 1 < HARBORS.length ? `Next: ${HARBORS[state.harborIndex + 1].name}` : 'Back to Dawn Quay';
  } else {
    els['overlay-title'].textContent = 'The blitz bell rings';
    els['overlay-body'].innerHTML =
      `Time. You caught <b>${foundCount()} of ${state.lies.length}</b> lies for ` +
      `<b>${state.score}</b> points. The rest sail with the tide.`;
    els['overlay-medal'].textContent = '🔔';
    els['overlay-next'].textContent = 'Blitz again';
  }
  els.overlay.hidden = false;
  renderHarborGrid();
  updateHud();
}

function spendHint() {
  if (state.finished || state.hintsLeft <= 0) return;
  const open = state.lies.filter((lie) => !lie.found);
  if (!open.length) return;
  // The lantern prefers a lie the tide is about to take, then any dock lie,
  // then the first open one — a hint should change your plan, not just glow.
  const urgent =
    open.find((lie) => lie.band === 'dock' && state.tide.dockClickable()) ??
    open.find((lie) => lie.band !== 'dock') ??
    open[0];
  state.hintsLeft -= 1;
  state.hintLieId = urgent.id;
  state.hintUntil = performance.now() + 2600;
  sound.hint();
  setMessage(
    `<b>Lantern hint:</b> a ${lieLabel(urgent.kind).toLowerCase()} lie ` +
      (urgent.band === 'dock' && !state.tide.dockClickable()
        ? 'waits under the flood — mark it for the falling tide.'
        : 'glows on both paintings. Catch it before the water moves.'),
  );
  updateHud();
  draw();
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  startRound(mode === 'daily' ? dailyHarborIndex() : state.harborIndex);
}

// Input: mouse on either painting, keyboard ring for full keyboard play.
function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  };
}
for (const [canvas, panel] of [[canvasLeft, 'left'], [canvasRight, 'right']]) {
  canvas.addEventListener('click', (event) => {
    const point = canvasPoint(event, canvas);
    state.ring = { x: point.x, y: point.y, panel, visible: false };
    accuse(point.x, point.y);
  });
}
document.addEventListener('keydown', (event) => {
  const step = event.shiftKey ? 0.02 : 0.055;
  if (event.key.startsWith('Arrow')) {
    event.preventDefault();
    state.ring.visible = true;
    if (event.key === 'ArrowLeft') state.ring.x = Math.max(0.02, state.ring.x - step);
    if (event.key === 'ArrowRight') state.ring.x = Math.min(0.98, state.ring.x + step);
    if (event.key === 'ArrowUp') state.ring.y = Math.max(0.02, state.ring.y - step);
    if (event.key === 'ArrowDown') state.ring.y = Math.min(0.98, state.ring.y + step);
    draw();
  } else if (event.key === 'Enter' || event.key === ' ') {
    if (state.ring.visible) {
      event.preventDefault();
      accuse(state.ring.x, state.ring.y);
    }
  } else if (event.key === 'Tab') {
    state.ring.panel = state.ring.panel === 'left' ? 'right' : 'left';
    state.ring.visible = true;
    draw();
  } else if (event.key.toLowerCase() === 'h') {
    spendHint();
  } else if (event.key.toLowerCase() === 'r') {
    startRound(state.harborIndex);
  } else if (event.key.toLowerCase() === 'm') {
    els['mute-btn'].textContent = sound.toggleMute() ? 'Sound: off' : 'Sound: on';
  }
});
els['hint-btn'].addEventListener('click', spendHint);
els['restart-btn'].addEventListener('click', () => startRound(state.harborIndex));
els['mute-btn'].addEventListener('click', () => {
  els['mute-btn'].textContent = sound.toggleMute() ? 'Sound: off' : 'Sound: on';
});
document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});
els['overlay-next'].addEventListener('click', () => {
  startRound((state.harborIndex + 1) % HARBORS.length);
});
els['overlay-again'].addEventListener('click', () => startRound(state.harborIndex));

// The tide clock and the round clock, one animation loop.
let lastFrame = performance.now();
function frame(now) {
  const delta = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.playing && !state.finished) {
    state.elapsed += delta;
    state.tide.tick(delta);
    if (state.tide.justShifted) {
      sound.tideBell();
      setMessage(
        `<b>${state.tide.phase.label}.</b> ${state.tide.phase.nextFix}`,
      );
    }
    const blitz = MODES[state.mode].blitzSeconds;
    if (blitz && state.elapsed >= blitz) finishRound(false);
    updateHud();
    draw();
  }
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=play|high|zen|win builds a real mid-game state
// (real scene, real lies, real markers) so the entry screenshots are honest
// renders of the game itself.
function stageShot(kind) {
  if (kind === 'play') {
    state.mode = 'campaign';
    startRound(10, hashSeed('tidewright-cover')); // Golden Hour
    state.tide.phaseIndex = 1; // RISING — flood coming for the dock row
    state.tide.elapsedInPhase = 3.2;
    preFind(3);
    setMessage(
      '<b>RISING.</b> Three lies caught, five still at large — and the flood ' +
        'is coming for the dock row. Finish low finds now, or hunt lanterns at high water.',
    );
  } else if (kind === 'high') {
    state.mode = 'campaign';
    startRound(5, hashSeed('tidewright-lantern')); // Lantern Row
    state.tide.phaseIndex = 2; // HIGH — dock submerged, lanterns glowing
    state.tide.elapsedInPhase = 4;
    preFind(2);
    setMessage(
      '<b>HIGH TIDE.</b> The dock row is under the flood — its lies wait. ' +
        'The lantern row glows and pays double: hunt high until the water falls.',
    );
  } else if (kind === 'zen') {
    state.mode = 'zen';
    document.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === 'zen');
    });
    startRound(1, hashSeed('tidewright-zen')); // Saltmarket
    preFind(2);
  } else if (kind === 'win') {
    state.mode = 'campaign';
    startRound(3, hashSeed('tidewright-ember')); // Emberdock
    state.elapsed = 74;
    preFind(state.lies.length - 1);
    const last = state.lies.find((lie) => !lie.found);
    if (last) accuse(last.x, last.y);
  }
  updateHud();
  draw();
}

function preFind(count) {
  // Spread the staged finds across bands and across the painting, the way a
  // real mid-round board looks: one low, one high, one amid the sails.
  const byBand = ['dock', 'lantern', 'sail', 'dock', 'lantern', 'sail'];
  const order = [];
  const pool = [...state.lies].sort((a, b) => a.x - b.x);
  for (const band of byBand) {
    const pick = pool.find((lie) => lie.band === band && !order.includes(lie));
    if (pick) order.push(pick);
  }
  for (const lie of pool) if (!order.includes(lie)) order.push(lie);
  for (let i = 0; i < Math.min(count, order.length); i += 1) {
    const lie = order[i];
    lie.found = true;
    state.caughtKinds.add(lie.kind);
    state.chain += 1;
    state.score += 100 * (1 + Math.min(state.chain - 1, 4));
  }
  state.bestChain = state.chain;
  state.elapsed = 41;
  renderLegend();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  stageShot(shot);
} else {
  startRound(0);
}
requestAnimationFrame(frame);

// Exposed for play-testing in the console; harmless in play.
window.tidewright = { state, startRound, setMode, harborById };
