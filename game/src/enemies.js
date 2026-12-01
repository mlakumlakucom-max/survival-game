// Emberfall Isle — the night's threat: shade wisps. Each night a wave
// rises from the dark edge of the island and hunts the player; dawn ends it.
import { WORLD, ENEMY } from './config.js';
import { mulberry32, range, clamp } from './random.js';

export class WispSwarm {
  constructor(seed) {
    this.rng = mulberry32(seed ^ 0x9e3779b9);
    this.wisps = [];
    this.wave = 0;
    this.spawnedThisNight = 0;
    this.spawnQueue = 0;
    this.spawnTimer = 0;
  }

  /** Night falls: queue the wave for this night. */
  beginWave(waveNumber) {
    this.wave = waveNumber;
    this.spawnQueue = ENEMY.baseCount + ENEMY.perWave * waveNumber;
    this.spawnedThisNight = 0;
    this.spawnTimer = 0.5;
  }

  spawnOne(player) {
    const angle = range(this.rng, 0, Math.PI * 2);
    // Rise from just beyond the player's sight, on the island's edge.
    const radius = range(this.rng, 420, 620);
    const x = clamp(player.x + Math.cos(angle) * radius, 80, WORLD.width - 80);
    const y = clamp(player.y + Math.sin(angle) * radius, 80, WORLD.height - 80);
    const health = ENEMY.baseHealth + ENEMY.healthPerWave * this.wave;
    this.wisps.push({
      x, y,
      health,
      maxHealth: health,
      speed: ENEMY.speed + ENEMY.speedPerWave * this.wave + range(this.rng, -8, 8),
      radius: ENEMY.radius,
      wobble: range(this.rng, 0, Math.PI * 2),
      attackTimer: 0,
      flash: 0,
      fireTimer: 0,
    });
    this.spawnedThisNight += 1;
  }

  get remaining() {
    return this.spawnQueue + this.wisps.length;
  }

  get cleared() {
    return this.spawnQueue === 0 && this.wisps.length === 0;
  }

  update(dt, player, world, onTouch) {
    if (this.spawnQueue > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnOne(player);
        this.spawnQueue -= 1;
        this.spawnTimer = 0.9;
      }
    }
    for (const w of this.wisps) {
      w.wobble += dt * 3;
      w.flash = Math.max(0, w.flash - dt);
      w.attackTimer = Math.max(0, w.attackTimer - dt);
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const wob = Math.sin(w.wobble) * 0.5;
      const mx = dx / d + Math.cos(w.wobble) * wob * 0.4;
      const my = dy / d + Math.sin(w.wobble) * wob * 0.4;
      const ml = Math.hypot(mx, my) || 1;
      w.x = clamp(w.x + (mx / ml) * w.speed * dt, 60, WORLD.width - 60);
      w.y = clamp(w.y + (my / ml) * w.speed * dt, 60, WORLD.height - 60);
      // Campfire light burns wisps that drift too close.
      w.fireTimer -= dt;
      for (const f of world.campfires) {
        if (Math.hypot(w.x - f.x, w.y - f.y) < ENEMY.fireRadius && w.fireTimer <= 0) {
          w.health -= ENEMY.fireDamage;
          w.flash = 0.15;
          w.fireTimer = 1;
        }
      }
      if (d < w.radius + 16 && w.attackTimer <= 0) {
        w.attackTimer = ENEMY.attackCooldown;
        onTouch(ENEMY.touchDamage);
      }
    }
    // The dead dissolve; the living stay in the list.
    this.wisps = this.wisps.filter((w) => w.health > 0);
  }
}
