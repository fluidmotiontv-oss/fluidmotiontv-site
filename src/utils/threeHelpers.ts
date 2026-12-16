import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function createStudioRenderer(width: number, height: number, isSoftwareGl: boolean): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance', alpha: false });
  renderer.setSize(Math.max(1, width), Math.max(1, height));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function createVisibilityGuard(element: HTMLElement, onVisibilityChange: (visible: boolean) => void): () => void {
  let inViewport = true;
  let tabVisible = typeof document !== 'undefined' ? !document.hidden : true;
  const emit = () => onVisibilityChange(inViewport && tabVisible);
  const observer = typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver((entries) => { inViewport = entries[0]?.isIntersecting ?? true; emit(); }, { threshold: 0.02 })
    : null;
  observer?.observe(element);
  const onVis = () => { tabVisible = !document.hidden; emit(); };
  document.addEventListener('visibilitychange', onVis);
  return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
}

export function createCoastalSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1f252c';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const ripple = Math.sin(y * 0.24) * 8;
      ctx.fillStyle = `rgba(255,255,255,${0.02 + Math.max(0, ripple) * 0.004})`;
      ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 2400; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const bright = i % 7 === 0 ? 95 : 22 + (i % 24);
      ctx.fillStyle = `rgb(${bright},${bright + 4},${bright + 9})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

export function createTimberDeckTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4c3b2d';
    ctx.fillRect(0, 0, 256, 256);
    const planks = 8;
    const plankH = 256 / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * plankH;
      const shade = (p % 3 - 1) * 7;
      ctx.fillStyle = `rgb(${76 + shade}, ${59 + shade}, ${45 + shade})`;
      ctx.fillRect(0, y0 + 2, 256, plankH - 3);
      ctx.fillStyle = 'rgba(12, 10, 8, 0.55)';
      ctx.fillRect(0, y0, 256, 2);
      ctx.strokeStyle = 'rgba(255,235,210,0.05)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        ctx.beginPath();
        ctx.moveTo(0, y0 + 5 + g * 6);
        ctx.bezierCurveTo(85, y0 + 3 + g * 6, 170, y0 + 8 + g * 6, 256, y0 + 5 + g * 6);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  return tex;
}

export function applyStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

export function scheduleSoftwareAfterDraw(renderer: THREE.WebGLRenderer, onReady: () => void, setTimerId: (id: number) => void): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) setTimerId(window.setTimeout(poll, 6));
      else {
        if (sync) gl.deleteSync(sync);
        setTimerId(window.setTimeout(onReady, 80));
      }
    };
    setTimerId(window.setTimeout(poll, 6));
  } else setTimerId(window.setTimeout(onReady, 85));
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBookCoverTexture(title: string, subtitle: string, accentHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#141B24';
    ctx.fillRect(0, 0, 512, 680);
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 680; i += 8) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 440, 608);
    ctx.save();
    ctx.translate(256, 360);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    for (let r = 24; r <= 120; r += 24) {
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 1.65); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#F4F7FA';
    ctx.font = '600 34px sans-serif';
    ctx.textAlign = 'center';
    const words = title.split(' ');
    let line = '';
    let y = 132;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 380) {
        ctx.fillText(line, 256, y); line = w; y += 42;
      } else line = test;
    }
    if (line) ctx.fillText(line, 256, y);
    ctx.fillStyle = accentHex;
    ctx.font = '500 18px monospace';
    ctx.fillText(subtitle.slice(0, 34), 256, 560);
    ctx.fillStyle = 'rgba(244,247,250,0.65)';
    ctx.font = '500 15px sans-serif';
    ctx.fillText('FLUID MOTION TV · TAURANGANUI', 256, 605);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose(); std.emissiveMap?.dispose(); std.alphaMap?.dispose(); std.aoMap?.dispose();
        std.envMap?.dispose(); std.normalMap?.dispose(); std.roughnessMap?.dispose(); std.metalnessMap?.dispose();
        m.dispose();
      });
    }
  });
}
