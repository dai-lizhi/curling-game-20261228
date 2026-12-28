// Staged scenes for screenshots (?shot=play|aim|score|title&seed=7): real
// game state, frozen mid-moment, so the pictures are renders of this code.
import { HOUSE, HACK } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.thrown = true; s.touched = true; s.angle = angle;
  return s;
}
function trailAlong(points) {
  const trail = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const steps = 14;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      trail.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        a: Math.atan2(b.y - a.y, b.x - a.x),
        life: 0.35 + 0.65 * ((i + t) / (points.length - 1)),
      });
    }
  }
  return trail;
}
function houseStones() {
  return [
    placed(0, HOUSE.x - 18, HOUSE.y - 24, 0.4),   // ruby on the button's shoulder
    placed(1, HOUSE.x + 58, HOUSE.y + 34, 2.1),   // sapphire in the 8-foot
    placed(0, HOUSE.x - 96, HOUSE.y + 62, 1.2),
    placed(1, HOUSE.x + 118, HOUSE.y - 70, -0.7),
    placed(1, HOUSE.x - 190, HOUSE.y - 38, 0.9),  // sapphire guard
    placed(0, HOUSE.x - 232, HOUSE.y + 84, 2.8),  // ruby guard
  ];
}

export function stageShot(state, name) {
  state.frozen = true;
  state.mode = 'ai';
  state.difficulty = 1;
  state.end = 3;
  state.hammer = 0;
  state.score = [4, 3];
  state.endScores = [[2, 2, null, null], [0, 3, null, null]];
  state.stonesLeft = [2, 2];
  state.turn = 0;
  state.message = '“Sweep it home!”';
  state.particles = [];
  state.counting = [];

  if (name === 'title') {
    state.screen = 'title';
    state.menuIndex = 0;
    state.stones = houseStones();
    state.brushTrail = trailAlong([{ x: 430, y: 470 }, { x: 590, y: 440 }, { x: 730, y: 420 }]);
    return;
  }
  if (name === 'aim') {
    state.screen = 'aim';
    state.stones = houseStones();
    state.aimAngle = -0.045;
    state.turnCurl = 0.65;
    state.charge = 0.46;
    state.message = 'Draw around the guard — mind the curl.';
    state.brushTrail = trailAlong([{ x: 470, y: 300 }, { x: 610, y: 322 }, { x: 720, y: 348 }]);
    return;
  }
  if (name === 'score') {
    state.screen = 'endScore';
    state.stones = houseStones();
    state.counting = [state.stones[0]];
    state.banner = { title: 'RUBY SCORES 1', sub: 'End 3 · Ruby 5 — 3 Sapphire · Sapphire takes the hammer' };
    state.score = [5, 3];
    state.endScores = [[2, 2, 1, null], [0, 3, 0, null]];
    state.stonesLeft = [0, 0];
    state.brushTrail = trailAlong([{ x: 520, y: 430 }, { x: 680, y: 405 }, { x: 800, y: 392 }]);
    return;
  }
  // play (the cover): a ruby stone sliding home, brooms down, trail behind it.
  state.screen = 'slide';
  state.stones = houseStones();
  const moving = placed(0, 512, 468, 1.1);
  moving.vx = 215; moving.vy = -26; moving.spin = 0.65;
  state.stones.push(moving);
  state.activeStone = moving;
  state.sweeping = true;
  state.charge = 0.52;
  state.turnCurl = 0.65;
  state.stonesLeft = [1, 2];
  state.brushTrail = trailAlong([
    { x: HACK.x + 30, y: HACK.y + 58 }, { x: 330, y: 486 },
    { x: 380, y: 486 }, { x: 492, y: 470 },
  ]);
  state.particles = [
    { x: 552, y: 438, r: 2.6, life: 0.9 }, { x: 564, y: 478, r: 2.1, life: 0.7 },
    { x: 538, y: 428, r: 1.8, life: 0.8 }, { x: 578, y: 458, r: 1.6, life: 0.6 },
  ];
}
