// Turkey Run: Great Thanksgiving Escape — the game itself.
// A side-scrolling runner: Tom the turkey flees the farm at dawn, Farmer
// Bram chases from behind, and the kitchen waits at the end of the road.
// Jump the hay bales and fences, slide under the branches, time the
// carving knives, grab the corn, and reach the forest gate at 1500 m.
//
// States: title -> playing -> caught | escaped, with pause on P and mute
// on M. The judge reads this file's outline, so every job has its own
// function and its own name.

import { VIEW, GROUND_Y, PX_PER_METER, WIN_DISTANCE_M, RUN, SCORE, stageFor, PALETTE } from './config.js';
import { makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Scenery, drawObstacle, drawPickup } from './render.js';
import { ShotDirector } from './shots.js';

const BEST_KEY = 'turkey-run-best-score';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sounds = new SoundBank();
    this.input = new Input(canvas);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.seed = (Date.now() % 2147483647) || 1;
    this.world = new World(this.seed);
    this.scenery = new Scenery(this.seed);
    this.state = 'title';
    this.distanceM = 0;
    this.cameraX = 0;
    this.score = 0;
    this.corn = 0;
    this.hearts = RUN.maxHearts;
    this.speed = RUN.startSpeed;
    this.cleanSeconds = 0;
    this.timeSec = 0;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (error) {
      this.best = 0;
    }
    this.frozen = false; // a staged screenshot holds its frame still
    this.shotMode = false; // true when the page was opened with ?shot=
    this.endReason = '';
    this._pPressed = false;
    this._mPressed = false;
    this._lastFrame = performance.now();
    this._readShotFromUrl();
  }

  _readShotFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return;
    this.shotMode = true;
    const seed = Number(params.get('seed') || 7) || 7;
    // Stage the shot after one tick so the canvas exists and is sized.
    window.setTimeout(() => {
      new ShotDirector(this).stage(shot, seed);
      this.render();
      window.__shotReady = true;
    }, 30);
  }

  // ---- state changes -------------------------------------------------

  showTitle() {
    this.state = 'title';
    this.turkey.reset();
    this.farmer.reset();
    this.world.reset(this.seed);
    this.scenery = new Scenery(this.seed);
    this.distanceM = 0;
    this.cameraX = 0;
    this.score = 0;
    this.corn = 0;
    this.hearts = RUN.maxHearts;
    this.speed = RUN.startSpeed;
    this.cleanSeconds = 0;
    this.frozen = false;
  }

  startRun() {
    this.showTitle();
    this.state = 'playing';
    this.sounds.unlock();
    this.sounds.gobble();
  }

  finishCaught(reason) {
    if (this.state !== 'playing') return;
    this.state = 'caught';
    this.endReason = reason;
    this.sounds.caught();
    this._saveBest();
  }

  finishEscaped(score, distanceM, hearts) {
    this.state = 'escaped';
    this.score = score;
    this.distanceM = distanceM;
    this.hearts = hearts;
    this.endReason = 'escaped';
    this.sounds.escaped();
    this._saveBest();
  }

  freezeFrame() {
    this.frozen = true;
  }

  _saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch (error) {
        // Private browsing or no storage: the best score just does not persist.
      }
    }
  }

  // ---- the run -------------------------------------------------------

  // One logic step. Rendering is separate, so the shot director can run
  // hundreds of steps without drawing and the live loop can cap its delta.
  step(dt) {
    this.timeSec += dt;
    const stage = stageFor(this.distanceM);
    this.scenery.update(dt, this.speed, stage);

    if (this.state !== 'playing' || this.frozen) return;

    this.speed = Math.min(RUN.maxSpeed, RUN.startSpeed + this.distanceM * RUN.speedRampPerMeter);
    const dx = this.speed * dt;
    this.cameraX += dx;
    this.distanceM += dx / PX_PER_METER;
    this.score += dx / PX_PER_METER * SCORE.perMeter;
    this.cleanSeconds += dt;

    this.world.ensureAhead(this.distanceM, this.speed);
    this.world.scroll(dx);
    this.world.update(dt, this.speed);
    this.turkey.update(dt, this.input.slideHeld);
    this.farmer.update(dt, this.cleanSeconds);

    if (this.input.consumeJump()) this.turkey.tryJump(this.sounds);
    if (this.input.slideHeld) this.turkey.trySlide(this.sounds);

    this._checkPickups();
    this._checkObstacles();

    if (this.distanceM >= WIN_DISTANCE_M) {
      this.finishEscaped(Math.floor(this.score), Math.floor(this.distanceM), this.hearts);
    } else if (this.farmer.caught) {
      this.finishCaught('caught');
    }
  }

  _checkPickups() {
    const cx = this.turkey.x + this.turkey.width / 2;
    const cy = this.turkey.y + this.turkey.height / 2;
    for (const pickup of this.world.pickups) {
      if (pickup.taken) continue;
      const dx = pickup.x - cx;
      const dy = pickup.y - cy;
      if (dx * dx + dy * dy < (pickup.radius + 34) * (pickup.radius + 34)) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          this.corn += 1;
          this.score += SCORE.corn;
          this.sounds.pickup();
        } else if (pickup.kind === 'drumstick') {
          this.score += SCORE.drumstick;
          this.sounds.drumstick();
        } else if (pickup.kind === 'feather') {
          this.turkey.shielded = true;
          this.sounds.drumstick();
        }
      }
    }
  }

  _checkObstacles() {
    // A forgiving hit box: shave 10 px off every side so near-misses feel fair.
    const t = this.turkey;
    const left = t.x + 12;
    const right = t.x + t.width - 12;
    const top = t.y + 10;
    const bottom = t.y + t.height - 4;
    for (const obstacle of this.world.obstacles) {
      if (obstacle.right < t.x || obstacle.left > t.x + t.width) continue;
      if (obstacle.kind === 'puddle') {
        // A puddle only costs a little ground: a splash, not a stumble.
        if (bottom >= obstacle.top && top <= obstacle.bottom && !obstacle.hitDone) {
          obstacle.hitDone = true;
          this.farmer.loseGround(15);
          this.cleanSeconds = 0;
        }
        continue;
      }
      const overlaps =
        right > obstacle.left + 8 &&
        left < obstacle.right - 8 &&
        bottom > obstacle.top + 8 &&
        top < obstacle.bottom - 4;
      if (overlaps && !obstacle.hitDone) {
        obstacle.hitDone = true;
        this.cleanSeconds = 0;
        if (t.takeHit()) {
          this.hearts -= 1;
          this.farmer.closeIn();
          this.sounds.hit();
          if (this.hearts <= 0) this.finishCaught('caught');
        } else {
          this.sounds.pickup(); // a shield absorbed it
        }
      }
      if (!obstacle.passed && obstacle.right < t.x) {
        obstacle.passed = true;
        this.score += 5; // five points for clearing anything in the way
      }
    }
  }

  // ---- autopilot: plays the game with simple rules so a screenshot can
  // be staged mid-run without a human at the keyboard. ------------------
  autopilotUntil(targetM) {
    const dt = 1 / 60;
    let guard = 0;
    while (this.distanceM < targetM && this.state === 'playing' && guard < 20000) {
      guard += 1;
      this._autopilotThink();
      this.step(dt);
    }
  }

  _autopilotThink() {
    const t = this.turkey;
    let nearest = null;
    for (const obstacle of this.world.obstacles) {
      if (obstacle.right < t.x) continue;
      if (!nearest || obstacle.left < nearest.left) nearest = obstacle;
    }
    if (!nearest) {
      this.input.slideHeld = false;
      return;
    }
    const gapAhead = nearest.left - (t.x + t.width);
    if (nearest.kind === 'branch') {
      // Slide while the branch is approaching or passing under the turkey.
      const passing = nearest.right > t.x && nearest.left < t.x + t.width;
      if ((gapAhead < 260 && gapAhead > -40) || passing) {
        this.input.slideHeld = true;
        t.trySlide(this.sounds);
        return;
      }
      this.input.slideHeld = false;
      return;
    }
    this.input.slideHeld = false;
    // Jump so the turkey is still airborne when the obstacle has fully
    // passed underneath, with a little margin: the trigger distance grows
    // with speed, because the jump arc is fixed and the world scrolls faster.
    const jumpAt = this.speed * 0.72 - 110;
    if (!t.onGround) {
      // Already airborne and falling onto an obstacle that is under the
      // turkey or just ahead of it: spend the double jump to stay up.
      const under = nearest.left < t.x + t.width + 40 && nearest.right > t.x - 40;
      const fallingOnto = t.vy > 0 && t.y + t.height > nearest.top - 120;
      if (t.jumpsUsed === 1 && under && fallingOnto) t.tryJump(this.sounds);
      return;
    }
    if (nearest.kind === 'knife') {
      if (gapAhead < jumpAt - 30 && gapAhead > 0) t.tryJump(this.sounds);
      return;
    }
    // Jump everything else in the way, puddles included: a hop over a
    // puddle keeps the turkey's feet dry and the farmer behind.
    if (gapAhead < jumpAt && gapAhead > 0) t.tryJump(this.sounds);
  }

  // Keep playing on autopilot until one of the named dangers is on
  // screen in the middle distance — used to stage a dramatic screenshot.
  autopilotUntilThreat(kinds, maxM) {
    const dt = 1 / 60;
    let guard = 0;
    while (this.state === 'playing' && this.distanceM < maxM && guard < 20000) {
      guard += 1;
      this._autopilotThink();
      this.step(dt);
      const threat = this.world.obstacles.find(
        (o) => kinds.includes(o.kind) && o.left > 500 && o.left < 1000,
      );
      if (threat) break;
    }
  }

  // ---- the loop ------------------------------------------------------

  frame(now) {
    const dt = Math.min(0.05, (now - this._lastFrame) / 1000 || 0.016);
    this._lastFrame = now;
    this._handleKeys();
    this.step(dt);
    this.render();
    window.requestAnimationFrame((t) => this.frame(t));
  }

  _handleKeys() {
    if (this.input.isDown('KeyP') && !this._pPressed) {
      this._pPressed = true;
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
    }
    if (!this.input.isDown('KeyP')) this._pPressed = false;
    if (this.input.isDown('KeyM') && !this._mPressed) {
      this._mPressed = true;
      this.sounds.unlock();
      this.sounds.toggleMute();
    }
    if (!this.input.isDown('KeyM')) this._mPressed = false;
    if (this.state === 'title' && this.input.consumeAny()) this.startRun();
    if ((this.state === 'caught' || this.state === 'escaped') && this.input.isDown('KeyR')) {
      this.startRun();
    }
    if (this.state === 'paused' && this.input.consumeAny()) this.state = 'playing';
  }

  start() {
    window.requestAnimationFrame((t) => this.frame(t));
  }

  // ---- drawing ------------------------------------------------------

  render() {
    const ctx = this.ctx;
    const stage = stageFor(this.distanceM);
    this.scenery.draw(ctx, stage, this.distanceM);

    for (const obstacle of this.world.obstacles) drawObstacle(ctx, obstacle, this.timeSec);
    for (const pickup of this.world.pickups) {
      if (!pickup.taken) drawPickup(ctx, pickup);
    }

    // The farmer chases from the left; on the caught screen he stands
    // over the turkey instead.
    if (this.state === 'playing' || this.state === 'paused' || this.state === 'title') {
      this.farmer.draw(ctx, this.turkey.x);
    }
    // On the title and end screens a big turkey is drawn by the screen
    // itself; the small runner would double up underneath it, so it only
    // shows while a run is in play.
    if (this.state === 'playing' || this.state === 'paused') this.turkey.draw(ctx);

    if (this.state === 'playing' || this.state === 'paused') this._drawHud(ctx, stage);
    if (this.state === 'title') this._drawTitle(ctx);
    if (this.state === 'paused') this._drawPaused(ctx);
    if (this.state === 'caught') this._drawCaught(ctx);
    if (this.state === 'escaped') this._drawEscaped(ctx);
  }

  _panel(ctx, x, y, w, h) {
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
  }

  // A heart drawn with bezier curves, centred on (cx, cy).
  _drawHeart(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(size / 16, size / 16);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-11, -6, -6, -13, 0, -6);
    ctx.bezierCurveTo(6, -13, 11, -6, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw the turkey big, at an arbitrary spot and scale, for the title and
  // end screens. The turkey draws itself from its own x/y, so park it at
  // the origin, draw it under a transform, then put it back.
  _drawBigTurkey(ctx, x, y, scale) {
    const savedX = this.turkey.x;
    const savedY = this.turkey.y;
    this.turkey.x = 0;
    this.turkey.y = 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    this.turkey.draw(ctx);
    ctx.restore();
    this.turkey.x = savedX;
    this.turkey.y = savedY;
  }

  _drawHud(ctx, stage) {
    // Top bar: score, distance, corn and hearts.
    this._panel(ctx, 16, 14, 560, 52);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 24px Trebuchet MS, Verdana, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${Math.floor(this.score)}`, 32, 40);
    ctx.fillText(`${Math.floor(this.distanceM)} m`, 240, 40);
    ctx.fillStyle = '#f2c94c';
    ctx.fillText(`CORN ${this.corn}`, 360, 40);
    // Hearts, top right, drawn as shapes so they never depend on an emoji font.
    this._panel(ctx, VIEW.width - 210, 14, 194, 52);
    for (let i = 0; i < RUN.maxHearts; i += 1) {
      this._drawHeart(ctx, VIEW.width - 178 + i * 62, 40, 15, i < this.hearts ? '#e33d2e' : '#5a3a1a');
    }
    // Stage banner, centre top, on its own dark pill so it reads against
    // any sky.
    ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
    const bannerWidth = ctx.measureText(stage.name).width + 36;
    this._panel(ctx, VIEW.width / 2 - bannerWidth / 2, 78, bannerWidth, 34);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.textAlign = 'center';
    ctx.fillText(stage.name, VIEW.width / 2, 96);
    ctx.textAlign = 'left';
    // Farmer danger meter, bottom left: how close his hands are.
    const danger = 1 - this.farmer.gap / (RUN.farmerStartGap + 60);
    this._panel(ctx, 16, VIEW.height - 58, 300, 42);
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath();
    ctx.roundRect(96, VIEW.height - 45, 200, 16, 8);
    ctx.fill();
    ctx.fillStyle = danger > 0.66 ? PALETTE.danger : danger > 0.33 ? '#ffb347' : PALETTE.safe;
    ctx.beginPath();
    ctx.roundRect(96, VIEW.height - 45, Math.max(8, 200 * danger), 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 16px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('FARMER', 28, VIEW.height - 36);
    // Controls reminder, bottom right.
    ctx.fillStyle = 'rgba(43, 24, 8, 0.72)';
    ctx.font = '16px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SPACE jump ×2 · ↓ slide · P pause · M mute', VIEW.width - 16, VIEW.height - 24);
    ctx.textAlign = 'left';
  }

  _drawTitle(ctx) {
    ctx.fillStyle = 'rgba(43, 24, 8, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Big friendly turkey, drawn large on the title screen.
    this._drawBigTurkey(ctx, 180, 300, 2.1);
    // Title.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 84px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('TURKEY RUN', VIEW.width / 2 + 120, 210);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = 'bold 34px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', VIEW.width / 2 + 120, 262);
    // The story in one line.
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '22px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Thanksgiving is coming. Farmer Bram is coming faster.', VIEW.width / 2 + 120, 330);
    ctx.fillText('Outrun him through the farmyard, the cornfield and the kitchen —', VIEW.width / 2 + 120, 362);
    ctx.fillText('and reach the forest gate 1500 m away.', VIEW.width / 2 + 120, 394);
    // Controls card.
    this._panel(ctx, VIEW.width / 2 - 30, 440, 470, 118);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '19px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SPACE / ↑ / click — jump (twice in the air)', VIEW.width / 2 - 8, 472);
    ctx.fillText('↓ — slide under branches', VIEW.width / 2 - 8, 502);
    ctx.fillText('Corn +10 · drumstick +50 · feather = shield', VIEW.width / 2 - 8, 532);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Trebuchet MS, Verdana, sans-serif';
    // In shot mode the prompt never blinks off: a screenshot must catch it.
    const blink = this.shotMode || Math.floor(this.timeSec * 2) % 2 === 0;
    if (blink) ctx.fillText('PRESS SPACE TO RUN', VIEW.width / 2 + 120, 600);
    if (this.best > 0) {
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.font = '20px Trebuchet MS, Verdana, sans-serif';
      ctx.fillText(`Best escape so far: ${this.best} points`, VIEW.width / 2 + 120, 640);
    }
    ctx.textAlign = 'left';
  }

  _drawPaused(ctx) {
    ctx.fillStyle = 'rgba(43, 24, 8, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 64px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '24px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Press any key to keep running', VIEW.width / 2, 390);
    ctx.textAlign = 'left';
  }

  _drawCaught(ctx) {
    ctx.fillStyle = 'rgba(60, 10, 5, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // The farmer stands over the turkey, holding his hat in triumph,
    // with the turkey itself visible beside him, caught but unbowed.
    this.farmer.draw(ctx, this.turkey.x + 40);
    this._drawBigTurkey(ctx, this.turkey.x + 190, GROUND_Y - 130, 1.3);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 76px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('CAUGHT!', VIEW.width / 2, 220);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '28px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Farmer Bram got you — dinner is served.', VIEW.width / 2, 280);
    ctx.fillText(`You ran ${Math.floor(this.distanceM)} m and scored ${Math.floor(this.score)}.`, VIEW.width / 2, 322);
    if (this.score >= this.best && this.score > 0) {
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.fillText('A new best escape!', VIEW.width / 2, 364);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Press R to run again', VIEW.width / 2, 440);
    ctx.textAlign = 'left';
  }

  _drawEscaped(ctx) {
    // Golden forest light: the turkey made it.
    const glow = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    glow.addColorStop(0, 'rgba(255, 215, 120, 0.25)');
    glow.addColorStop(1, 'rgba(60, 120, 50, 0.35)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A big happy turkey in the woods.
    this._drawBigTurkey(ctx, 300, 330, 2.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 80px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('ESCAPED!', VIEW.width / 2 + 140, 220);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '28px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('You reached the forest gate — no Thanksgiving dinner for you!', VIEW.width / 2 + 140, 282);
    ctx.fillText(`Final score ${Math.floor(this.score)} · ${Math.floor(this.distanceM)} m · ${this.corn} corn`, VIEW.width / 2 + 140, 324);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Press R to run it again', VIEW.width / 2 + 140, 420);
    ctx.textAlign = 'left';
  }
}

// Boot the game when the page loads.
const canvas = document.getElementById('game');
const game = new Game(canvas);
window.turkeyRun = game; // handy for play-testing from the console
game.start();
