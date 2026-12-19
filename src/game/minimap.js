import { MAP_BOUNDS, MAP_BOXES, SITE_A, SITE_B } from './mapData.js';

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = canvas.width;
    this.h = canvas.height;
  }

  _worldToMap(x, z) {
    const pad = 6;
    const spanX = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;
    const spanZ = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ;
    const mx = pad + ((x - MAP_BOUNDS.minX) / spanX) * (this.w - pad * 2);
    const mz = pad + ((z - MAP_BOUNDS.minZ) / spanZ) * (this.h - pad * 2);
    return [mx, mz];
  }

  render(state) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // Background radar surface
    ctx.fillStyle = 'rgba(18, 25, 36, 0.88)';
    ctx.fillRect(0, 0, this.w, this.h);

    // Subtle grid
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

    // Site A zone highlight
    const [ax1, az1] = this._worldToMap(SITE_A.minX, SITE_A.minZ);
    const [ax2, az2] = this._worldToMap(SITE_A.maxX, SITE_A.maxZ);
    ctx.fillStyle = state.bombState === 'planted' ? 'rgba(255, 70, 40, 0.36)' : 'rgba(235, 86, 52, 0.22)';
    ctx.fillRect(ax1, az1, ax2 - ax1, az2 - az1);
    ctx.strokeStyle = 'rgba(255, 110, 64, 0.8)';
    ctx.strokeRect(ax1, az1, ax2 - ax1, az2 - az1);
    const [bx1,bz1]=this._worldToMap(SITE_B.minX,SITE_B.minZ),[bx2,bz2]=this._worldToMap(SITE_B.maxX,SITE_B.maxZ);
    ctx.fillStyle='rgba(255,170,50,.18)';ctx.fillRect(bx1,bz1,bx2-bx1,bz2-bz1);ctx.strokeStyle='rgba(255,190,80,.8)';ctx.strokeRect(bx1,bz1,bx2-bx1,bz2-bz1);

    // Map walls & crates
    for (const box of MAP_BOXES) {
      if (box.y > 4.6 && box.h < 3) continue; // Skip overhead lintels
      const [x1, z1] = this._worldToMap(box.x - box.w / 2, box.z - box.d / 2);
      const [x2, z2] = this._worldToMap(box.x + box.w / 2, box.z + box.d / 2);
      ctx.fillStyle = box.kind === 'crate' ? '#8c6940' : '#b7a07a';
      ctx.fillRect(x1, z1, Math.max(1.5, x2 - x1), Math.max(1.5, z2 - z1));
    }

    // Site A label
    const [acx, acz] = this._worldToMap(SITE_A.center.x, SITE_A.center.z);
    ctx.fillStyle = '#ff6a45';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', acx, acz);
    const [bcx,bcz]=this._worldToMap(SITE_B.center.x,SITE_B.center.z);ctx.fillStyle='#ffbd58';ctx.fillText('B',bcx,bcz);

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
    // In Three.js yaw=0 faces -Z; forward vector is (-sin(yaw), -cos(yaw))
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
