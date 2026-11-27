// Keyboard, mouse and touch input, reduced to three verbs the game cares
// about: jump, slide and "any key to start". Edge-triggered presses are
// consumed once per frame so a held key never double-jumps by accident.

export class Input {
  constructor(canvas) {
    this.jumpPressed = false; // set on keydown / pointerdown, cleared by consumeJump
    this.slideHeld = false;
    this.anyPressed = false;
    this._keys = new Set();
    this._onKeyDown = (event) => this._key(event, true);
    this._onKeyUp = (event) => this._key(event, false);
    this._onPointerDown = (event) => {
      event.preventDefault();
      this.jumpPressed = true;
      this.anyPressed = true;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  _key(event, down) {
    const code = event.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'KeyP', 'KeyM', 'KeyR'].includes(code)) {
      event.preventDefault();
    }
    if (down && !event.repeat) {
      this.anyPressed = true;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') this.jumpPressed = true;
    }
    if (down) this._keys.add(code);
    else this._keys.delete(code);
    this.slideHeld = this._keys.has('ArrowDown') || this._keys.has('KeyS');
  }

  consumeJump() {
    const pressed = this.jumpPressed;
    this.jumpPressed = false;
    return pressed;
  }

  consumeAny() {
    const pressed = this.anyPressed;
    this.anyPressed = false;
    return pressed;
  }

  isDown(code) {
    return this._keys.has(code);
  }
}
