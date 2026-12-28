// Button & Broom — match flow: ends, hammer, alternating deliveries, the
// AI skip, sweeping, scoring, and keyboard + mouse control.
import { W, H, HACK, HOUSE, TEAMS, ENDS, STONES_PER_END, ICE } from './config.js';
import { clamp, makeRng } from './rng.js';
import { makeStone, stepStones, allStopped, removeHogged, scoreEnd, speedOf, guardSnapshot, restoreGuards, distToButton, inHouse } from './physics.js';
import { planShot, SHOT_CALLS } from './ai.js';
import { sfx, setRumble, stopRumble, setMuted, isMuted } from './sounds.js';
import { drawBackdrop, drawSheet, drawBrushTrail, drawStone, drawSweepers, drawAimGuide, drawHud, drawSidePanel, drawParticles, drawTitle, drawBanner, drawGameOver } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || ((Math.random() * 1e9) | 0));

const state = {
  screen: 'title', menuIndex: 0, showHelp: false,
  mode: 'ai', difficulty: 1,
  stones: [], activeStone: null, counting: [],
  end: 1, hammer: 1, turn: 0,
  score: [0, 0], endScores: [Array(ENDS).fill(null), Array(ENDS).fill(null)],
  stonesLeft: [STONES_PER_END, STONES_PER_END], thrownCount: 0,
  aimAngle: 0, turnCurl: 0.65, charge: 0.46, chargeDir: 1, charging: false,
  sweeping: false, brushTrail: [], particles: [],
  message: 'Welcome to the Midnight Curling Club.',
  banner: null, timer: 0, paused: false, frozen: false,
  mouse: { x: HOUSE.x, y: HOUSE.y, down: false },
  keys: new Set(), aiPlan: null, guardSnap: null, sweepTick: 0,
};

function say(msg) {
  state.message = msg;
  statusEl.textContent = msg;
}

function newMatch(mode) {
  state.mode = mode;
  state.score = [0, 0];
  state.endScores = [Array(ENDS).fill(null), Array(ENDS).fill(null)];
  state.end = 1;
  state.hammer = rng() < 0.5 ? 0 : 1; // coin toss for the first hammer
  startEnd();
  say(`${TEAMS[state.hammer].name} won the toss and holds the hammer. ${TEAMS[state.turn].name} throws first.`);
}

function startEnd() {
  state.stones = [];
  state.activeStone = null;
  state.counting = [];
  state.banner = null;
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
  state.thrownCount = 0;
  state.brushTrail = [];
  state.turn = 1 - state.hammer; // hammer throws last
  beginTurn();
}

function isAiTurn() {
  return state.mode === 'ai' && state.turn === 1;
}

function beginTurn() {
  state.charge = 0.46;
  state.charging = false;
  state.sweeping = false;
  if (state.stonesLeft[0] === 0 && state.stonesLeft[1] === 0) { finishEnd(); return; }
  if (state.stonesLeft[state.turn] === 0) state.turn = 1 - state.turn;
  const left = state.stonesLeft[state.turn];
  const last = left === 1 && state.turn === state.hammer;
  if (isAiTurn()) {
    state.screen = 'aiThink';
    state.timer = 1.05;
    state.aiPlan = planShot(state, rng);
    say(`Captain Frost studies the house… ${SHOT_CALLS[state.aiPlan.kind]}`);
  } else {
    state.screen = 'aim';
    const who = state.mode === '2p' ? `${TEAMS[state.turn].name} skip` : 'Your stone';
    say(last ? `${who} — the hammer stone. Make it count!`
      : `${who}: ${left} to throw. Aim, set the turn, hold SPACE for weight.`);
  }
}

function deliver(angle, speed, turn) {
  state.guardSnap = guardSnapshot(state.stones, state.thrownCount);
  const stone = makeStone(state.turn, HACK.x, HACK.y);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = turn;
  stone.thrown = true;
  state.stones.push(stone);
  state.activeStone = stone;
  state.stonesLeft[state.turn] -= 1;
  state.thrownCount += 1;
  state.screen = 'slide';
  state.charging = false;
  sfx.release();
  say(isAiTurn() || (state.mode === 'ai' && state.turn === 1)
    ? 'Sapphire stone away — watch the curl.'
    : 'Stone away! Hold MOUSE or S to sweep it home.');
}

function finishDelivery() {
  stopRumble();
  state.sweeping = false;
  const hogged = removeHogged(state.stones);
  const restored = restoreGuards(state.guardSnap, state.turn);
  state.guardSnap = null;
  state.activeStone = null;
  if (restored.length) say('Free guard zone: that guard goes back where it stood.');
  else if (hogged.length) say('Hogged! Short of the hog line — the stone comes off.');
  else {
    const live = state.stones.filter((s) => s.live && inHouse(s))
      .sort((a, b) => distToButton(a) - distToButton(b));
    if (live.length) say(`${TEAMS[live[0].team].name} holds shot stone, ${Math.round(distToButton(live[0]))} from the button.`);
    else say('The house is empty. Someone has to draw in.');
  }
  state.turn = 1 - state.turn;
  state.timer = 0.55;
  state.screen = 'settle';
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.counting = result.counting;
  state.endScores[0][state.end - 1] = result.team === 0 ? result.points : 0;
  state.endScores[1][state.end - 1] = result.team === 1 ? result.points : 0;
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    state.hammer = 1 - result.team; // the team that did not score gets hammer
    sfx.score(result.points);
    state.banner = {
      title: `${TEAMS[result.team].name} SCORES ${result.points}`,
      sub: `End ${state.end} · RUBY ${state.score[0]} — ${state.score[1]} SAPPHIRE · ${TEAMS[state.hammer].name} takes the hammer`,
    };
  } else {
    sfx.blank();
    state.banner = {
      title: 'BLANK END',
      sub: `End ${state.end} · RUBY ${state.score[0]} — ${state.score[1]} SAPPHIRE · ${TEAMS[state.hammer].name} keeps the hammer`,
    };
  }
  state.screen = 'endScore';
  state.timer = 3.6;
  say(state.banner.title + '. ' + state.banner.sub);
}

function advanceAfterEnd() {
  if (state.end >= ENDS) {
    state.screen = 'gameOver';
    state.banner = null;
    if (state.score[0] !== state.score[1]) sfx.win();
    say('Match over. Press ENTER to play again.');
  } else {
    state.end += 1;
    startEnd();
    say(`End ${state.end}. ${TEAMS[state.hammer].name} holds the hammer.`);
  }
}

// ---- input ---------------------------------------------------------------
function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return { x: (ev.clientX - rect.left - ox) / scale, y: (ev.clientY - rect.top - oy) / scale };
}
canvas.addEventListener('pointermove', (ev) => {
  const p = canvasPoint(ev);
  state.mouse.x = p.x; state.mouse.y = p.y;
  if (state.screen === 'aim' && !state.charging) {
    state.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(p.x, HACK.x + 60) - HACK.x), -0.34, 0.34);
  }
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = canvasPoint(ev);
  state.mouse.down = true;
  if (state.screen === 'title') {
    if (state.showHelp) { state.showHelp = false; return; }
    const idx = Math.floor((p.y - 340) / 52);
    if (idx >= 0 && idx < 4 && Math.abs(p.x - W / 2) < 280) {
      state.menuIndex = idx;
      chooseMenu();
    }
    return;
  }
  if (state.screen === 'endScore') { advanceAfterEnd(); return; }
  if (state.screen === 'gameOver') { state.screen = 'title'; return; }
  if (state.screen === 'aim' && !isAiTurn()) startCharge();
});
window.addEventListener('pointerup', () => {
  state.mouse.down = false;
  if (state.charging) releaseCharge();
});

function startCharge() {
  state.charging = true;
  state.charge = 0.08;
  state.chargeDir = 1;
}
function releaseCharge() {
  if (state.screen !== 'aim') { state.charging = false; return; }
  const speed = ICE.minWeight + state.charge * (ICE.maxWeight - ICE.minWeight);
  deliver(state.aimAngle, speed, state.turnCurl);
}

function chooseMenu() {
  sfx.click();
  if (state.menuIndex === 0) newMatch('ai');
  else if (state.menuIndex === 1) newMatch('2p');
  else if (state.menuIndex === 2) {
    state.difficulty = (state.difficulty + 1) % 3;
    say(`Difficulty: ${['Club', 'League', 'Championship'][state.difficulty]}. Captain Frost ${['is friendly', 'plays a sharp game', 'rarely misses'][state.difficulty]}.`);
  } else state.showHelp = !state.showHelp;
}

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) ev.preventDefault();
  if (ev.repeat) { state.keys.add(key); return; }
  state.keys.add(key);
  if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
  if (state.screen === 'title') {
    if (state.showHelp && (key === 'enter' || key === 'escape' || key === ' ')) { state.showHelp = false; return; }
    if (key === 'arrowup' || key === 'w') state.menuIndex = (state.menuIndex + 3) % 4;
    else if (key === 'arrowdown' || key === 's') state.menuIndex = (state.menuIndex + 1) % 4;
    else if (key === 'enter' || key === ' ') chooseMenu();
    else if ((key === 'arrowleft' || key === 'arrowright') && state.menuIndex === 2) chooseMenu();
    return;
  }
  if (key === 'escape') { state.screen = 'title'; stopRumble(); return; }
  if (key === 'p') { state.paused = !state.paused; say(state.paused ? 'Paused.' : 'Play on.'); return; }
  if (key === 'r' && state.screen !== 'slide') { newMatch(state.mode); return; }
  if (state.screen === 'endScore' && (key === 'enter' || key === ' ')) { advanceAfterEnd(); return; }
  if (state.screen === 'gameOver' && key === 'enter') { newMatch(state.mode); return; }
  if (state.screen === 'aim' && !isAiTurn()) {
    if (key === ' ') startCharge();
    if (key === 'q') state.turnCurl = clamp(state.turnCurl - 0.25, -1, 1);
    if (key === 'e') state.turnCurl = clamp(state.turnCurl + 0.25, -1, 1);
    if (key === 'arrowup') state.aimAngle = clamp(state.aimAngle - 0.008, -0.34, 0.34);
    if (key === 'arrowdown') state.aimAngle = clamp(state.aimAngle + 0.008, -0.34, 0.34);
  }
});
window.addEventListener('keyup', (ev) => {
  const key = ev.key.toLowerCase();
  state.keys.delete(key);
  if (key === ' ' && state.charging) releaseCharge();
});

// ---- simulation ----------------------------------------------------------
function update(dt, time) {
  if (state.frozen) return;
  for (const p of state.brushTrail) p.life -= dt * 0.16;
  state.brushTrail = state.brushTrail.filter((p) => p.life > 0.02).slice(-260);
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.paused || state.frozen) return;

  if (state.screen === 'aim') {
    if (state.keys.has('a')) state.turnCurl = clamp(state.turnCurl - dt * 1.4, -1, 1);
    if (state.keys.has('d')) state.turnCurl = clamp(state.turnCurl + dt * 1.4, -1, 1);
    if (state.charging) {
      state.charge += state.chargeDir * dt / 1.25;
      if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
      if (state.charge <= 0.05) { state.charge = 0.05; state.chargeDir = 1; }
    }
  } else if (state.screen === 'aiThink') {
    state.timer -= dt;
    if (state.timer <= 0 && state.aiPlan) {
      const plan = state.aiPlan;
      state.aiPlan = null;
      state.charge = clamp((plan.speed - ICE.minWeight) / (ICE.maxWeight - ICE.minWeight), 0, 1);
      state.turnCurl = plan.turn;
      deliver(plan.angle, plan.speed, plan.turn);
    }
  } else if (state.screen === 'slide') {
    const active = state.activeStone;
    const humanSweep = state.mouse.down || state.keys.has('s') || state.keys.has('shift');
    const aiSweep = active && state.mode === 'ai' && active.team === 1
      && speedOf(active) < 230 && speedOf(active) > 40 && active.x < HOUSE.x - 40;
    state.sweeping = !!(active && speedOf(active) > 25 && (aiSweep || (humanSweep && !(state.mode === 'ai' && active.team === 1))));
    if (state.sweeping && active) {
      const sp = speedOf(active);
      const ux = active.vx / sp, uy = active.vy / sp;
      state.brushTrail.push({ x: active.x + ux * 40, y: active.y + uy * 40, a: Math.atan2(uy, ux), life: 1 });
      state.sweepTick -= dt;
      if (state.sweepTick <= 0) { sfx.sweepTick(); state.sweepTick = 0.13; }
    }
    const events = stepStones(state.stones, dt, state.sweeping, active ? active.team : -1);
    for (const ev of events) {
      if (ev.type === 'hit') {
        sfx.hit(ev.power);
        for (let i = 0; i < 10; i++) {
          const a = rng() * Math.PI * 2, v = 30 + rng() * 90 * ev.power;
          state.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.4 + rng() * 1.8, life: 0.7 });
        }
      }
    }
    const fastest = Math.max(0, ...state.stones.filter((s) => s.live).map(speedOf));
    setRumble(fastest);
    if (allStopped(state.stones)) finishDelivery();
  } else if (state.screen === 'settle') {
    state.timer -= dt;
    if (state.timer <= 0) beginTurn();
  } else if (state.screen === 'endScore') {
    state.timer -= dt;
    if (state.timer <= 0) advanceAfterEnd();
  }
  void time;
}

// ---- drawing -------------------------------------------------------------
function draw(time) {
  ctx.save();
  ctx.fillStyle = '#081423';
  ctx.fillRect(0, 0, W, H);
  drawBackdrop(ctx);
  drawSheet(ctx);
  drawBrushTrail(ctx, state.brushTrail);
  if (state.screen === 'aim') drawAimGuide(ctx, state);
  const live = state.stones.filter((s) => s.live && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  const shotStone = state.screen !== 'title' && live.length ? live[0] : null;
  const ordered = [...state.stones].sort((a, b) => a.y - b.y);
  for (const s of ordered) {
    if (!s.live) continue;
    drawStone(ctx, s, { counting: state.counting.includes(s), shotStone: s === shotStone && state.screen === 'endScore' });
  }
  if (state.screen === 'aim') {
    const preview = makeStone(state.turn, HACK.x, HACK.y);
    preview.angle = state.turnCurl * 0.8;
    drawStone(ctx, preview);
  }
  if (state.screen === 'slide') drawSweepers(ctx, state.activeStone, state.sweeping, time);
  drawParticles(ctx, state.particles);
  drawHud(ctx, state);
  drawSidePanel(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'endScore' && state.banner) drawBanner(ctx, state.banner.title, state.banner.sub);
  if (state.screen === 'gameOver') drawGameOver(ctx, state);
  if (state.paused) drawBanner(ctx, 'PAUSED', 'Press P to play on', '#9fc3dd');
  ctx.restore();
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.position = 'fixed';
  canvas.style.left = `${Math.floor((window.innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - H * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (params.has('shot')) {
  stageShot(state, params.get('shot') || 'play');
} else {
  // A dressed house behind the title menu.
  stageShot(state, 'title');
  state.frozen = false;
  state.screen = 'title';
  state.end = 1; state.score = [0, 0];
  state.endScores = [Array(ENDS).fill(null), Array(ENDS).fill(null)];
  state.stonesLeft = [STONES_PER_END, STONES_PER_END];
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt, now / 1000);
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
