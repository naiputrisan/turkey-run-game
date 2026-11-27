// Farmer Bram: the chaser. He never leaves the left edge of the screen;
// instead the gap between his hands and the turkey's tail is the real
// chase. Stumble and he lunges closer; run clean and he falls behind,
// puffing. When the gap closes, dinner is served.

import { GROUND_Y, RUN } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = RUN.farmerStartGap;
    this.runCycle = 0;
    this.lunge = 0; // 0..1, spikes right after a hit
    this.puffTimer = 0;
  }

  get caught() {
    return this.gap <= RUN.farmerCatchGap;
  }

  // The turkey stumbled: the farmer lunges forward.
  closeIn() {
    this.loseGround(RUN.hitGapLoss);
    this.lunge = 1;
  }

  // A small setback (a splash, a near miss): the gap shrinks a little,
  // without the lunge of a real stumble.
  loseGround(amount) {
    this.gap = Math.max(0, this.gap - amount);
  }

  // Clean running earns breathing room, up to a comfortable lead.
  update(dt, cleanSeconds) {
    this.runCycle += dt * 11;
    if (this.lunge > 0) this.lunge = Math.max(0, this.lunge - dt * 1.6);
    if (cleanSeconds > 2 && this.gap < RUN.farmerStartGap + 60) {
      this.gap += RUN.farmerRecoverPerSecond * dt;
    }
    this.puffTimer += dt;
  }

  // The farmer runs just off the left edge; only his reaching arm and hat
  // show when the gap is wide, more of him as he closes in.
  draw(ctx, turkeyX) {
    const reach = Math.max(0, 130 - this.gap);
    const x = turkeyX - this.gap - 70 + this.lunge * 26;
    const bob = Math.sin(this.runCycle) * 4;
    const legSwing = Math.sin(this.runCycle) * 16;

    ctx.save();
    ctx.translate(x, GROUND_Y - 150 + bob);

    // Back leg and front leg, mid-chase.
    ctx.strokeStyle = '#2e4a73';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(30, 108);
    ctx.lineTo(30 + legSwing, 148);
    ctx.moveTo(44, 108);
    ctx.lineTo(44 - legSwing, 148);
    ctx.stroke();

    // Overalls and shirt.
    ctx.fillStyle = '#2e4a73';
    ctx.fillRect(18, 74, 40, 38);
    ctx.fillStyle = '#3b5b8c';
    ctx.fillRect(14, 44, 48, 36);
    // Shirt buttons.
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(35, 52, 4, 4);
    ctx.fillRect(35, 64, 4, 4);

    // Reaching arm, stretched toward the turkey.
    ctx.strokeStyle = '#3b5b8c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(58, 52);
    ctx.lineTo(58 + 26 + reach * 0.35, 46 - reach * 0.12);
    ctx.stroke();
    // Grabbing hand.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(86 + reach * 0.35, 44 - reach * 0.12, 8, 0, Math.PI * 2);
    ctx.fill();

    // Head: red face, moustache, straw hat.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(38, 26, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(46, 34, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(44, 20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(45, 20, 2, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(38, 12, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9b84a';
    ctx.beginPath();
    ctx.ellipse(38, 6, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Puffs of dust at his boots while he runs.
    if (Math.floor(this.puffTimer * 6) % 2 === 0) {
      ctx.fillStyle = 'rgba(210, 180, 130, 0.5)';
      ctx.beginPath();
      ctx.arc(x + 20, GROUND_Y - 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
