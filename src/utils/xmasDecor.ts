import * as THREE from 'three';
import { ReactiveAudioLevels } from '../audio/dawnAudioEngine';

export interface XmasDecorHandle {
  group: THREE.Group;
  waterParkGroup: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  triggerElfJump: (elfIndex: number) => void;
  triggerPartyDrop: () => void;
  update: (elapsed: number, delta: number, levels: ReactiveAudioLevels, rawPower?: boolean) => void;
  setVisible: (visible: boolean) => void;
}
interface DancingElfRig {
  root: THREE.Group; bodyGroup: THREE.Group; headGroup: THREE.Group;
  leftArm: THREE.Group; rightArm: THREE.Group; leftLeg: THREE.Group; rightLeg: THREE.Group;
  pomMat: THREE.MeshStandardMaterial;
  baseX: number; baseY: number; baseZ: number; baseRotY: number; phase: number;
  spinAngle: number; spinVelocity: number; jumpBoost: number; band: 'bass' | 'mid' | 'high';
}
interface BouncingGiftRig { group: THREE.Group; baseY: number; baseRotY: number; phase: number; }
interface EqTotemRing { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number; band: 'bass' | 'mid' | 'high'; tier: number; }
const _colorScratch = new THREE.Color();
const _hslScratch = { h: 0, s: 0, l: 0 };

function createDancingElf(tunicHex: number, hatHex: number, trimHex: number, isSoftwareGl: boolean): Omit<DancingElfRig, 'baseX' | 'baseY' | 'baseZ' | 'baseRotY' | 'phase' | 'spinAngle' | 'spinVelocity' | 'jumpBoost' | 'band'> {
  const root = new THREE.Group(), bodyGroup = new THREE.Group(); root.add(bodyGroup);
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.72, metalness: 0.06 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.66, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.82, metalness: 0.02 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a4, roughness: 0.58, metalness: 0.02 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.34, metalness: 0.25 });
  const beltBrassMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.2, metalness: 0.92 });
  const leggingMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.76, metalness: 0.04 });
  const pomMat = new THREE.MeshStandardMaterial({ color: 0xfff5db, emissive: 0xffc86b, emissiveIntensity: 1.1, roughness: 0.25, metalness: 0.4 });
  const buildLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group(); legPivot.position.set(side * 0.11, 0.42, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.32, 10), leggingMat); shin.position.y = -0.16; shin.castShadow = !isSoftwareGl; legPivot.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.22), bootMat); boot.position.set(0, -0.35, 0.04); boot.castShadow = !isSoftwareGl; legPivot.add(boot);
    const bootTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 8), bootMat); bootTip.position.set(0, -0.32, 0.16); bootTip.rotation.x = Math.PI / 2.6; legPivot.add(bootTip);
    return legPivot;
  };
  const leftLeg = buildLeg(-1), rightLeg = buildLeg(1); bodyGroup.add(leftLeg, rightLeg);
  const tunic = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.56, 12), tunicMat); tunic.position.y = 0.68; tunic.castShadow = !isSoftwareGl; bodyGroup.add(tunic);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), trimMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.92; bodyGroup.add(collar);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.225, 0.075, 14), bootMat); belt.position.y = 0.58; bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.04), beltBrassMat); buckle.position.set(0, 0.58, 0.215); bodyGroup.add(buckle);
  const buildArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group(); armPivot.position.set(side * 0.21, 0.87, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.34, 10), tunicMat); sleeve.position.set(side * 0.04, -0.15, 0); sleeve.rotation.z = side * 0.26; sleeve.castShadow = !isSoftwareGl; armPivot.add(sleeve);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), trimMat); mitten.position.set(side * 0.09, -0.32, 0); armPivot.add(mitten);
    return armPivot;
  };
  const leftArm = buildArm(-1), rightArm = buildArm(1); bodyGroup.add(leftArm, rightArm);
  const headGroup = new THREE.Group(); headGroup.position.set(0, 1.08, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), skinMat); head.castShadow = !isSoftwareGl; headGroup.add(head);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat); leftEye.position.set(-0.055, 0.025, 0.148);
  const rightEye = leftEye.clone(); rightEye.position.set(0.055, 0.025, 0.148); headGroup.add(leftEye, rightEye);
  const earGeo = new THREE.ConeGeometry(0.036, 0.11, 6);
  const leftEar = new THREE.Mesh(earGeo, skinMat); leftEar.position.set(-0.175, 0.01, 0); leftEar.rotation.z = Math.PI / 2.2;
  const rightEar = new THREE.Mesh(earGeo, skinMat); rightEar.position.set(0.175, 0.01, 0); rightEar.rotation.z = -Math.PI / 2.2; headGroup.add(leftEar, rightEar);
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), trimMat); hatBrim.rotation.x = Math.PI / 2; hatBrim.position.y = 0.11; headGroup.add(hatBrim);
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.42, 12), hatMat); hatCone.position.set(0.03, 0.31, -0.02); hatCone.rotation.z = -0.18; hatCone.castShadow = !isSoftwareGl; headGroup.add(hatCone);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pomMat); pom.position.set(0.08, 0.52, -0.04); headGroup.add(pom); bodyGroup.add(headGroup);
  return { root, bodyGroup, headGroup, leftArm, rightArm, leftLeg, rightLeg, pomMat };
}

/** Original coastal tree, articulated elves, reactive lights and animated water-park slide. */
export function createCoastalXmasDecor(isSoftwareGl: boolean): XmasDecorHandle {
  const group = new THREE.Group(), dummy = new THREE.Object3D(), interactiveMeshes: THREE.Object3D[] = [];
  const treeGroup = new THREE.Group(); treeGroup.position.set(0, 0.24, -2.55);
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1a2029, roughness: 0.68, metalness: 0.22 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.2, metalness: 0.94 });
  const treePlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.36, 8), plinthMat); treePlinth.position.y = 0.18; treePlinth.receiveShadow = true; treePlinth.castShadow = !isSoftwareGl; treeGroup.add(treePlinth);
  const plinthRim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.07, 8), brassMat); plinthRim.position.y = 0.37; treeGroup.add(plinthRim);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9, metalness: 0.02 })); trunk.position.y = 0.85; trunk.castShadow = !isSoftwareGl; treeGroup.add(trunk);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x123e31, roughness: 0.78, metalness: 0.05 });
  const foliageAccentMat = new THREE.MeshStandardMaterial({ color: 0x174d3d, roughness: 0.72, metalness: 0.06 });
  const foliageTiersGroup = new THREE.Group();
  const tierSpecs = [{ y: 1.45, r: 1.52, h: 1.18 }, { y: 2.08, r: 1.32, h: 1.08 }, { y: 2.68, r: 1.1, h: 0.98 }, { y: 3.22, r: 0.88, h: 0.88 }, { y: 3.72, r: 0.64, h: 0.78 }, { y: 4.18, r: 0.4, h: 0.68 }];
  tierSpecs.forEach((t, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 11), idx % 2 === 0 ? foliageMat : foliageAccentMat);
    cone.position.y = t.y; cone.rotation.y = idx * 0.45; cone.castShadow = !isSoftwareGl; cone.receiveShadow = true; foliageTiersGroup.add(cone);
  });
  treeGroup.add(foliageTiersGroup);
  const baubleCount = 54;
  const baublesInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.088, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.85, clearcoat: 1.0, clearcoatRoughness: 0.08 }), baubleCount);
  const baublePalette = [0xdc2626, 0xd99b38, 0x0ea5a4, 0xf43f5e, 0xfef3c7];
  for (let i = 0; i < baubleCount; i++) {
    const frac = i / (baubleCount - 1), y = 1.05 + frac * 3.15, radiusAtY = Math.max(0.24, 1.46 * (1 - frac * 0.82)), angle = i * 2.39996;
    dummy.position.set(Math.cos(angle) * radiusAtY, y, Math.sin(angle) * radiusAtY); dummy.scale.setScalar(0.85 + (i % 4) * 0.12); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    baublesInst.setMatrixAt(i, dummy.matrix); _colorScratch.setHex(baublePalette[i % baublePalette.length]); baublesInst.setColorAt(i, _colorScratch);
  }
  baublesInst.computeBoundingSphere(); foliageTiersGroup.add(baublesInst);
  const treeBulbCount = 72;
  const treeBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5db, emissive: 0xffc86b, emissiveIntensity: 1.8, roughness: 0.15, metalness: 0.1 });
  const treeBulbsInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 8, 8), treeBulbMat, treeBulbCount);
  const treeBulbBaseColors: THREE.Color[] = [], treeBulbPalette = [0xffd166, 0xff4d6d, 0x2dd4bf, 0xfff3d6, 0x38bdf8];
  for (let i = 0; i < treeBulbCount; i++) {
    const frac = i / (treeBulbCount - 1), angle = frac * Math.PI * 2 * 5.5, y = 1.0 + frac * 3.35, r = Math.max(0.2, 1.54 * (1 - frac * 0.84));
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); treeBulbsInst.setMatrixAt(i, dummy.matrix);
    const c = new THREE.Color(treeBulbPalette[i % treeBulbPalette.length]); treeBulbBaseColors.push(c); treeBulbsInst.setColorAt(i, c);
  }
  treeBulbsInst.computeBoundingSphere(); foliageTiersGroup.add(treeBulbsInst);
  const starGroup = new THREE.Group(); starGroup.position.set(0, 4.72, 0);
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffdf8e, emissive: 0xf59e0b, emissiveIntensity: 1.65, roughness: 0.15, metalness: 0.88 });
  const starCoreA = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat), starCoreB = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat); starCoreB.rotation.set(Math.PI / 4, Math.PI / 4, 0);
  const starHaloMat = new THREE.MeshStandardMaterial({ color: 0x0ea5a4, emissive: 0x2dd4bf, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.85 });
  const starHalo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 10, 36), starHaloMat); starGroup.add(starCoreA, starCoreB, starHalo); treeGroup.add(starGroup);
  const giftSpecs = [
    { pos: [-1.45, 0, 0.62], size: [0.52, 0.38, 0.48], rotY: 0.35, boxHex: 0x991b1b, ribbonHex: 0xd99b38 },
    { pos: [-1.05, 0, 1.15], size: [0.4, 0.3, 0.4], rotY: -0.42, boxHex: 0x0f766e, ribbonHex: 0xfef3c7 },
    { pos: [1.38, 0, 0.72], size: [0.56, 0.42, 0.52], rotY: -0.28, boxHex: 0x1e3a5f, ribbonHex: 0xd99b38 },
    { pos: [1.02, 0, 1.24], size: [0.36, 0.28, 0.36], rotY: 0.52, boxHex: 0xb45309, ribbonHex: 0xfef3c7 },
    { pos: [0.18, 0, 1.48], size: [0.46, 0.24, 0.38], rotY: 0.14, boxHex: 0x14532d, ribbonHex: 0xf43f5e },
    { pos: [-0.45, 0, 1.42], size: [0.32, 0.34, 0.32], rotY: -0.22, boxHex: 0xbe123c, ribbonHex: 0xd99b38 },
  ];
  const bouncingGifts: BouncingGiftRig[] = [];
  giftSpecs.forEach((g, idx) => {
    const gift = new THREE.Group(); gift.position.set(g.pos[0], g.pos[1], g.pos[2]); gift.rotation.y = g.rotY;
    const wrapMat = new THREE.MeshStandardMaterial({ color: g.boxHex, roughness: 0.46, metalness: 0.14 });
    const ribMat = new THREE.MeshStandardMaterial({ color: g.ribbonHex, roughness: 0.22, metalness: 0.82 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(g.size[0], g.size[1], g.size[2]), wrapMat); box.position.y = g.size[1] / 2; box.castShadow = !isSoftwareGl; box.receiveShadow = true; gift.add(box);
    const bandX = new THREE.Mesh(new THREE.BoxGeometry(g.size[0] + 0.015, g.size[1] + 0.015, 0.055), ribMat); bandX.position.y = g.size[1] / 2;
    const bandZ = new THREE.Mesh(new THREE.BoxGeometry(0.055, g.size[1] + 0.015, g.size[2] + 0.015), ribMat); bandZ.position.y = g.size[1] / 2;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 16), ribMat); bow.position.y = g.size[1] + 0.04; bow.rotation.x = Math.PI / 2.2;
    gift.add(bandX, bandZ, bow); treeGroup.add(gift); bouncingGifts.push({ group: gift, baseY: g.pos[1], baseRotY: g.rotY, phase: idx * 1.05 });
  });
  group.add(treeGroup);
  const elfSpecs = [
    { pos: [-2.45, 0.24, -1.15], rotY: 0.45, tunic: 0x0f766e, hat: 0xdc2626, trim: 0xfef3c7, phase: 0.0, band: 'bass' },
    { pos: [-1.35, 0.24, 0.55], rotY: 0.22, tunic: 0xb91c1c, hat: 0x15803d, trim: 0xfde68a, phase: 1.25, band: 'mid' },
    { pos: [0.0, 0.24, 0.92], rotY: 0.0, tunic: 0x15803d, hat: 0xd99b38, trim: 0xffffff, phase: 2.5, band: 'bass' },
    { pos: [1.45, 0.24, 0.52], rotY: -0.25, tunic: 0x0369a1, hat: 0xdc2626, trim: 0xfef3c7, phase: 3.75, band: 'high' },
    { pos: [2.52, 0.24, -1.1], rotY: -0.48, tunic: 0x991b1b, hat: 0x0ea5a4, trim: 0xfef3c7, phase: 5.0, band: 'mid' },
  ] as const;
  const elfNames = ['Tauranganui Bass Elf', 'Pohutukawa Groove Elf', 'Nonary Star Lead Elf', 'Tasman Shimmer Elf', 'Raw Power Spin Elf'];
  const dancingElves: DancingElfRig[] = elfSpecs.map((spec, idx) => {
    const parts = createDancingElf(spec.tunic, spec.hat, spec.trim, isSoftwareGl); parts.root.position.set(spec.pos[0], spec.pos[1], spec.pos[2]); parts.root.rotation.y = spec.rotY;
    const elfHit = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.65, 8), new THREE.MeshBasicMaterial({ visible: false })); elfHit.position.y = 0.82;
    elfHit.userData = { kind: 'elf', elfIndex: idx, label: `${elfNames[idx]} · Click to Cheer!` }; parts.root.add(elfHit); interactiveMeshes.push(elfHit); group.add(parts.root);
    return { ...parts, baseX: spec.pos[0], baseY: spec.pos[1], baseZ: spec.pos[2], baseRotY: spec.rotY, phase: spec.phase, spinAngle: 0, spinVelocity: 0, jumpBoost: 0, band: spec.band };
  });
  const eqRings: EqTotemRing[] = [], totemPositions: Array<[number, number, number]> = [[-4.35, 0.24, -2.55], [4.35, 0.24, -2.55]];
  const totemCoreMat = new THREE.MeshStandardMaterial({ color: 0x1a2029, roughness: 0.55, metalness: 0.35 });
  const ringColors = [0xdc2626, 0xd99b38, 0x0ea5a4, 0x38bdf8, 0xf43f5e, 0xfef3c7], bandOrder: Array<'bass' | 'mid' | 'high'> = ['bass', 'bass', 'mid', 'mid', 'high', 'high'];
  totemPositions.forEach(([tx, ty, tz]) => {
    const totem = new THREE.Group(); totem.position.set(tx, ty, tz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.24, 12), plinthMat); base.position.y = 0.12; base.castShadow = !isSoftwareGl; totem.add(base);
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.35, 12), totemCoreMat); spine.position.y = 1.32; totem.add(spine);
    for (let r = 0; r < 6; r++) {
      const mat = new THREE.MeshStandardMaterial({ color: ringColors[r], emissive: ringColors[r], emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.8 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34 - r * 0.028, 0.048, 10, 28), mat); ring.rotation.x = Math.PI / 2;
      const baseY = 0.52 + r * 0.32; ring.position.y = baseY; totem.add(ring); eqRings.push({ mesh: ring, mat, baseY, band: bandOrder[r], tier: r });
    }
    group.add(totem);
  });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.85, metalness: 0.15 });
  const festoonPoints: THREE.Vector3[] = [], bayCount = 6, bulbsPerBay = 9;
  for (let bay = 0; bay < bayCount; bay++) {
    const x0 = (bay - 3) * 3.1, x1 = (bay + 1 - 3) * 3.1, curvePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s++) {
      const u = s / 10, x = THREE.MathUtils.lerp(x0, x1, u), sag = Math.sin(u * Math.PI) * 0.46, z = -1.05 + Math.sin(u * Math.PI) * 0.25;
      curvePts.push(new THREE.Vector3(x, 4.38 - sag, z));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts); group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.014, 5, false), wireMat));
    for (let b = 0; b < bulbsPerBay; b++) { const pt = curve.getPoint((b + 0.5) / bulbsPerBay); pt.y -= 0.08; festoonPoints.push(pt); }
  }
  const festoonMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd166, emissiveIntensity: 1.9, roughness: 0.12, metalness: 0.08 });
  const festoonInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.068, 10, 8), festoonMat, festoonPoints.length);
  const festoonPalette = [0xffcf70, 0xef4444, 0x14b8a6, 0xfef3c7, 0x38bdf8, 0xf59e0b], festoonBaseColors: THREE.Color[] = [];
  festoonPoints.forEach((pt, i) => {
    dummy.position.copy(pt); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); festoonInst.setMatrixAt(i, dummy.matrix);
    const c = new THREE.Color(festoonPalette[i % festoonPalette.length]); festoonBaseColors.push(c); festoonInst.setColorAt(i, c);
  });
  festoonInst.computeBoundingSphere(); group.add(festoonInst);

  const waterParkGroup = new THREE.Group(); waterParkGroup.position.set(-10.8, -0.35, -10.8); waterParkGroup.rotation.y = 0.42;
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.62 });
  const slideMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5a4, emissive: 0x064e54, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.1 });
  const archGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5a4, emissiveIntensity: 1.35, roughness: 0.2, metalness: 0.75 });
  const deckPlatform = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.28, 12), towerMat); deckPlatform.position.set(0, 5.2, 0); waterParkGroup.add(deckPlatform);
  [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(([sx, sz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 8), towerMat); leg.position.set(sx, 2.6, sz); waterParkGroup.add(leg);
  });
  const slidePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, angle = u * Math.PI * 2.15, rad = 1.65 + u * 2.25, y = THREE.MathUtils.lerp(5.1, 0.35, Math.pow(u, 0.92));
    slidePts.push(new THREE.Vector3(Math.cos(angle) * rad, y, Math.sin(angle) * rad));
  }
  const slideCurve = new THREE.CatmullRomCurve3(slidePts);
  const slideTube = new THREE.Mesh(new THREE.TubeGeometry(slideCurve, 42, 0.44, 12, false), slideMat); slideTube.castShadow = !isSoftwareGl; waterParkGroup.add(slideTube);
  const splashArch = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 12, 32, Math.PI), archGlowMat); splashArch.position.set(2.8, 0.3, 1.4); splashArch.rotation.y = -0.5; waterParkGroup.add(splashArch);
  const splashRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 10, 32), archGlowMat); splashRing.rotation.x = Math.PI / 2; splashRing.position.set(2.8, 0.28, 1.4); waterParkGroup.add(splashRing);
  const splashBurstMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75, depthWrite: false });
  const splashBurstRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 8, 28), splashBurstMat); splashBurstRing.rotation.x = Math.PI / 2; splashBurstRing.position.set(2.8, 0.34, 1.4); waterParkGroup.add(splashBurstRing);
  const slideRider = new THREE.Group();
  const tubeFloat = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.16, 10, 20), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd99b38, emissiveIntensity: 1.15, roughness: 0.22, metalness: 0.3 })); tubeFloat.rotation.x = Math.PI / 2;
  const riderOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.4 })); riderOrb.position.y = 0.28;
  slideRider.add(tubeFloat, riderOrb); waterParkGroup.add(slideRider);
  const waterParkHit = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.8, 10), new THREE.MeshBasicMaterial({ visible: false })); waterParkHit.position.set(1.2, 2.8, 0.5);
  waterParkHit.userData = { kind: 'waterpark', label: 'Virtual Coastal Water Park · Click to open Wave Pool Lab' }; waterParkGroup.add(waterParkHit); interactiveMeshes.push(waterParkHit);
  const _riderPos = new THREE.Vector3(), _riderTangent = new THREE.Vector3();
  const treeCrownLight = new THREE.PointLight(0xffbe5c, 4.4, 18, 1.6); treeCrownLight.position.set(0, 4.6, -2.2); group.add(treeCrownLight);
  const promenadeGlowLight = new THREE.PointLight(0x14b8a6, 3.0, 22, 1.7); promenadeGlowLight.position.set(0, 3.6, 1.6); group.add(promenadeGlowLight);
  const snowCount = isSoftwareGl ? 160 : 280, snowPos = new Float32Array(snowCount * 3), snowSeed = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = ((i * 53.7) % 34) - 17; snowPos[i * 3 + 1] = ((i * 29.3) % 10.5) + 0.6; snowPos[i * 3 + 2] = ((i * 41.1) % 24) - 14; snowSeed[i] = (i * 0.381966) % 1.0;
  }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3)); snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 1));
  const snowUniforms = { uTime: { value: 0 }, uSparkle: { value: 0.4 } };
  const snowMat = new THREE.ShaderMaterial({
    uniforms: snowUniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aSeed; uniform float uTime; uniform float uSparkle; varying float vAlpha; varying float vTint;
      void main() { vec3 p = position; float fallSpeed = 0.48 + aSeed * 0.42; p.y = mod(p.y - uTime * fallSpeed, 11.0) + 0.3;
      p.x += sin(uTime * (0.55 + aSeed) + aSeed * 18.0) * 0.9; p.z += cos(uTime * 0.45 + aSeed * 11.0) * 0.5;
      float twinkle = 0.55 + 0.45 * sin(uTime * (2.6 + aSeed * 4.0) + aSeed * 30.0); vAlpha = (0.34 + uSparkle * 0.48) * twinkle * smoothstep(0.3, 1.4, p.y); vTint = aSeed;
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = clamp((22.0 + uSparkle * 10.0) / -mv.z, 2.0, 8.5); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vAlpha; varying float vTint; void main() { float d = length(gl_PointCoord - vec2(0.5)); float soft = smoothstep(0.5, 0.04, d);
      vec3 ivory = vec3(0.98, 0.96, 0.88); vec3 warmGold = vec3(1.0, 0.82, 0.44); vec3 col = mix(ivory, warmGold, step(0.62, vTint)); gl_FragColor = vec4(col, soft * vAlpha); }`,
  });
  group.add(new THREE.Points(snowGeo, snowMat));
  const triggerElfJump = (elfIndex: number) => {
    const elf = dancingElves[elfIndex]; if (!elf) return; elf.jumpBoost = 1.05; elf.spinVelocity = (elfIndex % 2 === 0 ? 1 : -1) * 12.5;
  };
  const triggerPartyDrop = () => dancingElves.forEach((elf, i) => { elf.jumpBoost = 1.15; elf.spinVelocity = (i % 2 === 0 ? 1 : -1) * 11.2; });
  const update = (elapsed: number, delta: number, levels: ReactiveAudioLevels, rawPower = false) => {
    const { bass, mid, high, energy, beatPhase, playing } = levels, boost = rawPower ? 1.38 : 1.0;
    archGlowMat.emissiveIntensity = 1.0 + (playing ? (mid * 1.8 + bass * 0.9) * boost : 0.25);
    const ringScale = 1.0 + (playing ? Math.sin(beatPhase * Math.PI) * bass * 0.14 * boost : 0); splashRing.scale.set(ringScale, ringScale, 1);
    const rideCycle = (elapsed * (rawPower ? 0.28 : 0.2)) % 1.0;
    if (rideCycle < 0.78) {
      const u = rideCycle / 0.78; slideCurve.getPointAt(u, _riderPos); slideCurve.getTangentAt(u, _riderTangent);
      slideRider.visible = true; slideRider.position.copy(_riderPos); slideRider.position.y += 0.24; slideRider.rotation.y = Math.atan2(_riderTangent.x, _riderTangent.z); splashBurstRing.visible = false;
    } else {
      const splashU = (rideCycle - 0.78) / 0.22; slideRider.visible = false; splashBurstRing.visible = true;
      const burstSc = 0.7 + splashU * 2.8; splashBurstRing.scale.set(burstSc, burstSc, 1); splashBurstMat.opacity = Math.max(0, (1 - splashU) * 0.85);
    }
    if (!group.visible) return;
    starGroup.rotation.y += delta * (0.6 + energy * 1.8 * boost); starHalo.rotation.x = elapsed * 0.95 + bass * 0.95; starGroup.scale.setScalar(1.0 + bass * 0.28 * boost);
    starMat.emissiveIntensity = 1.35 + (bass * 3.0 + high * 0.9) * boost; starHaloMat.emissiveIntensity = 1.05 + mid * 2.4 * boost;
    const treePulse = playing ? bass * 0.045 * boost : 0; foliageTiersGroup.scale.set(1 - treePulse * 0.35, 1 + treePulse, 1 - treePulse * 0.35);
    const danceFreq = rawPower ? 6.4 : 4.4;
    for (let i = 0; i < dancingElves.length; i++) {
      const elf = dancingElves[i], bandVal = elf.band === 'bass' ? bass : elf.band === 'mid' ? mid : high;
      const drive = playing ? Math.min(1.25, (bandVal * 0.72 + energy * 0.45) * boost) : 0.14;
      if (elf.jumpBoost > 0.01) elf.jumpBoost = THREE.MathUtils.damp(elf.jumpBoost, 0, 3.8, delta); else elf.jumpBoost = 0;
      const hopWave = Math.abs(Math.sin(elapsed * danceFreq + elf.phase));
      const hopHeight = (playing ? hopWave * (0.14 + drive * 0.42) : Math.sin(elapsed * 1.6 + elf.phase) * 0.02 + 0.02) + elf.jumpBoost * 0.95;
      elf.root.position.y = elf.baseY + hopHeight;
      const stepSwing = Math.sin(elapsed * (danceFreq * 0.5) + elf.phase); elf.root.position.x = elf.baseX + stepSwing * (playing ? 0.14 * boost : 0.02);
      const stretch = playing ? (hopWave - 0.38) * 0.26 * Math.min(1.1, drive) : 0; elf.bodyGroup.scale.set(1 - stretch * 0.45, 1 + stretch, 1 - stretch * 0.45);
      if (playing && bass > 0.62 && Math.abs(elf.spinVelocity) < 0.5 && (i % 2 === 0 || rawPower)) elf.spinVelocity = (i % 2 === 0 ? 1 : -1) * (5.2 + bass * 3.8);
      if (Math.abs(elf.spinVelocity) > 0.05) { elf.spinAngle += elf.spinVelocity * delta; elf.spinVelocity = THREE.MathUtils.damp(elf.spinVelocity, 0, 3.4, delta); }
      else elf.spinAngle = THREE.MathUtils.damp(elf.spinAngle, 0, 4.0, delta);
      elf.root.rotation.y = elf.baseRotY + stepSwing * (playing ? 0.42 : 0.08) + elf.spinAngle;
      elf.bodyGroup.rotation.z = stepSwing * (playing ? 0.14 * boost : 0.03); elf.headGroup.rotation.x = Math.sin(elapsed * danceFreq * 2 + elf.phase) * (playing ? 0.16 * drive : 0.03); elf.headGroup.rotation.z = -stepSwing * (playing ? 0.18 : 0.04);
      const armBeat = Math.sin(elapsed * danceFreq + elf.phase), cheerLift = playing ? 1.55 + mid * 0.95 * boost : 0.35;
      elf.leftArm.rotation.z = -(cheerLift + armBeat * (playing ? 0.65 : 0.12)); elf.rightArm.rotation.z = cheerLift - armBeat * (playing ? 0.65 : 0.12);
      elf.leftArm.rotation.x = Math.cos(elapsed * danceFreq + elf.phase) * (playing ? 0.45 : 0.08); elf.rightArm.rotation.x = -Math.cos(elapsed * danceFreq + elf.phase) * (playing ? 0.45 : 0.08);
      const legKick = Math.sin(elapsed * danceFreq + elf.phase) * (playing ? 0.52 * Math.min(1.1, drive + 0.3) : 0.06); elf.leftLeg.rotation.x = legKick; elf.rightLeg.rotation.x = -legKick;
      elf.pomMat.emissiveIntensity = 0.8 + (high * 2.8 + bass * 1.1) * boost;
    }
    for (const g of bouncingGifts) {
      const bounce = playing ? Math.abs(Math.sin(elapsed * (danceFreq * 0.85) + g.phase)) : 0, amp = playing ? (0.06 + bass * 0.22) * boost : 0;
      g.group.position.y = g.baseY + bounce * amp;
      const gStretch = playing ? (bounce - 0.35) * 0.22 * bass * boost : 0; g.group.scale.set(1 - gStretch * 0.4, 1 + gStretch, 1 - gStretch * 0.4);
      g.group.rotation.y = g.baseRotY + Math.sin(elapsed * 2.4 + g.phase) * (playing ? 0.16 * boost : 0.02); g.group.rotation.z = Math.sin(elapsed * danceFreq + g.phase) * (playing ? 0.09 * mid * boost : 0);
    }
    for (const r of eqRings) {
      const bVal = r.band === 'bass' ? bass : r.band === 'mid' ? mid : high;
      r.mesh.position.y = r.baseY + (playing ? bVal * (0.14 + r.tier * 0.035) * boost : Math.sin(elapsed * 1.8 + r.tier) * 0.02);
      const sc = 1.0 + (playing ? bVal * 0.28 * boost : 0.02); r.mesh.scale.set(sc, sc, 1); r.mat.emissiveIntensity = 0.75 + (playing ? bVal * 3.1 * boost : 0.2);
    }
    treeCrownLight.intensity = 3.2 + (bass * 7.8 + high * 2.2) * boost; treeCrownLight.color.setHSL(0.085 - bass * 0.048, 0.9, 0.56 + high * 0.1);
    promenadeGlowLight.intensity = 2.2 + mid * 6.0 * boost; promenadeGlowLight.color.setHSL(0.49 + Math.sin(elapsed * 0.5) * 0.06 + mid * 0.09, 0.82, 0.52);
    festoonMat.emissiveIntensity = 1.35 + (mid * 2.7 + bass * 1.2) * boost; treeBulbMat.emissiveIntensity = 1.4 + (high * 2.9 + bass * 1.3) * boost;
    const chaseSpeed = playing ? (3.8 + energy * 3.4) * boost : 1.1;
    for (let i = 0; i < festoonPoints.length; i++) {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * chaseSpeed - i * 0.45), bnd = i % 3 === 0 ? bass : i % 3 === 1 ? mid : high, val = 0.58 + wave * (0.42 + bnd * 0.95 * boost);
      festoonBaseColors[i].getHSL(_hslScratch); _colorScratch.setHSL(_hslScratch.h, _hslScratch.s, Math.min(0.96, _hslScratch.l * val)); festoonInst.setColorAt(i, _colorScratch);
    }
    if (festoonInst.instanceColor) festoonInst.instanceColor.needsUpdate = true;
    for (let i = 0; i < treeBulbCount; i++) {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * (chaseSpeed * 1.2) - i * 0.35), val = 0.55 + wave * (0.45 + (i % 2 === 0 ? high : bass) * 1.0 * boost);
      treeBulbBaseColors[i].getHSL(_hslScratch); _colorScratch.setHSL(_hslScratch.h, _hslScratch.s, Math.min(0.97, _hslScratch.l * val)); treeBulbsInst.setColorAt(i, _colorScratch);
    }
    if (treeBulbsInst.instanceColor) treeBulbsInst.instanceColor.needsUpdate = true;
    snowUniforms.uTime.value = elapsed; snowUniforms.uSparkle.value = 0.28 + (high * 0.72 + energy * 0.38) * boost;
  };
  return { group, waterParkGroup, interactiveMeshes, triggerElfJump, triggerPartyDrop, update, setVisible: (visible: boolean) => { group.visible = visible; } };
}
