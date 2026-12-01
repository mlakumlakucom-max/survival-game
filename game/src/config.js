// Emberfall Isle — tuning constants. One place holds every number the
// designers tune, so balance changes never touch the simulation code.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600, seed: 20261201 };

// A full day lasts 100 seconds: 60 of daylight to gather, 40 of night to survive.
export const DAY_LENGTH = 100;
export const DAY_FRACTION = 0.6;

export const PLAYER = {
  radius: 16,
  speed: 230,
  maxHealth: 100,
  maxHunger: 100,
  // Hunger falls to empty in about four minutes of play.
  hungerDrain: 100 / 240,
  // Starving drains health slowly; eating a berry restores 26 hunger.
  starveDrain: 4,
  berryFood: 26,
  bandageHeal: 40,
  swingCooldown: 0.34,
  axeDamage: 12,
  axeReach: 62,
  spearDamage: 26,
  spearReach: 84,
  hurtCooldown: 0.7,
  respawnInvulnerable: 3,
};

export const RESOURCE = {
  trees: 42,
  rocks: 26,
  bushes: 20,
  treeHits: 3,
  rockHits: 3,
  woodPerTree: 4,
  stonePerRock: 4,
  berriesPerBush: 3,
  bushRegrow: 45,
};

export const ENEMY = {
  // Night N brings 3 + 2N wisps, tougher each night.
  baseCount: 3,
  perWave: 2,
  baseHealth: 30,
  healthPerWave: 6,
  speed: 92,
  speedPerWave: 4,
  radius: 15,
  touchDamage: 9,
  attackCooldown: 0.9,
  // A wisp that wanders into campfire light burns.
  fireDamage: 14,
  fireRadius: 150,
};

export const SCORE = {
  wood: 5,
  stone: 5,
  berry: 5,
  craft: 25,
  kill: 20,
  daySurvived: 100,
  waveCleared: 60,
};

// Weather: a rain shower rolls in at random, roughly one day in three.
export const WEATHER = { rainChancePerDay: 0.35, rainLength: 22 };

export const COLORS = {
  grassA: '#5d8a4a',
  grassB: '#527d41',
  sand: '#d9c184',
  water: '#2e6f8e',
  deepWater: '#245a75',
  treeTrunk: '#6b4a2f',
  treeLeaf: '#2f6b2f',
  treeLeafLight: '#3f8540',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berry: '#c0392b',
  fireCore: '#ffd23f',
  fireMid: '#ff7b24',
  wisp: '#a06be8',
  wispEye: '#f4e9ff',
};
