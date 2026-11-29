// Tumbleworks — Gravity Yard: boot, game loop and HUD wiring.
// One job: start the world, step it every frame, and keep the toolbar,
// goals panel and scoreboard in step with it.

import { chime, enableAudio, pop, snap } from './audio.js';
import { GOALS, STEP, TOOLS } from './config.js';
import { makeWorld, stepDust, stepPhysics } from './engine.js';
import { bindInput, makeUiState } from './input.js';
import { buildYard } from './presets.js';
import { render } from './render.js';
import { runShot } from './shots.js';
import { checkGoals, clearWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = makeWorld();
const ui = makeUiState();

const scoreEl = document.getElementById('score');
const goalsEl = document.getElementById('goals');
const toastEl = document.getElementById('toast');
const toolButtons = [...document.querySelectorAll('[data-tool]')];
const gravityEl = document.getElementById('gravity');
const pauseBtn = document.getElementById('pause-btn');

let toastTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function renderGoals() {
  goalsEl.innerHTML = GOALS.map((g) => {
    const done = world.goalsDone[g.id];
    return `<li class="${done ? 'done' : ''}"><span class="tick">${done ? '✓' : '○'}</span>
      <div><strong>${g.title}</strong><small>${g.text}</small></div></li>`;
  }).join('');
}

function setTool(id) {
  ui.tool = id;
  for (const btn of toolButtons) btn.classList.toggle('active', btn.dataset.tool === id);
  const tool = TOOLS.find((t) => t.id === id);
  document.getElementById('tool-hint').textContent = tool ? tool.hint : '';
}

function resetYard() {
  clearWorld(world);
  buildYard(world);
  renderGoals();
  scoreEl.textContent = '0';
}

for (const btn of toolButtons) {
  btn.addEventListener('click', () => { enableAudio(); setTool(btn.dataset.tool); });
}
document.getElementById('clear-btn').addEventListener('click', () => {
  clearWorld(world);
  renderGoals();
  scoreEl.textContent = '0';
  toast('Yard cleared — build something new');
});
document.getElementById('reset-btn').addEventListener('click', () => { resetYard(); toast('Fresh yard, tower and wrecker rebuilt'); });
document.getElementById('tower-btn').addEventListener('click', () => { enableAudio(); import('./presets.js').then((m) => { m.buildTower(world); pop(); }); });
document.getElementById('bridge-btn').addEventListener('click', () => { enableAudio(); import('./presets.js').then((m) => { m.buildBridge(world); pop(); }); });
document.getElementById('car-btn').addEventListener('click', () => { enableAudio(); import('./presets.js').then((m) => { m.buildCar(world); pop(); }); });
pauseBtn.addEventListener('click', togglePause);
gravityEl.addEventListener('input', () => {
  world.gravity = 1500 * Number(gravityEl.value);
  document.getElementById('gravity-val').textContent = `${gravityEl.value}×`;
});

function togglePause() {
  world.paused = !world.paused;
  pauseBtn.textContent = world.paused ? '▶ Resume' : '⏸ Pause';
}

bindInput(canvas, world, ui, {
  onTool: (id) => setTool(id),
  onPause: togglePause,
  onClear: () => document.getElementById('clear-btn').click(),
  onReset: resetYard,
  onAction: enableAudio,
  onSpawn: pop,
  onErase: pop,
  onBlast: () => {},
});

// ---- screenshot scenes: ?shot=start|build|collapse|flight&seed=7 ----
// The scene runs synchronously before the first paint, so a headless
// screenshot always catches the finished frame.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  document.body.classList.add('shot');
  const ok = runShot(world, shot, Number(params.get('seed') ?? 7));
  if (!ok) document.getElementById('tool-hint').textContent = `Unknown shot: ${shot}`;
  renderGoals();
  scoreEl.textContent = String(world.score);
  render(ctx, world, ui);
} else {
  // ---- live game ----
  resetYard();
  setTool('grab');
  let last = performance.now();
  let goalClock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!world.paused) {
      stepPhysics(world, STEP);
      stepDust(world, dt);
      // Drain the event queue into dust, sound and toasts.
      for (const e of world.events) {
        if (e.type === 'break') {
          snap();
          for (let i = 0; i < 8; i++) {
            world.dust.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, life: 0.6, size: 3 });
          }
        }
      }
      world.events.length = 0;
      goalClock += dt;
      if (goalClock > 1) {
        goalClock = 0;
        for (const msg of checkGoals(world)) { toast(msg); chime(); }
        scoreEl.textContent = String(world.score);
        renderGoals();
      }
      if (ui.flash) {
        ui.flash.life -= dt * 2;
        if (ui.flash.life <= 0) ui.flash = null;
      }
    }
    render(ctx, world, ui);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
