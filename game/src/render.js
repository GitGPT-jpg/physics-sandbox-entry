// Tumbleworks — Gravity Yard: everything the eye sees.
// One job: draw the sky, terrain, bodies, ropes, dust and strain — the game
// never draws anywhere else, so a screenshot is always the real game.

import { CHASM, FLAG_Y, GROUND_Y, MATERIALS, PIT_Y, SHELF, WORLD_H, WORLD_W } from './config.js';
import { rng } from './random.js';

const clouds = [];
for (let i = 0; i < 7; i++) {
  clouds.push({ x: rng.range(0, WORLD_W), y: rng.range(40, 170), s: rng.range(0.7, 1.5) });
}
const hills = [];
for (let i = 0; i < 5; i++) {
  hills.push({ x: i * 320 + rng.range(-40, 40), r: rng.range(180, 300) });
}

function bodyColor(body) {
  const mat = MATERIALS[body.material];
  if (body.kind !== 'plank' && body.kind !== 'box') return mat;
  // Strain tints wood and crates toward red as their joints are loaded.
  const strain = Math.min(1, body.maxStrain / 0.3);
  if (strain < 0.05) return mat;
  const mix = (a, b, t) => Math.round(a + (b - a) * t);
  const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [r1, g1, b1] = parse(mat.fill);
  const [r2, g2, b2] = parse('#c22e1e');
  const c = [mix(r1, r2, strain), mix(g1, g2, strain), mix(b1, b2, strain)];
  return { ...mat, fill: `rgb(${c[0]},${c[1]},${c[2]})` };
}

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#7ec3ee');
  sky.addColorStop(0.55, '#bfe3f7');
  sky.addColorStop(1, '#fdeec9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 17 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 5, 36 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8fb8a0';
  for (const h of hills) {
    ctx.beginPath();
    ctx.arc(h.x, GROUND_Y + 40, h.r, Math.PI, 0);
    ctx.fill();
  }
}

function drawTerrain(ctx) {
  // Dirt body with a grassy top, and the chasm dropping to its pit floor.
  ctx.fillStyle = '#8a6a45';
  ctx.fillRect(0, GROUND_Y, CHASM.x0, WORLD_H - GROUND_Y);
  ctx.fillRect(CHASM.x1, GROUND_Y, WORLD_W - CHASM.x1, WORLD_H - GROUND_Y);
  ctx.fillStyle = '#5d4226';
  ctx.fillRect(CHASM.x0, GROUND_Y, CHASM.x1 - CHASM.x0, PIT_Y - GROUND_Y);
  ctx.fillStyle = '#6f9e57';
  ctx.fillRect(0, GROUND_Y, CHASM.x0, 12);
  ctx.fillRect(CHASM.x1, GROUND_Y, WORLD_W - CHASM.x1, 12);
  ctx.fillStyle = '#7fb069';
  ctx.fillRect(0, GROUND_Y, CHASM.x0, 5);
  ctx.fillRect(CHASM.x1, GROUND_Y, WORLD_W - CHASM.x1, 5);
  // Pit floor grass.
  ctx.fillStyle = '#6f9e57';
  ctx.fillRect(CHASM.x0, PIT_Y - 6, CHASM.x1 - CHASM.x0, 6);
  // The shelf on the right cliff, with a striped landing pad.
  ctx.fillStyle = '#7d7468';
  ctx.fillRect(SHELF.x0, SHELF.y, SHELF.x1 - SHELF.x0, 14);
  ctx.fillStyle = '#e8b93e';
  for (let x = SHELF.x0 + 6; x < SHELF.x1 - 10; x += 24) {
    ctx.fillRect(x, SHELF.y - 4, 12, 4);
  }
  // The flag line: build above it to score.
  ctx.strokeStyle = 'rgba(30,60,110,0.55)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLAG_Y);
  ctx.lineTo(WORLD_W, FLAG_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#1e3c6e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FLAG LINE — build above it', 980, FLAG_Y - 8);
}

function drawBody(ctx, body) {
  const mat = bodyColor(body);
  const ps = body.particles;
  ctx.lineWidth = 2;
  if (body.kind === 'ball') {
    const p = ps[0];
    ctx.fillStyle = mat.fill;
    ctx.strokeStyle = mat.edge;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (body.tag === 'crown') {
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath();
      ctx.moveTo(p.x - 10, p.y - p.r - 2);
      ctx.lineTo(p.x + 10, p.y - p.r - 2);
      ctx.lineTo(p.x, p.y - p.r - 16);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (body.kind === 'wheel') {
    const c = ps[0];
    ctx.fillStyle = mat.fill;
    ctx.strokeStyle = mat.edge;
    ctx.beginPath();
    ctx.arc(c.x, c.y, body.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = mat.grain;
    ctx.lineWidth = 3;
    for (let i = 1; i < ps.length; i++) {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(ps[i].x, ps[i].y);
      ctx.stroke();
    }
    ctx.fillStyle = '#3d4a55';
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (body.kind === 'spring') {
    const [a, b] = ps;
    ctx.strokeStyle = mat.edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    const coils = 7;
    for (let i = 0; i <= coils * 2; i++) {
      const t = i / (coils * 2);
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;
      const nl = Math.hypot(nx, ny) || 1;
      const off = (i % 2 === 0 ? 0 : 9) * (i === 0 || i === coils * 2 ? 0 : 1);
      const x = px + (nx / nl) * off;
      const y = py + (ny / nl) * off;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    return;
  }
  if (body.kind === 'rope') {
    ctx.strokeStyle = mat.fill;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ps.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    return;
  }
  // Box / plank: polygon through the corner particles (the first four;
  // the rest are mid-edge feet), with grain and nails.
  const corners = ps.slice(0, 4);
  ctx.fillStyle = mat.fill;
  ctx.strokeStyle = mat.edge;
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = mat.grain;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  ctx.lineTo(corners[2].x, corners[2].y);
  ctx.moveTo(corners[1].x, corners[1].y);
  ctx.lineTo(corners[3].x, corners[3].y);
  ctx.stroke();
  ctx.fillStyle = mat.edge;
  for (const p of corners) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pinned parts wear a bolt.
  for (const p of ps) {
    if (p.invMass === 0) {
      ctx.fillStyle = '#2f3a44';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDust(ctx, world) {
  for (const d of world.dust) {
    ctx.globalAlpha = Math.max(0, d.life / 0.7) * 0.7;
    ctx.fillStyle = '#cbb98f';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Draw one frame of the world onto the canvas context. */
export function render(ctx, world, ui) {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawSky(ctx);
  drawTerrain(ctx);
  for (const body of world.bodies) drawBody(ctx, body);
  drawDust(ctx, world);
  // The grab spring from the cursor to the held part.
  if (ui.grabbed && ui.mouse) {
    ctx.strokeStyle = 'rgba(40,40,40,0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(ui.mouse.x, ui.mouse.y);
    ctx.lineTo(ui.grabbed.x, ui.grabbed.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Ghost preview of what the active tool would place.
  if (ui.ghost) {
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = '#1e3c6e';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    if (ui.ghost.kind === 'ball' || ui.ghost.kind === 'wheel') {
      ctx.beginPath();
      ctx.arc(ui.ghost.x, ui.ghost.y, ui.ghost.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ui.ghost.kind === 'plank' || ui.ghost.kind === 'box') {
      ctx.save();
      ctx.translate(ui.ghost.x, ui.ghost.y);
      ctx.rotate(ui.ghost.angle || 0);
      ctx.strokeRect(-ui.ghost.w / 2, -ui.ghost.h / 2, ui.ghost.w, ui.ghost.h);
      ctx.restore();
    } else if (ui.ghost.kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(ui.ghost.x0, ui.ghost.y0);
      ctx.lineTo(ui.ghost.x, ui.ghost.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  // Blast flash.
  if (ui.flash && ui.flash.life > 0) {
    ctx.globalAlpha = ui.flash.life * 0.5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(ui.flash.x, ui.flash.y, ui.flash.radius * (1 - ui.flash.life * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
