import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Download, FlaskConical, Waves } from 'lucide-react';
import { buildEnquiryUrl } from '../data/catalog';

type Mode = 'plunger' | 'hydrofoil' | 'bioring' | 'owc';
const MODES: Record<Mode, { name: string; short: string; description: string; efficiency: number; turnover: number; }> = {
  plunger: { name: 'Pneumatic Caisson Reef', short: 'Plunger Reef', description: 'Timed pneumatic pulses travel over a modular reef profile.', efficiency: 0.72, turnover: 1 },
  hydrofoil: { name: 'Submerged Hydrofoil Lagoon', short: 'Hydrofoil Lagoon', description: 'A moving submerged wing lifts a continuous peeling wave.', efficiency: 0.48, turnover: 1.15 },
  bioring: { name: 'Harmonic Aquaponic Wave Ring', short: 'Aquaponic Ring', description: 'An annular wave canal surrounds a planted inner island.', efficiency: 0.56, turnover: 1.45 },
  owc: { name: 'Oscillating Water Column Flume', short: 'OWC Energy Flume', description: 'Wave crests compress air inside a conceptual turbine chamber.', efficiency: 0.42, turnover: 0.9 },
};

function LabScene({ mode, height, period, depth, surgeKey }: { mode: Mode; height: number; period: number; depth: number; surgeKey: number }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode); modeRef.current = mode;
  const paramsRef = useRef({ height, period, depth }); paramsRef.current = { height, period, depth };
  const surgeRef = useRef(0);
  useEffect(() => { surgeRef.current = 1; }, [surgeKey]);
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Interactive three-dimensional wave-pool model');
    renderer.domElement.style.touchAction = 'none';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07131a);
    scene.fog = new THREE.FogExp2(0x07131a, 0.017);
    const camera = new THREE.PerspectiveCamera(50, mount.clientWidth / mount.clientHeight, 0.1, 180);
    scene.add(new THREE.HemisphereLight(0xc8e7ed, 0x17211d, 1.35));
    const sun = new THREE.DirectionalLight(0xfde9bc, 2.1); sun.position.set(14, 22, 10); scene.add(sun);
    const aquaGlow = new THREE.PointLight(0x38bdf8, 18, 48); aquaGlow.position.set(0, 6, 0); scene.add(aquaGlow);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x26363a, roughness: 0.65, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, emissive: 0x704515, emissiveIntensity: 0.4, metalness: 0.85, roughness: 0.2 });
    const bioMat = new THREE.MeshStandardMaterial({ color: 0x1f7254, roughness: 0.65 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.6, 16), wallMat); floor.position.y = -1.8; scene.add(floor);
    const back = new THREE.Mesh(new THREE.BoxGeometry(24.4, 2.4, 0.5), wallMat); back.position.set(0, -0.7, -8.1);
    const front = new THREE.Mesh(new THREE.BoxGeometry(24.4, 1.4, 0.45), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2 })); front.position.set(0, -1.1, 8.1);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 16.4), wallMat); left.position.set(-12.1, -0.6, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 16.4), wallMat); right.position.set(12.1, -0.7, 0);
    scene.add(back, front, left, right);

    const reef = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const h = 0.35 + i * 0.16;
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 11.5 - i * 1.1), new THREE.MeshStandardMaterial({ color: 0x526368, roughness: 0.9 }));
      block.position.set(-3.5 + i * 2.1, -1.5 + h / 2, -0.6); reef.add(block);
    }
    scene.add(reef);
    const plunger = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 14.2), goldMat); plunger.position.set(-10.6, 0.3, 0); scene.add(plunger);
    const foil = new THREE.Group();
    const foilWing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 6.2), new THREE.MeshStandardMaterial({ color: 0x14b8a6, metalness: 0.7, roughness: 0.25 }));
    const foilStrut = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.35), goldMat); foilStrut.position.y = 1.1; foil.add(foilWing, foilStrut); foil.position.y = -0.6; scene.add(foil);
    const island = new THREE.Group();
    const islandBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 1.7, 24), wallMat); islandBase.position.y = -0.35;
    const garden = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3, 0.3, 24), bioMat); garden.position.y = 0.62;
    const islandRing = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.08, 10, 48), goldMat); islandRing.rotation.x = Math.PI / 2; islandRing.position.y = 0.55;
    island.add(islandBase, garden, islandRing); scene.add(island);
    const chamber = new THREE.Group();
    const chamberBox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 6.2), wallMat); chamberBox.position.set(10.6, 0.4, 0);
    const rotor = new THREE.Group(); rotor.position.set(10.6, 2.45, 0);
    rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 14), goldMat));
    for (let i = 0; i < 6; i++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.26), bioMat); blade.rotation.y = i / 6 * Math.PI; rotor.add(blade); }
    chamber.add(chamberBox, rotor); scene.add(chamber);

    const waterGeo = new THREE.PlaneGeometry(23.4, 15.4, 64, 40); waterGeo.rotateX(-Math.PI / 2);
    const waterPos = waterGeo.attributes.position;
    const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0x0e8299, emissive: 0x064e54, emissiveIntensity: 0.35, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    const wire = new THREE.Mesh(waterGeo, new THREE.MeshBasicMaterial({ color: 0x8ed9df, wireframe: true, transparent: true, opacity: 0.18 })); scene.add(water, wire);
    const craft = new THREE.Group();
    craft.add(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.68), goldMat));
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 4), bioMat); fin.position.set(-0.4, -0.14, 0); fin.rotation.x = Math.PI; craft.add(fin); scene.add(craft);

    let yaw = 0.65, pitch = 0.48, radius = 23.5, dragging = false, lastX = 0, lastY = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; lastY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      yaw -= (e.clientX - lastX) * 0.006; pitch = Math.max(0.22, Math.min(1.15, pitch + (e.clientY - lastY) * 0.004)); lastX = e.clientX; lastY = e.clientY;
    };
    const up = () => { dragging = false; };
    const wheel = (e: WheelEvent) => { radius = Math.max(13, Math.min(34, radius + e.deltaY * 0.015)); };
    renderer.domElement.addEventListener('pointerdown', down); renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up); renderer.domElement.addEventListener('pointercancel', up); renderer.domElement.addEventListener('wheel', wheel, { passive: true });
    const resize = () => {
      const w = Math.max(1, mount.clientWidth), h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
    };
    window.addEventListener('resize', resize);
    let frame = 0, disposed = false;
    const clock = new THREE.Clock();
    const sampleWave = (x: number, z: number, t: number) => {
      const p = paramsRef.current, amp = p.height * 0.42 * (1 + surgeRef.current * 0.45), speed = 11 / Math.max(4, p.period);
      if (modeRef.current === 'bioring') {
        const angle = Math.atan2(z, x), rad = Math.hypot(x, z), mask = Math.max(0, Math.min(1, (rad - 3.6) / 2.2));
        return (Math.sin(angle * 3 - t * speed * 2.1) * amp + Math.cos(rad * 0.8 - t * speed * 1.4) * amp * 0.35) * mask;
      }
      if (modeRef.current === 'hydrofoil') {
        const dist = x - Math.sin(t * speed * 0.85) * 8.5;
        return Math.exp(-Math.pow(dist * 0.35, 2)) * amp * 1.45 * Math.cos(dist * 0.9 - Math.abs(z) * 0.25) + Math.sin(x * 0.45 - t * speed * 1.8) * amp * 0.25;
      }
      const shoal = 1 + Math.max(0, (x + 6) / 22) * (0.45 / Math.max(0.8, p.depth));
      const phase = x * 0.52 - t * speed * 2.4 + Math.abs(z) * (modeRef.current === 'plunger' ? 0.16 : 0.03);
      return Math.sin(phase) * amp * shoal + Math.sin(phase * 2) * amp * 0.22 * shoal;
    };
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
      surgeRef.current = Math.max(0, surgeRef.current - dt * 0.55);
      if (!dragging) yaw += dt * 0.08;
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * radius, Math.sin(pitch) * radius + 1.5, Math.cos(yaw) * Math.cos(pitch) * radius); camera.lookAt(0, 0.2, 0);
      const currentMode = modeRef.current;
      plunger.visible = currentMode === 'plunger'; foil.visible = currentMode === 'hydrofoil'; island.visible = currentMode === 'bioring'; chamber.visible = currentMode === 'owc'; reef.visible = currentMode !== 'bioring';
      for (let i = 0; i < waterPos.count; i++) waterPos.setY(i, sampleWave(waterPos.getX(i), waterPos.getZ(i), t));
      waterPos.needsUpdate = true; waterGeo.computeVertexNormals();
      const speed = 11 / Math.max(4, paramsRef.current.period);
      plunger.position.y = 0.2 + Math.sin(t * speed * 2.4) * paramsRef.current.height * 0.42;
      foil.position.x = Math.sin(t * speed * 0.85) * 8.5; foil.rotation.z = Math.cos(t * speed * 0.85) * 0.18; rotor.rotation.y += dt * (4.5 + paramsRef.current.height * 3.5 + surgeRef.current * 6);
      const cx = currentMode === 'bioring' ? Math.cos(t * 0.7) * 6.4 : 2.2 + Math.sin(t * 0.6) * 2;
      const cz = currentMode === 'bioring' ? Math.sin(t * 0.7) * 5.2 : Math.cos(t * 0.5) * 2.4;
      craft.position.set(cx, sampleWave(cx, cz, t) + 0.18, cz);
      craft.rotation.z = (sampleWave(cx + 0.5, cz, t) - sampleWave(cx - 0.5, cz, t)) * 0.55;
      craft.rotation.x = (sampleWave(cx, cz + 0.5, t) - sampleWave(cx, cz - 0.5, t)) * 0.45;
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      disposed = true; cancelAnimationFrame(frame); window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('pointerdown', down); renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up); renderer.domElement.removeEventListener('pointercancel', up); renderer.domElement.removeEventListener('wheel', wheel);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
      });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={mountRef} className="wave-lab-canvas" />;
}

export function WavePoolLab({ graphicsEnabled }: { graphicsEnabled: boolean }) {
  const [mode, setMode] = useState<Mode>('plunger');
  const [height, setHeight] = useState(1.4);
  const [period, setPeriod] = useState(8);
  const [depth, setDepth] = useState(1.8);
  const [recovery, setRecovery] = useState(65);
  const [surgeKey, setSurgeKey] = useState(0);
  const [notice, setNotice] = useState('');
  const physics = useMemo(() => {
    const g = 9.81, rho = 1020;
    const cShallow = Math.sqrt(g * depth), cDeep = g * period / (2 * Math.PI);
    const c = Math.min(cShallow, cDeep * Math.tanh(2 * Math.PI * depth / Math.max(2, cDeep * period)));
    const lambda = Math.max(4, c * period), kh = 2 * Math.PI * depth / lambda;
    const cg = c * 0.5 * (1 + 2 * kh / Math.max(0.01, Math.sinh(Math.min(10, 2 * kh))));
    const flux = 0.125 * rho * g * height * height * cg / 1000;
    const ratio = height / depth;
    const breaker = ratio > 0.78 ? 'Hollow plunging concept' : ratio > 0.52 ? 'Peeling wedge concept' : 'Gentle swell concept';
    const net = Math.max(2.5, flux * 25 * MODES[mode].efficiency * (1 - recovery / 100));
    const turnover = Math.round(depth * 25 * 48 * 0.45 * MODES[mode].turnover);
    return { c, lambda, flux, breaker, ratio, net, turnover };
  }, [mode, height, period, depth, recovery]);
  const exportBlueprint = () => {
    const payload = {
      schema: 'fluidmotion.wave-pool-concept.v1',
      notice: 'Illustrative concept model only; not engineering certification or construction documentation.',
      exportedUtc: new Date().toISOString(),
      architecture: MODES[mode].name,
      parameters: { waveHeightM: height, wavePeriodS: period, basinDepthM: depth, illustrativeRecoveryPct: recovery },
      estimates: { waveSpeedMs: Number(physics.c.toFixed(3)), wavelengthM: Number(physics.lambda.toFixed(2)), energyFluxKwPerMeter: Number(physics.flux.toFixed(2)), regime: physics.breaker, netGridDrawKw25m: Number(physics.net.toFixed(2)), turnoverM3Day: physics.turnover },
    };
    const raw = JSON.stringify(payload, null, 2);
    const finish = (seal?: string) => {
      const blob = new Blob([JSON.stringify(seal ? { ...payload, sha256: seal } : payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `wave-pool-${mode}-concept.json`; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500); setNotice('Concept JSON downloaded.');
    };
    if (crypto.subtle) void crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then((buf) => finish(Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''))).catch(() => finish());
    else finish();
  };
  return (
    <section id="wave-lab" className="wave-lab section-shell">
      <div className="section-heading">
        <div><span className="eyebrow"><FlaskConical size={15} /> Wave Pool Lab</span><h2>Four living-water concepts.</h2></div>
        <p>Interactive design studies, not construction plans. All values are illustrative estimates.</p>
      </div>
      <div className="wave-lab-layout">
        <div className="wave-lab-stage">
          {graphicsEnabled ? <LabScene mode={mode} height={height} period={period} depth={depth} surgeKey={surgeKey} /> : <div className="wave-static" aria-label="Stylized wave pool diagram"><Waves size={72} /><span>Static wave model</span></div>}
          <div className="wave-stage-label"><span>{MODES[mode].name}</span><span>H {height.toFixed(1)} m · {physics.breaker}</span></div>
        </div>
        <div className="wave-panel">
          <div className="mode-tabs" aria-label="Wave pool architectures">
            {(Object.keys(MODES) as Mode[]).map((id) => <button key={id} type="button" className={mode === id ? 'active' : ''} onClick={() => setMode(id)} aria-pressed={mode === id}>{MODES[id].short}</button>)}
          </div>
          <p className="wave-description">{MODES[mode].description}</p>
          <div className="lab-sliders">
            <label>Wave height <output>{height.toFixed(1)} m</output><input aria-label="Wave height in metres" type="range" min="0.4" max="2.4" step="0.1" value={height} onChange={(e) => setHeight(Number(e.target.value))} /></label>
            <label>Wave period <output>{period.toFixed(1)} s</output><input aria-label="Wave period in seconds" type="range" min="4" max="14" step="0.5" value={period} onChange={(e) => setPeriod(Number(e.target.value))} /></label>
            <label>Basin depth <output>{depth.toFixed(1)} m</output><input aria-label="Basin depth in metres" type="range" min="0.8" max="3.2" step="0.1" value={depth} onChange={(e) => setDepth(Number(e.target.value))} /></label>
            <label>Illustrative recovery <output>{recovery}%</output><input aria-label="Illustrative energy recovery percentage" type="range" min="20" max="85" step="5" value={recovery} onChange={(e) => setRecovery(Number(e.target.value))} /></label>
          </div>
          <dl className="telemetry">
            <div><dt>Wave flux</dt><dd>{physics.flux.toFixed(1)} kW/m</dd></div>
            <div><dt>Speed / wavelength</dt><dd>{physics.c.toFixed(2)} m/s · {physics.lambda.toFixed(1)} m</dd></div>
            <div><dt>Illustrative grid draw</dt><dd>{physics.net.toFixed(1)} kW</dd></div>
            <div><dt>Illustrative turnover</dt><dd>{physics.turnover.toLocaleString()} m³/day</dd></div>
          </dl>
          <div className="wave-actions">
            <button className="button button-secondary" type="button" onClick={exportBlueprint}><Download size={16} /> Export concept JSON</button>
            <button className="button button-secondary" type="button" onClick={() => { setSurgeKey((v) => v + 1); setNotice('Surge applied to the visual model.'); }}><Waves size={16} /> Trigger visual surge</button>
            <a className="text-link" href={buildEnquiryUrl()}>Discuss a real design enquiry</a>
          </div>
          <p className="lab-notice" aria-live="polite">{notice || 'No paid folio or venue entry is attached to this lab.'}</p>
        </div>
      </div>
    </section>
  );
}
