import * as THREE from 'three';
import { dawnAudioEngine, ReactiveAudioLevels } from '../audio/dawnAudioEngine';

export interface MountainCinemaHandle {
  group: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  setEmbeddedActive: (active: boolean) => void;
  loadVideoFile: (file: File) => void;
  clearVideo: () => void;
  update: (elapsedSec: number, delta: number, audio: ReactiveAudioLevels, rawPower: boolean, tuningHz: 432 | 528, trackLabel: string) => void;
  dispose: () => void;
}

function createCoastalMountain(radius: number, height: number, seed: number, radialSegments = 20, heightSegments = 9): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, heightSegments, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(0x161c24), cMid = new THREE.Color(0x1d332d), cRock = new THREE.Color(0x2d3a49), cPeak = new THREE.Color(0x647890);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const hNorm = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
    const angle = Math.atan2(z, x);
    const ridge1 = Math.sin(angle * 3.0 + seed) * 0.19;
    const ridge2 = Math.cos(angle * 5.0 - seed * 1.7 + hNorm * 3.2) * 0.11;
    const ridge3 = Math.sin(angle * 8.0 + seed * 2.3) * 0.05;
    const radialWarp = 1.0 + (ridge1 + ridge2 + ridge3) * (1.0 - hNorm * 0.45);
    x *= radialWarp; z *= radialWarp;
    if (hNorm > 0.05 && hNorm < 0.96) y += Math.sin(angle * 4.0 + seed) * 0.55 * (1.0 - Math.abs(hNorm - 0.5) * 1.4);
    pos.setXYZ(i, x, y, z);
    if (hNorm < 0.34) tmp.copy(cBase).lerp(cMid, hNorm / 0.34);
    else if (hNorm < 0.72) tmp.copy(cMid).lerp(cRock, (hNorm - 0.34) / 0.38);
    else tmp.copy(cRock).lerp(cPeak, (hNorm - 0.72) / 0.28);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.08, flatShading: true }));
  mesh.receiveShadow = true;
  return mesh;
}

function createSuspensionCable(start: THREE.Vector3, end: THREE.Vector3, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, dir.length(), 6), mat);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/** Twin coastal mountains and an audio-reactive, local-video-capable cinema screen. */
export function createMountainCinemaScreen(maxAniso: number, isSoftwareGl: boolean): MountainCinemaHandle {
  const group = new THREE.Group();
  const interactiveMeshes: THREE.Object3D[] = [];
  const leftPeak = createCoastalMountain(13.8, 17.8, 1.2); leftPeak.position.set(-20.2, 7.6, -27.5); group.add(leftPeak);
  const leftShoulder = createCoastalMountain(11.5, 11.4, 3.7, 16, 7); leftShoulder.position.set(-30.5, 4.4, -23.5); group.add(leftShoulder);
  const leftSpur = createCoastalMountain(7.2, 6.2, 5.1, 14, 6); leftSpur.position.set(-14.2, 1.9, -22.2); group.add(leftSpur);
  const rightPeak = createCoastalMountain(14.2, 17.2, 4.4); rightPeak.position.set(20.4, 7.3, -27.5); group.add(rightPeak);
  const rightShoulder = createCoastalMountain(11.2, 11.0, 6.8, 16, 7); rightShoulder.position.set(30.8, 4.2, -23.8); group.add(rightShoulder);
  const rightSpur = createCoastalMountain(7.4, 5.8, 2.5, 14, 6); rightSpur.position.set(14.4, 1.8, -22.4); group.add(rightSpur);

  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xd99b38, emissiveIntensity: 1.4, roughness: 0.2, metalness: 0.4 });
  const leftBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat); leftBeacon.position.set(-20.2, 16.9, -27.5);
  const rightBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), beaconMat); rightBeacon.position.set(20.4, 16.3, -27.5);
  group.add(leftBeacon, rightBeacon);

  const screenGroup = new THREE.Group(); screenGroup.position.set(0, 7.55, -24.6); screenGroup.rotation.x = 0.04;
  const screenW = 16.4, screenH = 9.2;
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x121821, roughness: 0.34, metalness: 0.82 });
  const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.22, metalness: 0.92 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.88 });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(screenW + 1.15, screenH + 1.05, 0.52), bezelMat); housing.position.z = -0.28; screenGroup.add(housing);
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(screenW + 1.45, 0.22, 0.68), brassTrimMat); topRail.position.set(0, screenH * 0.5 + 0.58, -0.18);
  const bottomRail = topRail.clone(); bottomRail.position.set(0, -screenH * 0.5 - 0.58, -0.18); screenGroup.add(topRail, bottomRail);

  const speakerCones: THREE.Mesh[] = [];
  const speakerConeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5a4, emissive: 0x0ea5a4, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.7 });
  [-1, 1].forEach((side) => {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.95, screenH * 0.86, 0.72), bezelMat);
    stack.position.set(side * (screenW * 0.5 + 1.15), 0, -0.12); screenGroup.add(stack);
    for (let s = 0; s < 3; s++) {
      const cone = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), speakerConeMat);
      cone.position.set(side * (screenW * 0.5 + 1.15), (s - 1) * 2.2, 0.26); screenGroup.add(cone); speakerCones.push(cone);
    }
  });
  const ledBarMat = new THREE.MeshStandardMaterial({ color: 0x0ea5a4, emissive: 0x0ea5a4, emissiveIntensity: 1.25, roughness: 0.2, metalness: 0.5 });
  const topLed = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.4, 0.11, 0.14), ledBarMat); topLed.position.set(0, screenH * 0.5 + 0.24, 0.05);
  const bottomLed = topLed.clone(); bottomLed.position.set(0, -screenH * 0.5 - 0.24, 0.05); screenGroup.add(topLed, bottomLed);
  [-1, 1].forEach((side) => {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.8, 10), bezelMat); pylon.position.set(side * 6.2, -screenH * 0.5 - 2.4, -0.2); screenGroup.add(pylon);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.3, 12), brassTrimMat); collar.position.set(side * 6.2, -screenH * 0.5 - 0.72, -0.2); screenGroup.add(collar);
  });

  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 288;
  const ctx = canvas.getContext('2d');
  const canvasTexture = new THREE.CanvasTexture(canvas);
  canvasTexture.colorSpace = THREE.SRGBColorSpace; canvasTexture.anisotropy = Math.min(maxAniso, 8);
  canvasTexture.minFilter = THREE.LinearFilter; canvasTexture.magFilter = THREE.LinearFilter; canvasTexture.generateMipmaps = false;
  const displayMat = new THREE.MeshStandardMaterial({ map: canvasTexture, emissiveMap: canvasTexture, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.15, roughness: 0.22, metalness: 0.08 });
  const displayMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), displayMat); displayMesh.position.z = 0.04; screenGroup.add(displayMesh);
  const hitProxy = new THREE.Mesh(new THREE.PlaneGeometry(screenW + 1.4, screenH + 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  hitProxy.position.z = 0.2; hitProxy.userData = { kind: 'mountain-screen', label: 'Mountain Cinema · Click to open the audio visualizer' };
  screenGroup.add(hitProxy); interactiveMeshes.push(hitProxy); group.add(screenGroup);
  const anchorPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-8.8, 12.1, -24.7), new THREE.Vector3(-17.8, 12.6, -26.4)],
    [new THREE.Vector3(-8.8, 3.1, -24.4), new THREE.Vector3(-15.5, 4.4, -23.8)],
    [new THREE.Vector3(8.8, 12.1, -24.7), new THREE.Vector3(18.0, 12.2, -26.4)],
    [new THREE.Vector3(8.8, 3.1, -24.4), new THREE.Vector3(15.6, 4.2, -23.8)],
  ];
  anchorPairs.forEach(([a, b]) => group.add(createSuspensionCable(a, b, cableMat)));
  const screenGlowLight = new THREE.PointLight(0x0ea5a4, isSoftwareGl ? 0 : 12, 32, 1.6); screenGlowLight.position.set(0, 4.4, -21.5); group.add(screenGlowLight);

  let embeddedActive = false;
  let videoEl: HTMLVideoElement | null = null;
  let videoTexture: THREE.VideoTexture | null = null;
  let videoObjectUrl: string | null = null;
  let canvasAccum = 0;
  const fftBins = new Uint8Array(new ArrayBuffer(128));
  const ledColor = new THREE.Color();
  const activeBgGrad = ctx?.createLinearGradient(0, 0, 0, canvas.height) || null;
  if (activeBgGrad) { activeBgGrad.addColorStop(0, '#06111f'); activeBgGrad.addColorStop(0.56, '#0a2538'); activeBgGrad.addColorStop(1, '#050c14'); }
  const rawBgGrad = ctx?.createLinearGradient(0, 0, 0, canvas.height) || null;
  if (rawBgGrad) { rawBgGrad.addColorStop(0, '#1b0914'); rawBgGrad.addColorStop(0.56, '#2a121f'); rawBgGrad.addColorStop(1, '#050c14'); }
  const standbyBgGrad = ctx?.createLinearGradient(0, 0, 0, canvas.height) || null;
  if (standbyBgGrad) { standbyBgGrad.addColorStop(0, '#07101b'); standbyBgGrad.addColorStop(0.62, '#0c1c2c'); standbyBgGrad.addColorStop(1, '#060a10'); }
  let standbyRendered = false;

  const drawCinemaFrame = (t: number, audio: ReactiveAudioLevels, rawPower: boolean, tuningHz: 432 | 528, trackLabel: string) => {
    if (!ctx || (!embeddedActive && standbyRendered)) return;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = embeddedActive ? (rawPower ? rawBgGrad : activeBgGrad) || '#06111f' : standbyBgGrad || '#07101b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 245, 214, 0.55)';
    for (let s = 0; s < 26; s++) {
      const sx = (s * 97.3) % w, sy = (s * 43.7) % (h * 0.45);
      ctx.globalAlpha = 0.25 + (0.5 + 0.5 * Math.sin(t * 2.1 + s * 1.7)) * 0.55; ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (!embeddedActive) {
      standbyRendered = true;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4), cx = w * 0.5, cy = h * 0.44;
      ctx.fillStyle = 'rgba(14, 165, 164, 0.14)'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.72); ctx.lineTo(w * 0.18, h * 0.44); ctx.lineTo(w * 0.36, h * 0.78); ctx.lineTo(w * 0.64, h * 0.78); ctx.lineTo(w * 0.82, h * 0.42); ctx.lineTo(w, h * 0.7); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(217, 155, 56, 0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 34 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(14, 165, 164, 0.25)'; ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.moveTo(cx - 8, cy - 12); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx - 8, cy + 12); ctx.closePath(); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#0EA5A4'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('FLUID MOTION TV · MOUNTAIN CINEMA', cx, 42);
      ctx.fillStyle = '#F4F7FA'; ctx.font = 'bold 21px sans-serif'; ctx.fillText('Open the coastal audio visualizer', cx, h * 0.72);
      ctx.fillStyle = '#D99B38'; ctx.font = '600 13px monospace'; ctx.fillText('CLICK THE SCREEN TO LAUNCH', cx, h * 0.84);
      ctx.strokeStyle = 'rgba(217, 155, 56, 0.35)'; ctx.lineWidth = 2; ctx.strokeRect(10, 10, w - 20, h - 20); canvasTexture.needsUpdate = true; return;
    }
    const cx = w * 0.5, cy = h * 0.46;
    const energy = audio.playing ? audio.energy : 0.22, bass = audio.playing ? audio.bass : 0.2, mid = audio.playing ? audio.mid : 0.25, high = audio.playing ? audio.high : 0.2;
    const auroraGrad = ctx.createLinearGradient(0, 30, w, h * 0.55);
    auroraGrad.addColorStop(0, rawPower ? 'rgba(220,38,38,0.34)' : 'rgba(14,165,164,0.32)'); auroraGrad.addColorStop(0.5, 'rgba(217,155,56,0.34)'); auroraGrad.addColorStop(1, 'rgba(56,189,248,0.28)');
    ctx.fillStyle = auroraGrad; ctx.beginPath(); ctx.moveTo(0, h * 0.52);
    for (let x = 0; x <= w; x += 24) ctx.lineTo(x, h * 0.34 + Math.sin(x * 0.018 + t * 1.9) * (18 + mid * 24) + Math.cos(x * 0.035 - t * 2.6) * (8 + high * 14));
    ctx.lineTo(w, h * 0.58); ctx.closePath(); ctx.fill();
    for (let ring = 0; ring < 3; ring++) {
      const r = 34 + ring * 24 + bass * (18 + ring * 8) + Math.sin(t * 3 + ring) * 4;
      ctx.strokeStyle = ring === 0 ? 'rgba(253,230,138,0.85)' : ring === 1 ? (rawPower ? 'rgba(244,63,94,0.72)' : 'rgba(14,165,164,0.7)') : 'rgba(217,155,56,0.45)';
      ctx.lineWidth = ring === 0 ? 3 : 2; ctx.beginPath(); ctx.arc(cx, cy - 10, r, 0, Math.PI * 2); ctx.stroke();
    }
    const orbGrad = ctx.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, 42 + bass * 22);
    orbGrad.addColorStop(0, '#FFFBEB'); orbGrad.addColorStop(0.45, rawPower ? '#F43F5E' : '#D99B38'); orbGrad.addColorStop(1, 'rgba(14,165,164,0)');
    ctx.fillStyle = orbGrad; ctx.beginPath(); ctx.arc(cx, cy - 10, 42 + bass * 22, 0, Math.PI * 2); ctx.fill();
    const hasFft = dawnAudioEngine.fillFrequencyData(fftBins), barCount = 32, totalBarW = w - 64, step = totalBarW / barCount, barW = step - 4, baseY = h - 54;
    for (let i = 0; i < barCount; i++) {
      let norm = 0.2;
      if (hasFft) norm = Math.min(1, (fftBins[Math.min(fftBins.length - 1, Math.floor((i / barCount) * 64) + 1)] / 235) * (rawPower ? 1.28 : 1.05));
      else if (audio.playing) {
        const wave = 0.5 + 0.5 * Math.sin(t * 5.2 + i * 0.48), centerBoost = 1 - Math.abs(i / (barCount - 1) - 0.5) * 1.1;
        norm = Math.min(1, (0.18 + wave * 0.45 + bass * 0.42) * (0.65 + centerBoost * 0.55));
      }
      const bh = Math.max(6, norm * 78), bx = 32 + i * step;
      const barGrad = ctx.createLinearGradient(0, baseY - bh, 0, baseY);
      barGrad.addColorStop(0, rawPower ? '#F43F5E' : '#FDE68A'); barGrad.addColorStop(0.55, '#D99B38'); barGrad.addColorStop(1, '#0EA5A4');
      ctx.fillStyle = barGrad; ctx.fillRect(bx, baseY - bh, barW, bh);
    }
    ctx.fillStyle = 'rgba(6,12,20,0.72)'; ctx.fillRect(14, 12, w - 28, 34); ctx.fillRect(14, h - 46, w - 28, 34);
    ctx.textAlign = 'left'; ctx.fillStyle = rawPower ? '#FB7185' : '#0EA5A4'; ctx.font = 'bold 12px monospace'; ctx.fillText(rawPower ? '● RAW POWER · TAURANGANUI' : '● MOUNTAIN CINEMA · WEST COAST NZ', 24, 33);
    ctx.textAlign = 'right'; ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 12px monospace'; ctx.fillText(`${tuningHz} Hz · ${Math.round(energy * 100)}%`, w - 24, 33);
    ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('Fluid Motion TV · Coastal Audio', 24, h - 24);
    ctx.textAlign = 'right'; ctx.fillStyle = '#CBD5E1'; ctx.font = '600 12px monospace'; ctx.fillText(trackLabel.slice(0, 28), w - 24, h - 24);
    ctx.strokeStyle = rawPower ? 'rgba(244,63,94,0.75)' : 'rgba(14,165,164,0.65)'; ctx.lineWidth = 3; ctx.strokeRect(8, 8, w - 16, h - 16); canvasTexture.needsUpdate = true;
  };
  drawCinemaFrame(0, { bass: 0, mid: 0, high: 0, energy: 0, beatPhase: 0, playing: false }, false, 528, 'Audio standby');

  const clearVideo = () => {
    if (videoEl) { videoEl.pause(); videoEl.removeAttribute('src'); videoEl.load(); videoEl = null; }
    videoTexture?.dispose(); videoTexture = null;
    if (videoObjectUrl) { URL.revokeObjectURL(videoObjectUrl); videoObjectUrl = null; }
    displayMat.map = canvasTexture; displayMat.emissiveMap = canvasTexture; displayMat.needsUpdate = true;
  };
  const loadVideoFile = (file: File) => {
    clearVideo();
    const url = URL.createObjectURL(file); videoObjectUrl = url;
    const vid = document.createElement('video'); vid.src = url; vid.loop = true; vid.muted = true; vid.playsInline = true;
    void vid.play().catch(() => {});
    const vTex = new THREE.VideoTexture(vid); vTex.colorSpace = THREE.SRGBColorSpace; vTex.minFilter = THREE.LinearFilter; vTex.magFilter = THREE.LinearFilter;
    videoEl = vid; videoTexture = vTex; embeddedActive = true; displayMat.map = vTex; displayMat.emissiveMap = vTex; displayMat.needsUpdate = true;
  };
  return {
    group, interactiveMeshes,
    setEmbeddedActive: (active: boolean) => {
      embeddedActive = active; standbyRendered = false;
      hitProxy.userData.label = active ? 'Mountain Cinema · Audio visualizer (click to focus)' : 'Mountain Cinema · Click to open the audio visualizer';
      canvasAccum = 1;
    },
    loadVideoFile, clearVideo,
    update: (elapsedSec, delta, audio, rawPower, tuningHz, trackLabel) => {
      beaconMat.emissiveIntensity = 1.15 + Math.sin(elapsedSec * 2.2) * 0.35 + audio.high * 0.9;
      const activeBoost = embeddedActive && audio.playing ? 1.0 : 0.25;
      ledColor.setHex(rawPower ? 0xf43f5e : embeddedActive ? 0x0ea5a4 : 0xd99b38);
      ledBarMat.color.copy(ledColor); ledBarMat.emissive.copy(ledColor); ledBarMat.emissiveIntensity = 0.85 + audio.bass * 2.1 * activeBoost;
      const coneScale = 1.0 + audio.bass * 0.22 * activeBoost;
      speakerCones.forEach((cone) => cone.scale.setScalar(coneScale));
      if (!isSoftwareGl) { screenGlowLight.color.copy(ledColor); screenGlowLight.intensity = embeddedActive ? 10 + audio.energy * 14 : 4; }
      displayMat.emissiveIntensity = embeddedActive ? 1.08 + audio.energy * 0.32 : 0.85;
      if (!videoTexture) {
        canvasAccum += delta;
        const interval = isSoftwareGl ? 1 / 10 : 1 / 24;
        if (canvasAccum >= interval) { canvasAccum = 0; drawCinemaFrame(elapsedSec, audio, rawPower, tuningHz, trackLabel); }
      }
    },
    dispose: () => { clearVideo(); canvasTexture.dispose(); },
  };
}
