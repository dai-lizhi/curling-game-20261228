// All drawing: the top-down sheet and house, granite stones with team
// handles, sweepers and their brush trail, the scoreboard, and the screens.
import { W, H, SHEET, HACK, HOUSE, RINGS, HOG_FAR_X, HOG_NEAR_X, BACK_X, STONE_R, TEAMS, ENDS, ICE } from './config.js';
import { makeRng, clamp } from './rng.js';
import { speedOf, inHouse } from './physics.js';

const speckles = (() => {
  const rng = makeRng(20261229);
  const pts = [];
  for (let i = 0; i < 2600; i++) pts.push({ x: SHEET.x + rng() * SHEET.w, y: SHEET.y + rng() * SHEET.h, r: 0.6 + rng() * 1.7, a: 0.05 + rng() * 0.13 });
  return pts;
})();
const scratches = (() => {
  const rng = makeRng(777);
  const lines = [];
  for (let i = 0; i < 90; i++) {
    const x = SHEET.x + rng() * SHEET.w, y = SHEET.y + rng() * SHEET.h;
    lines.push({ x, y, dx: 18 + rng() * 70, dy: (rng() - 0.5) * 9, a: 0.04 + rng() * 0.07 });
  }
  return lines;
})();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#13263f');
  g.addColorStop(0.55, '#0d1c30');
  g.addColorStop(1, '#081423');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Wooden boards around the sheet.
  ctx.fillStyle = '#4a3220';
  roundRect(ctx, SHEET.x - 16, SHEET.y - 16, SHEET.w + 32, SHEET.h + 32, 18); ctx.fill();
  ctx.fillStyle = '#5d4028';
  roundRect(ctx, SHEET.x - 11, SHEET.y - 11, SHEET.w + 22, SHEET.h + 22, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  for (let x = SHEET.x - 8; x < SHEET.x + SHEET.w + 8; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, SHEET.y - 11); ctx.lineTo(x, SHEET.y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + SHEET.h + 2); ctx.lineTo(x, SHEET.y + SHEET.h + 11); ctx.stroke();
  }
  // Lanterns along the boards.
  for (let i = 0; i < 7; i++) {
    const x = SHEET.x + 60 + i * ((SHEET.w - 120) / 6);
    for (const y of [SHEET.y - 26, SHEET.y + SHEET.h + 26]) {
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
      glow.addColorStop(0, 'rgba(255,196,92,0.85)');
      glow.addColorStop(1, 'rgba(255,196,92,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawSheet(ctx) {
  const g = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  g.addColorStop(0, '#dceef7');
  g.addColorStop(0.5, '#eef7fb');
  g.addColorStop(1, '#d4e8f2');
  ctx.fillStyle = g;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 10); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 10); ctx.clip();
  for (const p of speckles) {
    ctx.fillStyle = `rgba(120,165,195,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineWidth = 1;
  for (const s of scratches) {
    ctx.strokeStyle = `rgba(140,180,205,${s.a})`;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.dx, s.y + s.dy); ctx.stroke();
  }
  // Centre line and tee line.
  ctx.strokeStyle = 'rgba(70,110,150,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(SHEET.x + 8, HOUSE.y); ctx.lineTo(SHEET.x + SHEET.w - 8, HOUSE.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(HOUSE.x, SHEET.y + 8); ctx.lineTo(HOUSE.x, SHEET.y + SHEET.h - 8); ctx.stroke();
  // Hog lines and back line.
  for (const [x, label] of [[HOG_NEAR_X, 'HOG'], [HOG_FAR_X, 'HOG LINE'], [BACK_X, 'BACK']]) {
    ctx.strokeStyle = 'rgba(200,30,58,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, SHEET.y + 6); ctx.lineTo(x, SHEET.y + SHEET.h - 6); ctx.stroke();
    text(ctx, label, x, SHEET.y + 22, 13, 'rgba(150,20,45,0.85)', 'center', 800, 'Verdana, sans-serif');
  }
  drawHouse(ctx);
  // The hack: two footholds the thrower pushes from.
  ctx.fillStyle = '#33475e';
  roundRect(ctx, HACK.x - 34, HACK.y - 30, 16, 24, 4); ctx.fill();
  roundRect(ctx, HACK.x - 34, HACK.y + 6, 16, 24, 4); ctx.fill();
  text(ctx, 'HACK', HACK.x - 26, HACK.y - 48, 13, 'rgba(50,80,110,0.9)', 'center', 800, 'Verdana, sans-serif');
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,140,180,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 10); ctx.stroke();
}

function drawHouse(ctx) {
  const ringColors = ['#177e89', '#f4f9fb', '#e8a13a', '#c81e3a'];
  for (let i = 0; i < RINGS.length; i++) {
    ctx.fillStyle = ringColors[i];
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, RINGS[i], 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,90,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'THE HOUSE', HOUSE.x, HOUSE.y - RINGS[0] - 18, 15, 'rgba(23,90,100,0.95)', 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'BUTTON', HOUSE.x, HOUSE.y + RINGS[0] + 18, 12, 'rgba(150,20,45,0.9)', 'center', 800, 'Verdana, sans-serif');
}

// Glossy swept streaks the brooms leave on the ice.
export function drawBrushTrail(ctx, trail) {
  for (const p of trail) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    const g = ctx.createLinearGradient(-34, 0, 10, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(120,190,235,${0.55 * p.life})`);
    ctx.fillStyle = g;
    roundRect(ctx, -40, -15, 52, 30, 13); ctx.fill();
    ctx.strokeStyle = `rgba(70,140,200,${0.65 * p.life})`;
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-34, i * 5); ctx.lineTo(8, i * 5); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawStone(ctx, s, opts = {}) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Shadow, granite body, running band.
  ctx.fillStyle = 'rgba(40,70,100,0.28)';
  ctx.beginPath(); ctx.ellipse(3, 5, STONE_R, STONE_R * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(-7, -8, 3, 0, 0, STONE_R + 2);
  g.addColorStop(0, '#8d99a6');
  g.addColorStop(0.55, '#5c6875');
  g.addColorStop(1, '#39434e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.6)';
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,248,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, STONE_R - 3.5, 0, Math.PI * 2); ctx.stroke();
  // Coloured top plate and the gooseneck handle, turning with the stone.
  ctx.rotate(s.angle);
  ctx.fillStyle = team.main;
  ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = team.light;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(0, -11, 10, -2); ctx.stroke();
  ctx.fillStyle = '#f2f6fa';
  ctx.beginPath(); ctx.arc(-9, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (opts.counting) {
    ctx.strokeStyle = 'rgba(255,190,60,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (opts.shotStone) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 4, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'SHOT', s.x, s.y - STONE_R - 13, 11, '#12405e', 'center', 800, 'Verdana, sans-serif');
  }
}

// Two sweepers skating beside the moving stone, brooms scrubbing the ice.
export function drawSweepers(ctx, stone, sweeping, time) {
  if (!stone || speedOf(stone) < 8) return;
  const sp = speedOf(stone);
  const ux = stone.vx / sp, uy = stone.vy / sp;
  const px = -uy, py = ux;
  const team = TEAMS[stone.team];
  for (const side of [-1, 1]) {
    const scrub = sweeping ? Math.sin(time * 26 + side * 2) * 9 : 0;
    const bx = stone.x + ux * (STONE_R + 16) + px * side * 20 + ux * scrub;
    const by = stone.y + uy * (STONE_R + 16) + py * side * 20 + uy * scrub;
    // Broom head on the ice, in front of the stone.
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = sweeping ? '#e8a13a' : '#9a7b4f';
    roundRect(ctx, -5, -13, 10, 26, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,0.8)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(5, i * 5); ctx.lineTo(11, i * 5); ctx.stroke(); }
    ctx.restore();
    // The sweeper: body, head, team scarf, shaft to the broom.
    const sx = stone.x + px * side * 44 - ux * 6;
    const sy = stone.y + py * side * 44 - uy * 6;
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = 'rgba(40,70,100,0.25)';
    ctx.beginPath(); ctx.ellipse(sx + 2, sy + 4, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.dark;
    ctx.beginPath(); ctx.arc(sx, sy, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.main;
    ctx.beginPath(); ctx.arc(sx, sy, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0c8a0';
    ctx.beginPath(); ctx.arc(sx + ux * 3, sy + uy * 3, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = team.light;
    ctx.beginPath(); ctx.arc(sx + ux * 3, sy + uy * 3, 5.6, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  }
  if (sweeping) {
    text(ctx, 'SWEEP!', stone.x, stone.y - 58, 19, '#b35c00', 'center', 900, 'Verdana, sans-serif');
  }
}

// Predicted path while aiming: the same friction and curl the stone will feel.
export function drawAimGuide(ctx, state) {
  const speed = ICE.minWeight + state.charge * (ICE.maxWeight - ICE.minWeight);
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(state.aimAngle) * speed, vy = Math.sin(state.aimAngle) * speed;
  const turn = state.turnCurl;
  ctx.save();
  for (let i = 0; i < 260; i++) {
    const sp = Math.hypot(vx, vy);
    if (sp < 8) break;
    const h = 1 / 30;
    const bend = ICE.curl * turn * clamp(180 / Math.max(sp, 60), 0.45, 1.9);
    vx += (-vy / sp) * bend * h;
    vy += (vx / sp) * bend * h;
    const nsp = Math.max(0, sp - ICE.friction * h);
    vx *= nsp / sp; vy *= nsp / sp;
    x += vx * h; y += vy * h;
    if (i % 4 === 0) {
      const a = clamp(0.85 - i / 300, 0.12, 0.85);
      ctx.fillStyle = `rgba(18,64,94,${a})`;
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    if (x > BACK_X + 30 || y < SHEET.y || y > SHEET.y + SHEET.h) break;
  }
  ctx.strokeStyle = 'rgba(18,64,94,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.arc(x, y, STONE_R, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'where it stops', x, y - STONE_R - 12, 12, '#12405e', 'center', 700, 'Verdana, sans-serif');
  ctx.restore();
}

export function drawHud(ctx, state) {
  // Top bar: end, hammer and score, big enough to read at a glance.
  ctx.fillStyle = 'rgba(8,20,36,0.92)';
  ctx.fillRect(0, 0, W, 78);
  ctx.fillStyle = '#e8a13a';
  ctx.fillRect(0, 78, W, 3);
  text(ctx, 'BUTTON & BROOM', 28, 26, 21, '#ffd98a', 'left', 800);
  text(ctx, 'Midnight Curling Club', 28, 54, 14, '#9fc3dd', 'left', 400, 'Verdana, sans-serif');
  const hammerTeam = TEAMS[state.hammer];
  text(ctx, `END ${Math.min(state.end, ENDS)} / ${ENDS}`, 330, 40, 30, '#ffffff', 'center', 900, 'Verdana, sans-serif');
  // Hammer badge.
  ctx.fillStyle = hammerTeam.main;
  roundRect(ctx, 452, 14, 238, 52, 10); ctx.fill();
  text(ctx, `🔨 HAMMER: ${hammerTeam.name}`, 571, 41, 21, '#ffffff', 'center', 900, 'Verdana, sans-serif');
  // Score.
  text(ctx, 'SCORE', 818, 22, 13, '#9fc3dd', 'center', 800, 'Verdana, sans-serif');
  text(ctx, `${TEAMS[0].name} ${state.score[0]}`, 762, 52, 25, TEAMS[0].light, 'center', 900, 'Verdana, sans-serif');
  text(ctx, '—', 830, 52, 25, '#ffffff', 'center', 900, 'Verdana, sans-serif');
  text(ctx, `${state.score[1]} ${TEAMS[1].name}`, 912, 52, 25, TEAMS[1].light, 'center', 900, 'Verdana, sans-serif');
  // Whose stone.
  const turnTeam = TEAMS[state.turn];
  ctx.fillStyle = turnTeam.main;
  ctx.beginPath(); ctx.arc(1022, 40, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2f6fa';
  ctx.beginPath(); ctx.arc(1022, 40, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, state.screen === 'gameOver' ? 'MATCH OVER' : `${turnTeam.name} TO THROW`, 1046, 40, 17, '#ffffff', 'left', 900, 'Verdana, sans-serif');
}

export function drawSidePanel(ctx, state) {
  const x = 1062, w = 196;
  ctx.fillStyle = 'rgba(10,26,44,0.94)';
  roundRect(ctx, x, 104, w, 576, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,161,58,0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, 104, w, 576, 14); ctx.stroke();
  text(ctx, 'SCOREBOARD', x + w / 2, 130, 17, '#ffd98a', 'center', 800, 'Verdana, sans-serif');
  // Per-end table.
  const colW = 24;
  text(ctx, '', x + 44, 158, 12, '#9fc3dd', 'center', 800, 'Verdana, sans-serif');
  for (let e = 0; e < ENDS; e++) text(ctx, String(e + 1), x + 78 + e * colW, 158, 13, '#9fc3dd', 'center', 800, 'Verdana, sans-serif');
  text(ctx, 'TOT', x + 78 + ENDS * colW, 158, 12, '#ffd98a', 'center', 800, 'Verdana, sans-serif');
  for (let t = 0; t < 2; t++) {
    const y = 186 + t * 34;
    ctx.fillStyle = TEAMS[t].main;
    ctx.beginPath(); ctx.arc(x + 24, y, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, TEAMS[t].name.slice(0, 4), x + 40, y, 12, TEAMS[t].ink, 'left', 800, 'Verdana, sans-serif');
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[t][e];
      const isCurrent = e === state.end - 1 && state.screen !== 'gameOver';
      if (isCurrent) { ctx.fillStyle = 'rgba(255,217,138,0.18)'; roundRect(ctx, x + 66 + e * colW, y - 13, colW - 3, 26, 5); ctx.fill(); }
      text(ctx, v === null ? '·' : String(v), x + 78 + e * colW, y, 16, '#ffffff', 'center', 800, 'Verdana, sans-serif');
    }
    text(ctx, String(state.score[t]), x + 78 + ENDS * colW, y, 18, '#ffd98a', 'center', 900, 'Verdana, sans-serif');
    if (state.hammer === t) text(ctx, '🔨', x + 24, y - 17, 13, '#ffffff', 'center', 400, 'Verdana, sans-serif');
  }
  // Stones still to throw this end.
  text(ctx, 'STONES LEFT', x + w / 2, 268, 13, '#9fc3dd', 'center', 800, 'Verdana, sans-serif');
  for (let t = 0; t < 2; t++) {
    const y = 292 + t * 30;
    text(ctx, TEAMS[t].name, x + 18, y, 12, TEAMS[t].light, 'left', 800, 'Verdana, sans-serif');
    for (let i = 0; i < 6; i++) {
      const cx = x + 96 + i * 16;
      ctx.fillStyle = i < state.stonesLeft[t] ? TEAMS[t].main : 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.arc(cx, y, 6.5, 0, Math.PI * 2); ctx.fill();
      if (i < state.stonesLeft[t]) { ctx.fillStyle = '#f2f6fa'; ctx.beginPath(); ctx.arc(cx, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
  }
  // Weight meter.
  text(ctx, 'WEIGHT', x + 18, 372, 13, '#9fc3dd', 'left', 800, 'Verdana, sans-serif');
  const labels = ['guard', 'draw', 'hit', 'take-out'];
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + 18, 386, w - 36, 18, 8); ctx.fill();
  const charge = clamp(state.charge, 0, 1);
  const grad = ctx.createLinearGradient(x + 18, 0, x + w - 18, 0);
  grad.addColorStop(0, '#3fa7c4'); grad.addColorStop(0.55, '#e8a13a'); grad.addColorStop(1, '#c81e3a');
  ctx.fillStyle = grad;
  if (charge > 0.01) { roundRect(ctx, x + 18, 386, (w - 36) * charge, 18, 8); ctx.fill(); }
  labels.forEach((lab, i) => text(ctx, lab, x + 34 + i * ((w - 64) / 3), 420, 11, '#9fc3dd', 'center', 700, 'Verdana, sans-serif'));
  // Turn (curl) meter.
  text(ctx, 'TURN / CURL', x + 18, 448, 13, '#9fc3dd', 'left', 800, 'Verdana, sans-serif');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x + 18, 462, w - 36, 14, 7); ctx.fill();
  const mid = x + w / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mid - 1, 460, 2, 18);
  const knobX = mid + state.turnCurl * (w / 2 - 26);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(knobX, 469, 9, 0, Math.PI * 2); ctx.fill();
  text(ctx, '↩ curls left', x + 18, 492, 11, '#9fc3dd', 'left', 700, 'Verdana, sans-serif');
  text(ctx, 'curls right ↪', x + w - 18, 492, 11, '#9fc3dd', 'right', 700, 'Verdana, sans-serif');
  // Call / message.
  ctx.fillStyle = 'rgba(255,217,138,0.12)';
  roundRect(ctx, x + 12, 512, w - 24, 74, 10); ctx.fill();
  wrapText(ctx, state.message || '', x + w / 2, 536, w - 40, 16, '#ffe9bd', 15);
  // Controls reminder.
  const help = state.screen === 'slide'
    ? 'Hold MOUSE / S — sweep!\nSweeping: longer + straighter'
    : 'Mouse aim · A/D turn\nHold SPACE weight, release\nM mute · R restart';
  help.split('\n').forEach((line, i) =>
    text(ctx, line, x + w / 2, 612 + i * 19, 12.5, '#9fc3dd', 'center', 600, 'Verdana, sans-serif'));
}

function wrapText(ctx, str, cx, y, maxW, lineH, color, size) {
  ctx.font = `700 ${size}px Verdana, sans-serif`;
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => text(ctx, l, cx, y + i * lineH, size, color, 'center', 700, 'Verdana, sans-serif'));
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * p.life})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
}

const MENU = [
  'Play vs Captain Frost (AI)',
  'Two players, one mouse',
  'Difficulty: Club / League / Championship',
  'How to play',
];

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(6,16,30,0.72)';
  ctx.fillRect(0, 81, W, H - 81);
  const cx = W / 2;
  text(ctx, '🥌', cx, 168 + Math.sin(time * 2) * 4, 54, '#ffffff', 'center', 400, 'Verdana, sans-serif');
  text(ctx, 'BUTTON & BROOM', cx, 232, 64, '#ffd98a', 'center', 900);
  text(ctx, 'the Midnight Curling Club championship', cx, 272, 21, '#cfe6f5', 'center', 400, 'Verdana, sans-serif');
  text(ctx, `${ENDS} ends · 6 stones each · hammer to the team that did not score`, cx, 304, 16, '#9fc3dd', 'center', 600, 'Verdana, sans-serif');
  MENU.forEach((item, i) => {
    const y = 362 + i * 52;
    const label = i === 2 ? `Difficulty: ${['Club', 'League', 'Championship'][state.difficulty]}` : item;
    if (i === state.menuIndex) {
      ctx.fillStyle = 'rgba(232,161,58,0.9)';
      roundRect(ctx, cx - 270, y - 22, 540, 44, 12); ctx.fill();
      text(ctx, `▶  ${label}`, cx, y, 21, '#231603', 'center', 900, 'Verdana, sans-serif');
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      roundRect(ctx, cx - 270, y - 22, 540, 44, 12); ctx.fill();
      text(ctx, label, cx, y, 21, '#eaf4fb', 'center', 700, 'Verdana, sans-serif');
    }
  });
  text(ctx, '↑ ↓ choose · ENTER start · mouse works too', cx, 592, 15, '#9fc3dd', 'center', 600, 'Verdana, sans-serif');
  if (state.showHelp) drawHelp(ctx);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,22,40,0.97)';
  roundRect(ctx, 290, 150, 700, 460, 18); ctx.fill();
  ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 2;
  roundRect(ctx, 290, 150, 700, 460, 18); ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 196, 30, '#ffd98a', 'center', 900, 'Verdana, sans-serif');
  const lines = [
    'Aim with the MOUSE. The dotted line is where your stone will stop.',
    'A / D (or Q / E) sets the TURN: the stone curls that way as it slows.',
    'Hold SPACE to charge the WEIGHT, release to deliver the stone.',
    'While it slides, hold MOUSE or S to SWEEP: the brush trail makes',
    'the stone run longer and straighter. Sweep to save a light draw!',
    '',
    'Only the team with the stone closest to the BUTTON scores —',
    'one point per stone closer than the other team’s best.',
    'The team that did not score gets the HAMMER (last stone) next end.',
    'A blank end keeps the hammer. Guards are safe from take-outs',
    'until the sixth stone (free guard zone). Stones short of the',
    'hog line, or through the house, come off the ice.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 242 + i * 28, 17, '#eaf4fb', 'center', 500, 'Verdana, sans-serif'));
  text(ctx, 'press ENTER or click to close', 640, 580, 15, '#9fc3dd', 'center', 700, 'Verdana, sans-serif');
}

export function drawBanner(ctx, title, sub, color = '#ffd98a') {
  ctx.fillStyle = 'rgba(6,16,30,0.66)';
  roundRect(ctx, 300, 268, 640, 150, 20); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  roundRect(ctx, 300, 268, 640, 150, 20); ctx.stroke();
  text(ctx, title, 620, 322, 40, color, 'center', 900, 'Verdana, sans-serif');
  text(ctx, sub, 620, 372, 19, '#eaf4fb', 'center', 600, 'Verdana, sans-serif');
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(6,16,30,0.74)';
  ctx.fillRect(0, 81, W, H - 81);
  const cx = W / 2;
  const [a, b] = state.score;
  const winner = a === b ? -1 : a > b ? 0 : 1;
  text(ctx, '🏆', cx, 196, 56, '#ffffff', 'center', 400, 'Verdana, sans-serif');
  text(ctx, winner < 0 ? 'A DRAWN MATCH' : `${TEAMS[winner].name} WINS THE CLUB CUP`, cx, 262, 44,
    winner < 0 ? '#ffd98a' : TEAMS[winner].light, 'center', 900, 'Verdana, sans-serif');
  text(ctx, `Final score  RUBY ${a} — ${b} SAPPHIRE`, cx, 316, 28, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  for (let t = 0; t < 2; t++) {
    const y = 372 + t * 40;
    ctx.fillStyle = TEAMS[t].main;
    ctx.beginPath(); ctx.arc(cx - 190, y, 13, 0, Math.PI * 2); ctx.fill();
    text(ctx, TEAMS[t].name, cx - 164, y, 19, TEAMS[t].ink, 'left', 800, 'Verdana, sans-serif');
    state.endScores[t].forEach((v, e) =>
      text(ctx, v === null ? '·' : String(v), cx - 40 + e * 44, y, 21, '#ffffff', 'center', 800, 'Verdana, sans-serif'));
    text(ctx, String(state.score[t]), cx + 150, y, 24, '#ffd98a', 'center', 900, 'Verdana, sans-serif');
  }
  text(ctx, 'ENTER — play again      ESC — clubhouse menu', cx, 516, 18, '#cfe6f5', 'center', 700, 'Verdana, sans-serif');
}

export { inHouse };
