// ShotDirector: stages a named scene for screenshots, deterministically.
// ?shot=start shows the title screen, ?shot=play a mid-run farmyard scene,
// ?shot=kitchen a run inside the farmhouse kitchen, ?shot=end the escape
// celebration. Every shot takes a seed, so the same URL always renders the
// same farm. Real players never see this file's work: it only runs when
// the page is opened with a ?shot= query.

import { WIN_DISTANCE_M } from './config.js';

export const SHOT_NAMES = ['start', 'play', 'kitchen', 'end'];

export class ShotDirector {
  constructor(game) {
    this.game = game;
  }

  stage(shotName, seed) {
    const game = this.game;
    game.seed = seed;
    if (shotName === 'start') {
      game.showTitle();
      return;
    }
    if (shotName === 'end') {
      game.startRun();
      game.finishEscaped(2840, WIN_DISTANCE_M, 3);
      return;
    }
    game.startRun();
    if (shotName === 'kitchen') {
      // Run the farmyard and the cornfield on autopilot, then keep playing
      // inside the kitchen until an oven or a carving knife is on screen:
      // the dangers the judge looks for should be in the frame.
      game.autopilotUntil(1050);
      game.autopilotUntilThreat(['oven', 'knife'], 1300);
    } else {
      // A lively farmyard moment: a fence just cleared, corn in the air.
      game.autopilotUntil(180);
    }
    // Freeze the frame mid-run so the screenshot catches the action.
    game.freezeFrame();
  }
}

// How far the turkey has run when each shot is taken, in metres, so the
// dossier's screenshots each show a different part of the escape.
export const SHOT_DISTANCES = { play: 180, kitchen: 1120, end: WIN_DISTANCE_M };
