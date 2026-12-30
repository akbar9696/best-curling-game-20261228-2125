// End scoring: only the team with the closest stone scores, one
// point per stone closer than the opponent's best. Hammer passes to
// the team that did not score (blank end keeps the hammer).
import { HOUSE } from './config.js';

export function distToButton(s) {
  return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
}

export function inHouse(s) {
  return s.live && distToButton(s) <= HOUSE.rings[0] + 17;
}

export function scoreEnd(stones) {
  const live = stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, shot: null };
  const winner = live[0].team;
  let points = 0;
  for (const s of live) {
    if (s.team !== winner) break;
    points++;
  }
  return { team: winner, points, shot: live[0] };
}

export function shotStone(stones) {
  const live = stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b));
  return live[0] || null;
}

export function countInHouse(stones, team) {
  return stones.filter(s => s.team === team && inHouse(s)).length;
}
