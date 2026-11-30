// Modelling kit. Everything is procedural: no model files, no image textures.
// Work in real units (here 1 unit = 1 cm) so parts fit each other without
// guessing, and name the points other things attach to with anchor().
//
// The house shape is SOFT: outlines have rounded corners and every solid has
// a small bevel where its faces meet. A soft edge catches a highlight, keeps
// the ink line calm at corners, and makes a part read as a moulded object
// instead of a CAD block. Reach for plate / rbox / rcyl / profile first and
// keep the sharp box() and cyl() for things that really are sharp or tiny.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const CREASE = Math.PI / 4.5; // faces within 40 degrees of each other shade as one smooth surface

/** Plain standard material. Colour does the work; keep roughness high. */
export const mat = (color, rough = 0.6, metal = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });

// ---------- Outlines ----------

/** Closed outline through [x, y] points with every corner rounded by r. */
export function roundedShape(points, r) {
  const shape = new THREE.Shape();
  const n = points.length;
  const toward = (p, q) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const k = Math.min(r, len / 2) / len;
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  };
  for (let i = 0; i < n; i++) {
    const p = points[i];
    const a = toward(p, points[(i - 1 + n) % n]), b = toward(p, points[(i + 1) % n]);
    if (i === 0) shape.moveTo(...a); else shape.lineTo(...a);
    shape.quadraticCurveTo(p[0], p[1], b[0], b[1]);
  }
  shape.closePath();
  return shape;
}

/** Rounded rectangle outline, centred. r may be up to half the shorter side (a pill). */
export function roundedRect(w, d, r) {
  const x = w / 2, y = d / 2;
  r = Math.max(0.001, Math.min(r, x, y));
  const s = new THREE.Shape();
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function extruded(shape, length, bevel) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, length - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 20,
  });
  geo.translate(0, 0, bevel); // now spans 0 .. length along the extrusion
  return toCreasedNormals(geo, CREASE);
}

// ---------- Solids ----------

/**
 * A flat outline raised from the floor, with softened top and bottom edges:
 * boards, bases, beams, lids, anything cut from sheet. The outline is drawn
 * on the floor plane (x across, y towards the back) and its base sits at y.
 */
export function raised(shape, h, material, { y = 0, bevel = Math.min(0.6, h * 0.22) } = {}) {
  const geo = extruded(shape, h, bevel);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.position.y = y;
  return m;
}

/**
 * Rounded-rectangle plate sitting ON y: w along x, d along z, h tall.
 * `r` is the corner radius seen from above; `bevel` softens the top and bottom
 * edges. Outer size is exactly w x h x d.
 */
export function plate(w, h, d, material, x = 0, y = 0, z = 0, { r = Math.min(w, d) * 0.18, bevel = Math.min(0.6, h * 0.22) } = {}) {
  bevel = Math.min(bevel, h * 0.45, Math.min(w, d) * 0.2); // a thin plate cannot take a big bevel
  const m = raised(roundedRect(w - 2 * bevel, d - 2 * bevel, Math.max(0.01, r - bevel)), h, material, { y, bevel });
  m.position.x = x; m.position.z = z;
  return m;
}

/**
 * A side-view outline given thickness: wedges, brackets, ramps, hooks. Points
 * are [x, y] with y up; the solid is centred on z and `d` deep, with rounded
 * corners (r) and softened front and back edges (bevel).
 */
export function profile(points, d, material, { r = 1, bevel = 0.5 } = {}) {
  // The bevel grows the outline, so pull the points in by the same amount first.
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cy = points.reduce((s, p) => s + p[1], 0) / points.length;
  const inset = points.map(([px, py]) => {
    const len = Math.hypot(px - cx, py - cy) || 1;
    return [px - ((px - cx) / len) * bevel * 1.4, py - ((py - cy) / len) * bevel * 1.4];
  });
  const geo = extruded(roundedShape(inset, r), d, bevel);
  geo.translate(0, 0, -d / 2);
  return new THREE.Mesh(geo, material);
}

/** Triangular block lying along z: base width w, height h, depth d, soft corners. */
export function wedge(w, h, d, material, opts) {
  return profile([[-w / 2, 0], [w / 2, 0], [0, h]], d, material, opts);
}

/**
 * Box with every edge softened, sitting ON y. For anything a hand would pick
 * up. Default radius is 12% of the shortest side.
 */
export function rbox(w, h, d, material, x = 0, y = 0, z = 0, r = Math.min(w, h, d) * 0.12) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, r), material);
  m.position.set(x, y + h / 2, z);
  return m;
}

/**
 * Upright cylinder with rounded shoulders, sitting ON y: weights, knobs,
 * cans, wheels on their side, buttons. `edge` is the shoulder radius.
 */
export function rcyl(r, h, material, x = 0, y = 0, z = 0, { edge = Math.min(r, h) * 0.22, segments = 48 } = {}) {
  const pts = [new THREE.Vector2(0, 0)];
  const arc = (cx, cy, from, to) => { for (let i = 0; i <= 6; i++) { const t = from + ((to - from) * i) / 6; pts.push(new THREE.Vector2(cx + Math.cos(t) * edge, cy + Math.sin(t) * edge)); } };
  arc(r - edge, edge, -Math.PI / 2, 0);
  arc(r - edge, h - edge, 0, Math.PI / 2);
  pts.push(new THREE.Vector2(0, h));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, segments), material);
  m.position.set(x, y, z);
  return m;
}

/** Rod with round ends lying along x, centred: batteries, handles, pegs, pills. */
export function capsule(r, length, material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, length - 2 * r), 10, 32), material);
  m.rotation.z = Math.PI / 2;
  return m;
}

/** Sharp box sitting ON y. Only for things that are sharp or too small to round. */
export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  return m;
}

/** Sharp upright cylinder sitting ON y: pins, posts, thin rods. */
export function cyl(r, h, material, x = 0, y = 0, z = 0, segments = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), material);
  m.position.set(x, y + h / 2, z);
  return m;
}

/**
 * A wire, rope or hose between two points, arched upward. It is created
 * undrawn; reveal it with stage.drawIn(mesh) so it appears to be plugged in.
 */
export function wire(from, to, { color = '#d64a3a', arch = 10, radius = 1 } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const up = new THREE.Vector3(0, arch, 0);
  const curve = new THREE.CubicBezierCurve3(a, a.clone().add(up), b.clone().add(up), b);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, radius, 12), mat(color, 0.45));
  m.userData.indexCount = m.geometry.index.count;
  m.geometry.setDrawRange(0, 0);
  return m;
}

/** A named empty: where callout leaders and readouts attach. */
export function anchor(name, x, y, z) {
  const o = new THREE.Object3D();
  o.name = name;
  o.position.set(x, y, z);
  return o;
}

export function group(...children) {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}

/**
 * Label painted on a canvas: scales, markings, text on parts. It lies flat;
 * for a vertical face set `mesh.rotation.x = 0`. For live text call
 * `mesh.userData.redraw(draw?)`, which clears and repaints the canvas.
 */
export function decal(w, h, draw, px = 12) {
  const c = document.createElement('canvas');
  c.width = w * px; c.height = h * px;
  const ctx = c.getContext('2d');
  ctx.scale(px, px);
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.rotation.x = -Math.PI / 2;
  m.layers.set(1); // not outlined
  m.userData.redraw = (fn = draw) => { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; };
  return m;
}
