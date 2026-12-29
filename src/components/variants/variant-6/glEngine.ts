/**
 * WebGL2 thread engine for "The Private Introduction" (variant-6).
 *
 * One instanced-ribbon program renders every thread system: the hero fan,
 * the brush, the beam/horn, the hourglass and the Catmull-Rom tube are all
 * the same draw morphed by uniforms. Separate small programs render the
 * wall beads, bokeh discs and the iris. Rendering goes to an FBO, then
 * two levels of separable 9-tap Gaussian blur (1/4 and 1/8) are
 * composited with an exponential tone curve over the stage colour.
 */

const STAGE_HEX = '#070b14'

function hexToLinear(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  const channel = (value: number) => {
    const c = value / 255
    return c * c
  }
  return [channel((n >> 16) & 255), channel((n >> 8) & 255), channel(n & 255)]
}

const HIGHLIGHT = hexToLinear('#eafffb')
const CYAN = hexToLinear('#3ee0d0')
const DEEP_A = hexToLinear('#2b4f8a')
const DEEP_B = hexToLinear('#5b8cff')

/** Shared fan centre-line evaluation (used by ribbons and beads). */
const FAN_GLSL = /* glsl */ `
uniform vec2 uOrigin;
uniform vec2 uHalf;
uniform float uTime;
uniform float uLen;
uniform float uSpread;
uniform float uDroop;
uniform float uWaveAmp;
uniform float uCurl;
uniform float uRoll;
uniform float uHorn;

vec2 fanOriginWorld() {
  return vec2((uOrigin.x - 0.5) * 2.0 * uHalf.x, (0.5 - uOrigin.y) * 2.0 * uHalf.y);
}

float shapedAngle(vec4 p1, vec4 p2) {
  float r = p1.x * 2.0 - 1.0;
  float shaped = sign(r) * pow(abs(r), 0.65);
  if (p2.w < 0.55) shaped = round(shaped * 3.0) / 3.0;
  return shaped * uSpread;
}

float headingAt(float aFrac, vec4 p1, vec4 p2) {
  float target = shapedAngle(p1, p2);
  float s0 = 0.10 + p2.z * 0.22;
  float trumpet = 1.0 - exp(-aFrac / s0);
  float late = 1.0 - exp(-pow(aFrac / s0, 2.0));
  float bendBlend = mix(trumpet, late, p1.w);
  float bend = target * bendBlend;
  float freq = mix(1.6, 3.6, p2.y);
  float speed = mix(0.6, 1.6, p1.y);
  float waveAmp = uWaveAmp * mix(0.06, 0.2, p2.x) * 2.2;
  float wave = waveAmp * sin(aFrac * freq * 3.0 + p1.z * 6.2831 - uTime * speed * 1.4)
    * smoothstep(0.0, 0.35, aFrac);
  float curlAmt = uCurl * p1.w * (1.0 - p2.z) * target * 0.55 * aFrac;
  float droop = uDroop * aFrac * 0.45;
  float offset = clamp(bend + wave + curlAmt + droop, -1.62, 1.62);
  return 3.14159265 + offset;
}

vec3 fanPoint(float s, vec4 p1, vec4 p2) {
  vec2 pos = fanOriginWorld();
  float length = uLen * 2.0 * uHalf.x;
  float az = (p2.x - 0.5) * 1.4;
  float z = 0.0;
  float steps = 32.0;
  float ds = length / steps;
  float travelled = length * s;
  float closePass = step(0.965, p1.z);
  for (int j = 0; j < 32; j++) {
    float aMid = (float(j) + 0.5) / steps;
    if (aMid * length > travelled) break;
    float heading = headingAt(aMid, p1, p2);
    float stepLen = min(ds, travelled - float(j) * ds);
    if (stepLen <= 0.0) break;
    pos += vec2(cos(heading), sin(heading)) * stepLen;
    z += sin(az) * stepLen * 0.15 + closePass * stepLen * 0.2;
  }
  // Beam horn bulge + roll around the origin axis (x-axis through origin).
  float hornLift = sin(s * 3.14159265) * uHorn * (p2.y - 0.5);
  float y = pos.y - fanOriginWorld().y;
  float zc = z + hornLift;
  float cy = cos(uRoll);
  float sy = sin(uRoll);
  vec2 rolled = vec2(y * cy - zc * sy, y * sy + zc * cy);
  return vec3(pos.x, fanOriginWorld().y + rolled.x, rolled.y);
}
`

const THREAD_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed1;
in vec4 aSeed2;
in float aSeg;
in float aCorner;
uniform mat4 uMVP;
uniform float uCamZ;
uniform float uPixelWorld;
uniform float uWidth;
uniform float uDof;
uniform float uFocus;
uniform float uReveal;
uniform float uAlpha;
uniform float uDensity;
uniform float uWallDim;
uniform float uWallX;
uniform float uMorphHG;
uniform float uMorphTube;
uniform float uSnap;
uniform float uTwist;
uniform float uRingR;
uniform vec2 uHGCenter;
uniform float uHGHalfH;
uniform vec3 uTube[16];
uniform float uBundleR;
uniform float uBraid;
uniform float uTubeScale;
uniform vec3 uTubeOffset;

out float vS;
out float vAcross;
out float vAlpha;
out vec4 vSeed1;
out vec4 vSeed2;
out float vSatin;

${FAN_GLSL}

vec3 catmullRom(float t) {
  float segments = 15.0;
  float ft = clamp(t, 0.0, 0.9999) * segments;
  float index = floor(ft);
  float local = ft - index;
  int i = int(index);
  vec3 p0 = uTube[max(i - 1, 0)];
  vec3 p1 = uTube[i];
  vec3 p2 = uTube[min(i + 1, 15)];
  vec3 p3 = uTube[min(i + 2, 15)];
  float l2 = local * local;
  float l3 = l2 * local;
  return 0.5 * ((2.0 * p1) + (-p0 + p2) * local +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * l2 +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * l3);
}

vec3 tubePoint(float s, vec4 p1, vec4 p2, out float satin) {
  vec3 centre = catmullRom(s);
  float e = 0.01;
  vec3 ahead = catmullRom(min(s + e, 1.0));
  vec3 behind = catmullRom(max(s - e, 0.0));
  vec3 tangent = normalize(ahead - behind + vec3(1e-5));
  vec3 up = abs(tangent.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 normal1 = normalize(cross(tangent, up));
  vec3 normal2 = cross(tangent, normal1);
  float phi = p1.y * 6.2831853 + s * uBraid;
  float rim = pow(abs(cos(phi)), 2.0);
  satin = mix(0.12, 1.5, rim);
  vec3 offset = (normal1 * cos(phi) + normal2 * sin(phi)) * uBundleR;
  vec3 pos = centre + offset;
  pos *= uTubeScale;
  pos += uTubeOffset;
  return pos;
}

vec3 hourglassPoint(float s, vec4 p1, vec4 p2) {
  float freeAngle = p1.x * 6.2831853;
  float ordered = floor(p1.x * 72.0) / 72.0 * 6.2831853;
  float theta = mix(freeAngle, ordered, uSnap) + uTwist * (s - 0.5);
  float waist = 0.16;
  float profile = waist + (1.0 - waist) * pow(abs(2.0 * s - 1.0), 1.4);
  float radius = uRingR * profile;
  return vec3(
    uHGCenter.x + cos(theta) * radius,
    uHGCenter.y + (0.5 - s) * 2.0 * uHGHalfH,
    sin(theta) * radius);
}

vec3 threadPoint(float s, vec4 p1, vec4 p2, out float satin) {
  satin = 1.0;
  vec3 fanPos = fanPoint(s, p1, p2);
  vec3 pos = fanPos;
  if (uMorphHG > 0.001) {
    pos = mix(pos, hourglassPoint(s, p1, p2), uMorphHG);
  }
  if (uMorphTube > 0.001) {
    float tubeSatin = 1.0;
    vec3 tubePos = tubePoint(s, p1, p2, tubeSatin);
    satin = mix(1.0, tubeSatin, uMorphTube);
    pos = mix(pos, tubePos, uMorphTube);
  }
  return pos;
}

void main() {
  vSeed1 = aSeed1;
  vSeed2 = aSeed2;
  vS = aSeg;
  vAcross = aCorner;
  float satin = 1.0;
  float eps = 0.012;
  float s0 = max(aSeg - eps, 0.0);
  float s1 = min(aSeg + eps, 1.0);
  float satinA = 1.0;
  float satinB = 1.0;
  vec3 pPrev = threadPoint(s0, aSeed1, aSeed2, satinA);
  vec3 pNext = threadPoint(s1, aSeed1, aSeed2, satinB);
  vec3 pMid = threadPoint(aSeg, aSeed1, aSeed2, satin);
  vSatin = satin;
  vec2 tangent2 = normalize(pNext.xy - pPrev.xy + vec2(1e-6));
  vec2 normal2 = vec2(-tangent2.y, tangent2.x);

  float dist = max(uCamZ - pMid.z, 0.1);
  float baseWidthPx = uWidth * (6.0 / dist) * (0.55 + 0.9 * aSeed1.y);
  float dofWidthPx = abs(dist - uFocus) * uDof;
  float totalWidthPx = min(baseWidthPx + dofWidthPx, 3.4);
  float widthWorld = totalWidthPx * uPixelWorld;
  float alphaMul = pow(baseWidthPx / max(totalWidthPx, 1e-4), 1.5) * clamp(2.4 / dist, 0.3, 1.0);

  float revealEdge = 1.0 - smoothstep(uReveal - 0.06, uReveal, aSeg);
  float density = step(aSeed2.x, uDensity);
  float alpha = uAlpha * alphaMul * revealEdge * density;

  // Ragged wall dimming for the hero fan.
  float ragged = (aSeed2.y - 0.5) * 0.035 * 2.0 * uHalf.x;
  float wallWorldX = (uWallX - 0.5) * 2.0 * uHalf.x + ragged;
  float wallFade = mix(1.0, 0.3, uWallDim * (1.0 - smoothstep(wallWorldX - 0.04, wallWorldX + 0.04, pMid.x)));
  alpha *= wallFade;

  vec3 world = vec3(pMid.xy + normal2 * (aCorner * widthWorld * 0.5), pMid.z);
  if (aSeg > uReveal) {
    world = vec3(fanOriginWorld(), 0.0);
    alpha = 0.0;
  }
  vAlpha = alpha;
  gl_Position = uMVP * vec4(world, 1.0);
}
`

const THREAD_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uHighlight;
uniform vec3 uCyan;
uniform vec3 uDeepA;
uniform vec3 uDeepB;
in float vS;
in float vAcross;
in float vAlpha;
in vec4 vSeed1;
in vec4 vSeed2;
in float vSatin;
out vec4 outColor;

void main() {
  float x = vAcross;
  float body = exp(-x * x * 2.4);
  float core = exp(-x * x * 14.0);
  vec3 deep = mix(uDeepA, uDeepB, vSeed2.z);
  vec3 thread = mix(uCyan, deep, (1.0 - vS) * 0.35 + vSeed1.w * 0.3);
  float brightness = mix(0.55, 1.35, vSeed1.z) * vSatin;
  vec3 col = thread * body * 0.8 + uHighlight * core * 1.25;
  float tipFade = 1.0 - smoothstep(0.94, 1.0, vS) * 0.7;
  outColor = vec4(col * brightness * tipFade, vAlpha);
}
`

const BEAD_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed1;
in vec4 aSeed2;
in vec4 aBead;
uniform mat4 uMVP;
uniform float uCamZ;
uniform float uPixelWorld;
uniform float uWallX;
uniform float uGlow;
uniform float uScale;

${FAN_GLSL}

out float vAlpha;
out vec3 vColor;

void main() {
  float wallWorldX = (uWallX - 0.5) * 2.0 * uHalf.x + (aBead.z - 0.5) * 0.035 * 2.0 * uHalf.x - 0.008;
  vec3 pos = vec3(0.0);
  float alpha = 0.0;
  float dist = uCamZ;
  bool found = false;
  if (aBead.x < 0.62) {
    float prevS = 0.0;
    vec3 prevPos = fanPoint(0.0, aSeed1, aSeed2);
    for (int i = 1; i <= 28; i++) {
      float s = float(i) / 28.0;
      vec3 p = fanPoint(s, aSeed1, aSeed2);
      if (p.x <= wallWorldX) {
        float denom = max(prevPos.x - p.x, 1e-5);
        float f = clamp((prevPos.x - wallWorldX) / denom, 0.0, 1.0);
        pos = mix(prevPos, p, f);
        pos.x += (aBead.y - 0.5) * 0.01;
        found = true;
        break;
      }
      prevPos = p;
      prevS = s;
    }
    if (found) {
      float bright = mix(0.7, 1.9, aBead.y);
      dist = max(uCamZ - pos.z, 0.1);
      float sizePx = (3.0 + aBead.y * aBead.y * 10.0) * (6.0 / dist);
      float big = step(0.93, aBead.w);
      sizePx = mix(sizePx, min(sizePx * 7.0, 110.0), big);
      sizePx = min(sizePx, mix(13.0, 110.0, big));
      alpha = uGlow * bright * mix(1.0, 0.16, big);
      gl_PointSize = sizePx * uScale;
      vColor = mix(vec3(0.92, 1.0, 0.99), vec3(0.24, 0.88, 0.82), aBead.z);
    }
  }
  if (!found) {
    float s = 0.78 + aBead.w * 0.16;
    pos = fanPoint(s, aSeed1, aSeed2);
    dist = max(uCamZ - pos.z, 0.1);
    float twinkle = 0.6 + 0.4 * sin(uTime * (1.0 + aBead.z * 2.0) + aBead.y * 40.0);
    float sizePx = (2.5 + aBead.y * 6.0) * (6.0 / dist);
    alpha = uGlow * 0.55 * twinkle;
    gl_PointSize = min(sizePx, 9.0) * uScale;
    vColor = vec3(0.24, 0.88, 0.82);
  }
  vAlpha = alpha;
  vec4 clip = uMVP * vec4(pos, 1.0);
  gl_Position = clip;
  if (!found && aBead.x < 0.62) {
    // Thread ended before the wall: park the bead at the wall as a twinkle.
    gl_PointSize = min(gl_PointSize, 9.0 * uScale);
  }
}
`

const BEAD_FRAG = /* glsl */ `#version 300 es
precision highp float;
in float vAlpha;
in vec3 vColor;
out vec4 outColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  float glow = exp(-d * d * 3.5);
  outColor = vec4(vColor * glow, vAlpha * glow);
}
`

const BOKEH_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed;
uniform mat4 uMVP;
uniform float uTime;
uniform float uAlpha;
uniform float uHalfW;
uniform float uHalfH;
uniform float uScale;
out float vAlpha;
out float vSeed;
void main() {
  float speed = mix(0.01, 0.04, aSeed.y);
  float x = aSeed.x * 2.0 - 1.0;
  x = mod(x - uTime * speed + 1.0, 2.0) - 1.0;
  float y = (aSeed.y * 2.0 - 1.0) * 0.85 + sin(uTime * 0.3 + aSeed.z * 20.0) * 0.05;
  vec3 pos = vec3(x * uHalfW, y * uHalfH, -1.0 - aSeed.w * 2.0);
  float sizePx = 10.0 + aSeed.z * aSeed.z * 150.0;
  gl_PointSize = sizePx * uScale;
  vAlpha = uAlpha * 0.16;
  vSeed = aSeed.x;
  gl_Position = uMVP * vec4(pos, 1.0);
}
`

const BOKEH_FRAG = /* glsl */ `#version 300 es
precision highp float;
in float vAlpha;
in float vSeed;
out vec4 outColor;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  float disc = 1.0 - smoothstep(0.15, 1.0, d);
  vec3 col = mix(vec3(0.05, 0.35, 0.62), vec3(0.24, 0.88, 0.82), vSeed);
  outColor = vec4(col * disc, vAlpha * disc);
}
`

const IRIS_VERT = /* glsl */ `#version 300 es
precision highp float;
in vec4 aSeed;
in float aSeg;
in float aCorner;
uniform mat4 uMVP;
uniform float uTime;
uniform float uInnerR;
uniform float uOuterR;
uniform float uTilt;
uniform float uAlpha;
uniform float uWidth;
uniform float uPixelWorld;
uniform vec2 uCenter;
out float vS;
out float vAcross;
out float vAlpha;
out vec4 vSeed;
void main() {
  vSeed = aSeed;
  vS = aSeg;
  vAcross = aCorner;
  float angle = aSeed.x * 6.2831853;
  float lenMul = mix(0.86, 1.10, aSeed.y);
  float radius = mix(uInnerR, uOuterR * lenMul, aSeg);
  vec2 dir = vec2(cos(angle), sin(angle));
  vec3 pos = vec3(uCenter + dir * radius, -aSeg * 0.35);
  float tiltC = cos(uTilt);
  float tiltS = sin(uTilt);
  vec2 tilted = vec2(pos.x - uCenter.x, (pos.y - uCenter.y) * tiltC - pos.z * tiltS);
  float z2 = (pos.y - uCenter.y) * tiltS + pos.z * tiltC;
  vec2 normal = vec2(-dir.y, dir.x);
  float widthWorld = uWidth * uPixelWorld * (1.0 - aSeg * 0.4);
  vec3 world = vec3(uCenter + tilted + normal * aCorner * widthWorld * 0.5, z2);
  vAlpha = uAlpha * mix(1.1, 0.7, aSeg);
  gl_Position = uMVP * vec4(world, 1.0);
}
`

const IRIS_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 uHighlight;
uniform vec3 uCyan;
uniform vec3 uDeepB;
in float vS;
in float vAcross;
in float vAlpha;
in vec4 vSeed;
out vec4 outColor;
void main() {
  float x = vAcross;
  float body = exp(-x * x * 2.4);
  float core = exp(-x * x * 14.0);
  vec3 thread = mix(uCyan, uDeepB, vS * 0.8);
  vec3 hot = mix(uHighlight, thread, smoothstep(0.0, 0.35, vS));
  float brightness = mix(0.7, 1.3, vSeed.z) * mix(1.1, 0.7, vS);
  outColor = vec4((hot * body * 0.8 + uHighlight * core * 1.3) * brightness, vAlpha);
}
`

const FULLSCREEN_VERT = /* glsl */ `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`

const BLUR_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  vec2 offsets[4];
  offsets[0] = uDir * 1.3846;
  offsets[1] = uDir * 3.2308;
  offsets[2] = uDir * 5.9956;
  offsets[3] = uDir * 9.1098;
  sum += texture(uTex, vUv + offsets[0]).rgb * 0.316216;
  sum += texture(uTex, vUv - offsets[0]).rgb * 0.316216;
  sum += texture(uTex, vUv + offsets[1]).rgb * 0.070270;
  sum += texture(uTex, vUv - offsets[1]).rgb * 0.070270;
  sum += texture(uTex, vUv + offsets[2]).rgb * 0.018072;
  sum += texture(uTex, vUv - offsets[2]).rgb * 0.018072;
  sum += texture(uTex, vUv + offsets[3]).rgb * 0.003458;
  sum += texture(uTex, vUv - offsets[3]).rgb * 0.003458;
  outColor = vec4(sum, 1.0);
}
`

const COMPOSITE_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSharp;
uniform sampler2D uBlurA;
uniform sampler2D uBlurB;
uniform vec3 uStage;
in vec2 vUv;
out vec4 outColor;
vec3 tone(vec3 c) { return 1.0 - exp(-c * 0.95); }
void main() {
  vec3 c = texture(uSharp, vUv).rgb
    + texture(uBlurA, vUv).rgb * 0.26
    + texture(uBlurB, vUv).rgb * 0.34;
  vec3 col = uStage + tone(c);
  outColor = vec4(col, 1.0);
}
`

export interface FanUniforms {
  origin: [number, number]
  len: number
  spread: number
  droop: number
  waveAmp: number
  curl: number
  roll: number
  horn: number
  width: number
  alpha: number
  density: number
  reveal: number
  focus: number
  dof: number
  wallDim: number
  wallX: number
  morphHG: number
  morphTube: number
  snap: number
  twist: number
  ringR: number
  hgCenter: [number, number]
  hgHalfH: number
  bundleR: number
  braid: number
  tubeScale: number
  tubeOffset: [number, number, number]
  tubePoints: Float32Array
}

export const defaultFanUniforms = (): FanUniforms => ({
  origin: [1, 0.55],
  len: 2.1,
  spread: 2.05,
  droop: 0.15,
  waveAmp: 0.012,
  curl: 0,
  roll: 0,
  horn: 0,
  width: 1.6,
  alpha: 1,
  density: 1,
  reveal: 1,
  focus: 6,
  dof: 0.5,
  wallDim: 0,
  wallX: 0.47,
  morphHG: 0,
  morphTube: 0,
  snap: 0,
  twist: 0.6,
  ringR: 1,
  hgCenter: [0, 0],
  hgHalfH: 0.9,
  bundleR: 0.045,
  braid: 18,
  tubeScale: 1,
  tubeOffset: [0, 0, 0],
  tubePoints: new Float32Array(48),
})

export interface FrameState {
  time: number
  camZ: number
  yaw: number
  aspect: number
  hero: FanUniforms
  brush: FanUniforms
  beam: FanUniforms
  heroGlow: number
  brushGlow: number
  bokehAlpha: number
  iris: {
    innerR: number
    outerR: number
    tilt: number
    alpha: number
    width: number
    center: [number, number]
  }
  sceneScale: number
  sceneOffset: [number, number]
}

interface Program {
  program: WebGLProgram
  uniforms: Map<string, WebGLUniformLocation | null>
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('shader create failed')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`shader compile: ${log} :: ${source.slice(0, 160)}`)
  }
  return shader
}

function createProgram(gl: WebGL2RenderingContext, vert: string, frag: string): Program {
  const program = gl.createProgram()
  if (!program) throw new Error('program create failed')
  gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, vert))
  gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`program link: ${gl.getProgramInfoLog(program)}`)
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < count; i += 1) {
    const info = gl.getActiveUniform(program, i)
    if (info) uniforms.set(info.name, gl.getUniformLocation(program, info.name))
  }
  return { program, uniforms }
}

function seededRandom(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

interface RibbonBuffers {
  vao: WebGLVertexArrayObject
  count: number
  seed1: WebGLBuffer
  seed2: WebGLBuffer
}

const SEGMENTS = 64

export class ThreadEngine {
  private gl: WebGL2RenderingContext
  private canvas: HTMLCanvasElement
  private threadProgram: Program
  private beadProgram: Program
  private bokehProgram: Program
  private irisProgram: Program
  private blurProgram: Program
  private compositeProgram: Program
  private heroRibbons: RibbonBuffers
  private brushRibbons: RibbonBuffers
  private beamRibbons: RibbonBuffers
  private heroBeads: RibbonBuffers
  private brushBeads: RibbonBuffers
  private bokeh: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }
  private irisRibbons: RibbonBuffers
  private fullscreenVao: WebGLVertexArrayObject
  private sceneFbo: WebGLFramebuffer
  private sceneTex: WebGLTexture
  private blurTargets: Array<{ fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }>
  private halfFloat: boolean
  private width = 0
  private height = 0
  private dpr = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('WebGL2 unavailable')
    this.gl = gl
    this.halfFloat = !!gl.getExtension('EXT_color_buffer_float')

    this.threadProgram = createProgram(gl, THREAD_VERT, THREAD_FRAG)
    this.beadProgram = createProgram(gl, BEAD_VERT, BEAD_FRAG)
    this.bokehProgram = createProgram(gl, BOKEH_VERT, BOKEH_FRAG)
    this.irisProgram = createProgram(gl, IRIS_VERT, IRIS_FRAG)
    this.blurProgram = createProgram(gl, FULLSCREEN_VERT, BLUR_FRAG)
    this.compositeProgram = createProgram(gl, FULLSCREEN_VERT, COMPOSITE_FRAG)

    this.fullscreenVao = gl.createVertexArray() as WebGLVertexArrayObject

    this.heroRibbons = this.makeRibbons(300, 11)
    this.brushRibbons = this.makeRibbons(460, 47)
    this.beamRibbons = this.makeRibbons(250, 83)
    this.heroBeads = this.makeBeads(300, 131)
    this.brushBeads = this.makeBeads(300, 167)
    this.irisRibbons = this.makeIris(720, 191)
    this.bokeh = this.makeBokeh()

    const sceneTex = this.makeTexture()
    this.sceneTex = sceneTex
    this.sceneFbo = this.makeFbo(sceneTex)
    this.blurTargets = []
  }

  private makeTexture(): WebGLTexture {
    const gl = this.gl
    const tex = gl.createTexture() as WebGLTexture
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return tex
  }

  private makeFbo(tex: WebGLTexture): WebGLFramebuffer {
    const gl = this.gl
    const fbo = gl.createFramebuffer() as WebGLFramebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return fbo
  }

  private allocate(tex: WebGLTexture, width: number, height: number) {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, tex)
    if (this.halfFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    }
    gl.bindTexture(gl.TEXTURE_2D, null)
  }

  private makeRibbons(count: number, seedBase: number): RibbonBuffers {
    const gl = this.gl
    const vao = gl.createVertexArray() as WebGLVertexArrayObject
    gl.bindVertexArray(vao)

    const vertexCount = (SEGMENTS + 1) * 2
    const segData = new Float32Array(vertexCount * 2)
    let cursor = 0
    for (let i = 0; i <= SEGMENTS; i += 1) {
      const t = i / SEGMENTS
      segData[cursor++] = t
      segData[cursor++] = -1
      segData[cursor++] = t
      segData[cursor++] = 1
    }
    const segBuffer = gl.createBuffer() as WebGLBuffer
    gl.bindBuffer(gl.ARRAY_BUFFER, segBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, segData, gl.STATIC_DRAW)
    const segLoc = gl.getAttribLocation(this.threadProgram.program, 'aSeg')
    const cornerLoc = gl.getAttribLocation(this.threadProgram.program, 'aCorner')
    if (segLoc >= 0) {
      gl.enableVertexAttribArray(segLoc)
      gl.vertexAttribPointer(segLoc, 1, gl.FLOAT, false, 8, 0)
    }
    if (cornerLoc >= 0) {
      gl.enableVertexAttribArray(cornerLoc)
      gl.vertexAttribPointer(cornerLoc, 1, gl.FLOAT, false, 8, 4)
    }

    const makeSeeds = (offset: number) => {
      const data = new Float32Array(count * 4)
      for (let i = 0; i < count; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          data[i * 4 + j] = seededRandom(seedBase + offset + i * 4 + j)
        }
      }
      const buffer = gl.createBuffer() as WebGLBuffer
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      return buffer
    }
    const seed1 = makeSeeds(0)
    const seed2 = makeSeeds(10000)
    const bindSeeds = (program: WebGLProgram) => {
      const loc1 = gl.getAttribLocation(program, 'aSeed1')
      const loc2 = gl.getAttribLocation(program, 'aSeed2')
      if (loc1 >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, seed1)
        gl.enableVertexAttribArray(loc1)
        gl.vertexAttribPointer(loc1, 4, gl.FLOAT, false, 0, 0)
        gl.vertexAttribDivisor(loc1, 1)
      }
      if (loc2 >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, seed2)
        gl.enableVertexAttribArray(loc2)
        gl.vertexAttribPointer(loc2, 4, gl.FLOAT, false, 0, 0)
        gl.vertexAttribDivisor(loc2, 1)
      }
    }
    bindSeeds(this.threadProgram.program)
    gl.bindVertexArray(null)
    return { vao, count, seed1, seed2 }
  }

  private makeBeads(count: number, seedBase: number): RibbonBuffers {
    const gl = this.gl
    const vao = gl.createVertexArray() as WebGLVertexArrayObject
    gl.bindVertexArray(vao)
    const makeAttrs = (offset: number, perVertex: boolean) => {
      const data = new Float32Array(count * 4)
      for (let i = 0; i < count; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          data[i * 4 + j] = seededRandom(seedBase + offset + i * 4 + j)
        }
      }
      const buffer = gl.createBuffer() as WebGLBuffer
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      if (perVertex) {
        const loc = gl.getAttribLocation(this.beadProgram.program, offset === 0 ? 'aSeed1' : offset === 10000 ? 'aSeed2' : 'aBead')
        if (loc >= 0) {
          gl.enableVertexAttribArray(loc)
          gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0)
          gl.vertexAttribDivisor(loc, 1)
        }
      }
      return buffer
    }
    const seed1 = makeAttrs(0, true)
    const seed2 = makeAttrs(10000, true)
    const beadData = new Float32Array(count * 4)
    for (let i = 0; i < count; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        beadData[i * 4 + j] = seededRandom(seedBase + 20000 + i * 4 + j)
      }
    }
    const beadBuffer = gl.createBuffer() as WebGLBuffer
    gl.bindBuffer(gl.ARRAY_BUFFER, beadBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, beadData, gl.STATIC_DRAW)
    const beadLoc = gl.getAttribLocation(this.beadProgram.program, 'aBead')
    if (beadLoc >= 0) {
      gl.enableVertexAttribArray(beadLoc)
      gl.vertexAttribPointer(beadLoc, 4, gl.FLOAT, false, 0, 0)
      gl.vertexAttribDivisor(beadLoc, 1)
    }
    gl.bindVertexArray(null)
    return { vao, count, seed1, seed2 }
  }

  private makeBokeh() {
    const gl = this.gl
    const count = 30
    const data = new Float32Array(count * 4)
    for (let i = 0; i < count * 4; i += 1) data[i] = seededRandom(300 + i)
    const buffer = gl.createBuffer() as WebGLBuffer
    const vao = gl.createVertexArray() as WebGLVertexArrayObject
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(this.bokehProgram.program, 'aSeed')
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0)
    }
    gl.bindVertexArray(null)
    return { vao, buffer, count }
  }

  private makeIris(count: number, seedBase: number): RibbonBuffers {
    const gl = this.gl
    const vao = gl.createVertexArray() as WebGLVertexArrayObject
    gl.bindVertexArray(vao)
    const segments = 10
    const segData = new Float32Array((segments + 1) * 2 * 2)
    let cursor = 0
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments
      segData[cursor++] = t
      segData[cursor++] = -1
      segData[cursor++] = t
      segData[cursor++] = 1
    }
    const segBuffer = gl.createBuffer() as WebGLBuffer
    gl.bindBuffer(gl.ARRAY_BUFFER, segBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, segData, gl.STATIC_DRAW)
    const segLoc = gl.getAttribLocation(this.irisProgram.program, 'aSeg')
    const cornerLoc = gl.getAttribLocation(this.irisProgram.program, 'aCorner')
    if (segLoc >= 0) {
      gl.enableVertexAttribArray(segLoc)
      gl.vertexAttribPointer(segLoc, 1, gl.FLOAT, false, 8, 0)
    }
    if (cornerLoc >= 0) {
      gl.enableVertexAttribArray(cornerLoc)
      gl.vertexAttribPointer(cornerLoc, 1, gl.FLOAT, false, 8, 4)
    }
    const seedData = new Float32Array(count * 4)
    for (let i = 0; i < count * 4; i += 1) seedData[i] = seededRandom(seedBase + i)
    const seedBuffer = gl.createBuffer() as WebGLBuffer
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, seedData, gl.STATIC_DRAW)
    const seedLoc = gl.getAttribLocation(this.irisProgram.program, 'aSeed')
    if (seedLoc >= 0) {
      gl.enableVertexAttribArray(seedLoc)
      gl.vertexAttribPointer(seedLoc, 4, gl.FLOAT, false, 0, 0)
      gl.vertexAttribDivisor(seedLoc, 1)
    }
    gl.bindVertexArray(null)
    return { vao, count, seed1: seedBuffer, seed2: segBuffer }
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width
    this.height = height
    this.dpr = dpr
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    this.allocate(this.sceneTex, Math.max(width, 1), Math.max(height, 1))
    this.blurTargets.forEach((target) => {
      this.gl.deleteFramebuffer(target.fbo)
      this.gl.deleteTexture(target.tex)
    })
    this.blurTargets = []
    const quarterW = Math.max(1, Math.floor(width / 4))
    const quarterH = Math.max(1, Math.floor(height / 4))
    const eighthW = Math.max(1, Math.floor(width / 8))
    const eighthH = Math.max(1, Math.floor(height / 8))
    const defs: Array<[number, number]> = [
      [quarterW, quarterH],
      [quarterW, quarterH],
      [eighthW, eighthH],
      [eighthW, eighthH],
    ]
    this.blurTargets = defs.map(([w, h]) => {
      const tex = this.makeTexture()
      this.allocate(tex, w, h)
      return { fbo: this.makeFbo(tex), tex, w, h }
    })
  }

  private uniform(program: Program, name: string) {
    return program.uniforms.get(name) ?? null
  }

  private setFanUniforms(state: FrameState, fan: FanUniforms, mvp: Float32Array, half: [number, number]) {
    const gl = this.gl
    const program = this.threadProgram
    gl.useProgram(program.program)
    const set1f = (name: string, value: number) => {
      const loc = this.uniform(program, name)
      if (loc) gl.uniform1f(loc, value)
    }
    const set2f = (name: string, value: [number, number]) => {
      const loc = this.uniform(program, name)
      if (loc) gl.uniform2f(loc, value[0], value[1])
    }
    const set3f = (name: string, value: [number, number, number]) => {
      const loc = this.uniform(program, name)
      if (loc) gl.uniform3f(loc, value[0], value[1], value[2])
    }
    const mvpLoc = this.uniform(program, 'uMVP')
    if (mvpLoc) gl.uniformMatrix4fv(mvpLoc, false, mvp)
    set2f('uOrigin', fan.origin)
    set2f('uHalf', half)
    set1f('uTime', state.time)
    set1f('uLen', fan.len)
    set1f('uSpread', fan.spread)
    set1f('uDroop', fan.droop)
    set1f('uWaveAmp', fan.waveAmp)
    set1f('uCurl', fan.curl)
    set1f('uRoll', fan.roll)
    set1f('uHorn', fan.horn)
    set1f('uCamZ', state.camZ)
    set1f('uPixelWorld', (2 * half[1]) / Math.max(this.height, 1))
    set1f('uWidth', fan.width)
    set1f('uDof', fan.dof)
    set1f('uFocus', fan.focus)
    set1f('uReveal', fan.reveal)
    set1f('uAlpha', fan.alpha)
    set1f('uDensity', fan.density)
    set1f('uWallDim', fan.wallDim)
    set1f('uWallX', fan.wallX)
    set1f('uMorphHG', fan.morphHG)
    set1f('uMorphTube', fan.morphTube)
    set1f('uSnap', fan.snap)
    set1f('uTwist', fan.twist)
    set1f('uRingR', fan.ringR)
    set2f('uHGCenter', fan.hgCenter)
    set1f('uHGHalfH', fan.hgHalfH)
    const tubeLoc = this.uniform(program, 'uTube[0]') ?? this.uniform(program, 'uTube')
    if (tubeLoc) gl.uniform3fv(tubeLoc, fan.tubePoints)
    set1f('uBundleR', fan.bundleR)
    set1f('uBraid', fan.braid)
    set1f('uTubeScale', fan.tubeScale)
    set3f('uTubeOffset', fan.tubeOffset)
  }

  private drawRibbons(buffers: RibbonBuffers) {
    const gl = this.gl
    gl.bindVertexArray(buffers.vao)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, buffers.count)
  }

  private blurPass(source: WebGLTexture, target: { fbo: WebGLFramebuffer; w: number; h: number }, dirX: number, dirY: number) {
    const gl = this.gl
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo)
    gl.viewport(0, 0, target.w, target.h)
    gl.useProgram(this.blurProgram.program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, source)
    const texLoc = this.uniform(this.blurProgram, 'uTex')
    if (texLoc) gl.uniform1i(texLoc, 0)
    const dirLoc = this.uniform(this.blurProgram, 'uDir')
    if (dirLoc) gl.uniform2f(dirLoc, dirX / target.w, dirY / target.h)
    gl.bindVertexArray(this.fullscreenVao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  render(state: FrameState) {
    const gl = this.gl
    if (this.width === 0 || this.height === 0) return
    const aspect = state.aspect
    const halfH = Math.tan((15 * Math.PI) / 180) * state.camZ
    const half: [number, number] = [halfH * aspect, halfH]

    // MVP = Perspective * RotY(-yaw) * Translate(0,0,-camZ) * Scene
    const f = 1 / Math.tan((15 * Math.PI) / 180)
    const near = 0.1
    const far = 60
    const perspective = new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0,
    ])
    const yaw = state.yaw
    const rotY = new Float32Array([
      Math.cos(yaw), 0, Math.sin(yaw), 0,
      0, 1, 0, 0,
      -Math.sin(yaw), 0, Math.cos(yaw), 0,
      0, 0, 0, 1,
    ])
    const translateCam = new Float32Array([
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, -state.camZ, 1,
    ])
    const sceneScale = state.sceneScale
    const sceneMatrix = new Float32Array([
      sceneScale, 0, 0, 0,
      0, sceneScale, 0, 0,
      0, 0, sceneScale, 0,
      state.sceneOffset[0], state.sceneOffset[1], 0, 1,
    ])
    const multiply = (a: Float32Array, b: Float32Array) => {
      const out = new Float32Array(16)
      for (let column = 0; column < 4; column += 1) {
        for (let row = 0; row < 4; row += 1) {
          let sum = 0
          for (let k = 0; k < 4; k += 1) {
            sum += a[k * 4 + row] * b[column * 4 + k]
          }
          out[column * 4 + row] = sum
        }
      }
      return out
    }
    const mvp = multiply(perspective, multiply(rotY, multiply(translateCam, sceneMatrix)))

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo)
    gl.viewport(0, 0, this.width, this.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.disable(gl.DEPTH_TEST)

    // Bokeh behind threads.
    if (state.bokehAlpha > 0.001) {
      gl.useProgram(this.bokehProgram.program)
      const set = (name: string, fn: (loc: WebGLUniformLocation) => void) => {
        const loc = this.uniform(this.bokehProgram, name)
        if (loc) fn(loc)
      }
      set('uMVP', (loc) => gl.uniformMatrix4fv(loc, false, mvp))
      set('uTime', (loc) => gl.uniform1f(loc, state.time))
      set('uAlpha', (loc) => gl.uniform1f(loc, state.bokehAlpha))
      set('uHalfW', (loc) => gl.uniform1f(loc, half[0]))
      set('uHalfH', (loc) => gl.uniform1f(loc, half[1]))
      set('uScale', (loc) => gl.uniform1f(loc, this.dpr))
      gl.bindVertexArray(this.bokeh.vao)
      gl.drawArrays(gl.POINTS, 0, this.bokeh.count)
    }

    const drawFan = (fan: FanUniforms, ribbons: RibbonBuffers) => {
      if (fan.alpha <= 0.001) return
      this.setFanUniforms(state, fan, mvp, half)
      const frag = this.threadProgram
      gl.useProgram(frag.program)
      const setFragColor = (name: string, value: [number, number, number]) => {
        const loc = this.uniform(frag, name)
        if (loc) gl.uniform3f(loc, value[0], value[1], value[2])
      }
      setFragColor('uHighlight', HIGHLIGHT)
      setFragColor('uCyan', CYAN)
      setFragColor('uDeepA', DEEP_A)
      setFragColor('uDeepB', DEEP_B)
      this.drawRibbons(ribbons)
    }

    drawFan(state.hero, this.heroRibbons)
    drawFan(state.brush, this.brushRibbons)
    drawFan(state.beam, this.beamRibbons)

    const drawBeads = (fan: FanUniforms, beads: RibbonBuffers, glow: number) => {
      if (glow <= 0.001 || fan.alpha <= 0.001) return
      gl.useProgram(this.beadProgram.program)
      const program = this.beadProgram
      const set1f = (name: string, value: number) => {
        const loc = this.uniform(program, name)
        if (loc) gl.uniform1f(loc, value)
      }
      const set2f = (name: string, value: [number, number]) => {
        const loc = this.uniform(program, name)
        if (loc) gl.uniform2f(loc, value[0], value[1])
      }
      const mvpLoc = this.uniform(program, 'uMVP')
      if (mvpLoc) gl.uniformMatrix4fv(mvpLoc, false, mvp)
      set2f('uOrigin', fan.origin)
      set2f('uHalf', half)
      set1f('uTime', state.time)
      set1f('uLen', fan.len)
      set1f('uSpread', fan.spread)
      set1f('uDroop', fan.droop)
      set1f('uWaveAmp', fan.waveAmp)
      set1f('uCurl', fan.curl)
      set1f('uRoll', fan.roll)
      set1f('uHorn', fan.horn)
      set1f('uCamZ', state.camZ)
      set1f('uPixelWorld', (2 * half[1]) / Math.max(this.height, 1))
      set1f('uWallX', fan.wallX)
      set1f('uGlow', glow)
      set1f('uScale', this.dpr)
      gl.bindVertexArray(beads.vao)
      gl.drawArrays(gl.POINTS, 0, beads.count)
    }

    drawBeads(state.hero, this.heroBeads, state.heroGlow)
    drawBeads(state.brush, this.brushBeads, state.brushGlow)

    // Iris.
    if (state.iris.alpha > 0.001) {
      gl.useProgram(this.irisProgram.program)
      const program = this.irisProgram
      const set1f = (name: string, value: number) => {
        const loc = this.uniform(program, name)
        if (loc) gl.uniform1f(loc, value)
      }
      const set2f = (name: string, value: [number, number]) => {
        const loc = this.uniform(program, name)
        if (loc) gl.uniform2f(loc, value[0], value[1])
      }
      const set3f = (name: string, value: [number, number, number]) => {
        const loc = this.uniform(program, name)
        if (loc) gl.uniform3f(loc, value[0], value[1], value[2])
      }
      const mvpLoc = this.uniform(program, 'uMVP')
      if (mvpLoc) gl.uniformMatrix4fv(mvpLoc, false, mvp)
      set1f('uTime', state.time)
      set1f('uInnerR', state.iris.innerR)
      set1f('uOuterR', state.iris.outerR)
      set1f('uTilt', state.iris.tilt)
      set1f('uAlpha', state.iris.alpha)
      set1f('uWidth', state.iris.width)
      set1f('uPixelWorld', (2 * half[1]) / Math.max(this.height, 1))
      set2f('uCenter', state.iris.center)
      set3f('uHighlight', HIGHLIGHT)
      set3f('uCyan', CYAN)
      set3f('uDeepB', DEEP_B)
      gl.bindVertexArray(this.irisRibbons.vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 22, this.irisRibbons.count)
    }

    // Bloom: level 1 at 1/4 (two passes), level 2 at 1/8 (two passes).
    const [q0, q1, e0, e1] = this.blurTargets
    if (q0 && q1 && e0 && e1) {
      this.blurPass(this.sceneTex, q0, 1, 0)
      this.blurPass(q0.tex, q1, 0, 1)
      this.blurPass(q1.tex, e0, 1, 0)
      this.blurPass(e0.tex, e1, 0, 1)
    }

    // Composite to screen.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.width, this.height)
    gl.disable(gl.BLEND)
    gl.useProgram(this.compositeProgram.program)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTex)
    const sharpLoc = this.uniform(this.compositeProgram, 'uSharp')
    if (sharpLoc) gl.uniform1i(sharpLoc, 0)
    if (q1 && e1) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, q1.tex)
      const blurALoc = this.uniform(this.compositeProgram, 'uBlurA')
      if (blurALoc) gl.uniform1i(blurALoc, 1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, e1.tex)
      const blurBLoc = this.uniform(this.compositeProgram, 'uBlurB')
      if (blurBLoc) gl.uniform1i(blurBLoc, 2)
    }
    const stageLoc = this.uniform(this.compositeProgram, 'uStage')
    if (stageLoc) {
      const stage = hexToLinear(STAGE_HEX)
      gl.uniform3f(stageLoc, stage[0], stage[1], stage[2])
    }
    gl.bindVertexArray(this.fullscreenVao)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0)
  }

  dispose() {
    const gl = this.gl
    const programs = [
      this.threadProgram,
      this.beadProgram,
      this.bokehProgram,
      this.irisProgram,
      this.blurProgram,
      this.compositeProgram,
    ]
    programs.forEach(({ program }) => gl.deleteProgram(program))
    gl.deleteFramebuffer(this.sceneFbo)
    gl.deleteTexture(this.sceneTex)
    this.blurTargets.forEach((target) => {
      gl.deleteFramebuffer(target.fbo)
      gl.deleteTexture(target.tex)
    })
    gl.deleteVertexArray(this.fullscreenVao)
    const buffers: Array<RibbonBuffers | { buffer: WebGLBuffer }> = [
      this.heroRibbons,
      this.brushRibbons,
      this.beamRibbons,
      this.heroBeads,
      this.brushBeads,
      this.irisRibbons,
      this.bokeh,
    ]
    buffers.forEach((entry) => {
      if ('vao' in entry) gl.deleteVertexArray(entry.vao)
      if ('seed1' in entry) gl.deleteBuffer(entry.seed1)
      if ('seed2' in entry) gl.deleteBuffer(entry.seed2)
      if ('buffer' in entry) gl.deleteBuffer(entry.buffer)
    })
    // Note: do not loseContext() here — React Strict Mode remounts effects
    // on the same canvas in development, and a lost context cannot be reused.
  }
}
