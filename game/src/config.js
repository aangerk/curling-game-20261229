// Sheet geometry and match constants for Granite & Gold.
// The sheet is drawn from above, hack on the left, house on the right.
// Distances are canvas pixels; the lateral scale is widened so stones,
// guards and take-out angles stay readable at screenshot size.
export const W = 1280;
export const H = 720;
export const SHEET = { x: 52, y: 132, w: 1176, h: 452 };
export const CENTER_Y = SHEET.y + SHEET.h / 2; // 358
export const HACK_X = 148;
export const TEE_X = 1032;
export const HOUSE_R = 118;
export const HOG_X = 796;
export const BACK_X = 1172;
export const STONE_R = 17;
export const FRICTION = 78; // px/s^2 of ice drag on a sliding stone
export const CURL = 9.0; // lateral px/s^2 from a full turn of handle
export const STONES_PER_END = 8;
export const TEAMS = [
  { id: 0, name: 'TEAL', who: 'You', handle: '#0e7c86', dark: '#07545e', light: '#37b6c4' },
  { id: 1, name: 'AMBER', who: 'CPU', handle: '#e08a1e', dark: '#9c5a08', light: '#ffb84d' },
];
// Weight presets the meter is marked with, as launch speeds in px/s.
export const WEIGHTS = [
  { label: 'GUARD', speed: 335 },
  { label: 'DRAW', speed: 372 },
  { label: 'HIT & ROLL', speed: 410 },
  { label: 'TAKE-OUT', speed: 465 },
];
export const MIN_SPEED = 250;
export const MAX_SPEED = 560;
export function speedForWeight(weight) {
  return MIN_SPEED + weight * (MAX_SPEED - MIN_SPEED);
}
export function weightForSpeed(speed) {
  return (speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
}
