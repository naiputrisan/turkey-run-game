// The world ahead of the turkey: obstacles to clear and food to grab.
// Everything is placed by distance, so the run is the same for a given
// seed. Each obstacle knows its own hit box and how it wants to be beaten:
// jumped, slid under, or timed.

import { GROUND_Y, PLAYER, PX_PER_METER, stageFor } from './config.js';
import { range, pick, chance, makeRng } from './random.js';

// Width / height / vertical offset (from the ground) of each obstacle kind.
const KINDS = {
  haybale: { w: 74, h: 62, yOff: 0, beat: 'jump', damage: true },
  fence: { w: 26, h: 78, yOff: 0, beat: 'jump', damage: true },
  // The branch hangs with its underside at 546 px: a standing turkey
  // (top 504) clips it, a sliding turkey (top 548) slips underneath.
  branch: { w: 96, h: 44, yOff: -54, beat: 'slide', damage: true },
  pumpkin: { w: 58, h: 54, yOff: 0, beat: 'jump', damage: true, rolls: true },
  oven: { w: 96, h: 104, yOff: 0, beat: 'jump', damage: true },
  knife: { w: 22, h: 110, yOff: 0, beat: 'time it', damage: true, swings: true },
  puddle: { w: 120, h: 14, yOff: 0, beat: 'splash', damage: false },
};

export class Obstacle {
  constructor(kind, x, rng) {
    const spec = KINDS[kind];
    this.kind = kind;
    this.x = x;
    this.w = spec.w;
    this.h = spec.h;
    this.y = GROUND_Y - spec.h + spec.yOff;
    this.beat = spec.beat;
    this.damage = spec.damage;
    this.rolls = Boolean(spec.rolls);
    this.swings = Boolean(spec.swings);
    this.passed = false; // scored once the turkey clears it
    this.hitDone = false; // one hit per obstacle, then it stops hurting
    this.phase = rng() * Math.PI * 2; // swing / roll phase
    this.roll = 0;
  }

  update(dt, speed) {
    if (this.rolls) this.roll += (speed / 29) * dt;
    this.phase += dt * 2.4;
  }

  get left() {
    return this.x;
  }

  get right() {
    return this.x + this.w;
  }

  get top() {
    return this.y;
  }

  get bottom() {
    return this.y + this.h;
  }
}

export class Pickup {
  constructor(kind, x, y) {
    this.kind = kind; // 'corn' | 'drumstick' | 'feather'
    this.x = x;
    this.y = y;
    this.taken = false;
    this.bob = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.bob += dt * 4;
  }

  get radius() {
    return this.kind === 'corn' ? 14 : 20;
  }
}

export class World {
  constructor(seed) {
    this.rng = null;
    this.seed = seed;
    this.obstacles = [];
    this.pickups = [];
    this.nextSpawnX = 900; // first obstacle waits until the turkey is moving
    this.spawnedDistanceM = 0;
    this.reset(seed);
  }

  reset(seed) {
    this.seed = seed;
    // Re-seed from the same generator the shots use, so a seed replays.
    this.rng = makeRng(seed);
    this.obstacles = [];
    this.pickups = [];
    this.nextSpawnX = 900;
    this.spawnedDistanceM = 0;
  }

  // Called every frame with the distance just run; lays track ahead of the
  // turkey whenever the next spawn point scrolls into view. Spawn points
  // live in screen space (the turkey sits at a fixed screen x and the
  // world scrolls past it), never in the camera's growing distance, so an
  // obstacle spawned just off the right edge always arrives on time.
  // Obstacles are spaced by time, not pixels — about 1.15 to 1.7 seconds
  // apart at whatever speed the run has reached — so the kitchen stays
  // fair as it gets faster.
  ensureAhead(distanceM, speed) {
    while (this.nextSpawnX < 1400) {
      this._spawnAt(this.nextSpawnX, distanceM + (this.nextSpawnX - PLAYER.x) / PX_PER_METER);
      this.nextSpawnX += range(this.rng, 1.15, 1.7) * speed;
    }
  }

  _spawnAt(x, distanceM) {
    const stage = stageFor(distanceM);
    // Past the forest gate there is nothing left to dodge.
    if (stage.obstacleKinds.length === 0) return;
    const kind = pick(this.rng, stage.obstacleKinds);
    this.obstacles.push(new Obstacle(kind, x, this.rng));

    // Sometimes a snack floats just past the obstacle, as a reward for
    // clearing it — or a feather for the careful runner.
    if (chance(this.rng, stage.pickupChance)) {
      const roll = this.rng();
      if (roll < 0.12) {
        this.pickups.push(new Pickup('feather', x + 130, GROUND_Y - 120));
      } else if (roll < 0.3) {
        this.pickups.push(new Pickup('drumstick', x + 120, GROUND_Y - 130));
      } else {
        const count = 2 + Math.floor(this.rng() * 3);
        for (let i = 0; i < count; i += 1) {
          this.pickups.push(new Pickup('corn', x + 90 + i * 46, GROUND_Y - 110 - (i % 2) * 36));
        }
      }
    }
  }

  update(dt, speed) {
    for (const obstacle of this.obstacles) obstacle.update(dt, speed);
    for (const pickup of this.pickups) pickup.update(dt);
    // Drop anything long past the left edge.
    this.obstacles = this.obstacles.filter((o) => o.right > -80);
    this.pickups = this.pickups.filter((p) => !p.taken && p.x > -80);
  }

  // Move the world left by the distance just run.
  scroll(dx) {
    for (const obstacle of this.obstacles) obstacle.x -= dx;
    for (const pickup of this.pickups) pickup.x -= dx;
    this.nextSpawnX -= dx;
  }
}
