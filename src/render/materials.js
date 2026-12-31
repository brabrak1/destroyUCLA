// The one material every structure is drawn with. It paints brick, tile, stone and whole facades
// (windows, floor bands, cornices) in the shader, and leaves out any pixel whose cell is destroyed.
import * as THREE from 'three';
import { STYLES, STYLE_NAMES } from '../build/styles.js';
import { PUSH } from '../sim/voxels.js';
import { ATLAS_W } from './cells-texture.js';

const VERT_DECL = `
attribute float structure; attribute float kind; attribute vec4 face;
uniform highp sampler2D cellTable;
varying vec3 vP; varying vec3 vN; varying vec4 vFace; flat varying int vS; flat varying int vKind;`;
const VERT = `
vP = position; vN = normal; vFace = face; vKind = int(kind + .5);
vS = structure < -.5 ? -1 : (texelFetch(cellTable, ivec2(2, int(structure + .5)), 0).w > .5 ? int(structure + .5) : -1);`;
const CUT = `
uniform highp usampler2D cellHp; uniform highp sampler2D cellTable;
varying vec3 vP; varying vec3 vN; varying vec4 vFace; flat varying int vS; flat varying int vKind;
float cellHurt = 0.;
uint cellAt(vec3 p, vec4 a, vec4 b, vec4 d) { // 0 = no cell here, 1 = destroyed, more = standing
  vec2 q = p.xz - a.xy;
  ivec3 i = ivec3(floor(vec3(q.x * a.z + q.y * a.w - b.x, p.y - b.z, -q.x * a.w + q.y * a.z - b.y) / b.w));
  if (any(lessThan(i, ivec3(0))) || i.x >= int(d.x) || i.z >= int(d.y) || i.y >= int(d.z)) return 0u;
  int k = int(d.w) - 1 + i.x + int(d.x) * (i.z + int(d.y) * i.y), t = k / 4;
  return texelFetch(cellHp, ivec2(t % ${ATLAS_W}, t / ${ATLAS_W}), 0)[k % 4];
}
void cutCells() {
  if (vS < 0) return;
  vec4 a = texelFetch(cellTable, ivec2(0, vS), 0), b = texelFetch(cellTable, ivec2(1, vS), 0), d = texelFetch(cellTable, ivec2(2, vS), 0); vec3 n = normalize(vN);
  uint h = cellAt(vP - n * ${PUSH.toFixed(2)}, a, b, d);
  // gone with its own cell, or with the cell it stands in: a step or moulding just over a cell line must not be left hanging
  if (h == 1u || cellAt(vP - n * .02, a, b, d) == 1u) discard;
  if (h > 1u) cellHurt = 1. - float(h - 1u) / 254.;
}`;
const N = STYLE_NAMES.length;
const PAINT = `
uniform vec4 styA[${N}]; uniform vec4 styB[${N}]; uniform vec3 styTrim[${N}]; uniform vec3 styGlass[${N}];
float hash2(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
float shine = 0.;
vec3 brickwork(vec3 c, vec2 p) {
  float w = max(fwidth(p.x), fwidth(p.y)), near = 1. - smoothstep(.008, .034, w); float r = floor(p.y / .08);
  vec2 q = vec2(p.x / .24 + mod(r, 2.) * .5, p.y / .08); vec2 f = fract(q), e = vec2(.012 / .24, .012 / .08) + w * vec2(4., 12.) * .5;
  float joint = max(1. - smoothstep(e.x * .5, e.x, min(f.x, 1. - f.x)), 1. - smoothstep(e.y * .5, e.y, min(f.y, 1. - f.y)));
  c *= 1. + (hash2(floor(q)) - .5) * .28 * near + (noise2(p * .35) - .5) * .1;
  return mix(c, vec3(.72, .66, .57), joint * .5 * near);
}
vec3 tiles(vec3 c, vec2 p) {
  float w = fwidth(p.x) + fwidth(p.y), near = 1. - smoothstep(.06, .3, w); vec2 f = fract(p / vec2(.28, .38));
  return c * (1. - near * (.35 * smoothstep(.3, .5, abs(f.x - .5)) + .25 * smoothstep(.8, 1., f.y)) + (hash2(floor(p / vec2(.28, .38))) - .5) * .25 * near + (noise2(p * .3) - .5) * .16);
}
vec3 facade(vec3 wall, int s, vec4 f) {
  vec4 A = styA[s], B = styB[s]; float L = f.z, H = f.w, u = f.x, v = f.y, px = max(fwidth(u), fwidth(v)) + 1e-4;
  vec3 base = B.w > .5 ? brickwork(wall, vec2(u, v)) : wall * (1. + (noise2(vec2(u, v) * .5) - .5) * .1 + (noise2(vec2(u, v) * 6.) - .5) * .06);
  float n = max(1., floor(H / A.y + .35)), sh = H / n, fl = clamp(floor(v / sh), 0., n - 1.);
  vec3 c = base;
  if (B.y > 0. && v > .3) { float d = abs(v - floor(v / sh + .5) * sh); c = mix(c, styTrim[s], (1. - smoothstep(B.y * .5 - px * .5, B.y * .5 + px * .5, d)) * step(.5, floor(v / sh + .5))); }
  c = mix(c, styTrim[s] * .96, max(smoothstep(-px, px, v - H + min(.55, H * .1)), 1. - smoothstep(-px, px, v - .7)) * step(3., H));
  if (L > 1.7 && H > 2.4 && v > 0.) {
    float m = max(1., floor(L / A.x + .5)), bw = L / m, bi = clamp(floor(u / bw), 0., m - 1.);
    vec2 hw = vec2(bw * A.z, sh * A.w) * .5, q = vec2(u - (bi + .5) * bw, v - (fl + .53) * sh);
    bool top = fl > n - 1.5 && B.x > .5; float d;
    if (top && q.y > hw.y - hw.x) d = length(vec2(q.x, q.y - (hw.y - hw.x))) - hw.x; else d = max(abs(q.x) - hw.x, abs(q.y) - hw.y);
    float win = 1. - smoothstep(-px * .6, px * .6, d);
    if (B.z > 0.) c = mix(c, styTrim[s], (1. - smoothstep(B.z - px * .5, B.z + px * .5, d)) * (1. - win));
    if (win > 0.) {
      float r = hash2(vec2(bi, fl) + floor(vP.xz * .02)); vec3 g = styGlass[s] * (.65 + .6 * r);
      vec3 V = normalize(cameraPosition - vP); vec3 R = reflect(-V, normalize(vN)); float fr = .12 + .75 * pow(1. - max(0., dot(V, normalize(vN))), 3.);
      if (s != ${STYLE_NAMES.indexOf('parking')}) {
        g = mix(g, mix(vec3(.45, .5, .5), vec3(.5, .68, .9), smoothstep(-.1, .5, R.y)), fr); shine = win;
        float mx = max(1., floor(hw.x * 2. / .95 + .5)), my = max(1., floor(hw.y * 2. / 1.3 + .5)); vec2 mm = (q + hw) / (hw * 2.) * vec2(mx, my); vec2 me = abs(fract(mm + .5) - .5) * hw * 2. / vec2(mx, my);
        g = mix(g, styTrim[s] * .8, (1. - smoothstep(.03, .03 + px, min(me.x, me.y))) * (1. - smoothstep(.1, .35, px)));
      } else { g += vec3(.5, .48, .44) * .5 * (1. - smoothstep(.02, .3, abs(q.y + hw.y - .1))); }
      g *= mix(.45, 1., smoothstep(0., .28, hw.y - q.y)) ; // the lintel's shadow: the glass is set back
      c = mix(c, g, win);
    }
  }
  return c;
}
vec3 paint(vec3 c) {
  if (vKind >= 10) return facade(c, vKind - 10, vFace);
  if (vKind == 1) return brickwork(c, vFace.xy);
  if (vKind == 3) return tiles(c, vFace.xy);
  if (vKind == 2) return c * (1. + (noise2(vFace.xy * 1.3) - .5) * .12 + (noise2(vP.xz * 9. + vP.y * 7.) - .5) * .06);
  if (vKind == 4) return c * (1. + (noise2(vP.xz * .25) - .5) * .16 + (noise2(vP.xz * 7.) - .5) * .12);
  return c;
}`;

export function createMaterials(textures) {
  const S = STYLE_NAMES.map((n) => STYLES[n]);
  const uniforms = {
    cellHp: { value: textures.cells }, cellTable: { value: textures.table },
    styA: { value: S.map((s) => new THREE.Vector4(s.bay, s.storey, s.win[0], s.win[1])) }, styB: { value: S.map((s) => new THREE.Vector4(s.arch, s.band, s.frame, s.brick)) },
    styTrim: { value: S.map((s) => s.trim) }, styGlass: { value: S.map((s) => s.glass) },
  };
  const vertex = (v) => v.replace('#include <common>', `#include <common>\n${VERT_DECL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms); sh.vertexShader = vertex(sh.vertexShader).replace('#include <color_vertex>', 'vColor = vec4(color.rgb * color.rgb, 1.); // stored as square roots');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}\n${PAINT}`)
      .replace('void main() {', 'void main() {\ncutCells();')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = gl_FrontFacing ? paint(diffuseColor.rgb) : vec3(.62, .57, .49) * (1. + (noise2(vP.xz * 1.7 + vP.y) - .5) * .12); // plaster on the inside
        if (cellHurt > 0.) { float k = smoothstep(.48, .5, noise2(vP.xz * 2.3 + vP.y * 1.7) * .5 + .5 * noise2(vec2(vP.x + vP.z, vP.y) * 5.)); diffuseColor.rgb *= 1. - cellHurt * (.35 + .5 * k); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .25, shine);');
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { cellHp: uniforms.cellHp, cellTable: uniforms.cellTable }); sh.vertexShader = vertex(sh.vertexShader);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${CUT}`).replace('void main() {', 'void main() {\ncutCells();');
  };
  return { material, depth, uniforms };
}
