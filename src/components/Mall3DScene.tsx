import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  Film,
  Monitor,
  Pause,
  Play,
  Share2,
  Sparkles,
  Square,
  Sun,
  Upload,
  Video,
  Volume2,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import { dawnAudioEngine, DawnEngineState } from '../audio/dawnAudioEngine';
import { Product } from '../types/store';
import { createCoastalSkyDome, createGerstnerOceanMaterial } from '../utils/oceanShader';
import {
  RecordedClip,
  SceneRecorderHandle,
  shareFlowTouchExperience,
  startWebGLVideoRecording,
  triggerBlobDownload,
} from '../utils/sceneRecorder';
import {
  applyStudioEnvironment,
  createBookCoverTexture,
  createCoastalSandTexture,
  createContactShadowTexture,
  createStudioRenderer,
  createTimberDeckTexture,
  createVisibilityGuard,
  detectSoftwareWebGL,
  disposeObject3D,
  scheduleSoftwareAfterDraw,
} from '../utils/threeHelpers';
import { createCoastalXmasDecor } from '../utils/xmasDecor';
import { createMountainCinemaScreen } from '../utils/mountainCinemaScreen';

interface Mall3DSceneProps {
  products: Product[];
  selectedProductId: string | null;
  focusRequestTick?: number;
  onSelectProduct: (product: Product) => void;
  onDiscoverKombucha: () => void;
  locale: 'en' | 'ja';
}

type CameraPresetId =
  | 'overview'
  | 'mountains'
  | 'elves'
  | 'waterpark'
  | 'ebooks'
  | 'kits'
  | 'shoreline';
type LightingMood = 'xmas' | 'golden' | 'noon' | 'dusk';
type SwellLevel = 'calm' | 'west-coast' | 'heavy';

const SWELL_PRESETS: Record<SwellLevel, { scale: number; labelEn: string; labelJa: string }> = {
  calm: { scale: 0.45, labelEn: 'Calm', labelJa: '凪' },
  'west-coast': { scale: 1.0, labelEn: 'West Coast', labelJa: '西海岸' },
  heavy: { scale: 1.6, labelEn: 'Heavy Swell', labelJa: '大うねり' },
};

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number]; labelEn: string; labelJa: string }
> = {
  overview: { pos: [0, 5.2, 15.2], target: [0, 2.3, -2.8], labelEn: 'Promenade', labelJa: '全景' },
  mountains: { pos: [0, 5.9, 5.4], target: [0, 7.2, -24.6], labelEn: 'Mountain Screen', labelJa: '山間スクリーン' },
  elves: { pos: [0.3, 2.35, 5.6], target: [0, 1.35, -0.7], labelEn: 'Elves & Tree', labelJa: 'エルフ' },
  waterpark: { pos: [-5.8, 4.4, 2.6], target: [-10.2, 2.1, -10.4], labelEn: 'Water Park', labelJa: 'ウォーターパーク' },
  ebooks: { pos: [-6.4, 3.2, 7.6], target: [-4.6, 1.5, -0.4], labelEn: 'Ebooks', labelJa: '電子書籍' },
  kits: { pos: [6.4, 3.2, 7.6], target: [4.6, 1.5, -0.4], labelEn: 'Creator Kits', labelJa: 'キット' },
  shoreline: { pos: [9.8, 2.7, 9.2], target: [4.8, 0.8, 4.2], labelEn: 'Shore', labelJa: '黒砂海岸' },
};

const LIGHTING_PRESETS: Record<
  LightingMood,
  {
    skyHex: number;
    zenithHex: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    deepWaterHex: number;
    shallowWaterHex: number;
    labelEn: string;
    labelJa: string;
  }
> = {
  xmas: {
    skyHex: 0x101d32,
    zenithHex: 0x050914,
    fogDensity: 0.014,
    sunColor: 0xffc876,
    sunIntensity: 1.35,
    sunPos: [14, 9, -28],
    hemiSky: 0x5c8ab8,
    hemiGround: 0x18171c,
    deepWaterHex: 0x041426,
    shallowWaterHex: 0x0b5260,
    labelEn: 'Xmas Night',
    labelJa: '聖夜',
  },
  golden: {
    skyHex: 0x1e3244,
    zenithHex: 0x0b1622,
    fogDensity: 0.013,
    sunColor: 0xffd29d,
    sunIntensity: 2.35,
    sunPos: [18, 12, -24],
    hemiSky: 0x8cc2e4,
    hemiGround: 0x262422,
    deepWaterHex: 0x062334,
    shallowWaterHex: 0x0e6e74,
    labelEn: 'Golden',
    labelJa: '夕陽',
  },
  noon: {
    skyHex: 0x254d66,
    zenithHex: 0x0f2b42,
    fogDensity: 0.011,
    sunColor: 0xfff8eb,
    sunIntensity: 2.6,
    sunPos: [8, 24, -12],
    hemiSky: 0xb6e0fa,
    hemiGround: 0x2d3238,
    deepWaterHex: 0x07334d,
    shallowWaterHex: 0x12848c,
    labelEn: 'Noon',
    labelJa: '日中',
  },
  dusk: {
    skyHex: 0x111c2b,
    zenithHex: 0x060b14,
    fogDensity: 0.016,
    sunColor: 0xd99b38,
    sunIntensity: 1.5,
    sunPos: [-16, 7, -26],
    hemiSky: 0x456e94,
    hemiGround: 0x14181f,
    deepWaterHex: 0x041522,
    shallowWaterHex: 0x0b4b54,
    labelEn: 'Dusk',
    labelJa: '黄昏',
  },
};

// Reusable scratch math objects outside render loop (zero GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export const Mall3DScene: React.FC<Mall3DSceneProps> = ({
  products,
  selectedProductId,
  focusRequestTick = 0,
  onSelectProduct,
  onDiscoverKombucha,
  locale,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const mp3InputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [lightingMood, setLightingMood] = useState<LightingMood>('xmas');
  const [swellLevel, setSwellLevel] = useState<SwellLevel>('west-coast');
  const [xmasMode, setXmasMode] = useState(true);
  const [audioState, setAudioState] = useState<DawnEngineState>(() => dawnAudioEngine.getState());
  const [hudCollapsed, setHudCollapsed] = useState(() => window.innerWidth < 720);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Mountain Cinema Screen embed & interactive ask prompt state
  const [mountainScreenActive, setMountainScreenActive] = useState(false);
  const [askMountainPrompt, setAskMountainPrompt] = useState(false);
  const [mountainVideoName, setMountainVideoName] = useState<string | null>(null);

  // Video recording & sharing state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedClip, setRecordedClip] = useState<RecordedClip | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const recorderRef = useRef<SceneRecorderHandle | null>(null);
  const rawPowerRef = useRef<boolean>(audioState.rawPowerMode);
  rawPowerRef.current = audioState.rawPowerMode;
  const audioStateRef = useRef<DawnEngineState>(audioState);
  audioStateRef.current = audioState;
  const mountainActiveRef = useRef<boolean>(mountainScreenActive);
  mountainActiveRef.current = mountainScreenActive;

  const onSelectRef = useRef(onSelectProduct);
  const onKombuchaRef = useRef(onDiscoverKombucha);
  const productsRef = useRef(products);
  onSelectRef.current = onSelectProduct;
  onKombuchaRef.current = onDiscoverKombucha;
  productsRef.current = products;

  useEffect(() => dawnAudioEngine.subscribe(setAudioState), []);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (recordedClip?.url) {
        URL.revokeObjectURL(recordedClip.url);
      }
    };
  }, [recordedClip]);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const sceneApiRef = useRef<{
    moveCameraTo: (pos: [number, number, number], target: [number, number, number]) => void;
    setLighting: (mood: LightingMood) => void;
    setSwell: (level: SwellLevel) => void;
    setXmasVisible: (visible: boolean) => void;
    setMountainScreenActive: (active: boolean) => void;
    loadMountainVideo: (file: File) => void;
    clearMountainVideo: () => void;
    highlightProduct: (id: string | null) => void;
    focusProduct: (id: string) => void;
    getCanvas: () => HTMLCanvasElement;
    captureSnapshot: () => string;
    triggerPartyDrop: () => void;
  } | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setHudCollapsed((v) => !v);
      } else if (e.key === 'k' || e.key === 'K') {
        onKombuchaRef.current();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    sceneApiRef.current?.highlightProduct(selectedProductId);
  }, [selectedProductId]);

  useEffect(() => {
    if (focusRequestTick > 0 && selectedProductId) {
      sceneApiRef.current?.focusProduct(selectedProductId);
    }
  }, [focusRequestTick, selectedProductId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(container.clientWidth, container.clientHeight, isSoftwareGl);
    } catch {
      setWebglError(true);
      return;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialLight = LIGHTING_PRESETS.xmas;
    scene.background = new THREE.Color(initialLight.skyHex);
    scene.fog = new THREE.FogExp2(initialLight.skyHex, initialLight.fogDensity);
    const envTex = applyStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      46,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      220
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 4.5;
    controls.maxDistance = 28;
    controls.target.set(...CAMERA_PRESETS.overview.target);

    const hemiLight = new THREE.HemisphereLight(initialLight.hemiSky, initialLight.hemiGround, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialLight.sunColor, initialLight.sunIntensity);
    sunLight.position.set(...initialLight.sunPos);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.left = -18;
      sunLight.shadow.camera.right = 18;
      sunLight.shadow.camera.top = 18;
      sunLight.shadow.camera.bottom = -18;
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 60;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x0ea5a4, 0.75);
    rimLight.position.set(-14, 7, 12);
    scene.add(rimLight);

    const shadowTex = createContactShadowTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sandTex = createCoastalSandTexture(maxAniso);
    const deckTex = createTimberDeckTexture(maxAniso);

    const skyDome = createCoastalSkyDome();
    skyDome.uniforms.uZenithColor.value.setHex(initialLight.zenithHex);
    skyDome.uniforms.uHorizonColor.value.setHex(initialLight.skyHex);
    skyDome.uniforms.uSunColor.value.setHex(initialLight.sunColor);
    skyDome.uniforms.uSunDir.value.set(...initialLight.sunPos).normalize();
    scene.add(skyDome.mesh);

    const sandGeo = new THREE.PlaneGeometry(180, 140, 48, 36);
    sandGeo.rotateX(-Math.PI / 2);
    const sandPos = sandGeo.attributes.position;
    for (let i = 0; i < sandPos.count; i++) {
      const x = sandPos.getX(i);
      const z = sandPos.getZ(i);
      let y = 0;
      if (z < -6) {
        y = Math.max(-2.7, (z + 6) * 0.14);
      } else if (z > 8) {
        y = Math.sin(x * 0.09) * 0.65 + (z - 8) * 0.08;
      }
      const edgeDist = Math.abs(x);
      if (edgeDist > 16) {
        y += Math.pow((edgeDist - 16) * 0.12, 1.55) * (0.8 + 0.35 * Math.sin(z * 0.15));
      }
      sandPos.setY(i, y);
    }
    sandGeo.computeVertexNormals();
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: sandTex,
      roughness: 0.84,
      metalness: 0.14,
    });
    const sandMesh = new THREE.Mesh(sandGeo, sandMat);
    sandMesh.receiveShadow = true;
    scene.add(sandMesh);

    const wetSandGeo = new THREE.PlaneGeometry(96, 6.2);
    wetSandGeo.rotateX(-Math.PI / 2);
    const wetSandMat = new THREE.MeshPhysicalMaterial({
      color: 0x161d24,
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const wetSandBand = new THREE.Mesh(wetSandGeo, wetSandMat);
    wetSandBand.position.set(0, -0.34, -8.5);
    wetSandBand.rotation.x = 0.135;
    scene.add(wetSandBand);

    const oceanSegX = isSoftwareGl ? 64 : 112;
    const oceanSegZ = isSoftwareGl ? 48 : 84;
    const oceanGeo = new THREE.PlaneGeometry(210, 112, oceanSegX, oceanSegZ);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanHandle = createGerstnerOceanMaterial(isSoftwareGl);
    oceanHandle.uniforms.uDeepColor.value.setHex(initialLight.deepWaterHex);
    oceanHandle.uniforms.uShallowColor.value.setHex(initialLight.shallowWaterHex);
    oceanHandle.uniforms.uSunColor.value.setHex(initialLight.sunColor);
    oceanHandle.uniforms.uSunDir.value.set(...initialLight.sunPos).normalize();

    const oceanMesh = new THREE.Mesh(oceanGeo, oceanHandle.material);
    oceanMesh.position.set(0, -0.58, -56);
    scene.add(oceanMesh);

    const mistCount = 120;
    const mistPositions = new Float32Array(mistCount * 3);
    const mistSeeds = new Float32Array(mistCount);
    for (let i = 0; i < mistCount; i++) {
      mistPositions[i * 3] = ((i * 37.3) % 44) - 22;
      mistPositions[i * 3 + 1] = 0.25 + ((i * 19.1) % 24) * 0.08;
      mistPositions[i * 3 + 2] = -7.5 - ((i * 13.7) % 16);
      mistSeeds[i] = (i * 0.618) % 1.0;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
    mistGeo.setAttribute('aSeed', new THREE.BufferAttribute(mistSeeds, 1));
    const mistUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xcce6ef) },
    };
    const mistMat = new THREE.ShaderMaterial({
      uniforms: mistUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float cycle = fract(aSeed + uTime * 0.08);
          p.x += sin(uTime * 0.35 + aSeed * 12.0) * 1.4;
          p.y += cycle * 1.3;
          p.z += cycle * 2.4;
          vAlpha = sin(cycle * 3.14159) * 0.24;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(24.0 / -mv.z, 2.0, 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float soft = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(uColor, soft * vAlpha);
        }
      `,
    });
    const coastalMist = new THREE.Points(mistGeo, mistMat);
    scene.add(coastalMist);

    const boardwalkGroup = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: deckTex,
      roughness: 0.74,
      metalness: 0.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xa4b2c4,
      roughness: 0.22,
      metalness: 0.88,
    });

    const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.24, 9.2), deckMat);
    deckPlate.position.set(0, 0.12, 0.2);
    deckPlate.receiveShadow = true;
    boardwalkGroup.add(deckPlate);

    const railBeam = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.08, 0.18), trimMat);
    railBeam.position.set(0, 0.28, -4.35);
    boardwalkGroup.add(railBeam);

    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x332b24,
      roughness: 0.65,
      metalness: 0.1,
    });
    const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 4.4, 0.24), ribMat, 7);
    const beamInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.22, 6.2), ribMat, 7);
    postInst.castShadow = !isSoftwareGl;
    beamInst.castShadow = !isSoftwareGl;
    const ribDummy = new THREE.Object3D();
    for (let idx = 0; idx < 7; idx++) {
      const archX = (idx - 3) * 3.1;
      ribDummy.position.set(archX, 2.2, 4.65);
      ribDummy.rotation.set(0, 0, 0);
      ribDummy.updateMatrix();
      postInst.setMatrixAt(idx, ribDummy.matrix);

      ribDummy.position.set(archX, 4.35, 1.8);
      ribDummy.rotation.set(-0.05, 0, 0);
      ribDummy.updateMatrix();
      beamInst.setMatrixAt(idx, ribDummy.matrix);
    }
    postInst.computeBoundingSphere();
    beamInst.computeBoundingSphere();
    boardwalkGroup.add(postInst, beamInst);

    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(19.4, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.22, metalness: 0.92 })
    );
    fascia.position.set(0, 4.48, -1.2);
    boardwalkGroup.add(fascia);
    scene.add(boardwalkGroup);

    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      roughness: 0.9,
      metalness: 0.08,
    });
    const rockPlacements: Array<[number, number, number, number, number, number]> = [
      [-13.5, 0.5, -2.5, 2.4, 1.6, 2.0],
      [-15.2, 0.8, 2.2, 3.1, 2.2, 2.6],
      [13.4, 0.45, -3.0, 2.6, 1.5, 2.2],
      [14.8, 0.85, 2.8, 3.0, 2.1, 2.4],
      [7.4, 0.35, 5.2, 1.5, 0.95, 1.3],
      [8.6, 0.28, 4.7, 1.1, 0.72, 1.0],
    ];
    rockPlacements.forEach(([x, y, z, sx, sy, sz], idx) => {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(x, y, z);
      rock.scale.set(sx, sy, sz);
      rock.rotation.set(idx * 0.4, idx * 1.1, idx * 0.2);
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    });

    const bladeCount = 72;
    const bladeGeo = new THREE.ConeGeometry(0.11, 1.65, 5);
    bladeGeo.translate(0, 0.82, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x2d5a47,
      roughness: 0.72,
      metalness: 0.05,
    });
    const flaxInstanced = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < bladeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cluster = Math.floor(i / 6);
      const bx = side * (11.2 + (cluster % 4) * 1.4) + Math.sin(i * 3.1) * 0.6;
      const bz = -3 + ((cluster * 1.9) % 10) + Math.cos(i * 2.3) * 0.5;
      dummy.position.set(bx, 0.05, bz);
      dummy.rotation.set(
        (Math.sin(i * 1.7) * 0.32),
        (i * 0.9) % (Math.PI * 2),
        (Math.cos(i * 2.1) * 0.32)
      );
      const sc = 0.82 + ((i * 17) % 30) / 100;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      flaxInstanced.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.41 + ((i % 5) - 2) * 0.012, 0.35, 0.24 + (i % 4) * 0.03);
      flaxInstanced.setColorAt(i, tint);
    }
    flaxInstanced.computeBoundingSphere();
    scene.add(flaxInstanced);

    const mallProducts = productsRef.current.filter((p) => p.featuredInMall).slice(0, 6);
    const interactiveMeshes: THREE.Object3D[] = [];
    const pedestalAnimations: Array<{
      id: string;
      artifact: THREE.Object3D;
      ring: THREE.Mesh;
      haloMat: THREE.MeshStandardMaterial;
      baseY: number;
      phase: number;
      worldPos: THREE.Vector3;
    }> = [];

    const plinthBasaltMat = new THREE.MeshStandardMaterial({
      color: 0x1a2029,
      roughness: 0.72,
      metalness: 0.18,
    });
    const titaniumCollarMat = new THREE.MeshStandardMaterial({
      color: 0xb6c2d1,
      roughness: 0.2,
      metalness: 0.92,
    });

    mallProducts.forEach((product, idx) => {
      const pedGroup = new THREE.Group();
      const angle = ((idx - (mallProducts.length - 1) / 2) / 3) * 0.72;
      const radius = 8.4;
      const px = Math.sin(angle) * radius;
      const pz = -Math.cos(angle) * 3.4 + 2.5;
      pedGroup.position.set(px, 0.24, pz);

      const accentColor = new THREE.Color(product.pedestalColor);

      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 2.3),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.02;
      pedGroup.add(shadowPlane);

      const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 0.28, 6), plinthBasaltMat);
      baseMesh.position.y = 0.14;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      pedGroup.add(baseMesh);

      const collarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.12, 24), titaniumCollarMat);
      collarMesh.position.y = 0.34;
      pedGroup.add(collarMesh);

      const columnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.82, 6), plinthBasaltMat);
      columnMesh.position.y = 0.81;
      columnMesh.castShadow = true;
      pedGroup.add(columnMesh);

      const haloMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        metalness: 0.8,
      });
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 24), haloMat);
      plate.position.y = 1.25;
      pedGroup.add(plate);

      const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.022, 12, 48), haloMat);
      holoRing.position.y = 2.05;
      holoRing.rotation.x = Math.PI / 2.6;
      pedGroup.add(holoRing);

      const artifactGroup = new THREE.Group();
      artifactGroup.position.y = 2.08;

      if (product.category === 'ebook') {
        const coverTex = createBookCoverTexture(product.title, product.availability === 'available' ? `$${product.priceUsd} USD` : 'PREVIEW', product.pedestalColor, maxAniso);
        const bookCoverMat = new THREE.MeshStandardMaterial({
          map: coverTex,
          roughness: 0.42,
          metalness: 0.12,
        });
        const pagesMat = new THREE.MeshStandardMaterial({
          color: 0xe6e1d6,
          roughness: 0.85,
          metalness: 0.0,
        });
        const spineMat = new THREE.MeshStandardMaterial({
          color: 0x161d26,
          roughness: 0.5,
          metalness: 0.2,
        });
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.04, 0.14), [
          pagesMat,
          spineMat,
          pagesMat,
          pagesMat,
          bookCoverMat,
          spineMat,
        ]);
        book.castShadow = true;
        artifactGroup.add(book);
      } else {
        const coreCrystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          new THREE.MeshPhysicalMaterial({
            color: accentColor,
            roughness: 0.14,
            metalness: 0.35,
            clearcoat: 1.0,
            transmission: isSoftwareGl ? 0 : 0.45,
            transparent: true,
            opacity: isSoftwareGl ? 0.82 : 0.96,
          })
        );
        artifactGroup.add(coreCrystal);

        const outerCage = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.56, 0),
          new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            roughness: 0.22,
            metalness: 0.9,
            wireframe: true,
          })
        );
        artifactGroup.add(outerCage);
      }

      pedGroup.add(artifactGroup);

      const hitProxy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.9, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.y = 1.45;
      hitProxy.userData = {
        kind: 'product',
        product,
        label: `${product.title} · ${product.availability === 'available' ? `$${product.priceUsd}` : 'Preview'}`,
        focusPos: [px * 1.18, 2.85, pz + 4.4] as [number, number, number],
        focusTarget: [px, 1.85, pz] as [number, number, number],
      };
      pedGroup.add(hitProxy);
      interactiveMeshes.push(hitProxy);

      pedestalAnimations.push({
        id: product.id,
        artifact: artifactGroup,
        ring: holoRing,
        haloMat,
        baseY: 2.08,
        phase: idx * 1.15,
        worldPos: new THREE.Vector3(px, 1.85, pz),
      });

      scene.add(pedGroup);
    });

    const kombuchaGroup = new THREE.Group();
    kombuchaGroup.position.set(6.45, 0.08, 4.95);

    const kPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.26, 0.48),
      new THREE.Vector2(0.11, 0.72),
      new THREE.Vector2(0.1, 0.92),
      new THREE.Vector2(0.12, 0.95),
      new THREE.Vector2(0.08, 0.95),
    ];
    const bottleGeo = new THREE.LatheGeometry(kPoints, 20);
    const amberGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc26a1b,
      emissive: 0x5c2b06,
      emissiveIntensity: 0.4,
      roughness: 0.12,
      metalness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });
    const bottleMesh = new THREE.Mesh(bottleGeo, amberGlassMat);
    bottleMesh.castShadow = true;
    kombuchaGroup.add(bottleMesh);

    const corkMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.068, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: 0x9c7248, roughness: 0.85, metalness: 0.02 })
    );
    corkMesh.position.y = 0.98;
    kombuchaGroup.add(corkMesh);

    const bandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.263, 0.263, 0.24, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe8dfd1, roughness: 0.75, metalness: 0.05 })
    );
    bandMesh.position.y = 0.34;
    kombuchaGroup.add(bandMesh);

    const scobyGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.015, 8, 28),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd99b38,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    scobyGlow.rotation.x = Math.PI / 2;
    scobyGlow.position.y = 0.06;
    kombuchaGroup.add(scobyGlow);

    const kombuchaHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 1.25, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    kombuchaHit.position.y = 0.55;
    kombuchaHit.userData = {
      kind: 'kombucha',
      label: locale === 'ja' ? '秘蔵コンブチャを発見…' : 'Wild Coastal Vessel…',
    };
    kombuchaGroup.add(kombuchaHit);
    interactiveMeshes.push(kombuchaHit);
    scene.add(kombuchaGroup);

    const xmasDecor = createCoastalXmasDecor(isSoftwareGl);
    scene.add(xmasDecor.group);
    scene.add(xmasDecor.waterParkGroup);
    xmasDecor.interactiveMeshes.forEach((m) => interactiveMeshes.push(m));

    const mountainCinema = createMountainCinemaScreen(maxAniso, isSoftwareGl);
    scene.add(mountainCinema.group);
    mountainCinema.interactiveMeshes.forEach((m) => interactiveMeshes.push(m));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let transitionActive = false;
    let targetSwellScale = SWELL_PRESETS['west-coast'].scale;
    let activeSelectedId: string | null = selectedProductId;
    const cancelTransition = () => {
      transitionActive = false;
    };
    controls.addEventListener('start', cancelTransition);

    sceneApiRef.current = {
      moveCameraTo: (pos, target) => {
        _targetPos.set(pos[0], pos[1], pos[2]);
        _targetLook.set(target[0], target[1], target[2]);
        transitionActive = true;
      },
      setLighting: (mood) => {
        const cfg = LIGHTING_PRESETS[mood];
        scene.background = new THREE.Color(cfg.skyHex);
        scene.fog = new THREE.FogExp2(cfg.skyHex, cfg.fogDensity);
        sunLight.color.setHex(cfg.sunColor);
        sunLight.intensity = cfg.sunIntensity;
        sunLight.position.set(...cfg.sunPos);
        hemiLight.color.setHex(cfg.hemiSky);
        hemiLight.groundColor.setHex(cfg.hemiGround);
        skyDome.uniforms.uZenithColor.value.setHex(cfg.zenithHex);
        skyDome.uniforms.uHorizonColor.value.setHex(cfg.skyHex);
        skyDome.uniforms.uSunColor.value.setHex(cfg.sunColor);
        skyDome.uniforms.uSunDir.value.set(...cfg.sunPos).normalize();
        oceanHandle.uniforms.uDeepColor.value.setHex(cfg.deepWaterHex);
        oceanHandle.uniforms.uShallowColor.value.setHex(cfg.shallowWaterHex);
        oceanHandle.uniforms.uSunColor.value.setHex(cfg.sunColor);
        oceanHandle.uniforms.uSunDir.value.set(...cfg.sunPos).normalize();
      },
      setSwell: (level) => {
        targetSwellScale = SWELL_PRESETS[level].scale;
      },
      setXmasVisible: (visible) => {
        xmasDecor.setVisible(visible);
      },
      setMountainScreenActive: (active) => {
        mountainCinema.setEmbeddedActive(active);
      },
      loadMountainVideo: (file) => {
        mountainCinema.loadVideoFile(file);
      },
      clearMountainVideo: () => {
        mountainCinema.clearVideo();
      },
      highlightProduct: (id) => {
        activeSelectedId = id;
        pedestalAnimations.forEach((p) => {
          p.haloMat.emissiveIntensity = p.id === id ? 1.5 : 0.65;
        });
      },
      focusProduct: (id) => {
        const found = pedestalAnimations.find((p) => p.id === id);
        if (found) {
          _targetPos.set(found.worldPos.x * 1.18, 2.85, found.worldPos.z + 4.4);
          _targetLook.set(found.worldPos.x, 1.85, found.worldPos.z);
          transitionActive = true;
        }
      },
      getCanvas: () => renderer.domElement,
      captureSnapshot: () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      triggerPartyDrop: () => {
        xmasDecor.triggerPartyDrop();
      },
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastMoveTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 7) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData;
        if (data.kind === 'product' && data.product) {
          onSelectRef.current(data.product as Product);
          sceneApiRef.current?.moveCameraTo(data.focusPos, data.focusTarget);
          document.getElementById('product-detail')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (data.kind === 'kombucha') {
          onKombuchaRef.current();
        } else if (data.kind === 'elf' && typeof data.elfIndex === 'number') {
          xmasDecor.triggerElfJump(data.elfIndex);
          dawnAudioEngine.triggerElfChime(data.elfIndex);
        } else if (data.kind === 'waterpark') {
          document.getElementById('wave-lab')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          flashNotice('Water Park is an in-browser experience. No real-world entry pass is being sold.');
        } else if (data.kind === 'mountain-screen') {
          if (!mountainActiveRef.current) {
            mountainCinema.setEmbeddedActive(true);
            setMountainScreenActive(true);
            setAskMountainPrompt(false);
          }
          setActivePreset('mountains');
          const mp = CAMERA_PRESETS.mountains;
          sceneApiRef.current?.moveCameraTo(mp.pos, mp.target);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 55) return;
      lastMoveTime = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredLabel(String(hits[0].object.userData.label || ''));
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredLabel(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let isVisible = true;
    let elapsedSim = 0;

    const scheduleNext = () => {
      if (disposed || !isVisible) return;
      if (isSoftwareGl) {
        scheduleSoftwareAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed || !isVisible) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      elapsedSim += delta;

      const audioLevels = dawnAudioEngine.sampleReactiveLevels(elapsedSim);
      const isRawPower = rawPowerRef.current;
      const powerMul = isRawPower ? 1.38 : 1.0;

      const targetFov = isRawPower ? 49 + audioLevels.bass * 2.4 : 46;
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4.0, delta);
        camera.updateProjectionMatrix();
      }

      oceanHandle.uniforms.uTime.value = elapsedSim;
      oceanHandle.uniforms.uSwellScale.value = THREE.MathUtils.damp(
        oceanHandle.uniforms.uSwellScale.value,
        targetSwellScale * (isRawPower ? 1.25 : 1.0) +
          (audioLevels.playing ? audioLevels.bass * 0.22 * powerMul : 0),
        3.2,
        delta
      );
      mistUniforms.uTime.value = elapsedSim;

      xmasDecor.update(elapsedSim, delta, audioLevels, isRawPower);

      const curAudio = audioStateRef.current;
      mountainCinema.update(
        elapsedSim,
        delta,
        audioLevels,
        isRawPower,
        curAudio.tuningHz,
        curAudio.loadedMp3Name || (curAudio.usingProceduralFallback ? 'Procedural harmonic ambience' : 'dawn1music.mp3')
      );

      rimLight.intensity =
        0.78 + (audioLevels.playing ? (audioLevels.mid * 1.55 + audioLevels.high * 0.7) * powerMul : 0.12);

      for (let i = 0; i < pedestalAnimations.length; i++) {
        const p = pedestalAnimations[i];
        const band = i % 3 === 0 ? audioLevels.bass : i % 3 === 1 ? audioLevels.mid : audioLevels.high;
        const bounceLift = audioLevels.playing ? band * 0.16 * powerMul : 0;
        p.artifact.position.y = p.baseY + Math.sin(elapsedSim * 1.6 + p.phase) * 0.09 + bounceLift;
        const artScale = 1 + (audioLevels.playing ? band * 0.08 * powerMul : 0);
        p.artifact.scale.setScalar(artScale);
        p.artifact.rotation.y = elapsedSim * (isRawPower ? 0.8 : 0.45) + p.phase;
        p.ring.rotation.z =
          elapsedSim * (0.55 + (audioLevels.playing ? audioLevels.energy * 1.15 * powerMul : 0)) + p.phase;
        const baseGlow = p.id === activeSelectedId ? 1.45 : 0.65;
        p.haloMat.emissiveIntensity = baseGlow + (audioLevels.playing ? band * 1.8 * powerMul : 0);
      }

      scobyGlow.rotation.z = elapsedSim * (isRawPower ? 1.5 : 0.8);

      if (transitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.8, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.8, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.8, delta);
        if (camera.position.distanceTo(_targetPos) < 0.08) {
          transitionActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      scheduleNext();
    };

    const stopVisibilityGuard = createVisibilityGuard(container, (visible) => {
      const wasVisible = isVisible;
      isVisible = visible;
      if (visible && !wasVisible && !disposed) {
        clock.getDelta();
        tick();
      } else if (!visible) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
      }
    });

    tick();

    return () => {
      disposed = true;
      stopVisibilityGuard();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      mountainCinema.dispose();
      disposeObject3D(scene);
      envTex.dispose();
      shadowTex.dispose();
      sandTex.dispose();
      deckTex.dispose();
      renderer.dispose();
    };
  }, []);

  const handleCameraPreset = (id: CameraPresetId) => {
    setActivePreset(id);
    const preset = CAMERA_PRESETS[id];
    sceneApiRef.current?.moveCameraTo(preset.pos, preset.target);
  };

  const handleLightingChange = (mood: LightingMood) => {
    setLightingMood(mood);
    sceneApiRef.current?.setLighting(mood);
  };

  const handleSwellChange = (level: SwellLevel) => {
    setSwellLevel(level);
    sceneApiRef.current?.setSwell(level);
  };

  const handleToggleXmas = () => {
    const next = !xmasMode;
    setXmasMode(next);
    sceneApiRef.current?.setXmasVisible(next);
    if (next) {
      handleLightingChange('xmas');
    } else if (lightingMood === 'xmas') {
      handleLightingChange('golden');
    }
  };

  const handleLocalMp3Upload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      dawnAudioEngine.loadLocalMp3File(file);
    }
    e.target.value = '';
  };

  const handleEnableMountainScreen = (focusCamera = true) => {
    setMountainScreenActive(true);
    setAskMountainPrompt(false);
    sceneApiRef.current?.setMountainScreenActive(true);
    dawnAudioEngine.play();
    if (focusCamera) {
      handleCameraPreset('mountains');
    }
    flashNotice(
      locale === 'ja'
        ? '山間シネマスクリーンでオーディオを再生中'
        : 'Audio now playing on the Mountain Cinema Screen'
    );
  };

  const handleToggleMountainScreen = () => {
    const next = !mountainScreenActive;
    setMountainScreenActive(next);
    setAskMountainPrompt(false);
    sceneApiRef.current?.setMountainScreenActive(next);
    if (next) {
      handleCameraPreset('mountains');
      flashNotice(
        locale === 'ja'
          ? '山間スクリーンを起動しました'
          : 'Mountain Cinema Screen live between the peaks'
      );
    } else {
      sceneApiRef.current?.clearMountainVideo();
      setMountainVideoName(null);
      flashNotice(locale === 'ja' ? '山間スクリーンを待機状態にしました' : 'Mountain Screen set to standby');
    }
  };

  const handleMountainVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMountainScreenActive(true);
      setAskMountainPrompt(false);
      setMountainVideoName(file.name);
      sceneApiRef.current?.loadMountainVideo(file);
      handleCameraPreset('mountains');
      flashNotice(
        locale === 'ja'
          ? `山間スクリーンで動画を再生中: ${file.name}`
          : `Projecting ${file.name} between the mountains`
      );
    }
    e.target.value = '';
  };

  const handleToggleRawPower = () => {
    const next = !audioState.rawPowerMode;
    dawnAudioEngine.setRawPowerMode(next);
    if (next) {
      handleSwellChange('heavy');
      flashNotice(
        locale === 'ja'
          ? 'WebGL Raw Power ブースト起動'
          : 'WebGL Raw Power Boost · audio-reactive motion enabled'
      );
    } else {
      handleSwellChange('west-coast');
    }
  };

  const handleToggleRecordVideo = async () => {
    if (isRecording && recorderRef.current) {
      const clip = await recorderRef.current.stop();
      recorderRef.current = null;
      setIsRecording(false);
      if (clip) {
        if (recordedClip?.url) URL.revokeObjectURL(recordedClip.url);
        setRecordedClip(clip);
        flashNotice(
          locale === 'ja'
            ? `動画録画完了 (${clip.durationSec}秒) — 保存または共有できます`
            : `Video recorded (${clip.durationSec}s) — ready to download or share`
        );
      }
      return;
    }

    const canvas = sceneApiRef.current?.getCanvas();
    if (!canvas) return;
    if (!audioState.playing || audioState.awaitingUnlock) {
      dawnAudioEngine.play();
    }
    const audioStream = dawnAudioEngine.getAudioStream();
    const handle = startWebGLVideoRecording(canvas, audioStream);
    if (!handle) {
      flashNotice(
        locale === 'ja'
          ? 'このブラウザでは動画録画に対応していません（PNG撮影をご利用ください）'
          : 'Video recording unavailable in this browser — use Snapshot PNG instead'
      );
      return;
    }
    recorderRef.current = handle;
    setRecordSeconds(0);
    setIsRecording(true);
  };

  const handleSnapshot = () => {
    const dataUrl = sceneApiRef.current?.captureSnapshot();
    if (!dataUrl) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerBlobDownload(dataUrl, `flowtouch-3d-tauranganui-${stamp}.png`);
    flashNotice(locale === 'ja' ? '3Dスナップショットを保存しました' : '3D snapshot PNG saved');
  };

  const handleShare = async () => {
    const outcome = await shareFlowTouchExperience(recordedClip, locale);
    if (outcome === 'shared') {
      flashNotice(locale === 'ja' ? '共有シートを開きました' : 'Shared FlowTouch 3D experience');
    } else if (outcome === 'downloaded') {
      flashNotice(locale === 'ja' ? '録画動画を保存しました' : 'Video downloaded for sharing');
    } else {
      flashNotice(locale === 'ja' ? '共有リンクをコピーしました' : 'Share link copied to clipboard');
    }
  };

  const formattedRecordTime = `${String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:${String(
    recordSeconds % 60
  ).padStart(2, '0')}`;

  if (webglError) {
    return (
      <div className="scene-fallback" role="status">
        <Compass aria-hidden="true" />
        <p className="scene-fallback-title">The beachfront is resting. The store is still open.</p>
        <p>WebGL is unavailable or the graphics context was interrupted. Use the complete catalog and Wave Pool Lab below; buying does not require 3D.</p>
        <a href="#catalog">Open the accessible catalog</a>
      </div>
    );
  }

  return (
    <div className="mall-scene">
      <div ref={mountRef} className="h-full w-full" />

      <input
        ref={mp3InputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/*"
        onChange={handleLocalMp3Upload}
        className="hidden"
        aria-label="Load a local MP3 file"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/*"
        onChange={handleMountainVideoUpload}
        className="hidden"
        aria-label="Project local video onto the Mountain Cinema Screen"
      />

      <div className="scene-caption">
        <span className="scene-caption-title">
          {audioState.rawPowerMode
            ? 'WebGL Raw Power · audio reactive'
            : xmasMode
            ? 'Tauranganui Coastal Xmas & Dancing Elves 3D'
            : 'FlowTouch 3D Beachfront'}
        </span>
        <span aria-hidden="true" className="text-slate-500">·</span>
        <span className="scene-caption-status">
          {statusNotice ||
            hoveredLabel ||
            (isRecording
              ? `REC ${formattedRecordTime} · WebGL + audio`
              : audioState.playing
              ? audioState.usingProceduralFallback
                ? `Procedural harmonic ambience · ${audioState.tuningHz} Hz`
                : `${audioState.loadedMp3Name || 'Dawn audio'} · ${audioState.tuningHz} Hz`
              : 'Drag to orbit · Select a pedestal · Press H for controls')}
        </span>
      </div>

      {audioState.awaitingUnlock && !askMountainPrompt && (
        <button
          type="button"
          onClick={() => dawnAudioEngine.play()}
          className="scene-unlock"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Enable audio</span>
        </button>
      )}

      <div className="scene-dock">
        {askMountainPrompt && !mountainScreenActive && (
          <div className="mountain-prompt">
            <div className="flex items-center gap-2 text-xs text-slate-100">
              <Monitor className="w-4 h-4 text-[#0EA5A4] shrink-0" />
              <span className="font-semibold">Open the Mountain Cinema?</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => handleEnableMountainScreen(true)} className="scene-button scene-button-primary">
                <Play className="w-3.5 h-3.5" />
                <span>Open screen</span>
              </button>
              <button type="button" onClick={() => videoInputRef.current?.click()} className="scene-button scene-button-gold">
                <Film className="w-3.5 h-3.5" />
                <span>Load Video</span>
              </button>
              <button type="button" onClick={() => setAskMountainPrompt(false)} aria-label="Dismiss mountain screen prompt" className="scene-button">
                <X className="w-3.5 h-3.5" />
                <span>Not Now</span>
              </button>
            </div>
          </div>
        )}

        <div className="scene-dock-tools">
          <button type="button" onClick={() => setHudCollapsed((v) => !v)} className="scene-button" aria-expanded={!hudCollapsed}>
            {hudCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{hudCollapsed ? 'Show Controls' : 'Hide Controls (H)'}</span>
          </button>

          {recordedClip && !isRecording && (
            <div className="recorded-clip">
              <span>{recordedClip.durationSec}s Clip</span>
              <button type="button" onClick={() => triggerBlobDownload(recordedClip.url, recordedClip.fileName)}>
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button>
              <button type="button" onClick={handleShare}>
                <Share2 className="w-3 h-3" />
                <span>Share Clip</span>
              </button>
            </div>
          )}
        </div>

        {!hudCollapsed && (
          <div className="scene-controls">
            <div className="scene-control-group">
              <button type="button" onClick={() => dawnAudioEngine.toggle()} className={`scene-button ${audioState.playing && !audioState.awaitingUnlock ? 'scene-button-gold-active' : 'scene-button-primary'}`}>
                {audioState.playing && !audioState.awaitingUnlock ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{audioState.playing && !audioState.awaitingUnlock ? 'Audio Playing' : 'Play Audio'}</span>
              </button>

              <button type="button" onClick={handleToggleRawPower} title="Boost ocean and decorative motion" className={`scene-button ${audioState.rawPowerMode ? 'scene-button-danger' : ''}`}>
                <Zap className="w-3.5 h-3.5" />
                <span>Raw Power</span>
              </button>

              <button type="button" onClick={() => mp3InputRef.current?.click()} title="Load a local MP3" className="scene-button">
                <Upload className="w-3 h-3 text-[#D99B38]" />
                <span>{audioState.loadedMp3Name ? 'MP3 loaded' : 'Local MP3'}</span>
              </button>

              <button type="button" onClick={handleToggleMountainScreen} title="Toggle the Mountain Cinema" className={`scene-button ${mountainScreenActive ? 'scene-button-primary' : ''}`}>
                <Monitor className="w-3.5 h-3.5" />
                <span>{mountainVideoName ? 'Mountain Video' : 'Mountain Screen'}</span>
              </button>
            </div>

            <div className="scene-control-group">
              <button type="button" onClick={handleToggleRecordVideo} className={`scene-button ${isRecording ? 'scene-button-danger' : ''}`}>
                {isRecording ? <Square className="w-3 h-3 fill-current" /> : <Video className="w-3.5 h-3.5 text-[#F43F5E]" />}
                <span>{isRecording ? `Stop ${formattedRecordTime}` : 'Record Video'}</span>
              </button>

              <button type="button" onClick={handleSnapshot} title="Save 3D scene PNG snapshot" className="scene-button">
                <Camera className="w-3.5 h-3.5 text-[#0EA5A4]" />
                <span>Snap</span>
              </button>

              <button type="button" onClick={handleShare} title="Share FlowTouch 3D Mall or recorded video" className="scene-button">
                <Share2 className="w-3.5 h-3.5 text-[#D99B38]" />
                <span>Share</span>
              </button>
            </div>

            <div className="scene-control-group">
              <button type="button" onClick={handleToggleXmas} className={`scene-button ${xmasMode ? 'scene-button-danger' : ''}`} aria-pressed={xmasMode}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Xmas Elves</span>
              </button>
              {xmasMode && (
                <button type="button" onClick={() => { dawnAudioEngine.triggerBeatDrop(); sceneApiRef.current?.triggerPartyDrop(); flashNotice('Beat Drop! All 5 Elves Cheer & Spin'); }} className="scene-button scene-button-gold">
                  <span>Beat Drop</span>
                </button>
              )}
            </div>

            <div className="scene-control-group scene-camera-group" aria-label="Camera views">
              {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => {
                const preset = CAMERA_PRESETS[id];
                const active = activePreset === id;
                return (
                  <button key={id} type="button" onClick={() => handleCameraPreset(id)} className={`scene-button ${active ? 'scene-button-primary' : ''}`} aria-pressed={active}>
                    {preset.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="scene-control-group" aria-label="Lighting moods">
              <Sun className="w-3.5 h-3.5 text-[#D99B38] mx-0.5 shrink-0" />
              {(Object.keys(LIGHTING_PRESETS) as LightingMood[]).map((mood) => {
                const cfg = LIGHTING_PRESETS[mood];
                const active = lightingMood === mood;
                return (
                  <button key={mood} type="button" onClick={() => handleLightingChange(mood)} className={`scene-button ${active ? 'scene-button-gold-active' : ''}`} aria-pressed={active}>
                    {cfg.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="scene-control-group" aria-label="Ocean swell">
              <Waves className="w-3.5 h-3.5 text-[#0EA5A4] mx-0.5 shrink-0" />
              {(Object.keys(SWELL_PRESETS) as SwellLevel[]).map((lvl) => {
                const cfg = SWELL_PRESETS[lvl];
                const active = swellLevel === lvl;
                return (
                  <button key={lvl} type="button" onClick={() => handleSwellChange(lvl)} className={`scene-button ${active ? 'scene-button-active' : ''}`} aria-pressed={active}>
                    {cfg.labelEn}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
