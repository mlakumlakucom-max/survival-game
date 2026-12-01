// Emberfall Isle — all drawing: the island, the castaway, the wisps, the
// campfire light, and the HUD in the same hand-drawn art as the world.
import { VIEW, WORLD, COLORS } from './config.js';
import { RECIPES } from './crafting.js';
import { KIND_TREE, KIND_ROCK, KIND_BUSH } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(10,14,10,0.65)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#2c2c26';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  if (label) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0 };
    this.shake = 0;
    // The night overlay lives on its own canvas: the darkness is painted
    // there and the light holes are punched out of it, so the ground and
    // the creatures underneath are never erased.
    this.nightCanvas = document.createElement('canvas');
    this.nightCanvas.width = VIEW.width;
    this.nightCanvas.height = VIEW.height;
    this.nightCtx = this.nightCanvas.getContext('2d');
    this.rainDrops = [];
    for (let i = 0; i < 120; i += 1) {
      this.rainDrops.push({ x: Math.random() * VIEW.width, y: Math.random() * VIEW.height, speed: 520 + Math.random() * 180 });
    }
  }

  follow(player, dt) {
    const tx = player.x - VIEW.width / 2;
    const ty = player.y - VIEW.height / 2;
    this.camera.x += (tx - this.camera.x) * Math.min(1, dt * 5);
    this.camera.y += (ty - this.camera.y) * Math.min(1, dt * 5);
    this.camera.x = Math.max(-80, Math.min(WORLD.width - VIEW.width + 80, this.camera.x));
    this.camera.y = Math.max(-80, Math.min(WORLD.height - VIEW.height + 80, this.camera.y));
  }

  snapTo(player) {
    this.camera.x = player.x - VIEW.width / 2;
    this.camera.y = player.y - VIEW.height / 2;
    this.camera.x = Math.max(-80, Math.min(WORLD.width - VIEW.width + 80, this.camera.x));
    this.camera.y = Math.max(-80, Math.min(WORLD.height - VIEW.height + 80, this.camera.y));
  }

  draw(game) {
    const ctx = this.ctx;
    const { world, player, wisps, score, state } = game;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake = Math.max(0, this.shake - 30 * 0.016);
    }
    this.drawGround(ctx, world);
    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);
    this.drawResources(ctx, world);
    this.drawCampfires(ctx, world);
    this.drawWisps(ctx, wisps);
    this.drawPlayer(ctx, player);
    ctx.restore();
    this.drawWeather(ctx, world);
    this.drawNight(ctx, world, game);
    this.drawHud(ctx, game);
    if (state === 'title') this.drawTitle(ctx, game);
    if (state === 'over') this.drawGameOver(ctx, game);
    if (state === 'paused') this.drawPaused(ctx);
    ctx.restore();
  }

  drawGround(ctx, world) {
    // Water around the island, then sand, then grass.
    ctx.fillStyle = COLORS.deepWater;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const sx = -this.camera.x;
    const sy = -this.camera.y;
    ctx.fillStyle = COLORS.water;
    ctx.beginPath();
    ctx.ellipse(sx + WORLD.width / 2, sy + WORLD.height / 2, WORLD.width / 2 + 46, WORLD.height / 2 + 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath();
    ctx.ellipse(sx + WORLD.width / 2, sy + WORLD.height / 2, WORLD.width / 2 + 14, WORLD.height / 2 + 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Grass with two-tone patches.
    ctx.fillStyle = COLORS.grassA;
    ctx.beginPath();
    ctx.ellipse(sx + WORLD.width / 2, sy + WORLD.height / 2, WORLD.width / 2 - 34, WORLD.height / 2 - 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.grassB;
    for (const t of world.grassTufts) {
      if (t.shade < 0.35) continue;
      const x = t.x - this.camera.x;
      const y = t.y - this.camera.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      ctx.beginPath();
      ctx.arc(x, y, t.size * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass blades.
    ctx.strokeStyle = 'rgba(38,90,32,0.55)';
    ctx.lineWidth = 1.5;
    for (const t of world.grassTufts) {
      const x = t.x - this.camera.x;
      const y = t.y - this.camera.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - t.size);
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 6, y - t.size * 0.8);
      ctx.stroke();
    }
    // Drifting clouds cast soft shade.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (const c of world.clouds) {
      const x = c.x - this.camera.x;
      const y = c.y - this.camera.y;
      if (x < -c.size || x > VIEW.width + c.size) continue;
      ctx.beginPath();
      ctx.ellipse(x, y, c.size, c.size * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawResources(ctx, world) {
    for (const r of world.resources) {
      if (r.x < this.camera.x - 80 || r.x > this.camera.x + VIEW.width + 80) continue;
      if (r.y < this.camera.y - 80 || r.y > this.camera.y + VIEW.height + 80) continue;
      if (r.kind === KIND_TREE) this.drawTree(ctx, r, world.time);
      else if (r.kind === KIND_ROCK) this.drawRock(ctx, r);
      else this.drawBush(ctx, r);
    }
  }

  drawTree(ctx, tree, time) {
    const sway = Math.sin(time * 0.8 + tree.sway) * 2;
    ctx.fillStyle = COLORS.treeTrunk;
    ctx.fillRect(tree.x - 5, tree.y - 6, 10, 26);
    ctx.fillStyle = COLORS.treeLeaf;
    ctx.beginPath();
    ctx.arc(tree.x + sway, tree.y - 22, 24, 0, Math.PI * 2);
    ctx.arc(tree.x - 14 + sway, tree.y - 8, 16, 0, Math.PI * 2);
    ctx.arc(tree.x + 15 + sway, tree.y - 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.treeLeafLight;
    ctx.beginPath();
    ctx.arc(tree.x - 6 + sway, tree.y - 28, 11, 0, Math.PI * 2);
    ctx.fill();
    if (tree.hitsLeft < 3) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✕'.repeat(3 - tree.hitsLeft), tree.x, tree.y - 52);
    }
  }

  drawRock(ctx, rock) {
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y + 4, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.ellipse(rock.x - 3, rock.y, 22, 15, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.ellipse(rock.x - 8, rock.y - 5, 9, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (rock.hitsLeft < 3) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✕'.repeat(3 - rock.hitsLeft), rock.x, rock.y - 26);
    }
  }

  drawBush(ctx, bush) {
    ctx.fillStyle = '#2c5e2c';
    ctx.beginPath();
    ctx.arc(bush.x, bush.y, 20, 0, Math.PI * 2);
    ctx.arc(bush.x - 13, bush.y + 6, 13, 0, Math.PI * 2);
    ctx.arc(bush.x + 13, bush.y + 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.berry;
    for (let i = 0; i < bush.berries; i += 1) {
      const a = -0.6 + i * 0.55;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 11, bush.y - 4 + Math.sin(a) * 9, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCampfires(ctx, world) {
    for (const f of world.campfires) {
      const flick = Math.sin(f.flame * 9) * 3 + Math.sin(f.flame * 23) * 1.5;
      // Warm light pool on the ground.
      const glow = ctx.createRadialGradient(f.x, f.y, 8, f.x, f.y, 150);
      glow.addColorStop(0, 'rgba(255,180,60,0.35)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 150, 0, Math.PI * 2);
      ctx.fill();
      // Stone ring.
      ctx.fillStyle = COLORS.rockDark;
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs and flame.
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(f.x - 12, f.y + 6); ctx.lineTo(f.x + 12, f.y - 4);
      ctx.moveTo(f.x + 12, f.y + 6); ctx.lineTo(f.x - 12, f.y - 4);
      ctx.stroke();
      ctx.fillStyle = COLORS.fireMid;
      ctx.beginPath();
      ctx.moveTo(f.x - 10, f.y + 2);
      ctx.quadraticCurveTo(f.x - 6, f.y - 22 - flick, f.x, f.y - 30 - flick);
      ctx.quadraticCurveTo(f.x + 6, f.y - 22 - flick, f.x + 10, f.y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.fireCore;
      ctx.beginPath();
      ctx.moveTo(f.x - 5, f.y + 2);
      ctx.quadraticCurveTo(f.x - 3, f.y - 12 - flick, f.x, f.y - 18 - flick);
      ctx.quadraticCurveTo(f.x + 3, f.y - 12 - flick, f.x + 5, f.y + 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawWisps(ctx, swarm) {
    for (const w of swarm.wisps) {
      const bob = Math.sin(w.wobble * 2) * 3;
      const glow = ctx.createRadialGradient(w.x, w.y + bob, 4, w.x, w.y + bob, 46);
      glow.addColorStop(0, 'rgba(160,107,232,0.5)');
      glow.addColorStop(1, 'rgba(160,107,232,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(w.x, w.y + bob, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = w.flash > 0 ? '#e8d5ff' : COLORS.wisp;
      ctx.beginPath();
      ctx.arc(w.x, w.y + bob, w.radius, 0, Math.PI * 2);
      ctx.fill();
      // Ragged tail.
      ctx.beginPath();
      ctx.moveTo(w.x - w.radius * 0.7, w.y + bob + 6);
      ctx.quadraticCurveTo(w.x - 6, w.y + bob + 26, w.x + 2, w.y + bob + 18);
      ctx.quadraticCurveTo(w.x + 8, w.y + bob + 26, w.x + w.radius * 0.7, w.y + bob + 6);
      ctx.closePath();
      ctx.fill();
      // Eyes.
      ctx.fillStyle = COLORS.wispEye;
      ctx.beginPath();
      ctx.arc(w.x - 6, w.y + bob - 3, 3.5, 0, Math.PI * 2);
      ctx.arc(w.x + 6, w.y + bob - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a1145';
      ctx.beginPath();
      ctx.arc(w.x - 6, w.y + bob - 3, 1.6, 0, Math.PI * 2);
      ctx.arc(w.x + 6, w.y + bob - 3, 1.6, 0, Math.PI * 2);
      ctx.fill();
      // Health sliver.
      if (w.health < w.maxHealth) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(w.x - 16, w.y + bob - w.radius - 10, 32, 5);
        ctx.fillStyle = '#c77dff';
        ctx.fillRect(w.x - 16, w.y + bob - w.radius - 10, 32 * (w.health / w.maxHealth), 5);
      }
    }
  }

  drawPlayer(ctx, player) {
    const p = player;
    const bob = p.moving ? Math.sin(p.walkCycle) * 2 : Math.sin(Date.now() / 500) * 1;
    const blink = p.invulnerable > 0 && Math.floor(Date.now() / 120) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    // Torch light.
    if (p.hasTorch) {
      const glow = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, 130);
      glow.addColorStop(0, 'rgba(255,190,80,0.28)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 130, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body: teal tunic, hood, satchel.
    ctx.fillStyle = '#2e7d6b';
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob * 0.4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(p.x - 12, p.y - 2 + bob * 0.4, 24, 5);
    // Head and hood.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 12 + bob * 0.4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e7d6b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 13 + bob * 0.4, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(p.x - 3.5, p.y - 12 + bob * 0.4, 1.6, 0, Math.PI * 2);
    ctx.arc(p.x + 3.5, p.y - 12 + bob * 0.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // Swing: axe or spear sweeping through the facing arc.
    if (p.swingTimer > 0) {
      const prog = 1 - p.swingTimer / 0.34;
      const ang = p.swingAngle - 0.9 + prog * 1.8;
      const len = p.reach;
      const hx = p.x + Math.cos(ang) * len;
      const hy = p.y + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, len * 0.8, p.swingAngle - 0.9, ang);
      ctx.stroke();
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = p.hasSpear ? '#c9ced6' : '#9aa0ab';
      ctx.beginPath();
      ctx.arc(hx, hy, p.hasSpear ? 5 : 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Resting tool at the hip, pointing where she faces.
      const hx = p.x + Math.cos(p.facing) * 20;
      const hy = p.y + Math.sin(p.facing) * 20;
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 4);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Hurt flash ring.
    if (p.hurtTimer > 0.45) {
      ctx.strokeStyle = 'rgba(255,60,60,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawWeather(ctx, world) {
    if (world.rain <= 0) return;
    ctx.strokeStyle = 'rgba(180,200,220,0.45)';
    ctx.lineWidth = 1.5;
    for (const d of this.rainDrops) {
      const y = (d.y + world.time * d.speed) % (VIEW.height + 20);
      ctx.beginPath();
      ctx.moveTo(d.x, y);
      ctx.lineTo(d.x - 4, y + 14);
      ctx.stroke();
    }
  }

  drawNight(ctx, world, game) {
    const dark = world.darkness();
    if (dark <= 0.01) return;
    const nctx = this.nightCtx;
    nctx.clearRect(0, 0, VIEW.width, VIEW.height);
    nctx.fillStyle = `rgba(8,12,38,${(dark * 0.55).toFixed(3)})`;
    nctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Punch light holes out of the darkness only.
    nctx.globalCompositeOperation = 'destination-out';
    const holes = [];
    for (const f of world.campfires) holes.push({ x: f.x - this.camera.x, y: f.y - this.camera.y, r: 170 });
    if (game.player.hasTorch) holes.push({ x: game.player.x - this.camera.x, y: game.player.y - this.camera.y, r: 140 });
    holes.push({ x: game.player.x - this.camera.x, y: game.player.y - this.camera.y, r: 90 });
    for (const h of holes) {
      const g = nctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      nctx.fillStyle = g;
      nctx.beginPath();
      nctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      nctx.fill();
    }
    nctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.nightCanvas, 0, 0);
    // Moon.
    if (dark > 0.4) {
      ctx.fillStyle = 'rgba(240,238,210,0.9)';
      ctx.beginPath();
      ctx.arc(VIEW.width - 110, 70, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,198,170,0.9)';
      ctx.beginPath();
      ctx.arc(VIEW.width - 118, 64, 5, 0, Math.PI * 2);
      ctx.arc(VIEW.width - 102, 78, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fireflies.
    ctx.fillStyle = 'rgba(220,255,150,0.8)';
    for (let i = 0; i < 14; i += 1) {
      const fx = (i * 173 + world.time * 12) % VIEW.width;
      const fy = 120 + ((i * 97) % 420) + Math.sin(world.time * 0.7 + i) * 18;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(world.time * 2 + i * 1.7);
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, game) {
    const { world, player, inventory, score, wisps } = game;
    ctx.textBaseline = 'alphabetic';
    // Top bar: a dark ribbon the HUD sits on.
    ctx.fillStyle = 'rgba(12,18,12,0.72)';
    roundRect(ctx, 10, 8, VIEW.width - 20, 64, 12);
    ctx.fill();
    // Lives: three hearts, top-left corner.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < 3; i += 1) {
      const x = 30 + i * 30;
      const y = 46;
      ctx.fillStyle = i < player.lives ? '#e84545' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.bezierCurveTo(x - 9, y - 3, x - 5, y - 10, x, y - 4);
      ctx.bezierCurveTo(x + 5, y - 10, x + 9, y - 3, x, y + 6);
      ctx.fill();
    }
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`SCORE ${score}`, VIEW.width / 2, 38);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.fillText('Emberfall Isle', VIEW.width / 2, 58);
    // Day / wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(world.isNight ? `NIGHT ${world.day}  •  WAVE ${wisps.wave}` : `DAY ${world.day}`, VIEW.width - 24, 32);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = world.isNight ? '#c77dff' : '#ffd23f';
    const phase = world.isNight ? `Wisps left: ${wisps.remaining}` : 'Gather before dark!';
    ctx.fillText(phase, VIEW.width - 24, 54);
    // Day-night dial: a small sun/moon arc under the top bar, right side.
    const dx = VIEW.width - 60;
    const dy = 96;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dx, dy, 22, Math.PI, 0);
    ctx.stroke();
    const p = world.dayProgress();
    const ang = Math.PI + p * Math.PI;
    const ox = dx + Math.cos(ang) * 22;
    const oy = dy + Math.sin(ang) * 22;
    ctx.fillStyle = world.isNight ? '#e8e4c8' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(ox, oy, 7, 0, Math.PI * 2);
    ctx.fill();
    // Health and hunger bars, bottom-left.
    bar(ctx, 24, VIEW.height - 58, 220, 16, player.health / 100, '#e84545', 'HEALTH');
    bar(ctx, 24, VIEW.height - 34, 220, 16, player.hunger / 100, '#f39c12', 'HUNGER');
    // Inventory pouch, bottom centre.
    const slots = [
      { label: 'Wood', value: inventory.wood, dot: '#b07a3f' },
      { label: 'Stone', value: inventory.stone, dot: '#9a9aa2' },
      { label: 'Berries', value: inventory.berry, dot: '#c0392b' },
      { label: 'Torch', value: inventory.torch ? 'YES' : '—', dot: '#ffd23f' },
      { label: 'Spear', value: inventory.spear ? 'YES' : '—', dot: '#c9ced6' },
    ];
    const slotW = 96;
    const invX = VIEW.width / 2 - (slots.length * slotW) / 2;
    ctx.fillStyle = 'rgba(12,18,12,0.72)';
    roundRect(ctx, invX - 8, VIEW.height - 62, slots.length * slotW + 16, 52, 10);
    ctx.fill();
    slots.forEach((s, i) => {
      const x = invX + i * slotW;
      ctx.fillStyle = s.dot;
      ctx.beginPath();
      ctx.arc(x + slotW / 2, VIEW.height - 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, x + slotW / 2, VIEW.height - 40);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(String(s.value), x + slotW / 2, VIEW.height - 20);
    });
    // Crafting recipes, above the inventory so nothing overlaps.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('CRAFT  [1] Campfire 5 wood 3 stone   [2] Torch 2 wood   [3] Spear 3 wood 2 stone   [4] Bandage 2 berries', VIEW.width - 24, VIEW.height - 76);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('WASD move  •  Click swing  •  E pick berries  •  Q eat  •  P pause', VIEW.width - 24, VIEW.height - 24);
    // Toasts (pickups, crafts, warnings) fade above the craft line.
    ctx.textAlign = 'center';
    game.toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life / 0.6));
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(t.text, VIEW.width / 2, VIEW.height - 118 - i * 22);
    });
    ctx.globalAlpha = 1;
    // Low-health warning.
    if (player.health <= 30 && player.health > 0) {
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(Date.now() / 200);
      ctx.fillStyle = '#e84545';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.globalAlpha = 1;
    }
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(10,14,10,0.82)';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 16);
    ctx.stroke();
  }

  drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(8,12,20,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(ctx, VIEW.width / 2 - 330, 130, 660, 430);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('EMBERFALL ISLE', VIEW.width / 2, 200);
    ctx.fillStyle = '#fff';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('A castaway. An island. One long night after another.', VIEW.width / 2, 232);
    ctx.font = '15px sans-serif';
    const lines = [
      'Gather wood, stone and berries by day — chop trees, mine rocks, pick bushes.',
      'Craft a campfire (1), a torch (2), a spear (3) or a bandage (4).',
      'When night falls the shade wisps come in waves. Fire is your friend.',
      'Eat berries (Q) to stay fed. Lose all 3 lives and the isle keeps you.',
      '',
      'WASD / arrows — move      Mouse — aim      Click — swing axe',
      'E — pick berries      Q — eat      P — pause      M — mute',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 272 + i * 26));
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Click or press Enter to begin', VIEW.width / 2, 520);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.fillText(`Best score: ${game.best}`, VIEW.width / 2, 546);
  }

  drawGameOver(ctx, game) {
    ctx.fillStyle = 'rgba(10,6,16,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(ctx, VIEW.width / 2 - 300, 170, 600, 360);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c77dff';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('THE ISLE KEEPS YOU', VIEW.width / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '18px sans-serif';
    ctx.fillText(`Wren survived ${game.world.day - 1} ${game.world.day - 1 === 1 ? 'day' : 'days'} on Emberfall Isle.`, VIEW.width / 2, 282);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`FINAL SCORE  ${game.score}`, VIEW.width / 2, 332);
    ctx.fillStyle = '#fff';
    ctx.font = '15px sans-serif';
    ctx.fillText(`Wisps banished: ${game.kills}      Campfires built: ${game.campfiresBuilt}      Wood gathered: ${game.woodGathered}`, VIEW.width / 2, 372);
    ctx.fillText(`Best score: ${game.best}`, VIEW.width / 2, 400);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Press R or click to play again', VIEW.width / 2, 452);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px sans-serif';
    ctx.fillText('Tip: build a campfire before dusk — wisps burn in its light.', VIEW.width / 2, 486);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(8,12,20,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press P to keep surviving', VIEW.width / 2, VIEW.height / 2 + 36);
  }
}
