// 3D workbench stage: orthographic camera at a fixed drafting angle, soft
// lighting, an ink-outline post pass, keyed parts that drop in and out, HTML
// callouts pinned to 3D anchors, and render-on-demand.
//
// The look is "technical illustration", not realism: plain standard materials,
// no textures, one dark outline on every solid, soft contact shadow on paper.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const EASE = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  in: (t) => t * t * t,
  back: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
};

export const MOTION3D = {
  camera: 1300,
  partIn: { dur: 720, stagger: 130, from: 46 },
  partOut: 420,
  partMove: 800,
  calloutDelay: 1000,
};

const DEG = Math.PI / 180;
const HOME = { az: 36 * DEG, el: 43 * DEG };
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage3D(host, { ink = '#141a2c', shadow = '#7a5532', shadowOpacity = 0.3, zoom = 7 } = {}) {
  host.innerHTML = `<canvas></canvas><svg class="leaders" aria-hidden="true"></svg><div class="callouts"></div>`;
  const canvas = host.querySelector('canvas');
  const leaders = host.querySelector('.leaders');
  const calloutLayer = host.querySelector('.callouts');

  // ---------- Renderer ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setClearColor(0x000000, 0); // transparent: the page's paper shows through
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap; // blurred, so the shadow has no hard rim
  renderer.shadowMap.autoUpdate = false;        // render() asks for it: a frame has two scene passes and needs the shadow drawn once
  const gl = renderer.getContext();
  const onePixel = new Uint8Array(4);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  const view = { target: new THREE.Vector3(0, 8, 0), az: HOME.az, el: HOME.el, zoom };
  // The home angle. A lesson may choose its own (view.az / view.el, radians);
  // framing and the "turned away" test follow it. home() sets it.
  const homeAng = { ...HOME };
  let homeFit = null; // the lesson's own [fw, fh] for the home framing, if any

  // Layer 0 = solids (outlined, pickable). Layer 1 = floor, glows, markers.
  camera.layers.enable(1);

  // Soft, even light: a dim sky, one warm key, and a faint studio reflection
  // so rounded edges pick up a highlight instead of looking flat.
  scene.add(new THREE.HemisphereLight('#fffaf3', '#c2ae90', 0.5));
  const key = new THREE.DirectionalLight('#fff6ea', 1.2);
  key.position.set(-55, 100, 62);
  scene.add(key);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();
  // A near-black light that exists only to cast one soft shadow on the paper.
  const caster = new THREE.DirectionalLight('#ffffff', 0.001);
  caster.position.set(70, 104, -34);
  caster.castShadow = true;
  caster.shadow.mapSize.set(1024, 1024); // the blur below hides the map's resolution; 2048 cost four times as much for the same look
  Object.assign(caster.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 20, far: 320 });
  caster.shadow.radius = 5.5;
  caster.shadow.blurSamples = 12;
  caster.shadow.bias = -0.0004;
  scene.add(caster, caster.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ color: shadow, opacity: shadowOpacity, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.layers.set(1);
  scene.add(floor);

  // ---------- Ink outline: colour pass + normal/depth pass + edge shader ----------
  const rtColor = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
  const rtNormal = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  rtNormal.depthTexture = new THREE.DepthTexture(4, 4);
  const normalMat = new THREE.MeshNormalMaterial();
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // The line is found by comparing each pixel with PAIRS of opposite neighbours
  // in four directions. Three things make it even instead of patchy:
  //   - depth is tested by its second difference, which is zero on any flat
  //     slope, so a tilted plank gets no stray lines along its length;
  //   - thresholds are smoothsteps, never hard steps, so a line fades in;
  //   - a fainter ring half as far out again feathers the line's edge.
  const edgeMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtNormal.depthTexture },
      texel: { value: new THREE.Vector2() }, ink: { value: new THREE.Color(ink) },
      thickness: { value: 1.3 }, depthRange: { value: 1 }, depthStep: { value: 0.35 }, creaseStep: { value: 0.22 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tColor, tNormal, tDepth; uniform vec2 texel; uniform vec3 ink;
      uniform float thickness, depthRange, depthStep, creaseStep; varying vec2 vUv;

      // Orthographic depth is linear, so this is distance along the view axis in scene units.
      float depthAt(vec2 uv) { return texture2D(tDepth, uv).r * depthRange; }

      float pairEdge(vec2 off, vec4 n0, float d0) {
        vec4 na = texture2D(tNormal, vUv + off), nb = texture2D(tNormal, vUv - off);
        float e = max(abs(na.a - n0.a), abs(nb.a - n0.a));               // object against paper
        if (n0.a > 0.5) {
          float da = depthAt(vUv + off), db = depthAt(vUv - off);
          float bend = abs(da + db - 2.0 * d0);                          // zero on a flat slope
          float jump = max(na.a > 0.5 ? abs(da - d0) : 0.0, nb.a > 0.5 ? abs(db - d0) : 0.0);
          e = max(e, smoothstep(depthStep, depthStep * 2.0, min(bend, jump * 2.0))); // one thing in front of another
          vec3 c = n0.xyz * 2.0 - 1.0;
          float ca = na.a > 0.5 ? 1.0 - dot(c, na.xyz * 2.0 - 1.0) : 0.0;
          float cb = nb.a > 0.5 ? 1.0 - dot(c, nb.xyz * 2.0 - 1.0) : 0.0;
          e = max(e, 0.9 * smoothstep(creaseStep, creaseStep * 2.2, max(ca, cb)));   // faces meeting at an angle
        }
        return e;
      }

      void main() {
        vec4 col = texture2D(tColor, vUv);
        vec4 n0 = texture2D(tNormal, vUv);
        float d0 = depthAt(vUv);
        vec2 o = texel * thickness;
        float e = max(max(pairEdge(vec2(o.x, 0.0), n0, d0), pairEdge(vec2(0.0, o.y), n0, d0)),
                      max(pairEdge(o * 0.7071, n0, d0), pairEdge(vec2(o.x, -o.y) * 0.7071, n0, d0)));
        vec2 o2 = o * 1.5;
        e = max(e, 0.35 * max(pairEdge(vec2(o2.x, 0.0), n0, d0), pairEdge(vec2(0.0, o2.y), n0, d0)));
        // The colour pass is premultiplied (soft shadow, antialiased rims):
        // un-multiply, lay the ink over it by coverage, convert, multiply back.
        vec3 rgb = col.a > 0.0 ? col.rgb / col.a : vec3(0.0);
        float a = col.a + e * (1.0 - col.a);
        gl_FragColor = vec4((rgb * col.a * (1.0 - e) + ink * e) / max(a, 1e-4), a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
      }`,
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
  });
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat));

  // ---------- Speed: full quality when still, lighter while things move ----------
  // A frame is three passes over 1.5 times the screen's pixels (or more) and a
  // blurred shadow. A games card draws that in a few milliseconds; the graphics
  // built into a laptop can need 30. So the stage times its own frames. The
  // first time something moves it draws a few frames at each level below, best
  // first, waits for the graphics card to finish each, and keeps the first
  // level that is quick enough. While things move (a tween, a drag) it draws
  // at that level; when they stop it draws once more at full quality. A machine
  // that is quick enough never leaves the full level, so nothing changes there.
  const LEVELS = [
    { scale: 1, samples: 4, shadowEvery: 1, quick: 15 },   // quick: stay here if a frame takes no longer (ms): 60 a second
    { scale: 0.7, samples: 0, shadowEvery: 1, quick: 24 }, // about one buffer pixel per screen pixel, no multisampling; 40 a second here beats 60 at the level below
    { scale: 0.5, samples: 0, shadowEvery: 2 },            // half that again, shadow every other frame: coarse, but it moves
  ];
  let level = 0;             // what the buffers are set up for now
  let motionLevel = -1;      // the level to move at; -1 until measured
  let probe = { level: 0, best: Infinity, n: 0 };
  const timings = [];        // what was measured, [level, ms] pairs: see stage.quality()
  let measuredArea = 0, lastDraw = -1e9, frameNo = 0, settleTimer = 0;

  /** Size the canvas and both render targets for the current level. */
  function sizeBuffers() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const { scale, samples } = LEVELS[level];
    const dpr = Math.min(2, Math.max(1.5, devicePixelRatio)) * scale; // at full level: supersample on 1x screens, outlines need it
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (rtColor.samples !== samples) { rtColor.samples = samples; rtColor.dispose(); }
    rtColor.setSize(w * dpr, h * dpr);
    rtNormal.setSize(w * dpr, h * dpr);
    edgeMat.uniforms.texel.value.set(1 / (w * dpr), 1 / (h * dpr));
    edgeMat.uniforms.thickness.value = Math.max(1, 1.15 * dpr); // a little over 1 CSS px either side of the edge
  }
  function setLevel(i) { if (i !== level) { level = i; sizeBuffers(); } }

  /** Draw now. `moving`: one of a run of frames, so at the level this machine keeps up with. */
  function draw(moving) {
    clearTimeout(settleTimer);
    if (!moving) { setLevel(0); render(); return; }
    if (motionLevel < 0) {
      setLevel(probe.level);
      const t0 = performance.now();
      render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePixel); // returns only once the frame is really drawn
      const ms = performance.now() - t0;
      timings.push([probe.level, Math.round(ms)]);
      // The first frame at a level also pays for new buffers (and perhaps a shader): judge by the next two.
      if (probe.n++) probe.best = Math.min(probe.best, ms);
      if (probe.n >= 3) {
        if (probe.level === LEVELS.length - 1 || probe.best <= LEVELS[probe.level].quick) { motionLevel = probe.level; measuredArea = host.clientWidth * host.clientHeight; }
        else probe = { level: probe.level + 1, best: Infinity, n: 0 };
      }
    } else {
      setLevel(motionLevel);
      render();
    }
    // Nothing more for a moment: the same picture again, at full quality.
    settleTimer = setTimeout(() => { if (!tweens.size && level) { setLevel(0); render(); } }, 180);
  }

  // ---------- Tweens and the on-demand loop ----------
  const tweens = new Set();
  let dirty = true;
  let raf = 0;
  const invalidate = () => { dirty = true; if (!raf) raf = requestAnimationFrame(frame); };

  function tween({ dur = 600, delay = 0, ease = 'inOut', update, done }) {
    if (reducedMotion()) { dur = Math.min(dur, 1); delay = 0; }
    const t = { t0: performance.now() + delay, dur, ease: EASE[ease], update, done };
    t.cancel = () => tweens.delete(t); // stop where it is; `done` does not run
    tweens.add(t);
    invalidate();
    return t;
  }

  function frame(now) {
    raf = 0;
    const moving = tweens.size > 0 || now - lastDraw < 120;
    for (const t of [...tweens]) {
      if (now < t.t0) continue;
      const k = t.dur > 0 ? Math.min(1, (now - t.t0) / t.dur) : 1;
      t.update(t.ease(k), k);
      if (k >= 1) { tweens.delete(t); t.done?.(); }
      dirty = true;
    }
    if (dirty) { dirty = false; lastDraw = now; draw(moving); }
    // One frame ahead, never two: an update that called invalidate() has already
    // booked the next one, and a second booking here would double the frames
    // on every frame (1, 2, 4, 8 ... a freeze within a second).
    if (tweens.size && !raf) raf = requestAnimationFrame(frame); // otherwise sleep
  }

  function placeCamera() {
    const w = host.clientWidth, h = host.clientHeight;
    const hw = w / (2 * view.zoom), hh = h / (2 * view.zoom);
    Object.assign(camera, { left: -hw, right: hw, top: hh, bottom: -hh });
    const c = Math.cos(view.el);
    camera.position.set(Math.sin(view.az) * c, Math.sin(view.el), Math.cos(view.az) * c).multiplyScalar(420).add(view.target);
    camera.lookAt(view.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function render() {
    placeCamera();
    renderer.shadowMap.needsUpdate = frameNo++ % LEVELS[level].shadowEvery === 0; // drawn by the first scene pass below, then left alone
    edgeMat.uniforms.depthRange.value = camera.far - camera.near;
    renderer.setRenderTarget(rtNormal);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    camera.layers.set(0);
    scene.overrideMaterial = normalMat;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    camera.layers.enable(1);
    renderer.setRenderTarget(rtColor);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
    // Callout cards are laid out for the home angle. Once the learner turns the
    // bench they would cover the model, so only the small readouts stay.
    const turned = Math.abs(Math.atan2(Math.sin(view.az - homeAng.az), Math.cos(view.az - homeAng.az))) > 0.06;
    host.classList.toggle('is-away', turned);
    layoutCallouts();
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    sizeBuffers();
    // A much bigger or smaller stage is a different amount of work: measure again.
    if (measuredArea && Math.abs((w * h) / measuredArea - 1) > 0.3) { motionLevel = -1; probe = { level: 0, best: Infinity, n: 0 }; }
    leaders.setAttribute('viewBox', `0 0 ${w} ${h}`);
    // Zoom is pixels per unit, so a stage that changes size (a narrowed
    // window, a turned phone) would crop or shrink the model. Scale the view
    // by the change in the home framing; the learner's own zoom is kept.
    if (homeExtent) {
      const z = fitZoom();
      if (homeView.zoom > 0 && z !== homeView.zoom) { view.zoom *= z / homeView.zoom; homeView.zoom = z; }
    }
    invalidate();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // ---------- Parts: diff by id + key ----------
  const parts = new Map(); // id -> { group, key }
  const bounds = new THREE.Box3();
  const box3 = new THREE.Box3();
  let homeView = { target: [0, 8, 0], zoom };
  let homeExtent = null; // projected half-width / half-height of the bench at the home angle

  /**
   * specs: [{ id, key?, build: () => Object3D, at: [x, y, z], rotY? }]
   * Same id and key: stays, glides to its new place. Same id, new key: swapped.
   * Missing: leaves. New: drops in, staggered. This is what makes a lesson
   * change feel like the bench being re-arranged rather than reloaded.
   */
  function setParts(specs) {
    bounds.makeEmpty();
    const next = new Set(specs.map((s) => s.id));
    for (const [id, p] of parts) {
      if (!next.has(id) || specs.find((s) => s.id === id).key !== p.key) { leave(p.group); parts.delete(id); }
    }
    let i = 0;
    for (const s of specs) {
      const at = new THREE.Vector3(...s.at);
      const have = parts.get(s.id);
      if (have) {
        const from = have.group.position.clone();
        if (from.distanceTo(at) > 0.01) tween({ dur: MOTION3D.partMove, update: (e, k) => { have.group.position.lerpVectors(from, at, e); have.group.position.y += Math.sin(Math.PI * k) * (s.hop ?? 10); } });
        bounds.union(box3.setFromObject(have.group).translate(at.clone().sub(have.group.position)));
        continue;
      }
      const group = s.build();
      group.rotation.y = s.rotY || 0;
      group.traverse((o) => { if (o.isMesh && o.layers.mask === 1) { o.castShadow = true; } });
      group.position.copy(at);
      bounds.union(box3.setFromObject(group)); // measured at rest, before the drop-in pose
      group.position.copy(at).setY(at.y + MOTION3D.partIn.from);
      group.scale.setScalar(0.001);
      group.visible = false;
      scene.add(group);
      parts.set(s.id, { group, key: s.key });
      tween({
        dur: MOTION3D.partIn.dur, delay: 220 + MOTION3D.partIn.stagger * i++, ease: 'linear',
        update: (_, k) => { group.visible = true; group.position.y = at.y + MOTION3D.partIn.from * (1 - EASE.out(k)); group.scale.setScalar(Math.max(0.001, EASE.back(k))); },
      });
    }
    frameHome();
    invalidate();
  }

  // Home view: centre the whole bench and zoom so it fills about 70% of the stage.
  function frameHome() {
    if (bounds.isEmpty()) return;
    const c = bounds.getCenter(new THREE.Vector3());
    const { az, el } = homeAng;
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const up = new THREE.Vector3(-Math.sin(el) * Math.sin(az), Math.cos(el), -Math.sin(el) * Math.cos(az));
    let rw = 1, rh = 1;
    for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
      const d = v.set(x, y, z).sub(c);
      rw = Math.max(rw, Math.abs(d.dot(right))); rh = Math.max(rh, Math.abs(d.dot(up)));
    }
    homeExtent = { rw, rh };
    homeView = { target: [c.x, c.y, c.z], zoom: fitZoom() };
  }

  /**
   * Zoom for the home view. fw and fh are HALF the share of the stage the
   * bench may fill: [0.36, 0.3] lets it take up to 72% of the width and 60%
   * of the height, whichever limit is reached first. 0.5 fills the stage.
   */
  function fitZoom([fw, fh] = homeFit || [0.36, 0.3]) {
    if (!homeExtent) return zoom;
    return Math.min(22, (host.clientWidth * fw) / homeExtent.rw, (host.clientHeight * fh) / homeExtent.rh);
  }

  /** Reveal a kit.wire() mesh from its first end to its last. */
  function drawIn(mesh, { dur = 620, delay = 0 } = {}) {
    const n = mesh.userData.indexCount;
    tween({ dur, delay, update: (e) => mesh.geometry.setDrawRange(0, Math.floor((n * e) / 6) * 6) });
  }

  function leave(group) {
    const y = group.position.y;
    tween({ dur: MOTION3D.partOut, ease: 'in', update: (e) => { group.scale.setScalar(Math.max(0.001, 1 - e)); group.position.y = y + 30 * e; }, done: () => { scene.remove(group); dispose(group); } });
  }

  // Free a part that has left the scene. Geometry and materials that parts
  // still on the bench share with it are kept, so sharing materials is safe.
  function dispose(root) {
    const used = new Set();
    scene.traverse((o) => { if (o.geometry) used.add(o.geometry); if (o.material) [].concat(o.material).forEach((m) => used.add(m)); });
    root.traverse((o) => {
      if (o.geometry && !used.has(o.geometry)) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach((m) => { if (!used.has(m)) { m.map?.dispose(); m.dispose(); } });
    });
  }

  // ---------- Callouts: HTML cards with dashed leaders to 3D anchors ----------
  let callouts = [];
  const v = new THREE.Vector3();

  /** list: [{ anchor: 'partId' | 'partId.anchorName' | [x,y,z], title, body, dx, dy, pill? }] */
  function setCallouts(list) {
    // The same cards on the same anchors (a control swapped a part): change
    // the words in place. Rebuilding would blink every card off for a second.
    const same = list.length === callouts.length && list.every((c, i) => !c.pill === !callouts[i].pill && String(c.anchor) === String(callouts[i].anchor));
    if (same) {
      callouts = list.map((c, i) => ({ ...c, el: callouts[i].el, line: callouts[i].line, dot: callouts[i].dot }));
      callouts.forEach((c, i) => setCalloutText(i, c.title, c.body || ''));
      return;
    }
    calloutLayer.innerHTML = '';
    leaders.innerHTML = '';
    callouts = list.map((c, i) => {
      const el = document.createElement(c.pill ? 'div' : 'article');
      el.className = c.pill ? 'readout' : 'callout';
      el.innerHTML = c.pill ? c.title : `<h3>${c.title}</h3><p>${c.body || ''}</p>`;
      calloutLayer.append(el);
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', 4);
      if (!c.pill) leaders.append(line, dot);
      // A card waits for the parts to land, and its leader line waits with it
      // (a line that arrives first points at nothing). The wait is for this
      // first entrance only: once shown, cards come back at once after a turn.
      const own = [el, line, dot];
      const delay = (reducedMotion() ? 0 : MOTION3D.calloutDelay) + i * 60;
      for (const n of own) n.style.transitionDelay = `${delay}ms`;
      requestAnimationFrame(() => { for (const n of own) n.classList.add('is-in'); });
      setTimeout(() => { for (const n of own) n.style.transitionDelay = ''; }, delay + 700);
      return { ...c, el, line, dot };
    });
    invalidate();
  }

  /** Change a callout's text in place (live readings) without rebuilding it. */
  function setCalloutText(i, title, body = '') {
    const c = callouts[i];
    if (!c) return;
    c.el.innerHTML = c.pill ? title : `<h3>${title}</h3><p>${body}</p>`;
    invalidate();
  }

  const warned = new Set();
  function anchorPoint(anchor) {
    if (Array.isArray(anchor)) return v.set(...anchor);
    const [id, name] = anchor.split('.');
    const group = parts.get(id)?.group;
    if (!group) return null;
    const node = name ? group.getObjectByName(name) : group;
    if (name && !node && !warned.has(anchor)) { warned.add(anchor); console.warn(`callout anchor "${anchor}" not found; using the part's origin`); }
    return (node || group).getWorldPosition(v);
  }

  function layoutCallouts() {
    const w = host.clientWidth, h = host.clientHeight;
    for (const c of callouts) {
      const p = anchorPoint(c.anchor);
      if (!p) { c.el.style.visibility = 'hidden'; continue; }
      c.el.style.visibility = '';
      p.project(camera);
      const ax = (p.x * 0.5 + 0.5) * w, ay = (-p.y * 0.5 + 0.5) * h;
      // Keep cards inside the stage; the leader still reaches the real anchor.
      const mw = c.el.offsetWidth / 2 + 8, mh = c.el.offsetHeight / 2 + 8;
      const cx = Math.min(w - mw, Math.max(mw, ax + (c.dx || 0)));
      const cy = Math.min(h - mh, Math.max(mh, ay + (c.dy || 0)));
      c.el.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px) translate(-50%, -50%)`;
      if (c.pill) continue;
      // Leave the card from the edge nearest the anchor, with one elbow.
      const ey = cy + (c.dy < 0 ? 1 : -1) * (c.el.offsetHeight / 2);
      c.line.setAttribute('d', `M${cx.toFixed(1)} ${ey.toFixed(1)}L${cx.toFixed(1)} ${((ey + ay) / 2).toFixed(1)}L${ax.toFixed(1)} ${ay.toFixed(1)}`);
      c.dot.setAttribute('cx', ax); c.dot.setAttribute('cy', ay);
    }
  }

  // ---------- Camera moves and controls ----------
  function flyTo({ target, az = view.az, el = view.el, zoom: z = view.zoom }, dur = MOTION3D.camera) {
    const from = { t: view.target.clone(), az: view.az, el: view.el, z: Math.log(view.zoom) };
    const to = target ? new THREE.Vector3(...target) : from.t;
    tween({ dur, update: (e) => { view.target.lerpVectors(from.t, to, e); view.az = from.az + (az - from.az) * e; view.el = from.el + (el - from.el) * e; view.zoom = Math.exp(from.z + (Math.log(z) - from.z) * e); } });
  }
  const turn = (dir) => flyTo({ az: view.az + dir * 90 * DEG }, 620); // quarter turns keep the drafting angle
  const zoomBy = (f) => flyTo({ zoom: Math.min(22, Math.max(3, view.zoom * f)) }, 300);

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / view.zoom, dy = (e.clientY - drag.y) / view.zoom;
    drag = { x: e.clientX, y: e.clientY };
    // Pan on the ground plane, in the camera's own left/forward directions.
    view.target.x -= Math.cos(view.az) * dx + (Math.sin(view.az) * dy) / Math.sin(view.el);
    view.target.z -= -Math.sin(view.az) * dx + (Math.cos(view.az) * dy) / Math.sin(view.el);
    invalidate();
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); view.zoom = Math.min(22, Math.max(3, view.zoom * Math.exp(-e.deltaY * 0.0018))); invalidate(); }, { passive: false });

  /**
   * Change the ink and shadow colours (a theme switch). Draws at once rather
   * than on the next frame, so a view transition captures the new look.
   */
  function setLook({ ink: i, shadow: sh, shadowOpacity: so } = {}) {
    if (i) edgeMat.uniforms.ink.value.set(i);
    if (sh) floor.material.color.set(sh);
    if (so != null) floor.material.opacity = so;
    dirty = false;
    render();
  }

  resize();
  return {
    scene, camera, view, tween, invalidate, quality: () => ({ level, motionLevel, timings }), setParts, setCallouts, setCalloutText, drawIn, flyTo, turn, zoomBy, setLook,
    part: (id) => parts.get(id)?.group,
    // Fly to the home view. `az` / `el` (radians) give a lesson its own home
    // angle: the framing is measured from it and callouts stay visible there.
    // `fit` = [fw, fh] re-fits the framing (see fitZoom); it follows the stage
    // size, unlike a fixed `zoom`. Left out, each goes back to the default.
    home({ fit, az, el, ...v2 } = {}) {
      homeAng.az = az ?? HOME.az; homeAng.el = el ?? HOME.el;
      homeFit = fit || null;
      frameHome();
      flyTo({ ...homeView, ...v2, az: homeAng.az, el: homeAng.el }, 1100);
    },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect();
      for (const p of parts.values()) scene.remove(p.group);
      for (const p of parts.values()) dispose(p.group);
      renderer.dispose(); rtColor.dispose(); rtNormal.dispose(); host.innerHTML = '';
    },
  };
}
