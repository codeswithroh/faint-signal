import { Color, DoubleSide, ShaderMaterial, Vector2, Vector3 } from "three";
import { INK } from "./palette.ts";

export const inkUniforms = {
  night: { value: 0 },
  time: { value: 0 },
  scale: { value: 1 },
  draw: { value: 1 },
  resolution: { value: new Vector2(1, 1) },
  sun: { value: new Vector3(0.55, 0.8, 0.35).normalize() },
  paper: { value: new Color(INK.paper) },
  line: { value: new Color(INK.line) },
  nightPaper: { value: new Color(INK.night) },
  nightLine: { value: new Color(INK.nightLine) },
  focus: { value: new Vector3(0, 0, 0) },
  fog: { value: new Vector2(60, 150) },
};

const DUSK = `
uniform float night;
uniform vec2 resolution;
float dusk() { return smoothstep(0.0, 0.3, night * 1.3 - (1.0 - gl_FragCoord.y / resolution.y)); }`;

const FILL_VERTEX = `
attribute vec3 tint;
attribute float shade;
varying vec3 vTint;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vShade;
varying float vDepth;
void main() {
  vec4 local = vec4(position, 1.0);
  vec3 turned = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    turned = mat3(instanceMatrix) * normal;
  #endif
  vec4 world = modelMatrix * local;
  vTint = tint;
  vShade = shade;
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * turned);
  vec4 view = viewMatrix * world;
  vDepth = -view.z;
  gl_Position = projectionMatrix * view;
}`;

const FILL_FRAGMENT = `${DUSK}
uniform float draw;
uniform float scale;
uniform vec3 sun;
uniform vec3 paper;
uniform vec3 line;
uniform vec3 nightPaper;
uniform vec3 nightLine;
uniform vec2 fog;
varying vec3 vTint;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vShade;
varying float vDepth;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float stroke(vec2 p, float angle, float gap, float weight) {
  vec2 q = vec2(p.x * cos(angle) + p.y * sin(angle), p.y * cos(angle) - p.x * sin(angle));
  float wobble = (noise(q * vec2(0.012, 0.05)) - 0.5) * gap * 0.9;
  float d = abs(fract((q.y + wobble) / gap) - 0.5) * gap;
  float broken = smoothstep(0.16, 0.3, noise(vec2(q.x * 0.02, floor((q.y + wobble) / gap) * 7.3)));
  return (1.0 - smoothstep(weight, weight + 0.9, d)) * broken;
}
void main() {
  float night = dusk();
  vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
  float light = dot(n, sun) * 0.5 + 0.5;
  float dark = clamp(1.0 - light, 0.0, 1.0);
  vec2 p = gl_FragCoord.xy / scale;
  float ink = 0.0;
  if (vShade < 0.5 || vShade > 2.5) {
    ink = max(ink, stroke(p, 0.9, 6.0, 0.35) * smoothstep(0.5, 0.62, dark) * 0.75);
    ink = max(ink, stroke(p, -0.55, 5.0, 0.4) * smoothstep(0.72, 0.84, dark) * 0.85);
  }
  float kept = vShade > 2.5 ? 0.92 : 0.16;
  vec3 dusk = mix(nightPaper, vTint, kept);
  if (vShade > 1.5 && vShade < 2.5) dusk = mix(vec3(1.0, 0.78, 0.38), nightPaper, step(0.62, hash(floor(vWorld.xz * 0.31))));
  vec3 tint = mix(vTint, dusk, night);
  vec3 pen = mix(line, nightLine, night);
  float far = smoothstep(fog.x, fog.y, vDepth);
  vec3 color = mix(tint, pen, ink * (1.0 - far * 0.85));
  color = mix(color, mix(paper, nightPaper, night), far * 0.8);
  gl_FragColor = vec4(mix(paper, color, smoothstep(0.35, 1.0, draw)), 1.0);
}`;

export const fillMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: inkUniforms,
    vertexShader: FILL_VERTEX,
    fragmentShader: FILL_FRAGMENT,
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
  });

const LINE_VERTEX = `
attribute vec3 from;
attribute vec3 to;
attribute float weight;
attribute float seed;
uniform vec2 resolution;
uniform float scale;
uniform float draw;
varying float vDepth;
varying float vSide;
varying float vAlong;
varying float vSeed;
varying float vWidth;
void main() {
  vec4 a = viewMatrix * modelMatrix * vec4(from, 1.0);
  vec4 b = viewMatrix * modelMatrix * vec4(to, 1.0);
  float near = -0.12;
  if (a.z > near && b.z < near) a = mix(b, a, (near - b.z) / (a.z - b.z));
  if (b.z > near && a.z < near) b = mix(a, b, (near - a.z) / (b.z - a.z));
  a.xyz *= 1.0 - 0.0012 - 0.02 / max(-a.z, 1.0);
  b.xyz *= 1.0 - 0.0012 - 0.02 / max(-b.z, 1.0);
  vec4 ca = projectionMatrix * a;
  vec4 cb = projectionMatrix * b;
  vec2 sa = ca.xy / ca.w * resolution * 0.5;
  vec2 sb = cb.xy / cb.w * resolution * 0.5;
  vec2 along = sb - sa;
  float span = max(length(along), 0.0001);
  along /= span;
  vec2 across = vec2(-along.y, along.x);
  float reach = clamp(draw * 1.6 - seed * 0.6, 0.0, 1.0);
  float t = position.x * reach;
  vec4 clip = mix(ca, cb, t);
  vDepth = -mix(a.z, b.z, t);
  float shrink = clamp(26.0 / max(vDepth, 1.0), 0.35, 1.0);
  float width = weight * scale * shrink;
  vWidth = width;
  vSide = position.y;
  vAlong = t * span;
  vSeed = seed;
  float overshoot = (position.x - 0.5) * 2.0 * min(1.5, span * 0.05) * scale;
  float bow = sin(t * 3.14159) * (seed - 0.5) * min(span * 0.018, 2.6);
  vec2 shift = across * (position.y * (width * 0.5 + 1.0) + bow) + along * overshoot * step(0.99, reach);
  clip.xy += shift / resolution * 2.0 * clip.w;
  gl_Position = reach <= 0.0 || (a.z > near && b.z > near) ? vec4(2.0, 2.0, 2.0, 1.0) : clip;
}`;

const LINE_FRAGMENT = `${DUSK}
uniform vec3 line;
uniform vec3 nightLine;
uniform vec3 paper;
uniform vec3 nightPaper;
uniform vec2 fog;
varying float vDepth;
varying float vSide;
varying float vAlong;
varying float vSeed;
varying float vWidth;
void main() {
  float night = dusk();
  float half_ = vWidth * 0.5;
  float pressure = 0.82 + 0.18 * sin(vAlong * 0.05 + vSeed * 40.0);
  float d = abs(vSide) * (half_ + 1.0);
  float alpha = 1.0 - smoothstep(half_ * pressure - 0.5, half_ * pressure + 0.5, d);
  float far = smoothstep(fog.x, fog.y, vDepth);
  vec3 color = mix(mix(line, nightLine, night), mix(paper, nightPaper, night), far * 0.75);
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(color, alpha);
}`;

export const lineMaterial = (): ShaderMaterial =>
  new ShaderMaterial({ uniforms: inkUniforms, vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, transparent: true, depthWrite: false, side: DoubleSide });

const SKY_FRAGMENT = `${DUSK}
uniform vec3 paper;
uniform vec3 nightPaper;
uniform vec3 nightLine;
uniform float time;
uniform float scale;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  float dark = dusk();
  vec2 p = gl_FragCoord.xy / scale;
  vec2 cell = floor(p / 46.0);
  vec2 spot = (cell + 0.2 + 0.6 * vec2(hash(cell), hash(cell + 7.0))) * 46.0;
  float star = step(0.62, hash(cell + 3.0)) * (1.0 - smoothstep(0.5, 1.6, length(p - spot)));
  star *= 0.6 + 0.4 * sin(time * 1.5 + hash(cell) * 40.0);
  gl_FragColor = vec4(mix(paper, mix(nightPaper, nightLine, star), dark), 1.0);
}`;

export const skyMaterial = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: inkUniforms,
    vertexShader: "void main() { gl_Position = vec4(position.xy * 2.0, 1.0, 1.0); }",
    fragmentShader: SKY_FRAGMENT,
    depthWrite: false,
    depthTest: false,
  });
