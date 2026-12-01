/* Faceted glass gem for the home page hero. Three.js, with a flat CSS shape if WebGL is not available. */
(function () {
  const box = document.querySelector(".gem"); if (!box) return;
  const flat = () => box.classList.add("flat");
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then(T => {
    try {
      const r = new T.WebGLRenderer({ antialias: true, alpha: true });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
      box.appendChild(r.domElement);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.1, 50); cam.position.z = 8;

      // a tiny studio of coloured lights for the facets to reflect
      const env = new T.Scene();
      const lamp = (c, x, y, z, s) => { const m = new T.Mesh(new T.SphereGeometry(s, 16, 16), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); env.add(m); };
      lamp(0x7de3ff, -7, 4, 3, 3.2); lamp(0xa78bfa, 7, 2, -2, 3.6); lamp(0xff8ad8, 2, -7, 4, 3); lamp(0xffffff, 0, 8, 1, 1.6); lamp(0x2f4bff, -5, -5, -5, 3.4);
      scene.environment = new T.PMREMGenerator(r).fromScene(env, 0.02).texture;

      const group = new T.Group(); scene.add(group);
      const geo = new T.IcosahedronGeometry(1.75, 0);
      const gem = new T.Mesh(geo, new T.MeshPhysicalMaterial({
        color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 1.8, ior: 1.75,
        iridescence: 1, iridescenceIOR: 1.5, clearcoat: 1, clearcoatRoughness: 0.05, flatShading: true,
        envMapIntensity: 1.8, attenuationColor: new T.Color(0x9fb4ff), attenuationDistance: 3.5
      }));
      group.add(gem);
      gem.add(new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 })));
      // glowing shapes inside and behind, so the glass has something to bend
      const core = new T.Mesh(new T.OctahedronGeometry(0.62, 0), new T.MeshBasicMaterial({ color: 0xa78bfa })); group.add(core);
      const orbs = [[0x7de3ff, 2.3, 0.26], [0xff8ad8, 2.6, 0.2], [0x6ef3c5, 2.0, 0.16]].map(([c, d, s], i) => {
        const o = new T.Mesh(new T.SphereGeometry(s, 20, 20), new T.MeshBasicMaterial({ color: c })); o.userData = { d, a: i * 2.1 }; scene.add(o); return o;
      });

      let w = 0, tx = 0, ty = 0, px = 0, py = 0, run = true;
      const fit = () => { const n = box.clientWidth; if (n && n !== w) { w = n; r.setSize(n, n, false); } };
      window.addEventListener("pointermove", e => { tx = (e.clientX / innerWidth - 0.5) * 0.9; ty = (e.clientY / innerHeight - 0.5) * 0.6; });
      window.addEventListener("deviceorientation", e => { if (e.gamma == null) return; tx = Math.max(-0.6, Math.min(0.6, e.gamma / 60)); ty = Math.max(-0.4, Math.min(0.4, (e.beta - 45) / 90)); });
      document.addEventListener("visibilitychange", () => { run = document.visibilityState === "visible"; if (run) requestAnimationFrame(frame); });
      const t0 = performance.now();
      function frame(now) {
        fit();
        const t = (now - t0) / 1000;
        px += (tx - px) * 0.05; py += (ty - py) * 0.05;
        gem.rotation.y = t * 0.25 + px * 1.2; gem.rotation.x = Math.sin(t * 0.3) * 0.25 + py * 1.2;
        core.rotation.y = -t * 0.8; core.rotation.z = t * 0.5;
        group.position.y = Math.sin(t * 0.8) * 0.12;
        orbs.forEach(o => { const a = o.userData.a + t * 0.45; o.position.set(Math.cos(a) * o.userData.d, Math.sin(a * 1.3) * 0.9, Math.sin(a) * o.userData.d * 0.6 - 0.6); });
        r.render(scene, cam);
        if (run && !still) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    } catch (e) { flat(); }
  }).catch(flat);
})();
