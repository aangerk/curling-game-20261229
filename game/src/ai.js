// The Amber skip: it searches real candidate deliveries through the same
// physics the player faces, then scores the resulting house the way a skip
// reads it — shot rock, counting stones, guards in front, hammer pressure.
import { CENTER_Y, HOG_X, HOUSE_R, TEE_X } from './config.js';
import { distToButton, inHouse, scoreEnd, simulateShot } from './physics.js';

export function evaluateHouse(stones, team, { lastStone = false } = {}) {
  const foe = 1 - team;
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === team) value += 3 + result.points * 2.6;
  if (result.team === foe) value -= 3 + result.points * 2.6;
  for (const s of stones) {
    if (s.out) continue;
    const d = distToButton(s);
    const mine = s.team === team;
    if (d <= HOUSE_R + 17) value += (mine ? 1 : -1) * (1.6 - d / (HOUSE_R + 40));
    // A guard on the centre line in front of the house is worth real money.
    if (s.x > HOG_X && s.x < TEE_X - HOUSE_R && Math.abs(s.y - CENTER_Y) < 70) {
      value += mine ? 0.55 : -0.55;
    }
    if (s.x > TEE_X + 40) value += mine ? -0.15 : 0.15; // buried behind: minor
    // A stone frozen just in front of the button is hard to remove cleanly.
    if (s.x < TEE_X && d < 62) value += mine ? 0.35 : -0.35;
  }
  if (lastStone && result.team === team) value += 1.5; // hammer converted
  return value;
}

const DIFFICULTY = [
  { angleStep: 0.016, speedStep: 26, noise: 0.011, speedNoise: 22 },
  { angleStep: 0.010, speedStep: 18, noise: 0.006, speedNoise: 12 },
  { angleStep: 0.007, speedStep: 12, noise: 0.003, speedNoise: 6 },
];

// Pick a delivery: try draws, guards and take-out weights at both handles,
// keep the best house, then add execution error scaled by difficulty.
export function chooseAiShot(stones, team, difficulty, stonesLeft, rng = Math.random) {
  const cfg = DIFFICULTY[difficulty] || DIFFICULTY[1];
  let best = null;
  for (const spin of [-1, 1]) {
    for (let angle = -0.13; angle <= 0.1301; angle += cfg.angleStep) {
      for (let speed = 322; speed <= 545; speed += cfg.speedStep) {
        const sim = simulateShot(stones, team, angle, speed, spin);
        const value = evaluateHouse(sim.stones, team, { lastStone: stonesLeft === 1 });
        if (!best || value > best.value) best = { angle, speed, spin, value };
      }
    }
  }
  best.angle += (rng() * 2 - 1) * cfg.noise;
  best.speed += (rng() * 2 - 1) * cfg.speedNoise;
  best.call = callForShot(best.speed);
  return best;
}
export function callForShot(speed) {
  if (speed < 354) return 'Guard up front';
  if (speed < 390) return 'Draw to the house';
  if (speed < 438) return 'Hit and roll';
  return 'Take-out weight!';
}
export function describeResult(before, after, team) {
  const was = scoreEnd(before), now = scoreEnd(after);
  const mine = after.filter((s) => s.team === team && inHouse(s)).length;
  if (now.team === team && now.points >= 2) return `Sitting ${now.points}!`;
  if (now.team === team && was.team !== team) return 'Shot rock taken';
  if (mine > 0 && now.team !== team) return 'In the house, not shot';
  return 'Stone comes to rest';
}
