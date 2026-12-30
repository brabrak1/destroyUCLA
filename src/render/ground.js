// The ground: real terrain in 128 m tiles, finer near the camera, coloured from the map and the 2024 aerial photo.
import * as THREE from 'three';
import { sites } from '../build/campus.js';

// Drake Stadium's track, measured on the 2024 aerial photo, metres from its centre: nine lanes round two half circles, longer straights
// for the sprints, and blue ends inside the curves
const TRACK = `
      vec2 tp = vG.xz - vec2(-562.5, 40.5), ta = abs(tp); if (max(ta.x - 52., ta.y - 107.) < 0.) {
        const float R0 = 40.1, LANE = 1.22; float tr = length(vec2(tp.x, max(ta.y - 36.6, 0.))) - R0, w9 = LANE * 9., soft = max(px, .04);
        float west = step(tp.x, 0.), reach = tp.y < 0. ? mix(73., 104., west) : mix(73.5, 82., west), sx = ta.x - R0;
        float oval = smoothstep(-soft, soft, min(tr, w9 - tr)), ends = smoothstep(-soft, soft, min(-tr, ta.y - 57.7)), straight = smoothstep(-soft, soft, min(min(sx, w9 - sx), min(reach - ta.y, ta.y - 30.)));
        float o = oval > .5 ? tr : sx, line = 1. - smoothstep(.025, .025 + max(px, .02), abs(o - floor(o / LANE + .5) * LANE));
        vec3 blue = vec3(.055, .2, .47) * (1. + (fine - .5) * .14 * near + (mid - .5) * .06);
        g = mix(g, blue * .93, ends); g = mix(g, mix(blue, vec3(.72, .75, .76), line * max(oval, straight) * clamp(.09 / max(px, .09), 0., 1.) * .85), max(oval, straight));
      }`;

// The three courts in Straus Stadium, from the same photo: blue, with white lines and a green surround. cp: metres from the middle court's centre
const COURTS = `
      vec2 cp = vG.xz - vec2(-560.2, 223.7); if (cp.x > -29.8 && cp.x < 27.2 && abs(cp.y) < 18.6) {
        cp.x -= clamp(floor(cp.x / 19.4 + .5), -1., 1.) * 19.4; vec2 ca = abs(cp); float wide = .05 + max(px, .02), fade = clamp(.1 / max(px, .1), 0., 1.) * .85;
        float outer = max(ca.x - 5.485, ca.y - 11.885), edges = min(abs(outer), max(abs(ca.x - 4.115), ca.y - 11.885)), service = min(max(abs(ca.y - 6.4), ca.x - 4.115), max(ca.x, ca.y - 6.4));
        g = mix(vec3(.075, .19, .11), vec3(.045, .13, .36), 1. - smoothstep(-px, px, outer)) * (1. + (fine - .5) * .12 * near);
        g = mix(g, vec3(.75), (1. - smoothstep(.03, wide, min(edges, service))) * fade); g = mix(g, vec3(.09), (1. - smoothstep(.06, .06 + wide, ca.y)) * step(ca.x, 6.4) * .8);
      }`;

const TILE = 128, LEVELS = [[1, 150], [2, 330], [4, 800], [8, Infinity]]; // [metres between points, up to this distance]

export function createGround(terrain, data, { weights, aerial }) {
  const group = new THREE.Group(), [x0, z0, x1, z1] = data.extent, tiles = [], indexes = new Map();
  for (const t of [weights, aerial]) { t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; }
  weights.colorSpace = THREE.NoColorSpace; aerial.colorSpace = THREE.SRGBColorSpace;
  const within = (r, x, z) => { let hit = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit; return hit; };
  // Under an outdoor landmark the ground is only seen through a hole, so it is earth there, whatever the map paints.
  // A site's .earth = [flat rings] says where, in world metres; its footprint otherwise. Kept 0.15 m inside the edge.
  const places = sites(data), rings = places.flatMap((d) => d.earth ?? d.footprint), at = (o) => rings.flatMap((r) => r.filter((_, i) => i % 2 === o)), STEP = 0.25;
  const mx = Math.min(...at(0)) - 1, mz = Math.min(...at(1)) - 1, mw = Math.ceil((Math.max(...at(0)) + 1 - mx) / STEP), mh = Math.ceil((Math.max(...at(1)) + 1 - mz) / STEP), mask = new Uint8Array(mw * mh);
  for (const q of rings) {
    const X = q.filter((_, i) => i % 2 === 0), Z = q.filter((_, i) => i % 2), i0 = Math.floor((Math.min(...X) - mx) / STEP), i1 = Math.ceil((Math.max(...X) - mx) / STEP), j0 = Math.floor((Math.min(...Z) - mz) / STEP), j1 = Math.ceil((Math.max(...Z) - mz) / STEP);
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const x = mx + (i + 0.5) * STEP, z = mz + (j + 0.5) * STEP; if ([[-0.15, 0], [0.15, 0], [0, -0.15], [0, 0.15]].every(([a, b]) => rings.some((o) => within(o, x + a, z + b)))) mask[j * mw + i] = 255; }
  }
  const earth = new THREE.DataTexture(mask, mw, mh, THREE.RedFormat); earth.magFilter = earth.minFilter = THREE.LinearFilter; earth.unpackAlignment = 1; earth.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { weights: { value: weights }, aerial: { value: aerial }, earth: { value: earth }, earthBox: { value: new THREE.Vector4(mx, mz, mw * STEP, mh * STEP) }, extent: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG; uniform sampler2D weights, aerial, earth; uniform vec4 extent, earthBox;
      float gh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `
      vec2 uv = (vG.xz - extent.xy) / extent.zw; vec3 w = texture2D(weights, uv).rgb, photo = texture2D(aerial, uv).rgb;
      float px = max(fwidth(vG.x), fwidth(vG.z)), e = clamp(px * .8, .06, .5), near = 1. - smoothstep(.04, .35, px);
      float road = smoothstep(.5 - e, .5 + e, w.r), green = smoothstep(.5 - e, .5 + e, w.g + (gn(vG.xz * 5.) - .5) * .25 * near), path = smoothstep(.5 - e, .5 + e, w.b);
      float fine = gn(vG.xz * 14.), mid = gn(vG.xz * 1.1), lum = dot(photo, vec3(.3, .59, .11));
      vec3 grass = mix(vec3(.075, .135, .03), vec3(.17, .22, .06), mid * .6 + .4 * gn(vG.xz * .13)) * (1. + (fine - .5) * .9 * near);
      grass = mix(grass, vec3(.2, .17, .09), smoothstep(.62, .85, gn(vG.xz * .21 + 9.)) * .4);
      vec3 pave = vec3(.45, .41, .35) * (1. + (fine - .5) * .16 * near); vec2 j = abs(fract(vG.xz / 1.5) - .5) * 1.5; pave *= 1. - .22 * near * (1. - smoothstep(.0, .03 + px, .75 - max(j.x, j.y)));
      vec3 bare = mix(vec3(.37, .345, .3), photo * 1.25, .45) * (1. + (mid - .5) * .16 + (fine - .5) * .14 * near);
      vec3 tar = vec3(.085, .087, .092) * (1. + (fine - .5) * .4 * near + (mid - .5) * .25);
      vec3 g = bare; g = mix(g, grass, green); g = mix(g, pave, path); g = mix(g, tar, road);
      float curb = smoothstep(.5 - e - .16, .5 - e, w.r) * (1. - smoothstep(.5 + e, .5 + e + .1, w.r)); g = mix(g, vec3(.5, .48, .44), curb * .7 * near);
      g *= mix(1., clamp(.55 + lum * 2.2, .7, 1.25), .5);
      ${TRACK}
      ${COURTS}
      vec2 ev = (vG.xz - earthBox.xy) / earthBox.zw; float dug = step(0., min(min(ev.x, ev.y), min(1. - ev.x, 1. - ev.y))) * smoothstep(.4, .6, texture2D(earth, ev).r);
      g = mix(g, vec3(.147, .082, .040) * (1. + (mid - .5) * .3 + (fine - .5) * .35 * near), dug); // #6B5138
      vec2 edge = min(vG.xz - extent.xy, extent.xy + extent.zw - vG.xz); if (min(edge.x, edge.y) < 0.) g = vec3(.2, .2, .15);
      diffuseColor.rgb = g;`);
  };
  function geometry(tx, tz, s) {
    const n = Math.floor(TILE / s) + 1, m = n + 2, P = new Float32Array(m * m * 3), N = new Float32Array(m * m * 3); // one extra ring hangs down as a skirt
    let mid = 0;
    for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k++) {
      const a = Math.max(0, Math.min(n - 1, i - 1)), b = Math.max(0, Math.min(n - 1, j - 1)), x = Math.min(x1, tx + a * s), z = Math.min(z1, tz + b * s), skirt = i === 0 || j === 0 || i === m - 1 || j === m - 1;
      const y = terrain.heightAt(x, z), d = Math.max(1, s * 0.75), nx = terrain.heightAt(x - d, z) - terrain.heightAt(x + d, z), nz = terrain.heightAt(x, z - d) - terrain.heightAt(x, z + d), l = Math.hypot(nx, 2 * d, nz);
      P.set([x, skirt ? y - 1 - s * 0.6 : y, z], k * 3); N.set([nx / l, (2 * d) / l, nz / l], k * 3); mid += y;
    }
    if (!indexes.has(s)) { const I = []; for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } indexes.set(s, new THREE.BufferAttribute(m * m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(indexes.get(s)); g.computeBoundingSphere(); return g;
  }
  for (let z = z0; z < z1 - 1; z += TILE) for (let x = x0; x < x1 - 1; x += TILE) { const mesh = new THREE.Mesh(undefined, material); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; group.add(mesh); tiles.push({ x, z, mesh, level: -1, made: [] }); }
  function update(cam, budget = 3) { // finer tiles as they come near, a few a frame
    for (const t of tiles) {
      const d = Math.hypot(Math.max(t.x - cam.x, 0, cam.x - t.x - TILE), Math.max(t.z - cam.z, 0, cam.z - t.z - TILE), Math.max(0, cam.y - 60) * 0.5), want = LEVELS.findIndex(([, far]) => d < far);
      if (want === t.level || (t.level >= 0 && Math.abs(want - t.level) === 1 && Math.abs(d - LEVELS[Math.min(want, t.level)][1]) < 8)) continue; // no flicker at the border
      if (!t.made[want]) { if (budget-- <= 0) continue; t.made[want] = geometry(t.x, t.z, LEVELS[want][0]); }
      t.mesh.geometry = t.made[want]; t.level = want;
      if (want > 0 && t.made[0]) { t.made[0].dispose(); t.made[0] = null; }
    }
  }
  // the land beyond the survey, so the horizon is not an edge
  const ring = [], rim = (k, r) => { const a = (k / 64) * Math.PI * 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(a), s = Math.sin(a), f = Math.min((x1 - x0) / 2 / Math.max(1e-6, Math.abs(c)), (z1 - z0) / 2 / Math.max(1e-6, Math.abs(s))); const x = cx + c * f, z = cz + s * f, y = terrain.heightAt(x, z); return r ? [cx + c * (f + 2600), y * 0.6, cz + s * (f + 2600)] : [x, y - 0.4, z]; };
  for (let k = 0; k < 64; k++) { const a = rim(k, 0), b = rim(k + 1, 0), c = rim(k + 1, 1), d = rim(k, 1); ring.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const far = new THREE.BufferGeometry(); far.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3)); far.computeVertexNormals(); const land = new THREE.Mesh(far, new THREE.MeshStandardMaterial({ color: '#7c7a5e', roughness: 1, side: THREE.DoubleSide })); group.add(land);
  // pools and fountains
  const water = []; const own = places.map((d) => d.center); // an outdoor landmark standing in a mapped pool brings its own water
  for (const r of data.pools) { if (own.some(([x, z]) => within(r, x, z))) continue; const v = []; for (let i = 0; i < r.length; i += 2) v.push(new THREE.Vector2(r[i], r[i + 1])); let y = -1e9; for (const p of v) y = Math.max(y, terrain.heightAt(p.x, p.y)); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { const q = f.map((k) => v[k]), cr = (q[1].x - q[0].x) * (q[2].y - q[0].y) - (q[1].y - q[0].y) * (q[2].x - q[0].x); for (const p of cr > 0 ? [q[0], q[2], q[1]] : q) water.push(p.x, y + 0.08, p.y); } }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(water, 3)); wg.computeVertexNormals(); group.add(new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: '#3fa3c4', roughness: 0.12 })));
  return { group, update, tiles };
}
