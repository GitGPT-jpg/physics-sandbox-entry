// Tumbleworks — Gravity Yard: the screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, so the frame is what a short game really looks like and
// the same seed always gives the same frame. No autopilot cheats: the scenes
// only build presets and let physics run.

import { SHELF, STEP } from './config.js';
import { stepPhysics } from './engine.js';
import { reseed } from './random.js';
import { buildBridge, buildCar, buildTower, buildWrecker, swingWrecker } from './presets.js';
import { clearWorld, spawnBall } from './world.js';

const SCENES = {
  // The yard as a player finds it: tower standing, wrecker swaying, balls in play.
  start: { steps: 60 * 7, setup(world) {
    buildTower(world);
    buildWrecker(world);
    spawnBall(world, 130, 300, 22, 'rubber');
    spawnBall(world, 470, 200, 16, 'rubber');
    spawnBall(world, 900, 150, 18, 'glass');
  } },
  // A ball rolls across the sagging plank bridge over the chasm.
  build: { steps: 60 * 4, setup(world) {
    buildBridge(world);
    spawnBall(world, 380, 420, 18, 'rubber');
    spawnBall(world, 1140, SHELF.y - 18, 20, 'glass');
  } },
  // The wrecking ball swings into the tower: crates mid-air, planks snapping.
  collapse: { steps: 60 * 5, setup(world) {
    buildTower(world);
    const ball = buildWrecker(world);
    swingWrecker(world, ball);
    spawnBall(world, 130, 300, 22, 'rubber');
    spawnBall(world, 480, 180, 16, 'rubber');
  } },
  // The plank car launches off its ramp and flies over the chasm.
  flight: { steps: 150, setup(world) {
    buildTower(world);
    buildCar(world);
    spawnBall(world, 150, 300, 20, 'rubber');
    spawnBall(world, 1150, 240, 18, 'glass');
  } },
};

/** Run one named scene synchronously; returns false for an unknown name. */
export function runShot(world, name, seed) {
  const scene = SCENES[name];
  if (!scene) return false;
  reseed(seed ?? 7);
  clearWorld(world);
  scene.setup(world);
  for (let i = 0; i < scene.steps; i++) stepPhysics(world, STEP);
  return true;
}

export const SHOT_NAMES = Object.keys(SCENES);
