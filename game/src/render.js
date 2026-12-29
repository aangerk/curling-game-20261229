// All drawing: the sheet from above, house rings, granite stones, sweepers
// and their brush trail, plus the club scoreboard that always shows the
// end, the hammer and the score.
import { BACK_X, CENTER_Y, H, HACK_X, HOG_X, HOUSE_R, SHEET, STONE_R, TEAMS, TEE_X, W, WEIGHTS, weightForSpeed } from './config.js';
import { distToButton } from './physics.js';

const pebble = [];
{ let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) pebble.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.7 + rnd() * 1.6, a: 0.05 + rnd() * 0.12 }); }
const crowd = [];
{ let seed = 987654; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const coats = ['#7a4a3a', '#3a5a7a', '#6a7a3a', '#8a6a2a', '#5a3a6a', '#a04a4a', '#2a6a6a'];
  for (let i = 0; i < 130; i++) crowd.push({ x: 30 + rnd() * (W - 60), y: rnd() < 0.5 ? 100 + rnd() * 24 : 592 + rnd() * 24, c: coats[i % coats.length], r: 4 + rnd() * 3 }); }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold', font = 'Georgia,serif') {
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

export function drawGame(ctx, st) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#12283c'); bg.addColorStop(1, '#0a1826');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawBoards(ctx, st);
  drawSheet(ctx);
  drawTrail(ctx, st);
  if (st.mode === 'aim' && st.previewPath) drawPreview(ctx, st);
  const sorted = [...st.stones].filter((s) => !s.out).sort((a, b) => a.y - b.y);
  for (const s of sorted) drawStone(ctx, s, st);
  if (st.mode === 'sliding' && st.activeStone && !st.activeStone.out) drawSweepers(ctx, st);
  drawSparks(ctx, st);
  drawHud(ctx, st);
  drawBottomBar(ctx, st);
  if (st.message) drawBanner(ctx, st);
  if (st.mode === 'title') drawTitle(ctx, st);
  if (st.mode === 'end' || st.mode === 'match') drawEndPanel(ctx, st);
}

function drawBoards(ctx, st) {
  ctx.fillStyle = '#5d3d24'; ctx.fillRect(0, 92, W, 40); ctx.fillRect(0, 584, W, 40);
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  for (let x = 0; x < W; x += 64) { ctx.fillRect(x, 92, 2, 40); ctx.fillRect(x, 584, 2, 40); }
  for (const p of crowd) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(p.x, p.y - p.r - 2, p.r * 0.55, 0, 7); ctx.fill(); }
  const signs = ['GRANITE & GOLD CURLING CLUB', 'PEBBLE ICE CO.', 'HURRY HARD!', 'EST. 2026'];
  signs.forEach((s, i) => text(ctx, s, 170 + i * 320, 112, 17, 'rgba(255,235,200,.75)', 'center'));
  signs.forEach((s, i) => text(ctx, s, 170 + ((i + 2) % 4) * 320, 604, 17, 'rgba(255,235,200,.55)', 'center'));
  void st;
}

function drawSheet(ctx) {
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dceef5'); ice.addColorStop(0.55, '#cfe6f0'); ice.addColorStop(1, '#e6f3f8');
  ctx.fillStyle = ice; roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.fill();
  ctx.save(); roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.clip();
  for (const p of pebble) { ctx.fillStyle = `rgba(90,140,170,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  // faint skate scuffs down the sheet
  ctx.strokeStyle = 'rgba(120,170,200,.18)'; ctx.lineWidth = 7;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(SHEET.x + 40, SHEET.y + 50 + i * 60);
    ctx.bezierCurveTo(420, SHEET.y + 30 + i * 62, 760, SHEET.y + 80 + i * 58, SHEET.x + SHEET.w - 30, SHEET.y + 45 + i * 60); ctx.stroke(); }
  // house rings: 12-foot, 8-foot, 4-foot, button
  const rings = [[HOUSE_R, '#2456a6'], [HOUSE_R * 0.67, '#f4f8fa'], [HOUSE_R * 0.36, '#c0392b'], [15, '#f4f8fa']];
  for (const [r, c] of rings) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(TEE_X, CENTER_Y, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(20,50,80,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(TEE_X, CENTER_Y, HOUSE_R, 0, 7); ctx.stroke();
  // lines: centre, tee, hog, back
  ctx.strokeStyle = 'rgba(36,86,166,.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.x, CENTER_Y); ctx.lineTo(SHEET.x + SHEET.w, CENTER_Y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(TEE_X, SHEET.y); ctx.lineTo(TEE_X, SHEET.y + SHEET.h); ctx.stroke();
  ctx.strokeStyle = 'rgba(192,57,43,.8)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(HOG_X, SHEET.y); ctx.lineTo(HOG_X, SHEET.y + SHEET.h); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(BACK_X, SHEET.y); ctx.lineTo(BACK_X, SHEET.y + SHEET.h); ctx.stroke();
  text(ctx, 'HOG LINE', HOG_X - 10, SHEET.y + SHEET.h - 20, 15, 'rgba(150,40,30,.9)', 'right');
  text(ctx, 'BACK LINE', BACK_X - 10, SHEET.y + SHEET.h - 20, 15, 'rgba(150,40,30,.9)', 'right');
  // hacks at the delivery end
  ctx.fillStyle = '#33424f';
  roundRect(ctx, HACK_X - 26, CENTER_Y - 34, 34, 12, 5); ctx.fill();
  roundRect(ctx, HACK_X - 26, CENTER_Y + 22, 34, 12, 5); ctx.fill();
  text(ctx, 'HACK', HACK_X - 8, CENTER_Y + 56, 14, 'rgba(40,70,95,.8)', 'center');
  ctx.restore();
  ctx.strokeStyle = '#8fb6c9'; ctx.lineWidth = 3; roundRect(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); ctx.stroke();
}

function drawTrail(ctx, st) {
  // The polished brush trail: one continuous swept band along the stone's
  // path, with short brush-tooth ticks across it where the sweepers worked.
  if (st.trail.length < 2) return;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [width, style] of [[30, 'rgba(255,255,255,.20)'], [15, 'rgba(255,255,255,.34)'], [6, 'rgba(110,190,225,.40)']]) {
    ctx.strokeStyle = style; ctx.lineWidth = width;
    ctx.beginPath();
    st.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(90,160,200,.35)'; ctx.lineWidth = 2.4;
  st.trail.forEach((p, i) => {
    if (i % 2 || p.a < 0.8) return;
    const px = -Math.sin(p.ang), py = Math.cos(p.ang);
    ctx.beginPath();
    ctx.moveTo(p.x - px * 13, p.y - py * 13);
    ctx.lineTo(p.x + px * 13, p.y + py * 13);
    ctx.stroke();
  });
}
function drawPreview(ctx, st) {
  ctx.fillStyle = 'rgba(18,60,90,.75)';
  st.previewPath.forEach((p) => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 7); ctx.fill(); });
  const end = st.previewPath[st.previewPath.length - 1];
  if (end) { ctx.strokeStyle = TEAMS[0].handle; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(end.x, end.y, STONE_R, 0, 7); ctx.stroke(); }
}

export function drawStone(ctx, s, st) {
  const team = TEAMS[s.team];
  ctx.fillStyle = 'rgba(30,60,85,.28)';
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 6, STONE_R, STONE_R * 0.82, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  body.addColorStop(0, '#9aa7b0'); body.addColorStop(0.55, '#5d6b74'); body.addColorStop(1, '#39454d');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,38,.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 3.5, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke();
  // coloured handle, turned by the stone's rotation
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = team.handle; roundRect(ctx, -11, -4.5, 22, 9, 4.5); ctx.fill();
  ctx.fillStyle = team.light; roundRect(ctx, -11, -4.5, 22, 3.6, 2); ctx.fill();
  ctx.fillStyle = team.dark; ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, 7); ctx.fill();
  ctx.restore();
  if (st && st.countingIds && st.countingIds.has(s.id)) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6 + Math.sin(st.time * 5) * 1.6, 0, 7); ctx.stroke();
  }
}

function drawSweepers(ctx, st) {
  const s = st.activeStone, team = TEAMS[s.team];
  const speed = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / speed, uy = s.vy / speed, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 34 + px * side * 17, by = s.y + uy * 34 + py * side * 17;
    const scrub = st.sweeping ? Math.sin(st.time * 26 + side) * 9 : Math.sin(st.time * 6 + side) * 2;
    // brush head scrubbing the ice just ahead of the stone
    ctx.save(); ctx.translate(bx + px * scrub * 0.4, by + py * scrub * 0.4); ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = '#e8b13c'; roundRect(ctx, -4, -15, 9, 30, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = -12; i <= 12; i += 6) ctx.fillRect(-7, i, 3, 3.4);
    ctx.restore();
    // sweeper from above: shoulders, head, team jacket
    const wx = bx - ux * 30 + px * side * 8, wy = by - uy * 30 + py * side * 8;
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = team.dark; ctx.beginPath(); ctx.ellipse(wx, wy, 13, 10, Math.atan2(uy, ux), 0, 7); ctx.fill();
    ctx.fillStyle = team.handle; ctx.beginPath(); ctx.ellipse(wx, wy, 10.5, 7.6, Math.atan2(uy, ux), 0, 7); ctx.fill();
    ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(wx + ux * 4, wy + uy * 4, 5.4, 0, 7); ctx.fill();
    ctx.fillStyle = team.light; ctx.beginPath(); ctx.arc(wx + ux * 4, wy + uy * 4, 5.4, Math.PI, 7); ctx.fill();
  }
  if (st.sweeping) text(ctx, 'SWEEP! SWEEP!', s.x, s.y - 52, 25, '#b03a2a', 'center');
}
function drawSparks(ctx, st) {
  for (const p of st.sparks) {
    ctx.fillStyle = `rgba(255,240,200,${p.a})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill();
  }
}

function drawHud(ctx, st) {
  ctx.fillStyle = '#0e2233'; ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = '#c9a24d'; ctx.fillRect(0, 90, W, 2.5);
  text(ctx, 'GRANITE & GOLD', 26, 30, 27, '#f2d492', 'left');
  text(ctx, 'CURLING CLUB', 27, 60, 15, '#9fc3d8', 'left');
  // team score blocks
  TEAMS.forEach((team, i) => {
    const x = 330 + i * 300;
    ctx.fillStyle = st.turnTeam === i && st.mode !== 'title' ? 'rgba(255,217,77,.16)' : 'rgba(255,255,255,.05)';
    roundRect(ctx, x, 10, 282, 72, 10); ctx.fill();
    ctx.fillStyle = team.handle; roundRect(ctx, x + 12, 22, 16, 48, 4); ctx.fill();
    text(ctx, `${team.name} · ${team.who}`, x + 40, 32, 21, '#ffffff', 'left');
    text(ctx, String(st.score[i]), x + 252, 46, 46, '#ffd94d', 'center');
    // stones still to throw this end
    for (let k = 0; k < 8; k++) {
      ctx.fillStyle = k < 8 - st.thrown[i] ? team.light : 'rgba(255,255,255,.18)';
      ctx.beginPath(); ctx.arc(x + 42 + k * 16, 62, 6.5, 0, 7); ctx.fill();
    }
    if (st.hammer === i) text(ctx, '⚒ HAMMER', x + 218, 64, 15, '#ffd94d', 'center');
  });
  text(ctx, st.end > st.endsTotal - (st.extraEnd ? 1 : 0) && st.extraEnd ? 'EXTRA END' : `END ${Math.min(st.end, st.endsTotal)} / ${st.endsTotal}`, 1010, 32, 26, '#ffffff', 'left');
  const shot = st.shotRock();
  text(ctx, shot >= 0 ? `SHOT ROCK: ${TEAMS[shot].name}` : 'HOUSE EMPTY', 1010, 62, 16, shot >= 0 ? TEAMS[shot].light : '#9fc3d8', 'left');
  if (st.endScores.length) {
    text(ctx, 'ENDS ' + st.endScores.map((r) => `${r[0]}-${r[1]}`).join(' · '), 1254, 62, 13, '#9fc3d8', 'right');
  }
}

function drawBottomBar(ctx, st) {
  ctx.fillStyle = '#0e2233'; ctx.fillRect(0, 624, W, 96);
  ctx.fillStyle = '#c9a24d'; ctx.fillRect(0, 624, W, 2.5);
  if (st.mode === 'aim') {
    text(ctx, 'Mouse: aim · Wheel / W-S: weight · Q/E: handle (curl) · Click or SPACE: deliver', 26, 650, 18, '#d7e9f2', 'left', 'normal');
    text(ctx, `Handle: ${st.spin > 0 ? 'IN-TURN ↷ curls down' : 'OUT-TURN ↶ curls up'}   Call: ${st.callLabel}`, 26, 684, 18, '#ffd94d', 'left');
  } else if (st.mode === 'sliding') {
    text(ctx, st.turnTeam === 0 ? 'HOLD mouse / SPACE to SWEEP — straighter & farther!' : 'Amber is sweeping…', 26, 650, 20, '#ffd94d', 'left');
    text(ctx, 'F: fast-forward · M: mute · Sweep energy', 26, 684, 16, '#9fc3d8', 'left', 'normal');
    ctx.fillStyle = 'rgba(255,255,255,.15)'; roundRect(ctx, 330, 676, 180, 13, 6); ctx.fill();
    ctx.fillStyle = st.sweepEnergy > 0.25 ? '#37b6c4' : '#e05252';
    roundRect(ctx, 330, 676, Math.max(10, 180 * st.sweepEnergy), 13, 6); ctx.fill();
  } else if (st.mode === 'ai') {
    text(ctx, `Amber skip is reading the ice…  “${st.callLabel}”`, 26, 662, 20, '#ffb84d', 'left');
  } else {
    text(ctx, 'Mouse + keyboard · M: mute · R: restart match', 26, 662, 17, '#9fc3d8', 'left', 'normal');
  }
  drawWeightMeter(ctx, st);
}
function drawWeightMeter(ctx, st) {
  const x = 760, y = 648, w = 470, h = 20;
  text(ctx, 'WEIGHT', x, y - 16, 14, '#9fc3d8', 'left');
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#37b6c4'); grad.addColorStop(0.55, '#ffd94d'); grad.addColorStop(1, '#e05252');
  ctx.fillStyle = 'rgba(255,255,255,.12)'; roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = grad; roundRect(ctx, x, y, Math.max(14, w * st.weight), h, 9); ctx.fill();
  WEIGHTS.forEach((mark, i) => {
    const mx = x + w * weightForSpeed(mark.speed);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 1, y - 4, 2, h + 8);
    text(ctx, mark.label, mx, y + h + 15 + (i % 2) * 15, 12.5, '#d7e9f2', 'center');
  });
  const nx = x + w * st.weight;
  ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(nx, y - 9); ctx.lineTo(nx - 7, y - 19); ctx.lineTo(nx + 7, y - 19); ctx.closePath(); ctx.fill();
}
function drawBanner(ctx, st) {
  ctx.fillStyle = 'rgba(10,26,40,.82)';
  ctx.font = 'bold 30px Georgia,serif';
  const mw = ctx.measureText(st.message).width;
  ctx.font = '17px Georgia,serif';
  const sw = st.subMessage ? ctx.measureText(st.subMessage).width : 0;
  const w = Math.min(1060, Math.max(420, mw + 80, sw + 70));
  roundRect(ctx, W / 2 - w / 2, 146, w, st.subMessage ? 78 : 56, 14); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2; roundRect(ctx, W / 2 - w / 2, 146, w, st.subMessage ? 78 : 56, 14); ctx.stroke();
  text(ctx, st.message, W / 2, st.subMessage ? 172 : 174, 30, '#ffd94d', 'center');
  if (st.subMessage) text(ctx, st.subMessage, W / 2, 204, 17, '#d7e9f2', 'center', 'normal');
}
function drawTitle(ctx, st) {
  ctx.fillStyle = 'rgba(8,20,32,.66)'; ctx.fillRect(0, 92, W, 532);
  text(ctx, 'GRANITE & GOLD', W / 2, 238, 76, '#f2d492', 'center');
  text(ctx, '— C U R L I N G   C L U B —', W / 2, 296, 28, '#d7e9f2', 'center');
  text(ctx, 'Draw to the button. Guard the house. Sweep it home.', W / 2, 342, 23, '#ffffff', 'center', 'normal');
  text(ctx, `Match: ${st.endsTotal} ends · 8 stones each · Difficulty: ${['Club', 'Bonspiel', 'Championship'][st.difficulty]}`, W / 2, 396, 21, '#ffd94d', 'center');
  text(ctx, 'Press 4 / 8 for ends · 1 / 2 / 3 for difficulty · SPACE or click to play', W / 2, 436, 19, '#d7e9f2', 'center', 'normal');
  text(ctx, 'You hold the hammer in end 1. Closest stone scores — only one team scores per end.', W / 2, 478, 18, '#9fc3d8', 'center', 'normal');
}
function drawEndPanel(ctx, st) {
  ctx.fillStyle = 'rgba(8,20,32,.55)'; ctx.fillRect(0, 92, W, 532);
  const w = 600, h = st.mode === 'match' ? 330 : 270, x = 140, y = 196;
  ctx.fillStyle = '#10283d'; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, st.panelTitle, x + w / 2, y + 48, 38, '#ffd94d', 'center');
  st.panelLines.forEach((line, i) => text(ctx, line, x + w / 2, y + 104 + i * 36, 22, '#eaf4fa', 'center', 'normal'));
  text(ctx, st.mode === 'match' ? 'Press R or click for a new match' : 'Press SPACE or click for the next end', x + w / 2, y + h - 36, 18, '#9fc3d8', 'center', 'normal');
}
export { distToButton };
