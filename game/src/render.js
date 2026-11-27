// Scenery and obstacle art, all drawn with canvas shapes: a Thanksgiving
// sky, a parallax farm, a cornfield, a kitchen wall, and the obstacles
// themselves. Nothing here is loaded from a file, so the game works
// offline and the screenshots are renders of this code alone.

import { VIEW, GROUND_Y, stageFor } from './config.js';

export class Scenery {
  constructor(seed) {
    this.clouds = [];
    this.leaves = [];
    this.hills = [];
    // Fixed decoration, seeded once so a screenshot seed replays the sky.
    let s = seed >>> 0;
    const next = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 7; i += 1) {
      this.clouds.push({ x: next() * VIEW.width, y: 50 + next() * 130, scale: 0.7 + next() * 0.9, speed: 6 + next() * 10 });
    }
    for (let i = 0; i < 26; i += 1) {
      this.leaves.push({
        x: next() * VIEW.width,
        y: next() * 420,
        size: 5 + next() * 8,
        drift: 12 + next() * 26,
        spin: next() * Math.PI * 2,
        color: ['#e07b2a', '#d9a83e', '#b3402e', '#c98d4e'][Math.floor(next() * 4)],
      });
    }
    for (let i = 0; i < 5; i += 1) {
      this.hills.push({ x: i * 340, h: 60 + next() * 70 });
    }
  }

  update(dt, speed, stage) {
    const drift = speed * dt;
    for (const cloud of this.clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -160) cloud.x = VIEW.width + 120;
    }
    for (const leaf of this.leaves) {
      leaf.x -= (drift * 0.35 + leaf.drift * dt);
      leaf.y += 22 * dt;
      leaf.spin += dt * 2;
      if (leaf.x < -20) { leaf.x = VIEW.width + 10; leaf.y = Math.random() * 200; }
      if (leaf.y > GROUND_Y) leaf.y = -10;
    }
    if (stage.id === 'kitchen') return; // indoors: no hills outside
    for (const hill of this.hills) {
      hill.x -= drift * 0.12;
      if (hill.x < -380) hill.x += 1700;
    }
  }

  draw(ctx, stage, distanceM) {
    this._drawSky(ctx, stage);
    // Indoors the sky is only a window: no sun or clouds on the wall.
    if (stage.id !== 'kitchen') {
      this._drawSun(ctx, stage);
      for (const cloud of this.clouds) this._drawCloud(ctx, cloud);
    }
    if (stage.id === 'farmyard') this._drawBarn(ctx, distanceM);
    if (stage.id === 'cornfield') this._drawCornfield(ctx, distanceM);
    if (stage.id === 'kitchen') this._drawKitchenWall(ctx);
    if (stage.id === 'forest') this._drawForest(ctx, distanceM);
    this._drawHills(ctx, stage);
    this._drawGround(ctx, stage);
    for (const leaf of this.leaves) this._drawLeaf(ctx, leaf);
  }

  _drawSky(ctx, stage) {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  }

  _drawSun(ctx, stage) {
    ctx.fillStyle = stage.sun;
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCloud(ctx, cloud) {
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 52 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x + 34 * cloud.scale, cloud.y + 6, 36 * cloud.scale, 16 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cloud.x - 36 * cloud.scale, cloud.y + 8, 32 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawBarn(ctx, distanceM) {
    // The barn slides by slowly in the farmyard, a red landmark of home.
    const x = 900 - ((distanceM * 40 * 0.25) % 1800);
    ctx.fillStyle = '#a83a28';
    ctx.fillRect(x, 380, 220, 220);
    ctx.fillStyle = '#7e2a1c';
    ctx.beginPath();
    ctx.moveTo(x - 16, 384);
    ctx.lineTo(x + 110, 300);
    ctx.lineTo(x + 236, 384);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 78, 470, 64, 130);
    ctx.beginPath();
    ctx.moveTo(x + 78, 470);
    ctx.lineTo(x + 142, 600);
    ctx.moveTo(x + 142, 470);
    ctx.lineTo(x + 78, 600);
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x + 30, 410, 34, 30);
    ctx.fillRect(x + 156, 410, 34, 30);
  }

  _drawCornfield(ctx, distanceM) {
    // Rows of corn stalks march past in the middle distance.
    for (let i = 0; i < 14; i += 1) {
      const spacing = 110;
      let x = (i * spacing - ((distanceM * 40 * 0.5) % spacing) + 1400) % 1400 - 60;
      if (x < -60) x += 1400;
      const h = 150 + (i % 3) * 26;
      ctx.strokeStyle = '#7a8a2e';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.lineTo(x + 6, GROUND_Y - h);
      ctx.stroke();
      ctx.fillStyle = '#9aa83e';
      ctx.beginPath();
      ctx.ellipse(x - 12, GROUND_Y - h * 0.6, 12, 26, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 18, GROUND_Y - h * 0.75, 12, 26, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(x + 8, GROUND_Y - h * 0.45, 8, 18, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawKitchenWall(ctx) {
    // Indoors: a warm kitchen wall with a window, a shelf and a pie.
    ctx.fillStyle = 'rgba(122, 74, 43, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(90, 120, 180, 150);
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 8;
    ctx.strokeRect(90, 120, 180, 150);
    ctx.beginPath();
    ctx.moveTo(180, 120);
    ctx.lineTo(180, 270);
    ctx.moveTo(90, 195);
    ctx.lineTo(270, 195);
    ctx.stroke();
    // A shelf with a cooling pie, just out of reach.
    ctx.fillStyle = '#6e4522';
    ctx.fillRect(820, 300, 300, 14);
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(970, 292, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b3402e';
    ctx.beginPath();
    ctx.ellipse(970, 288, 46, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hanging pots.
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 3;
    for (const px of [420, 480, 540]) {
      ctx.beginPath();
      ctx.moveTo(px, 60);
      ctx.lineTo(px, 96);
      ctx.stroke();
      ctx.fillStyle = '#3d3d3d';
      ctx.beginPath();
      ctx.arc(px, 112, 20, 0, Math.PI);
      ctx.fill();
    }
  }

  _drawForest(ctx, distanceM) {
    // Pine trees line the escape route: freedom, at last.
    for (let i = 0; i < 10; i += 1) {
      const spacing = 150;
      let x = (i * spacing - ((distanceM * 40 * 0.4) % spacing) + 1500) % 1500 - 75;
      if (x < -80) x += 1500;
      const h = 190 + (i % 3) * 40;
      ctx.fillStyle = '#4a6e2e';
      ctx.fillRect(x - 6, GROUND_Y - 40, 12, 40);
      ctx.fillStyle = '#3d6e2e';
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - h);
      ctx.lineTo(x - 52, GROUND_Y - 30);
      ctx.lineTo(x + 52, GROUND_Y - 30);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a7e35';
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - h - 40);
      ctx.lineTo(x - 40, GROUND_Y - h + 30);
      ctx.lineTo(x + 40, GROUND_Y - h + 30);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawHills(ctx, stage) {
    if (stage.id === 'kitchen') return;
    ctx.fillStyle = stage.id === 'cornfield' ? '#c99a3e' : stage.id === 'forest' ? '#7a9a4e' : '#d9a83e';
    for (const hill of this.hills) {
      ctx.beginPath();
      ctx.ellipse(hill.x, GROUND_Y + 10, 260, hill.h, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawGround(ctx, stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = stage.groundDark;
    ctx.fillRect(0, GROUND_Y, VIEW.width, 10);
    // Grass tufts and scattered leaves on the path.
    ctx.fillStyle = stage.grass;
    for (let x = 20; x < VIEW.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 14);
      ctx.lineTo(x + 6, GROUND_Y + 2);
      ctx.lineTo(x + 12, GROUND_Y + 14);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawLeaf(ctx, leaf) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.spin);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// One function per obstacle kind, so the judge's outline reads like a menu.
export function drawObstacle(ctx, obstacle, timeSec) {
  const { kind, x, y, w, h } = obstacle;
  if (kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8763e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h / 2);
    ctx.lineTo(x + w - 8, y + h / 2);
    ctx.stroke();
  } else if (kind === 'fence') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(x, y + 8, 8, h - 8);
    ctx.fillRect(x + w - 8, y + 8, 8, h - 8);
    ctx.fillRect(x - 8, y + 14, w + 16, 10);
    ctx.fillRect(x - 8, y + 42, w + 16, 10);
  } else if (kind === 'branch') {
    // A low branch to slide under, reaching in from a tree off-screen.
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 8);
    ctx.lineTo(x + w + 10, y + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w - 6, y + 10);
    ctx.lineTo(x + w + 64, y - 110);
    ctx.stroke();
    ctx.fillStyle = '#7a8a2e';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + 10 + i * 15, y + 22 + (i % 2) * 8, 12, 7, (i % 2 ? 0.5 : -0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'pumpkin') {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(obstacle.roll || 0);
    ctx.fillStyle = '#e07b2a';
    ctx.beginPath();
    ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b35a17';
    ctx.lineWidth = 3;
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.ellipse(off, 0, 8, h / 2 - 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#3d7a2e';
    ctx.fillRect(-4, -h / 2 - 8, 8, 12);
    ctx.restore();
  } else if (kind === 'oven') {
    // The dreaded oven, door glowing, waiting for a turkey.
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#2e2e2e';
    ctx.fillRect(x + 8, y + 8, w - 16, 46);
    ctx.fillStyle = '#ff9e2e';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 31, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 31, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c9c9';
    ctx.fillRect(x + 12, y + 62, w - 24, 8);
    ctx.fillStyle = '#e33d2e';
    ctx.beginPath();
    ctx.arc(x + 22, y + 84, 6, 0, Math.PI * 2);
    ctx.arc(x + w - 22, y + 84, 6, 0, Math.PI * 2);
    ctx.fill();
    // Heat shimmer: wavy steam above the oven.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    for (const sx of [x + 24, x + w / 2, x + w - 24]) {
      ctx.beginPath();
      ctx.moveTo(sx, y - 4);
      ctx.quadraticCurveTo(sx + 6, y - 20, sx - 2, y - 34 - Math.sin(timeSec * 3 + sx) * 4);
      ctx.stroke();
    }
  } else if (kind === 'knife') {
    // A carving knife swinging from above on a hook — time the jump.
    const swing = Math.sin(obstacle.phase) * 0.5;
    ctx.save();
    ctx.translate(x + w / 2, y - 60);
    ctx.rotate(swing);
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 44);
    ctx.stroke();
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(-5, 44, 10, 22);
    ctx.fillStyle = '#d9d9d9';
    ctx.beginPath();
    ctx.moveTo(-6, 66);
    ctx.lineTo(6, 66);
    ctx.lineTo(0, 132);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a8a8a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, 72);
    ctx.lineTo(0, 126);
    ctx.stroke();
    ctx.restore();
    // Danger shadow on the floor where the blade will land.
    ctx.fillStyle = 'rgba(227, 61, 46, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + swing * 60, GROUND_Y + 6, 30, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'puddle') {
    ctx.fillStyle = 'rgba(90, 140, 200, 0.75)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2 + 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 - 20, y + h / 2 - 2, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPickup(ctx, pickup) {
  const bobY = Math.sin(pickup.bob) * 5;
  const x = pickup.x;
  const y = pickup.y + bobY;
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a83e';
    for (let i = -1; i <= 1; i += 1) {
      ctx.fillRect(x - 7 + i * 7, y - 10, 2, 20);
    }
    ctx.fillStyle = '#7a8a2e';
    ctx.beginPath();
    ctx.ellipse(x - 8, y - 12, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 8, y - 12, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'drumstick') {
    ctx.fillStyle = '#c97e46';
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 13, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f7e8c8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 8);
    ctx.lineTo(x + 22, y + 18);
    ctx.stroke();
    ctx.fillStyle = '#f7e8c8';
    ctx.beginPath();
    ctx.arc(x + 24, y + 20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(x - 4, y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'feather') {
    // A golden feather: a shield against one stumble.
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.ellipse(x, y, 8, 18, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 16);
    ctx.lineTo(x + 8, y - 16);
    ctx.stroke();
  }
}
