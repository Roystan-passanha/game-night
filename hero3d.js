/* Home page 3D. A studio-lit still life of game pieces: a chrome king on a glass plinth, a ceramic die, a puzzle cube,
   a fan of glass cards and two orbit rings. Reflections come from a small light studio built in code, so no image files are needed.
   Follows finger, phone tilt and scroll. If three.js or WebGL is missing, nothing is drawn and the page stays as it was. */
(async function () {
  const host = document.getElementById("hero3d");
  if (!host) return;
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let T;
  try { T = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"); } catch (e) { return; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  document.body.classList.add("has3d");

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 0.5, 13);
  scene.fog = new T.Fog(0x0b0b0d, 13, 24);

  /* the light studio: soft boxes around a dark room, baked once into a reflection map */
  (function studio() {
    const s = new T.Scene(), box = (w, h, col, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: 0x08080a, side: T.BackSide })));
    const C = (r, g, b) => new T.Color(r, g, b);
    box(14, 8, C(7, 7, 7.4), 0, 14, 4);            // overhead key
    box(4, 16, C(3.2, 4.2, 6), -15, 2, 3);         // cool strip, left
    box(4, 16, C(2.2, 5.2, 3.6), 15, 0, -2);       // mint strip, right
    box(10, 3, C(5, 4.6, 4.2), 0, -3, 15);         // low front fill
    box(8, 8, C(2.4, 2.4, 2.6), 0, 4, -16);        // back rim
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.035).texture; pm.dispose();
    s.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  })();
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(3, 7, 6); scene.add(key);
  const kick = new T.PointLight(0x7ee0a8, 22, 12, 2); kick.position.set(2.4, -0.6, 2.5); scene.add(kick);

  const P = T.MeshPhysicalMaterial;
  const chrome = new P({ color: 0xf2f3f5, metalness: 1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.25 });
  const gunmetal = new P({ color: 0x1a1b20, metalness: 0.9, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const ceramic = new P({ color: 0xf6f5f1, metalness: 0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4 });
  const ink = new P({ color: 0x0c0c0f, metalness: 0.2, roughness: 0.35, clearcoat: 0.8 });
  const mint = new P({ color: 0x58d69a, metalness: 0.1, roughness: 0.2, clearcoat: 1, emissive: 0x0f5a38, emissiveIntensity: 0.9 });
  const glass = new P({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false });
  const frost = new P({ color: 0xdfe6ee, metalness: 0, roughness: 0.35, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false });

  /* a box with properly rounded edges and corners */
  function roundBox(w, h, d, r, seg) {
    const g = new T.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
      v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, i); v.normalize();
      n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
    }
    return g;
  }
  function softDisc(size, inner, outer) {      // a soft round glow or shadow, drawn once on a small canvas
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  const group = new T.Group(); scene.add(group);
  const floaters = [];
  const float = (obj, amp, speed, spin) => { floaters.push({ obj, y: obj.position.y, amp, speed, spin, ph: Math.random() * 6.28, r0: obj.rotation.clone() }); return obj; };

  // glow behind everything, and a soft shadow under the plinth
  const halo = new T.Sprite(new T.SpriteMaterial({ map: softDisc(128, "rgba(150,255,205,.55)", "rgba(150,255,205,0)"), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  halo.scale.set(9, 9, 1); halo.position.set(0.2, 0.3, -3); group.add(halo);
  const shadow = new T.Mesh(new T.PlaneGeometry(7, 7), new T.MeshBasicMaterial({ map: softDisc(128, "rgba(0,0,0,.75)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.25; group.add(shadow);

  // plinth: a thick glass disc with a lit rim
  const plinth = new T.Group(); plinth.position.y = -1.55;
  plinth.add(new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 0.16, 96), frost));
  const rim = new T.Mesh(new T.TorusGeometry(1.75, 0.022, 12, 128), new T.MeshBasicMaterial({ color: 0xbfffe0 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; plinth.add(rim);
  const rim2 = new T.Mesh(new T.TorusGeometry(1.3, 0.008, 8, 96), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 })); rim2.rotation.x = Math.PI / 2; rim2.position.y = 0.085; plinth.add(rim2);
  group.add(plinth);

  // the king
  const kp = [[0, 0], [0.74, 0], [0.78, 0.05], [0.78, 0.14], [0.7, 0.2], [0.6, 0.24], [0.56, 0.3], [0.44, 0.42], [0.34, 0.62], [0.27, 0.95], [0.24, 1.3], [0.25, 1.55], [0.4, 1.62], [0.43, 1.69], [0.33, 1.75], [0.3, 1.82], [0.36, 1.88], [0.44, 2.12], [0.47, 2.26], [0.4, 2.31], [0.2, 2.35], [0.12, 2.42], [0, 2.44]].map(a => new T.Vector2(a[0], a[1]));
  const king = new T.Group(); king.add(new T.Mesh(new T.LatheGeometry(new T.SplineCurve(kp).getPoints(90), 96), chrome));
  const cv = new T.Mesh(roundBox(0.11, 0.5, 0.11, 0.04, 4), chrome), ch = new T.Mesh(roundBox(0.34, 0.11, 0.11, 0.04, 4), chrome); cv.position.y = 2.66; ch.position.y = 2.7; king.add(cv, ch);
  king.position.set(0, -1.47, 0); king.scale.setScalar(1.12); group.add(king);

  // die: ceramic body, ink pips set into the faces
  const die = new T.Group(); die.add(new T.Mesh(roundBox(1.5, 1.5, 1.5, 0.24, 10), ceramic));
  const pipG = new T.SphereGeometry(0.14, 20, 14), F = { 1: [[0, 0]], 2: [[-.36, -.36], [.36, .36]], 3: [[-.38, -.38], [0, 0], [.38, .38]], 4: [[-.36, -.36], [.36, .36], [-.36, .36], [.36, -.36]], 5: [[-.38, -.38], [.38, .38], [-.38, .38], [.38, -.38], [0, 0]], 6: [[-.36, -.4], [-.36, 0], [-.36, .4], [.36, -.4], [.36, 0], [.36, .4]] };
  [[1, "z", 1], [6, "z", -1], [2, "x", 1], [5, "x", -1], [3, "y", 1], [4, "y", -1]].forEach(([n, ax, sg]) => F[n].forEach(([a, b]) => {
    const p = new T.Mesh(pipG, n === 1 ? mint : ink), o = 0.735 * sg; if (n === 1) p.scale.setScalar(1.5);
    if (ax === "z") { p.position.set(a, b, o); p.scale.z *= 0.28; } else if (ax === "x") { p.position.set(o, a, b); p.scale.x *= 0.28; } else { p.position.set(a, o, b); p.scale.y *= 0.28; }
    die.add(p);
  }));
  die.position.set(-3.05, 0.55, 0.4); die.rotation.set(0.5, 0.65, 0.18); die.scale.setScalar(0.92); group.add(float(die, 0.16, 0.8, [0.12, 0.2, 0.05]));

  // puzzle cube: rounded pieces, one lifting away
  const cube = new T.Group(), cg = roundBox(0.47, 0.47, 0.47, 0.07, 5);
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const out = x === 1 && y === 1 && z === 1, m = new T.Mesh(cg, out ? mint : (x + y + z) % 2 ? gunmetal : chrome);
    m.position.set(x * 0.5, y * 0.5, z * 0.5); if (out) cube.userData.loose = m; cube.add(m);
  }
  cube.position.set(3.0, 0.75, 0.1); cube.rotation.set(0.45, -0.6, 0.12); cube.scale.setScalar(0.98); group.add(float(cube, 0.18, 0.7, [0.08, -0.22, 0.04]));

  // three glass cards, fanned
  const fan = new T.Group(), cardG = roundBox(1.15, 1.65, 0.035, 0.016, 2), edgeM = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  [-1, 0, 1].forEach(k => {
    const c = new T.Group(); c.add(new T.Mesh(cardG, glass)); c.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1.15, 1.65, 0.035)), edgeM));
    const suit = new T.Mesh(new T.OctahedronGeometry(0.2), k === 0 ? mint : chrome); suit.scale.set(0.75, 1.15, 0.12); c.add(suit);
    c.position.set(k * 0.42, -Math.abs(k) * 0.08, k * 0.12); c.rotation.z = -k * 0.24; fan.add(c);
  });
  fan.position.set(-1.95, -1.05, 1.5); fan.rotation.set(-0.2, 0.5, 0.12); fan.scale.setScalar(0.8); group.add(float(fan, 0.12, 1.0, [0, 0.12, 0]));

  // wheel
  const wheel = new T.Group(); wheel.add(new T.Mesh(new T.TorusGeometry(0.8, 0.07, 20, 96), chrome)); wheel.add(new T.Mesh(new T.TorusGeometry(0.66, 0.012, 8, 96), new T.MeshBasicMaterial({ color: 0xbfffe0 })));
  for (let i = 0; i < 12; i++) { const sp = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.72, 8), chrome); sp.geometry.translate(0, 0.38, 0); sp.rotation.z = i * Math.PI / 6; wheel.add(sp); }
  const hub = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.1, 32), gunmetal); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  wheel.position.set(2.05, -1.0, 1.4); wheel.rotation.set(0.1, -0.7, 0); wheel.scale.setScalar(0.85); group.add(float(wheel, 0.12, 0.9, [0, 0, 0]));

  // orbit rings with a bead running round each
  const orbits = [[3.9, 1.12, 0.32, 0xffffff, 0.22, 0.22], [4.7, -0.9, -0.25, 0x9fffd2, 0.16, -0.15]].map(([r, tx, tz, col, op, sp]) => {
    const o = new T.Group(); o.add(new T.Mesh(new T.TorusGeometry(r, 0.006, 6, 200), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op })));
    const bead = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), new T.MeshBasicMaterial({ color: col })); o.add(bead);
    const tail = new T.Sprite(new T.SpriteMaterial({ map: halo.material.map, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 })); tail.scale.setScalar(0.5); bead.add(tail);
    o.rotation.set(Math.PI / 2 + tx * 0.28, 0, tz); o.position.y = -0.2; group.add(o); return { o, bead, r, sp };
  });

  // soft out-of-focus specks, near and far
  const N = 90, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 15; pos[i * 3 + 1] = (Math.random() - 0.5) * 7; pos[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1; }
  const dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ map: softDisc(64, "rgba(255,255,255,.9)", "rgba(255,255,255,0)"), size: 0.14, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
  scene.add(dust);

  let tx = 0, ty = 0, px = 0, py = 0, visible = true, w = 0, h = 0, fit = 1;
  function size() { w = host.clientWidth; h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; fit = Math.min(1, Math.max(0.8, (w / h) / 1.5)); cam.updateProjectionMatrix(); }
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  addEventListener("deviceorientation", e => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); }, { passive: true });
  if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(host);

  const t0 = performance.now(); let intro = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = (now - t0) / 1000; intro = Math.min(1, intro + 0.014);
    const e = 1 - Math.pow(1 - intro, 4), sc = Math.min(1, (window.scrollY || 0) / 520), m = still ? 0 : 1;
    px += (tx - px) * 0.045; py += (ty - py) * 0.045;
    group.rotation.y = px * 0.38 + m * Math.sin(t * 0.22) * 0.1; group.rotation.x = py * 0.16 + 0.06;
    group.position.y = 0.35 + sc * 1.4 - (1 - e) * 1.8; group.scale.setScalar(fit * (0.72 + e * 0.28) * (1 - sc * 0.1));
    floaters.forEach(f => {
      f.obj.position.y = f.y + m * Math.sin(t * f.speed + f.ph) * f.amp;
      f.obj.rotation.set(f.r0.x + m * f.spin[0] * t, f.r0.y + m * f.spin[1] * t, f.r0.z + m * f.spin[2] * t);
    });
    king.rotation.y = m * t * 0.35; plinth.rotation.y = -m * t * 0.1; wheel.children.forEach((c, i) => { if (i > 1 && i < 14) c.rotation.z += m * 0.012; });
    if (cube.userData.loose) cube.userData.loose.position.setScalar(0.5 * (1.3 + m * Math.sin(t * 1.3) * 0.28));
    orbits.forEach((o, i) => { const a = t * o.sp * (m || 0) + i * 2; o.bead.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0); });
    dust.rotation.y = t * 0.015 + px * 0.08; halo.material.opacity = 0.42 + m * Math.sin(t * 0.9) * 0.08; kick.intensity = 20 + m * Math.sin(t * 1.1) * 5;
    renderer.domElement.style.opacity = e * (1 - sc * 0.75);
    renderer.render(scene, cam);
  }
  requestAnimationFrame(frame);
})();
