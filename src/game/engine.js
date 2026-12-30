import * as THREE from 'three';
import {
  GAME_CONFIG,
  GAME_MODES,
  DUEL_WEAPONS,
  TEAMS,
  DIFFICULTY,
  WEAPONS,
  BUY_CATALOG
} from './constants.js';
import { SoundEngine } from './audio.js';
import { getEquippedSkin } from './skins.js';
import {
  MAPS,
  buildMap,
  findWaypointPath,
  nearestWaypoint,
  getZoneName
} from './mapData.js';
import {
  loadRankedData,
  saveRankedData,
  getRankFromElo,
  computeEloDelta,
  clampElo
} from './ranks.js';
import {
  createOperatorMesh,
  createViewModel,
  createWeaponModel,
  createNameTagSprite
} from './models.js';
import { buildMenuDiorama } from './menuScene.js';
import { Minimap } from './minimap.js';

export class LowStrikeEngine {
  constructor(canvas, uiCallbacks) {
    this.canvas = canvas;
    this.ui = uiCallbacks;
    this.sound = new SoundEngine();

    // Renderer tuned for crisp low-poly look + smooth Android WebGL FPS
    const dpr = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: dpr <= 1.5,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(dpr, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    // Two lightweight scenes sharing one renderer
    this.menuScene = new THREE.Scene();
    this.menuScene.fog = new THREE.Fog(0xdcc8a2, 18, 70);
    this.menuCamera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 150);
    this._setupLights(this.menuScene, 14);
    this.menuDiorama = buildMenuDiorama(this.menuScene);

    this.gameScene = new THREE.Scene();
    this.gameScene.fog = new THREE.Fog(0xdcc9a5, 36, 120);
    this.camera = new THREE.PerspectiveCamera(76, 16 / 9, 0.08, 220);
    this.gameScene.add(this.camera);
    this._setupLights(this.gameScene, 36);
    const built = buildMap(this.gameScene, 'dust2_comp');
    this.mapGroup = built.mapGroup;
    this.colliders = built.colliders;
    this.shootMeshes = built.shootMeshes;
    this.glbMeshes = built.glbMeshes || [];
    this.glbReady = built.glbReady !== false;
    this._colRay = new THREE.Raycaster();
    this._colDir = new THREE.Vector3();
    this._colOrigin = new THREE.Vector3();
    this._downDir = new THREE.Vector3(0, -1, 0);
    this.mapDef = built.mapDef;
    this.wpMap = Object.fromEntries(this.mapDef.waypoints.map((w) => [w.id, w]));

    // Viewmodel attached to player camera
    this.viewModel = createViewModel('ct');
    this.camera.add(this.viewModel.root);

    // Physical bomb mesh (dropped / planted)
    this.bombMesh = createWeaponModel('bomb');
    this.bombMesh.scale.setScalar(1.35);
    this.bombMesh.visible = false;
    this.gameScene.add(this.bombMesh);

    this.bombGlowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 16),
      new THREE.MeshBasicMaterial({
        color: 0xff3b2f,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    this.bombGlowRing.rotation.x = -Math.PI / 2;
    this.bombGlowRing.position.y = 0.06;
    this.bombGlowRing.visible = false;
    this.gameScene.add(this.bombGlowRing);

    // Raycaster & transient FX pools
    this.raycaster = new THREE.Raycaster();
    this.tracers = [];
    this.particles = [];
    this.explosionMesh = null;

    // Minimap
    const miniCanvas = document.getElementById('minimap-canvas');
    this.minimap = miniCanvas ? new Minimap(miniCanvas) : null;

    // Mode & Settings
    this.mode = 'menu'; // 'menu' | 'playing' | 'paused'
    this.isRanked = false;
    this.modeId = 'competitive';
    this.mapId = 'dust2_comp';
    this.playerTeam = 'ct';
    this.enemyDiffId = 'normal';
    this.allyDiffId = 'normal';
    this.baseFov = 76;
    this.autoFire = false;
    this.plantedSite = null;
    this.rankedData = loadRankedData();
    this.minimap?.setMap(this.mapDef);

    // Input state
    this.input = {
      moveX: 0,
      moveY: 0,
      firing: false,
      crouched: false,
      bombHolding: false
    };

    // Match state
    this.score = { ct: 0, t: 0 };
    this.roundNum = 1;
    this.phase = 'buy'; // 'buy' | 'live' | 'planted' | 'postRound' | 'matchEnd'
    this.phaseTimer = 0;
    this.bombState = 'carried'; // 'carried' | 'dropped' | 'planted' | 'defused' | 'exploded'
    this.bombPos = new THREE.Vector3();
    this.bombTimer = 0;
    this.bombBeepAccum = 0;
    this.bombCarrier = null;

    this.matchStats = { kills: 0, deaths: 0, headshots: 0, plants: 0 };
    this.totalStats = this._loadStats();

    // Player state
    this.player = {
      team: 'ct',
      name: 'ВЫ',
      pos: new THREE.Vector3(0, 0, -21),
      vel: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      hp: 100,
      armor: 100,
      hasDefuseKit: false,
      hasBomb: false,
      cash: GAME_CONFIG.startCash,
      alive: true,
      onGround: true,
      eyeHeight: GAME_CONFIG.playerHeight,
      ads: false,
      recoilPitch: 0,
      recoilYaw: 0,
      sprayIndex: 0,
      sprayResetTimer: 0,
      dynamicSpread: 0,
      fireCooldown: 0,
      reloadTimer: 0,
      muzzleTimer: 0,
      drawTimer: 0,
      drawDuration: 0.45,
      inspectTimer: 0,
      inspectDuration: 2.3,
      slashTimer: 0,
      bobTime: 0,
      stepAccum: 0,
      shake: 0,
      slots: { primary: null, pistol: 'usp', knife: 'knife', bomb: null },
      activeSlot: 'pistol',
      ammo: {},
      plantProgress: 0,
      defuseProgress: 0
    };

    // Operators list (player + bots + LAN remote players)
    this.operators = [];
    this.bots = [];
    this.botMeshes = new Map();
    this.spectateTarget = null;

    // Offline LAN multiplayer state
    this.isLan = false;
    this.lanTransport = null;
    this.lanRole = null; // 'host' | 'client' | null
    this.lanSelfId = 'host';
    this.lanPlayerName = 'PLAYER';
    this.lanRoster = [];
    this.lanFillBots = false;
    this.lanPlayers = new Map(); // id -> remotePlayer
    this.lanMeshes = new Map();  // root -> remotePlayer
    this._lanSyncAccum = 0;
    this._lanTickAccum = 0;

    // Timers
    this._lastTime = performance.now();
    this._raf = null;
    this._clock = 0;
    this._uiAccum = 0;
    this._autoFireDelay = 0;
    this._hitmarkerTimer = 0;
    this._damageFlash = 0;
    this._damageDirAngle = null;
    this._damageArcTimer = 0;
    this._whiteFlash = 0;

    this._onResize();
    window.addEventListener('resize', () => this._onResize());
    this._loop();
  }

  _setupLights(scene, shadowRange) {
    const hemi = new THREE.HemisphereLight(0x9ac6ff, 0xc9a36f, 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1d4, 1.55);
    sun.position.set(22, 36, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -shadowRange;
    sun.shadow.camera.right = shadowRange;
    sun.shadow.camera.top = shadowRange;
    sun.shadow.camera.bottom = -shadowRange;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0x88b4f0, 0.35);
    fill.position.set(-20, 14, -22);
    scene.add(fill);
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.menuCamera.aspect = w / h;
    this.menuCamera.updateProjectionMatrix();
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _loadStats() {
    try {
      const raw = localStorage.getItem('lowstrike_stats');
      if (raw) return JSON.parse(raw);
    } catch {}
    return { wins: 0, kills: 0 };
  }

  _saveStats() {
    try {
      localStorage.setItem('lowstrike_stats', JSON.stringify(this.totalStats));
    } catch {}
  }

  getTotalStats() {
    return this.totalStats;
  }

  setFov(fov) {
    this.baseFov = fov;
    if (!this.player.ads) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }

  setAutoFire(flag) {
    this.autoFire = !!flag;
  }

  setSoundEnabled(flag) {
    this.sound.setEnabled(flag);
  }

  unlockAudio() {
    this.sound.unlock();
  }

  setAiDifficulty(enemyDiffId, allyDiffId) {
    if (DIFFICULTY[enemyDiffId]) this.enemyDiffId = enemyDiffId;
    if (DIFFICULTY[allyDiffId]) this.allyDiffId = allyDiffId;
  }

  _getBotDiff(bot) {
    const id = bot.team === this.playerTeam ? this.allyDiffId : this.enemyDiffId;
    return DIFFICULTY[id] || DIFFICULTY.normal;
  }

  getRankedData() {
    return this.rankedData;
  }

  _loadMap(mapId) {
    if (this.mapGroup) {
      this.gameScene.remove(this.mapGroup);
      this.mapGroup = null;
    }
    const built = buildMap(this.gameScene, mapId, (meshes) => {
      this.glbMeshes = meshes || [];
      this.glbReady = true;
      this._snapEntityToFloor(this.player.pos);
      for (const op of this.operators) {
        if (op && op.pos) this._snapEntityToFloor(op.pos);
      }
    });
    this.mapGroup = built.mapGroup;
    this.colliders = built.colliders;
    this.shootMeshes = built.shootMeshes;
    this.glbMeshes = built.glbMeshes || [];
    this.glbReady = built.glbReady !== false;
    this.mapDef = built.mapDef;
    this.mapId = this.mapDef.id;
    this.wpMap = Object.fromEntries(this.mapDef.waypoints.map((w) => [w.id, w]));
    const themeFog = {
      dust:      [0xdcc9a5, 36, 125],
      mirage:    [0xe7c6aa, 36, 125],
      sandstone: [0xdfc9a2, 42, 138],
      rust:      [0xc7bdb5, 38, 125],
      province:  [0xdde2e8, 45, 145],
      prison:    [0xa8b4c2, 26, 98],
      hanami:    [0xe8dce0, 44, 140],
      dune:      [0xe5c894, 42, 135],
      breeze:    [0xd2eafc, 50, 160]
    };
    const tf = themeFog[this.mapDef.theme] || themeFog.dust;
    this.gameScene.fog.color.setHex(tf[0]);
    this.gameScene.fog.near = tf[1];
    this.gameScene.fog.far = tf[2];
    this.minimap?.setMap(this.mapDef);
  }

  // --- Match Flow ---
  startMatch(teamId, enemyDiffId, allyDiffId = enemyDiffId, modeId = this.modeId, mapId = this.mapId, isRanked = false) {
    this.sound.unlock();
    this.isRanked = !!isRanked;
    this.modeId = GAME_MODES[modeId] ? modeId : 'competitive';
    const modeCfg = GAME_MODES[this.modeId];

    // In Ranked: both map and side (CT/T) are strictly randomized!
    const chosenMap = this.isRanked
      ? modeCfg.maps[Math.floor(Math.random() * modeCfg.maps.length)]
      : (modeCfg.maps.includes(mapId) ? mapId : modeCfg.maps[0]);
    const chosenTeam = this.isRanked
      ? (Math.random() < 0.5 ? 'ct' : 't')
      : teamId;

    this._loadMap(chosenMap);

    this.playerTeam = chosenTeam;
    this.enemyDiffId = DIFFICULTY[enemyDiffId] ? enemyDiffId : 'normal';
    this.allyDiffId = DIFFICULTY[allyDiffId] ? allyDiffId : 'normal';
    this.score = { ct: 0, t: 0 };
    this.roundNum = 1;
    this.matchStats = { kills: 0, deaths: 0, headshots: 0, plants: 0 };

    this.player.team = chosenTeam;
    this.player.cash = modeCfg.startCash;
    this.player.hasDefuseKit = false;
    this.player.armor = 100;
    this.player.slots = {
      primary: null,
      pistol: chosenTeam === 'ct' ? 'usp' : 'glock',
      knife: 'knife',
      bomb: null
    };
    this._resetAmmoForPlayer();
    this.viewModel.setTeam(chosenTeam);

    this.mode = 'playing';
    this._clearBots();
    this._startRound();
  }

  returnToMenu() {
    this.mode = 'menu';
    this._clearFx();
    this._clearBots();
    this._clearLanPlayers();
    this.isLan = false;
    this.lanRole = null;
    this.bombMesh.visible = false;
    this.bombGlowRing.visible = false;
  }

  _clearLanPlayers() {
    for (const rp of this.lanPlayers.values()) {
      this.gameScene.remove(rp.meshObj.root);
    }
    this.lanPlayers.clear();
    this.lanMeshes.clear();
  }

  // --- Offline LAN Match API ---
  startLanMatch({ transport, role, selfId, selfName, roster, modeId, mapId, fillBots = false }) {
    this.sound.unlock();
    this.isLan = true;
    this.isRanked = false;
    this.lanTransport = transport;
    this.lanRole = role;
    this.lanSelfId = selfId;
    this.lanPlayerName = selfName || 'PLAYER';
    this.lanRoster = Array.isArray(roster) ? roster.map((r) => ({ ...r })) : [];
    this.lanFillBots = !!fillBots;

    this.modeId = GAME_MODES[modeId] ? modeId : 'duel';
    const modeCfg = GAME_MODES[this.modeId];
    const chosenMap = modeCfg.maps.includes(mapId) ? mapId : modeCfg.maps[0];
    this._loadMap(chosenMap);

    const me = this.lanRoster.find((p) => p.id === selfId) || this.lanRoster[0];
    this.playerTeam = me?.team || 'ct';
    this.player.team = this.playerTeam;
    this.player.name = this.lanPlayerName;
    this.score = { ct: 0, t: 0 };
    this.roundNum = 1;
    this.matchStats = { kills: 0, deaths: 0, headshots: 0, plants: 0 };

    this.player.cash = modeCfg.startCash;
    this.player.hasDefuseKit = false;
    this.player.armor = 100;
    this.player.slots = {
      primary: null,
      pistol: this.playerTeam === 'ct' ? 'usp' : 'glock',
      knife: 'knife',
      bomb: null
    };
    this._resetAmmoForPlayer();
    this.viewModel.setTeam(this.playerTeam);

    this.mode = 'playing';
    this._clearBots();
    this._clearLanPlayers();

    if (this.lanRole === 'host') {
      this._startLanRoundHost();
    } else {
      // Client waits for host's authoritative roundStart packet
      this.phase = 'buy';
      this.phaseTimer = modeCfg.buyTime;
      this.ui.onBanner?.('LAN ПОДКЛЮЧЕНО', 'Старт раунда...', 1.5);
    }
  }

  _startLanRoundHost() {
    const modeCfg = GAME_MODES[this.modeId] || GAME_MODES.duel;
    const isDuel = this.modeId === 'duel';
    const duelW = isDuel ? DUEL_WEAPONS[Math.floor(Math.random() * DUEL_WEAPONS.length)] : null;
    // Choose bomb carrier among T human players (or first T bot)
    const tHumans = this.lanRoster.filter((p) => p.team === 't');
    const bombCarrierId = modeCfg.hasBomb && tHumans.length ? tHumans[0].id : null;

    const payload = {
      t: 'roundStart',
      roundNum: this.roundNum,
      modeId: this.modeId,
      mapId: this.mapId,
      score: { ...this.score },
      duelWeaponId: duelW,
      bombCarrierId,
      roster: this.lanRoster
    };
    this.lanTransport?.broadcast(payload);
    this._applyLanRoundStart(payload);
  }

  _applyLanRoundStart(pkt) {
    const modeCfg = GAME_MODES[pkt.modeId || this.modeId] || GAME_MODES.duel;
    this.roundNum = pkt.roundNum || this.roundNum;
    this.score = pkt.score ? { ...pkt.score } : this.score;
    this.duelWeaponId = pkt.duelWeaponId || null;
    if (Array.isArray(pkt.roster)) this.lanRoster = pkt.roster;

    this._clearFx();
    this._clearBots();
    this._clearLanPlayers();
    this.bombState = modeCfg.hasBomb ? 'carried' : 'none';
    this.plantedSite = null;
    this.bombTimer = GAME_CONFIG.bombTime;
    this.bombBeepAccum = 0;
    this.bombMesh.visible = false;
    this.bombGlowRing.visible = false;
    this.spectateTarget = null;
    this.phase = 'buy';
    this.phaseTimer = modeCfg.buyTime;

    // Assign deterministic spawn slot indices per team
    const slotCounters = { ct: 0, t: 0 };
    const spawnById = new Map();
    for (const r of this.lanRoster) {
      const t = r.team === 't' ? 't' : 'ct';
      const idx = slotCounters[t]++;
      const spList = this.mapDef.spawns[t];
      spawnById.set(r.id, spList[idx % spList.length]);
    }

    // Reset local player
    const mySpawn = spawnById.get(this.lanSelfId) || this.mapDef.spawns[this.playerTeam][0];
    this.player.pos.set(mySpawn.x, 0, mySpawn.z);
    this.player.vel.set(0, 0, 0);
    this.player.yaw = mySpawn.yaw;
    this.player.pitch = 0;
    this.player.hp = 100;
    if (this.player.armor < 50 || this.modeId === 'duel') this.player.armor = this.modeId === 'duel' ? 100 : 0;
    this.player.alive = true;
    this.player.onGround = true;
    this.player.ads = false;
    this.player.reloadTimer = 0;
    this.player.fireCooldown = 0;
    this.player.recoilPitch = 0;
    this.player.recoilYaw = 0;
    this.player.sprayIndex = 0;
    this.player.sprayResetTimer = 0;
    this.player.dynamicSpread = 0;
    this.player.plantProgress = 0;
    this.player.defuseProgress = 0;
    this.player.hasBomb = modeCfg.hasBomb && pkt.bombCarrierId === this.lanSelfId;
    this.player.slots.bomb = this.player.hasBomb ? 'bomb' : null;

    if (this.modeId === 'duel' && this.duelWeaponId) {
      const dw = WEAPONS[this.duelWeaponId];
      if (dw.slot === 'primary') {
        this.player.slots.primary = dw.id;
        this.player.slots.pistol = this.playerTeam === 'ct' ? 'usp' : 'glock';
      } else {
        this.player.slots.primary = null;
        this.player.slots.pistol = dw.id;
      }
      this._resetAmmoForPlayer();
      this.selectSlot(dw.slot);
    } else {
      this.player.slots.pistol = this.playerTeam === 'ct' ? 'usp' : 'glock';
      this._resetAmmoForPlayer();
      this.selectSlot(this.player.slots.primary ? 'primary' : 'pistol');
    }

    this.operators = [
      {
        isPlayer: true,
        id: this.lanSelfId,
        team: this.player.team,
        name: this.player.name,
        pos: this.player.pos,
        alive: true,
        hasBomb: this.player.hasBomb,
        spotted: false
      }
    ];

    // Spawn remote human players
    for (const r of this.lanRoster) {
      if (r.id === this.lanSelfId) continue;
      const sp = spawnById.get(r.id) || this.mapDef.spawns[r.team][0];
      const meshObj = createOperatorMesh(r.team, true);
      const startW = this.duelWeaponId || (r.team === 'ct' ? 'm4a1' : 'ak47');
      meshObj.setWeapon(startW);
      meshObj.root.position.set(sp.x, 0, sp.z);
      meshObj.root.rotation.y = sp.yaw + Math.PI;
      // Add floating name tag above allies so teammates are unmistakable!
      if (r.team === this.playerTeam) {
        meshObj.root.add(createNameTagSprite(r.name, r.team));
      }
      meshObj.root.traverse((c) => {
        if (c.isMesh) {
          c.userData.remotePlayerId = r.id;
          c.userData.operatorRoot = meshObj.root;
        }
      });
      this.gameScene.add(meshObj.root);

      const rp = {
        isRemote: true,
        id: r.id,
        name: r.name || r.id,
        team: r.team,
        meshObj,
        pos: new THREE.Vector3(sp.x, 0, sp.z),
        targetPos: new THREE.Vector3(sp.x, 0, sp.z),
        yaw: sp.yaw,
        targetYaw: sp.yaw,
        hp: 100,
        alive: true,
        hasBomb: modeCfg.hasBomb && pkt.bombCarrierId === r.id,
        weaponId: startW,
        walkPhase: 0,
        muzzleTimer: 0,
        deathTime: 0,
        spotted: true
      };
      this.lanPlayers.set(r.id, rp);
      this.lanMeshes.set(meshObj.root, rp);
      this.operators.push(rp);
    }

    // Host optionally fills empty slots with bots
    if (this.lanRole === 'host' && this.lanFillBots) {
      ['ct', 't'].forEach((teamId) => {
        const used = slotCounters[teamId];
        const spList = this.mapDef.spawns[teamId];
        const names = [...TEAMS[teamId].names];
        const diff = DIFFICULTY[teamId === this.playerTeam ? this.allyDiffId : this.enemyDiffId];
        for (let i = used; i < modeCfg.teamSize; i++) {
          const sp = spList[i % spList.length];
          const meshObj = createOperatorMesh(teamId, true);
          const wId = this._pickBotWeapon(teamId);
          meshObj.setWeapon(wId);
          meshObj.root.position.set(sp.x, 0, sp.z);
          meshObj.root.rotation.y = sp.yaw + Math.PI;
          this.gameScene.add(meshObj.root);
          const bot = {
            isPlayer: false,
            id: `bot_${teamId}_${i}`,
            name: names[i % names.length],
            team: teamId,
            meshObj,
            pos: new THREE.Vector3(sp.x, 0, sp.z),
            yaw: sp.yaw,
            hp: diff.botHp,
            alive: true,
            weaponId: wId,
            hasBomb: false,
            spotted: false,
            spottedTimer: 0,
            deathTime: 0,
            fireCooldown: 0.35 + Math.random() * 0.35,
            reactionTimer: 0,
            targetEnemy: null,
            lastKnownPos: null,
            memoryTimer: 0,
            path: [],
            pathIdx: 0,
            lane: ['long', 'mid', 'west'][i % 3],
            walkPhase: Math.random() * 6,
            strafeDir: Math.random() > 0.5 ? 1 : -1,
            strafeTimer: 1.1,
            muzzleTimer: 0,
            hitFlash: 0,
            planting: false,
            defusing: false,
            actionTimer: 0,
            stuckTimer: 0,
            stuckPos: new THREE.Vector3(sp.x, 0, sp.z),
            unstuckTimer: 0,
            unstuckDir: 1
          };
          this.bots.push(bot);
          this.operators.push(bot);
          this.botMeshes.set(meshObj.root, bot);
          this._assignInitialBotPath(bot, this.mapDef.sites?.[0]?.id || null);
        }
      });
    }

    const hint = this.modeId === 'duel'
      ? `LAN Дуэль · Оружие: ${WEAPONS[this.duelWeaponId]?.name || 'АВТО'}`
      : `LAN · ${this.playerTeam.toUpperCase()} · ${this.mapDef.name}`;
    this.ui.onBanner?.(`РАУНД ${this.roundNum}`, hint, 2.2);
    this.ui.onKillFeedClear?.();
  }

  handleLanMessage(from, msg) {
    if (!this.isLan || !msg || !msg.t) return;

    // Host relays client messages to everyone else!
    if (this.lanRole === 'host' && from !== 'host') {
      if (msg.t === 'ps') {
        msg.id = from;
        this.lanTransport?.broadcast(msg, from);
      } else if (msg.t === 'shot') {
        msg.id = from;
        this.lanTransport?.broadcast(msg, from);
      } else if (msg.t === 'hit') {
        const attacker = this.lanPlayers.get(from);
        this._hostHandleRemoteHit(attacker, msg);
        return;
      } else if (msg.t === 'plant') {
        const planter = this.lanPlayers.get(from);
        if (this.bombState === 'carried') {
          this._plantBomb(msg.x, msg.z, planter, msg.siteId || 'A');
          this.lanTransport?.broadcast({ t: 'bomb', state: 'planted', x: msg.x, z: msg.z, siteId: msg.siteId || 'A' });
        }
        return;
      } else if (msg.t === 'defuse') {
        if (this.bombState === 'planted') {
          const def = this.lanPlayers.get(from);
          this._defuseBomb(def);
        }
        return;
      } else if (msg.t === 'pickup') {
        if (this.bombState === 'dropped') {
          const p = this.lanPlayers.get(from);
          if (p) {
            this.bombState = 'carried';
            p.hasBomb = true;
            this.bombMesh.visible = false;
            this.bombGlowRing.visible = false;
            this.lanTransport?.broadcast({ t: 'bomb', state: 'carried', carrierId: from });
          }
        }
        return;
      }
    }

    // Apply incoming messages on BOTH host and client
    if (msg.t === 'roundStart') {
      this._applyLanRoundStart(msg);
    } else if (msg.t === 'ps' && msg.id && msg.id !== this.lanSelfId) {
      // Ignore stale position/death packets from previous rounds!
      if (typeof msg.round === 'number' && msg.round !== this.roundNum) return;
      const rp = this.lanPlayers.get(msg.id);
      if (rp) {
        rp.targetPos.set(msg.x, msg.y, msg.z);
        rp.targetYaw = msg.yaw;
        if (this.phase === 'live' || this.phase === 'planted') {
          rp.hp = msg.hp ?? rp.hp;
          if (msg.alive === false && rp.alive) {
            this._markRemoteDead(rp);
          }
        }
        if (msg.wId && msg.wId !== rp.weaponId) {
          rp.weaponId = msg.wId;
          rp.meshObj.setWeapon(msg.wId);
        }
      }
    } else if (msg.t === 'shot' && msg.id !== this.lanSelfId) {
      if (typeof msg.round === 'number' && msg.round !== this.roundNum) return;
      const rp = this.lanPlayers.get(msg.id);
      if (rp) rp.muzzleTimer = 0.06;
      const fromV = new THREE.Vector3(msg.fx, msg.fy, msg.fz);
      const toV = new THREE.Vector3(msg.tx, msg.ty, msg.tz);
      this._spawnTracer(fromV, toV, 0xffd27a);
      const d = fromV.distanceTo(this.player.pos);
      this.sound.playShot(msg.wId || 'm4a1', Math.max(0.08, Math.min(0.65, 1 - d / 48)));
    } else if (msg.t === 'dmg' && msg.targetId === this.lanSelfId) {
      if (typeof msg.round === 'number' && msg.round !== this.roundNum) return;
      if (this.phase === 'buy' || this.phase === 'postRound') return;
      const att = this.lanPlayers.get(msg.killerId) || { name: msg.killerName || 'ENEMY', team: msg.killerTeam || 't', pos: this.player.pos };
      this._damagePlayer(msg.dmg, att, !!msg.head, msg.weapon || 'AK-47', true);
    } else if (msg.t === 'kill') {
      if (typeof msg.round === 'number' && msg.round !== this.roundNum) return;
      const vic = msg.victimId === this.lanSelfId ? this.operators[0] : this.lanPlayers.get(msg.victimId);
      if (vic && vic.isRemote && vic.alive) this._markRemoteDead(vic);
      if (msg.victimId === this.lanSelfId && this.player.alive) {
        this.player.alive = false;
        this.player.hp = 0;
        this.matchStats.deaths++;
      }
      if (msg.killerId === this.lanSelfId && msg.victimId !== this.lanSelfId) {
        this.matchStats.kills++;
        if (msg.head) this.matchStats.headshots++;
      }
      this.ui.onKillFeed?.({
        killer: msg.killerName || '?',
        killerTeam: msg.killerTeam || 'ct',
        victim: msg.victimId === this.lanSelfId ? 'ВЫ' : (msg.victimName || '?'),
        victimTeam: msg.victimTeam || 't',
        weapon: msg.weapon || '',
        headshot: !!msg.head
      });
    } else if (msg.t === 'phase') {
      this.phase = msg.phase;
      this.phaseTimer = msg.timer;
      if (msg.score) this.score = { ...msg.score };
      if (msg.phase === 'live') {
        this.ui.onBuyPhaseEnd?.();
        this.ui.onBanner?.('В БОЙ!', 'LAN матч начался!', 1.2);
      }
    } else if (msg.t === 'bomb') {
      if (msg.state === 'planted') {
        this.bombState = 'planted';
        this.plantedSite = msg.siteId || 'A';
        this.phase = 'planted';
        this.bombTimer = GAME_CONFIG.bombTime;
        this.bombBeepAccum = 0;
        this.bombPos.set(msg.x, 0.08, msg.z);
        this.bombMesh.position.set(msg.x, 0.1, msg.z);
        this.bombMesh.visible = true;
        this.bombGlowRing.position.set(msg.x, 0.05, msg.z);
        this.bombGlowRing.visible = true;
        this.sound.playBombPlant();
        this.ui.onBanner?.('БОМБА УСТАНОВЛЕНА!', `35 сек. до взрыва на точке ${this.plantedSite}`, 2.2);
      } else if (msg.state === 'dropped') {
        this._dropBomb(msg.x, msg.z);
      } else if (msg.state === 'carried') {
        this.bombState = 'carried';
        this.bombMesh.visible = false;
        this.bombGlowRing.visible = false;
        this.player.hasBomb = msg.carrierId === this.lanSelfId;
        this.player.slots.bomb = this.player.hasBomb ? 'bomb' : null;
        for (const rp of this.lanPlayers.values()) rp.hasBomb = rp.id === msg.carrierId;
      } else if (msg.state === 'defused') {
        this.bombState = 'defused';
        this.bombMesh.visible = false;
        this.bombGlowRing.visible = false;
        this.sound.playDefuse();
      } else if (msg.state === 'exploded') {
        this._explodeBomb();
      }
    } else if (msg.t === 'roundEnd') {
      this.score = msg.score ? { ...msg.score } : this.score;
      this.phase = 'postRound';
      this.phaseTimer = GAME_CONFIG.postRoundTime;
      const won = msg.winner === this.playerTeam;
      this.sound.playRoundEnd(won);
      this.ui.onBanner?.(
        msg.winner === 'ct' ? 'ПОБЕДА СПЕЦНАЗА' : 'ПОБЕДА АТАКИ',
        msg.reason || '',
        GAME_CONFIG.postRoundTime - 0.3
      );
    } else if (msg.t === 'matchEnd') {
      this.phase = 'matchEnd';
      this.score = msg.score ? { ...msg.score } : this.score;
      const won = msg.winner === this.playerTeam;
      this.ui.onMatchEnd?.({
        won,
        isRanked: false,
        isLan: true,
        modeLabel: `LAN · ${GAME_MODES[this.modeId]?.short || ''}`,
        mapName: this.mapDef.name,
        scoreCt: this.score.ct,
        scoreT: this.score.t,
        stats: this.matchStats
      });
    }
  }

  _hostHandleRemoteHit(attacker, msg) {
    if (!attacker || !msg.targetId) return;
    if (typeof msg.round === 'number' && msg.round !== this.roundNum) return;
    if (this.phase !== 'live' && this.phase !== 'planted') return;
    if (msg.targetId === this.lanSelfId) {
      this._damagePlayer(msg.dmg, attacker, !!msg.head, msg.weapon || '');
      return;
    }
    const target = this.lanPlayers.get(msg.targetId);
    if (!target || !target.alive) return;
    target.hp -= msg.dmg;
    this.lanTransport?.sendToClient(target.id, {
      t: 'dmg',
      round: this.roundNum,
      targetId: target.id,
      dmg: msg.dmg,
      head: !!msg.head,
      weapon: msg.weapon || '',
      killerId: attacker.id,
      killerName: attacker.name,
      killerTeam: attacker.team
    });
    if (target.hp <= 0) {
      this._markRemoteDead(target);
      const killPkt = {
        t: 'kill',
        round: this.roundNum,
        killerId: attacker.id,
        killerName: attacker.name,
        killerTeam: attacker.team,
        victimId: target.id,
        victimName: target.name,
        victimTeam: target.team,
        weapon: msg.weapon || '',
        head: !!msg.head
      };
      this.lanTransport?.broadcast(killPkt);
      this.handleLanMessage('host', killPkt);
    }
  }

  _markRemoteDead(rp) {
    rp.alive = false;
    rp.hp = 0;
    rp.deathTime = 0;
    rp.meshObj.root.traverse((c) => {
      if (c.isMesh) {
        c.userData.hitbox = null;
        c.userData.remotePlayerId = null;
      }
    });
    if (this.lanRole === 'host' && rp.hasBomb && this.bombState === 'carried') {
      rp.hasBomb = false;
      this._dropBomb(rp.pos.x, rp.pos.z);
      this.lanTransport?.broadcast({ t: 'bomb', state: 'dropped', x: rp.pos.x, z: rp.pos.z });
    }
  }

  handleLanDisconnect(clientId) {
    const rp = this.lanPlayers.get(clientId);
    if (rp) {
      this.gameScene.remove(rp.meshObj.root);
      this.lanPlayers.delete(clientId);
      this.lanMeshes.delete(rp.meshObj.root);
      this.operators = this.operators.filter((o) => o.id !== clientId);
    }
    this.lanRoster = this.lanRoster.filter((r) => r.id !== clientId);
  }

  setPaused(flag) {
    if (this.mode === 'menu') return;
    this.mode = flag ? 'paused' : 'playing';
    if (!flag) this._lastTime = performance.now();
  }

  _resetAmmoForPlayer() {
    Object.values(this.player.slots).forEach((wId) => {
      if (!wId) return;
      const w = WEAPONS[wId];
      this.player.ammo[wId] = { mag: w.magSize, reserve: w.reserveSize };
    });
  }

  _clearBots() {
    for (const bot of this.bots) {
      this.gameScene.remove(bot.meshObj.root);
    }
    this.bots = [];
    this.botMeshes.clear();
  }

  _clearFx() {
    for (const t of this.tracers) this.gameScene.remove(t.mesh);
    this.tracers = [];
    for (const p of this.particles) this.gameScene.remove(p.mesh);
    this.particles = [];
    if (this.explosionMesh) {
      this.gameScene.remove(this.explosionMesh);
      this.explosionMesh = null;
    }
  }

  _startRound() {
    const modeCfg = GAME_MODES[this.modeId] || GAME_MODES.competitive;
    this._clearFx();
    this._clearBots();
    this.bombState = modeCfg.hasBomb ? 'carried' : 'none';
    this.plantedSite = null;
    this.bombTimer = GAME_CONFIG.bombTime;
    this.bombBeepAccum = 0;
    this.bombMesh.visible = false;
    this.bombGlowRing.visible = false;
    this.spectateTarget = null;
    this.phase = 'buy';
    this.phaseTimer = modeCfg.buyTime;

    // Reset player
    const pSpawnList = this.mapDef.spawns[this.playerTeam];
    const pSpawn = pSpawnList[0];
    this.player.pos.set(pSpawn.x, 0, pSpawn.z);
    this.player.vel.set(0, 0, 0);
    this.player.yaw = pSpawn.yaw;
    this.player.pitch = 0;
    this.player.hp = 100;
    if (this.player.armor < 50 || this.modeId === 'duel') this.player.armor = this.modeId === 'duel' ? 100 : 0;
    this.player.alive = true;
    this.player.onGround = true;
    this.player.ads = false;
    this.player.reloadTimer = 0;
    this.player.fireCooldown = 0;
    this.player.recoilPitch = 0;
    this.player.recoilYaw = 0;
    this.player.sprayIndex = 0;
    this.player.sprayResetTimer = 0;
    this.player.dynamicSpread = 0;
    this.player.plantProgress = 0;
    this.player.defuseProgress = 0;
    // Pick a single random weapon shared by BOTH duelists in Duel 1v1!
    const isDuel = this.modeId === 'duel';
    this.duelWeaponId = isDuel
      ? DUEL_WEAPONS[Math.floor(Math.random() * DUEL_WEAPONS.length)]
      : null;

    this.player.hasBomb = modeCfg.hasBomb && this.playerTeam === 't';
    this.player.slots.bomb = this.player.hasBomb ? 'bomb' : null;
    if (isDuel && this.duelWeaponId) {
      const dw = WEAPONS[this.duelWeaponId];
      if (dw.slot === 'primary') {
        this.player.slots.primary = dw.id;
        this.player.slots.pistol = this.playerTeam === 'ct' ? 'usp' : 'glock';
      } else {
        this.player.slots.primary = null;
        this.player.slots.pistol = dw.id;
      }
      this._resetAmmoForPlayer();
      this.selectSlot(dw.slot);
    } else {
      this.player.slots.pistol = this.playerTeam === 'ct' ? 'usp' : 'glock';
      this._resetAmmoForPlayer();
      const startSlot = this.player.slots.primary ? 'primary' : 'pistol';
      this.selectSlot(startSlot);
    }

    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    // Build bots according to active mode team size (5v5, 2v2, or 1v1)
    this.operators = [
      {
        isPlayer: true,
        team: this.player.team,
        name: 'ВЫ',
        pos: this.player.pos,
        alive: true,
        hasBomb: this.player.hasBomb,
        spotted: false
      }
    ];

    ['ct', 't'].forEach((teamId) => {
      const spList = this.mapDef.spawns[teamId];
      const names = [...TEAMS[teamId].names];
      const startIdx = teamId === this.playerTeam ? 1 : 0;
      const diff = DIFFICULTY[teamId === this.playerTeam ? this.allyDiffId : this.enemyDiffId];
      for (let i = startIdx; i < modeCfg.teamSize; i++) {
        const sp = spList[i % spList.length];
        const meshObj = createOperatorMesh(teamId, true);
        const wId = this._pickBotWeapon(teamId);
        meshObj.setWeapon(wId);
        meshObj.root.position.set(sp.x, 0, sp.z);
        meshObj.root.rotation.y = sp.yaw + Math.PI;
        this.gameScene.add(meshObj.root);

        const bot = {
          isPlayer: false,
          id: `${teamId}_${i}`,
          name: names[i % names.length],
          team: teamId,
          meshObj,
          pos: new THREE.Vector3(sp.x, 0, sp.z),
          yaw: sp.yaw,
          hp: diff.botHp,
          alive: true,
          weaponId: wId,
          hasBomb: false,
          spotted: false,
          spottedTimer: 0,
          deathTime: 0,
          fireCooldown: 0.35 + Math.random() * 0.35,
          reactionTimer: 0,
          targetEnemy: null,
          lastKnownPos: null,
          memoryTimer: 0,
          path: [],
          pathIdx: 0,
          lane: ['long', 'mid', 'west'][i % 3],
          walkPhase: Math.random() * 6,
          strafeDir: Math.random() > 0.5 ? 1 : -1,
          strafeTimer: 1.1,
          muzzleTimer: 0,
          hitFlash: 0,
          planting: false,
          defusing: false,
          actionTimer: 0,
          stuckTimer: 0,
          stuckPos: new THREE.Vector3(sp.x, 0, sp.z),
          unstuckTimer: 0,
          unstuckDir: 1
        };
        this.bots.push(bot);
        this.operators.push(bot);
        this.botMeshes.set(meshObj.root, bot);
      }
    });

    // Assign C4 carrier on T side (only in bomb modes)
    if (modeCfg.hasBomb) {
      if (this.playerTeam === 't') {
        this.bombCarrier = this.operators[0];
      } else {
        const tBots = this.bots.filter((b) => b.team === 't');
        if (tBots.length > 0) {
          const carrier = tBots[0];
          carrier.hasBomb = true;
          this.bombCarrier = carrier;
        }
      }
    } else {
      this.bombCarrier = null;
    }

    // Assign initial bot tactical paths
    const sitePick = this.mapDef.sites.length
      ? this.mapDef.sites[Math.floor(Math.random() * this.mapDef.sites.length)].id
      : null;
    for (const bot of this.bots) {
      this._assignInitialBotPath(bot, sitePick);
    }

    const objectiveHint = !modeCfg.hasBomb
      ? `Дуэль 1×1 · Оружие раунда: ${WEAPONS[this.duelWeaponId]?.name || 'АВТО'}`
      : this.mapDef.sites.length === 2
        ? (this.playerTeam === 't' ? 'Установите бомбу C4 на точку A или B' : 'Защитите точки A и B')
        : (this.playerTeam === 't' ? `Установите бомбу C4 на точку ${this.mapDef.sites[0].id}` : `Защитите точку ${this.mapDef.sites[0].id}`);

    const bannerTag = this.isRanked ? `РЕЙТИНГ · ${this.playerTeam.toUpperCase()}` : `ОБЫЧНАЯ · ${this.playerTeam.toUpperCase()}`;
    this.ui.onBanner?.(
      `РАУНД ${this.roundNum} · ${this.mapDef.name.toUpperCase()}`,
      `${bannerTag} · ${objectiveHint}`,
      2.4
    );
    this.ui.onKillFeedClear?.();
  }

  _pickBotWeapon(teamId) {
    if (this.modeId === 'duel' && this.duelWeaponId) {
      return this.duelWeaponId;
    }
    const r = Math.random();
    if (this.roundNum === 1) {
      if (r < 0.45) return 'mp5';
      return teamId === 'ct' ? 'usp' : 'glock';
    }
    if (r < 0.55) return teamId === 'ct' ? 'm4a1' : 'ak47';
    if (r < 0.8) return 'mp5';
    return 'deagle';
  }

  _assignInitialBotPath(bot, targetSiteId = null) {
    const startWp = nearestWaypoint(bot.pos.x, bot.pos.z, this.mapDef.waypoints).id;
    const sites = this.mapDef.sites;
    if (!sites || sites.length === 0) {
      // Duel 1v1: push through flanking lanes to opponent spawn
      const oppSp = this.mapDef.spawns[bot.team === 'ct' ? 't' : 'ct'][0];
      const goalWp = nearestWaypoint(oppSp.x, oppSp.z, this.mapDef.waypoints).id;
      const midWps = this.mapDef.waypoints.filter((w) => w.id.startsWith('m_'));
      if (midWps.length > 0) {
        const via = midWps[Math.floor(Math.random() * midWps.length)].id;
        bot.path = [
          ...findWaypointPath(startWp, via, this.wpMap),
          ...findWaypointPath(via, goalWp, this.wpMap).slice(1)
        ];
      } else {
        bot.path = findWaypointPath(startWp, goalWp, this.wpMap);
      }
      bot.pathIdx = 0;
      return;
    }

    const site =
      bot.team === 't' && targetSiteId
        ? sites.find((s) => s.id === targetSiteId) || sites[0]
        : sites[Math.floor(Math.random() * sites.length)];
    const goalWp = nearestWaypoint(site.center.x, site.center.z, this.mapDef.waypoints).id;
    bot.path = findWaypointPath(startWp, goalWp, this.wpMap);
    bot.pathIdx = 0;
  }

  // --- Player Controls API ---
  applyLook(dyaw, dpitch) {
    if (this.mode !== 'playing' || !this.player.alive) return;
    const sensScale = this.player.ads ? 0.52 : 1.0;
    this.player.yaw -= dyaw * sensScale;
    this.player.pitch = Math.max(
      -Math.PI / 2 + 0.08,
      Math.min(Math.PI / 2 - 0.08, this.player.pitch - dpitch * sensScale)
    );
  }

  selectSlot(slot) {
    const wId = this.player.slots[slot];
    if (!wId) return;
    this.player.activeSlot = slot;
    this.player.reloadTimer = 0;
    this.player.inspectTimer = 0;
    this.player.slashTimer = 0;
    this.player.drawDuration = wId === 'knife' ? 0.62 : 0.44;
    this.player.drawTimer = this.player.drawDuration;
    this.player.ads = false;
    this.ui.onScope?.(false);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.viewModel.setWeapon(wId, getEquippedSkin(wId));
    this.ui.onWeaponChange?.(slot, wId, this.player.slots);
  }

  refreshViewModelSkin() {
    const wId = this.player.slots[this.player.activeSlot];
    if (wId && this.viewModel) {
      this.viewModel.setWeapon(wId, getEquippedSkin(wId));
    }
  }

  triggerInspect() {
    if (this.mode !== 'playing' || !this.player.alive) return;
    const p = this.player;
    if (p.reloadTimer > 0 || p.drawTimer > 0.1 || p.ads) return;
    const w = this.getActiveWeapon();
    p.inspectDuration = w.id === 'knife' ? 2.6 : 2.2;
    p.inspectTimer = p.inspectDuration;
  }

  getActiveWeapon() {
    const wId = this.player.slots[this.player.activeSlot] || 'knife';
    return WEAPONS[wId];
  }

  triggerFireTap() {
    if (this.mode !== 'playing' || !this.player.alive) return;
    this._tryPlayerShoot();
  }

  toggleAds() {
    if (this.mode !== 'playing' || !this.player.alive) return;
    const w = this.getActiveWeapon();
    if (w.id === 'knife' || w.id === 'bomb') return;
    this.player.inspectTimer = 0;
    this.player.ads = !this.player.ads;
    this.camera.fov = this.player.ads ? w.adsFov : this.baseFov;
    this.camera.updateProjectionMatrix();
    this.ui.onScope?.(this.player.ads && w.scope);
  }

  triggerReload() {
    if (this.mode !== 'playing' || !this.player.alive) return;
    const w = this.getActiveWeapon();
    if (!w.reloadTime) return;
    const st = this.player.ammo[w.id];
    if (!st || st.mag >= w.magSize || st.reserve <= 0 || this.player.reloadTimer > 0) return;
    this.player.inspectTimer = 0;
    this.player.reloadTimer = w.reloadTime;
    this.player.ads = false;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.ui.onScope?.(false);
    this.sound.playReload();
  }

  triggerJump() {
    if (this.mode !== 'playing' || !this.player.alive) return;
    if (this.player.onGround) {
      this.player.vel.y = GAME_CONFIG.jumpSpeed;
      this.player.onGround = false;
    }
  }

  setCrouch(flag) {
    this.input.crouched = !!flag;
  }

  pickupDroppedBomb() {
    if (this.bombState !== 'dropped' || !this.player.alive || this.player.team !== 't') return;
    if (this.player.pos.distanceTo(this.bombPos) < 2.8) {
      if (this.isLan && this.lanRole === 'client') {
        this.lanTransport?.sendToHost({ t: 'pickup' });
        return;
      }
      this.bombState = 'carried';
      this.player.hasBomb = true;
      this.player.slots.bomb = 'bomb';
      this.operators[0].hasBomb = true;
      this.bombCarrier = this.operators[0];
      this.bombMesh.visible = false;
      this.bombGlowRing.visible = false;
      this.sound.playBuy();
      this.ui.onBanner?.('C4 ПОДОБРАНА', 'Доставьте её на точку', 1.6);
      if (this.isLan && this.lanRole === 'host') {
        this.lanTransport?.broadcast({ t: 'bomb', state: 'carried', carrierId: this.lanSelfId });
      }
    }
  }

  // --- Economy / Buy ---
  getBuyItems() {
    return BUY_CATALOG.filter((item) => !item.team || item.team === this.player.team).map((item) => {
      if (item.type === 'weapon') {
        const w = WEAPONS[item.id];
        return {
          ...item,
          name: w.name,
          price: w.price,
          category: w.category,
          desc: w.desc,
          owned: this.player.slots.primary === w.id || this.player.slots.pistol === w.id
        };
      }
      return {
        ...item,
        category: 'Снаряжение',
        owned:
          (item.id === 'armor' && this.player.armor >= 95) ||
          (item.id === 'defuseKit' && this.player.hasDefuseKit)
      };
    });
  }

  buyItem(itemId) {
    if (this.modeId === 'duel') {
      this.ui.onBanner?.('СЛУЧАЙНОЕ ОРУЖИЕ', 'В дуэлях оружие выдаётся случайно', 1.4);
      return false;
    }
    if (this.phase !== 'buy' && this.phase !== 'live' && this.phase !== 'planted') return false;
    if (this.phase !== 'buy') {
      this.ui.onBanner?.('ЗАКУПКА ЗАКРЫТА', 'Магазин доступен в начале раунда', 1.5);
      return false;
    }
    const entry = BUY_CATALOG.find((x) => x.id === itemId);
    if (!entry) return false;
    if (entry.type === 'weapon') {
      const w = WEAPONS[itemId];
      if (this.player.cash < w.price) return false;
      this.player.cash -= w.price;
      this.player.slots[w.slot] = w.id;
      this.player.ammo[w.id] = { mag: w.magSize, reserve: w.reserveSize };
      this.selectSlot(w.slot);
      this.sound.playBuy();
      return true;
    }
    if (entry.id === 'armor') {
      if (this.player.cash < entry.price || this.player.armor >= 100) return false;
      this.player.cash -= entry.price;
      this.player.armor = 100;
      this.sound.playBuy();
      return true;
    }
    if (entry.id === 'defuseKit' && this.player.team === 'ct') {
      if (this.player.cash < entry.price || this.player.hasDefuseKit) return false;
      this.player.cash -= entry.price;
      this.player.hasDefuseKit = true;
      this.sound.playBuy();
      return true;
    }
    return false;
  }

  // --- Main Loop ---
  _loop() {
    this._raf = requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;
    this._clock += dt;

    if (this.mode === 'menu') {
      this._updateMenu(dt);
      this.renderer.render(this.menuScene, this.menuCamera);
      return;
    }

    if (this.mode === 'playing') {
      this._updateMatch(dt);
    }
    this.renderer.render(this.gameScene, this.camera);
  }

  _updateMenu() {
    this.menuDiorama.update(this._clock);
    // Gentle parallax orbit showcasing CT + T + archway + A sign
    const t = this._clock * 0.24;
    this.menuCamera.position.set(Math.sin(t) * 0.55, 1.85 + Math.sin(t * 0.7) * 0.08, 4.35);
    this.menuCamera.lookAt(0.25, 1.48, -1.6);
  }

  _updateMatch(dt) {
    if (!this.isLan || this.lanRole === 'host') {
      this._updatePhase(dt);
      this._updateBots(dt);
    }
    this._updatePlayer(dt);
    if (this.isLan) {
      this._updateRemotePlayers(dt);
      this._updateLanNetwork(dt);
    }
    this._updateBomb(dt);
    this._updateFx(dt);

    // Sync viewmodel & screen effects
    this._updateViewModel(dt);

    this._uiAccum += dt;
    if (this._uiAccum >= 0.05) {
      this._uiAccum = 0;
      this._emitHud();
    }
  }

  _updateRemotePlayers(dt) {
    for (const rp of this.lanPlayers.values()) {
      if (!rp.alive) {
        rp.deathTime = Math.min(1, rp.deathTime + dt * 3.8);
        rp.meshObj.root.rotation.x = -rp.deathTime * (Math.PI / 2 - 0.08);
        rp.meshObj.root.position.y = -rp.deathTime * 0.14;
        continue;
      }
      const prevX = rp.pos.x;
      const prevZ = rp.pos.z;
      rp.pos.lerp(rp.targetPos, Math.min(1, dt * 16));
      let dYaw = rp.targetYaw - rp.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      rp.yaw += dYaw * Math.min(1, dt * 16);

      const moved = Math.hypot(rp.pos.x - prevX, rp.pos.z - prevZ);
      if (moved > 0.008) rp.walkPhase += dt * 11;
      const swing = moved > 0.008 ? Math.sin(rp.walkPhase) * 0.45 : 0;
      rp.meshObj.leftLeg.rotation.x = swing;
      rp.meshObj.rightLeg.rotation.x = -swing;

      rp.meshObj.root.position.set(rp.pos.x, rp.pos.y, rp.pos.z);
      rp.meshObj.root.rotation.y = rp.yaw + Math.PI;
      rp.muzzleTimer = Math.max(0, rp.muzzleTimer - dt);
      rp.meshObj.muzzle.visible = rp.muzzleTimer > 0;
    }
  }

  _updateLanNetwork(dt) {
    if (!this.lanTransport) return;
    // Send our own player state at ~20 Hz
    this._lanSyncAccum += dt;
    if (this._lanSyncAccum >= 0.05) {
      this._lanSyncAccum = 0;
      const p = this.player;
      const wId = this.getActiveWeapon().id;
      this.lanTransport.emitNet({
        t: 'ps',
        id: this.lanSelfId,
        round: this.roundNum,
        x: Number(p.pos.x.toFixed(2)),
        y: Number(p.pos.y.toFixed(2)),
        z: Number(p.pos.z.toFixed(2)),
        yaw: Number(p.yaw.toFixed(3)),
        hp: Math.ceil(p.hp),
        alive: p.alive,
        wId
      });
    }

    // Host broadcasts phase timer every 0.5s
    if (this.lanRole === 'host') {
      this._lanTickAccum += dt;
      if (this._lanTickAccum >= 0.5) {
        this._lanTickAccum = 0;
        this.lanTransport.broadcast({
          t: 'phase',
          phase: this.phase,
          timer: Number(this.phaseTimer.toFixed(1)),
          score: this.score
        });
      }
    }
  }

  _updatePhase(dt) {
    const modeCfg = GAME_MODES[this.modeId] || GAME_MODES.competitive;
    if (this.phase === 'buy') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'live';
        this.phaseTimer = modeCfg.roundTime;
        this.ui.onBuyPhaseEnd?.();
        this.ui.onBanner?.('В БОЙ!', modeCfg.hasBomb ? 'Действуйте тактически' : 'Дуэль 1×1 началась!', 1.3);
      }
    } else if (this.phase === 'live') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this._endRound('ct', 'ВРЕМЯ ИСТЕКЛО');
      }
    } else if (this.phase === 'postRound') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        if (this.score.ct >= modeCfg.roundsToWin || this.score.t >= modeCfg.roundsToWin) {
          this.phase = 'matchEnd';
          const won =
            (this.playerTeam === 'ct' && this.score.ct >= modeCfg.roundsToWin) ||
            (this.playerTeam === 't' && this.score.t >= modeCfg.roundsToWin);
          if (won) this.totalStats.wins++;
          this._saveStats();

          // Update Ranked Elo ONLY in Ranked queue!
          let eloPayload = { isRanked: this.isRanked };
          if (this.isRanked) {
            const slot = this.rankedData[this.modeId] || { elo: 100, wins: 0, losses: 0 };
            const eloBefore = slot.elo;
            const rankBefore = getRankFromElo(eloBefore);
            const rawDelta = computeEloDelta({
              won,
              mode: this.modeId,
              kills: this.matchStats.kills,
              deaths: this.matchStats.deaths,
              headshots: this.matchStats.headshots,
              enemyDiff: this.enemyDiffId
            });
            const eloAfter = clampElo(eloBefore + rawDelta);
            const rankAfter = getRankFromElo(eloAfter);
            slot.elo = eloAfter;
            if (won) slot.wins = (slot.wins || 0) + 1;
            else slot.losses = (slot.losses || 0) + 1;
            this.rankedData[this.modeId] = slot;
            saveRankedData(this.rankedData);
            eloPayload = {
              isRanked: true,
              eloBefore,
              eloAfter,
              eloDelta: eloAfter - eloBefore,
              rankBefore,
              rankAfter,
              promoted: rankAfter.min > rankBefore.min
            };
          }

          if (this.isLan && this.lanRole === 'host') {
            const winner = this.score.ct >= modeCfg.roundsToWin ? 'ct' : 't';
            this.lanTransport?.broadcast({ t: 'matchEnd', winner, score: { ...this.score } });
            this.ui.onMatchEnd?.({
              won,
              isRanked: false,
              isLan: true,
              modeLabel: `LAN · ${modeCfg.short}`,
              mapName: this.mapDef.name,
              scoreCt: this.score.ct,
              scoreT: this.score.t,
              stats: this.matchStats
            });
            return;
          }

          this.ui.onMatchEnd?.({
            won,
            modeId: this.modeId,
            modeLabel: `${modeCfg.label} ${modeCfg.short}`,
            mapName: this.mapDef.name,
            scoreCt: this.score.ct,
            scoreT: this.score.t,
            stats: this.matchStats,
            ...eloPayload
          });
        } else {
          this.roundNum++;
          if (this.isLan && this.lanRole === 'host') this._startLanRoundHost();
          else this._startRound();
        }
      }
    }

    // Check elimination win conditions during live/planted
    if (this.phase === 'live' || this.phase === 'planted') {
      const aliveCt = this.operators.filter((o) => o.alive && o.team === 'ct').length;
      const aliveT = this.operators.filter((o) => o.alive && o.team === 't').length;
      if (aliveCt === 0 && this.bombState !== 'exploded') {
        this._endRound('t', 'СПЕЦНАЗ УНИЧТОЖЕН');
      } else if (aliveT === 0 && this.phase === 'live') {
        this._endRound('ct', 'АТАКА УНИЧТОЖЕНА');
      }
    }
  }

  _endRound(winner, reason) {
    if (this.phase === 'postRound' || this.phase === 'matchEnd') return;
    this.phase = 'postRound';
    this.phaseTimer = GAME_CONFIG.postRoundTime;
    this.score[winner]++;

    const playerWon = winner === this.playerTeam;
    const reward = playerWon ? GAME_CONFIG.winReward : GAME_CONFIG.lossReward;
    this.player.cash = Math.min(GAME_CONFIG.maxCash, this.player.cash + reward);
    this.sound.playRoundEnd(playerWon);

    this.ui.onBanner?.(
      winner === 'ct' ? 'ПОБЕДА СПЕЦНАЗА' : 'ПОБЕДА АТАКИ',
      `${reason} · +$${reward}`,
      GAME_CONFIG.postRoundTime - 0.3
    );
    if (this.isLan && this.lanRole === 'host') {
      this.lanTransport?.broadcast({ t: 'roundEnd', winner, reason, score: { ...this.score } });
    }
  }

  // --- Player Update ---
  _updatePlayer(dt) {
    const p = this.player;
    this.operators[0].alive = p.alive;
    this.operators[0].hasBomb = p.hasBomb;

    if (!p.alive) {
      // Smooth spectator camera following an alive teammate
      if (!this.spectateTarget || !this.spectateTarget.alive) {
        this.spectateTarget = this.bots.find((b) => b.alive && b.team === p.team) || null;
      }
      if (this.spectateTarget) {
        const sp = this.spectateTarget.pos;
        const backX = Math.sin(this.spectateTarget.yaw) * 3.4;
        const backZ = Math.cos(this.spectateTarget.yaw) * 3.4;
        this.camera.position.lerp(new THREE.Vector3(sp.x + backX, sp.y + 2.6, sp.z + backZ), dt * 6);
        this.camera.lookAt(sp.x, sp.y + 1.35, sp.z);
        this.viewModel.root.visible = false;
      }
      return;
    }

    this.viewModel.root.visible = !(p.ads && this.getActiveWeapon().scope);

    // Crouch smooth eye height
    const targetEye = this.input.crouched ? GAME_CONFIG.crouchHeight : GAME_CONFIG.playerHeight;
    p.eyeHeight += (targetEye - p.eyeHeight) * Math.min(1, dt * 14);

    // Freeze movement during buy/countdown phase so nobody rushes spawns early!
    const isBuyFreeze = this.phase === 'buy';
    const w = this.getActiveWeapon();
    const baseSpeed = this.input.crouched ? GAME_CONFIG.crouchSpeed : GAME_CONFIG.moveSpeed;
    const speed = isBuyFreeze ? 0 : baseSpeed * (w.speedMult || 1.0);
    const forward = new THREE.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    const right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));

    // Joystick Y up is negative screen delta -> move forward
    const moveDir = new THREE.Vector3()
      .addScaledVector(forward, -this.input.moveY)
      .addScaledVector(right, this.input.moveX);
    const movingLen = isBuyFreeze ? 0 : Math.min(1, moveDir.length());
    if (movingLen > 0.05) {
      moveDir.normalize();
      p.vel.x = moveDir.x * speed * movingLen;
      p.vel.z = moveDir.z * speed * movingLen;
      p.bobTime += dt * (this.input.crouched ? 7 : 11) * movingLen;
      p.stepAccum += dt * movingLen;
      if (p.onGround && p.stepAccum > 0.36 && !this.input.crouched) {
        p.stepAccum = 0;
        this.sound.playStep();
      }
    } else {
      p.vel.x *= Math.max(0, 1 - dt * 14);
      p.vel.z *= Math.max(0, 1 - dt * 14);
    }

    // Gravity & Jump
    p.vel.y -= GAME_CONFIG.gravity * dt;
    this._moveWithCollisions(p.pos, p.vel, dt, GAME_CONFIG.playerRadius, p.eyeHeight + 0.15, (grounded) => {
      p.onGround = grounded;
    });

    // CS2-style recoil & spray recovery
    p.recoilPitch *= Math.max(0, 1 - dt * 8.5);
    p.recoilYaw *= Math.max(0, 1 - dt * 9.0);
    if (p.sprayResetTimer > 0) {
      p.sprayResetTimer -= dt;
      if (p.sprayResetTimer <= 0) p.sprayIndex = 0;
    } else if (p.sprayIndex > 0) {
      p.sprayIndex = Math.max(0, p.sprayIndex - dt * 16);
    }

    // Dynamic crosshair spread metric (0 when still & accurate, rises on move/jump/spray)
    const curSpeedNorm = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / GAME_CONFIG.moveSpeed);
    const jumpFactor = p.onGround ? 0 : 0.75;
    const sprayFactor = Math.min(1, p.sprayIndex / 8) * 0.72;
    const crouchMult = this.input.crouched ? 0.62 : 1.0;
    const adsMult = p.ads ? 0.4 : 1.0;
    const targetDyn = (curSpeedNorm * 0.55 + jumpFactor + sprayFactor) * crouchMult * adsMult;
    p.dynamicSpread += (targetDyn - p.dynamicSpread) * Math.min(1, dt * 15);

    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.muzzleTimer = Math.max(0, p.muzzleTimer - dt);
    p.shake = Math.max(0, p.shake - dt * 4.5);

    // Reload timer
    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.reloadTimer = 0;
        const st = p.ammo[w.id];
        if (st) {
          const need = w.magSize - st.mag;
          const take = Math.min(need, st.reserve);
          st.mag += take;
          st.reserve -= take;
        }
      }
    }

    // Auto-fire on aim (optional mobile setting)
    let wantAutoFire = false;
    if (this.autoFire && w.id !== 'knife' && w.id !== 'bomb' && p.reloadTimer <= 0) {
      if (this._isCrosshairOnEnemy()) {
        this._autoFireDelay += dt;
        if (this._autoFireDelay >= 0.08) wantAutoFire = true;
      } else {
        this._autoFireDelay = 0;
      }
    }

    if ((this.input.firing && w.auto) || wantAutoFire) {
      this._tryPlayerShoot();
    }

    // Bomb planting / defusing hold action
    this._updatePlayerBombAction(dt);

    // Apply camera transform
    const shakeX = (Math.random() - 0.5) * 0.05 * p.shake;
    const shakeY = (Math.random() - 0.5) * 0.05 * p.shake;
    this.camera.position.set(p.pos.x, p.pos.y + p.eyeHeight + Math.sin(p.bobTime * 2) * 0.03 * (movingLen > 0.1 && p.onGround ? 1 : 0), p.pos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = p.yaw + p.recoilYaw + shakeX;
    this.camera.rotation.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, p.pitch + p.recoilPitch + shakeY));
  }

  _updatePlayerBombAction(dt) {
    const p = this.player;
    const site = this._getSiteAt(p.pos.x, p.pos.z);
    const canPlant = p.team === 't' && p.hasBomb && !!site && this.bombState === 'carried' && (this.phase === 'live' || this.phase === 'buy');
    const canDefuse = p.team === 'ct' && this.bombState === 'planted' && p.pos.distanceTo(this.bombPos) < 2.8;

    if (this.input.bombHolding && canPlant) {
      p.plantProgress += dt / GAME_CONFIG.plantTime;
      if (Math.random() < dt * 3.5) this.sound.playBombBeep(0.15);
      if (p.plantProgress >= 1) {
        p.plantProgress = 0;
        if (this.isLan && this.lanRole === 'client') {
          this.lanTransport?.sendToHost({ t: 'plant', x: p.pos.x, z: p.pos.z, siteId: site.id });
        } else {
          this._plantBomb(p.pos.x, p.pos.z, this.operators[0], site.id);
          if (this.isLan && this.lanRole === 'host') {
            this.lanTransport?.broadcast({ t: 'bomb', state: 'planted', x: p.pos.x, z: p.pos.z, siteId: site.id });
          }
        }
      }
    } else {
      p.plantProgress = 0;
    }

    if (this.input.bombHolding && canDefuse) {
      const defTime = p.hasDefuseKit ? GAME_CONFIG.defuseKitTime : GAME_CONFIG.defuseTime;
      p.defuseProgress += dt / defTime;
      if (p.defuseProgress >= 1) {
        p.defuseProgress = 0;
        if (this.isLan && this.lanRole === 'client') {
          this.lanTransport?.sendToHost({ t: 'defuse' });
        } else {
          this._defuseBomb(this.operators[0]);
        }
      }
    } else {
      p.defuseProgress = 0;
    }
  }

  _isCrosshairOnEnemy() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const targets = [...this.shootMeshes, ...this._aliveEnemyMeshes(this.player.team)];
    const hits = this.raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return false;
    return !!hits[0].object.userData.hitbox;
  }

  _tryPlayerShoot() {
    const p = this.player;
    const w = this.getActiveWeapon();
    if (this.phase === 'buy') return;
    if (!p.alive || p.fireCooldown > 0 || p.reloadTimer > 0 || w.id === 'bomb') return;

    if (w.id === 'knife') {
      p.fireCooldown = w.fireRate;
      p.inspectTimer = 0;
      p.slashTimer = 0.28;
      this.sound.playShot('knife', 0.8);
      this.viewModel.gunHolder.position.z = -0.14;
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      this.raycaster.far = w.range;
      const hits = this.raycaster.intersectObjects(this._aliveEnemyMeshes(p.team), true);
      if (hits.length > 0) {
        const hit = hits[0];
        const bot = this.botMeshes.get(hit.object.userData.operatorRoot);
        if (bot && bot.alive) {
          this._damageBot(bot, w.damage, false, this.operators[0], w.name, hit.point);
        }
      }
      this.raycaster.far = Infinity;
      return;
    }

    const st = p.ammo[w.id];
    if (!st || st.mag <= 0) {
      this.triggerReload();
      return;
    }

    st.mag--;
    p.inspectTimer = 0;
    p.fireCooldown = w.fireRate;
    p.muzzleTimer = 0.055;
    p.shake = Math.min(1.0, p.shake + (w.id === 'awp' ? 0.9 : 0.25));
    this.sound.playShot(w.id, 0.95);

    // CS2-style simple upward spray + slight horizontal sway
    const shotIdx = Math.floor(p.sprayIndex);
    p.sprayIndex = Math.min(20, p.sprayIndex + 1);
    p.sprayResetTimer = w.auto ? 0.28 : 0.36;

    const climb = w.sprayClimb || 0.015;
    const maxClimb = w.sprayMax || 0.11;
    const swayAmp = w.spraySway || 0.02;
    const adsScale = p.ads ? 0.52 : 1.0;
    const crouchScale = this.input.crouched ? 0.7 : 1.0;

    // Bullets climb upward on shots 2..8, then sway slightly left-right like CS2!
    const upBias = Math.min(maxClimb, shotIdx * climb) * adsScale * crouchScale;
    const sideWave = shotIdx >= 5 ? Math.sin((shotIdx - 4) * 0.95) * swayAmp * adsScale * crouchScale : 0;

    // Slight visual camera kick upward
    p.recoilPitch = Math.min(0.14, p.recoilPitch + w.recoilPitch * adsScale * crouchScale);
    p.recoilYaw += (Math.random() - 0.5) * w.recoilYaw * 1.4 * adsScale + sideWave * 0.25;
    this.viewModel.gunHolder.position.z = 0.095;

    // Random inaccuracy on top of spray bias (1st shot crisp, moving/jumping wide)
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const jumpPenalty = p.onGround ? 0 : 0.065;
    const spreadBase = (speed > 1.2 ? w.moveSpread : w.spread) + jumpPenalty;
    const spread = spreadBase * (p.ads ? 0.38 : 1.0) * crouchScale;
    const sx = sideWave + (Math.random() - 0.5) * spread * 2;
    const sy = upBias + (Math.random() - 0.5) * spread * 1.6;

    this.raycaster.setFromCamera(new THREE.Vector2(sx, sy), this.camera);
    this.raycaster.far = w.range;
    const targets = [...this.shootMeshes, ...this._aliveEnemyMeshes(p.team)];
    const hits = this.raycaster.intersectObjects(targets, true);

    const startWorld = new THREE.Vector3();
    this.viewModel.muzzle.getWorldPosition(startWorld);

    if (hits.length > 0) {
      const hit = hits[0];
      this._spawnTracer(startWorld, hit.point, 0xffe08a);
      if (this.isLan) {
        this.lanTransport?.emitNet({
          t: 'shot',
          id: this.lanSelfId,
          wId: w.id,
          fx: Number(startWorld.x.toFixed(2)),
          fy: Number(startWorld.y.toFixed(2)),
          fz: Number(startWorld.z.toFixed(2)),
          tx: Number(hit.point.x.toFixed(2)),
          ty: Number(hit.point.y.toFixed(2)),
          tz: Number(hit.point.z.toFixed(2))
        });
      }
      if (hit.object.userData.hitbox) {
        const isHead = hit.object.userData.hitbox === 'head';
        const isLeg = hit.object.userData.hitbox === 'leg';
        const dmg = w.damage * (isHead ? w.headMult : isLeg ? 0.72 : 1.0);
        const rp = this.lanMeshes.get(hit.object.userData.operatorRoot);
        if (rp && rp.alive) {
          this._spawnParticles(hit.point, isHead ? 0xffaa22 : 0xd94432, isHead ? 9 : 6, 3.6);
          this.sound.playHit(isHead);
          this.ui.onHitmarker?.(isHead);
          if (this.lanRole === 'host') {
            rp.hp -= dmg;
            this.lanTransport?.sendToClient(rp.id, {
              t: 'dmg',
              round: this.roundNum,
              targetId: rp.id,
              dmg,
              head: isHead,
              weapon: w.name,
              killerId: this.lanSelfId,
              killerName: this.player.name,
              killerTeam: this.player.team
            });
            if (rp.hp <= 0) {
              this._markRemoteDead(rp);
              this.matchStats.kills++;
              if (isHead) this.matchStats.headshots++;
              const killPkt = {
                t: 'kill',
                round: this.roundNum,
                killerId: this.lanSelfId,
                killerName: this.player.name,
                killerTeam: this.player.team,
                victimId: rp.id,
                victimName: rp.name,
                victimTeam: rp.team,
                weapon: w.name,
                head: isHead
              };
              this.lanTransport?.broadcast(killPkt);
              this.ui.onKillFeed?.({
                killer: 'ВЫ',
                killerTeam: this.player.team,
                victim: rp.name,
                victimTeam: rp.team,
                weapon: w.name,
                headshot: isHead
              });
            }
          } else {
            this.lanTransport?.sendToHost({
              t: 'hit',
              round: this.roundNum,
              targetId: rp.id,
              dmg,
              head: isHead,
              weapon: w.name
            });
          }
        } else {
          const bot = this.botMeshes.get(hit.object.userData.operatorRoot);
          if (bot && bot.alive) {
            this._damageBot(bot, dmg, isHead, this.operators[0], w.name, hit.point);
          }
        }
      } else {
        const col = hit.object.userData.surface === 'wood' ? 0xb5864c : 0xe3d1ae;
        this._spawnParticles(hit.point, col, 5, 2.8);
      }
    } else {
      const dir = new THREE.Vector3();
      dir.copy(this.raycaster.ray.direction).multiplyScalar(65).add(startWorld);
      this._spawnTracer(startWorld, dir, 0xffe08a);
      if (this.isLan) {
        this.lanTransport?.emitNet({
          t: 'shot',
          id: this.lanSelfId,
          wId: w.id,
          fx: Number(startWorld.x.toFixed(2)),
          fy: Number(startWorld.y.toFixed(2)),
          fz: Number(startWorld.z.toFixed(2)),
          tx: Number(dir.x.toFixed(2)),
          ty: Number(dir.y.toFixed(2)),
          tz: Number(dir.z.toFixed(2))
        });
      }
    }

    this.raycaster.far = Infinity;
    if (st.mag === 0 && st.reserve > 0) {
      this.triggerReload();
    }
  }

  _aliveEnemyMeshes(myTeam) {
    const arr = [];
    for (const b of this.bots) {
      if (b.alive && b.team !== myTeam) arr.push(b.meshObj.root);
    }
    for (const rp of this.lanPlayers.values()) {
      if (rp.alive && rp.team !== myTeam) arr.push(rp.meshObj.root);
    }
    return arr;
  }

  _damageBot(bot, amount, isHead, attacker, weaponName, hitPoint) {
    bot.hp -= amount;
    bot.hitFlash = 0.14;
    bot.spotted = true;
    bot.spottedTimer = 4.0;
    this._spawnParticles(hitPoint, isHead ? 0xffaa22 : 0xd94432, isHead ? 9 : 6, 3.6);

    if (attacker?.isPlayer) {
      this.sound.playHit(isHead);
      this._hitmarkerTimer = 0.18;
      this.ui.onHitmarker?.(isHead);
    }

    if (bot.hp <= 0) {
      bot.alive = false;
      bot.hp = 0;
      bot.deathTime = 0;
      bot.meshObj.root.traverse((c) => {
        if (c.isMesh) c.userData.hitbox = null;
      });
      if (bot.hasBomb && this.bombState === 'carried') {
        bot.hasBomb = false;
        this._dropBomb(bot.pos.x, bot.pos.z);
      }
      if (attacker?.isPlayer) {
        const cashBonus = GAME_CONFIG.killReward + (isHead ? GAME_CONFIG.headshotBonus : 0);
        this.player.cash = Math.min(GAME_CONFIG.maxCash, this.player.cash + cashBonus);
        this.matchStats.kills++;
        this.totalStats.kills++;
        if (isHead) this.matchStats.headshots++;
        this._saveStats();
      }
      this.ui.onKillFeed?.({
        killer: attacker?.name || '???',
        killerTeam: attacker?.team || 'ct',
        victim: bot.name,
        victimTeam: bot.team,
        weapon: weaponName,
        headshot: isHead
      });
    }
  }

  _damagePlayer(amount, attacker, isHead, weaponName, fromLanNet = false) {
    const p = this.player;
    if (!p.alive || this.phase === 'postRound') return;
    // Armor absorbs 45%
    let finalDmg = amount;
    if (p.armor > 0) {
      const absorbed = Math.min(p.armor, amount * 0.45);
      p.armor = Math.max(0, p.armor - absorbed);
      finalDmg = amount - absorbed * 0.78;
    }
    p.hp = Math.max(0, p.hp - finalDmg);
    this._damageFlash = Math.min(1, this._damageFlash + 0.55);
    p.shake = Math.min(1, p.shake + 0.35);

    if (attacker && attacker.pos) {
      const dx = attacker.pos.x - p.pos.x;
      const dz = attacker.pos.z - p.pos.z;
      const angleToEnemy = Math.atan2(-dx, -dz);
      this._damageDirAngle = angleToEnemy - p.yaw;
      this._damageArcTimer = 0.85;
    }

    if (p.hp <= 0) {
      p.alive = false;
      p.ads = false;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
      this.ui.onScope?.(false);
      this.matchStats.deaths++;
      if (p.hasBomb && this.bombState === 'carried') {
        p.hasBomb = false;
        p.slots.bomb = null;
        this._dropBomb(p.pos.x, p.pos.z);
        if (this.isLan && this.lanRole === 'host') {
          this.lanTransport?.broadcast({ t: 'bomb', state: 'dropped', x: p.pos.x, z: p.pos.z });
        }
      }
      if (this.isLan && this.lanRole === 'host') {
        const killPkt = {
          t: 'kill',
          round: this.roundNum,
          killerId: attacker?.id || '',
          killerName: attacker?.name || 'BOT',
          killerTeam: attacker?.team || 't',
          victimId: this.lanSelfId,
          victimName: p.name,
          victimTeam: p.team,
          weapon: weaponName,
          head: !!isHead
        };
        this.lanTransport?.broadcast(killPkt);
      }
      this.ui.onKillFeed?.({
        killer: attacker?.name || 'BOT',
        killerTeam: attacker?.team || 't',
        victim: 'ВЫ',
        victimTeam: p.team,
        weapon: weaponName,
        headshot: isHead
      });
    }
  }

  // --- Bot AI (Smart, Team-Aware, Unstuck) ---
  _rotateYawToward(bot, targetYaw, turnRate, dt) {
    let delta = targetYaw - bot.yaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const maxStep = turnRate * dt;
    bot.yaw += Math.max(-maxStep, Math.min(maxStep, delta));
    return Math.abs(delta);
  }

  _alertTeammates(team, threatPos, sourcePos, range) {
    for (const mate of this.bots) {
      if (!mate.alive || mate.team !== team) continue;
      if (mate.targetEnemy) continue;
      if (mate.pos.distanceTo(sourcePos) <= range) {
        mate.lastKnownPos = threatPos.clone();
        mate.memoryTimer = Math.max(mate.memoryTimer, this._getBotDiff(mate).memorySec * 0.85);
      }
    }
  }

  _updateBots(dt) {
    // Hold bots cleanly at spawn during buy/freeze phase (no early attacks!)
    if (this.phase === 'buy') {
      for (const bot of this.bots) {
        if (!bot.alive) continue;
        bot.meshObj.root.position.set(bot.pos.x, bot.pos.y, bot.pos.z);
        bot.meshObj.root.rotation.y = bot.yaw + Math.PI;
        bot.meshObj.leftLeg.rotation.x = 0;
        bot.meshObj.rightLeg.rotation.x = 0;
        bot.meshObj.muzzle.visible = false;
      }
      return;
    }

    // Pick at most ONE closest CT bot to defuse planted bomb so teammates cover instead of piling up
    let designatedDefuser = null;
    if (this.bombState === 'planted') {
      let bestD = Infinity;
      for (const b of this.bots) {
        if (!b.alive || b.team !== 'ct') continue;
        const d = b.pos.distanceTo(this.bombPos);
        if (d < bestD) {
          bestD = d;
          designatedDefuser = b;
        }
      }
    }

    for (const bot of this.bots) {
      if (!bot.alive) {
        bot.deathTime = Math.min(1, bot.deathTime + dt * 3.8);
        bot.meshObj.root.rotation.x = -bot.deathTime * (Math.PI / 2 - 0.08);
        bot.meshObj.root.position.y = -bot.deathTime * 0.14;
        continue;
      }

      const diff = this._getBotDiff(bot);
      if (bot.spottedTimer > 0) {
        bot.spottedTimer -= dt;
        if (bot.spottedTimer <= 0) bot.spotted = false;
      }
      if (bot.memoryTimer > 0) {
        bot.memoryTimer -= dt;
        if (bot.memoryTimer <= 0) bot.lastKnownPos = null;
      }
      bot.muzzleTimer = Math.max(0, bot.muzzleTimer - dt);
      bot.meshObj.muzzle.visible = bot.muzzleTimer > 0;
      bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);

      const seenEnemy = this._botFindEnemy(bot);
      if (seenEnemy) {
        bot.targetEnemy = seenEnemy;
        bot.lastKnownPos = seenEnemy.pos.clone();
        bot.memoryTimer = diff.memorySec;
        if (seenEnemy.team === this.playerTeam) {
          bot.spotted = true;
          bot.spottedTimer = 3.0;
        }
        bot.planting = false;
        bot.defusing = false;
        bot.stuckTimer = 0;

        // Share threat location with nearby teammates
        this._alertTeammates(bot.team, seenEnemy.pos, bot.pos, diff.calloutRange);

        const dx = seenEnemy.pos.x - bot.pos.x;
        const dz = seenEnemy.pos.z - bot.pos.z;
        const aimYaw = Math.atan2(-dx, -dz);
        const aimErr = this._rotateYawToward(bot, aimYaw, diff.turnRate, dt);

        // Tactical strafing & smart range spacing
        const dist = Math.hypot(dx, dz);
        bot.strafeTimer -= dt;
        if (bot.strafeTimer <= 0) {
          bot.strafeDir = -bot.strafeDir;
          bot.strafeTimer = 0.65 + Math.random() * 0.9;
        }
        const vel = new THREE.Vector3();
        if (Math.random() < diff.strafeChance || dist < 16) {
          const sx = Math.cos(bot.yaw) * bot.strafeDir;
          const sz = -Math.sin(bot.yaw) * bot.strafeDir;
          vel.x += sx * diff.speed * 0.52;
          vel.z += sz * diff.speed * 0.52;
        }
        if (dist > 17) {
          vel.x += (-Math.sin(aimYaw)) * diff.speed * 0.45;
          vel.z += (-Math.cos(aimYaw)) * diff.speed * 0.45;
        } else if (dist < 4.5) {
          vel.x += Math.sin(aimYaw) * diff.speed * 0.35;
          vel.z += Math.cos(aimYaw) * diff.speed * 0.35;
        }
        this._moveWithCollisions(bot.pos, vel, dt, 0.4, 1.7, () => {});
        bot.walkPhase += dt * 7.5;

        bot.reactionTimer += dt;
        const needed = diff.reactionMin + (diff.reactionMax - diff.reactionMin) * 0.45;
        if (bot.reactionTimer >= needed && aimErr < 0.38 && bot.fireCooldown <= 0) {
          this._botShoot(bot, seenEnemy, diff);
        }
      } else {
        bot.reactionTimer = Math.max(0, bot.reactionTimer - dt * 1.5);
        bot.targetEnemy = null;
        this._botObjectiveLogic(bot, dt, diff, bot === designatedDefuser);
      }

      bot.meshObj.root.position.set(bot.pos.x, bot.pos.y, bot.pos.z);
      bot.meshObj.root.rotation.y = bot.yaw + Math.PI;
      const swing = (bot.planting || bot.defusing) ? 0 : Math.sin(bot.walkPhase) * 0.45;
      bot.meshObj.leftLeg.rotation.x = swing;
      bot.meshObj.rightLeg.rotation.x = -swing;
    }
  }

  _botObjectiveLogic(bot, dt, diff, isDesignatedDefuser) {
    // 1. T bot picks up dropped bomb
    if (bot.team === 't' && this.bombState === 'dropped') {
      const d = bot.pos.distanceTo(this.bombPos);
      if (d < 1.8) {
        this.bombState = 'carried';
        bot.hasBomb = true;
        this.bombCarrier = bot;
        this.bombMesh.visible = false;
        this.bombGlowRing.visible = false;
      } else {
        this._botSteerSmart(bot, this.bombPos.x, this.bombPos.z, diff.speed * 1.05, dt, diff.turnRate);
        return;
      }
    }

    // 2. T carrier plants on active Site (A or B)
    const plantSite = bot.team === 't' && bot.hasBomb && this.bombState === 'carried' ? this._getSiteAt(bot.pos.x, bot.pos.z) : null;
    if (plantSite) {
      if (this.phase === 'buy') return;
      bot.planting = true;
      bot.actionTimer += dt;
      if (bot.actionTimer >= GAME_CONFIG.plantTime) {
        bot.actionTimer = 0;
        bot.planting = false;
        this._plantBomb(bot.pos.x, bot.pos.z, bot, plantSite.id);
      }
      return;
    }

    // 3. CT bomb response: closest defuses, teammates push & guard near Site A
    if (bot.team === 'ct' && this.bombState === 'planted') {
      const d = bot.pos.distanceTo(this.bombPos);
      if (isDesignatedDefuser && d < 2.2) {
        bot.defusing = true;
        bot.actionTimer += dt;
        if (bot.actionTimer >= GAME_CONFIG.defuseTime) {
          bot.actionTimer = 0;
          bot.defusing = false;
          this._defuseBomb(bot);
        }
        return;
      }
      if (isDesignatedDefuser || d > 8.5) {
        this._botRouteTowardPoint(bot, this.bombPos.x, this.bombPos.z, diff.speed * 1.08, dt, diff.turnRate);
        return;
      }
      // Covering teammates aim toward bomb entrance
      const aimYaw = Math.atan2(-(this.bombPos.x - bot.pos.x), -(this.bombPos.z - bot.pos.z));
      this._rotateYawToward(bot, aimYaw, diff.turnRate * 0.7, dt);
      return;
    }

    // 4. Chase / investigate recent threat memory (if not carrying bomb right into A)
    if (bot.lastKnownPos && bot.memoryTimer > 0 && !bot.hasBomb) {
      const distLast = Math.hypot(bot.lastKnownPos.x - bot.pos.x, bot.lastKnownPos.z - bot.pos.z);
      if (distLast > 2.2 && distLast < 22) {
        this._botRouteTowardPoint(bot, bot.lastKnownPos.x, bot.lastKnownPos.z, diff.speed, dt, diff.turnRate);
        return;
      }
      bot.lastKnownPos = null;
    }

    // 5. Follow waypoint path cleanly
    if (bot.path && bot.pathIdx < bot.path.length) {
      const wp = this.wpMap[bot.path[bot.pathIdx]];
      if (wp) {
        const d = Math.hypot(wp.x - bot.pos.x, wp.z - bot.pos.z);
        if (d < 1.35) {
          bot.pathIdx++;
        } else {
          this._botSteerSmart(bot, wp.x, wp.z, diff.speed, dt, diff.turnRate);
        }
      }
    } else {
      const start = nearestWaypoint(bot.pos.x, bot.pos.z, this.mapDef.waypoints).id;
      const wps = this.mapDef.waypoints;
      const pick = wps[Math.floor(Math.random() * wps.length)].id;
      bot.path = findWaypointPath(start, pick, this.wpMap);
      bot.pathIdx = 0;
    }
  }

  _botRouteTowardPoint(bot, tx, tz, speed, dt, turnRate) {
    // If direct LOS exists, steer straight; else route through waypoint graph
    const d = Math.hypot(tx - bot.pos.x, tz - bot.pos.z);
    if (d < 9 || this._hasLineOfSight(bot.pos, { x: tx, y: 0, z: tz })) {
      this._botSteerSmart(bot, tx, tz, speed, dt, turnRate);
      return;
    }
    const goalWp = nearestWaypoint(tx, tz, this.mapDef.waypoints).id;
    const lastGoal = bot.path.length ? bot.path[bot.path.length - 1] : null;
    if (lastGoal !== goalWp || bot.pathIdx >= bot.path.length) {
      const startWp = nearestWaypoint(bot.pos.x, bot.pos.z, this.mapDef.waypoints).id;
      bot.path = findWaypointPath(startWp, goalWp, this.wpMap);
      bot.pathIdx = 0;
    }
    const wp = this.wpMap[bot.path[bot.pathIdx]];
    if (wp) {
      if (Math.hypot(wp.x - bot.pos.x, wp.z - bot.pos.z) < 1.35) bot.pathIdx++;
      else this._botSteerSmart(bot, wp.x, wp.z, speed, dt, turnRate);
    }
  }

  _botSteerSmart(bot, tx, tz, speed, dt, turnRate) {
    // Temporary perpendicular sidestep when unstuck triggers
    if (bot.unstuckTimer > 0) {
      bot.unstuckTimer -= dt;
      const sx = Math.cos(bot.yaw) * bot.unstuckDir;
      const sz = -Math.sin(bot.yaw) * bot.unstuckDir;
      this._moveWithCollisions(bot.pos, new THREE.Vector3(sx * speed, 0, sz * speed), dt, 0.4, 1.7, () => {});
      bot.walkPhase += dt * 8.5;
      return;
    }

    const dx = tx - bot.pos.x;
    const dz = tz - bot.pos.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;

    const targetYaw = Math.atan2(-dx, -dz);
    this._rotateYawToward(bot, targetYaw, turnRate, dt);
    const vel = new THREE.Vector3((dx / len) * speed, 0, (dz / len) * speed);
    this._moveWithCollisions(bot.pos, vel, dt, 0.4, 1.7, () => {});
    bot.walkPhase += dt * 8.5;

    // Stuck detector: if bot barely moved in 0.45s, sidestep & repath!
    bot.stuckTimer += dt;
    if (bot.stuckTimer >= 0.45) {
      bot.stuckTimer = 0;
      const moved = bot.pos.distanceTo(bot.stuckPos);
      bot.stuckPos.copy(bot.pos);
      if (moved < 0.32) {
        bot.unstuckDir = Math.random() > 0.5 ? 1 : -1;
        bot.unstuckTimer = 0.42;
        const start = nearestWaypoint(bot.pos.x, bot.pos.z, this.mapDef.waypoints).id;
        const fallbackGoal = this.mapDef.waypoints[0].id;
        const goal = bot.path.length && this.wpMap[bot.path[bot.path.length - 1]]
          ? bot.path[bot.path.length - 1]
          : fallbackGoal;
        bot.path = findWaypointPath(start, goal, this.wpMap);
        bot.pathIdx = Math.min(1, bot.path.length - 1);
      }
    }
  }

  _botFindEnemy(bot) {
    let best = null;
    let bestD = 38;
    for (const op of this.operators) {
      if (!op.alive || op.team === bot.team) continue;
      const d = bot.pos.distanceTo(op.pos);
      if (d < bestD && this._hasLineOfSight(bot.pos, op.pos)) {
        bestD = d;
        best = op;
      }
    }
    return best;
  }

  _hasLineOfSight(a, b) {
    const from = new THREE.Vector3(a.x, a.y + 1.45, a.z);
    const to = new THREE.Vector3(b.x, b.y + 1.35, b.z);
    const dir = to.clone().sub(from);
    const dist = dir.length();
    dir.normalize();
    this.raycaster.set(from, dir);
    this.raycaster.far = dist - 0.15;
    const hits = this.raycaster.intersectObjects(this.shootMeshes, false);
    this.raycaster.far = Infinity;
    return hits.length === 0;
  }

  _botShoot(bot, enemy, diff) {
    const w = WEAPONS[bot.weaponId] || WEAPONS.mp5;
    bot.fireCooldown = Math.max(0.18, w.fireRate / diff.fireRateMult) * (0.9 + Math.random() * 0.45);
    bot.muzzleTimer = 0.06;

    const from = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.4, bot.pos.z);
    const dist = bot.pos.distanceTo(enemy.pos);
    const vol = Math.max(0.08, Math.min(0.55, 1 - dist / 45));
    this.sound.playShot(w.id, vol * 0.72);

    const spreadRad = THREE.MathUtils.degToRad(diff.spreadDeg);
    const targetPos = new THREE.Vector3(
      enemy.pos.x + (Math.random() - 0.5) * Math.tan(spreadRad) * dist * 1.4,
      enemy.pos.y + 1.2 + (Math.random() - 0.5) * 0.65,
      enemy.pos.z + (Math.random() - 0.5) * Math.tan(spreadRad) * dist * 1.4
    );
    this._spawnTracer(from, targetPos, 0xffc864);

    // Accuracy hit roll
    const hitChance = Math.max(0.16, Math.min(0.76, (1.0 - dist / 52) * (1.0 - diff.spreadDeg * 0.06)));
    if (Math.random() < hitChance) {
      const isHead = Math.random() < diff.headshotChance;
      const dmg = Math.max(6, w.damage * 0.52 * (isHead ? 1.85 : 1.0));
      if (enemy.isPlayer) {
        this._damagePlayer(dmg, bot, isHead, w.name);
      } else {
        this._damageBot(enemy, dmg, isHead, bot, w.name, new THREE.Vector3(enemy.pos.x, 1.3, enemy.pos.z));
      }
    }
  }

  // --- Bomb Logic (Multi-site A & B support) ---
  _getSiteAt(x, z) {
    for (const s of this.mapDef.sites || []) {
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) return s;
    }
    return null;
  }

  _dropBomb(x, z) {
    this.bombState = 'dropped';
    this.bombPos.set(x, 0.08, z);
    this.bombCarrier = null;
    this.bombMesh.position.set(x, 0.1, z);
    this.bombMesh.visible = true;
    this.bombGlowRing.position.set(x, 0.05, z);
    this.bombGlowRing.visible = true;
  }

  _plantBomb(x, z, planter, siteId = 'A') {
    this.bombState = 'planted';
    this.plantedSite = siteId;
    this.phase = 'planted';
    this.bombTimer = GAME_CONFIG.bombTime;
    this.bombBeepAccum = 0;
    this.bombPos.set(x, 0.08, z);
    if (planter) {
      planter.hasBomb = false;
      if (planter.isPlayer) {
        this.player.hasBomb = false;
        this.player.slots.bomb = null;
        this.player.cash = Math.min(GAME_CONFIG.maxCash, this.player.cash + GAME_CONFIG.plantReward);
        this.matchStats.plants++;
        this.selectSlot(this.player.slots.primary ? 'primary' : 'pistol');
      }
    }
    this.bombMesh.position.set(x, 0.1, z);
    this.bombMesh.visible = true;
    this.bombGlowRing.position.set(x, 0.05, z);
    this.bombGlowRing.visible = true;
    this.sound.playBombPlant();
    this.ui.onBanner?.('БОМБА УСТАНОВЛЕНА!', `35 сек. до взрыва на точке ${siteId}`, 2.4);
  }

  _defuseBomb(defuser) {
    this.bombState = 'defused';
    this.bombMesh.visible = false;
    this.bombGlowRing.visible = false;
    this.sound.playDefuse();
    if (defuser?.isPlayer) {
      this.player.cash = Math.min(GAME_CONFIG.maxCash, this.player.cash + GAME_CONFIG.defuseReward);
      this.matchStats.plants++;
    }
    if (this.isLan && this.lanRole === 'host') {
      this.lanTransport?.broadcast({ t: 'bomb', state: 'defused' });
    }
    this._endRound('ct', 'БОМБА ОБЕЗВРЕЖЕНА');
  }

  _explodeBomb() {
    this.bombState = 'exploded';
    this.bombMesh.visible = false;
    this.bombGlowRing.visible = false;
    this.sound.playExplosion();
    this._whiteFlash = 0.85;
    this.player.shake = 1.0;

    // Dramatic low-poly blast sphere
    this.explosionMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.95 })
    );
    this.explosionMesh.position.copy(this.bombPos);
    this.gameScene.add(this.explosionMesh);
    this._spawnParticles(this.bombPos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xffaa22, 24, 12);

    // Damage nearby operators
    for (const op of this.operators) {
      if (!op.alive) continue;
      const d = op.pos.distanceTo(this.bombPos);
      if (d < 15) {
        const dmg = (1 - d / 15) * 180;
        if (op.isPlayer) this._damagePlayer(dmg, null, false, 'C4');
        else this._damageBot(op, dmg, false, null, 'C4', op.pos);
      }
    }
    this._endRound('t', 'БОМБА ВЗОРВАНА');
  }

  _updateBomb(dt) {
    if (this.bombState === 'planted') {
      this.bombTimer -= dt;
      const urgent = Math.max(0, Math.min(1, 1 - this.bombTimer / GAME_CONFIG.bombTime));
      const interval = Math.max(0.14, 1.0 - urgent * 0.84);
      this.bombBeepAccum += dt;
      if (this.bombBeepAccum >= interval) {
        this.bombBeepAccum = 0;
        this.sound.playBombBeep(urgent);
      }
      const led = this.bombMesh.getObjectByName('bombLed');
      if (led) {
        led.material.color.setHex(this.bombBeepAccum < 0.08 ? 0xff1e1e : 0x450505);
      }
      const s = 1.0 + Math.sin(this._clock * (6 + urgent * 14)) * 0.14;
      this.bombGlowRing.scale.setScalar(s);

      if (this.bombTimer <= 0) {
        this.bombTimer = 0;
        this._explodeBomb();
      }
    } else if (this.bombState === 'dropped') {
      this.bombMesh.rotation.y += dt * 1.4;
      const s = 1.0 + Math.sin(this._clock * 4) * 0.12;
      this.bombGlowRing.scale.setScalar(s);
    }
  }

  // --- Collision & Physics ---
  _snapEntityToFloor(pos) {
    if (!this.glbMeshes || !this.glbMeshes.length) return;
    this._colOrigin.set(pos.x, pos.y + 8.0, pos.z);
    this._colRay.set(this._colOrigin, this._downDir);
    this._colRay.near = 0;
    this._colRay.far = 20.0;
    const hits = this._colRay.intersectObjects(this.glbMeshes, false);
    if (hits.length > 0) {
      // Pick the highest floor surface near or below the spawn height
      let best = hits[0].point.y;
      for (const h of hits) {
        if (h.point.y <= pos.y + 3.5 && h.point.y > pos.y - 8.0) {
          best = h.point.y;
          break;
        }
      }
      pos.y = best;
    }
  }

  _meshHitsWall(x, y, z, dx, dz, dist) {
    if (!this.glbMeshes || !this.glbMeshes.length || dist <= 0.001) return false;
    this._colDir.set(dx, 0, dz).normalize();
    this._colRay.near = 0.02;
    this._colRay.far = dist;
    // Check waist (0.68m) and chest (1.12m) so low stairs/curbs are walkable while real walls block cleanly
    for (const hOff of [0.68, 1.12]) {
      this._colOrigin.set(x, y + hOff, z);
      this._colRay.set(this._colOrigin, this._colDir);
      if (this._colRay.intersectObjects(this.glbMeshes, false).length > 0) {
        return true;
      }
    }
    return false;
  }

  _moveWithCollisions(pos, vel, dt, radius, height, onGroundCb) {
    if (this.mapDef.isRealGeometry) {
      if (!this.glbReady || !this.glbMeshes || !this.glbMeshes.length) {
        vel.y = 0;
        onGroundCb?.(true);
        return;
      }

      const stepX = vel.x * dt;
      if (Math.abs(stepX) > 0.0001) {
        const dirX = stepX > 0 ? 1 : -1;
        if (!this._meshHitsWall(pos.x, pos.y, pos.z, dirX, 0, Math.abs(stepX) + radius)) {
          pos.x += stepX;
        } else {
          vel.x = 0;
        }
      }

      const stepZ = vel.z * dt;
      if (Math.abs(stepZ) > 0.0001) {
        const dirZ = stepZ > 0 ? 1 : -1;
        if (!this._meshHitsWall(pos.x, pos.y, pos.z, 0, dirZ, Math.abs(stepZ) + radius)) {
          pos.z += stepZ;
        } else {
          vel.z = 0;
        }
      }

      // Vertical floor/stair raycast directly against real GLB geometry
      let floorY = pos.y - 6.0;
      this._colOrigin.set(pos.x, pos.y + 0.85, pos.z);
      this._colRay.set(this._colOrigin, this._downDir);
      this._colRay.near = 0;
      this._colRay.far = 12.0;
      const fHits = this._colRay.intersectObjects(this.glbMeshes, false);
      if (fHits.length > 0) {
        floorY = fHits[0].point.y;
      }

      pos.y += vel.y * dt;
      if (pos.y <= floorY) {
        pos.y = floorY;
        vel.y = 0;
        onGroundCb?.(true);
      } else {
        onGroundCb?.(false);
      }

      const b = this.mapDef.bounds;
      pos.x = Math.max(b.minX + 0.7, Math.min(b.maxX - 0.7, pos.x));
      pos.z = Math.max(b.minZ + 0.7, Math.min(b.maxZ - 0.7, pos.z));
      return;
    }

    const nextX = pos.x + vel.x * dt;
    if (!this._collidesAt(nextX, pos.y, pos.z, radius, height)) {
      pos.x = nextX;
    } else {
      vel.x = 0;
    }

    const nextZ = pos.z + vel.z * dt;
    if (!this._collidesAt(pos.x, pos.y, nextZ, radius, height)) {
      pos.z = nextZ;
    } else {
      vel.z = 0;
    }

    // Ground & crate top stepping
    let floorY = 0;
    for (const c of this.colliders) {
      if (
        pos.x + radius > c.minX &&
        pos.x - radius < c.maxX &&
        pos.z + radius > c.minZ &&
        pos.z - radius < c.maxZ
      ) {
        if (pos.y >= c.maxY - 0.35 && c.maxY > floorY) {
          floorY = c.maxY;
        }
      }
    }

    pos.y += vel.y * dt;
    if (pos.y <= floorY) {
      pos.y = floorY;
      vel.y = 0;
      onGroundCb?.(true);
    } else {
      onGroundCb?.(false);
    }

    // Clamp to playable map perimeter
    const b = this.mapDef.bounds;
    pos.x = Math.max(b.minX + 0.7, Math.min(b.maxX - 0.7, pos.x));
    pos.z = Math.max(b.minZ + 0.7, Math.min(b.maxZ - 0.7, pos.z));
  }

  _collidesAt(x, y, z, radius, height) {
    for (const c of this.colliders) {
      if (y + height <= c.minY || y >= c.maxY - 0.25) continue;
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  // --- FX ---
  _spawnTracer(start, end, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    this.gameScene.add(line);
    this.tracers.push({ mesh: line, life: 0.065 });
  }

  _spawnParticles(pos, color, count, speed) {
    const geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.gameScene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          Math.random() * speed * 0.7 + 1.0,
          (Math.random() - 0.5) * speed
        ),
        life: 0.26 + Math.random() * 0.25
      });
    }
  }

  _updateFx(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      t.mesh.material.opacity = Math.max(0, t.life / 0.065);
      if (t.life <= 0) {
        this.gameScene.remove(t.mesh);
        t.mesh.geometry.dispose();
        t.mesh.material.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 6;
      const sc = Math.max(0.01, p.life * 2.2);
      p.mesh.scale.setScalar(sc);
      if (p.life <= 0) {
        this.gameScene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    if (this.explosionMesh) {
      this.explosionMesh.scale.addScalar(dt * 12);
      this.explosionMesh.material.opacity = Math.max(0, this.explosionMesh.material.opacity - dt * 1.4);
      if (this.explosionMesh.material.opacity <= 0) {
        this.gameScene.remove(this.explosionMesh);
        this.explosionMesh = null;
      }
    }

    this._damageFlash = Math.max(0, this._damageFlash - dt * 2.1);
    this._whiteFlash = Math.max(0, this._whiteFlash - dt * 1.4);
    this._damageArcTimer = Math.max(0, this._damageArcTimer - dt);
  }

  _updateViewModel(dt) {
    const p = this.player;
    const wId = this.getActiveWeapon().id;
    const isKnife = wId === 'knife';

    this.viewModel.muzzle.visible = p.muzzleTimer > 0;
    if (p.muzzleTimer > 0) this.viewModel.muzzle.rotation.z += dt * 30;
    this.viewModel.updateParticles?.(dt);

    // Tick animation timers
    if (p.drawTimer > 0) p.drawTimer = Math.max(0, p.drawTimer - dt);
    if (p.inspectTimer > 0) p.inspectTimer = Math.max(0, p.inspectTimer - dt);
    if (p.slashTimer > 0) p.slashTimer = Math.max(0, p.slashTimer - dt);

    // Smooth return from recoil kick
    this.viewModel.gunHolder.position.z += (0 - this.viewModel.gunHolder.position.z) * Math.min(1, dt * 16);

    // Base idle / walk bob
    const moving = Math.hypot(p.vel.x, p.vel.z) > 0.8 && p.onGround;
    const bobX = moving ? Math.cos(p.bobTime) * 0.012 : 0;
    const bobY = moving ? Math.abs(Math.sin(p.bobTime)) * 0.014 : 0;
    const reloadDip = p.reloadTimer > 0 ? Math.sin(p.reloadTimer * 3.5) * 0.16 - 0.18 : 0;

    let animX = 0;
    let animY = 0;
    let animZ = 0;
    let rotX = p.reloadTimer > 0 ? -0.42 : 0;
    let rotY = 0;
    let rotZ = 0;

    // 1. CS2-style Draw Animation
    if (p.drawTimer > 0) {
      const t = 1 - p.drawTimer / p.drawDuration; // 0 -> 1
      const easeOut = 1 - Math.pow(1 - t, 3);
      if (isKnife) {
        // Bayonet flick-up with smooth wrist spin
        animY += (1 - easeOut) * -0.26;
        animX += Math.sin(t * Math.PI) * -0.09;
        rotX += (1 - easeOut) * -0.95;
        rotY += Math.sin(t * Math.PI) * 0.72;
        rotZ += Math.sin(t * Math.PI) * -0.65;
      } else {
        // Clean rifle/pistol pull-up
        animY += (1 - easeOut) * -0.22;
        rotX += (1 - easeOut) * -0.55;
        rotZ += (1 - easeOut) * -0.28;
      }
    }

    // 2. CS2-style Inspect Animation (knife blade flip vs weapon side profile)
    if (p.inspectTimer > 0) {
      const t = 1 - p.inspectTimer / p.inspectDuration; // 0 -> 1
      const env = Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - t) * 4.5) * Math.PI * 0.5);
      if (isKnife) {
        // CS2-style bayonet inspect: pull closer, show broadside, smooth flip to reverse side, sheen tilt
        const turnSide = t < 0.5
          ? Math.sin(Math.min(1, t / 0.25) * Math.PI * 0.5)
          : Math.cos(Math.min(1, (t - 0.5) / 0.22) * Math.PI * 0.5);
        const reverseFlip = t > 0.42 && t < 0.85
          ? Math.sin(((t - 0.42) / 0.43) * Math.PI)
          : 0;
        const sheen = Math.sin(t * Math.PI * 3) * 0.14;
        animX += -0.14 * env;
        animY += 0.08 * env;
        animZ += 0.07 * env;
        rotY += (0.92 * turnSide - 0.85 * reverseFlip) * env;
        rotZ += (-0.36 * turnSide + 0.52 * reverseFlip + sheen) * env;
        rotX += (0.28 + 0.12 * sheen) * env;
      } else {
        const look = Math.sin(t * Math.PI * 2);
        animX += -0.12 * env;
        animY += 0.045 * env;
        rotY += (0.85 - Math.max(0, -look) * 0.28) * env;
        rotZ += (0.28 + look * 0.22) * env;
        rotX += -0.08 * env;
      }
    }

    // 3. Knife Slash Swing
    if (isKnife && p.slashTimer > 0) {
      const t = 1 - p.slashTimer / 0.28; // 0 -> 1
      const swing = Math.sin(t * Math.PI);
      animX += -swing * 0.22;
      animY += -swing * 0.06;
      rotY += swing * 0.78;
      rotZ += swing * 0.92;
      rotX += -swing * 0.32;
    }

    const targetX = p.ads ? 0.0 : 0.28;
    const targetY = p.ads ? -0.20 : -0.26;
    const targetZ = -0.44;
    const lerp = Math.min(1, dt * 15);
    this.viewModel.root.position.x += (targetX + bobX + animX - this.viewModel.root.position.x) * lerp;
    this.viewModel.root.position.y += (targetY - bobY + reloadDip + animY - this.viewModel.root.position.y) * lerp;
    this.viewModel.root.position.z += (targetZ + animZ - this.viewModel.root.position.z) * lerp;
    this.viewModel.root.rotation.x += (rotX - this.viewModel.root.rotation.x) * lerp;
    this.viewModel.root.rotation.y += (rotY - this.viewModel.root.rotation.y) * lerp;
    this.viewModel.root.rotation.z += (rotZ - this.viewModel.root.rotation.z) * lerp;
  }

  _emitHud() {
    const p = this.player;
    const w = this.getActiveWeapon();
    const st = p.ammo[w.id] || { mag: 0, reserve: 0 };

    const siteAt = this._getSiteAt(p.pos.x, p.pos.z);
    const modeCfg = GAME_MODES[this.modeId] || GAME_MODES.competitive;
    const canPlant = p.alive && p.team === 't' && p.hasBomb && !!siteAt && this.bombState === 'carried' && (this.phase === 'live' || this.phase === 'buy');
    const canDefuse = p.alive && p.team === 'ct' && this.bombState === 'planted' && p.pos.distanceTo(this.bombPos) < 2.8;
    const canPickup = p.alive && p.team === 't' && this.bombState === 'dropped' && p.pos.distanceTo(this.bombPos) < 2.8;

    this.ui.onHud?.({
      hp: Math.ceil(p.hp),
      armor: Math.ceil(p.armor),
      cash: p.cash,
      ammo: w.id === 'knife' || w.id === 'bomb' ? '∞' : st.mag,
      reserve: w.id === 'knife' || w.id === 'bomb' ? '' : st.reserve,
      weaponId: w.id,
      activeSlot: p.activeSlot,
      slots: p.slots,
      scoreCt: this.score.ct,
      scoreT: this.score.t,
      aliveCt: this.operators.filter((o) => o.alive && o.team === 'ct').length,
      aliveT: this.operators.filter((o) => o.alive && o.team === 't').length,
      teamSize: modeCfg.teamSize,
      roundNum: this.roundNum,
      phase: this.phase,
      timer: this.phase === 'planted' ? this.bombTimer : this.phaseTimer,
      zone: getZoneName(p.pos.x, p.pos.z, this.mapDef),
      bombState: this.bombState,
      plantedSite: this.plantedSite,
      canPlant,
      canDefuse,
      canPickup,
      plantProgress: p.plantProgress,
      defuseProgress: p.defuseProgress,
      reloading: p.reloadTimer > 0,
      dynamicSpread: p.dynamicSpread,
      damageFlash: this._damageFlash,
      whiteFlash: this._whiteFlash,
      damageArcAngle: this._damageArcTimer > 0 ? this._damageDirAngle : null,
      alive: p.alive,
      spectateName: this.spectateTarget?.name || ''
    });

    this.minimap?.render({
      operators: this.operators,
      playerPos: p.pos,
      playerYaw: p.yaw,
      playerTeam: p.team,
      bombState: this.bombState,
      plantedSite: this.plantedSite,
      bombPos: this.bombPos
    });
  }
}
