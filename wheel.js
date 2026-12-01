/* Spin wheel. Renders in 3D with Three.js when the phone supports it, and falls back to a flat canvas. */
const Wheel = (() => {
  const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
  const COLORS = ["#f4f4f5", "#3a3a40", "#c9c9cf", "#1f1f23", "#9a9aa3", "#2c2c31", "#e2e2e6", "#55555d"];
  const LIGHT = c => parseInt(c.slice(1, 3), 16) > 140;
  const TWO = Math.PI * 2;
  let names = [], rot = 0, box = null, flat = null, fctx = null, T = null, R = null, lastW = 0, sig = "";

  function paint(ctx, S, r) {
    const n = names.length || 1, c = S / 2, rad = c - S * 0.012, arc = TWO / n;
    ctx.clearRect(0, 0, S, S);
    ctx.save(); ctx.translate(c, c);
    for (let i = 0; i < n; i++) {
      const a0 = r + i * arc;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rad, a0, a0 + arc); ctx.closePath();
      const col = (n > 1 && i === n - 1 && i % COLORS.length === 0) ? COLORS[3] : COLORS[i % COLORS.length];
      ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = "rgba(5,6,15,.85)"; ctx.lineWidth = S * 0.008; ctx.stroke();
      ctx.save(); ctx.rotate(a0 + arc / 2);
      ctx.fillStyle = LIGHT(col) ? "#0b0b0d" : "#f4f4f5"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.font = "600 " + Math.round(S * (n > 12 ? 0.036 : n > 8 ? 0.044 : 0.056)) + 'px "Inter Tight", Inter, system-ui, sans-serif';
      let name = names[i] || ""; if (name.length > 13) name = name.slice(0, 12) + "…";
      ctx.fillText(name, rad - S * 0.05, 0); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, TWO); ctx.lineWidth = S * 0.02; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, S * 0.07, 0, TWO); ctx.fillStyle = "#0b0b0d"; ctx.fill();
    ctx.lineWidth = S * 0.012; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.restore();
  }

  function build() {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 50); camera.position.set(0, 0, 9.8);
    scene.add(new T.AmbientLight(0xffffff, 1.5));
    const sun = new T.DirectionalLight(0xffffff, 1.9); sun.position.set(2.5, 4, 6); scene.add(sun);
    const glow = new T.PointLight(0xffffff, 26, 20); glow.position.set(-4, -3, 3); scene.add(glow);
    const glow2 = new T.PointLight(0xffffff, 18, 20); glow2.position.set(4, 3, 3); scene.add(glow2);

    const tilt = new T.Group(); tilt.rotation.x = -0.55; tilt.position.y = -0.2; scene.add(tilt);
    const spinner = new T.Group(); tilt.add(spinner);
    const gold = new T.MeshStandardMaterial({ color: 0xf0f0f2, metalness: 0.95, roughness: 0.14 });
    const dark = new T.MeshStandardMaterial({ color: 0x141416, metalness: 0.7, roughness: 0.28 });

    const body = new T.Mesh(new T.CylinderGeometry(2.2, 2.05, 0.45, 72), dark); body.rotation.x = Math.PI / 2; spinner.add(body);
    const rim = new T.Mesh(new T.TorusGeometry(2.2, 0.1, 18, 96), gold); rim.position.z = 0.22; spinner.add(rim);
    const texCanvas = document.createElement("canvas"); texCanvas.width = texCanvas.height = 1024;
    const tex = new T.CanvasTexture(texCanvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const face = new T.Mesh(new T.CircleGeometry(2.1, 72), new T.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 }));
    face.position.z = 0.228; spinner.add(face);
    const hub = new T.Mesh(new T.CylinderGeometry(0.3, 0.36, 0.32, 32), gold); hub.rotation.x = Math.PI / 2; hub.position.z = 0.36; spinner.add(hub);
    const pegs = new T.Group(); spinner.add(pegs);

    const pointer = new T.Mesh(new T.ConeGeometry(0.24, 0.62, 4), new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.3 }));
    pointer.rotation.z = Math.PI; pointer.position.set(0, 2.42, 0.5); tilt.add(pointer);

    renderer.domElement.className = "wheel3d";
    box.appendChild(renderer.domElement);
    box.classList.add("is3d");
    R = { renderer, scene, camera, spinner, tex, texCanvas, pegs, gold };
    sig = ""; lastW = 0; refresh(); draw();
  }
  function refresh() {            // repaint the face and pegs when the names change
    const s = names.join("|"); if (!R || s === sig) return; sig = s;
    paint(R.texCanvas.getContext("2d"), 1024, 0); R.tex.needsUpdate = true;
    while (R.pegs.children.length) R.pegs.remove(R.pegs.children[0]);
    const n = Math.max(names.length, 1), arc = TWO / n, geo = new T.SphereGeometry(0.075, 12, 12);
    for (let i = 0; i < n; i++) { const p = new T.Mesh(geo, R.gold); p.position.set(Math.cos(-i * arc) * 2.2, Math.sin(-i * arc) * 2.2, 0.32); R.pegs.add(p); }
  }
  function draw() {
    if (!box) return;
    if (R) {
      const w = box.clientWidth;
      if (w && w !== lastW) { lastW = w; R.renderer.setSize(w, w, false); }
      refresh(); R.spinner.rotation.z = -rot; R.renderer.render(R.scene, R.camera);
    } else if (fctx) paint(fctx, flat.width, rot);
  }
  function mount() {
    box = $(".wheel-box"); flat = $("#wheel"); if (!box || !flat) return;
    fctx = flat.getContext("2d");
    try { import(THREE_URL).then(m => { T = m; try { build(); } catch (e) { R = null; box.classList.remove("is3d"); draw(); } }).catch(() => {}); } catch (e) {}
    window.addEventListener("resize", draw);
  }
  function set(list) { names = list || []; draw(); }
  function spin(list, w, done) {
    names = list || []; draw();
    const n = names.length || 1, arc = TWO / n;
    let target = -Math.PI / 2 - (w + 0.5) * arc;
    while (target < rot + 5 * TWO) target += TWO;
    let finished = false, last = 0;
    const fin = () => { if (finished) return; finished = true; rot = target % TWO; draw(); setTimeout(done, 650); };
    const st = { r: rot };
    const upd = () => { if (finished) return; rot = st.r; draw(); const k = Math.floor(rot / arc); if (k !== last) { last = k; beep(900, 0.02, 0.04); } };
    if (window.gsap) {
      gsap.timeline()
        .to(st, { r: rot - 0.4, duration: 0.4, ease: "power2.out", onUpdate: upd })      // wind-up
        .to(st, { r: target, duration: 4.3, ease: "power4.out", onUpdate: upd, onComplete: fin });
    } else {
      const from = rot, t0 = performance.now();
      (function frame(now) { const t = Math.min(1, (now - t0) / 4300); st.r = from + (target - from) * (1 - Math.pow(1 - t, 4)); upd(); if (t < 1) requestAnimationFrame(frame); else fin(); })(t0);
    }
    setTimeout(fin, 6500);   // safety net if the tab was in the background
  }
  return { mount, set, spin };
})();
