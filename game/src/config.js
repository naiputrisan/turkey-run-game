// Tuning, stages and palette for Turkey Run: Great Thanksgiving Escape.
// One file holds every number a designer would tweak, so the rest of the
// game reads like rules instead of magic constants.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600; // top edge of the ground strip, in canvas pixels
export const PX_PER_METER = 40; // world scroll: 40 px is one metre of escape
export const WIN_DISTANCE_M = 1500; // reach the forest gate and you are free

export const PLAYER = {
  x: 300, // the turkey stays near the left third; the world scrolls past it
  width: 92,
  height: 96,
  gravity: 2600, // px per second squared
  jumpVelocity: -980, // first jump
  doubleJumpVelocity: -860, // second jump, mid-air
  slideTime: 1.2, // seconds a slide lasts at most while the key is held
  slideHeight: 52,
};

export const RUN = {
  startSpeed: 430, // px per second at the starting line
  maxSpeed: 780, // top speed deep in the kitchen stage
  speedRampPerMeter: 0.22, // extra px/s gained per metre run
  farmerStartGap: 150, // px between the farmer's hands and the turkey's tail
  farmerCatchGap: 0, // gap at or below this means the farmer grabs the turkey
  farmerRecoverPerSecond: 14, // gap the turkey wins back per clean second
  hitGapLoss: 55, // gap lost on every stumble
  maxHearts: 3,
};

export const SCORE = {
  perMeter: 1,
  corn: 10,
  drumstick: 50,
  featherShieldSeconds: 8,
};

// The escape runs through three places, each harder than the last. A stage
// names its own scenery colours, its obstacles and how tightly they pack.
export const STAGES = [
  {
    id: 'farmyard',
    name: 'THE FARMYARD',
    fromM: 0,
    toM: 500,
    skyTop: '#ffb347',
    skyBottom: '#ffe3a3',
    sun: '#fff3c4',
    ground: '#c98f3d',
    groundDark: '#a96f27',
    grass: '#e8b64c',
    obstacleKinds: ['haybale', 'fence', 'puddle'],
    pickupChance: 0.55,
  },
  {
    id: 'cornfield',
    name: 'THE CORNFIELD',
    fromM: 500,
    toM: 1000,
    skyTop: '#ff9e57',
    skyBottom: '#ffd98a',
    sun: '#fff0b0',
    ground: '#b97f2e',
    groundDark: '#96631f',
    grass: '#d9a83e',
    obstacleKinds: ['haybale', 'fence', 'branch', 'pumpkin'],
    pickupChance: 0.6,
  },
  {
    id: 'kitchen',
    name: 'THE FARMHOUSE KITCHEN',
    fromM: 1000,
    toM: 1500,
    skyTop: '#7a4a2b',
    skyBottom: '#c97e46',
    sun: '#ffd27a',
    ground: '#8a5a30',
    groundDark: '#6e4522',
    grass: '#a8763e',
    obstacleKinds: ['oven', 'knife', 'fence', 'pumpkin'],
    pickupChance: 0.5,
  },
  {
    id: 'forest',
    name: 'THE FOREST GATE',
    fromM: 1500,
    toM: Infinity,
    skyTop: '#7fae5a',
    skyBottom: '#dce8a8',
    sun: '#fff0b0',
    ground: '#6a8a3e',
    groundDark: '#52702e',
    grass: '#8aa84e',
    obstacleKinds: [],
    pickupChance: 0,
  },
];

export function stageFor(distanceM) {
  for (const stage of STAGES) {
    if (distanceM < stage.toM) return stage;
  }
  return STAGES[STAGES.length - 1];
}

// Autumn palette shared by the turkey, the farmer and the interface.
export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4423',
  turkeyLight: '#c98d4e',
  turkeyRed: '#d23c2e',
  turkeyBeak: '#f2a007',
  farmerSkin: '#f2c89b',
  farmerShirt: '#3b5b8c',
  farmerOveralls: '#2e4a73',
  farmerHat: '#7a5a2e',
  hudPanel: 'rgba(43, 24, 8, 0.72)',
  hudText: '#ffe9b0',
  hudAccent: '#ffb347',
  danger: '#e33d2e',
  safe: '#7ec850',
};
