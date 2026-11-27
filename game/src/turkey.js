// Tom the turkey: the player. He auto-runs; the player only jumps (twice),
// slides, and tries not to get grabbed. Drawn entirely with canvas shapes:
// a fanned tail, a plump body, a wattle and a very worried expression.

import { PLAYER, GROUND_Y } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PLAYER.x;
    this.y = GROUND_Y - PLAYER.height; // y is the top of the bird
    this.vy = 0;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.onGround = true;
    this.runCycle = 0; // drives the leg animation
    this.invulnerableTimer = 0; // brief grace after a hit
    this.shielded = false; // a golden feather absorbs one hit
  }

  get width() {
    return PLAYER.width;
  }

  get height() {
    return this.sliding ? PLAYER.slideHeight : PLAYER.height;
  }

  // Feet position, used for landing on the ground.
  get feetY() {
    return this.y + this.height;
  }

  tryJump(sounds) {
    if (this.sliding) return;
    if (this.onGround) {
      this.vy = PLAYER.jumpVelocity;
      this.jumpsUsed = 1;
      this.onGround = false;
      sounds.jump();
    } else if (this.jumpsUsed === 1) {
      this.vy = PLAYER.doubleJumpVelocity;
      this.jumpsUsed = 2;
      sounds.doubleJump();
    }
  }

  trySlide(sounds) {
    if (!this.onGround || this.sliding) return;
    this.sliding = true;
    this.slideTimer = PLAYER.slideTime;
    // The slide box is ground-anchored: drop the turkey's top so its
    // hit box hugs the ground exactly like its drawing does.
    this.y = GROUND_Y - PLAYER.slideHeight;
    sounds.slide();
  }

  update(dt, slideHeld) {
    this.runCycle += dt * (this.onGround ? 14 : 6);
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;

    if (this.sliding) {
      // A slide lasts while the key is held, up to a cap, so a long branch
      // never catches the turkey standing up halfway underneath it.
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 || !slideHeld) {
        this.sliding = false;
        this.y = GROUND_Y - PLAYER.height;
      }
    }

    if (!this.onGround) {
      this.vy += PLAYER.gravity * dt;
      this.y += this.vy * dt;
    }
    if (this.feetY >= GROUND_Y) {
      this.y = GROUND_Y - this.height;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;
    }
  }

  // A hit costs a heart unless the turkey is shielded or still flashing
  // from the last one. Returns true when the hit actually landed.
  takeHit() {
    if (this.invulnerableTimer > 0) return false;
    if (this.shielded) {
      this.shielded = false;
      this.invulnerableTimer = 1.2;
      return false;
    }
    this.invulnerableTimer = 1.4;
    return true;
  }

  draw(ctx) {
    // Flash while invulnerable so the player can see the grace period.
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.sliding) {
      this._drawSliding(ctx);
    } else {
      this._drawRunning(ctx);
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    if (this.shielded) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x + 46, this.y + 48, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawRunning(ctx) {
    const bob = this.onGround ? Math.sin(this.runCycle) * 3 : 0;
    const legSwing = this.onGround ? Math.sin(this.runCycle) * 14 : 10;

    // Tail fan: five feathers spread behind the body.
    ctx.save();
    ctx.translate(18, 42 + bob);
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.fillStyle = i % 2 === 0 ? '#a86a35' : '#7c4a22';
      ctx.beginPath();
      ctx.ellipse(-16, -26, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath();
      ctx.ellipse(-16, -40, 4, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Legs: two orange sticks mid-stride.
    ctx.strokeStyle = '#e07b2a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(46, 78 + bob);
    ctx.lineTo(46 + legSwing, 96);
    ctx.moveTo(58, 78 + bob);
    ctx.lineTo(58 - legSwing, 96);
    ctx.stroke();

    // Body: a plump brown oval with a lighter belly.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(50, 48 + bob, 36, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(56, 56 + bob, 22, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing, flapping a little as he runs.
    const flap = this.onGround ? Math.sin(this.runCycle * 0.5) * 4 : -8;
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(42, 50 + bob + flap, 18, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Head, beak, wattle and one very worried eye.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(76, 18 + bob, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a007';
    ctx.beginPath();
    ctx.moveTo(88, 14 + bob);
    ctx.lineTo(102, 19 + bob);
    ctx.lineTo(88, 24 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.ellipse(84, 28 + bob, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(80, 13 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(81, 13 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawSliding(ctx) {
    // Low and long: body stretched forward, tail up, feet trailing.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(46, 30, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(52, 36, 28, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head poked forward, beak first.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(88, 22, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a007';
    ctx.beginPath();
    ctx.moveTo(99, 19);
    ctx.lineTo(112, 23);
    ctx.lineTo(99, 27);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.ellipse(95, 31, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(91, 18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(92, 18, 2, 0, Math.PI * 2);
    ctx.fill();
    // Tail feathers sticking up behind.
    ctx.fillStyle = '#7c4a22';
    ctx.beginPath();
    ctx.ellipse(8, 16, 8, 20, -0.7, 0, Math.PI * 2);
    ctx.fill();
    // Trailing legs.
    ctx.strokeStyle = '#e07b2a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 44);
    ctx.lineTo(2, 50);
    ctx.moveTo(24, 46);
    ctx.lineTo(10, 52);
    ctx.stroke();
  }
}
