// Captain Frost, the Sapphire skip: reads the house, then calls a draw, a
// guard, a freeze or a take-out, with aim error that shrinks on hard mode.
import { HOUSE, HACK, RINGS, ICE } from './config.js';
import { inHouse, distToButton } from './physics.js';
import { clamp } from './rng.js';

// Speed that stops a stone after travelling `d` pixels on plain ice.
const weightFor = (d) => Math.sqrt(2 * ICE.friction * Math.max(d, 10));

export function planShot(state, rng) {
  const me = state.turn;
  const live = state.stones.filter((s) => s.live);
  const mine = live.filter((s) => s.team === me && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = live.filter((s) => s.team !== me && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  const stonesLeft = state.stonesLeft[me];
  const lastStone = stonesLeft === 1;
  const err = state.difficulty === 2 ? 0.35 : state.difficulty === 1 ? 0.65 : 1.0;
  const jitter = (amt) => (rng() * 2 - 1) * amt * err;

  let kind = 'draw';
  let target = { x: HOUSE.x + jitter(26), y: HOUSE.y + jitter(26) };
  let arriveSpeed = 0;

  if (theirs.length && (!mine.length || distToButton(theirs[0]) < distToButton(mine[0]))) {
    const shot = theirs[0];
    const guardInWay = live.some((s) => s.team !== me && !inHouse(s)
      && s.x > HOUSE.x - RINGS[0] - 90 && s.x < shot.x - 30 && Math.abs(s.y - shot.y) < 34);
    if (!guardInWay && (lastStone || rng() < 0.72)) {
      kind = 'takeout';
      target = { x: shot.x, y: shot.y };
      arriveSpeed = 150 + rng() * 90; // hit weight: arrive still moving
    } else if (rng() < 0.5) {
      kind = 'freeze';
      target = { x: shot.x - 46, y: shot.y + jitter(10) };
    }
  } else if (mine.length && !lastStone && rng() < 0.45) {
    kind = 'guard';
    const best = mine[0];
    target = { x: HOUSE.x - RINGS[0] - 58 + jitter(16), y: best.y + jitter(18) };
  } else if (mine.length && lastStone && distToButton(mine[0]) < 40) {
    kind = 'draw';
    target = { x: HOUSE.x + 52, y: HOUSE.y + jitter(40) }; // sit second, safe
  }

  // Aim a little wide of the target and let the turn curl the stone back.
  const turn = rng() < 0.5 ? -1 : 1;
  const travel = Math.hypot(target.x - HACK.x, target.y - HACK.y);
  const curlDrift = 46 * turn;
  const aimY = target.y - curlDrift;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x) + jitter(0.006);
  const speed = clamp(
    Math.sqrt(weightFor(travel) ** 2 + arriveSpeed ** 2) * (1 + jitter(0.035)),
    ICE.minWeight, ICE.maxWeight);
  return { kind, angle, speed, turn: turn * (0.55 + rng() * 0.4), target };
}

export const SHOT_CALLS = {
  draw: '“Draw to the button!”',
  guard: '“Guard the house!”',
  freeze: '“Freeze onto it!”',
  takeout: '“Take it out!”',
};
