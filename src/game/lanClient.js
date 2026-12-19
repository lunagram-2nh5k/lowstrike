// JS wrapper for the zero-dependency Android Capacitor LanBridge plugin.
// Works cleanly inside LowStrike.apk (100% offline LAN via hotspot/Wi-Fi).

export const LAN_PORT = 45678;

function getNativePlugin() {
  return window.Capacitor?.Plugins?.LanBridge || null;
}

export class LanTransport {
  constructor() {
    this.plugin = getNativePlugin();
    this.role = null; // 'host' | 'client' | null
    this.listeners = new Map();
    this._handles = [];
    this._attached = false;
  }

  isAvailable() {
    this.plugin = getNativePlugin();
    return !!this.plugin;
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(fn);
  }

  off(event, fn) {
    this.listeners.get(event)?.delete(fn);
  }

  _emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try { fn(payload); } catch {}
    }
  }

  async _attachNative() {
    if (this._attached || !this.isAvailable()) return;
    this._attached = true;
    const events = ['clientConnected', 'clientDisconnected', 'message', 'connected', 'disconnected', 'roomFound', 'error'];
    for (const ev of events) {
      const h = await this.plugin.addListener(ev, (payload) => {
        if (ev === 'message' && payload?.data) {
          try {
            const parsed = JSON.parse(payload.data);
            this._emit('message', { from: payload.from, msg: parsed });
          } catch {}
        } else if (ev === 'roomFound' && payload?.roomJson) {
          try {
            const info = JSON.parse(payload.roomJson);
            this._emit('roomFound', { ip: payload.ip, ...info });
          } catch {}
        } else {
          this._emit(ev, payload);
        }
      });
      this._handles.push(h);
    }
  }

  async getInfo() {
    if (!this.isAvailable()) return { available: false, ip: '—', port: LAN_PORT };
    await this._attachNative();
    return this.plugin.getInfo();
  }

  async startHost(roomInfo) {
    if (!this.isAvailable()) throw new Error('Offline LAN доступен в Android APK (LowStrike.apk)');
    await this._attachNative();
    this.role = 'host';
    return this.plugin.startHost({ port: LAN_PORT, roomJson: JSON.stringify(roomInfo) });
  }

  async updateBeacon(roomInfo) {
    if (!this.isAvailable() || this.role !== 'host') return;
    return this.plugin.updateBeacon({ roomJson: JSON.stringify(roomInfo) });
  }

  async startDiscovery() {
    if (!this.isAvailable()) return;
    await this._attachNative();
    return this.plugin.startDiscovery();
  }

  async stopDiscovery() {
    if (!this.isAvailable()) return;
    return this.plugin.stopDiscovery();
  }

  async connect(host, port = LAN_PORT) {
    if (!this.isAvailable()) throw new Error('Offline LAN доступен в Android APK (LowStrike.apk)');
    await this._attachNative();
    this.role = 'client';
    return this.plugin.connect({ host, port });
  }

  sendToHost(obj) {
    if (!this.isAvailable() || this.role !== 'client') return;
    this.plugin.send({ data: JSON.stringify(obj) });
  }

  sendToClient(clientId, obj) {
    if (!this.isAvailable() || this.role !== 'host') return;
    this.plugin.sendToClient({ clientId, data: JSON.stringify(obj) });
  }

  broadcast(obj, excludeClientId = '') {
    if (!this.isAvailable() || this.role !== 'host') return;
    this.plugin.broadcast({ data: JSON.stringify(obj), excludeClientId });
  }

  // Unified send helper: host broadcasts to all clients, client sends to host
  emitNet(obj) {
    if (this.role === 'host') this.broadcast(obj);
    else if (this.role === 'client') this.sendToHost(obj);
  }

  async stopAll() {
    this.role = null;
    if (!this.isAvailable()) return;
    try { await this.plugin.stopAll(); } catch {}
  }
}
