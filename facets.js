/* Background of dark glass plates with thin bright edges. They shift slightly with the pointer or phone tilt. */
(function () {
  const plates = [
    { p: "0,0 30,0 40,48 28,100 0,100", g: ["#141416", "#0a0a0b"], a: [0, 0, 1, 1], d: 0.3 },
    { p: "30,0 68,0 62,58 40,48", g: ["#2b2b30", "#111113"], a: [1, 0, 0, 1], d: 0.9 },
    { p: "68,0 100,0 100,45 62,58", g: ["#1a1a1d", "#0c0c0e"], a: [0, 0, 1, 1], d: 0.6 },
    { p: "62,58 100,45 100,100 70,100", g: ["#232327", "#0d0d0f"], a: [0, 0, 0.6, 1], d: 1.1 },
    { p: "40,48 62,58 70,100 28,100", g: ["#18181b", "#0b0b0d"], a: [0, 0, 1, 0.8], d: 0.75 }
  ];
  let defs = '<radialGradient id="fsheen" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';
  let shapes = "";
  plates.forEach((f, i) => {
    defs += `<linearGradient id="fg${i}" x1="${f.a[0]}" y1="${f.a[1]}" x2="${f.a[2]}" y2="${f.a[3]}"><stop offset="0" stop-color="${f.g[0]}"/><stop offset="1" stop-color="${f.g[1]}"/></linearGradient>`;
    shapes += `<polygon class="plate" data-d="${f.d}" points="${f.p}" fill="url(#fg${i})" stroke="rgba(255,255,255,.2)" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
  });
  const wrap = document.createElement("div"); wrap.className = "facets";
  wrap.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${shapes}<circle id="fspot" cx="62" cy="40" r="46" fill="url(#fsheen)"/></svg>`;
  document.body.insertBefore(wrap, document.body.firstChild);

  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const els = wrap.querySelectorAll(".plate"), spot = wrap.querySelector("#fspot");
  let tx = 0, ty = 0, x = 0, y = 0, on = true;
  addEventListener("pointermove", e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });
  addEventListener("deviceorientation", e => { if (e.gamma == null) return; tx = Math.max(-0.5, Math.min(0.5, e.gamma / 50)); ty = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 70)); });
  document.addEventListener("visibilitychange", () => { on = document.visibilityState === "visible"; if (on) requestAnimationFrame(tick); });
  const t0 = performance.now();
  function tick(now) {
    const t = (now - t0) / 1000;
    x += (tx - x) * 0.06; y += (ty - y) * 0.06;
    els.forEach((p, i) => {
      const d = +p.dataset.d, bx = Math.sin(t * 0.25 + i * 1.7) * 0.35, by = Math.cos(t * 0.2 + i) * 0.35;
      p.setAttribute("transform", `translate(${(-x * 3 * d + bx).toFixed(3)} ${(-y * 3 * d + by).toFixed(3)})`);
    });
    spot.setAttribute("cx", (62 + x * 60).toFixed(2)); spot.setAttribute("cy", (40 + y * 60).toFixed(2));
    if (on) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
