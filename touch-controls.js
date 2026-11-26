/**
 * @typedef {Object} KeyBinding
 * @property {string} label - Short button label shown on screen.
 * @property {string} title - Accessible tooltip / full description.
 * @property {string} key - KeyboardEvent.key value.
 * @property {string} code - KeyboardEvent.code value.
 * @property {number} keyCode - Legacy KeyboardEvent.keyCode / which value.
 * @property {boolean} [ctrlKey] - Whether Ctrl modifier is active.
 * @property {boolean} [shiftKey] - Whether Shift modifier is active.
 * @property {number} [charCode] - Optional printable charCode for keypress events.
 */

/**
 * @typedef {Object} KeyGroup
 * @property {string} title - Section heading inside the key drawer.
 * @property {KeyBinding[]} keys - Key bindings belonging to this section.
 */

/** @type {KeyBinding[]} */
const PRIMARY_BAR_KEYS = [
  { label: 'INV', title: 'Inventory (I)', key: 'i', code: 'KeyI', keyCode: 73, charCode: 105 },
  { label: 'PIP', title: 'PIPBoy 2000 (P)', key: 'p', code: 'KeyP', keyCode: 80, charCode: 112 },
  { label: 'CHAR', title: 'Character Screen (C)', key: 'c', code: 'KeyC', keyCode: 67, charCode: 99 },
  { label: 'SKILL', title: 'Skilldex (S)', key: 's', code: 'KeyS', keyCode: 83, charCode: 115 },
  { label: 'MAP', title: 'Automap (Tab)', key: 'Tab', code: 'Tab', keyCode: 9 },
  { label: 'TURN', title: 'End Turn (Space)', key: ' ', code: 'Space', keyCode: 32, charCode: 32 },
  { label: 'DONE', title: 'End Combat / Done (Enter)', key: 'Enter', code: 'Enter', keyCode: 13 },
  { label: 'ESC', title: 'Options (Esc)', key: 'Escape', code: 'Escape', keyCode: 27 }
];

/** @type {KeyGroup[]} */
const DRAWER_KEY_GROUPS = [
  {
    title: 'Actions & Modes',
    keys: [
      { label: 'B Item', title: 'Toggle Active Items (B)', key: 'b', code: 'KeyB', keyCode: 66, charCode: 98 },
      { label: 'M Cursor', title: 'Toggle Mouse Mode (M)', key: 'm', code: 'KeyM', keyCode: 77, charCode: 109 },
      { label: 'N Mode', title: 'Toggle Active Item Mode (N)', key: 'n', code: 'KeyN', keyCode: 78, charCode: 110 },
      { label: 'Home', title: 'Center Screen on PC (Home)', key: 'Home', code: 'Home', keyCode: 36 },
      { label: 'Z Clock', title: 'PIPBoy Clock (Z)', key: 'z', code: 'KeyZ', keyCode: 90, charCode: 122 },
      { label: '? Time', title: 'Show Date and Time (?)', key: '?', code: 'Slash', keyCode: 191, shiftKey: true, charCode: 63 }
    ]
  },
  {
    title: 'Skills (1-8)',
    keys: [
      { label: '1 Sneak', title: 'Use Sneak Skill (1)', key: '1', code: 'Digit1', keyCode: 49, charCode: 49 },
      { label: '2 Lock', title: 'Use Lockpick Skill (2)', key: '2', code: 'Digit2', keyCode: 50, charCode: 50 },
      { label: '3 Steal', title: 'Use Steal Skill (3)', key: '3', code: 'Digit3', keyCode: 51, charCode: 51 },
      { label: '4 Traps', title: 'Use Traps Skill (4)', key: '4', code: 'Digit4', keyCode: 52, charCode: 52 },
      { label: '5 F.Aid', title: 'Use First Aid Skill (5)', key: '5', code: 'Digit5', keyCode: 53, charCode: 53 },
      { label: '6 Doc', title: 'Use Doctor Skill (6)', key: '6', code: 'Digit6', keyCode: 54, charCode: 54 },
      { label: '7 Sci', title: 'Use Science Skill (7)', key: '7', code: 'Digit7', keyCode: 55, charCode: 55 },
      { label: '8 Repair', title: 'Use Repair Skill (8)', key: '8', code: 'Digit8', keyCode: 56, charCode: 56 }
    ]
  },
  {
    title: 'System & Save',
    keys: [
      { label: 'F6 QSave', title: 'Quick Save (F6)', key: 'F6', code: 'F6', keyCode: 117 },
      { label: 'F7 QLoad', title: 'Quick Load (F7)', key: 'F7', code: 'F7', keyCode: 118 },
      { label: 'F4 Save', title: 'Save Game (F4)', key: 'F4', code: 'F4', keyCode: 115 },
      { label: 'F5 Load', title: 'Load Game (F5)', key: 'F5', code: 'F5', keyCode: 116 },
      { label: 'F1 Help', title: 'Help (F1)', key: 'F1', code: 'F1', keyCode: 112 },
      { label: 'F2 Vol-', title: 'Master Volume Down (F2)', key: 'F2', code: 'F2', keyCode: 113 },
      { label: 'F3 Vol+', title: 'Master Volume Up (F3)', key: 'F3', code: 'F3', keyCode: 114 },
      { label: '- Dim', title: 'Decrease Brightness (-)', key: '-', code: 'Minus', keyCode: 189, charCode: 45 },
      { label: '+ Bright', title: 'Increase Brightness (+)', key: '+', code: 'Equal', keyCode: 187, shiftKey: true, charCode: 43 },
      { label: '^P Pause', title: 'Pause (Ctrl+P)', key: 'p', code: 'KeyP', keyCode: 80, ctrlKey: true },
      { label: 'F10 Exit', title: 'Exit to Main Menu (F10)', key: 'F10', code: 'F10', keyCode: 121 }
    ]
  }
];

/**
 * Synthesizes DOM KeyboardEvents compatible with Emscripten SDL2.
 */
class VirtualKeyDispatcher {
  /**
   * @param {HTMLElement} target - Element on which synthetic events are dispatched.
   */
  constructor(target) {
    this.target = target;
  }

  /**
   * Create a KeyboardEvent with legacy keyCode, which, and charCode properties populated.
   *
   * @param {string} type - Event type ('keydown', 'keypress', or 'keyup').
   * @param {KeyBinding} binding - Key metadata to attach to the event.
   * @returns {KeyboardEvent} Constructed keyboard event.
   */
  createEvent(type, binding) {
    const evt = new KeyboardEvent(type, {
      key: binding.key,
      code: binding.code,
      ctrlKey: Boolean(binding.ctrlKey),
      shiftKey: Boolean(binding.shiftKey),
      bubbles: true,
      cancelable: true
    });
    const codeValue = type === 'keypress' ? (binding.charCode || binding.keyCode) : binding.keyCode;
    Object.defineProperty(evt, 'keyCode', { value: codeValue });
    Object.defineProperty(evt, 'which', { value: codeValue });
    Object.defineProperty(evt, 'charCode', { value: type === 'keypress' ? (binding.charCode || 0) : 0 });
    return evt;
  }

  /**
   * Dispatch a full key press and release cycle to the Emscripten runtime.
   *
   * @param {KeyBinding} binding - Key binding to trigger.
   * @param {number} [holdMs=55] - Duration in milliseconds before keyup fires.
   */
  tapKey(binding, holdMs = 55) {
    this.target.dispatchEvent(this.createEvent('keydown', binding));
    if (binding.charCode && !binding.ctrlKey) {
      this.target.dispatchEvent(this.createEvent('keypress', binding));
    }
    setTimeout(() => {
      this.target.dispatchEvent(this.createEvent('keyup', binding));
    }, holdMs);
  }

  /**
   * Convert a single character from a mobile soft keyboard into synthetic key events.
   *
   * @param {string} ch - Single typed character.
   */
  sendTextChar(ch) {
    if (!ch) return;
    const upper = ch.toUpperCase();
    const charCode = ch.charCodeAt(0);
    let code = '';
    if (upper >= 'A' && upper <= 'Z') {
      code = 'Key' + upper;
    } else if (ch >= '0' && ch <= '9') {
      code = 'Digit' + ch;
    } else if (ch === ' ') {
      code = 'Space';
    }
    this.tapKey({
      label: ch,
      title: ch,
      key: ch,
      code,
      keyCode: upper.charCodeAt(0),
      shiftKey: ch !== ch.toLowerCase() && ch === upper,
      charCode
    }, 35);
  }
}

/**
 * Translates relative touch gestures into trackpad-style cursor movement and mouse clicks.
 */
class TrackpadController {
  /**
   * @param {Object} options - Controller dependencies.
   * @param {HTMLElement} options.surface - Element capturing touch gestures.
   * @param {HTMLCanvasElement} options.canvas - Game canvas used for sensitivity scaling.
   * @param {HTMLElement} options.ignoreContainer - UI overlay container whose touches are ignored.
   * @param {() => boolean} options.isGameActive - Predicate returning true while gameplay is running.
   * @param {() => {dx: number, dy: number, lb: number, rb: number}} options.getMouseState - Accessor for Module.mouseState.
   * @param {() => {x: number, y: number}} options.getVirtualCursor - Accessor for virtual cursor coordinates.
   * @param {(x: number, y: number) => void} options.setVirtualCursor - Setter for virtual cursor coordinates.
   * @param {() => void} [options.onUserGesture] - Callback invoked on touch interaction (e.g. audio unlock).
   */
  constructor(options) {
    this.surface = options.surface;
    this.canvas = options.canvas;
    this.ignoreContainer = options.ignoreContainer;
    this.isGameActive = options.isGameActive;
    this.getMouseState = options.getMouseState;
    this.getVirtualCursor = options.getVirtualCursor;
    this.setVirtualCursor = options.setVirtualCursor;
    this.onUserGesture = options.onUserGesture || null;

    this.primaryTouchId = null;
    this.lastX = 0;
    this.lastY = 0;
    this.startX = 0;
    this.startY = 0;
    this.startTime = 0;
    this.moved = false;
    this.holdingLeft = false;
    this.twoFingerCandidate = false;
    this.twoFingerStartTime = 0;
    this.remX = 0;
    this.remY = 0;
    this.longPressTimer = null;

    this.TAP_MAX_DURATION_MS = 260;
    this.TAP_MAX_MOVE_PX = 10;
    this.LONG_PRESS_MS = 360;
    this.TWO_FINGER_TAP_MS = 300;
    this.CLICK_PULSE_MS = 65;
    this.SENSITIVITY_MULTIPLIER = 1.35;

    this.bindEvents();
  }

  /**
   * Attach non-passive touch listeners to the gesture surface.
   */
  bindEvents() {
    this.surface.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
    this.surface.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
    this.surface.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
    this.surface.addEventListener('touchcancel', (e) => this.handleTouchCancel(e), { passive: false });
  }

  /**
   * Determine whether a touch event originated inside the on-screen controls overlay.
   *
   * @param {TouchEvent} e - Incoming touch event.
   * @returns {boolean} True if the touch should be left to UI controls.
   */
  isIgnoredTarget(e) {
    return Boolean(this.ignoreContainer && this.ignoreContainer.contains(e.target));
  }

  /**
   * Cancel any pending long-press timer.
   */
  clearLongPress() {
    if (this.longPressTimer !== null) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  }

  /**
   * Compute trackpad sensitivity scaled to the rendered 640x480 canvas size.
   *
   * @returns {number} Game pixels per CSS pixel of finger travel.
   */
  getSensitivity() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width) return 1.5;
    return (640 / rect.width) * this.SENSITIVITY_MULTIPLIER;
  }

  /**
   * Apply a relative CSS-pixel delta to the clamped 640x480 virtual cursor and Module.mouseState.
   *
   * @param {number} deltaCssX - Horizontal finger movement in CSS pixels.
   * @param {number} deltaCssY - Vertical finger movement in CSS pixels.
   */
  applyRelativeMove(deltaCssX, deltaCssY) {
    const scale = this.getSensitivity();
    const scaledX = deltaCssX * scale + this.remX;
    const scaledY = deltaCssY * scale + this.remY;
    const stepX = Math.trunc(scaledX);
    const stepY = Math.trunc(scaledY);
    this.remX = scaledX - stepX;
    this.remY = scaledY - stepY;

    if (stepX === 0 && stepY === 0) return;

    const cursor = this.getVirtualCursor();
    const nextX = Math.max(0, Math.min(639, cursor.x + stepX));
    const nextY = Math.max(0, Math.min(479, cursor.y + stepY));
    const state = this.getMouseState();
    state.dx += nextX - cursor.x;
    state.dy += nextY - cursor.y;
    this.setVirtualCursor(nextX, nextY);
  }

  /**
   * Emit a momentary mouse button click pulse.
   *
   * @param {'lb' | 'rb'} buttonKey - Mouse state property to pulse.
   */
  pulseMouseButton(buttonKey) {
    const state = this.getMouseState();
    state[buttonKey] = 1;
    setTimeout(() => {
      state[buttonKey] = 0;
    }, this.CLICK_PULSE_MS);
  }

  /**
   * Handle touchstart gestures for single-finger trackpad and two-finger right-click.
   *
   * @param {TouchEvent} e - Touch start event.
   */
  handleTouchStart(e) {
    if (!this.isGameActive() || this.isIgnoredTarget(e)) return;
    e.preventDefault();
    if (this.onUserGesture) this.onUserGesture();

    if (e.touches.length === 2) {
      this.clearLongPress();
      if (this.holdingLeft) {
        this.getMouseState().lb = 0;
        this.holdingLeft = false;
      }
      this.twoFingerCandidate = true;
      this.twoFingerStartTime = Date.now();
      return;
    }

    if (e.touches.length === 1 && this.primaryTouchId === null) {
      const touch = e.changedTouches[0];
      this.primaryTouchId = touch.identifier;
      this.lastX = touch.clientX;
      this.lastY = touch.clientY;
      this.startX = touch.clientX;
      this.startY = touch.clientY;
      this.startTime = Date.now();
      this.moved = false;
      this.holdingLeft = false;
      this.twoFingerCandidate = false;
      this.remX = 0;
      this.remY = 0;

      this.clearLongPress();
      this.longPressTimer = setTimeout(() => {
        if (this.primaryTouchId !== null && !this.moved && !this.twoFingerCandidate) {
          this.holdingLeft = true;
          this.getMouseState().lb = 1;
          if (navigator.vibrate) navigator.vibrate(15);
        }
      }, this.LONG_PRESS_MS);
    }
  }

  /**
   * Handle touchmove gestures to steer the cursor relatively.
   *
   * @param {TouchEvent} e - Touch move event.
   */
  handleTouchMove(e) {
    if (!this.isGameActive() || this.isIgnoredTarget(e)) return;
    e.preventDefault();

    if (this.twoFingerCandidate) {
      return;
    }

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier !== this.primaryTouchId) continue;

      const dx = touch.clientX - this.lastX;
      const dy = touch.clientY - this.lastY;
      this.lastX = touch.clientX;
      this.lastY = touch.clientY;

      const distFromStart = Math.hypot(touch.clientX - this.startX, touch.clientY - this.startY);
      if (distFromStart > this.TAP_MAX_MOVE_PX) {
        this.moved = true;
        this.clearLongPress();
      }

      this.applyRelativeMove(dx, dy);
      break;
    }
  }

  /**
   * Handle touchend gestures to fire taps, release long-press holds, or trigger two-finger right-click.
   *
   * @param {TouchEvent} e - Touch end event.
   */
  handleTouchEnd(e) {
    if (!this.isGameActive() || this.isIgnoredTarget(e)) return;
    e.preventDefault();
    if (this.onUserGesture) this.onUserGesture();

    if (this.twoFingerCandidate && e.touches.length === 0) {
      const elapsed = Date.now() - this.twoFingerStartTime;
      this.twoFingerCandidate = false;
      this.primaryTouchId = null;
      if (elapsed <= this.TWO_FINGER_TAP_MS) {
        this.pulseMouseButton('rb');
      }
      return;
    }

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier !== this.primaryTouchId) continue;

      this.clearLongPress();
      const elapsed = Date.now() - this.startTime;
      const wasHolding = this.holdingLeft;
      this.holdingLeft = false;
      this.primaryTouchId = null;

      if (wasHolding) {
        this.getMouseState().lb = 0;
      } else if (!this.moved && elapsed <= this.TAP_MAX_DURATION_MS) {
        this.pulseMouseButton('lb');
      }
      break;
    }
  }

  /**
   * Reset active touch state cleanly if the OS interrupts a gesture.
   *
   * @param {TouchEvent} e - Touch cancel event.
   */
  handleTouchCancel(e) {
    if (!this.isGameActive() || this.isIgnoredTarget(e)) return;
    this.clearLongPress();
    if (this.holdingLeft) {
      this.getMouseState().lb = 0;
      this.holdingLeft = false;
    }
    this.primaryTouchId = null;
    this.twoFingerCandidate = false;
  }
}

/**
 * Minimalist on-screen controls bar and expandable keybind drawer for touch devices.
 */
class MobileControlsUI {
  /**
   * @param {Object} options - UI dependencies.
   * @param {HTMLElement} options.container - Root DOM container for mobile controls.
   * @param {VirtualKeyDispatcher} options.keyDispatcher - Synthetic keyboard dispatcher.
   * @param {() => {dx: number, dy: number, lb: number, rb: number}} options.getMouseState - Accessor for Module.mouseState.
   * @param {() => void} options.onLayoutChange - Callback invoked when controls show, hide, or collapse.
   * @param {() => void} [options.onUserGesture] - Callback invoked on touch interaction.
   */
  constructor(options) {
    this.container = options.container;
    this.keyDispatcher = options.keyDispatcher;
    this.getMouseState = options.getMouseState;
    this.onLayoutChange = options.onLayoutChange;
    this.onUserGesture = options.onUserGesture || null;

    this.drawerOpen = false;
    this.collapsed = false;
    this.barEl = null;
    this.drawerEl = null;
    this.restoreBtn = null;
    this.keyboardInput = null;

    this.render();
  }

  /**
   * Build the compact control bar, expandable key drawer, and hidden native keyboard input.
   */
  render() {
    this.container.innerHTML = '';

    this.drawerEl = document.createElement('div');
    this.drawerEl.className = 'mobile-key-drawer';
    this.drawerEl.setAttribute('aria-hidden', 'true');

    for (const group of DRAWER_KEY_GROUPS) {
      const section = document.createElement('div');
      section.className = 'mobile-key-group';

      const heading = document.createElement('div');
      heading.className = 'mobile-key-group-title';
      heading.textContent = group.title;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'mobile-key-grid';
      for (const binding of group.keys) {
        grid.appendChild(this.createKeyButton(binding, true));
      }
      section.appendChild(grid);
      this.drawerEl.appendChild(section);
    }

    this.barEl = document.createElement('div');
    this.barEl.className = 'mobile-bar';

    this.barEl.appendChild(this.createMouseHoldButton('L-CLK', 'Left Click / Hold', 'lb'));
    this.barEl.appendChild(this.createMouseHoldButton('R-CLK', 'Right Click / Cursor Mode', 'rb'));

    for (const binding of PRIMARY_BAR_KEYS) {
      this.barEl.appendChild(this.createKeyButton(binding, false));
    }

    const keysToggle = document.createElement('button');
    keysToggle.type = 'button';
    keysToggle.className = 'm-btn m-btn-accent';
    keysToggle.textContent = 'KEYS';
    keysToggle.title = 'Toggle full keybind drawer';
    this.bindTapAction(keysToggle, () => this.toggleDrawer());
    this.barEl.appendChild(keysToggle);

    const kbdBtn = document.createElement('button');
    kbdBtn.type = 'button';
    kbdBtn.className = 'm-btn';
    kbdBtn.textContent = 'ABC';
    kbdBtn.title = 'Open device keyboard for text entry';
    kbdBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.onUserGesture) this.onUserGesture();
      this.openNativeKeyboard();
    });
    this.barEl.appendChild(kbdBtn);

    const hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.className = 'm-btn m-btn-dim';
    hideBtn.textContent = 'HIDE';
    hideBtn.title = 'Collapse touch controls';
    this.bindTapAction(hideBtn, () => this.setCollapsed(true));
    this.barEl.appendChild(hideBtn);

    this.restoreBtn = document.createElement('button');
    this.restoreBtn.type = 'button';
    this.restoreBtn.className = 'mobile-restore-btn';
    this.restoreBtn.textContent = 'PAD';
    this.restoreBtn.title = 'Show touch controls';
    this.bindTapAction(this.restoreBtn, () => this.setCollapsed(false));

    this.keyboardInput = document.createElement('input');
    this.keyboardInput.type = 'text';
    this.keyboardInput.className = 'mobile-hidden-input';
    this.keyboardInput.autocomplete = 'off';
    this.keyboardInput.autocorrect = 'off';
    this.keyboardInput.autocapitalize = 'none';
    this.keyboardInput.spellcheck = false;
    this.bindNativeKeyboardInput(this.keyboardInput);

    this.container.appendChild(this.drawerEl);
    this.container.appendChild(this.barEl);
    this.container.appendChild(this.restoreBtn);
    this.container.appendChild(this.keyboardInput);
  }

  /**
   * Bind touch and click handlers to an action button without triggering duplicate events.
   *
   * @param {HTMLButtonElement} btn - Target button element.
   * @param {() => void} action - Callback to run on activation.
   */
  bindTapAction(btn, action) {
    let handledTouch = false;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handledTouch = true;
      btn.classList.add('active');
      if (this.onUserGesture) this.onUserGesture();
      action();
    }, { passive: false });
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.remove('active');
    }, { passive: false });
    btn.addEventListener('touchcancel', () => btn.classList.remove('active'));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (handledTouch) {
        handledTouch = false;
        return;
      }
      action();
    });
  }

  /**
   * Create a button that dispatches a virtual keybinding when tapped.
   *
   * @param {KeyBinding} binding - Key binding definition.
   * @param {boolean} closeDrawerAfter - Whether tapping closes the expanded key drawer.
   * @returns {HTMLButtonElement} Configured button element.
   */
  createKeyButton(binding, closeDrawerAfter) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm-btn';
    btn.textContent = binding.label;
    btn.title = binding.title;
    this.bindTapAction(btn, () => {
      this.keyDispatcher.tapKey(binding);
      if (closeDrawerAfter && this.drawerOpen) {
        this.toggleDrawer(false);
      }
    });
    return btn;
  }

  /**
   * Create a press-and-hold mouse button (supports Fallout 2 context-menu holds).
   *
   * @param {string} label - Button text.
   * @param {string} title - Accessible button description.
   * @param {'lb' | 'rb'} buttonKey - Mouse state field to control.
   * @returns {HTMLButtonElement} Configured mouse button element.
   */
  createMouseHoldButton(label, title, buttonKey) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'm-btn m-btn-mouse';
    btn.textContent = label;
    btn.title = title;

    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.add('active');
      if (this.onUserGesture) this.onUserGesture();
      this.getMouseState()[buttonKey] = 1;
    };
    const release = (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.remove('active');
      this.getMouseState()[buttonKey] = 0;
    };

    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('touchcancel', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', () => {
      if (btn.classList.contains('active')) {
        btn.classList.remove('active');
        this.getMouseState()[buttonKey] = 0;
      }
    });
    return btn;
  }

  /**
   * Wire the hidden text input so native mobile keyboard typing reaches Emscripten.
   *
   * @param {HTMLInputElement} input - Hidden text input element.
   */
  bindNativeKeyboardInput(input) {
    input.addEventListener('input', () => {
      const value = input.value;
      if (value) {
        for (const ch of value) {
          this.keyDispatcher.sendTextChar(ch);
        }
        input.value = '';
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.keyDispatcher.tapKey({ label: 'BS', title: 'Backspace', key: 'Backspace', code: 'Backspace', keyCode: 8 });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.keyDispatcher.tapKey({ label: 'Enter', title: 'Enter', key: 'Enter', code: 'Enter', keyCode: 13 });
        input.blur();
      }
    });
  }

  /**
   * Focus the hidden input to raise the OS soft keyboard.
   */
  openNativeKeyboard() {
    if (!this.keyboardInput) return;
    this.keyboardInput.value = '';
    this.keyboardInput.focus();
  }

  /**
   * Toggle visibility of the expanded keybind drawer.
   *
   * @param {boolean} [forceState] - Optional explicit open/closed state.
   */
  toggleDrawer(forceState) {
    this.drawerOpen = typeof forceState === 'boolean' ? forceState : !this.drawerOpen;
    this.drawerEl.classList.toggle('open', this.drawerOpen);
    this.drawerEl.setAttribute('aria-hidden', String(!this.drawerOpen));
  }

  /**
   * Collapse or expand the mobile control bar.
   *
   * @param {boolean} collapsed - True to collapse into the corner pill.
   */
  setCollapsed(collapsed) {
    this.collapsed = collapsed;
    if (collapsed) {
      this.toggleDrawer(false);
    }
    this.barEl.classList.toggle('collapsed', collapsed);
    this.restoreBtn.classList.toggle('visible', collapsed);
    this.onLayoutChange();
  }

  /**
   * Show the mobile controls container once gameplay begins.
   */
  show() {
    this.container.classList.add('visible');
    this.onLayoutChange();
  }

  /**
   * Calculate vertical space reserved at the bottom of the viewport in portrait mode.
   *
   * @returns {number} Reserved height in CSS pixels.
   */
  getReservedBottomHeight() {
    if (!this.container.classList.contains('visible') || this.collapsed) return 0;
    if (window.innerWidth > window.innerHeight) return 0;
    return this.barEl ? this.barEl.getBoundingClientRect().height : 0;
  }
}

/**
 * Detect whether the current device primarily uses touch input.
 *
 * @returns {boolean} True on phones, tablets, and coarse-pointer touch screens.
 */
function isTouchDevice() {
  return (
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0
  );
}

/**
 * Initialize mobile trackpad gestures and minimalist on-screen controls on touch devices.
 *
 * @param {Object} options - Integration hooks provided by main.js.
 * @param {HTMLCanvasElement} options.canvas - Game canvas element.
 * @param {HTMLElement} options.container - DOM container for mobile controls.
 * @param {() => boolean} options.isGameActive - Returns true after launchGame() starts.
 * @param {() => {dx: number, dy: number, lb: number, rb: number}} options.getMouseState - Returns Module.mouseState.
 * @param {() => {x: number, y: number}} options.getVirtualCursor - Returns current virtual cursor position.
 * @param {(x: number, y: number) => void} options.setVirtualCursor - Updates virtual cursor position.
 * @param {() => void} options.onLayoutChange - Invoked when control layout changes canvas space.
 * @param {() => void} [options.onUserGesture] - Invoked on touch gestures to resume WebAudio.
 * @returns {{show: () => void, getReservedBottomHeight: () => number, enabled: boolean}} Public mobile controls handle.
 */
window.initMobileControls = function initMobileControls(options) {
  if (!isTouchDevice() || !options.container) {
    return {
      enabled: false,
      show: () => {},
      getReservedBottomHeight: () => 0
    };
  }

  const keyDispatcher = new VirtualKeyDispatcher(options.canvas);
  const ui = new MobileControlsUI({
    container: options.container,
    keyDispatcher,
    getMouseState: options.getMouseState,
    onLayoutChange: options.onLayoutChange,
    onUserGesture: options.onUserGesture
  });

  new TrackpadController({
    surface: document.body,
    canvas: options.canvas,
    ignoreContainer: options.container,
    isGameActive: options.isGameActive,
    getMouseState: options.getMouseState,
    getVirtualCursor: options.getVirtualCursor,
    setVirtualCursor: options.setVirtualCursor,
    onUserGesture: options.onUserGesture
  });

  return {
    enabled: true,
    show: () => ui.show(),
    getReservedBottomHeight: () => ui.getReservedBottomHeight()
  };
};
