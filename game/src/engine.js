// Tumbleworks — Gravity Yard: the verlet physics engine.
// One job: move particles, solve constraints, collide, and report what broke.
// Bodies are just groups of particles joined by constraints; rendering and
// spawning live elsewhere, so this file never touches the canvas or the DOM.

import { CHASM, DAMPING, FLOOR, GRAVITY, ITERATIONS, PIT_Y, SHELF, SUBSTEPS, WORLD_H, WORLD_W } from './config.js';

let nextParticleId = 1;
let nextBodyId = 1;

export function makeParticle(x, y, radius, invMass) {
  return { id: nextParticleId++, x, y, px: x, py: y, r: radius, invMass };
}

export function makeConstraint(a, b, kind, stiff, maxStrain) {
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  return { a, b, kind, rest, stiff, maxStrain: maxStrain ?? Infinity, alive: true, strain: 0 };
}

export function makeWorld() {
  return {
    particles: [],
    constraints: [],
    bodies: [],
    dust: [],
    events: [],
    gravity: GRAVITY,
    time: 0,
    paused: false,
    score: 0,
    goalsDone: {},
  };
}

export function addBody(world, body) {
  body.id = nextBodyId++;
  body.maxStrain = 0;
  world.bodies.push(body);
  for (const p of body.particles) {
    p.ownerKind = body.kind; // lets collisions treat rollers differently
    world.particles.push(p);
  }
  for (const c of body.constraints) world.constraints.push(c);
  return body;
}

export function removeBody(world, body) {
  const dead = new Set(body.particles);
  world.particles = world.particles.filter((p) => !dead.has(p));
  world.constraints = world.constraints.filter((c) => !dead.has(c.a) && !dead.has(c.b));
  world.bodies = world.bodies.filter((b) => b !== body);
}

function integrate(world, dt) {
  const g = world.gravity * dt * dt;
  for (const p of world.particles) {
    if (p.invMass === 0) continue;
    const vx = (p.x - p.px) * DAMPING;
    const vy = (p.y - p.py) * DAMPING;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + g;
  }
}

function solveConstraint(c) {
  if (!c.alive) return;
  const { a, b } = c;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const strain = Math.abs(dist - c.rest) / c.rest;
  c.strain = strain;
  if (c.kind === 'rope' && dist <= c.rest) return; // ropes only pull, never push
  if (strain > c.maxStrain) {
    c.alive = false;
    return;
  }
  const diff = (dist - c.rest) / dist;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const k = c.kind === 'spring' ? c.stiff * 0.25 : c.stiff;
  const offX = dx * diff * k;
  const offY = dy * diff * k;
  a.x += offX * (a.invMass / w);
  a.y += offY * (a.invMass / w);
  b.x -= offX * (b.invMass / w);
  b.y -= offY * (b.invMass / w);
}

function collideTerrain(p) {
  // Floor segments (the chasm's pit floor is one of them).
  for (const f of FLOOR) {
    if (p.x >= f.x0 && p.x <= f.x1 && p.y + p.r > f.y) {
      p.y = f.y - p.r;
      if (p.y - p.py > 0) p.py = p.y; // kill the velocity into the floor
      // Ground friction: rollers keep rolling, boxes grip.
      const grip = (p.ownerKind === 'ball' || p.ownerKind === 'wheel') ? 0.02 : 0.25;
      p.px += (p.x - p.px) * grip;
    }
  }
  // The shelf on the right cliff.
  if (p.x >= SHELF.x0 && p.x <= SHELF.x1 && p.y + p.r > SHELF.y && p.y < SHELF.y + 30) {
    p.y = SHELF.y - p.r;
    if (p.y - p.py > 0) p.py = p.y;
    const grip = (p.ownerKind === 'ball' || p.ownerKind === 'wheel') ? 0.02 : 0.25;
    p.px += (p.x - p.px) * grip;
  }
  // Pit walls: keep falling parts inside the chasm until they hit its floor.
  if (p.y > 640 && p.y < PIT_Y) {
    if (p.x > CHASM.x0 - p.r && p.x < CHASM.x0 + 6) { p.x = CHASM.x0 - p.r; p.px = p.x; }
    if (p.x < CHASM.x1 + p.r && p.x > CHASM.x1 - 6) { p.x = CHASM.x1 + p.r; p.px = p.x; }
  }
  // Side walls and ceiling.
  if (p.x < p.r) { p.x = p.r; p.px = p.x; }
  if (p.x > WORLD_W - p.r) { p.x = WORLD_W - p.r; p.px = p.x; }
  if (p.y < p.r) { p.y = p.r; p.py = p.y; }
}

/**
 * Edge collision: a particle landing on a box or plank meets its flat sides,
 * not just its corner dots. Without this a plank's feet fall through the gaps
 * between the boxes' corner particles and the whole tower compresses into a
 * pile. Particles of the same body are skipped: they sit on its edges.
 */
function collideSegments(world) {
  for (const body of world.bodies) {
    if (body.kind !== 'box' && body.kind !== 'plank') continue;
    const c = body.particles.slice(0, 4);
    const cx = (c[0].x + c[2].x) / 2;
    const cy = (c[0].y + c[2].y) / 2;
    for (let e = 0; e < 4; e++) {
      const a = c[e];
      const b = c[(e + 1) % 4];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len2 = abx * abx + aby * aby || 0.0001;
      for (const p of world.particles) {
        if (p.invMass === 0) continue;
        if (body.particles.includes(p)) continue;
        let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
        t = Math.max(0, Math.min(1, t));
        const qx = a.x + abx * t;
        const qy = a.y + aby * t;
        let dx = p.x - qx;
        let dy = p.y - qy;
        let dist = Math.hypot(dx, dy);
        const min = p.r + 1;
        if (dist >= min) continue;
        if (dist < 0.0001) {
          // Dead centre on the edge: push away from the body's middle.
          dx = p.x - cx;
          dy = p.y - cy;
          dist = Math.hypot(dx, dy) || 1;
        }
        // Small corrections only: a big shove reads as velocity in verlet
        // and the rods then yank the whole body apart.
        const push = Math.min(1, min - dist) / dist;
        const pushX = dx * push;
        const pushY = dy * push;
        p.x += pushX;
        p.y += pushY;
        // Kill the velocity along the edge normal entirely: the push above
        // moves the position without the previous position, which reads as
        // velocity away from the surface — left alive, every contact adds
        // upward speed and the stack bounces itself apart.
        const nx = dx / dist;
        const ny = dy / dist;
        const vn = (p.x - p.px) * nx + (p.y - p.py) * ny;
        p.px += vn * nx;
        p.py += vn * ny;
        // Friction along the edge: without it a stack of smooth boxes has no
        // lateral grip, so any tilt slides the whole tower apart. Rollers
        // are exempt: damping a wheel's rim kills its roll and tears it off
        // its hub.
        if (p.ownerKind !== 'ball' && p.ownerKind !== 'wheel') {
          const tx = -ny;
          const ty = nx;
          const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
          p.px += vt * tx * 0.2;
          p.py += vt * ty * 0.2;
        }
      }
    }
  }
}

function collideParticles(particles) {
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const dist = Math.sqrt(d2);
      const overlap = (min - dist) / dist;
      const w = a.invMass + b.invMass;
      if (w === 0) continue;
      const pushX = dx * overlap;
      const pushY = dy * overlap;
      a.x -= pushX * (a.invMass / w);
      a.y -= pushY * (a.invMass / w);
      b.x += pushX * (b.invMass / w);
      b.y += pushY * (b.invMass / w);
      // Kill the relative velocity along the contact normal entirely, so a
      // part resting on another does not bank speed from the positional
      // push itself: the push moves the position without the previous one,
      // which reads as velocity away from the surface.
      const rvx = (b.x - b.px) - (a.x - a.px);
      const rvy = (b.y - b.py) - (a.y - a.py);
      const vn = (rvx * dx + rvy * dy) / dist;
      const nx = dx / dist;
      const ny = dy / dist;
      a.px -= vn * nx * (a.invMass / w);
      a.py -= vn * ny * (a.invMass / w);
      b.px += vn * nx * (b.invMass / w);
      b.py += vn * ny * (b.invMass / w);
    }
  }
}

/** One fixed step: integrate, solve, collide, and note breaks and hard hits. */
export function stepPhysics(world, dt) {
  const sub = dt / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    integrate(world, sub);
    for (let it = 0; it < ITERATIONS; it++) {
      for (const c of world.constraints) solveConstraint(c);
    }
    for (const p of world.particles) collideTerrain(p);
    collideParticles(world.particles);
    collideSegments(world);
  }
  // Report breaks and impacts once per step, for dust, sound and scoring.
  for (const c of world.constraints) {
    if (!c.alive && !c.reported) {
      c.reported = true;
      world.events.push({ type: 'break', x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2 });
    }
  }
  for (const body of world.bodies) {
    let worst = 0;
    for (const c of body.constraints) worst = Math.max(worst, c.alive ? c.strain : 0);
    body.maxStrain = worst;
  }
  world.time += dt;
}

/** A radial blast: shove every nearby particle away from (x, y). */
export function blast(world, x, y, radius, power) {
  for (const p of world.particles) {
    if (p.invMass === 0) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > radius) continue;
    const fall = 1 - dist / radius;
    const kick = power * fall;
    p.px -= (dx / dist) * kick;
    p.py -= (dy / dist) * kick;
    world.dust.push({ x: p.x, y: p.y, vx: (dx / dist) * 90 * fall, vy: (dy / dist) * 90 * fall - 40, life: 0.7, size: 3 + 4 * fall });
  }
  world.events.push({ type: 'blast', x, y, radius });
}

/** Dust motes drift, fade and die; called once per rendered frame. */
export function stepDust(world, dt) {
  for (const d of world.dust) {
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vy += 300 * dt;
    d.life -= dt;
  }
  world.dust = world.dust.filter((d) => d.life > 0);
  if (world.dust.length > 300) world.dust.splice(0, world.dust.length - 300);
}
