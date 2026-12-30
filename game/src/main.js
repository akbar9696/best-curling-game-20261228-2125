// Hammer & Frost — a complete curling match: 3 ends, 4 stones each,
// hammer advantage, guards, draws, take-outs and sweeping.
import { VIEW, HOUSE, HACK, TEAMS, ENDS, STONES_PER_END, PHYSICS } from './config.js';
import { makeStone, launchStone, stepStones, settleStones, speedOf } from './physics.js';
import { scoreEnd, shotStone } from './scoring.js';
import { planRivalShot } from './ai.js';
import { drawGame } from './render.js';
import { unlockAudio, startRumble, stopRumble, clack, swish } from './audio.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = 20261230;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const g = {
  stones: [], current: null, phase: 'aim', end: 1, hammer: 0,
  score: [0, 0], thrown: [0, 0], turn: 0, aimAngle: 0, spin: 1,
  power: PHYSICS.minPower, powerDir: 1, sweeping: false,
  brush: { stone: null }, shot: null, message: '', rivalCall: '',
  time: 0, wait: 0, mouse: { x: HOUSE.x, y: HOUSE.y, down: false },
};

function newEnd() {
  g.stones = [];
  g.thrown = [0, 0];
  g.turn = 1 - g.hammer; // hammer throws last
  nextThrow();
}

function nextThrow() {
  g.shot = shotStone(g.stones);
  if (g.thrown[0] >= STONES_PER_END && g.thrown[1] >= STONES_PER_END) return finishEnd();
  const team = g.turn;
  g.current = makeStone(team, HACK.x, HACK.y);
  g.current.onHit = v => clack(v);
  g.power = PHYSICS.minPower;
  g.powerDir = 1;
  if (team === 0) {
    g.phase = 'aim';
  } else {
    g.phase = 'rival';
    g.wait = 0.9;
    const plan = planRivalShot(g.stones, rng);
    g.rivalPlan = plan;
    g.rivalCall = `Rival calls: ${plan.kind}`;
  }
}

function throwCurrent(angle, power, spin) {
  const s = g.current;
  s.handleAngle = angle;
  launchStone(s, angle, power, spin);
  g.stones.push(s);
  g.thrown[s.team]++;
  g.brush.stone = s.team === 0 ? s : null;
  g.phase = 'slide';
  startRumble();
}

function finishEnd() {
  settleStones(g.stones);
  const result = scoreEnd(g.stones);
  if (result.team >= 0) {
    g.score[result.team] += result.points;
    g.hammer = 1 - result.team;
    g.message = `${TEAMS[result.team].name} scores ${result.points} in end ${g.end} — hammer to ${TEAMS[g.hammer].name}`;
  } else {
    g.message = `Blank end ${g.end} — hammer stays with ${TEAMS[g.hammer].name}`;
  }
  if (g.end >= ENDS) {
    g.phase = 'over';
  } else {
    g.phase = 'endScore';
    g.wait = 3.2;
  }
}

function update(dt) {
  g.time += dt;
  if (g.phase === 'aim') {
    g.aimAngle = Math.atan2(g.mouse.y - HACK.y, Math.max(g.mouse.x - HACK.x, 60));
    g.aimAngle = Math.max(-0.32, Math.min(0.32, g.aimAngle));
  } else if (g.phase === 'power') {
    g.power += g.powerDir * dt * 620;
    if (g.power >= PHYSICS.maxPower) { g.power = PHYSICS.maxPower; g.powerDir = -1; }
    if (g.power <= PHYSICS.minPower) { g.power = PHYSICS.minPower; g.powerDir = 1; }
  } else if (g.phase === 'rival') {
    g.wait -= dt;
    if (g.wait <= 0) throwCurrent(g.rivalPlan.angle, g.rivalPlan.power, g.rivalPlan.spin);
  } else if (g.phase === 'slide') {
    g.sweeping = !!g.brush.stone && (g.mouse.down || keys.has(' '));
    if (g.sweeping && Math.random() < 0.3) swish();
    const moving = stepStones(g.stones, dt, g.sweeping, g.brush);
    for (const s of g.stones) s.handleAngle = (s.handleAngle || 0) + s.spin * dt * speedOf(s) * 0.004;
    g.shot = shotStone(g.stones);
    if (!moving) {
      stopRumble();
      g.sweeping = false;
      settleStones(g.stones);
      g.turn = 1 - g.turn;
      if (g.thrown[g.turn] >= STONES_PER_END) g.turn = 1 - g.turn;
      nextThrow();
    }
  } else if (g.phase === 'endScore') {
    g.wait -= dt;
    if (g.wait <= 0) { g.end++; newEnd(); }
  }
}

const keys = new Set();
addEventListener('keydown', e => {
  unlockAudio();
  keys.add(e.key.toLowerCase());
  if (e.key === 'q' || e.key === 'Q') g.spin = -1;
  if (e.key === 'e' || e.key === 'E') g.spin = 1;
  if (e.key === ' ' && g.phase === 'aim') { g.phase = 'power'; e.preventDefault(); }
  if ((e.key === 'r' || e.key === 'R') && g.phase === 'over') restart();
});
addEventListener('keyup', e => {
  keys.delete(e.key.toLowerCase());
  if (e.key === ' ' && g.phase === 'power') throwCurrent(g.aimAngle, g.power, g.spin);
});
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  g.mouse.x = (e.clientX - r.left) * VIEW.w / r.width;
  g.mouse.y = (e.clientY - r.top) * VIEW.h / r.height;
});
canvas.addEventListener('mousedown', () => {
  unlockAudio();
  g.mouse.down = true;
  if (g.phase === 'aim') g.phase = 'power';
});
addEventListener('mouseup', () => {
  const wasDown = g.mouse.down;
  g.mouse.down = false;
  if (wasDown && g.phase === 'power') throwCurrent(g.aimAngle, g.power, g.spin);
});

function restart() {
  g.end = 1; g.score = [0, 0]; g.hammer = 0;
  newEnd();
}

// Screenshot scenes: real game states, seeded so the cover shows a
// live end — both teams in the house, a guard, brush trail, hammer.
function stageShot(n) {
  g.end = n === 3 ? 3 : 2;
  g.score = n === 3 ? [3, 2] : [2, 1];
  g.hammer = 0;
  g.thrown = [3, 3];
  const put = (team, x, y) => {
    const s = makeStone(team, x, y);
    s.thrown = true; s.handleAngle = x * 0.01;
    s.onHit = () => {};
    g.stones.push(s);
    return s;
  };
  put(0, HOUSE.x - 18, HOUSE.y - 26);
  put(1, HOUSE.x + 44, HOUSE.y + 30);
  put(0, HOUSE.x + 96, HOUSE.y - 64);
  put(1, HOUSE.x - 120, HOUSE.y + 58);
  put(0, 842, 318);            // guard
  put(1, 902, 402);
  if (n === 1) {
    g.phase = 'slide';
    const runner = put(0, 700, 330);
    runner.vx = 210; runner.spin = 1;
    for (let i = 0; i < 26; i++) {
      runner.trail.push({ x: 700 - i * 15, y: 330 + Math.sin(i * 0.6) * 7, a: 1 - i / 30 });
    }
    g.brush.stone = runner;
    g.sweeping = true;
    g.thrown = [4, 3];
  } else if (n === 2) {
    g.phase = 'aim';
    g.current = makeStone(0, HACK.x, HACK.y);
    g.aimAngle = -0.035; g.spin = 1; g.power = 520;
    g.phase = 'power';
  } else {
    g.phase = 'over';
    g.score = [4, 2];
    g.message = 'YOU scores 1 in end 3';
  }
  g.shot = shotStone(g.stones);
}

const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 3) stageShot(shot); else newEnd();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  drawGame(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
