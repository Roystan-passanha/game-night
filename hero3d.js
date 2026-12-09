/* Home page 3D: a slow cluster of game pieces (die, pawn, puzzle cube, card, wheel) that follows your finger, phone tilt and scroll.
   If three.js cannot load, nothing is drawn and the page stays as it was. */
(async function () {
  const host = document.getElementById("hero3d");
  if (!host) return;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let T;
  try { T = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"); } catch (e) { return; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  host.appendChild(renderer.domElement);
  document.body.classList.add("has3d");

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 0, 13);
  scene.add(new T.HemisphereLight(0xffffff, 0x0b0b0d, 0.9));
  const key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new T.DirectionalLight(0x9fd8ff, 1.3); rim.position.set(-6, -2, -4); scene.add(rim);
  const glow = new T.PointLight(0x7ee0a8, 14, 14); glow.position.set(0, -1, 3); scene.add(glow);

  const chrome = new T.MeshStandardMaterial({ color: 0xe9e9ee, metalness: 0.9, roughness: 0.22 });
  const dark = new T.MeshStandardMaterial({ color: 0x1b1b20, metalness: 0.7, roughness: 0.35 });
  const white = new T.MeshStandardMaterial({ color: 0xf4f4f5, metalness: 0.15, roughness: 0.4 });
  const glass = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.22 });
  const mint = new T.MeshStandardMaterial({ color: 0x7ee0a8, metalness: 0.3, roughness: 0.35, emissive: 0x1d5a3c });

  const group = new T.Group(); scene.add(group);
  const parts = [];
  function add(obj, x, y, z, s, spin) { obj.position.set(x, y, z); obj.scale.setScalar(s); group.add(obj); parts.push({ obj, y, spin, ph: Math.random() * 6.28 }); return obj; }

  // die
  const die = new T.Group(); die.add(new T.Mesh(new T.BoxGeometry(1.6, 1.6, 1.6, 4, 4, 4), white));
  const pipG = new T.SphereGeometry(0.13, 12, 12);
  const faces = { 1: [[0, 0]], 2: [[-.4, -.4], [.4, .4]], 3: [[-.4, -.4], [0, 0], [.4, .4]], 4: [[-.4, -.4], [.4, .4], [-.4, .4], [.4, -.4]], 5: [[-.4, -.4], [.4, .4], [-.4, .4], [.4, -.4], [0, 0]], 6: [[-.4, -.45], [-.4, 0], [-.4, .45], [.4, -.45], [.4, 0], [.4, .45]] };
  [[1, "z", 1], [6, "z", -1], [2, "x", 1], [5, "x", -1], [3, "y", 1], [4, "y", -1]].forEach(([n, ax, sg]) => faces[n].forEach(([a, b]) => {
    const p = new T.Mesh(pipG, dark); p.scale.set(1, 1, 0.35);
    if (ax === "z") p.position.set(a, b, 0.8 * sg); else if (ax === "x") { p.position.set(0.8 * sg, a, b); p.rotation.y = Math.PI / 2; } else { p.position.set(a, 0.8 * sg, b); p.rotation.x = Math.PI / 2; }
    die.add(p);
  }));
  add(die, -2.5, 0.9, 0, 0.82, [0.35, 0.5, 0.2]);

  // chess pawn
  const prof = [[0, 0], [0.62, 0], [0.66, 0.1], [0.5, 0.22], [0.3, 0.42], [0.22, 0.95], [0.34, 1.05], [0.2, 1.15], [0.3, 1.3], [0.34, 1.48], [0.26, 1.68], [0, 1.76]].map(p => new T.Vector2(p[0], p[1]));
  const pawn = new T.Mesh(new T.LatheGeometry(prof, 36), chrome); pawn.geometry.translate(0, -0.88, 0);
  add(pawn, 0.1, 0.2, 0.9, 1.35, [0, 0.6, 0]);

  // puzzle cube, one piece lifted out
  const cube = new T.Group(), cg = new T.BoxGeometry(0.46, 0.46, 0.46);
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const out = x === 1 && y === 1 && z === 1, m = new T.Mesh(cg, out ? mint : (x + y + z) % 2 ? dark : chrome);
    m.position.set(x * 0.5, y * 0.5, z * 0.5); if (out) { m.position.multiplyScalar(1.5); cube.userData.loose = m; } cube.add(m);
  }
  add(cube, 2.5, 1.0, -0.2, 0.92, [0.3, -0.45, 0.15]);

  // playing card and wheel
  const card = new T.Group(); card.add(new T.Mesh(new T.BoxGeometry(1.2, 1.7, 0.04), glass));
  const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.2, 1.7, 0.04)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); card.add(edge);
  const dia = new T.Mesh(new T.OctahedronGeometry(0.3), white); dia.scale.set(0.8, 1.2, 0.2); card.add(dia);
  add(card, -1.4, -1.2, -1.2, 0.95, [0.1, 0.7, 0.25]);
  const wheel = new T.Group(); wheel.add(new T.Mesh(new T.TorusGeometry(0.85, 0.09, 12, 48), chrome));
  for (let i = 0; i < 8; i++) { const sp = new T.Mesh(new T.BoxGeometry(0.03, 0.85, 0.03), white); sp.geometry.translate(0, 0.42, 0); sp.rotation.z = i * Math.PI / 4; wheel.add(sp); }
  wheel.add(new T.Mesh(new T.SphereGeometry(0.14, 16, 16), mint));
  add(wheel, 1.6, -1.25, -0.8, 0.9, [0.15, 0.3, 0.9]);

  // dust
  const N = 140, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 12; pos[i * 3 + 1] = (Math.random() - 0.5) * 7; pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1; }
  const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0.55 }));
  scene.add(dust);

  let tx = 0, ty = 0, px = 0, py = 0, visible = true, w = 0, h = 0;
  function size() { w = host.clientWidth; h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < 1.25 ? 15.5 : 12.5; cam.updateProjectionMatrix(); }
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener("deviceorientation", e => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }, { passive: true });
  if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(host);

  const t0 = performance.now(); let intro = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = (now - t0) / 1000; intro = Math.min(1, intro + 0.018);
    const e = 1 - Math.pow(1 - intro, 3), sc = Math.min(1, (window.scrollY || 0) / 500);
    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    group.rotation.y = px * 0.45 + (still ? 0 : Math.sin(t * 0.25) * 0.12); group.rotation.x = py * 0.25;
    group.position.y = sc * 1.6 - (1 - e) * 2.5; group.scale.setScalar(0.6 + e * 0.4 - sc * 0.12);
    parts.forEach(p => {
      if (!still) { p.obj.rotation.x = p.spin[0] * t + p.ph; p.obj.rotation.y = p.spin[1] * t + p.ph; p.obj.rotation.z = p.spin[2] * t; }
      p.obj.position.y = p.y + (still ? 0 : Math.sin(t * 0.9 + p.ph) * 0.18);
    });
    pawn.rotation.x = 0.15; pawn.rotation.z = Math.sin(t * 0.7) * 0.08;
    if (cube.userData.loose && !still) cube.userData.loose.position.setScalar(0.5 * (1.35 + Math.sin(t * 1.4) * 0.3));
    dust.rotation.y = t * 0.02 + px * 0.1; glow.intensity = 12 + Math.sin(t * 1.3) * 4;
    renderer.domElement.style.opacity = e * (1 - sc * 0.7);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
})();
