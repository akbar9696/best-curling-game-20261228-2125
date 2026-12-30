// Rival skip: reads the house and picks a shot — draw to the button,
// guard the shot stone, or take out the opponent's counter.
import { HOUSE, HACK, PHYSICS } from './config.js';
import { shotStone, distToButton } from './scoring.js';

function powerForDistance(dist, extra = 0) {
  // v^2 = 2 * friction * distance, plus a margin so weight matches.
  return Math.sqrt(2 * PHYSICS.friction * Math.max(dist + extra, 1));
}

export function planRivalShot(stones, rng) {
  const shot = shotStone(stones);
  const mine = shot && shot.team === 1;
  let tx = HOUSE.x, ty = HOUSE.y, kind = 'Draw to the button', extra = 6;
  if (shot && !mine && distToButton(shot) < 120) {
    // Take-out weight: hit the counter and roll clear.
    tx = shot.x; ty = shot.y; kind = 'Take-out on your counter'; extra = 190;
  } else if (mine && distToButton(shot) < 70) {
    // Guard in front of our shot stone.
    tx = shot.x - 215; ty = shot.y + (rng() - 0.5) * 30;
    kind = 'Guard the shot stone'; extra = 0;
  } else if (shot && mine) {
    tx = HOUSE.x + 26; ty = HOUSE.y + (rng() - 0.5) * 70;
    kind = 'Draw behind cover'; extra = 4;
  }
  const dx = tx - HACK.x, dy = ty - HACK.y;
  const dist = Math.hypot(dx, dy);
  const spin = rng() < 0.5 ? -1 : 1;
  // Aim off for the curl the stone will take on the way down.
  const curlDrift = 34 * spin;
  const angle = Math.atan2(dy - curlDrift, dx) + (rng() - 0.5) * 0.012;
  const power = powerForDistance(dist, extra) * (1 + (rng() - 0.5) * 0.045);
  return { angle, power: Math.min(power, PHYSICS.maxPower), spin, kind };
}
