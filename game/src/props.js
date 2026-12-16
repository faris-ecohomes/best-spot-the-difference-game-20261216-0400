// Harbor furniture painters.
//
// Every prop is a small vector drawing with four honest dials a forger can
// turn: its color, its size, its facing, and its pattern or count. A prop
// knows its band (lantern / sail / dock) so the tide can attack the right
// row, and its radius so a click can be judged fairly.

export const PROP_KINDS = {
  // Lantern band — the sky row the high tide lights up.
  gull: { band: 'lantern', radius: 0.045 },
  flag: { band: 'lantern', radius: 0.042 },
  lantern: { band: 'lantern', radius: 0.040 },
  kite: { band: 'lantern', radius: 0.046 },
  cloud: { band: 'lantern', radius: 0.062 },
  // Sail band — masts, cranes and rooftops, always in play.
  sailboat: { band: 'sail', radius: 0.075 },
  crane: { band: 'sail', radius: 0.070 },
  chimney: { band: 'sail', radius: 0.045 },
  windmill: { band: 'sail', radius: 0.058 },
  rowboat: { band: 'sail', radius: 0.060 },
  // Dock band — the row the tide drowns first.
  crate: { band: 'dock', radius: 0.048 },
  barrel: { band: 'dock', radius: 0.044 },
  buoy: { band: 'dock', radius: 0.044 },
  bucket: { band: 'dock', radius: 0.038 },
  rope: { band: 'dock', radius: 0.042 },
  basket: { band: 'dock', radius: 0.046 },
  cat: { band: 'dock', radius: 0.044 },
  bollard: { band: 'dock', radius: 0.038 },
};

export const PROP_COLORS = [
  '#d94f30', '#e8b13a', '#2a9d8f', '#3a7bd5', '#8a4a9e',
  '#e4572e', '#f2ead8', '#264653', '#c45a7a', '#5a8a3c',
];

function outline(ctx, width) {
  ctx.lineWidth = width;
  ctx.strokeStyle = 'rgba(12,18,30,0.55)';
  ctx.stroke();
}

function applyPattern(ctx, prop, w, h) {
  if (!prop.pattern) return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = prop.color2;
  if (prop.pattern === 1) {
    for (let x = -w; x < w; x += w / 3) ctx.fillRect(x, -h, w / 6, h * 2);
  } else if (prop.pattern === 2) {
    for (let i = 0; i < 7; i += 1) {
      const px = -w / 2 + (i % 3) * (w / 3) + w / 6;
      const py = -h / 2 + Math.floor(i / 3) * (h / 3) + h / 6;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2, w / 14), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillRect(-w, -h / 6, w * 2, h / 3);
  }
  ctx.restore();
}

const PAINTERS = {
  gull(ctx, prop, s) {
    const n = prop.count;
    for (let i = 0; i < n; i += 1) {
      const ox = (i - (n - 1) / 2) * s * 0.9;
      const oy = (i % 2) * s * 0.28;
      ctx.strokeStyle = prop.color;
      ctx.lineWidth = Math.max(2, s * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - s * 0.55, oy + s * 0.18);
      ctx.quadraticCurveTo(ox - s * 0.18, oy - s * 0.30, ox, oy);
      ctx.quadraticCurveTo(ox + s * 0.18, oy - s * 0.30, ox + s * 0.55, oy + s * 0.18);
      ctx.stroke();
    }
  },
  flag(ctx, prop, s) {
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = Math.max(2, s * 0.09);
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.7);
    ctx.lineTo(-s * 0.4, -s * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, -s * 0.7);
    ctx.quadraticCurveTo(s * 0.15, -s * 0.95, s * 0.72, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.15, -s * 0.32, -s * 0.4, -s * 0.18);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.1, s * 0.8);
    outline(ctx, 1.6);
  },
  lantern(ctx, prop, s, harbor, glow) {
    if (glow) {
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.9);
      halo.addColorStop(0, 'rgba(255,214,120,0.75)');
      halo.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,24,36,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.15);
    ctx.lineTo(0, -s * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.52, s * 0.66, 0, 0, Math.PI * 2);
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.05, s * 1.3);
    outline(ctx, 1.8);
    ctx.strokeStyle = 'rgba(90,40,10,0.55)';
    ctx.lineWidth = 1.4;
    for (const t of [-0.3, 0, 0.3]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.abs(t) * s + s * 0.14, s * 0.66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(-s * 0.22, -s * 0.78, s * 0.44, s * 0.16);
    ctx.fillRect(-s * 0.22, s * 0.62, s * 0.44, s * 0.16);
    ctx.strokeStyle = prop.color2;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.78);
    ctx.lineTo(0, s * 1.12);
    ctx.stroke();
  },
  kite(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.62, 0);
    ctx.lineTo(0, s * 0.95);
    ctx.lineTo(-s * 0.62, 0);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.2, s * 1.8);
    outline(ctx, 1.8);
    ctx.strokeStyle = prop.color2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, 0);
    ctx.lineTo(s * 0.62, 0);
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(0, s * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, s * 0.95);
    ctx.quadraticCurveTo(s * 0.4, s * 1.35, -s * 0.1, s * 1.7);
    ctx.stroke();
    for (let i = 1; i <= prop.count; i += 1) {
      ctx.fillStyle = i % 2 ? prop.color : prop.color2;
      const ty = s * (0.95 + i * 0.24);
      ctx.beginPath();
      ctx.moveTo(-s * 0.14, ty);
      ctx.lineTo(s * 0.14, ty);
      ctx.lineTo(0, ty + s * 0.16);
      ctx.closePath();
      ctx.fill();
    }
  },
  cloud(ctx, prop, s) {
    ctx.fillStyle = prop.color;
    const puffs = prop.count + 2;
    for (let i = 0; i < puffs; i += 1) {
      const px = (i - (puffs - 1) / 2) * s * 0.52;
      const pr = s * (0.42 - Math.abs(i - (puffs - 1) / 2) * 0.07);
      ctx.beginPath();
      ctx.arc(px, (i % 2) * s * 0.10, Math.max(pr, s * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-s * 0.95, -s * 0.05, s * 1.9, s * 0.34);
    ctx.fillStyle = 'rgba(70,90,120,0.25)';
    ctx.fillRect(-s * 0.95, s * 0.16, s * 1.9, s * 0.13);
  },
  sailboat(ctx, prop, s, harbor, glow) {
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = Math.max(2.4, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.lineTo(0, -s * 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.06, -s * 1.2);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.45, s * 0.72, s * 0.28);
    ctx.lineTo(s * 0.06, s * 0.28);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 0.85, s * 1.5);
    outline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 1.05);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.4, -s * 0.52, s * 0.28);
    ctx.lineTo(-s * 0.06, s * 0.28);
    ctx.closePath();
    ctx.fillStyle = prop.color2;
    ctx.fill();
    outline(ctx, 1.6);
    ctx.beginPath();
    ctx.moveTo(-s * 0.95, s * 0.32);
    ctx.lineTo(s * 0.95, s * 0.32);
    ctx.lineTo(s * 0.62, s * 0.78);
    ctx.lineTo(-s * 0.62, s * 0.78);
    ctx.closePath();
    ctx.fillStyle = '#5e3a22';
    ctx.fill();
    outline(ctx, 2);
    ctx.fillStyle = prop.color;
    ctx.fillRect(-s * 0.95, s * 0.32, s * 1.9, s * 0.13);
    if (glow) {
      ctx.fillStyle = 'rgba(255,214,120,0.9)';
      ctx.beginPath();
      ctx.arc(0, -s * 1.32, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  crane(ctx, prop, s) {
    ctx.strokeStyle = prop.color;
    ctx.lineWidth = Math.max(3, s * 0.11);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.85);
    ctx.lineTo(-s * 0.55, -s * 0.85);
    ctx.lineTo(s * 0.95, -s * 0.85);
    ctx.moveTo(-s * 0.55, -s * 0.2);
    ctx.lineTo(s * 0.35, -s * 0.85);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.6, s * 0.05);
    ctx.strokeStyle = 'rgba(20,24,36,0.75)';
    ctx.beginPath();
    ctx.moveTo(s * 0.72, -s * 0.85);
    ctx.lineTo(s * 0.72, -s * 0.85 + prop.count * s * 0.34);
    ctx.stroke();
    const hookY = -s * 0.85 + prop.count * s * 0.34;
    ctx.fillStyle = prop.color2;
    ctx.fillRect(s * 0.72 - s * 0.30, hookY, s * 0.60, s * 0.48);
    ctx.strokeRect(s * 0.72 - s * 0.30, hookY, s * 0.60, s * 0.48);
    ctx.beginPath();
    ctx.moveTo(s * 0.42, hookY);
    ctx.lineTo(s * 1.02, hookY + s * 0.48);
    ctx.moveTo(s * 1.02, hookY);
    ctx.lineTo(s * 0.42, hookY + s * 0.48);
    ctx.stroke();
    ctx.fillStyle = '#2c3542';
    ctx.fillRect(-s * 0.85, s * 0.78, s * 0.62, s * 0.2);
  },
  chimney(ctx, prop, s) {
    ctx.fillStyle = prop.color;
    ctx.fillRect(-s * 0.34, -s * 0.4, s * 0.68, s * 1.2);
    ctx.strokeRect(-s * 0.34, -s * 0.4, s * 0.68, s * 1.2);
    ctx.fillStyle = prop.color2;
    ctx.fillRect(-s * 0.46, -s * 0.62, s * 0.92, s * 0.24);
    ctx.strokeRect(-s * 0.46, -s * 0.62, s * 0.92, s * 0.24);
    ctx.strokeStyle = 'rgba(90,40,20,0.5)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, -s * 0.1 + i * s * 0.28);
      ctx.lineTo(s * 0.34, -s * 0.1 + i * s * 0.28);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240,244,248,0.85)';
    for (let i = 0; i < prop.count; i += 1) {
      ctx.beginPath();
      ctx.arc(s * 0.16 * i, -s * (0.85 + i * 0.34), s * (0.20 + i * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  },
  windmill(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.95);
    ctx.lineTo(-s * 0.22, -s * 0.45);
    ctx.lineTo(s * 0.22, -s * 0.45);
    ctx.lineTo(s * 0.42, s * 0.95);
    ctx.closePath();
    ctx.fillStyle = prop.color2;
    ctx.fill();
    outline(ctx, 1.8);
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(-s * 0.13, s * 0.42, s * 0.26, s * 0.53);
    ctx.save();
    ctx.translate(0, -s * 0.55);
    ctx.rotate(prop.rot);
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.20, -s * 0.85);
      ctx.lineTo(-s * 0.05, -s * 0.85);
      ctx.closePath();
      ctx.fillStyle = prop.color;
      ctx.fill();
      outline(ctx, 1.4);
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = '#2c2118';
    ctx.beginPath();
    ctx.arc(0, -s * 0.55, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  },
  rowboat(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(-s * 1.0, -s * 0.1);
    ctx.quadraticCurveTo(0, s * 0.75, s * 1.0, -s * 0.1);
    ctx.lineTo(s * 0.8, -s * 0.34);
    ctx.lineTo(-s * 0.8, -s * 0.34);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 2.0, s * 0.8);
    outline(ctx, 2);
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(-s * 0.55, -s * 0.30, s * 0.24, s * 0.16);
    ctx.fillRect(s * 0.3, -s * 0.30, s * 0.24, s * 0.16);
    ctx.strokeStyle = '#5e4630';
    ctx.lineWidth = Math.max(2.4, s * 0.09);
    ctx.beginPath();
    ctx.moveTo(s * 0.35, -s * 0.35);
    ctx.lineTo(s * 1.05, -s * 0.95);
    ctx.stroke();
    ctx.fillStyle = prop.color2;
    ctx.beginPath();
    ctx.ellipse(s * 1.12, -s * 1.0, s * 0.2, s * 0.1, -0.7, 0, Math.PI * 2);
    ctx.fill();
  },
  crate(ctx, prop, s) {
    ctx.fillStyle = prop.color;
    ctx.fillRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
    applyPattern(ctx, prop, s * 1.24, s * 1.24);
    ctx.strokeStyle = 'rgba(40,26,12,0.8)';
    ctx.lineWidth = Math.max(2, s * 0.08);
    ctx.strokeRect(-s * 0.62, -s * 0.62, s * 1.24, s * 1.24);
    ctx.beginPath();
    ctx.moveTo(-s * 0.62, -s * 0.62);
    ctx.lineTo(s * 0.62, s * 0.62);
    ctx.moveTo(s * 0.62, -s * 0.62);
    ctx.lineTo(-s * 0.62, s * 0.62);
    ctx.stroke();
    ctx.fillStyle = prop.color2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },
  barrel(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.72);
    ctx.quadraticCurveTo(-s * 0.68, 0, -s * 0.45, s * 0.72);
    ctx.lineTo(s * 0.45, s * 0.72);
    ctx.quadraticCurveTo(s * 0.68, 0, s * 0.45, -s * 0.72);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.3, s * 1.45);
    outline(ctx, 2);
    ctx.strokeStyle = '#2c3542';
    ctx.lineWidth = Math.max(2.4, s * 0.1);
    for (const y of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(-s * (0.58 - Math.abs(y) * 0.18), s * y);
      ctx.lineTo(s * (0.58 - Math.abs(y) * 0.18), s * y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-s * 0.3, -s * 0.66, s * 0.16, s * 1.32);
  },
  buoy(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(s * 0.55, s * 0.55);
    ctx.lineTo(-s * 0.55, s * 0.55);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.1, s * 1.4);
    outline(ctx, 2);
    ctx.fillStyle = prop.color2;
    ctx.fillRect(-s * 0.38, -s * 0.05, s * 0.76, s * 0.24);
    ctx.beginPath();
    ctx.arc(0, -s * 0.95, s * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
    outline(ctx, 1.6);
    ctx.strokeStyle = 'rgba(240,248,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.72, s * 0.72, s * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
  },
  bucket(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -s * 0.45);
    ctx.lineTo(s * 0.55, -s * 0.45);
    ctx.lineTo(s * 0.4, s * 0.7);
    ctx.lineTo(-s * 0.4, s * 0.7);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    applyPattern(ctx, prop, s * 1.1, s * 1.15);
    outline(ctx, 2);
    ctx.strokeStyle = '#2c3542';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -s * 0.45, s * 0.55, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = prop.color2;
    for (let i = 0; i < prop.count; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-s * 0.3 + i * s * 0.3, -s * 0.52, s * 0.17, s * 0.1, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  rope(ctx, prop, s) {
    for (let i = prop.count; i >= 1; i -= 1) {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.3 - i * s * 0.14, s * 0.22 * i, s * 0.13 * i, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? prop.color : prop.color2;
      ctx.fill();
      outline(ctx, 1.6);
    }
    ctx.strokeStyle = prop.color;
    ctx.lineWidth = Math.max(2.4, s * 0.1);
    ctx.beginPath();
    ctx.moveTo(s * 0.55, s * 0.25);
    ctx.quadraticCurveTo(s * 1.0, s * 0.45, s * 0.9, s * 0.8);
    ctx.stroke();
  },
  basket(ctx, prop, s) {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, -s * 0.25);
    ctx.lineTo(s * 0.7, -s * 0.25);
    ctx.lineTo(s * 0.52, s * 0.72);
    ctx.lineTo(-s * 0.52, s * 0.72);
    ctx.closePath();
    ctx.fillStyle = prop.color;
    ctx.fill();
    outline(ctx, 2);
    ctx.strokeStyle = 'rgba(80,52,20,0.65)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-s * (0.66 - i * 0.05), -s * 0.02 + i * s * 0.22);
      ctx.lineTo(s * (0.66 - i * 0.05), -s * 0.02 + i * s * 0.22);
      ctx.stroke();
    }
    for (let i = 0; i < prop.count; i += 1) {
      const fx = -s * 0.42 + i * s * 0.42;
      ctx.fillStyle = prop.color2;
      ctx.beginPath();
      ctx.ellipse(fx, -s * 0.38, s * 0.24, s * 0.12, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx + s * 0.2, -s * 0.38);
      ctx.lineTo(fx + s * 0.42, -s * 0.55);
      ctx.lineTo(fx + s * 0.42, -s * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#14202e';
      ctx.beginPath();
      ctx.arc(fx - s * 0.13, -s * 0.42, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  cat(ctx, prop, s) {
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.28, s * 0.52, s * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, 1.8);
    ctx.beginPath();
    ctx.arc(s * 0.34, -s * 0.3, s * 0.34, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx, 1.8);
    for (const ex of [0.12, 0.56]) {
      ctx.beginPath();
      ctx.moveTo(s * (ex - 0.14), -s * 0.52);
      ctx.lineTo(s * ex, -s * 0.88);
      ctx.lineTo(s * (ex + 0.16), -s * 0.5);
      ctx.closePath();
      ctx.fillStyle = prop.color;
      ctx.fill();
      outline(ctx, 1.4);
    }
    ctx.strokeStyle = prop.color;
    ctx.lineWidth = Math.max(3, s * 0.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.95, s * 0.5, -s * 0.85, -s * 0.15);
    ctx.stroke();
    ctx.strokeStyle = prop.color2;
    ctx.lineWidth = Math.max(2, s * 0.09);
    for (const y of [0.05, 0.3, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.34, s * y);
      ctx.quadraticCurveTo(0, s * (y + 0.12), s * 0.34, s * y);
      ctx.stroke();
    }
    ctx.fillStyle = '#14202e';
    ctx.beginPath();
    ctx.arc(s * 0.26, -s * 0.34, s * 0.045, 0, Math.PI * 2);
    ctx.arc(s * 0.46, -s * 0.34, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#14202e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(s * 0.36, -s * 0.18, s * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
  bollard(ctx, prop, s) {
    ctx.fillStyle = prop.color;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.75);
    ctx.lineTo(-s * 0.3, -s * 0.35);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.72, 0, -s * 0.72);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.72, s * 0.3, -s * 0.35);
    ctx.lineTo(s * 0.3, s * 0.75);
    ctx.closePath();
    ctx.fill();
    applyPattern(ctx, prop, s * 0.6, s * 1.45);
    outline(ctx, 2);
    ctx.fillStyle = prop.color2;
    ctx.fillRect(-s * 0.3, -s * 0.28, s * 0.6, s * 0.2);
    ctx.fillStyle = '#2c3542';
    ctx.fillRect(-s * 0.52, s * 0.68, s * 1.04, s * 0.16);
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = Math.max(2.4, s * 0.1);
    ctx.beginPath();
    ctx.moveTo(s * 0.3, -s * 0.1);
    ctx.quadraticCurveTo(s * 0.85, s * 0.25, s * 1.0, s * 0.75);
    ctx.stroke();
  },
};

// Draw one prop at panel coordinates. `glow` is the high-tide lantern light;
// `dim` is the submerged dock row seen through flood water.
export function drawProp(ctx, prop, panelW, panelH, harbor, options = {}) {
  const painter = PAINTERS[prop.kind];
  if (!painter) return;
  const x = prop.x * panelW;
  const y = prop.y * panelH;
  const size = prop.size * panelW;
  ctx.save();
  ctx.translate(x, y);
  if (prop.flip) ctx.scale(-1, 1);
  if (options.dim) ctx.globalAlpha = 0.45;
  painter(ctx, prop, size, harbor, options.glow);
  ctx.restore();
}
