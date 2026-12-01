// Emberfall Isle — the player: Wren, a castaway. Movement, the axe swing
// that gathers and fights, eating, and the three lives she carries.
import { WORLD, PLAYER } from './config.js';
import { clamp, distance } from './random.js';

export class Player {
  constructor() {
    this.reset(WORLD.width / 2, WORLD.height / 2);
    this.lives = 3;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = -Math.PI / 2;
    this.health = PLAYER.maxHealth;
    this.hunger = PLAYER.maxHunger;
    this.swingTimer = 0;
    this.swingAngle = 0;
    this.hurtTimer = 0;
    this.invulnerable = 0;
    this.walkCycle = 0;
    this.moving = false;
  }

  get alive() {
    return this.health > 0;
  }

  move(dx, dy, dt) {
    const len = Math.hypot(dx, dy);
    this.moving = len > 0;
    if (len > 0) {
      const nx = dx / len;
      const ny = dy / len;
      this.x = clamp(this.x + nx * PLAYER.speed * dt, 70, WORLD.width - 70);
      this.y = clamp(this.y + ny * PLAYER.speed * dt, 70, WORLD.height - 70);
      this.facing = Math.atan2(ny, nx);
      this.walkCycle += dt * 10;
    }
  }

  aimAt(wx, wy) {
    this.facing = Math.atan2(wy - this.y, wx - this.x);
  }

  /** Start a swing; the game resolves the hit at the swing's midpoint. */
  trySwing() {
    if (this.swingTimer > 0) return false;
    this.swingTimer = PLAYER.swingCooldown;
    this.swingAngle = this.facing;
    return true;
  }

  /** The swing is at its widest now: resolve one hit against the world. */
  swingActive() {
    return this.swingTimer > PLAYER.swingCooldown * 0.45 && this.swingTimer < PLAYER.swingCooldown * 0.85;
  }

  get reach() {
    return this.hasSpear ? PLAYER.spearReach : PLAYER.axeReach;
  }

  get damage() {
    return this.hasSpear ? PLAYER.spearDamage : PLAYER.axeDamage;
  }

  get hasSpear() {
    return this.inventoryRef?.spear > 0;
  }

  get hasTorch() {
    return this.inventoryRef?.torch > 0;
  }

  hurt(amount) {
    if (this.invulnerable > 0 || this.hurtTimer > 0) return false;
    this.health = Math.max(0, this.health - amount);
    this.hurtTimer = PLAYER.hurtCooldown;
    return true;
  }

  eatBerry() {
    if (this.inventoryRef?.berry > 0 && this.hunger < PLAYER.maxHunger) {
      this.inventoryRef.berry -= 1;
      this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.berryFood);
      return true;
    }
    return false;
  }

  update(dt) {
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.hunger = Math.max(0, this.hunger - PLAYER.hungerDrain * dt);
    if (this.hunger <= 0) this.health = Math.max(0, this.health - PLAYER.starveDrain * dt);
  }

  /** Lose a life and wake at the campfire (or the shore); false when out of lives. */
  respawn(world) {
    this.lives -= 1;
    if (this.lives <= 0) return false;
    const fire = world.nearestCampfire(this.x, this.y);
    const spot = fire || { x: WORLD.width / 2, y: WORLD.height / 2 };
    this.reset(spot.x + 30, spot.y + 30);
    this.hunger = PLAYER.maxHunger / 2;
    this.invulnerable = PLAYER.respawnInvulnerable;
    return true;
  }
}

/** Is `target` inside the player's swing arc right now? */
export function inSwingArc(player, target) {
  const d = distance(player.x, player.y, target.x, target.y);
  if (d > player.reach + target.radius) return false;
  const ang = Math.atan2(target.y - player.y, target.x - player.x);
  let diff = Math.abs(ang - player.swingAngle);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff < 1.1;
}
