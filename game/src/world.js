// Emberfall Isle — the world: island terrain, gatherable resources, the
// day-night clock, weather, and the campfires the player builds.
import { WORLD, DAY_LENGTH, DAY_FRACTION, RESOURCE, WEATHER } from './config.js';
import { mulberry32, range, clamp } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

export const EVENT_DAY = 1;
export const EVENT_NIGHT = 2;
export const EVENT_WAVE_CLEARED = 4;
export const EVENT_OVER = 8;

export class World {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.time = 0; // seconds since dawn of day 1
    this.day = 1;
    this.isNight = false;
    this.rain = 0; // seconds of rain left
    this.rainTimer = range(this.rng, 30, 80);
    this.campfires = [];
    this.resources = [];
    this.grassTufts = [];
    this.clouds = [];
    this.buildIsland();
  }

  buildIsland() {
    const rng = this.rng;
    // Grass tufts and pebbles scattered for texture; the island is grass
    // inside, a sand ring, and water beyond the shore.
    for (let i = 0; i < 900; i += 1) {
      this.grassTufts.push({
        x: range(rng, 60, WORLD.width - 60),
        y: range(rng, 60, WORLD.height - 60),
        shade: rng(),
        size: range(rng, 3, 7),
      });
    }
    for (let i = 0; i < 7; i += 1) {
      this.clouds.push({
        x: range(rng, 0, WORLD.width),
        y: range(rng, 0, WORLD.height * 0.6),
        speed: range(rng, 6, 14),
        size: range(rng, 90, 190),
      });
    }
    const place = (kind, count, minGap) => {
      let placed = 0;
      let guard = 0;
      while (placed < count && guard < count * 40) {
        guard += 1;
        const x = range(rng, 140, WORLD.width - 140);
        const y = range(rng, 140, WORLD.height - 140);
        // Keep the spawn clearing in the middle free.
        if (Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 150) continue;
        let clear = true;
        for (const r of this.resources) {
          if (Math.hypot(x - r.x, y - r.y) < minGap) { clear = false; break; }
        }
        if (!clear) continue;
        const base = { kind, x, y, id: this.resources.length, hits: 0, sway: rng() * Math.PI * 2 };
        if (kind === KIND_TREE) Object.assign(base, { hitsLeft: RESOURCE.treeHits, radius: 22 });
        if (kind === KIND_ROCK) Object.assign(base, { hitsLeft: RESOURCE.rockHits, radius: 24 });
        if (kind === KIND_BUSH) Object.assign(base, { berries: RESOURCE.berriesPerBush, radius: 20, regrow: 0 });
        this.resources.push(base);
        placed += 1;
      }
    };
    place(KIND_TREE, RESOURCE.trees, 110);
    place(KIND_ROCK, RESOURCE.rocks, 120);
    place(KIND_BUSH, RESOURCE.bushes, 130);
  }

  // 0 at dawn, 1 at the next dawn. Daylight is the first DAY_FRACTION.
  dayProgress() {
    return (this.time % DAY_LENGTH) / DAY_LENGTH;
  }

  // 0 = full noon light, 1 = deep night, for the sky tint and the HUD dial.
  darkness() {
    const p = this.dayProgress();
    if (p < DAY_FRACTION * 0.75) return 0;
    if (p < DAY_FRACTION) return (p - DAY_FRACTION * 0.75) / (DAY_FRACTION * 0.25) * 0.55;
    if (p < DAY_FRACTION + 0.1) return 0.55 + (p - DAY_FRACTION) / 0.1 * 0.45;
    if (p < 0.94) return 1;
    return 1 - (p - 0.94) / 0.06 * 0.55;
  }

  addCampfire(x, y) {
    const fire = { x: clamp(x, 90, WORLD.width - 90), y: clamp(y, 90, WORLD.height - 90), flame: 0 };
    this.campfires.push(fire);
    return fire;
  }

  nearestCampfire(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const f of this.campfires) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < bestD) { bestD = d; best = f; }
    }
    return best;
  }

  update(dt) {
    let events = 0;
    // Dawn is detected by the day index, never by comparing fractions:
    // a frame whose clock steps backwards must never fake a new day.
    const dayIndex = Math.floor(this.time / DAY_LENGTH);
    this.time += dt;
    const newDayIndex = Math.floor(this.time / DAY_LENGTH);
    const after = this.dayProgress();
    // Dawn: a new day begins, the wave counter rises, the player is paid.
    if (newDayIndex > dayIndex) {
      this.day += newDayIndex - dayIndex;
      this.isNight = false;
      events |= EVENT_DAY;
    }
    // Dusk: night falls and the wave begins.
    if (!this.isNight && after >= DAY_FRACTION) {
      this.isNight = true;
      events |= EVENT_NIGHT;
    }
    // Weather: rain rolls in on a timer, then clears.
    if (this.rain > 0) {
      this.rain = Math.max(0, this.rain - dt);
    } else {
      this.rainTimer -= dt;
      if (this.rainTimer <= 0) {
        this.rainTimer = range(this.rng, 60, 140);
        if (this.rng() < WEATHER.rainChancePerDay) this.rain = WEATHER.rainLength;
      }
    }
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.size > WORLD.width) c.x = -c.size;
    }
    for (const f of this.campfires) f.flame += dt;
    for (const r of this.resources) {
      if (r.kind === KIND_BUSH && r.berries < RESOURCE.berriesPerBush) {
        r.regrow += dt;
        if (r.regrow >= RESOURCE.bushRegrow) {
          r.berries = RESOURCE.berriesPerBush;
          r.regrow = 0;
        }
      }
    }
    return events;
  }
}
