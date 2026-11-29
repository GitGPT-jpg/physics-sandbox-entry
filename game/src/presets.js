// Tumbleworks — Gravity Yard: the ready-made scenes.
// One job: build the yard's demo structures (tower, bridge, jump car,
// wrecking ball) so the player — and the screenshots — start from something
// built. The tower stands under the crane on the right cliff; the bridge
// spans the chasm in the middle; the jump ramp sits on the left.

import { CHASM, GROUND_Y, SHELF } from './config.js';
import { makeConstraint } from './engine.js';
import { spawnBall, spawnBox, spawnPlank, spawnRope, spawnWheel } from './world.js';

/** A pyramid tower of crates and planks on the right cliff, crowned by a ball. */
export function buildTower(world) {
  // A squat pyramid: every layer's support is wider than the layer above
  // it, and the crown sits straight on the top crate — a long plank balanced
  // on one narrow crate is a seesaw, and the crown rolls off it at once.
  // Layers are spawned just touching, so nothing starts overlapped and the
  // stack settles instead of kicking itself apart.
  const baseY = GROUND_Y;
  const cx = 950;
  spawnBox(world, cx - 55, baseY - 30, 46, 'stone', 0);
  spawnBox(world, cx + 55, baseY - 30, 46, 'stone', 0);
  spawnBox(world, cx, baseY - 30, 46, 'stone', 0);
  spawnPlank(world, cx, baseY - 69, 0, 150);
  spawnBox(world, cx - 25, baseY - 105, 42, 'wood', 0);
  spawnBox(world, cx + 25, baseY - 105, 42, 'wood', 0);
  spawnPlank(world, cx, baseY - 142, 0, 110);
  spawnBox(world, cx, baseY - 177, 40, 'metal', 0);
  const crown = spawnBall(world, cx, baseY - 214, 17, 'glass');
  crown.tag = 'crown';
  crown.homeX = cx;
  return crown;
}

/**
 * Planks laid across the chasm, their outer ends nailed to the cliffs so the
 * span holds while a ball rolls over it.
 */
export function buildBridge(world) {
  const y = GROUND_Y - 16;
  const left = spawnPlank(world, 540, y - 4, 0.05, 130);
  const mid = spawnPlank(world, 640, y - 2, -0.03, 150);
  const right = spawnPlank(world, 720, y - 6, 0.08, 110);
  // Nail the outer ends down: the left plank's left foot, the right one's right foot.
  left.particles[3].invMass = 0;
  right.particles[1].invMass = 0;
  void mid;
  // A ball waiting on the left cliff, ready to roll across.
  const ball = spawnBall(world, 470, GROUND_Y - 60, 19, 'rubber');
  const p = ball.particles[0];
  p.px = p.x - 2.4; // rolling start toward the bridge
  return ball;
}

/** Give every particle of a body the same starting velocity. */
function kick(body, vx, vy) {
  for (const p of body.particles) {
    p.px = p.x - vx;
    p.py = p.y - vy;
  }
}

/**
 * A plank chassis on two wheels, launched off a ramp of stacked crates so it
 * flies over the chasm and lands on the far cliff.
 */
export function buildCar(world) {
  // The jump ramp: a plank rising to the right, its high end on two crates.
  // Its ends are placed just touching — the low end on the ground, the high
  // end on the top crate — so it neither floats nor starts embedded in the
  // crate, which would shove the ramp off its supports.
  spawnBox(world, 495, GROUND_Y - 30, 46, 'stone', 0);
  spawnBox(world, 495, GROUND_Y - 84, 46, 'wood', 0);
  const ramp = spawnPlank(world, 400, GROUND_Y - 69, -0.46, 241);
  ramp.particles[3].invMass = 0; // bolt the ramp's low end to the ground
  const car = spawnPlank(world, 319, GROUND_Y - 94, -0.46, 130);
  const w1 = spawnWheel(world, 292, GROUND_Y - 54, 24);
  const w2 = spawnWheel(world, 368, GROUND_Y - 91, 24);
  // Axles: pin each wheel hub to the chassis. They never snap.
  const chassis = car.particles;
  const axle1 = makeConstraint(chassis[3], w1.particles[0], 'rod', 1, Infinity);
  const axle2 = makeConstraint(chassis[2], w2.particles[0], 'rod', 1, Infinity);
  world.constraints.push(axle1, axle2);
  car.constraints.push(axle1, axle2);
  kick(car, 10, 0);
  kick(w1, 10, 0);
  kick(w2, 10, 0);
  void ramp;
  return car;
}

/** A crane arm on the right cliff with a wrecking ball on a rope. */
export function buildWrecker(world) {
  const armX = 1080;
  const armY = 180;
  // The crane mast: a pinned plank standing on the right cliff.
  const mast = spawnPlank(world, armX, GROUND_Y - 120, Math.PI / 2, 240);
  for (const p of mast.particles) p.invMass = 0;
  const jib = spawnPlank(world, armX - 110, armY + 10, 0.12, 260);
  for (const p of jib.particles) p.invMass = 0;
  // The ball hangs from the jib's tip on a rope, tied on with a link that
  // never snaps: the rope's last particle sits a ball-radius above its centre.
  // The rope is long enough that the ball hangs beside the tower's crown, so
  // a swing sweeps it through the tower.
  const tipX = armX - 225;
  const rope = spawnRope(world, tipX, armY + 14, tipX, armY + 226);
  rope.particles[0].invMass = 0; // tied to the jib
  const ball = spawnBall(world, tipX, armY + 260, 30, 'stone');
  const end = rope.particles[rope.particles.length - 1];
  const link = makeConstraint(end, ball.particles[0], 'rod', 1, Infinity);
  world.constraints.push(link);
  ball.constraints.push(link);
  return ball;
}

/** Give the wrecking ball a running start toward the tower. */
export function swingWrecker(world, ball) {
  kick(ball, -5, 0.5); // velocity toward the left, into the tower
}

/** The yard as a new player finds it: tower, wrecker, shelf and spare balls. */
export function buildYard(world) {
  buildTower(world);
  buildWrecker(world);
  spawnBall(world, 120, GROUND_Y - 90, 22, 'rubber');
  spawnBall(world, 480, GROUND_Y - 40, 16, 'rubber');
  spawnBall(world, 1140, SHELF.y - 18, 18, 'glass');
  spawnBox(world, 1140, SHELF.y - 31, 44, 'wood', 0);
  void CHASM;
}
