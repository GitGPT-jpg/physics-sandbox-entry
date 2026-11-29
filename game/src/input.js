// Tumbleworks — Gravity Yard: mouse and keyboard.
// One job: turn pointer and key events into tool actions on the world, and
// keep the grab spring and the placement ghost in step with the cursor.

import { TOOLS } from './config.js';
import { blast, makeConstraint } from './engine.js';
import { eraseAt, nearestParticle, spawnBall, spawnBox, spawnPlank, spawnRope, spawnSpring, spawnWheel } from './world.js';

export function makeUiState() {
  return {
    tool: 'grab',
    mouse: null,
    grabbed: null,
    grabLink: null,
    dragStart: null,
    ghost: null,
    flash: null,
  };
}

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

/** A grab holds a particle to the cursor with a soft spring constraint. */
function startGrab(world, ui, x, y) {
  const p = nearestParticle(world, x, y, 46);
  if (!p) return;
  ui.grabbed = p;
  const anchor = { x, y, px: x, py: y, r: 2, invMass: 0 };
  ui.grabLink = makeConstraint(anchor, p, 'spring', 0.9, Infinity);
  ui.grabLink.anchor = anchor;
  world.constraints.push(ui.grabLink);
}

function endGrab(world, ui) {
  if (ui.grabLink) {
    world.constraints = world.constraints.filter((c) => c !== ui.grabLink);
    ui.grabLink = null;
  }
  ui.grabbed = null;
}

function placeAt(world, ui, x, y, angle) {
  switch (ui.tool) {
    case 'ball': return spawnBall(world, x, y, 20, 'rubber');
    case 'box': return spawnBox(world, x, y, 46, 'stone');
    case 'plank': return spawnPlank(world, x, y, angle ?? 0, 150);
    case 'wheel': return spawnWheel(world, x, y, 26);
    default: return null;
  }
}

export function bindInput(canvas, world, ui, hooks) {
  const moveGrab = (x, y) => {
    if (ui.grabLink) {
      ui.grabLink.anchor.x = x;
      ui.grabLink.anchor.y = y;
      ui.grabLink.anchor.px = x;
      ui.grabLink.anchor.py = y;
    }
  };

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    const { x, y } = canvasPos(canvas, event);
    ui.mouse = { x, y };
    hooks.onAction?.();
    if (ui.tool === 'grab') { startGrab(world, ui, x, y); return; }
    if (ui.tool === 'blast') {
      blast(world, x, y, 170, 26);
      ui.flash = { x, y, radius: 170, life: 1 };
      hooks.onBlast?.();
      return;
    }
    if (ui.tool === 'erase') { eraseAt(world, x, y); hooks.onErase?.(); return; }
    if (ui.tool === 'pin') {
      const p = nearestParticle(world, x, y, 40);
      if (p) p.invMass = p.invMass === 0 ? 1 / 8 : 0;
      return;
    }
    if (ui.tool === 'spring' || ui.tool === 'rope' || ui.tool === 'plank') {
      ui.dragStart = { x, y };
      return;
    }
    placeAt(world, ui, x, y, 0);
    hooks.onSpawn?.();
  });

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = canvasPos(canvas, event);
    ui.mouse = { x, y };
    moveGrab(x, y);
    // Ghost preview for the placement tools.
    if (ui.tool === 'ball') ui.ghost = { kind: 'ball', x, y, r: 20 };
    else if (ui.tool === 'wheel') ui.ghost = { kind: 'wheel', x, y, r: 26 };
    else if (ui.tool === 'box') ui.ghost = { kind: 'box', x, y, w: 46, h: 46 };
    else if (ui.tool === 'plank' && ui.dragStart) {
      const angle = Math.atan2(y - ui.dragStart.y, x - ui.dragStart.x);
      const len = Math.hypot(x - ui.dragStart.x, y - ui.dragStart.y);
      ui.ghost = { kind: 'plank', x: (x + ui.dragStart.x) / 2, y: (y + ui.dragStart.y) / 2, w: Math.max(40, Math.min(260, len)), h: 16, angle };
    } else if ((ui.tool === 'spring' || ui.tool === 'rope') && ui.dragStart) {
      ui.ghost = { kind: 'line', x0: ui.dragStart.x, y0: ui.dragStart.y, x, y };
    } else ui.ghost = null;
  });

  canvas.addEventListener('pointerup', (event) => {
    const { x, y } = canvasPos(canvas, event);
    if (ui.dragStart) {
      const { x: x0, y: y0 } = ui.dragStart;
      if (ui.tool === 'plank') {
        const angle = Math.atan2(y - y0, x - x0);
        const len = Math.max(40, Math.min(260, Math.hypot(x - x0, y - y0)));
        spawnPlank(world, (x + x0) / 2, (y + y0) / 2, angle, len);
      } else if (ui.tool === 'spring') {
        if (Math.hypot(x - x0, y - y0) > 20) spawnSpring(world, x0, y0, x, y);
      } else if (ui.tool === 'rope') {
        if (Math.hypot(x - x0, y - y0) > 20) spawnRope(world, x0, y0, x, y);
      }
      hooks.onSpawn?.();
      ui.dragStart = null;
      ui.ghost = null;
    }
    endGrab(world, ui);
  });

  canvas.addEventListener('pointerleave', () => {
    ui.mouse = null;
    ui.ghost = null;
    endGrab(world, ui);
  });

  window.addEventListener('keydown', (event) => {
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) { hooks.onTool?.(tool.id); return; }
    if (event.code === 'Space') { event.preventDefault(); hooks.onPause?.(); }
    if (event.key === 'c' || event.key === 'C') hooks.onClear?.();
    if (event.key === 'r' || event.key === 'R') hooks.onReset?.();
  });
}
