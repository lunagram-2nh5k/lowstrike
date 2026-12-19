const STORAGE_KEY = 'lowstrike_hud_layout_v1';

export const HUD_ITEMS = [
  { id: 'fire', elId: 'btn-fire', label: 'ОГОНЬ', def: { nx: 0.90, ny: 0.78, scale: 1.0, opacity: 1.0 } },
  { id: 'ads', elId: 'btn-ads', label: 'ПРИЦЕЛ', def: { nx: 0.77, ny: 0.70, scale: 1.0, opacity: 0.95 } },
  { id: 'reload', elId: 'btn-reload', label: 'ПЕРЕЗАРЯДКА', def: { nx: 0.76, ny: 0.85, scale: 1.0, opacity: 0.95 } },
  { id: 'jump', elId: 'btn-jump', label: 'ПРЫЖОК', def: { nx: 0.90, ny: 0.59, scale: 1.0, opacity: 0.95 } },
  { id: 'crouch', elId: 'btn-crouch', label: 'ПРИСЕД', def: { nx: 0.81, ny: 0.53, scale: 1.0, opacity: 0.95 } },
  { id: 'inspect', elId: 'btn-inspect', label: 'ОСМОТР', def: { nx: 0.72, ny: 0.58, scale: 0.95, opacity: 0.90 } },
  { id: 'bomb', elId: 'btn-bomb', label: 'C4 / САПЁР', def: { nx: 0.70, ny: 0.44, scale: 1.0, opacity: 1.0 } },
  { id: 'pickup', elId: 'btn-pickup', label: 'ВЗЯТЬ C4', def: { nx: 0.60, ny: 0.44, scale: 1.0, opacity: 1.0 } },
  { id: 'ammo', elId: 'ammo-chip', label: 'ПАТРОНЫ', def: { nx: 0.90, ny: 0.93, scale: 1.0, opacity: 1.0 } },
  { id: 'weapons', elId: 'hud-weapons', label: 'СЛОТЫ ОРУЖИЯ', def: { nx: 0.50, ny: 0.91, scale: 1.0, opacity: 1.0 } },
  { id: 'vitals', elId: 'hud-vitals', label: 'HP / БРОНЯ / $', def: { nx: 0.14, ny: 0.89, scale: 1.0, opacity: 1.0 } }
];

// Portrait-friendly fallback defaults so nothing overlaps on narrow screens
const PORTRAIT_DEFS = {
  fire: { nx: 0.82, ny: 0.76, scale: 1.0, opacity: 1.0 },
  ads: { nx: 0.63, ny: 0.71, scale: 0.95, opacity: 0.95 },
  reload: { nx: 0.62, ny: 0.83, scale: 0.95, opacity: 0.95 },
  jump: { nx: 0.84, ny: 0.62, scale: 0.95, opacity: 0.95 },
  crouch: { nx: 0.67, ny: 0.58, scale: 0.92, opacity: 0.95 },
  inspect: { nx: 0.52, ny: 0.62, scale: 0.90, opacity: 0.90 },
  bomb: { nx: 0.82, ny: 0.48, scale: 0.95, opacity: 1.0 },
  pickup: { nx: 0.56, ny: 0.48, scale: 0.95, opacity: 1.0 },
  ammo: { nx: 0.82, ny: 0.89, scale: 0.95, opacity: 1.0 },
  weapons: { nx: 0.50, ny: 0.94, scale: 0.90, opacity: 1.0 },
  vitals: { nx: 0.24, ny: 0.83, scale: 0.85, opacity: 1.0 }
};

export class HudLayoutManager {
  constructor() {
    this.globalScale = 1.0;
    this.editing = false;
    this.selectedId = 'fire';
    this.layout = this._load();
    this._snapshot = null;
    this._drag = null;

    this._hudEl = document.getElementById('hud');
    this._editorEl = document.getElementById('hud-editor');
    this._nameEl = document.getElementById('he-selected-name');
    this._sizeRange = document.getElementById('he-size');
    this._sizeVal = document.getElementById('he-size-val');
    this._opacityRange = document.getElementById('he-opacity');
    this._opacityVal = document.getElementById('he-opacity-val');

    this._onExit = null;
    this._bindEvents();
    this.applyAll();
    window.addEventListener('resize', () => this.applyAll());
  }

  _isPortrait() {
    return window.innerHeight > window.innerWidth;
  }

  _getDefault(id) {
    const item = HUD_ITEMS.find((x) => x.id === id);
    const src = this._isPortrait() && PORTRAIT_DEFS[id] ? PORTRAIT_DEFS[id] : item.def;
    return { ...src };
  }

  _createDefaults() {
    const out = {};
    for (const item of HUD_ITEMS) {
      out[item.id] = this._getDefault(item.id);
    }
    return out;
  }

  _load() {
    const defs = this._createDefaults();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defs;
      const parsed = JSON.parse(raw);
      for (const item of HUD_ITEMS) {
        const s = parsed[item.id];
        if (s && typeof s.nx === 'number' && typeof s.ny === 'number') {
          defs[item.id] = {
            nx: clamp(s.nx, 0.04, 0.96),
            ny: clamp(s.ny, 0.05, 0.95),
            scale: clamp(typeof s.scale === 'number' ? s.scale : 1, 0.6, 1.8),
            opacity: clamp(typeof s.opacity === 'number' ? s.opacity : 1, 0.35, 1.0)
          };
        }
      }
    } catch {}
    return defs;
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.layout));
    } catch {}
  }

  setGlobalScale(scale) {
    this.globalScale = clamp(scale, 0.75, 1.35);
    this.applyAll();
  }

  applyAll() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    for (const item of HUD_ITEMS) {
      const el = document.getElementById(item.elId);
      if (!el) continue;
      const cfg = this.layout[item.id] || this._getDefault(item.id);
      const px = Math.round(clamp(cfg.nx * vw, 28, Math.max(28, vw - 28)));
      const py = Math.round(clamp(cfg.ny * vh, 28, Math.max(28, vh - 28)));
      const effScale = Number((cfg.scale * this.globalScale).toFixed(3));
      el.style.position = 'fixed';
      el.style.left = `${px}px`;
      el.style.top = `${py}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.opacity = String(cfg.opacity);
      el.style.transform = `translate(-50%, -50%) scale(${effScale})`;
      el.style.transformOrigin = 'center center';
    }
  }

  openEditor(onExit) {
    this._onExit = onExit || null;
    this._snapshot = JSON.parse(JSON.stringify(this.layout));
    this.editing = true;
    this._hudEl.classList.remove('hidden');
    this._hudEl.classList.add('hud-edit-mode');
    this._editorEl.classList.remove('hidden');

    // Temporarily reveal contextual buttons so user can arrange them too
    document.getElementById('btn-bomb')?.classList.remove('hidden');
    document.getElementById('btn-pickup')?.classList.remove('hidden');

    this._selectItem(this.selectedId || 'fire');
    this.applyAll();
  }

  _closeEditor(saveChanges) {
    if (saveChanges) {
      this._save();
    } else if (this._snapshot) {
      this.layout = this._snapshot;
    }
    this._snapshot = null;
    this.editing = false;
    this._drag = null;
    this._hudEl.classList.remove('hud-edit-mode');
    this._editorEl.classList.add('hidden');
    document.querySelectorAll('.hud-selected').forEach((e) => e.classList.remove('hud-selected'));

    // Hide contextual buttons back (engine HUD updates them live if playing)
    document.getElementById('btn-bomb')?.classList.add('hidden');
    document.getElementById('btn-pickup')?.classList.add('hidden');

    this.applyAll();
    this._onExit?.(saveChanges);
    this._onExit = null;
  }

  _selectItem(id) {
    this.selectedId = id;
    const meta = HUD_ITEMS.find((x) => x.id === id);
    if (!meta) return;
    document.querySelectorAll('.hud-selected').forEach((e) => e.classList.remove('hud-selected'));
    document.getElementById(meta.elId)?.classList.add('hud-selected');

    const cfg = this.layout[id];
    this._nameEl.textContent = meta.label;
    this._sizeRange.value = cfg.scale.toFixed(2);
    this._sizeVal.textContent = `${Math.round(cfg.scale * 100)}%`;
    this._opacityRange.value = cfg.opacity.toFixed(2);
    this._opacityVal.textContent = `${Math.round(cfg.opacity * 100)}%`;
  }

  _bindEvents() {
    // Capture drag/select on every HUD item ONLY while editing
    for (const item of HUD_ITEMS) {
      const el = document.getElementById(item.elId);
      if (!el) continue;

      const onStart = (clientX, clientY, pointerId, e) => {
        if (!this.editing) return;
        e.preventDefault();
        e.stopPropagation();
        this._selectItem(item.id);
        const cfg = this.layout[item.id];
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        this._drag = {
          id: item.id,
          pointerId,
          offsetX: clientX - cfg.nx * vw,
          offsetY: clientY - cfg.ny * vh
        };
      };

      const onMove = (clientX, clientY, pointerId, e) => {
        if (!this.editing || !this._drag || this._drag.id !== item.id) return;
        if (pointerId !== null && this._drag.pointerId !== pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const nx = clamp((clientX - this._drag.offsetX) / vw, 0.04, 0.96);
        const ny = clamp((clientY - this._drag.offsetY) / vh, 0.05, 0.95);
        this.layout[item.id].nx = Number(nx.toFixed(4));
        this.layout[item.id].ny = Number(ny.toFixed(4));
        this.applyAll();
      };

      const onEnd = (pointerId) => {
        if (this._drag && (pointerId === null || this._drag.pointerId === pointerId)) {
          this._drag = null;
        }
      };

      // Use capture phase so edit mode intercepts button taps cleanly before gameplay handlers
      el.addEventListener('touchstart', (e) => {
        if (!this.editing) return;
        const t = e.changedTouches[0];
        onStart(t.clientX, t.clientY, t.identifier, e);
      }, { passive: false, capture: true });

      el.addEventListener('touchmove', (e) => {
        if (!this.editing) return;
        for (const t of e.changedTouches) onMove(t.clientX, t.clientY, t.identifier, e);
      }, { passive: false, capture: true });

      el.addEventListener('touchend', (e) => {
        if (!this.editing) return;
        for (const t of e.changedTouches) onEnd(t.identifier);
      }, { passive: false, capture: true });

      el.addEventListener('touchcancel', () => {
        if (this.editing) onEnd(null);
      }, { capture: true });

      el.addEventListener('mousedown', (e) => {
        if (!this.editing) return;
        onStart(e.clientX, e.clientY, 'mouse', e);
      }, { capture: true });
    }

    // Mouse global move/up fallback for emulators / desktop testing
    window.addEventListener('mousemove', (e) => {
      if (!this.editing || !this._drag || this._drag.pointerId !== 'mouse') return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      this.layout[this._drag.id].nx = Number(clamp((e.clientX - this._drag.offsetX) / vw, 0.04, 0.96).toFixed(4));
      this.layout[this._drag.id].ny = Number(clamp((e.clientY - this._drag.offsetY) / vh, 0.05, 0.95).toFixed(4));
      this.applyAll();
    });
    window.addEventListener('mouseup', () => {
      if (this._drag?.pointerId === 'mouse') this._drag = null;
    });

    // Toolbar controls
    this._sizeRange.addEventListener('input', () => {
      const v = clamp(parseFloat(this._sizeRange.value), 0.6, 1.8);
      this.layout[this.selectedId].scale = v;
      this._sizeVal.textContent = `${Math.round(v * 100)}%`;
      this.applyAll();
    });

    document.getElementById('he-size-minus')?.addEventListener('click', () => {
      const v = clamp(this.layout[this.selectedId].scale - 0.05, 0.6, 1.8);
      this.layout[this.selectedId].scale = Number(v.toFixed(2));
      this._selectItem(this.selectedId);
      this.applyAll();
    });
    document.getElementById('he-size-plus')?.addEventListener('click', () => {
      const v = clamp(this.layout[this.selectedId].scale + 0.05, 0.6, 1.8);
      this.layout[this.selectedId].scale = Number(v.toFixed(2));
      this._selectItem(this.selectedId);
      this.applyAll();
    });

    this._opacityRange.addEventListener('input', () => {
      const v = clamp(parseFloat(this._opacityRange.value), 0.35, 1.0);
      this.layout[this.selectedId].opacity = v;
      this._opacityVal.textContent = `${Math.round(v * 100)}%`;
      this.applyAll();
    });

    document.getElementById('he-dock')?.addEventListener('click', () => {
      this._editorEl.classList.toggle('dock-bottom');
    });

    document.getElementById('he-reset-one')?.addEventListener('click', () => {
      this.layout[this.selectedId] = this._getDefault(this.selectedId);
      this._selectItem(this.selectedId);
      this.applyAll();
    });

    document.getElementById('he-reset-all')?.addEventListener('click', () => {
      this.layout = this._createDefaults();
      this._selectItem(this.selectedId);
      this.applyAll();
    });

    document.getElementById('he-cancel')?.addEventListener('click', () => this._closeEditor(false));
    document.getElementById('he-save')?.addEventListener('click', () => this._closeEditor(true));
  }
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
