// Granite & Gold — a complete curling match against the Amber skip.
// You call the shot (aim, weight, handle), deliver it, then sweep it home.
// Eight stones a side per end, hammer to the team that did not score,
// only the closest stone's team counts. Extra end if the match is tied.
import { CENTER_Y, HACK_X, HOG_X, STONES_PER_END, TEAMS, weightForSpeed, speedForWeight } from './config.js';
import { anyMoving, applyHogRule, inHouse, launch, makeStone, scoreEnd, simulateShot, stepStones } from './physics.js';
import { callForShot, chooseAiShot, describeResult } from './ai.js';
import { drawGame } from './render.js';
import { applyShotScene } from './shots.js';
import { clack, ensureAudio, releaseSound, scoreSound, setRumble, sweepSound, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');

export function createState() {
  return {
    mode: 'title', stones: [], trail: [], sparks: [], time: 0,
    end: 1, endsTotal: 4, score: [0, 0], endScores: [], hammer: 0, turnTeam: 0,
    thrown: [0, 0], aimAngle: -0.045, weight: weightForSpeed(372), spin: 1,
    callLabel: 'Draw to the house', sweeping: false, sweepEnergy: 1,
    activeStone: null, previewPath: null, message: '', subMessage: '',
    panelTitle: '', panelLines: [], countingIds: new Set(), difficulty: 1,
    aiTimer: 0, bannerTimer: 0, fastForward: false, beforeStones: [],
    shotRock() {
      const inH = this.stones.filter(inHouse);
      if (!inH.length) return -1;
      return inH.sort((a, b) => Math.hypot(a.x - 1032, a.y - CENTER_Y) - Math.hypot(b.x - 1032, b.y - CENTER_Y))[0].team;
    },
  };
}
let st = createState();
if (shotScene) { applyShotScene(st, shotScene); refreshPreview(); }

function banner(message, sub = '', seconds = 2.6) {
  st.message = message; st.subMessage = sub; st.bannerTimer = seconds;
}
function firstTeam() { return 1 - st.hammer; }
function startMatch() {
  const { endsTotal, difficulty } = st;
  st = createState(); st.endsTotal = endsTotal; st.difficulty = difficulty;
  startEnd();
  banner('END 1 — YOU HOLD THE HAMMER', 'Closest stone scores. Only one team counts per end.', 3);
}
function startEnd() {
  st.stones = []; st.trail = []; st.sparks = []; st.thrown = [0, 0];
  st.countingIds = new Set(); st.activeStone = null; st.sweepEnergy = 1;
  beginTurn();
}
function beginTurn() {
  const total = st.thrown[0] + st.thrown[1];
  st.turnTeam = (firstTeam() + total) % 2;
  st.sweeping = false;
  if (st.turnTeam === 0) { st.mode = 'aim'; refreshPreview(); }
  else { st.mode = 'ai'; st.aiTimer = 1.15; st.callLabel = 'Reading the ice…'; }
}
function refreshPreview() {
  if (st.mode !== 'aim') { st.previewPath = null; return; }
  const sim = simulateShot(st.stones, 0, st.aimAngle, speedForWeight(st.weight), st.spin, { collide: false });
  st.previewPath = sim.path;
  st.callLabel = callForShot(speedForWeight(st.weight));
}
function deliver(team, angle, speed, spin) {
  ensureAudio(); releaseSound();
  st.beforeStones = st.stones.map((s) => ({ ...s }));
  const stone = makeStone(team, HACK_X, CENTER_Y);
  launch(stone, angle, speed, spin);
  st.stones.push(stone);
  st.activeStone = stone;
  st.thrown[team]++;
  st.trail = []; st.previewPath = null; st.mode = 'sliding'; st.sweepEnergy = 1;
  banner(team === 0 ? 'STONE AWAY!' : `AMBER: ${st.callLabel.toUpperCase()}`, '', 1.4);
}
function finishStone() {
  applyHogRule(st.stones);
  setRumble(0);
  const total = st.thrown[0] + st.thrown[1];
  const result = describeResult(st.beforeStones, st.stones, st.turnTeam);
  if (total >= STONES_PER_END * 2) return finishEnd();
  banner(result.toUpperCase(), `${TEAMS[st.turnTeam].name} played · ${16 - total} stones left in end ${st.end}`, 1.8);
  setTimeout(() => { if (!shotScene) beginTurn(); }, 650);
  st.mode = 'rest';
}
function finishEnd() {
  const result = scoreEnd(st.stones);
  st.countingIds = new Set(result.counting.map((s) => s.id));
  st.endScores.push(result.team === 0 ? [result.points, 0] : result.team === 1 ? [0, result.points] : [0, 0]);
  if (result.team >= 0) { st.score[result.team] += result.points; st.hammer = 1 - result.team; }
  scoreSound(result.team === 0);
  const lastEnd = st.end >= st.endsTotal;
  if (lastEnd && st.score[0] === st.score[1]) {
    st.endsTotal++; st.extraEnd = true; // tied match: extra end, hammer stays
    st.mode = 'end';
    st.panelTitle = 'TIED — EXTRA END!';
    st.panelLines = [`Teal ${st.score[0]} — ${st.score[1]} Amber after ${st.end} ends.`,
      `${TEAMS[st.hammer].name} holds the hammer for the decider.`];
    return;
  }
  if (lastEnd) {
    st.mode = 'match';
    const won = st.score[0] > st.score[1];
    st.panelTitle = won ? '🏆 TEAL WINS THE MATCH!' : 'AMBER TAKES THE MATCH';
    st.panelLines = [`Final score: Teal ${st.score[0]} — ${st.score[1]} Amber.`,
      'Ends: ' + st.endScores.map((r) => `${r[0]}-${r[1]}`).join('  ·  '),
      won ? 'The club trophy stays on your shelf.' : 'The Amber skip tips her broom to you.'];
    return;
  }
  st.mode = 'end';
  st.panelTitle = result.team < 0 ? 'BLANK END' : `${TEAMS[result.team].name} SCORES ${result.points}`;
  st.panelLines = [
    result.team < 0 ? 'No stone in the house — nobody counts.' :
      `${result.points} counting stone${result.points > 1 ? 's' : ''} inside the other team's best.`,
    `Score: Teal ${st.score[0]} — ${st.score[1]} Amber after ${st.end} end${st.end > 1 ? 's' : ''}.`,
    `${TEAMS[st.hammer].name} holds the hammer in end ${st.end + 1}.`,
  ];
}
function nextEnd() { st.end++; st.message = ''; startEnd(); banner(`END ${st.end}`, `${TEAMS[st.hammer].name} holds the hammer`, 2); }

// ---- input ---------------------------------------------------------------
function canvasPos(event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) * (1280 / r.width), y: (event.clientY - r.top) * (720 / r.height) };
}
canvas.addEventListener('mousemove', (e) => {
  if (st.mode !== 'aim') return;
  const p = canvasPos(e);
  st.aimAngle = Math.max(-0.16, Math.min(0.16, Math.atan2(p.y - CENTER_Y, 880)));
  refreshPreview();
});
canvas.addEventListener('wheel', (e) => {
  if (st.mode !== 'aim') return;
  e.preventDefault();
  st.weight = Math.max(0, Math.min(1, st.weight - Math.sign(e.deltaY) * 0.022));
  refreshPreview();
}, { passive: false });
let mouseHeld = false;
canvas.addEventListener('mousedown', () => { mouseHeld = true; ensureAudio(); primaryAction(); });
window.addEventListener('mouseup', () => { mouseHeld = false; });
function primaryAction() {
  if (shotScene) return;
  if (st.mode === 'title') startMatch();
  else if (st.mode === 'aim') deliver(0, st.aimAngle, speedForWeight(st.weight), st.spin);
  else if (st.mode === 'end') nextEnd();
  else if (st.mode === 'match') { st.mode = 'title'; st.message = ''; }
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); mouseHeld = true; ensureAudio(); if (st.mode !== 'sliding') primaryAction(); }
  if (k === 'm') banner(toggleMute() ? 'SOUND OFF' : 'SOUND ON', '', 1);
  if (k === 'r' && !shotScene) { st.mode = 'title'; st.message = ''; }
  if (k === 'f') st.fastForward = !st.fastForward;
  if (st.mode === 'title') {
    if (k === '4') st.endsTotal = 4;
    if (k === '8') st.endsTotal = 8;
    if (k === '1') st.difficulty = 0;
    if (k === '2') st.difficulty = 1;
    if (k === '3') st.difficulty = 2;
  }
  if (st.mode === 'aim') {
    if (k === 'q') st.spin = -1;
    if (k === 'e') st.spin = 1;
    if (k === 'w' || k === 'arrowright') st.weight = Math.min(1, st.weight + 0.02);
    if (k === 's' || k === 'arrowleft') st.weight = Math.max(0, st.weight - 0.02);
    if (k === 'arrowup') st.aimAngle = Math.max(-0.16, st.aimAngle - 0.006);
    if (k === 'arrowdown') st.aimAngle = Math.min(0.16, st.aimAngle + 0.006);
    refreshPreview();
  }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') mouseHeld = false; });

// ---- main loop -------------------------------------------------------------
let last = performance.now(), sweepSoundAt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  st.time += dt;
  if (st.bannerTimer > 0 && !shotScene) { st.bannerTimer -= dt; if (st.bannerTimer <= 0) st.message = ''; }
  for (const p of st.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.6; }
  st.sparks = st.sparks.filter((p) => p.a > 0);
  if (!shotScene && st.mode === 'ai') {
    st.aiTimer -= dt;
    if (st.aiTimer <= 0) {
      const shot = chooseAiShot(st.stones, 1, st.difficulty, STONES_PER_END - st.thrown[1]);
      st.callLabel = shot.call;
      deliver(1, shot.angle, shot.speed, shot.spin);
    }
  }
  if (!shotScene && st.mode === 'sliding') {
    const steps = st.fastForward ? 3 : 1;
    for (let i = 0; i < steps && st.mode === 'sliding'; i++) stepSliding(dt);
  }
  drawGame(ctx, st);
  requestAnimationFrame(frame);
}
function stepSliding(dt) {
  const s = st.activeStone;
  const wantSweep = mouseHeld && st.turnTeam === 0 && st.sweepEnergy > 0;
  // The Amber sweepers rescue a stone that would die before the hog line.
  const aiRescue = st.turnTeam === 1 && s && !s.touched &&
    s.x + (s.vx * s.vx) / (2 * 78) < HOG_X + 30 && s.vx > 0;
  st.sweeping = Boolean(wantSweep || aiRescue);
  if (wantSweep) {
    st.sweepEnergy = Math.max(0, st.sweepEnergy - dt * 0.38);
    if (st.time > sweepSoundAt) { sweepSound(); sweepSoundAt = st.time + 0.16; }
  } else st.sweepEnergy = Math.min(1, st.sweepEnergy + dt * 0.1);
  if (s && !s.out) {
    const lastPoint = st.trail[st.trail.length - 1];
    if (!lastPoint || Math.hypot(s.x - lastPoint.x, s.y - lastPoint.y) > 17) {
      st.trail.push({ x: s.x, y: s.y, ang: Math.atan2(s.vy, s.vx), a: st.sweeping ? 1 : 0.45 });
      if (st.trail.length > 90) st.trail.shift();
    }
    setRumble(Math.hypot(s.vx, s.vy) / 2600);
  }
  const events = stepStones(st.stones, dt, st.sweeping);
  for (const ev of events) {
    if (ev.type === 'hit') {
      clack(ev.power);
      for (let i = 0; i < 10; i++) st.sparks.push({
        x: ev.x, y: ev.y, vx: (Math.random() - 0.5) * 190, vy: (Math.random() - 0.5) * 190, a: 0.9 });
    }
  }
  if (!anyMoving(st.stones)) finishStone();
}
requestAnimationFrame(frame);
