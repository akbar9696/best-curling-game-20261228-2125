// Stone physics: sliding, curl, sweeping and granite collisions.
import { SHEET, STONE_R, BACK_X, HOG_X, PHYSICS } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, live: true, thrown: false, trail: [] };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }

export function launchStone(s, angle, power, spin) {
  s.vx = Math.cos(angle) * power;
  s.vy = Math.sin(angle) * power;
  s.spin = spin;
  s.thrown = true;
}

// Advance every moving stone one step. `sweeping` is true while the
// player's brush is down on their own running stone.
export function stepStones(stones, dt, sweeping, brush) {
  let anyMoving = false;
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s);
    if (sp <= 0) continue;
    anyMoving = true;
    const ux = s.vx / sp, uy = s.vy / sp;
    const swept = sweeping && s === brush.stone;
    const fric = swept ? PHYSICS.sweptFriction : PHYSICS.friction;
    // Curl: lateral acceleration, strongest as the stone slows.
    const curlAmt = PHYSICS.curl * s.spin * (swept ? PHYSICS.sweptCurl : 1)
      * Math.min(1, 190 / Math.max(sp, 60));
    s.vx += (-uy * curlAmt - ux * fric) * dt;
    s.vy += (ux * curlAmt - uy * fric) * dt;
    if (speedOf(s) < PHYSICS.stopSpeed && sp < PHYSICS.stopSpeed + fric * dt) {
      s.vx = 0; s.vy = 0;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.thrown && (s.x > BACK_X || s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6)) {
      s.live = false; s.vx = 0; s.vy = 0;
    }
    if (swept && sp > 30) {
      s.trail.push({ x: s.x + ux * 26, y: s.y + uy * 26, a: 1 });
      if (s.trail.length > 90) s.trail.shift();
    }
  }
  collide(stones);
  for (const s of stones) for (const t of s.trail) t.a *= 0.985;
  return anyMoving && stones.some(s => s.live && speedOf(s) > 0);
}

// Elastic circle collisions with equal masses: exchange the normal
// component of velocity, scaled by restitution. This is what makes
// take-outs and raise shots work.
export function collide(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, min = STONE_R * 2;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const push = (min - d) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel >= 0) continue;
      const impulse = -(1 + PHYSICS.restitution) * rel / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.thrown = b.thrown = true;
      if (a.onHit) a.onHit(Math.abs(rel));
      if (b.onHit) b.onHit(Math.abs(rel));
    }
  }
}

// A stone counts only if it crossed the hog line under its own power
// (or was knocked there) and stayed on the sheet.
export function settleStones(stones) {
  for (const s of stones) {
    if (s.live && s.x < HOG_X) s.live = false;
  }
}
