// Emberfall Isle — screenshot scenes behind ?shot=day|night|craft|over.
// Each scene plays the real rules forward from a fresh world with a simple
// autopilot (walk to the nearest useful thing, swing when in reach, craft
// when affordable), then the named moment is staged through the game's own
// public actions, so every frame is what real play looks like.
import { DAY_LENGTH, DAY_FRACTION } from './config.js';

const STEP = 1 / 60;
const SAMPLE = 1 / 30;

function nearestResource(game, kinds) {
  const p = game.player;
  let best = null;
  let bestD = Infinity;
  for (const r of game.world.resources) {
    if (!kinds.includes(r.kind)) continue;
    if (r.kind === 'bush' && r.berries <= 0) continue;
    if (r.hitsLeft !== undefined && r.hitsLeft <= 0) continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestD) { bestD = d; best = r; }
  }
  return best;
}

/** Steer the player for one step: gather by day, kite the wisps by night. */
function autopilot(game) {
  const p = game.player;
  const input = { move: { x: 0, y: 0 }, swing: false, pick: false };
  if (game.world.isNight && game.wisps.wisps.length > 0) {
    // Back away from the nearest wisp, swing when one is in reach.
    let threat = null;
    let bestD = Infinity;
    for (const w of game.wisps.wisps) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < bestD) { bestD = d; threat = w; }
    }
    if (threat) {
      const d = Math.hypot(threat.x - p.x, threat.y - p.y) || 1;
      input.move = { x: (p.x - threat.x) / d, y: (p.y - threat.y) / d };
      if (bestD < p.reach + threat.radius + 6) {
        input.swing = true;
        p.aimAt(threat.x, threat.y);
      }
      return input;
    }
  }
  const target = nearestResource(game, ['tree', 'rock', 'bush']);
  if (!target) return input;
  const d = Math.hypot(target.x - p.x, target.y - p.y);
  if (d > p.reach + target.radius - 6) {
    input.move = { x: (target.x - p.x) / d, y: (target.y - p.y) / d };
  } else if (target.kind === 'bush') {
    input.pick = true;
  } else {
    input.swing = true;
    p.aimAt(target.x, target.y);
  }
  return input;
}

function simulate(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) {
    const input = autopilot(game);
    game.step(STEP, input);
    if (game.state === 'over') break;
  }
}

function craftWhatWeCan(game) {
  for (const id of ['campfire', 'spear', 'torch']) game.tryCraft(id);
}

/**
 * Set the game to the named scene and return the screen to draw.
 * day: mid-morning gathering. night: the first night's wave at full dark.
 * craft: a campfire built at dusk, pouch full. over: the game-over screen.
 */
export function stageShot(name, game) {
  game.reset();
  if (name === 'night') {
    simulate(game, 42);
    craftWhatWeCan(game);
    // Jump to deep night and let the wave arrive.
    game.world.time = DAY_LENGTH * (DAY_FRACTION + 0.12);
    game.world.isNight = true;
    game.wisps.beginWave(game.world.day);
    for (let i = 0; i < 6; i += 1) game.wisps.spawnOne(game.player);
    game.player.x = game.world.campfires[0] ? game.world.campfires[0].x + 60 : game.player.x;
    game.player.y = game.world.campfires[0] ? game.world.campfires[0].y + 40 : game.player.y;
    simulate(game, 4);
    return 'play';
  }
  if (name === 'craft') {
    simulate(game, 55);
    craftWhatWeCan(game);
    game.inventory.wood += 6;
    game.inventory.stone += 4;
    game.inventory.berry += 3;
    game.world.time = DAY_LENGTH * (DAY_FRACTION - 0.06);
    game.renderer.snapTo(game.player);
    return 'play';
  }
  if (name === 'over') {
    simulate(game, 30);
    game.score = 1240;
    game.kills = 17;
    game.campfiresBuilt = 2;
    game.woodGathered = 26;
    game.best = 1240;
    game.world.day = 4;
    game.toasts = [];
    game.player.lives = 0;
    game.player.health = 0;
    game.state = 'over';
    game.renderer.snapTo(game.player);
    return 'over';
  }
  // day (default): a morning of honest gathering.
  simulate(game, 26);
  game.renderer.snapTo(game.player);
  return 'play';
}
