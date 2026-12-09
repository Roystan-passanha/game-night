/* 3D chess board with Three.js. Drag to turn the board, pinch or scroll to zoom, tap a square to play.
   If WebGL or the library is unavailable, ready() stays false and the game uses the flat board. */
const Board3D = (() => {
  const URL3 = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  let T = null, R = null, box = null, onTap = null, onReady = null, ok = false;
  let theta = 0, phi = 0.8, dist = 16.5, flipped = false, lastW = 0, dirty = true, anims = [];
  const meshes = {};          // square -> { mesh, v }
  const X = sq => (sq & 7) - 3.5, Z = sq => 3.5 - (sq >> 3);

  function lathe(pts, mat) { return new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 28), mat); }
  function build(v) {
    const a = Math.abs(v), mat = v > 0 ? R.white : R.black, g = new T.Group();
    const add = m => { g.add(m); return m; };
    if (a === 1) { add(lathe([[0, 0], [.3, 0], [.3, .06], [.22, .1], [.24, .16], [.12, .22], [.1, .42], [.17, .46], [.1, .5], [0, .5]], mat)); const h = add(new T.Mesh(new T.SphereGeometry(.15, 20, 16), mat)); h.position.y = .62; }
    else if (a === 4) add(lathe([[0, 0], [.33, 0], [.33, .08], [.25, .12], [.22, .5], [.29, .54], [.29, .76], [.21, .76], [.21, .67], [0, .67]], mat));
    else if (a === 3) { add(lathe([[0, 0], [.32, 0], [.32, .08], [.22, .12], [.12, .3], [.1, .55], [.18, .6], [.1, .66], [.17, .8], [.1, .94], [0, 1]], mat)); const h = add(new T.Mesh(new T.SphereGeometry(.055, 12, 10), mat)); h.position.y = 1.03; }
    else if (a === 5) { add(lathe([[0, 0], [.35, 0], [.35, .08], [.25, .13], [.14, .35], [.12, .75], [.22, .8], [.14, .86], [.25, 1.05], [.18, 1.08], [0, 1.02]], mat)); const h = add(new T.Mesh(new T.SphereGeometry(.075, 12, 10), mat)); h.position.y = 1.13; }
    else if (a === 6) {
      add(lathe([[0, 0], [.36, 0], [.36, .08], [.26, .13], [.15, .38], [.13, .82], [.24, .87], [.15, .93], [.24, 1.12], [0, 1.14]], mat));
      const c1 = add(new T.Mesh(new T.BoxGeometry(.07, .3, .07), mat)); c1.position.y = 1.29;
      const c2 = add(new T.Mesh(new T.BoxGeometry(.22, .07, .07), mat)); c2.position.y = 1.32;
    } else {      // knight: a turned base with a flat horse head on top
      add(lathe([[0, 0], [.33, 0], [.33, .08], [.24, .12], [.21, .22], [0, .22]], mat));
      const s = new T.Shape(); const P = [[-.18, 0], [.22, 0], [.2, .25], [.1, .45], [.22, .62], [.3, .8], [.2, .95], [.05, 1], [0, 1.12], [-.08, .98], [-.2, .8], [-.38, .62], [-.42, .5], [-.3, .46], [-.15, .55], [-.2, .3]];
      s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(p => s.lineTo(p[0], p[1])); s.closePath();
      const head = add(new T.Mesh(new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .04, bevelSize: .03, bevelSegments: 2 }), mat));
      head.scale.setScalar(.72); head.position.set(v > 0 ? .1 : -.1, .2, v > 0 ? .06 : -.06);
      head.rotation.y = v > 0 ? -Math.PI / 2 + .55 : Math.PI / 2 + .55;      // face the other side, turned a little so the shape reads
    }
    g.traverse(o => { o.userData.piece = true; });
    return g;
  }
  function place(sq, v) {
    const g = build(v); g.position.set(X(sq), 0, Z(sq)); g.userData.sq = sq; R.pieces.add(g); meshes[sq] = { mesh: g, v }; return g;
  }
  function drop(sq) { if (meshes[sq]) { R.pieces.remove(meshes[sq].mesh); delete meshes[sq]; } }

  function setup() {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    scene.add(new T.HemisphereLight(0xffffff, 0x30303a, 1.5));
    const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(4, 10, 6); scene.add(sun);
    const rim = new T.DirectionalLight(0xbfd4ff, 1.8); rim.position.set(-6, 5, -7); scene.add(rim);
    const base = new T.Mesh(new T.BoxGeometry(9, .4, 9), new T.MeshStandardMaterial({ color: 0x16161a, metalness: .6, roughness: .35 })); base.position.y = -.21; scene.add(base);
    const edge = new T.Mesh(new T.BoxGeometry(8.24, .06, 8.24), new T.MeshStandardMaterial({ color: 0xe8e8ee, metalness: .9, roughness: .2 })); edge.position.y = -.035; scene.add(edge);
    const lt = new T.MeshStandardMaterial({ color: 0xc9c9d2, roughness: .45, metalness: .15 }), dk = new T.MeshStandardMaterial({ color: 0x55555f, roughness: .45, metalness: .25 });
    const tile = new T.BoxGeometry(1, .06, 1);
    for (let sq = 0; sq < 64; sq++) { const m = new T.Mesh(tile, ((sq >> 3) + (sq & 7)) % 2 ? lt : dk); m.position.set(X(sq), -.03, Z(sq)); m.userData.sq = sq; scene.add(m); }
    const pieces = new T.Group(), marks = new T.Group(); scene.add(pieces); scene.add(marks);
    renderer.domElement.className = "board3d-canvas"; box.appendChild(renderer.domElement);
    R = { renderer, scene, camera, pieces, marks,
      white: new T.MeshStandardMaterial({ color: 0xf4f4f6, roughness: .32, metalness: .12 }),
      black: new T.MeshStandardMaterial({ color: 0x2b2b33, roughness: .3, metalness: .5 }),
      ray: new T.Raycaster(), plane: new T.Plane(new T.Vector3(0, 1, 0), 0) };
    wire(renderer.domElement); ok = true;
    requestAnimationFrame(loop); if (onReady) onReady();
  }
  function cam() {
    const c = R.camera; c.position.set(dist * Math.sin(phi) * Math.sin(theta), dist * Math.cos(phi), dist * Math.sin(phi) * Math.cos(theta)); c.lookAt(0, .2, 0);
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const w = box.clientWidth;
    if (w && w !== lastW) { lastW = w; R.renderer.setSize(w, w, false); dirty = true; }
    if (anims.length) {
      dirty = true;
      anims = anims.filter(a => {
        const k = Math.min(1, (now - a.t0) / a.ms), e = 1 - Math.pow(1 - k, 3);
        a.mesh.position.set(a.x0 + (a.x1 - a.x0) * e, Math.sin(k * Math.PI) * a.hop, a.z0 + (a.z1 - a.z0) * e);
        return k < 1;
      });
    }
    if (!dirty || !w) return; dirty = false; cam(); R.renderer.render(R.scene, R.camera);
  }
  function wire(el) {
    const pts = new Map(); let moved = 0, pinch = 0, downAt = 0;
    el.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; downAt = Date.now(); try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener("pointermove", e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 2) {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) { dist = Math.max(9, Math.min(26, dist * pinch / d)); dirty = true; } pinch = d; moved = 99; return;
      }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 8) { theta -= dx * 0.009; phi = Math.max(0.12, Math.min(1.42, phi - dy * 0.007)); dirty = true; }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const up = e => {
      const had = pts.delete(e.pointerId); if (pts.size < 2) pinch = 0;
      if (!had || moved > 8 || Date.now() - downAt > 600 || !onTap) return;
      const r = el.getBoundingClientRect(), v = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      R.ray.setFromCamera(v, R.camera);
      const hit = R.ray.intersectObjects(R.pieces.children, true)[0];
      if (hit) { let o = hit.object; while (o && o.userData.sq == null) o = o.parent; if (o) return onTap(o.userData.sq); }
      const p = new T.Vector3(); if (!R.ray.ray.intersectPlane(R.plane, p)) return;
      const f = Math.floor(p.x + 4), rk = Math.floor(4 - p.z); if (f >= 0 && f < 8 && rk >= 0 && rk < 8) onTap(rk * 8 + f);
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", e => { pts.delete(e.pointerId); pinch = 0; });
    el.addEventListener("wheel", e => { e.preventDefault(); dist = Math.max(9, Math.min(26, dist + e.deltaY * 0.01)); dirty = true; }, { passive: false });
  }
  function mark(sq, color, opacity, kind) {
    const geo = kind === "dot" ? new T.CylinderGeometry(.16, .16, .03, 24) : kind === "ring" ? new T.TorusGeometry(.4, .05, 10, 32) : new T.BoxGeometry(.96, .02, .96);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity }));
    if (kind === "ring") m.rotation.x = Math.PI / 2;
    m.position.set(X(sq), kind === "dot" || kind === "ring" ? .03 : .012, Z(sq)); R.marks.add(m);
  }
  function set(b, o) {
    if (!ok) return;
    if (!!o.flip !== flipped || set.first !== false) { flipped = !!o.flip; theta = flipped ? Math.PI : 0; set.first = false; }      // sit behind your own pieces
    const L = o.last;
    if (o.animate && L && meshes[L.f] && !anims.length && b[L.t] && meshes[L.f].v === b[L.t] && !b[L.f]) {      // slide the moved piece
      drop(L.t); const m = meshes[L.f]; delete meshes[L.f]; meshes[L.t] = m; m.mesh.userData.sq = L.t;
      anims.push({ mesh: m.mesh, x0: X(L.f), z0: Z(L.f), x1: X(L.t), z1: Z(L.t), t0: performance.now(), ms: 380, hop: Math.abs(m.v) === 2 ? .9 : .18 });
    }
    for (let sq = 0; sq < 64; sq++) {       // then make every square match the position (castling rook, en passant, promotion, resync)
      const have = meshes[sq] ? meshes[sq].v : 0;
      if (have !== b[sq]) { drop(sq); if (b[sq]) place(sq, b[sq]); }
    }
    while (R.marks.children.length) R.marks.remove(R.marks.children[0]);
    if (L) { mark(L.f, 0xffffff, .22); mark(L.t, 0xffffff, .3); }
    if (o.check >= 0) mark(o.check, 0xff4d4d, .6);
    if (o.sel != null) mark(o.sel, 0x7ee0a8, .55);
    (o.targets || []).forEach(t => mark(t.t, 0x7ee0a8, .9, t.cap ? "ring" : "dot"));
    dirty = true;
  }
  function mount(el, tap, ready) {
    box = el; onTap = tap; onReady = ready; if (!box) return;
    try { import(URL3).then(m => { T = m; try { setup(); } catch (e) { ok = false; } }).catch(() => {}); } catch (e) {}
  }
  return { mount, set, ready: () => ok, resetView() { theta = flipped ? Math.PI : 0; phi = 0.8; dist = 16.5; dirty = true; } };
})();
