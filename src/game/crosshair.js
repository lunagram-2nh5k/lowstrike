// Custom Crosshair Manager (Static & Dynamic, live preview + persistence)

const STORAGE_KEY = 'lowstrike_crosshair_v1';

export const DEFAULT_CROSSHAIR = {
  dynamic: true,
  length: 8,      // px (height of top/bottom lines, width of left/right lines)
  thickness: 2,   // px (width of top/bottom lines, height of left/right lines)
  gap: 4,         // px distance from center
  dotSize: 2,     // px (0 = hidden)
  color: '#6eff82',
  outline: true
};

export const CROSSHAIR_COLORS = [
  '#6eff82', // Classic CS green
  '#38e8ff', // Cyan
  '#ffe14d', // Yellow
  '#ffffff', // White
  '#ff4d4d', // Red
  '#ff9f2e'  // LowStrike Orange
];

export class CrosshairManager {
  constructor() {
    this.config = this._load();
    this._hudEl = document.getElementById('crosshair');
    this._previewEl = document.getElementById('ch-preview');
    this._currentSpreadPx = 0;
    this._testPulse = 0;
    this.applyToElement(this._hudEl, 0);
    this.applyToElement(this._previewEl, 0);
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_CROSSHAIR, ...JSON.parse(raw) };
      }
    } catch {}
    return { ...DEFAULT_CROSSHAIR };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
    } catch {}
  }

  update(patch) {
    this.config = { ...this.config, ...patch };
    this.save();
    this.applyToElement(this._hudEl, this._currentSpreadPx);
    this.applyToElement(this._previewEl, this._testPulse);
  }

  reset() {
    this.config = { ...DEFAULT_CROSSHAIR };
    this.save();
    this.applyToElement(this._hudEl, 0);
    this.applyToElement(this._previewEl, 0);
  }

  setDynamicSpread(spreadNorm) {
    // spreadNorm is ~0 when still and ~0.1..1.2 when moving/jumping/spraying
    const target = this.config.dynamic ? Math.min(28, Math.max(0, spreadNorm * 20)) : 0;
    this._currentSpreadPx += (target - this._currentSpreadPx) * 0.35;
    this.applyToElement(this._hudEl, this._currentSpreadPx);
  }

  pulsePreview() {
    if (!this.config.dynamic) {
      this._testPulse = 0;
      this.applyToElement(this._previewEl, 0);
      return;
    }
    let frame = 0;
    const step = () => {
      frame++;
      if (frame <= 18) {
        this._testPulse = Math.sin((frame / 18) * Math.PI) * 16;
        this.applyToElement(this._previewEl, this._testPulse);
        requestAnimationFrame(step);
      } else {
        this._testPulse = 0;
        this.applyToElement(this._previewEl, 0);
      }
    };
    step();
  }

  applyToElement(el, extraGapPx = 0) {
    if (!el) return;
    const c = this.config;
    const gap = Math.max(0, Math.round((c.gap + extraGapPx) * 10) / 10);
    const len = Math.max(0, Math.round(c.length));
    const th = Math.max(1, Math.round(c.thickness));
    const dot = Math.max(0, Math.round(c.dotSize));
    const shadow = c.outline ? '0 0 0 1px rgba(0,0,0,0.88)' : 'none';

    const top = el.querySelector('.ch-top');
    const bottom = el.querySelector('.ch-bottom');
    const left = el.querySelector('.ch-left');
    const right = el.querySelector('.ch-right');
    const dotEl = el.querySelector('.ch-dot');

    const lineDisplay = len > 0 ? 'block' : 'none';

    if (top) {
      top.style.display = lineDisplay;
      top.style.width = `${th}px`;
      top.style.height = `${len}px`;
      top.style.left = '50%';
      top.style.top = '50%';
      top.style.bottom = 'auto';
      top.style.right = 'auto';
      top.style.transform = `translate(-50%, ${-(gap + len)}px)`;
      top.style.background = c.color;
      top.style.boxShadow = shadow;
    }
    if (bottom) {
      bottom.style.display = lineDisplay;
      bottom.style.width = `${th}px`;
      bottom.style.height = `${len}px`;
      bottom.style.left = '50%';
      bottom.style.top = '50%';
      bottom.style.bottom = 'auto';
      bottom.style.right = 'auto';
      bottom.style.transform = `translate(-50%, ${gap}px)`;
      bottom.style.background = c.color;
      bottom.style.boxShadow = shadow;
    }
    if (left) {
      left.style.display = lineDisplay;
      left.style.width = `${len}px`;
      left.style.height = `${th}px`;
      left.style.left = '50%';
      left.style.top = '50%';
      left.style.right = 'auto';
      left.style.bottom = 'auto';
      left.style.transform = `translate(${-(gap + len)}px, -50%)`;
      left.style.background = c.color;
      left.style.boxShadow = shadow;
    }
    if (right) {
      right.style.display = lineDisplay;
      right.style.width = `${len}px`;
      right.style.height = `${th}px`;
      right.style.left = '50%';
      right.style.top = '50%';
      right.style.right = 'auto';
      right.style.bottom = 'auto';
      right.style.transform = `translate(${gap}px, -50%)`;
      right.style.background = c.color;
      right.style.boxShadow = shadow;
    }
    if (dotEl) {
      dotEl.style.display = dot > 0 ? 'block' : 'none';
      dotEl.style.width = `${dot}px`;
      dotEl.style.height = `${dot}px`;
      dotEl.style.background = c.color;
      dotEl.style.boxShadow = shadow;
    }
  }
}
