/**
 * Mobile-only multi-touch FPS controls for LowStrike:
 * - Left half: floating virtual thumbstick for smooth movement
 * - Right half: responsive drag-to-aim look area
 * - Fire button: supports holding AND dragging to spray/track targets!
 * - Action buttons: ADS, Reload, Jump, Crouch toggle, Hold Bomb (Plant/Defuse), Pickup C4
 */
export class TouchControls {
  constructor(callbacks) {
    this.cb = callbacks;
    this.sensitivity = 1.1;

    this.joyZone = document.getElementById('joy-zone');
    this.joyBase = document.getElementById('joy-base');
    this.joyStick = document.getElementById('joy-stick');
    this.lookZone = document.getElementById('look-zone');

    this.btnFire = document.getElementById('btn-fire');
    this.btnAds = document.getElementById('btn-ads');
    this.btnReload = document.getElementById('btn-reload');
    this.btnJump = document.getElementById('btn-jump');
    this.btnCrouch = document.getElementById('btn-crouch');
    this.btnInspect = document.getElementById('btn-inspect');
    this.btnBomb = document.getElementById('btn-bomb');
    this.btnPickup = document.getElementById('btn-pickup');

    this.moveX = 0;
    this.moveY = 0;
    this.firing = false;
    this.crouched = false;
    this.bombHolding = false;

    this._joyId = null;
    this._joyOrigin = { x: 0, y: 0 };
    this._joyMaxR = 46;

    this._lookId = null;
    this._lookPrev = { x: 0, y: 0 };

    this._fireId = null;
    this._firePrev = { x: 0, y: 0 };

    this._bind();
  }

  setSensitivity(s) {
    this.sensitivity = s;
  }

  setScale() {
    // Handled by HudLayoutManager per-button transforms
  }

  setEnabled(flag) {
    this._enabled = !!flag;
    if (!this._enabled) this.reset();
  }

  reset() {
    this.moveX = 0;
    this.moveY = 0;
    this.firing = false;
    this.bombHolding = false;
    this._joyId = null;
    this._lookId = null;
    this._fireId = null;
    this.joyBase.classList.add('hidden');
    this.btnFire.classList.remove('active');
    this.btnBomb.classList.remove('active');
  }

  _bind() {
    // --- Floating Virtual Joystick ---
    this.joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onInteract?.();
      if (this._joyId !== null) return;
      const t = e.changedTouches[0];
      this._joyId = t.identifier;
      this._joyOrigin = { x: t.clientX, y: t.clientY };
      this.joyBase.style.left = `${t.clientX}px`;
      this.joyBase.style.top = `${t.clientY}px`;
      this.joyStick.style.transform = 'translate(-50%, -50%)';
      this.joyBase.classList.remove('hidden');
    }, { passive: false });

    this.joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== this._joyId) continue;
        const dx = t.clientX - this._joyOrigin.x;
        const dy = t.clientY - this._joyOrigin.y;
        const dist = Math.hypot(dx, dy);
        const clamped = Math.min(this._joyMaxR, dist);
        const nx = dist > 0 ? dx / dist : 0;
        const ny = dist > 0 ? dy / dist : 0;
        this.joyStick.style.transform = `translate(calc(-50% + ${nx * clamped}px), calc(-50% + ${ny * clamped}px))`;
        this.moveX = (nx * clamped) / this._joyMaxR;
        this.moveY = (ny * clamped) / this._joyMaxR;
      }
    }, { passive: false });

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._joyId) {
          this._joyId = null;
          this.moveX = 0;
          this.moveY = 0;
          this.joyBase.classList.add('hidden');
        }
      }
    };
    this.joyZone.addEventListener('touchend', endJoy, { passive: false });
    this.joyZone.addEventListener('touchcancel', endJoy, { passive: false });

    // --- Right-side Look Zone ---
    this.lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.cb.onInteract?.();
      if (this._lookId !== null) return;
      const t = e.changedTouches[0];
      this._lookId = t.identifier;
      this._lookPrev = { x: t.clientX, y: t.clientY };
    }, { passive: false });

    this.lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== this._lookId) continue;
        const dx = t.clientX - this._lookPrev.x;
        const dy = t.clientY - this._lookPrev.y;
        this._lookPrev = { x: t.clientX, y: t.clientY };
        this.cb.onLook?.(dx * 0.0046 * this.sensitivity, dy * 0.0042 * this.sensitivity);
      }
    }, { passive: false });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._lookId) this._lookId = null;
      }
    };
    this.lookZone.addEventListener('touchend', endLook, { passive: false });
    this.lookZone.addEventListener('touchcancel', endLook, { passive: false });

    // --- Fire Button (also allows drag-to-aim while firing!) ---
    this.btnFire.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onInteract?.();
      const t = e.changedTouches[0];
      this._fireId = t.identifier;
      this._firePrev = { x: t.clientX, y: t.clientY };
      this.firing = true;
      this.btnFire.classList.add('active');
      this.cb.onFireStart?.();
    }, { passive: false });

    this.btnFire.addEventListener('touchmove', (e) => {
      e.preventDefault();
      e.stopPropagation();
      for (const t of e.changedTouches) {
        if (t.identifier !== this._fireId) continue;
        const dx = t.clientX - this._firePrev.x;
        const dy = t.clientY - this._firePrev.y;
        this._firePrev = { x: t.clientX, y: t.clientY };
        this.cb.onLook?.(dx * 0.0038 * this.sensitivity, dy * 0.0035 * this.sensitivity);
      }
    }, { passive: false });

    const endFire = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._fireId) {
          this._fireId = null;
          this.firing = false;
          this.btnFire.classList.remove('active');
        }
      }
    };
    this.btnFire.addEventListener('touchend', endFire, { passive: false });
    this.btnFire.addEventListener('touchcancel', endFire, { passive: false });

    // --- Other Action Buttons (tap / hold) ---
    this._tap(this.btnAds, () => this.cb.onAds?.());
    this._tap(this.btnReload, () => this.cb.onReload?.());
    this._tap(this.btnJump, () => this.cb.onJump?.());
    this._tap(this.btnCrouch, () => {
      this.crouched = !this.crouched;
      this.btnCrouch.classList.toggle('active', this.crouched);
      this.cb.onCrouch?.(this.crouched);
    });
    if (this.btnInspect) {
      this._tap(this.btnInspect, () => this.cb.onInspect?.());
    }
    this._tap(this.btnPickup, () => this.cb.onPickupBomb?.());

    // Hold bomb button (Plant / Defuse)
    const startBomb = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onInteract?.();
      this.bombHolding = true;
      this.btnBomb.classList.add('active');
    };
    const endBomb = (e) => {
      e.preventDefault();
      this.bombHolding = false;
      this.btnBomb.classList.remove('active');
    };
    this.btnBomb.addEventListener('touchstart', startBomb, { passive: false });
    this.btnBomb.addEventListener('touchend', endBomb, { passive: false });
    this.btnBomb.addEventListener('touchcancel', endBomb, { passive: false });

    // Pointer fallback for quick tapping on hybrid touch/emulator screens
    this.btnFire.addEventListener('mousedown', (e) => {
      if (e.sourceCapabilities?.firesTouchEvents) return;
      this.cb.onInteract?.();
      this.firing = true;
      this.btnFire.classList.add('active');
      this.cb.onFireStart?.();
    });
    window.addEventListener('mouseup', () => {
      if (this.firing && this._fireId === null) {
        this.firing = false;
        this.btnFire.classList.remove('active');
      }
      if (this.bombHolding) {
        this.bombHolding = false;
        this.btnBomb.classList.remove('active');
      }
    });
    this.btnBomb.addEventListener('mousedown', (e) => {
      if (e.sourceCapabilities?.firesTouchEvents) return;
      this.cb.onInteract?.();
      this.bombHolding = true;
      this.btnBomb.classList.add('active');
    });
  }

  _tap(el, fn) {
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onInteract?.();
      el.classList.add('active');
      fn();
    }, { passive: false });
    el.addEventListener('touchend', () => el.classList.remove('active'), { passive: false });
    el.addEventListener('touchcancel', () => el.classList.remove('active'), { passive: false });
    el.addEventListener('click', (e) => {
      if (e.detail === 0) return;
      // Ignore synthetic click right after touchstart
      if ('ontouchstart' in window && navigator.maxTouchPoints > 0) return;
      this.cb.onInteract?.();
      fn();
    });
  }
}
