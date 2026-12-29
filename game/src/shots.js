// Seeded showcase scenes for screenshots (?shot=cover|aim|takeout|score).
// Each one is a real game state rendered by the game's own code: sheet from
// above, house, both teams' stones, a brush trail, end, hammer and score.
import { makeStone } from './physics.js';

function place(st, team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y); s.angle = angle; st.stones.push(s); return s;
}
function brushTrail(st, x0, y0, x1, y1, bend) {
  st.trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    st.trail.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
      ang: Math.atan2(y1 - y0, x1 - x0), a: 0.35 + t * 0.65,
    });
  }
}
function houseStones(st) {
  place(st, 1, 1046, 342, 0.7); place(st, 0, 1008, 332, -0.4);
  place(st, 0, 1068, 398, 1.2); place(st, 1, 998, 392, 0.2);
  place(st, 1, 1098, 312, -0.9); place(st, 0, 972, 408, 0.5);
  place(st, 1, 918, 296, 0.1); // amber guard on the centre line
  place(st, 0, 884, 428, -0.6); // teal corner guard
}
export function applyShotScene(st, name) {
  st.endsTotal = 8; st.difficulty = 1;
  if (name === 'aim') {
    st.mode = 'aim'; st.end = 2; st.score = [2, 2]; st.hammer = 0; st.turnTeam = 0;
    st.thrown = [4, 5]; houseStones(st);
    st.aimAngle = -0.045; st.spin = 1; st.weight = 0.39; st.callLabel = 'Draw to the house';
    st.message = 'YOUR STONE — END 2'; st.subMessage = 'Draw around the guard, or take the amber stone out?';
  } else if (name === 'takeout') {
    st.mode = 'sliding'; st.end = 5; st.score = [5, 4]; st.hammer = 0; st.turnTeam = 1;
    st.thrown = [6, 6]; houseStones(st);
    const s = place(st, 1, 982, 326, 0.9);
    s.vx = 300; s.vy = 26; s.moving = true; s.delivered = true; st.activeStone = s; st.sweeping = true;
    brushTrail(st, 430, 352, 982, 326, -20);
    for (let i = 0; i < 22; i++) st.sparks.push({ x: 1000 + Math.cos(i) * (10 + i * 1.7), y: 330 + Math.sin(i * 2.3) * (8 + i * 1.3), vx: 0, vy: 0, a: 0.95 });
    st.message = 'TAKE-OUT WEIGHT!'; st.subMessage = 'Amber crashes into the house — End 5, Teal leads 5–4';
  } else if (name === 'score') {
    st.mode = 'end'; st.end = 4; st.score = [6, 3]; st.hammer = 1; st.turnTeam = 0;
    st.thrown = [8, 8];
    const a = place(st, 0, 1024, 350, 0.3), b = place(st, 0, 1052, 382, -0.8);
    place(st, 1, 1086, 330, 0.9); place(st, 1, 986, 398, 0.1);
    place(st, 0, 918, 300, -0.4); place(st, 1, 884, 424, 0.6); place(st, 0, 1108, 402, 1.1);
    st.countingIds = new Set([a.id, b.id]);
    brushTrail(st, 500, 368, 900, 356, 16);
    st.panelTitle = 'TEAL SCORES 2';
    st.panelLines = ['Two teal stones count inside the amber best.', 'Score: Teal 6 — 3 Amber after 4 ends.', 'Amber takes the hammer into end 5.'];
  } else { // cover: a draw being swept home, mid-end
    st.mode = 'sliding'; st.end = 3; st.score = [4, 3]; st.hammer = 1; st.turnTeam = 0;
    st.thrown = [5, 5]; houseStones(st);
    const s = place(st, 0, 862, 306, -0.5);
    s.vx = 215; s.vy = 34; s.spin = 1; s.moving = true; s.delivered = true;
    st.activeStone = s; st.sweeping = true;
    brushTrail(st, 392, 368, 862, 306, -34);
    st.message = 'HURRY HARD!'; st.subMessage = 'Sweeping the draw around the guard — End 3, hammer with Amber';
  }
  return st;
}
