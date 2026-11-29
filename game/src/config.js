// Tumbleworks — Gravity Yard: shared constants, materials and tool definitions.
// One job: every number and name the rest of the game agrees on lives here.

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const GROUND_Y = 650;
export const PIT_Y = 712;
export const CHASM = { x0: 580, x1: 700 };
export const FLAG_Y = 270; // tower-height line for the "Touch the Sky" goal
export const GRAVITY = 1500; // px / s^2
export const STEP = 1 / 60;
export const SUBSTEPS = 3;
export const ITERATIONS = 10;
export const DAMPING = 0.999;
export const MAX_PARTICLES = 420;

// Floor segments the terrain collision reads: [x0, x1, y].
export const FLOOR = [
  { x0: -40, x1: CHASM.x0, y: GROUND_Y },
  { x0: CHASM.x1, x1: WORLD_W + 40, y: GROUND_Y },
  { x0: CHASM.x0, x1: CHASM.x1, y: PIT_Y },
];

// Raised shelf on the right cliff: the bridge goal's landing pad.
export const SHELF = { x0: 1020, x1: 1240, y: 470 };

export const MATERIALS = {
  wood: { fill: '#b07a45', edge: '#7d5527', grain: '#8a5c2e', density: 1.0, bounce: 0.15, label: 'Wood' },
  metal: { fill: '#9fb2bd', edge: '#5f7280', grain: '#7d94a3', density: 2.2, bounce: 0.25, label: 'Steel' },
  stone: { fill: '#a09d92', edge: '#6e6b62', grain: '#7f7c72', density: 3.0, bounce: 0.05, label: 'Stone' },
  rubber: { fill: '#d94f3d', edge: '#9c2f22', grain: '#f08370', density: 0.8, bounce: 0.65, label: 'Rubber' },
  rope: { fill: '#c9a86a', edge: '#8f7440', grain: '#a98d55', density: 0.4, bounce: 0.1, label: 'Rope' },
  glass: { fill: '#a8d8e8', edge: '#5f9db3', grain: '#d4eef7', density: 1.4, bounce: 0.3, label: 'Glass' },
};

export const TOOLS = [
  { id: 'grab', key: '1', label: 'Grab', hint: 'Drag parts around' },
  { id: 'ball', key: '2', label: 'Ball', hint: 'Drop a bouncy ball' },
  { id: 'box', key: '3', label: 'Box', hint: 'Drop a crate' },
  { id: 'plank', key: '4', label: 'Plank', hint: 'Place a beam (drag to aim)' },
  { id: 'wheel', key: '5', label: 'Wheel', hint: 'Drop a rolling wheel' },
  { id: 'spring', key: '6', label: 'Spring', hint: 'Drag between two points' },
  { id: 'rope', key: '7', label: 'Rope', hint: 'Drag to hang a rope' },
  { id: 'pin', key: '8', label: 'Pin', hint: 'Nail a part in place' },
  { id: 'blast', key: '9', label: 'Blast', hint: 'Click to explode' },
  { id: 'erase', key: '0', label: 'Erase', hint: 'Remove parts' },
];

export const GOALS = [
  { id: 'bridge', title: 'Bridge the Gap', text: 'Get a ball to rest on the far cliff' },
  { id: 'sky', title: 'Touch the Sky', text: 'Stack any part above the flag line' },
  { id: 'topple', title: 'Topple the Tower', text: 'Knock the crown off the tower' },
];
