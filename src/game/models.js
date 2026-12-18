import * as THREE from 'three';
import { TEAMS } from './constants.js';

// Shared low-poly faceted material helper
function flatMat(color, roughness = 0.82, metalness = 0.08) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true
  });
}

/**
 * Builds a low-poly tactical operator matching the LowStrike cover art:
 * - CT: navy faceted helmet w/ goggles, black balaclava, dark sunglasses, navy armor
 * - T: brown/rust hood & balaclava, sunglasses, rust shirt, tan tactical vest
 */
export function createOperatorMesh(teamId = 'ct', includeHitboxTags = true) {
  const team = TEAMS[teamId];
  const root = new THREE.Group();

  const uniformMat = flatMat(team.uniform, 0.86);
  const vestMat = flatMat(team.vest, 0.78);
  const skinMat = flatMat(0xdcb08a, 0.8);
  const maskMat = flatMat(0x1f2126, 0.92);
  const glassMat = flatMat(0x12151a, 0.28, 0.45);
  const helmetMat = flatMat(team.helmet, 0.75);
  const bootMat = flatMat(0x2a2420, 0.9);

  // Legs (articulated pivots at hip)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.82, 0);
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.24), uniformMat);
  lThigh.position.y = -0.22;
  lThigh.castShadow = true;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.28), bootMat);
  lBoot.position.set(0, -0.62, 0.03);
  lBoot.castShadow = true;
  leftLeg.add(lThigh, lBoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.82, 0);
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.24), uniformMat);
  rThigh.position.y = -0.22;
  rThigh.castShadow = true;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.28), bootMat);
  rBoot.position.set(0, -0.62, 0.03);
  rBoot.castShadow = true;
  rightLeg.add(rThigh, rBoot);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 1.15, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), uniformMat);
  chest.castShadow = true;
  chest.receiveShadow = true;
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.48, 0.39), vestMat);
  vest.position.y = 0.02;
  vest.castShadow = true;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.36), bootMat);
  belt.position.y = -0.28;
  torso.add(chest, vest, belt);

  // Head pivot
  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);

  // Faceted low-poly head base
  const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), skinMat);
  cranium.scale.set(0.96, 1.08, 1.0);
  cranium.castShadow = true;
  head.add(cranium);

  // Balaclava lower mask covering chin & nose
  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.21, 0.38), maskMat);
  mask.position.set(0, -0.09, 0.02);
  head.add(mask);

  // Tactical sunglasses
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.095, 0.12), glassMat);
  shades.position.set(0, 0.035, 0.185);
  head.add(shades);

  if (teamId === 'ct') {
    // CT faceted helmet + goggles on brow (matching cover art!)
    const helmet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.27, 0), helmetMat);
    helmet.scale.set(1.04, 0.85, 1.08);
    helmet.position.set(0, 0.1, -0.01);
    helmet.castShadow = true;
    head.add(helmet);

    const goggleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.12), flatMat(0x283652));
    goggleFrame.position.set(0, 0.16, 0.2);
    const goggleLens = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.08, 0.05), flatMat(0x18202c, 0.2, 0.6));
    goggleLens.position.set(0, 0.16, 0.255);
    head.add(goggleFrame, goggleLens);
  } else {
    // T brown hood / headwrap matching cover art
    const hood = new THREE.Mesh(new THREE.DodecahedronGeometry(0.255, 0), helmetMat);
    hood.scale.set(1.0, 0.96, 1.04);
    hood.position.set(0, 0.08, -0.02);
    hood.castShadow = true;
    head.add(hood);
  }

  torso.add(head);

  // Arms holding weapon forward (+Z)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.18, 0);
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.44), uniformMat);
  rUpper.position.set(0, -0.04, 0.22);
  rUpper.castShadow = true;
  const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.16), maskMat);
  rGlove.position.set(-0.08, -0.05, 0.44);
  rightArm.add(rUpper, rGlove);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.16, 0);
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.54), uniformMat);
  lUpper.position.set(0.14, -0.06, 0.30);
  lUpper.rotation.y = -0.35;
  lUpper.castShadow = true;
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), maskMat);
  lGlove.position.set(0.28, -0.06, 0.54);
  leftArm.add(lUpper, lGlove);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.16, 0.05, 0.48);
  torso.add(rightArm, leftArm, weaponAnchor);

  const gunMesh = createWeaponModel(teamId === 'ct' ? 'm4a1' : 'ak47');
  gunMesh.scale.setScalar(0.95);
  weaponAnchor.add(gunMesh);

  // Muzzle flash sprite on third-person gun
  const muzzle = createMuzzleFlash();
  muzzle.position.set(0, 0.04, 0.72);
  muzzle.visible = false;
  weaponAnchor.add(muzzle);

  root.add(leftLeg, rightLeg, torso);

  // Tag exact hitboxes for crisp raycasting (head vs body vs legs)
  if (includeHitboxTags) {
    const tagZone = (obj, zone) => {
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.hitbox = zone;
          child.userData.operatorRoot = root;
        }
      });
    };
    tagZone(chest, 'body');
    tagZone(vest, 'body');
    tagZone(belt, 'body');
    tagZone(rightArm, 'body');
    tagZone(leftArm, 'body');
    tagZone(leftLeg, 'leg');
    tagZone(rightLeg, 'leg');
    tagZone(head, 'head');
  }

  return {
    root,
    torso,
    head,
    leftLeg,
    rightLeg,
    rightArm,
    leftArm,
    weaponAnchor,
    muzzle,
    setWeapon(weaponId) {
      while (weaponAnchor.children.length > 0) {
        weaponAnchor.remove(weaponAnchor.children[0]);
      }
      const m = createWeaponModel(weaponId);
      m.scale.setScalar(0.95);
      weaponAnchor.add(m);
      weaponAnchor.add(muzzle);
    }
  };
}

export function createWeaponModel(weaponId) {
  const g = new THREE.Group();
  const metalDark = flatMat(0x23262d, 0.45, 0.65);
  const metalMid = flatMat(0x3a404c, 0.4, 0.55);
  const wood = flatMat(0x7c4924, 0.85, 0.05);
  const olive = flatMat(0x4c5d3a, 0.75, 0.2);
  const blade = flatMat(0xcfd6e2, 0.25, 0.88);
  const bombRed = new THREE.MeshBasicMaterial({ color: 0xff2b2b });

  if (weaponId === 'ak47') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.44), metalDark);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.42), metalMid);
    barrel.position.set(0, 0.025, 0.36);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.08, 0.20), wood);
    handguard.position.set(0, 0.0, 0.28);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.11, 0.26), wood);
    stock.position.set(0, -0.025, -0.30);
    stock.rotation.x = 0.12;
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.19, 0.085), metalDark);
    mag.position.set(0, -0.11, 0.1);
    mag.rotation.x = 0.28;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.13, 0.065), wood);
    grip.position.set(0, -0.09, -0.11);
    grip.rotation.x = -0.22;
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.055, 0.03), metalDark);
    sight.position.set(0, 0.065, 0.5);
    g.add(body, barrel, handguard, stock, mag, grip, sight);
  } else if (weaponId === 'm4a1') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.115, 0.46), metalDark);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.34), metalMid);
    barrel.position.set(0, 0.022, 0.36);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.024, 0.36), metalMid);
    rail.position.set(0, 0.068, 0.06);
    const carry = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.18), metalDark);
    carry.position.set(0, 0.088, -0.02);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.25), metalDark);
    stock.position.set(0, -0.01, -0.32);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.075), metalMid);
    mag.position.set(0, -0.1, 0.09);
    mag.rotation.x = 0.16;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.12, 0.06), metalDark);
    grip.position.set(0, -0.09, -0.10);
    grip.rotation.x = -0.22;
    g.add(body, barrel, rail, carry, stock, mag, grip);
  } else if (weaponId === 'mp5') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.11, 0.36), metalDark);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.16), metalMid);
    barrel.position.set(0, 0.02, 0.24);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.06), metalDark);
    mag.position.set(0, -0.1, 0.08);
    mag.rotation.x = 0.14;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.2), metalMid);
    stock.position.set(0, 0.01, -0.26);
    g.add(body, barrel, mag, stock);
  } else if (weaponId === 'awp') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.11, 0.56), olive);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.12, 0.30), olive);
    stock.position.set(0, -0.02, -0.36);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.62), metalDark);
    barrel.position.set(0, 0.03, 0.52);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 7), metalDark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.095, 0.02);
    const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.08, 7), metalDark);
    scopeFront.rotation.x = Math.PI / 2;
    scopeFront.position.set(0, 0.095, 0.18);
    g.add(body, stock, barrel, scope, scopeFront);
  } else if (weaponId === 'deagle') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.28), flatMat(0x9ca4b3, 0.32, 0.78));
    slide.position.set(0, 0.03, 0.08);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.07), metalDark);
    grip.position.set(0, -0.05, -0.03);
    grip.rotation.x = -0.22;
    g.add(slide, grip);
  } else if (weaponId === 'usp' || weaponId === 'glock') {
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.06, 0.22),
      weaponId === 'usp' ? metalMid : metalDark
    );
    slide.position.set(0, 0.025, 0.06);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.06), metalDark);
    grip.position.set(0, -0.045, -0.02);
    grip.rotation.x = -0.2;
    if (weaponId === 'usp') {
      const silencer = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.15, 6), metalDark);
      silencer.rotation.x = Math.PI / 2;
      silencer.position.set(0, 0.032, 0.23);
      g.add(silencer);
    }
    g.add(slide, grip);
  } else if (weaponId === 'knife') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.052, 0.14), metalDark);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.022), metalMid);
    guard.position.set(0, 0, 0.07);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.24), blade);
    b.position.set(0, 0.008, 0.19);
    g.add(handle, guard, b);
  } else if (weaponId === 'bomb') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), olive);
    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.09), metalMid);
    keypad.position.set(0, 0.068, 0.01);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.035), bombRed);
    led.position.set(0.075, 0.068, -0.04);
    led.name = 'bombLed';
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.02), flatMat(0xd93829));
    wire.position.set(0, 0.065, -0.05);
    g.add(pack, keypad, led, wire);
  }

  return g;
}

export function createMuzzleFlash() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0.92
  });
  const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), mat);
  cone1.rotation.x = Math.PI / 2;
  const cone2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  g.add(cone1, cone2);
  return g;
}

/**
 * First-person weapon rig mounted inside the camera
 */
export function createViewModel(teamId = 'ct') {
  const team = TEAMS[teamId];
  const root = new THREE.Group();
  const gunHolder = new THREE.Group();
  root.add(gunHolder);

  const sleeveMat = flatMat(team.sleeve, 0.85);
  const gloveMat = flatMat(team.glove, 0.9);

  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.42), sleeveMat);
  rArm.position.set(0.10, -0.14, 0.24);
  rArm.rotation.y = 0.18;
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.11), gloveMat);
  rHand.position.set(0.03, -0.09, 0.02);

  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.46), sleeveMat);
  lArm.position.set(-0.14, -0.14, 0.14);
  lArm.rotation.y = -0.52;
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.10), gloveMat);
  lHand.position.set(-0.02, -0.06, -0.12);

  const muzzle = createMuzzleFlash();
  muzzle.visible = false;

  const modelWrap = new THREE.Group();
  // Rotate model so +Z barrel faces AWAY from camera (-Z in Three.js)
  modelWrap.rotation.y = Math.PI;
  gunHolder.add(rArm, rHand, lArm, lHand, modelWrap, muzzle);

  root.position.set(0.28, -0.26, -0.44);

  return {
    root,
    gunHolder,
    muzzle,
    lArm,
    lHand,
    setWeapon(weaponId) {
      while (modelWrap.children.length > 0) {
        modelWrap.remove(modelWrap.children[0]);
      }
      const m = createWeaponModel(weaponId);
      modelWrap.add(m);

      // Position muzzle tip per weapon
      const tips = {
        ak47: [0, 0.035, -0.62],
        m4a1: [0, 0.03, -0.58],
        mp5: [0, 0.025, -0.40],
        awp: [0, 0.04, -0.88],
        deagle: [0, 0.045, -0.32],
        usp: [0, 0.04, -0.34],
        glock: [0, 0.04, -0.25],
        knife: [0, 0, -0.3],
        bomb: [0, 0, -0.2]
      };
      const t = tips[weaponId] || [0, 0.03, -0.5];
      muzzle.position.set(t[0], t[1], t[2]);

      const hideLeft = weaponId === 'usp' || weaponId === 'glock' || weaponId === 'deagle' || weaponId === 'knife';
      lArm.visible = !hideLeft;
      lHand.visible = !hideLeft;
      if (weaponId === 'bomb') {
        modelWrap.position.set(-0.08, -0.02, -0.05);
        modelWrap.rotation.set(0.25, Math.PI, 0);
      } else {
        modelWrap.position.set(0, 0, 0);
        modelWrap.rotation.set(0, Math.PI, 0);
      }
    },
    setTeam(newTeamId) {
      const nt = TEAMS[newTeamId];
      sleeveMat.color.setHex(nt.sleeve);
      gloveMat.color.setHex(nt.glove);
    }
  };
}
