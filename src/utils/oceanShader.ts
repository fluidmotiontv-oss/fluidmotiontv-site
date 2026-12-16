import * as THREE from 'three';

export interface OceanShaderUniforms {
  uTime: { value: number };
  uSwellScale: { value: number };
  uDeepColor: { value: THREE.Color };
  uShallowColor: { value: THREE.Color };
  uFoamColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
}

export interface OceanMaterialHandle {
  material: THREE.MeshPhysicalMaterial;
  uniforms: OceanShaderUniforms;
}

/** Four-wave analytical Gerstner ocean with analytical normals, foam and Fresnel glint. */
export function createGerstnerOceanMaterial(isSoftwareGl: boolean): OceanMaterialHandle {
  const uniforms: OceanShaderUniforms = {
    uTime: { value: 0 },
    uSwellScale: { value: 1.0 },
    uDeepColor: { value: new THREE.Color(0x062334) },
    uShallowColor: { value: new THREE.Color(0x0e6e74) },
    uFoamColor: { value: new THREE.Color(0xdceef2) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.32, -0.83).normalize() },
    uSunColor: { value: new THREE.Color(0xffd29d) },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x0b4254,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: isSoftwareGl ? 0.55 : 1.0,
    clearcoatRoughness: 0.09,
    reflectivity: 0.95,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `
      uniform float uTime;
      uniform float uSwellScale;
      varying float vWaveCrest;
      varying float vShoreFactor;
      varying vec3 vOceanWorldPos;
      void applyGerstner(
        vec2 dir, float steepness, float wavelength, float speed, vec2 xz,
        inout vec3 disp, inout vec3 tangent, inout vec3 binormal
      ) {
        float k = 6.2831853 / wavelength;
        float c = sqrt(9.8 / k) * speed;
        vec2 d = normalize(dir);
        float f = k * (dot(d, xz) - c * uTime);
        float a = (steepness / k) * uSwellScale;
        float cosF = cos(f);
        float sinF = sin(f);
        disp.x += d.x * (a * cosF);
        disp.y += a * sinF;
        disp.z += d.y * (a * cosF);
        float wa = k * a;
        tangent += vec3(-d.x * d.x * (wa * sinF), d.x * (wa * cosF), -d.x * d.y * (wa * sinF));
        binormal += vec3(-d.x * d.y * (wa * sinF), d.y * (wa * cosF), -d.y * d.y * (wa * sinF));
      }
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      vec3 gDisp = vec3(0.0);
      vec3 gTangent = vec3(1.0, 0.0, 0.0);
      vec3 gBinormal = vec3(0.0, 0.0, 1.0);
      float shoreMask = smoothstep(54.0, 26.0, position.z);
      vec2 waveXZ = position.xz;
      applyGerstner(vec2(0.18, 0.98), 0.20 * (0.45 + 0.55 * shoreMask), 22.0, 0.72, waveXZ, gDisp, gTangent, gBinormal);
      applyGerstner(vec2(-0.34, 0.94), 0.14 * (0.45 + 0.55 * shoreMask), 13.5, 0.85, waveXZ, gDisp, gTangent, gBinormal);
      applyGerstner(vec2(0.62, 0.78), 0.09, 6.8, 1.05, waveXZ, gDisp, gTangent, gBinormal);
      applyGerstner(vec2(-0.78, 0.62), 0.05, 3.6, 1.25, waveXZ, gDisp, gTangent, gBinormal);
      vec3 objectNormal = normalize(cross(gBinormal, gTangent));
      vWaveCrest = clamp((gDisp.y + 0.15) / (0.85 * max(0.35, uSwellScale)), 0.0, 1.0);
      vShoreFactor = smoothstep(22.0, 49.0, position.z);
    `);

    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position + gDisp;
      vOceanWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
    `);

    shader.fragmentShader = `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying float vWaveCrest;
      varying float vShoreFactor;
      varying vec3 vOceanWorldPos;
      float oceanHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float oceanNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(oceanHash(i), oceanHash(i + vec2(1.0, 0.0)), u.x),
          mix(oceanHash(i + vec2(0.0, 1.0)), oceanHash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float scatter = clamp(vShoreFactor * 0.72 + vWaveCrest * 0.42, 0.0, 1.0);
      vec3 waterCol = mix(uDeepColor, uShallowColor, scatter);
      float foamN1 = oceanNoise(vOceanWorldPos.xz * 0.42 + vec2(0.0, -uTime * 0.55));
      float foamN2 = oceanNoise(vOceanWorldPos.xz * 1.15 + vec2(uTime * 0.25, -uTime * 0.9));
      float foamPattern = foamN1 * 0.65 + foamN2 * 0.35;
      float washBand = sin(vOceanWorldPos.z * 0.75 - uTime * 2.1 + foamN1 * 2.2) * 0.5 + 0.5;
      float shoreFoam = smoothstep(0.52, 0.88, vShoreFactor * (0.72 + 0.42 * washBand) + (foamPattern - 0.5) * 0.35);
      float crestFoam = smoothstep(0.68, 0.96, vWaveCrest + (foamPattern - 0.48) * 0.38);
      float totalFoam = clamp(max(shoreFoam * 0.88, crestFoam * 0.72), 0.0, 0.92);
      vec3 viewDirW = normalize(cameraPosition - vOceanWorldPos);
      float fresnel = pow(1.0 - max(dot(viewDirW, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
      float sunGlint = pow(max(dot(reflect(-uSunDir, vec3(0.0, 1.0, 0.0)), viewDirW), 0.0), 18.0);
      waterCol += uSunColor * (sunGlint * 0.32 * (0.4 + 0.6 * foamN2) + fresnel * 0.08);
      diffuseColor.rgb = mix(waterCol, uFoamColor, totalFoam);
    `);
  };

  material.customProgramCacheKey = () => (isSoftwareGl ? 'gerstner-ocean-sw' : 'gerstner-ocean-gpu');
  return { material, uniforms };
}

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
  };
}

export function createCoastalSkyDome(): SkyDomeHandle {
  const uniforms = {
    uZenithColor: { value: new THREE.Color(0x0b1622) },
    uHorizonColor: { value: new THREE.Color(0x1f3547) },
    uSunColor: { value: new THREE.Color(0xffcf94) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.25, -0.85).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.58));
        float horizonGlow = exp(-abs(d.y) * 9.0);
        sky += uSunColor * horizonGlow * 0.14;
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        sky += uSunColor * pow(sunAmt, 14.0) * 0.35;
        sky += uSunColor * pow(sunAmt, 220.0) * 0.85;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(145, 28, 18), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
