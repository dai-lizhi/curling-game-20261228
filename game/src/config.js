// Button & Broom — sheet geometry, teams and tuning, in one place.
export const W = 1280;
export const H = 720;

// The sheet, seen from above: hack on the left, house on the right.
export const SHEET = { x: 36, y: 104, w: 1004, h: 576 };
export const HACK = { x: 128, y: SHEET.y + SHEET.h / 2 };
export const HOUSE = { x: 872, y: SHEET.y + SHEET.h / 2 };
export const RINGS = [168, 124, 78, 34]; // outer, middle, inner, button radii
export const HOG_FAR_X = 668;            // a stone must cross this line to stay
export const HOG_NEAR_X = 250;
export const BACK_X = HOUSE.x + RINGS[0] + 26;
export const STONE_R = 21;

export const ENDS = 4;
export const STONES_PER_END = 6; // per team, thrown alternately

export const TEAMS = [
  { id: 0, name: 'RUBY', skip: 'You', main: '#c81e3a', dark: '#7d1024', light: '#ff7a8c', ink: '#ffd9de' },
  { id: 1, name: 'SAPPHIRE', skip: 'Captain Frost', main: '#1d5fd1', dark: '#103a82', light: '#7db4ff', ink: '#d8e9ff' },
];

// Physics tuning: pixels and seconds. A full-weight draw reaches the house.
export const ICE = {
  friction: 108,       // px/s^2 of plain sliding friction
  sweptFriction: 58,   // while the brooms are working
  curl: 30,            // lateral px/s^2 at full turn, grows as the stone slows
  sweptCurl: 0.32,     // sweeping straightens the line to this share
  restitution: 0.92,   // stone-on-stone bounce
  stopSpeed: 4,
  minWeight: 255,      // release speed at the softest charge (a short guard)
  maxWeight: 600,      // release speed at a full charge (a heavy take-out)
};
