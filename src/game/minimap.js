import { MAPS } from './mapData.js';

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = canvas.width;
    this.h = canvas.height;
    this.mapDef = MAPS.dust2_comp;
  }

  setMap(mapDef) {
    if (mapDef) this.mapDef = mapDef;
  }

  _worldToMap(x, z) {
    const pad = 6;
    const b = this.mapDef.bounds;
    const spanX = b.maxX - b.minX;
    const spanZ = b.maxZ - b.minZ;
    const scale = Math.min((this.w - pad * 2) / spanX, (this.h - pad * 2) / spanZ);
    const drawW = spanX * scale;
    const drawH = spanZ * scale;
    const offX = (this.w - drawW) / 2;
    const offZ = (this.h - drawH) / 2;
    return [offX + (x - b.minX) * scale, offZ + (z - b.minZ) * scale];
  }

  render(state) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    ctx.fillStyle = this.mapDef.theme === 'mirage'
      ? 'rgba(28, 22, 24, 0.90)'
      : 'rgba(18, 25, 36, 0.88)';
    ctx.fillRect(0, 0, this.w, this.h);

    // Subtle radar grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const p = (this.w / 4) * i;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, this.h);
      ctx.moveTo(0, p);
      ctx.lineTo(this.w, p);
      ctx.stroke();
    }

    // Bomb site highlights (A, B, or none in Duel)
    for (const site of this.mapDef.sites || []) {
      const [sx1, sz1] = this._worldToMap(site.minX, site.minZ);
      const [sx2, sz2] = this._worldToMap(site.maxX, site.maxZ);
      const active = state.bombState === 'planted' && state.plantedSite === site.id;
      ctx.fillStyle = active ? 'rgba(255, 70, 40, 0.42)' : 'rgba(235, 86, 52, 0.22)';
      ctx.fillRect(sx1, sz1, sx2 - sx1, sz2 - sz1);
      ctx.strokeStyle = active ? '#ff5533' : 'rgba(255, 110, 64, 0.82)';
      ctx.strokeRect(sx1, sz1, sx2 - sx1, sz2 - sz1);
    }

    // Map walls & crates
    for (const box of this.mapDef.boxes) {
      if (box.y > 4.6 && box.h < 3) continue; // Skip overhead lintels
      const [x1, z1] = this._worldToMap(box.x - box.w / 2, box.z - box.d / 2);
      const [x2, z2] = this._worldToMap(box.x + box.w / 2, box.z + box.d / 2);
      ctx.fillStyle =
        box.kind === 'crate'
          ? '#8c6940'
          : this.mapDef.theme === 'mirage'
            ? '#c99373'
            : '#b7a07a';
      ctx.fillRect(x1, z1, Math.max(1.5, x2 - x1), Math.max(1.5, z2 - z1));
    }

    // Site labels
    for (const site of this.mapDef.sites || []) {
      const [scx, scz] = this._worldToMap(site.center.x, site.center.z);
      ctx.fillStyle = '#ff6a45';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(site.id, scx, scz);
    }

    // Dropped / Planted Bomb icon
    if (state.bombPos && (state.bombState === 'dropped' || state.bombState === 'planted')) {
      const [bx, bz] = this._worldToMap(state.bombPos.x, state.bombPos.z);
      const pulse = state.bombState === 'planted' ? (Math.sin(performance.now() * 0.014) * 0.5 + 0.5) : 0;
      ctx.fillStyle = state.bombState === 'planted' ? (pulse > 0.4 ? '#ff2a2a' : '#ffaa00') : '#ffcf33';
      ctx.beginPath();
      ctx.arc(bx, bz, 4.2 + pulse * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Operators
    for (const op of state.operators) {
      if (!op.alive || op.isPlayer) continue;
      const isAlly = op.team === state.playerTeam;
      if (!isAlly && !op.spotted) continue;
      const [ox, oz] = this._worldToMap(op.pos.x, op.pos.z);
      ctx.fillStyle = isAlly ? (op.team === 'ct' ? '#4ca3ff' : '#ffb84d') : '#ff3d3d';
      ctx.beginPath();
      ctx.arc(ox, oz, isAlly ? 3.4 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      if (op.hasBomb && isAlly) {
        ctx.strokeStyle = '#ffdd33';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Player cone & marker
    const [px, pz] = this._worldToMap(state.playerPos.x, state.playerPos.z);
    const angle = Math.atan2(-Math.cos(state.playerYaw), -Math.sin(state.playerYaw));
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(angle);
    const cone = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
    cone.addColorStop(0, 'rgba(255,255,255,0.45)');
    cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 20, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0d1320';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
