// THE TIDE — the named variable that attacks your plan.
//
// The tide runs a four-beat cycle and always shows its intent: the gauge
// names the current water, the countdown names the next shift, and the
// NEXT-FIX strip tells you which row to hunt before the water takes it.
//   LOW     dock row exposed on the mudflat — dock finds pay double.
//   RISING  warning beat — finish the dock row NOW.
//   HIGH    dock row submerged and unclickable; lantern row glows, pays double.
//   FALLING warning beat — the dock is coming back, lantern bonus ending.
// A wrong click splashes: the chain breaks and the tide clock jumps three
// seconds toward its next shift, so guessing literally hurries the flood.

export const TIDE_PHASES = [
  {
    id: 'low',
    label: 'LOW TIDE',
    seconds: 18,
    flood: 0,
    dockState: 'exposed',
    lanternGlow: false,
    nextFix: 'Dock row exposed on the mudflat — dock finds pay ×2. Hunt low while you can.',
  },
  {
    id: 'rising',
    label: 'RISING',
    seconds: 7,
    flood: 0.45,
    dockState: 'exposed',
    lanternGlow: false,
    nextFix: 'Water is coming for the dock row — finish low finds NOW or lose them to the flood.',
  },
  {
    id: 'high',
    label: 'HIGH TIDE',
    seconds: 15,
    flood: 1,
    dockState: 'submerged',
    lanternGlow: true,
    nextFix: 'Dock row submerged — hunt the glowing lantern row, finds there pay ×2.',
  },
  {
    id: 'falling',
    label: 'FALLING',
    seconds: 7,
    flood: 0.45,
    dockState: 'submerged',
    lanternGlow: true,
    nextFix: 'Water falling — lantern bonus ending, dock row about to surface.',
  },
];

export class TideClock {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.phaseIndex = 0;
    this.elapsedInPhase = 0;
    this.justShifted = false;
  }

  get phase() {
    return TIDE_PHASES[this.phaseIndex];
  }

  get nextPhase() {
    return TIDE_PHASES[(this.phaseIndex + 1) % TIDE_PHASES.length];
  }

  get secondsLeft() {
    return Math.max(0, this.phase.seconds - this.elapsedInPhase);
  }

  // Smooth flood height for painting: eases toward the phase target.
  get floodLevel() {
    const from = TIDE_PHASES[(this.phaseIndex + TIDE_PHASES.length - 1) % TIDE_PHASES.length].flood;
    const to = this.phase.flood;
    const t = Math.min(1, this.elapsedInPhase / 2.5);
    return from + (to - from) * t;
  }

  tick(deltaSeconds) {
    this.justShifted = false;
    if (!this.enabled) return;
    this.elapsedInPhase += deltaSeconds;
    if (this.elapsedInPhase >= this.phase.seconds) {
      this.elapsedInPhase -= this.phase.seconds;
      this.phaseIndex = (this.phaseIndex + 1) % TIDE_PHASES.length;
      this.justShifted = true;
    }
  }

  // A wrong click splashes the tide three seconds closer to its shift.
  splash() {
    if (!this.enabled) return;
    this.elapsedInPhase = Math.min(this.phase.seconds - 0.05, this.elapsedInPhase + 3);
  }

  dockClickable() {
    return !this.enabled || this.phase.dockState === 'exposed';
  }

  // Points multiplier a find in this band earns right now.
  bandMultiplier(band) {
    if (!this.enabled) return 1;
    if (band === 'dock' && this.phase.dockState === 'exposed') return 2;
    if (band === 'lantern' && this.phase.lanternGlow) return 2;
    return 1;
  }

  intentLine() {
    if (!this.enabled) return 'ZEN WATER — no tide, no clock. Just the forgery.';
    return `NEXT: ${this.nextPhase.label} in ${Math.ceil(this.secondsLeft)}s`;
  }
}
