// Stone physics: ice friction, curl from the handle, elastic stone-on-stone
// collisions, hog/back/side lines, and end scoring. Pure functions over
// plain stone objects so the AI can simulate candidate shots headlessly.
import { BACK_X, CENTER_Y, CURL, FRICTION, HACK_X, HOG_X, HOUSE_R, SHEET, STONE_R, TEE_X } from './config.js';

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, out: false, touched: false, delivered: false };
}
export function cloneStones(stones) {
  return stones.map((s) => ({ ...s }));
}
export function launch(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.delivered = true;
  stone.touched = false;
}
export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.out);
}

// Advance every stone by dt seconds. `sweeping` polishes the ice in front of
// the delivered stone: less drag, and the curl straightens out — the two
// things real sweeping does. Returns collision events for sound and sparks.
export function stepStones(stones, dt, sweeping = false) {
  const events = [];
  const live = stones.filter((s) => !s.out);
  for (const s of live) {
    if (!s.moving) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < 4) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const drag = FRICTION * (sweeping && s.delivered ? 0.93 : 1);
    const curl = CURL * s.spin * (sweeping && s.delivered ? 0.5 : 1);
    // Curl bends the stone sideways, perpendicular to its travel, and bites
    // harder as the stone slows — that late break is the whole sport.
    const bite = 0.55 + 90 / (speed + 90);
    const px = -s.vy / speed, py = s.vx / speed;
    s.vx += (px * curl * bite - (s.vx / speed) * drag) * dt;
    s.vy += (py * curl * bite - (s.vy / speed) * drag) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 0.9;
    if (s.x - STONE_R > BACK_X || s.y < SHEET.y - 6 || s.y > SHEET.y + SHEET.h + 6 || s.x < SHEET.x - 30) {
      s.out = true; s.moving = false; events.push({ type: 'out', stone: s });
    }
  }
  // Equal-mass elastic collisions, resolved pairwise with a little energy
  // loss so a wrecked house settles instead of billiard-balling forever.
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const rest = 0.86;
      a.vx -= rel * rest * nx; a.vy -= rel * rest * ny;
      b.vx += rel * rest * nx; b.vy += rel * rest * ny;
      a.moving = Math.hypot(a.vx, a.vy) >= 4;
      b.moving = Math.hypot(b.vx, b.vy) >= 4;
      a.touched = b.touched = true;
      events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: rel });
    }
  }
  return events;
}

// The hog-line rule: a delivered stone that stops short of the hog line
// without touching another stone is removed from play.
export function applyHogRule(stones) {
  for (const s of stones) {
    if (s.delivered && !s.out && !s.touched && s.x + STONE_R < HOG_X) s.out = true;
    s.delivered = false;
  }
}
export function distToButton(s) {
  return Math.hypot(s.x - TEE_X, s.y - CENTER_Y);
}
export function inHouse(s) {
  return !s.out && distToButton(s) <= HOUSE_R + STONE_R;
}
// Only the team with the closest stone scores, one point per stone closer
// than the opponent's best. A blank end scores nobody.
export function scoreEnd(stones) {
  const counting = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!counting.length) return { team: -1, points: 0, counting: [] };
  const winner = counting[0].team;
  const bestOther = counting.find((s) => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const scored = counting.filter((s) => s.team === winner && distToButton(s) < limit);
  return { team: winner, points: scored.length, counting: scored };
}
// Simulate one candidate delivery on a clone; used by the AI and by the
// dotted aim preview (which ignores collisions to stay honest as a guide).
export function simulateShot(stones, team, angle, speed, spin, { collide = true, sweep = false } = {}) {
  const sim = cloneStones(stones);
  const stone = makeStone(team, HACK_X, CENTER_Y);
  launch(stone, angle, speed, spin);
  sim.push(stone);
  const path = [{ x: stone.x, y: stone.y }];
  const pool = collide ? sim : [stone];
  for (let t = 0; t < 9 && anyMoving(pool); t += 1 / 60) {
    stepStones(pool, 1 / 60, sweep);
    if (path.length === 0 || Math.hypot(stone.x - path[path.length - 1].x, stone.y - path[path.length - 1].y) > 17) {
      path.push({ x: stone.x, y: stone.y });
    }
  }
  applyHogRule(sim);
  return { stones: sim, stone, path };
}
