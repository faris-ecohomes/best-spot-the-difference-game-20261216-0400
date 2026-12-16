// Scene generation and backdrop painting.
//
// A scene is a seeded arrangement of harbor furniture over a painted
// backdrop: gradient sky, sun or moon, hill silhouette, a town of lit
// windows, a lighthouse, open water with reflections, and the dock boards
// the tide floods. The same seed always builds the same harbor, which is
// what lets the Daily Harbor be the same forgery for every inspector.

import { PROP_COLORS, PROP_KINDS, drawProp } from './props.js';

// Small deterministic PRNG (mulberry32): same seed, same harbor.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Fixed berths per band: x slots the furniture can occupy, so props never
// pile into an unreadable heap and every difference has room to be seen.
const BERTHS = {
  lantern: [
    { kind: 'cloud', x: 0.14, y: 0.10 }, { kind: 'gull', x: 0.34, y: 0.08 },
    { kind: 'lantern', x: 0.52, y: 0.13 }, { kind: 'flag', x: 0.68, y: 0.10 },
    { kind: 'kite', x: 0.86, y: 0.12 }, { kind: 'gull', x: 0.78, y: 0.24 },
    { kind: 'lantern', x: 0.24, y: 0.25 }, { kind: 'flag', x: 0.44, y: 0.24 },
    { kind: 'cloud', x: 0.62, y: 0.26 }, { kind: 'lantern', x: 0.92, y: 0.27 },
    { kind: 'kite', x: 0.08, y: 0.27 }, { kind: 'gull', x: 0.55, y: 0.30 },
  ],
  sail: [
    { kind: 'crane', x: 0.13, y: 0.52 }, { kind: 'sailboat', x: 0.32, y: 0.58 },
    { kind: 'chimney', x: 0.50, y: 0.50 }, { kind: 'windmill', x: 0.66, y: 0.50 },
    { kind: 'sailboat', x: 0.84, y: 0.57 }, { kind: 'rowboat', x: 0.22, y: 0.68 },
    { kind: 'crane', x: 0.58, y: 0.64 }, { kind: 'rowboat', x: 0.74, y: 0.69 },
    { kind: 'chimney', x: 0.93, y: 0.52 }, { kind: 'windmill', x: 0.42, y: 0.66 },
  ],
  dock: [
    { kind: 'crate', x: 0.10, y: 0.835 }, { kind: 'barrel', x: 0.24, y: 0.85 },
    { kind: 'cat', x: 0.38, y: 0.845 }, { kind: 'basket', x: 0.52, y: 0.85 },
    { kind: 'buoy', x: 0.66, y: 0.835 }, { kind: 'rope', x: 0.78, y: 0.855 },
    { kind: 'bucket', x: 0.89, y: 0.85 }, { kind: 'bollard', x: 0.17, y: 0.925 },
    { kind: 'barrel', x: 0.45, y: 0.925 }, { kind: 'crate', x: 0.60, y: 0.925 },
    { kind: 'bollard', x: 0.83, y: 0.925 }, { kind: 'bucket', x: 0.31, y: 0.925 },
  ],
};

const COUNT_KINDS = new Set(['gull', 'kite', 'cloud', 'crane', 'chimney', 'bucket', 'rope', 'basket']);
const PATTERN_KINDS = new Set([
  'flag', 'lantern', 'kite', 'sailboat', 'rowboat', 'crate', 'barrel', 'buoy', 'bucket', 'bollard',
]);

export function propSupports(kind, forgeryKind) {
  if (forgeryKind === 'count') return COUNT_KINDS.has(kind);
  if (forgeryKind === 'pattern') return PATTERN_KINDS.has(kind);
  if (forgeryKind === 'flipped') return kind !== 'cloud' && kind !== 'lantern' && kind !== 'barrel';
  // Clouds and gulls keep their honest colors; a purple cloud is a giveaway,
  // not a lie worth hunting.
  if (forgeryKind === 'recolored') return kind !== 'cloud' && kind !== 'gull';
  return true;
}

// Build the honest scene: every berth filled, colors and dials from the seed.
export function buildScene(harbor, seed) {
  const rng = makeRng(seed);
  const props = [];
  let serial = 0;
  for (const band of Object.keys(BERTHS)) {
    for (const berth of BERTHS[band]) {
      const color = PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)];
      let color2 = PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)];
      if (color2 === color) color2 = PROP_COLORS[(PROP_COLORS.indexOf(color) + 3) % PROP_COLORS.length];
      props.push({
        id: `p${serial}`,
        kind: berth.kind,
        band,
        x: berth.x + (rng() - 0.5) * 0.02,
        y: berth.y + (rng() - 0.5) * 0.02,
        size: 0.030 + rng() * 0.014,
        color,
        color2,
        flip: rng() < 0.35,
        pattern: PATTERN_KINDS.has(berth.kind) ? Math.floor(rng() * 4) : 0,
        count: COUNT_KINDS.has(berth.kind) ? 2 + Math.floor(rng() * 3) : 1,
        rot: rng() * Math.PI * 0.5,
      });
      serial += 1;
    }
  }
  // The cloud keeps its honest white-grey whatever the seed rolled.
  for (const prop of props) {
    if (prop.kind === 'cloud') {
      prop.color = harbor.stars > 0.4 ? '#3d4a6e' : '#f4f8fb';
      prop.size = 0.052;
    }
    if (prop.kind === 'gull') prop.color = harbor.stars > 0.4 ? '#c8d4e8' : '#2c3e50';
    if (prop.kind === 'sailboat') prop.size = 0.052;
    if (prop.kind === 'crane') prop.size = 0.050;
    if (prop.kind === 'windmill') prop.size = 0.046;
  }
  return { harbor, seed, props };
}

function paintSky(ctx, w, h, harbor, rng) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, harbor.sky[0]);
  sky.addColorStop(0.55, harbor.sky[1]);
  sky.addColorStop(1, harbor.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.72);
  if (harbor.stars > 0) {
    ctx.fillStyle = '#ffffff';
    const starCount = Math.floor(90 * harbor.stars);
    for (let i = 0; i < starCount; i += 1) {
      const sx = rng() * w;
      const sy = rng() * h * 0.42;
      ctx.globalAlpha = 0.35 + rng() * 0.65;
      ctx.fillRect(sx, sy, rng() < 0.12 ? 2.4 : 1.4, rng() < 0.12 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }
  // Sun or moon with a soft halo, anchored per harbor.
  const sunX = w * 0.80;
  const sunY = h * harbor.sunY;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, w * 0.20);
  halo.addColorStop(0, 'rgba(255,232,170,0.55)');
  halo.addColorStop(1, 'rgba(255,232,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - w * 0.2, sunY - w * 0.2, w * 0.4, w * 0.4);
  ctx.fillStyle = harbor.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, w * 0.045, 0, Math.PI * 2);
  ctx.fill();
  if (harbor.stars > 0.6) {
    ctx.fillStyle = harbor.sky[0];
    ctx.beginPath();
    ctx.arc(sunX + w * 0.022, sunY - w * 0.012, w * 0.038, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintHillsAndTown(ctx, w, h, harbor, rng) {
  ctx.fillStyle = harbor.hill;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  for (let i = 0; i <= 8; i += 1) {
    ctx.lineTo((w / 8) * i, h * (0.40 + 0.10 * Math.abs(Math.sin(i * 1.7 + harbor.name.length))));
  }
  ctx.lineTo(w, h * 0.52);
  ctx.closePath();
  ctx.fill();
  // Town row: gabled houses with lit windows along the shore.
  const shoreY = h * 0.70;
  let x = -w * 0.02;
  while (x < w * 1.02) {
    const houseW = w * (0.055 + rng() * 0.04);
    const houseH = h * (0.075 + rng() * 0.075);
    ctx.fillStyle = harbor.town;
    ctx.fillRect(x, shoreY - houseH, houseW, houseH);
    ctx.fillStyle = harbor.roof;
    ctx.beginPath();
    ctx.moveTo(x - houseW * 0.08, shoreY - houseH);
    ctx.lineTo(x + houseW * 0.5, shoreY - houseH - houseW * 0.42);
    ctx.lineTo(x + houseW * 1.08, shoreY - houseH);
    ctx.closePath();
    ctx.fill();
    const cols = 2 + Math.floor(rng() * 2);
    const rows = 2 + Math.floor(rng() * 2);
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const lit = rng() < 0.62;
        ctx.fillStyle = lit ? 'rgba(255,205,110,0.95)' : 'rgba(20,30,48,0.55)';
        ctx.fillRect(
          x + houseW * (0.16 + c * 0.30),
          shoreY - houseH + houseH * (0.16 + r * 0.34),
          houseW * 0.16,
          houseH * 0.20,
        );
      }
    }
    x += houseW + w * 0.008;
  }
  // Lighthouse on the left point, beam sweeping the water.
  const lx = w * 0.055;
  const baseY = h * 0.70;
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(lx - w * 0.026, baseY);
  ctx.lineTo(lx - w * 0.017, h * 0.40);
  ctx.lineTo(lx + w * 0.017, h * 0.40);
  ctx.lineTo(lx + w * 0.026, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = harbor.accent;
  for (const t of [0.46, 0.56, 0.66]) {
    ctx.fillRect(lx - w * 0.023, h * t, w * 0.046, h * 0.045);
  }
  ctx.fillStyle = '#22304a';
  ctx.fillRect(lx - w * 0.02, h * 0.365, w * 0.04, h * 0.04);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(lx, h * 0.385, w * 0.011, 0, Math.PI * 2);
  ctx.fill();
  const beam = ctx.createLinearGradient(lx, h * 0.385, w * 0.55, h * 0.52);
  beam.addColorStop(0, 'rgba(255,224,150,0.30)');
  beam.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx, h * 0.385);
  ctx.lineTo(w * 0.55, h * 0.44);
  ctx.lineTo(w * 0.55, h * 0.60);
  ctx.closePath();
  ctx.fill();
}

function paintWaterAndDock(ctx, w, h, harbor, rng, floodLevel) {
  const waterY = h * 0.70;
  const sea = ctx.createLinearGradient(0, waterY, 0, h * 0.84);
  sea.addColorStop(0, harbor.sea[0]);
  sea.addColorStop(1, harbor.sea[1]);
  ctx.fillStyle = sea;
  ctx.fillRect(0, waterY, w, h * 0.14);
  // Sun glitter and wave dashes.
  ctx.strokeStyle = 'rgba(255,240,200,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const gx = w * 0.62 + rng() * w * 0.34;
    const gy = waterY + rng() * h * 0.12;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + w * (0.02 + rng() * 0.03), gy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,240,255,0.35)';
  for (let i = 0; i < 30; i += 1) {
    const gx = rng() * w;
    const gy = waterY + rng() * h * 0.13;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + w * 0.02, gy - 3, gx + w * 0.04, gy);
    ctx.stroke();
  }
  // Dock boards across the bottom band.
  const dockY = h * 0.84;
  ctx.fillStyle = harbor.dock;
  ctx.fillRect(0, dockY, w, h - dockY);
  ctx.strokeStyle = 'rgba(30,20,10,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo((w / 10) * i, dockY);
    ctx.lineTo((w / 10) * i - w * 0.02, h);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,235,200,0.14)';
  ctx.fillRect(0, dockY, w, 3);
  // Flood water: the tide made visible, rising over the dock boards.
  if (floodLevel > 0.01) {
    const floodY = h - floodLevel * h * 0.20;
    const flood = ctx.createLinearGradient(0, floodY, 0, h);
    flood.addColorStop(0, 'rgba(64,150,190,0.55)');
    flood.addColorStop(1, 'rgba(18,64,96,0.82)');
    ctx.fillStyle = flood;
    ctx.fillRect(0, floodY, w, h - floodY);
    ctx.strokeStyle = 'rgba(220,245,255,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = floodY + Math.sin(x * 0.05) * 2.2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  if (harbor.fog > 0) {
    const fog = ctx.createLinearGradient(0, h * 0.3, 0, h * 0.85);
    fog.addColorStop(0, 'rgba(230,240,246,0)');
    fog.addColorStop(0.6, `rgba(230,240,246,${harbor.fog})`);
    fog.addColorStop(1, 'rgba(230,240,246,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, h * 0.3, w, h * 0.55);
  }
}

// Paint one panel: backdrop, then props back-to-front by band. The forged
// panel receives its mutated prop list; everything else is identical,
// including the backdrop seed, so only the forgeries differ.
export function paintPanel(ctx, scene, props, options = {}) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const rng = makeRng(scene.seed ^ 0x9e3779b9);
  paintSky(ctx, w, h, scene.harbor, rng);
  paintHillsAndTown(ctx, w, h, scene.harbor, rng);
  paintWaterAndDock(ctx, w, h, scene.harbor, rng, options.floodLevel ?? 0);
  const bandOrder = { lantern: 0, sail: 1, dock: 2 };
  const sorted = [...props].sort((a, b) => bandOrder[a.band] - bandOrder[b.band] || a.y - b.y);
  for (const prop of sorted) {
    drawProp(ctx, prop, w, h, scene.harbor, {
      glow: options.lanternGlow && prop.band === 'lantern',
      dim: options.dockSubmerged && prop.band === 'dock',
    });
  }
  // Flood sheen over submerged dock props, so they read as under water.
  if (options.floodLevel > 0.01) {
    const floodY = h - options.floodLevel * h * 0.20;
    ctx.fillStyle = 'rgba(40,120,170,0.30)';
    ctx.fillRect(0, floodY, w, h - floodY);
  }
  ctx.strokeStyle = 'rgba(10,16,28,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
}

export function propRadius(prop) {
  return PROP_KINDS[prop.kind].radius * (prop.size / 0.037);
}
