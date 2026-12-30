// Sheet geometry and match rules for Hammer & Frost.
// The sheet runs left (hack) to right (house), seen from above.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = { x: 40, y: 92, w: 1200, h: 520 };
export const HOUSE = { x: 1062, y: 352, rings: [150, 104, 58, 20] };
export const HACK = { x: 128, y: 352 };
export const HOG_X = 330;          // stone must cross this line to count
export const BACK_X = 1232;        // past this the stone is out
export const STONE_R = 17;
export const STONES_PER_END = 4;   // per team
export const ENDS = 3;
export const TEAMS = [
  { id: 0, name: 'YOU', color: '#e33f4e', dark: '#8f1d29', label: 'Crimson' },
  { id: 1, name: 'RIVAL', color: '#17b6a7', dark: '#0b6e64', label: 'Teal' },
];
export const PHYSICS = {
  friction: 62,        // px/s^2 rolling resistance on pebbled ice
  sweptFriction: 34,   // sweeping warms the ice: the stone runs farther
  curl: 26,            // lateral px/s^2 at full spin, fades with speed
  sweptCurl: 1.9,      // sweeping also bends the line harder
  restitution: 0.92,   // granite on granite is lively
  stopSpeed: 4,
  minPower: 260,
  maxPower: 760,
};
