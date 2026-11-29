// Tumbleworks — Gravity Yard: what the player builds with.
// One job: turn a tool click into bodies (balls, crates, planks, wheels,
// springs, ropes) and track the three goals the yard offers.

import { CHASM, FLAG_Y, GROUND_Y, MATERIALS, SHELF, WORLD_H } from './config.js';
import { addBody, makeConstraint, makeParticle, removeBody } from './engine.js';
import { rng } from './random.js';

function invMassFor(material, area) {
  const density = MATERIALS[material].density;
  return 1 / Math.max(1, area * density * 0.004);
}

function corners(cx, cy, hw, hh, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [
    [-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh],
  ].map(([lx, ly]) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  }));
}

function rigidBox(world, cx, cy, w, h, angle, material) {
  const pts = corners(cx, cy, w / 2, h / 2, angle);
  const mass = invMassFor(material, w * h);
  const ps = pts.map((pt) => makeParticle(pt.x, pt.y, 7, mass));
  // Mid-edge feet: a box resting on two round corners alone is a table on
  // ball bearings, so long edges get a middle foot that also collides. A
  // foot is only added where its neighbours cannot touch it: a foot closer
  // than the two radii would be shoved apart by its own collision and snap
  // the short rods at once (a plank's 16 px edge is too short for feet).
  const edgeLen = (i, j) => Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y);
  const cs = [];
  const edge = (i, j) => cs.push(makeConstraint(ps[i], ps[j], 'rod', 1, 0.5));
  edge(0, 1); edge(1, 2); edge(2, 3); edge(3, 0);
  cs.push(makeConstraint(ps[0], ps[2], 'rod', 1, 0.5));
  cs.push(makeConstraint(ps[1], ps[3], 'rod', 1, 0.5));
  const feet = [[0, 1], [1, 2], [2, 3], [3, 0]];
  for (const [i, j] of feet) {
    if (edgeLen(i, j) < 30) continue;
    const foot = makeParticle((pts[i].x + pts[j].x) / 2, (pts[i].y + pts[j].y) / 2, 5, mass);
    const fi = ps.length;
    ps.push(foot);
    cs.push(makeConstraint(ps[fi], ps[i], 'rod', 1, 0.5));
    cs.push(makeConstraint(ps[fi], ps[j], 'rod', 1, 0.5));
  }
  return addBody(world, { kind: material === 'wood' ? 'plank' : 'box', material, particles: ps, constraints: cs, w, h });
}

export function spawnBall(world, x, y, r = 20, material = 'rubber') {
  const p = makeParticle(x, y, r, invMassFor(material, Math.PI * r * r));
  return addBody(world, { kind: 'ball', material, particles: [p], constraints: [], r });
}

export function spawnBox(world, x, y, size = 46, material = 'stone', angle = null) {
  return rigidBox(world, x, y, size, size, angle ?? (rng.next() - 0.5) * 0.12, material);
}

export function spawnPlank(world, x, y, angle = 0, len = 150) {
  return rigidBox(world, x, y, len, 16, angle, 'wood');
}

export function spawnWheel(world, x, y, r = 26) {
  // Every particle carries the same weight: a near-massless rim gets torn
  // off its hub the moment the ramp's friction holds it back.
  const center = makeParticle(x, y, 6, 0.1);
  const rim = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rim.push(makeParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, 6, 0.1));
  }
  const cs = [];
  for (let i = 0; i < 8; i++) {
    cs.push(makeConstraint(rim[i], rim[(i + 1) % 8], 'rod', 1, 0.4));
    cs.push(makeConstraint(center, rim[i], 'rod', 1, 0.4));
  }
  return addBody(world, { kind: 'wheel', material: 'metal', particles: [center, ...rim], constraints: cs, r });
}

export function spawnSpring(world, ax, ay, bx, by) {
  const a = makeParticle(ax, ay, 5, 1 / 6);
  const b = makeParticle(bx, by, 5, 1 / 6);
  const c = makeConstraint(a, b, 'spring', 0.9, 2.5);
  return addBody(world, { kind: 'spring', material: 'metal', particles: [a, b], constraints: [c] });
}

export function spawnRope(world, ax, ay, bx, by) {
  const segs = 6;
  const ps = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    ps.push(makeParticle(ax + (bx - ax) * t, ay + (by - ay) * t, 4, 1 / 4));
  }
  const cs = [];
  for (let i = 0; i < segs; i++) cs.push(makeConstraint(ps[i], ps[i + 1], 'rope', 1, Infinity));
  return addBody(world, { kind: 'rope', material: 'rope', particles: ps, constraints: cs });
}

export function nearestParticle(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const body = world.bodies[i];
    for (const p of body.particles) {
      if (Math.hypot(p.x - x, p.y - y) < p.r + 14) return body;
    }
  }
  return null;
}

export function eraseAt(world, x, y) {
  const body = bodyAt(world, x, y);
  if (body) removeBody(world, body);
  return body;
}

export function clearWorld(world) {
  for (const body of [...world.bodies]) removeBody(world, body);
  world.dust.length = 0;
  world.score = 0;
  world.goalsDone = {};
}

/**
 * The three goals, checked once a second from the game loop. Each pays 100
 * points the first time it completes, and names what happened for the HUD.
 */
export function checkGoals(world) {
  const done = [];
  const mark = (id, text) => {
    if (!world.goalsDone[id]) {
      world.goalsDone[id] = true;
      world.score += 100;
      done.push(text);
    }
  };
  // Bridge: a ball at rest on the far cliff (right of the chasm).
  for (const body of world.bodies) {
    if (body.kind !== 'ball') continue;
    const p = body.particles[0];
    const speed = Math.hypot(p.x - p.px, p.y - p.py);
    if (p.x > CHASM.x1 + 30 && p.y > GROUND_Y - 60 && speed < 0.6) {
      mark('bridge', 'Bridge crossed! +100');
    }
    if (p.x > SHELF.x0 && p.x < SHELF.x1 && Math.abs(p.y - (SHELF.y - p.r)) < 4 && speed < 0.6) {
      mark('bridge', 'Ball parked on the shelf! +100');
    }
  }
  // Sky: any part above the flag line.
  for (const p of world.particles) {
    if (p.y < FLAG_Y) { mark('sky', 'Touched the sky! +100'); break; }
  }
  // Topple: the tower's crown (tagged by presets) has fallen off its perch.
  const crown = world.bodies.find((b) => b.tag === 'crown');
  if (crown) {
    const p = crown.particles[0];
    if (p.y > 520 || Math.abs(p.x - crown.homeX) > 160) mark('topple', 'Tower toppled! +100');
  }
  void WORLD_H;
  return done;
}
