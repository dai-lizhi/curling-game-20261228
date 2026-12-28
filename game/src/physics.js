// Stone physics: sliding friction, the curl of a turning stone, sweeping
// that straightens and lengthens the run, and elastic stone-on-stone hits.
import { SHEET, HOUSE, RINGS, HOG_FAR_X, BACK_X, STONE_R, ICE } from './config.js';
import { clamp } from './rng.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, live: true, thrown: false, touched: false, trail: [] };
}

export const speedOf = (s) => Math.hypot(s.vx, s.vy);
export const inHouse = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= RINGS[0] + STONE_R;
export const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);

// Advance every live stone by dt seconds. `sweeping` says the brooms are on
// the moving stone of `sweepTeam`. Returns impact events for sound and sparks.
export function stepStones(stones, dt, sweeping, sweepTeam) {
  const events = [];
  const sub = 4;
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.live) continue;
      const sp = speedOf(s);
      if (sp <= 0) continue;
      const swept = sweeping && s.team === sweepTeam && s.thrown && sp > 30;
      const fric = swept ? ICE.sweptFriction : ICE.friction;
      // Curl: a turning stone bends sideways, harder as it slows down.
      const bend = ICE.curl * s.spin * clamp(180 / Math.max(sp, 60), 0.45, 1.9)
        * (swept ? ICE.sweptCurl : 1);
      const px = -s.vy / sp, py = s.vx / sp; // left of travel
      s.vx += px * bend * h;
      s.vy += py * bend * h;
      const nsp = Math.max(0, sp - fric * h);
      if (nsp < ICE.stopSpeed && sp < 26) { s.vx = 0; s.vy = 0; }
      else { const f = nsp / sp; s.vx *= f; s.vy *= f; }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (swept) s.sweptNow = true;
    }
    // Collisions: equal masses, exchange the normal component with a little loss.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (!a.live || !b.live) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = STONE_R * 2;
        if (d === 0 || d >= min) continue;
        const nx = dx / d, ny = dy / d;
        const push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const imp = -(1 + ICE.restitution) * rel / 2;
          a.vx -= imp * nx; a.vy -= imp * ny;
          b.vx += imp * nx; b.vy += imp * ny;
          const spinKick = clamp(((b.vx - a.vx) * -ny + (b.vy - a.vy) * nx) / 220, -0.5, 0.5);
          a.spin = clamp(a.spin + spinKick, -1, 1);
          b.spin = clamp(b.spin - spinKick, -1, 1);
          a.touched = b.touched = true;
          events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, -rel / 320) });
        }
      }
    }
  }
  // Out of play: over the back line, off the sides, or short of the hog line.
  for (const s of stones) {
    if (!s.live) continue;
    if (s.x > BACK_X + STONE_R || s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6) {
      if (speedOf(s) > 0 || s.thrown) { s.live = false; s.vx = s.vy = 0; events.push({ type: 'out', stone: s }); }
    }
  }
  return events;
}

export function allStopped(stones) {
  return stones.every((s) => !s.live || speedOf(s) === 0);
}

// After a delivery rests: a stone that never crossed the far hog line and
// touched nothing is hogged and comes off.
export function removeHogged(stones) {
  const removed = [];
  for (const s of stones) {
    if (s.live && s.thrown && !s.touched && s.x + STONE_R < HOG_FAR_X) {
      s.live = false; removed.push(s);
    }
  }
  return removed;
}

// Score an end: only the team with the closest stone counts, one point for
// each of its stones nearer the button than the other team's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => s.live && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Free guard zone: before the sixth stone of the end, a guard in front of
// the house cannot be removed by the other team. We restore it instead.
export function guardSnapshot(stones, thrownCount) {
  if (thrownCount >= 5) return null;
  return stones.filter((s) => s.live && !inHouse(s) && s.x > HOG_FAR_X && s.x < HOUSE.x)
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
}
export function restoreGuards(snapshot, throwerTeam) {
  if (!snapshot) return [];
  const restored = [];
  for (const g of snapshot) {
    if (g.stone.team === throwerTeam) continue;
    if (!g.stone.live || Math.hypot(g.stone.x - g.x, g.stone.y - g.y) > 4) {
      g.stone.live = true; g.stone.x = g.x; g.stone.y = g.y; g.stone.vx = g.stone.vy = 0;
      restored.push(g.stone);
    }
  }
  return restored;
}
