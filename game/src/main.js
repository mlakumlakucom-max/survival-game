// Emberfall Isle — the game itself: state, the update loop, gathering,
// combat, crafting, scoring, and the three lives between Wren and the isle.
import { VIEW, WORLD, DAY_LENGTH, PLAYER, SCORE, ENEMY } from './config.js';
import { World, EVENT_DAY, EVENT_NIGHT, EVENT_OVER, KIND_TREE, KIND_ROCK, KIND_BUSH } from './world.js';
import { Player, inSwingArc } from './player.js';
import { Inventory, RECIPES } from './crafting.js';
import { WispSwarm } from './enemies.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.input.onFirstGesture = () => this.sounds.ensure();
    this.best = 0;
    try { this.best = Number(localStorage.getItem('emberfall-best') || 0); } catch (e) { /* private mode */ }
    this.reset();
    this.state = 'title';
    this.shotMode = new URLSearchParams(location.search).get('shot');
    if (this.shotMode) {
      this.state = stageShot(this.shotMode, this);
    }
  }

  reset() {
    this.world = new World((Math.random() * 0xffffffff) >>> 0);
    this.player = new Player();
    this.inventory = new Inventory();
    this.player.inventoryRef = this.inventory;
    this.wisps = new WispSwarm(this.world.seed);
    this.score = 0;
    this.kills = 0;
    this.campfiresBuilt = 0;
    this.woodGathered = 0;
    this.toasts = [];
    this.state = 'play';
    this.waveClearedPaid = false;
    this.renderer.snapTo(this.player);
  }

  toast(text) {
    this.toasts.push({ text, life: 2.2 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  addScore(points) {
    this.score += points;
  }

  tryCraft(id) {
    const recipe = this.inventory.craft(id, this.player, this.world);
    if (!recipe) {
      this.sounds.denied();
      this.toast(`Need ${Object.entries(RECIPES.find((r) => r.id === id).cost).map(([k, v]) => `${v} ${k}`).join(', ')}`);
      return;
    }
    if (id === 'campfire') this.campfiresBuilt += 1;
    this.addScore(SCORE.craft);
    this.sounds.craft();
    this.toast(`${recipe.name} crafted!  +${SCORE.craft}`);
  }

  pickBerries() {
    const p = this.player;
    for (const r of this.world.resources) {
      if (r.kind !== KIND_BUSH || r.berries <= 0) continue;
      if (Math.hypot(r.x - p.x, r.y - p.y) > p.reach + r.radius) continue;
      const taken = r.berries;
      r.berries = 0;
      r.regrow = 0;
      this.inventory.add('berry', taken);
      this.addScore(SCORE.berry * taken);
      this.sounds.pickup();
      this.toast(`+${taken} berries`);
      return;
    }
  }

  /** Resolve one swing against the nearest thing in the arc. */
  resolveSwing() {
    const p = this.player;
    // Wisps first: a swing that can save her life should land on the threat.
    for (const w of this.wisps.wisps) {
      if (!inSwingArc(p, w)) continue;
      w.health -= p.damage;
      w.flash = 0.15;
      this.sounds.wispHit();
      if (w.health <= 0) {
        this.kills += 1;
        this.addScore(SCORE.kill);
        this.sounds.wispDie();
        this.toast(`Wisp banished!  +${SCORE.kill}`);
        if (Math.random() < 0.3) {
          this.inventory.add('berry', 1);
          this.toast('The wisp dropped a berry');
        }
      }
      return;
    }
    for (const r of this.world.resources) {
      if (r.kind === KIND_BUSH) continue;
      if (r.hitsLeft <= 0) continue;
      if (!inSwingArc(p, r)) continue;
      r.hitsLeft -= 1;
      r.hits += 1;
      if (r.kind === KIND_TREE) {
        this.sounds.chop();
        this.renderer.shake = 3;
      } else {
        this.sounds.mine();
        this.renderer.shake = 3;
      }
      if (r.hitsLeft <= 0) {
        if (r.kind === KIND_TREE) {
          this.inventory.add('wood', 4);
          this.woodGathered += 4;
          this.addScore(SCORE.wood * 4);
          this.toast('+4 wood');
        } else {
          this.inventory.add('stone', 4);
          this.addScore(SCORE.stone * 4);
          this.toast('+4 stone');
        }
        this.sounds.pickup();
        // The island regrows: a fresh tree or rock sprouts elsewhere.
        this.regrowResource(r.kind);
      }
      return;
    }
  }

  regrowResource(kind) {
    const spot = this.world.resources.find((r) => r.kind === kind && r.hitsLeft <= 0);
    if (!spot) return;
    const x = 140 + Math.random() * (WORLD.width - 280);
    const y = 140 + Math.random() * (WORLD.height - 280);
    if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 150) return;
    spot.x = x;
    spot.y = y;
    spot.hitsLeft = 3;
    spot.hits = 0;
  }

  loseLife() {
    this.sounds.hurt();
    this.renderer.shake = 8;
    if (this.player.respawn(this.world)) {
      this.toast('A life lost — you wake by the fire');
    } else {
      this.state = 'over';
      this.sounds.gameOver();
      if (this.score > this.best) {
        this.best = this.score;
        try { localStorage.setItem('emberfall-best', String(this.best)); } catch (e) { /* private mode */ }
      }
    }
  }

  step(dt, pilot) {
    const p = this.player;
    // Movement and aim, from the player or the screenshot autopilot.
    const mv = pilot ? pilot.move : this.input.moveVector();
    p.move(mv.x, mv.y, dt);
    if (pilot) {
      // The autopilot aims inside its own steering.
    } else {
      p.aimAt(this.input.mouseX + this.renderer.camera.x, this.input.mouseY + this.renderer.camera.y);
    }
    if ((pilot && pilot.swing) || (!pilot && (this.input.clicked || this.input.mouseDown))) {
      if (p.trySwing()) {
        // The hit lands mid-swing; resolve it on the next frames.
        this.swingPending = true;
      }
    }
    if (this.swingPending && p.swingActive()) {
      this.swingPending = false;
      this.resolveSwing();
    }
    if ((pilot && pilot.pick) || (!pilot && this.input.wasPressed('e'))) this.pickBerries();
    if (!pilot && this.input.wasPressed('q')) {
      if (p.eatBerry()) {
        this.sounds.eat();
        this.toast('Ate a berry  +hunger');
      }
    }
    if (!pilot) {
      for (const recipe of RECIPES) {
        if (this.input.wasPressed(recipe.key)) this.tryCraft(recipe.id);
      }
    } else if (pilot.craft) {
      this.tryCraft(pilot.craft);
    }
    p.update(dt);
    const events = this.world.update(dt);
    if (events & EVENT_DAY) {
      this.addScore(SCORE.daySurvived);
      this.sounds.dawn();
      this.toast(`Day ${this.world.day} — you survived the night!  +${SCORE.daySurvived}`);
      this.waveClearedPaid = false;
    }
    if (events & EVENT_NIGHT) {
      this.wisps.beginWave(this.world.day);
      this.sounds.dusk();
      this.toast(`Night ${this.world.day} — the wisps are coming!`);
    }
    // Daytime safety: any stragglers dissolve at dawn.
    if (!this.world.isNight) this.wisps.wisps = [];
    this.wisps.update(dt, p, this.world, (dmg) => {
      if (p.hurt(dmg)) this.sounds.hurt();
    });
    if (this.world.isNight && this.wisps.cleared && !this.waveClearedPaid) {
      this.waveClearedPaid = true;
      this.addScore(SCORE.waveCleared);
      this.toast(`Wave cleared!  +${SCORE.waveCleared}`);
    }
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (!p.alive) this.loseLife();
    if (!pilot) this.input.endFrame();
  }

  frame(dt) {
    if (this.state === 'title') {
      if (this.input.clicked || this.input.wasPressed('enter')) {
        this.state = 'play';
        this.sounds.ensure();
        this.sounds.dawn();
      }
      this.world.update(dt * 0.25);
      this.renderer.follow(this.player, dt);
      this.input.endFrame();
      return;
    }
    if (this.state === 'over') {
      if (this.input.wasPressed('r') || this.input.clicked) {
        this.reset();
        this.state = 'play';
      }
      this.input.endFrame();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.wasPressed('p') || this.input.wasPressed('escape')) this.state = 'play';
      this.input.endFrame();
      return;
    }
    if (this.input.wasPressed('p') || this.input.wasPressed('escape')) {
      this.state = 'paused';
      this.input.endFrame();
      return;
    }
    if (this.input.wasPressed('m')) this.sounds.muted = !this.sounds.muted;
    this.step(dt, null);
    this.renderer.follow(this.player, dt);
  }
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const game = new Game(canvas);
  window.__emberfall = game; // debug handle: inspect live state from the console
  const status = document.getElementById('status');
  let last = performance.now();
  function loop(now) {
    // Clamp both ways: a frame timestamp that predates the last one (the
    // compositor clock can lag the performance clock on the first frame)
    // must never step the world backwards.
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    game.frame(dt);
    game.renderer.draw(game);
    if (status) {
      status.textContent = `Score ${game.score}, day ${game.world.day}, ${game.world.isNight ? 'night' : 'day'}, health ${Math.round(game.player.health)}, hunger ${Math.round(game.player.hunger)}, lives ${game.player.lives}.`;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

boot();
