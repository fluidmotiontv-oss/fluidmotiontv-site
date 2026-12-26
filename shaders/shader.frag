precision mediump float;

varying vec3 v_position;
varying vec3 v_normal;
varying vec2 v_texcoord;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform float u_audioVolume;
uniform float u_bass;
uniform float u_mids;
uniform float u_treble;

// Custom Uniforms
uniform float u_cortexEnergy;
uniform float u_somaticPulsar;
uniform vec3 u_dragonGold;
uniform vec3 u_coastalCyan;

mat3 rotY(float a) {
  float c = cos(a), s = sin(a);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
}

mat3 rotX(float a) {
  float c = cos(a), s = sin(a);
  return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
}

float map(vec3 p) {
  vec3 rp = rotY(u_time * 0.5 + u_treble * 0.4) * rotX(u_time * 0.3) * p;
  float d_sphere = length(rp) - (u_somaticPulsar + u_bass * 0.35 + u_audioVolume * 0.2);
  
  // Dragon scale displacement
  float freq = 8.0 + u_mids * 6.0;
  float scales = sin(rp.x * freq) * cos(rp.y * freq) * sin(rp.z * freq);
  float torus = length(vec2(length(rp.xz) - 1.1, rp.y)) - 0.08 - u_bass * 0.05;
  
  float shape = min(d_sphere + scales * (0.05 + u_bass * 0.12), torus);
  return shape;
}

vec3 getNormal(vec3 p) {
  vec2 eps = vec2(0.001, 0.0);
  return normalize(vec3(
    map(p + eps.xyy) - map(p - eps.xyy),
    map(p + eps.yxy) - map(p - eps.yxy),
    map(p + eps.yyx) - map(p - eps.yyx)
  ));
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  vec3 ro = vec3(0.0, 0.0, 2.8);
  vec3 rd = normalize(vec3(uv, -1.5));

  float t = 0.0;
  int hit = 0;
  for (int i = 0; i < 70; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    if (d < 0.001) {
      hit = 1;
      break;
    }
    t += d;
    if (t > 7.0) break;
  }

  // Deep space background with 432Hz celestial aura
  vec3 bg = mix(vec3(0.01, 0.02, 0.04), vec3(0.0, 0.05, 0.08), length(uv));
  float stars = sin(uv.x * 60.0) * cos(uv.y * 60.0);
  bg += vec3(0.03, 0.08, 0.12) * max(0.0, stars) * (0.2 + u_audioVolume * 2.0);

  vec3 col = bg;
  if (hit == 1) {
    vec3 p = ro + rd * t;
    vec3 n = getNormal(p);
    vec3 v = normalize(ro - p);
    vec3 l = normalize(vec3(2.0, 4.0, 2.0));

    float diff = max(0.1, dot(n, l));
    vec3 h = normalize(l + v);
    float spec = pow(max(0.0, dot(n, h)), 48.0);

    vec3 surface = mix(u_coastalCyan, u_dragonGold, n.y * 0.5 + 0.5);
    surface += vec3(1.0) * u_audioVolume * 0.3;

    float fresnel = pow(1.0 - max(0.0, dot(n, v)), 3.0);
    col = surface * diff + vec3(1.0, 0.9, 0.7) * spec * (0.4 + u_bass) + u_dragonGold * fresnel * (0.8 + u_cortexEnergy);
  } else {
    float glow = 0.08 / (length(uv) - 0.45 + 0.001);
    col += mix(u_coastalCyan, u_dragonGold, sin(u_time * 0.8) * 0.5 + 0.5) * glow * (0.4 + u_bass * 1.5);
  }

  gl_FragColor = vec4(col, 1.0);
}