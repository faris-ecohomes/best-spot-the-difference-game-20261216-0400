// The forger's eight lies.
//
// A forgery takes the honest scene and mutates a chosen set of props, one
// lie per prop, spread across the three bands so the tide always has
// something to threaten. Each lie records where it lives, which band it
// threatens, and the words the game uses when you catch it.

import { PROP_COLORS } from './props.js';
import { makeRng, propSupports } from './scene.js';

export const FORGERY_KINDS = [
  { id: 'vanished', label: 'VANISHED', blurb: 'something honest is simply gone' },
  { id: 'appeared', label: 'APPEARED', blurb: 'an impostor prop slipped in' },
  { id: 'recolored', label: 'RECOLORED', blurb: 'the paint is wrong' },
  { id: 'resized', label: 'RESIZED', blurb: 'grown or shrunk by the forger' },
  { id: 'flipped', label: 'FLIPPED', blurb: 'facing the wrong way' },
  { id: 'shifted', label: 'SHIFTED', blurb: 'nudged from its berth' },
  { id: 'pattern', label: 'RE-PATTERNED', blurb: 'stripes where dots should be' },
  { id: 'count', label: 'RE-COUNTED', blurb: 'one more, or one fewer' },
];

function cloneProp(prop) {
  return { ...prop };
}

function applyLie(prop, kind, rng) {
  const forged = cloneProp(prop);
  switch (kind) {
    case 'vanished':
      return null;
    case 'recolored': {
      const others = PROP_COLORS.filter((c) => c !== prop.color && c !== prop.color2);
      forged.color = others[Math.floor(rng() * others.length)];
      return forged;
    }
    case 'resized':
      forged.size = prop.size * (rng() < 0.5 ? 1.5 : 0.62);
      return forged;
    case 'flipped':
      forged.flip = !prop.flip;
      return forged;
    case 'shifted':
      forged.x = Math.min(0.96, Math.max(0.04, prop.x + (rng() < 0.5 ? -1 : 1) * 0.055));
      forged.y = prop.y + (rng() - 0.5) * 0.03;
      return forged;
    case 'pattern':
      forged.pattern = (prop.pattern + 1 + Math.floor(rng() * 3)) % 4;
      return forged;
    case 'count':
      forged.count = prop.count >= 4 ? prop.count - 1 : prop.count + 1;
      return forged;
    default:
      return forged;
  }
}

// Choose `total` lies: at least one per band when the count allows, kinds
// rotated so a round teaches the whole vocabulary, never two lies sharing a
// prop or crowding the same corner.
export function forgeScene(scene, total, seed) {
  const rng = makeRng(seed ^ 0x51ab3);
  const candidates = [...scene.props];
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const kindOrder = FORGERY_KINDS.map((k) => k.id);
  for (let i = kindOrder.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [kindOrder[i], kindOrder[j]] = [kindOrder[j], kindOrder[i]];
  }

  const lies = [];
  const usedIds = new Set();
  const bandQuota = { lantern: 0, sail: 0, dock: 0 };
  const pickFor = (kind, bandWanted) => {
    for (const prop of candidates) {
      if (usedIds.has(prop.id)) continue;
      if (bandWanted && prop.band !== bandWanted) continue;
      if (kind === 'appeared') continue;
      if (!propSupports(prop.kind, kind)) continue;
      if (lies.some((lie) => Math.hypot(lie.x - prop.x, (lie.y - prop.y) * 1.4) < 0.13)) continue;
      return prop;
    }
    return null;
  };

  let kindIndex = 0;
  const bandsCycle = ['dock', 'lantern', 'sail'];
  while (lies.length < total && kindIndex < kindOrder.length * 3) {
    const kind = kindOrder[kindIndex % kindOrder.length];
    kindIndex += 1;
    if (kind === 'appeared') {
      // An impostor: clone a dock or lantern prop into a free-looking spot.
      const donor = candidates.find(
        (p) => !usedIds.has(p.id) && p.band !== 'sail' && p.kind !== 'cloud',
      );
      if (!donor) continue;
      const impostor = cloneProp(donor);
      impostor.id = `impostor-${lies.length}`;
      impostor.x = Math.min(0.94, Math.max(0.06, donor.x + (donor.x < 0.5 ? 0.16 : -0.16)));
      impostor.y = donor.y + 0.015;
      if (lies.some((lie) => Math.hypot(lie.x - impostor.x, (lie.y - impostor.y) * 1.4) < 0.13)) {
        continue;
      }
      usedIds.add(donor.id);
      lies.push({
        id: `lie-${lies.length}`,
        kind,
        propId: impostor.id,
        band: impostor.band,
        x: impostor.x,
        y: impostor.y,
        honest: null,
        forged: impostor,
        found: false,
      });
      bandQuota[impostor.band] += 1;
      continue;
    }
    const bandWanted = bandsCycle[lies.length % 3];
    const prop = pickFor(kind, bandWanted) ?? pickFor(kind, null);
    if (!prop) continue;
    usedIds.add(prop.id);
    const forged = applyLie(prop, kind, rng);
    lies.push({
      id: `lie-${lies.length}`,
      kind,
      propId: prop.id,
      band: prop.band,
      x: forged ? (prop.x + forged.x) / 2 : prop.x,
      y: forged ? (prop.y + forged.y) / 2 : prop.y,
      honest: cloneProp(prop),
      forged,
      found: false,
    });
    bandQuota[prop.band] += 1;
  }

  // The forged panel's prop list: honest props with lies applied.
  const forgedProps = [];
  for (const prop of scene.props) {
    const lie = lies.find((l) => l.propId === prop.id && l.kind !== 'appeared');
    if (!lie) forgedProps.push(cloneProp(prop));
    else if (lie.forged) forgedProps.push(lie.forged);
  }
  for (const lie of lies) {
    if (lie.kind === 'appeared') forgedProps.push(lie.forged);
  }
  return { lies, forgedProps, bandQuota };
}

export function lieLabel(kind) {
  return FORGERY_KINDS.find((k) => k.id === kind)?.label ?? kind.toUpperCase();
}
