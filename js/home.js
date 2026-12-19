/* =========================================================
   PROTEXIA — home page
   ========================================================= */
(function () {
  const $ = PX_$;
  const byId = (id) => PX_PRODUCTS.find((p) => p.id === id);

  /* ---------- product turntable (shared by the hero and the product-range showcase) ----------
     AI cut-outs on transparent backgrounds, each 1000×1000 with the product fitted to the
     same box, so every product appears the same size. The active product turns slowly on a
     rotating display platform, follows the cursor on hover, and spins out / spin in on change.
     Animations pause whenever the turntable is off screen. */
  const FINE_PTR = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const PLATFORM = `<div class="tt-platform" aria-hidden="true"><i class="glow"></i><i class="shadow"></i><i class="rim"></i><i class="ticks"></i><i class="dash"></i><i class="arc"></i></div>`;
  function turntable(root, items) {
    root.innerHTML = PLATFORM + items.map((s, i) => `
      <a class="tt-slide" href="${s.href}" tabindex="-1" aria-label="${s.name}">
        <div class="tt-turn"><div class="tt-spin"><img src="${s.src}" alt="${s.alt || s.name}" ${s.eager && !i ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false"></div></div>
        <span class="tt-name">${s.name} <i>→</i></span>
      </a>`).join("");
    const els = [...root.querySelectorAll(".tt-slide")];
    let cur = -1;
    const restart = (el) => { el.classList.add("reset"); el.offsetWidth; el.classList.remove("reset"); };
    function set(i) {
      if (i === cur) return;
      const prev = els[cur];
      cur = i;
      if (prev) {
        prev.classList.remove("on"); prev.classList.add("out");
        setTimeout(() => { if (!prev.classList.contains("on")) { prev.classList.add("reset"); prev.classList.remove("out"); prev.offsetWidth; prev.classList.remove("reset"); } }, 750);
      }
      const el = els[i];
      el.classList.remove("out"); restart(el); el.classList.add("on");
      els.forEach((e, k) => { e.tabIndex = k === i ? 0 : -1; });
    }
    if (FINE_PTR) {
      let r = null, queued = false, px = 0, py = 0;
      const apply = () => {
        queued = false;
        if (!r) return;
        const x = Math.max(0, Math.min(1, (px - r.left) / r.width)), y = Math.max(0, Math.min(1, (py - r.top) / r.height));
        root.style.setProperty("--ry", ((x - 0.5) * 50).toFixed(1) + "deg");
        root.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(1) + "deg");
      };
      root.addEventListener("pointerenter", () => { r = root.getBoundingClientRect(); root.classList.add("tracking"); });
      root.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(apply); } }, { passive: true });
      root.addEventListener("pointerleave", () => { r = null; root.classList.remove("tracking"); root.style.setProperty("--ry", "0deg"); root.style.setProperty("--rx", "0deg"); });
    }
    new IntersectionObserver((e) => root.classList.toggle("idle", !e[0].isIntersecting), { rootMargin: "80px 0px" }).observe(root);
    // decode every product image ahead of time, so the first spin-in never stalls on a decode
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
    const predecode = () => idle(() => root.querySelectorAll("img").forEach((im) => {
      im.loading = "eager";
      if (im.decode) im.decode().catch(() => {});
    }), { timeout: 2500 });
    if (document.readyState === "complete") predecode(); else window.addEventListener("load", predecode, { once: true });
    return { set };
  }

  /* ---------- hero ---------- */
  const heroSet = [
    { p: byId("px-h200"), src: "assets/products/hero-helmet.webp" },
    { p: byId("px-c300"), src: "assets/products/hero-carrier.webp" },
    { p: byId("px-s400"), src: "assets/products/hero-smart-shield.webp" },
    { p: byId("px-j100"), src: "assets/products/hero-jacket.webp" },
    { p: byId("px-p200"), src: "assets/products/hero-plate.webp" }
  ];
  const heroTT = turntable($("#heroSlides"), heroSet.map((s) => ({ src: s.src, href: "product.html?id=" + s.p.id, name: s.p.name, eager: true })));
  const stage = $("#heroSlides").parentElement;
  let hi = -1, heroTimer, heroHover = false;
  function setHero(i) {
    hi = i;
    const s = heroSet[i];
    heroTT.set(i);
    $("#hudLevel").textContent = "NIJ " + s.p.level.split(" ")[0];
    $("#hudModel").textContent = s.p.code;
    $("#hudWeight").textContent = s.p.weight.split(" ")[0].toUpperCase() + " " + (s.p.weight.split(" ")[1] || "").toUpperCase();
    document.querySelectorAll("#heroSwitch button").forEach((b, k) => b.classList.toggle("on", k === i));
    clearTimeout(heroTimer);
    if (!heroHover) heroTimer = setTimeout(() => setHero((hi + 1) % heroSet.length), 7000);
  }
  setHero(0);
  stage.addEventListener("pointerenter", () => { heroHover = true; clearTimeout(heroTimer); });
  stage.addEventListener("pointerleave", () => { heroHover = false; clearTimeout(heroTimer); heroTimer = setTimeout(() => setHero((hi + 1) % heroSet.length), 4000); });
  $("#heroSwitch").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) setHero(+b.dataset.i);
  });

  /* ---------- lightweight: comparison bars ---------- */
  const kg = (n) => (n >= 10 ? n.toFixed(0) : n.toFixed(2).replace(/0$/, "")) + " kg";
  const pctLess = (p) => Math.round((1 - p.wkg / p.compare.kg) * 100);
  $("#wcmp").innerHTML = ["px-h200", "px-j200", "px-p100", "px-p200", "px-s100"].map(byId).map((p) => {
    const w = (p.wkg / p.compare.kg) * 100;
    return `<div>
      <div class="wrow-head"><b>${p.name}</b><span class="save">−${pctLess(p)}% WEIGHT</span></div>
      <div class="wbar ours"><div class="track"><i style="--w:${w.toFixed(1)}%"></i></div><span>${kg(p.wkg)}</span></div>
      <div class="wbar conv" title="${p.compare.name}"><div class="track"><i style="--w:100%"></i></div><span>${kg(p.compare.kg)}</span></div>
    </div>`;
  }).join("");

  /* ---------- lightweight: soldier load calculator ---------- */
  const tick = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3"><path d="M5 12l5 5L20 7"/></svg>';
  const kit = PX_LIGHT.kit.map((k) => Object.assign({}, k, { p: byId(k.ref) }));
  $("#calcItems").innerHTML = kit.map((k, i) => `
    <label class="kit ${k.on ? "on" : ""}" data-i="${i}">
      <input type="checkbox" ${k.on ? "checked" : ""}>
      <span class="box">${tick}</span>
      <span><b>${k.name}</b><small>${k.p.code}${k.qty > 1 ? " × " + k.qty : ""} · vs ${k.p.compare.name[0].toLowerCase() + k.p.compare.name.slice(1)}</small></span>
      <span class="kg">${(k.p.wkg * k.qty).toFixed(2)} kg<br><span style="color:var(--dim)">${(k.p.compare.kg * k.qty).toFixed(2)} kg</span></span>
    </label>`).join("");
  const range = $("#unitRange");
  const shown = { ours: 0, conv: 0, save: 0, pct: 0, unit: 0 };
  let target = Object.assign({}, shown), animId = 0;
  function calc() {
    let ours = 0, conv = 0;
    kit.forEach((k) => { if (k.on) { ours += k.p.wkg * k.qty; conv += k.p.compare.kg * k.qty; } });
    const n = +range.value, save = conv - ours;
    range.style.setProperty("--p", ((n - range.min) / (range.max - range.min)) * 100 + "%");
    $("#unitN").textContent = n.toLocaleString("en-US");
    target = { ours, conv, save, pct: conv ? (save / conv) * 100 : 0, unit: save * n };
    const bottles = Math.round(save);
    $("#cNote").textContent = save > 0
      ? `Each soldier carries ${save.toFixed(1)} kg less, about the weight of ${bottles} one-litre water bottle${bottles === 1 ? "" : "s"}.`
      : "Select at least one item.";
    cancelAnimationFrame(animId);
    const from = Object.assign({}, shown), t0 = performance.now();
    const step = () => {
      const k0 = Math.min(1, (performance.now() - t0) / 600), e = 1 - Math.pow(1 - k0, 3);
      for (const k in target) shown[k] = from[k] + (target[k] - from[k]) * e;
      const done = k0 >= 1;
      $("#cOurs").textContent = shown.ours.toFixed(2);
      $("#cConv").textContent = shown.conv.toFixed(2);
      $("#cSave").textContent = shown.save.toFixed(2);
      $("#cPct").textContent = Math.round(shown.pct);
      const t = shown.unit >= 1000;
      $("#cUnit").textContent = t ? (shown.unit / 1000).toFixed(shown.unit >= 100000 ? 0 : 1) : Math.round(shown.unit).toLocaleString("en-US");
      $("#cUnitU").textContent = t ? "tonnes" : "kg";
      if (!done) animId = requestAnimationFrame(step);
    };
    step();
  }
  $("#calcItems").addEventListener("change", (e) => {
    const lab = e.target.closest(".kit");
    const k = kit[+lab.dataset.i];
    k.on = e.target.checked;
    lab.classList.toggle("on", k.on);
    calc();
  });
  range.addEventListener("input", calc);
  calc();

  /* ---------- showcase ---------- */
  const list = $("#showList");
  // the 3D showcase covers the armour ranges; logistics has its own section with video
  const SHOW_CATS = PX_CATEGORIES.filter((c) => c.model);
  list.innerHTML = SHOW_CATS.map((c, i) => {
    const items = PX_PRODUCTS.filter((p) => p.category === c.id).slice(0, 4).map((p) => `<li>${p.name} <span class="level" style="margin-left:auto">${p.level}</span></li>`).join("");
    return `<div class="cat-block ${i === 0 ? "on" : ""}" data-i="${i}">
      <span class="num">${c.num} / ${String(SHOW_CATS.length).padStart(2, "0")}</span>
      <h3>${c.name}</h3>
      <p>${c.blurb}</p>
      <ul>${items}</ul>
      <div><a href="products.html#${c.id}" class="btn btn-ghost btn-sm">Explore ${c.short} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div>
    </div>`;
  }).join("");
  // one representative product per range, same cut-outs and turntable as the hero
  const SHOW_IMG = {
    helmets: { id: "px-h200", src: "assets/products/hero-helmet.webp" },
    "body-armour": { id: "px-c300", src: "assets/products/hero-carrier.webp" },
    shields: { id: "px-s400", src: "assets/products/hero-smart-shield.webp" },
    panels: { id: "px-p200", src: "assets/products/hero-plate.webp" }
  };
  const show = turntable($("#showTT"), SHOW_CATS.map((c) => ({ src: SHOW_IMG[c.id].src, href: "products.html#" + c.id, name: "Explore " + c.name, alt: byId(SHOW_IMG[c.id].id).name })));
  let curCat = -1;
  function setCat(i) {
    if (i === curCat) return;
    curCat = i;
    const c = SHOW_CATS[i];
    show.set(i);
    $("#showTag").textContent = `${c.num} / ${c.short}`;
    $("#showNum").textContent = c.num;
    document.querySelectorAll(".cat-block").forEach((b, k) => b.classList.toggle("on", k === i));
  }
  setCat(0);
  const sio = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) setCat(+e.target.dataset.i); });
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll(".cat-block").forEach((b) => sio.observe(b));

  /* ---------- featured ---------- */
  const feat = ["px-h200", "px-c300", "px-s400", "px-j100", "px-p200", "px-s100"].map(byId);
  $("#featured").innerHTML = feat.map(PX_card).join("");
  $("#featured").querySelectorAll(".card").forEach((c, i) => { c.setAttribute("data-reveal", ""); c.style.setProperty("--d", (i % 3) * 0.1 + "s"); });
  PX_tilt($("#featured"));
  document.addEventListener("px:ready", () => setTimeout(() => PX_fillSnaps($("#featured")), 200));

  /* ---------- foldable container video: play only while on screen ---------- */
  const fcv = $("#fcVideo");
  if (fcv) {
    new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting && !PX_reduced) { if (fcv.preload === "none") fcv.preload = "auto"; fcv.play().catch(() => {}); }
        else fcv.pause();
      });
    }, { threshold: 0.35 }).observe(fcv);
  }

  /* ---------- impact lab (2D canvas) ---------- */
  const cv = $("#impactCanvas"), ctx = cv.getContext("2d");
  const rows = document.querySelectorAll("#layersList .layer-row");
  let W = 0, H = 0, DPR = Math.min(devicePixelRatio || 1, 2);
  function size() {
    const r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  new ResizeObserver(size).observe(cv);
  size();
  const LAYERS = [
    { c: "#30343b", w: 0.3, n: "CERAMIC" },
    { c: "#c9a641", w: 0.14, n: "ARAMID" },
    { c: "#e3e1da", w: 0.4, n: "UHMWPE" },
    { c: "#4a5a33", w: 0.16, n: "TRAUMA" }
  ];
  let cracks = [], debris = [], rings = [], lastV = "", lastS = "";
  const impV = document.getElementById("impV"), impS = document.getElementById("impS");
  const CYCLE = 4.2;
  let start = performance.now(), lastPhase = -1, visible = false;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(cv);
  function seed() {
    cracks = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
      const pts = [[0, 0]];
      let x = 0, y = 0, len = 20 + Math.random() * 110;
      for (let s = 0; s < 5; s++) { x += Math.cos(a + (Math.random() - 0.5) * 0.7) * len / 5; y += Math.sin(a + (Math.random() - 0.5) * 0.7) * len / 5; pts.push([x, y]); }
      cracks.push(pts);
    }
    debris = [];
    for (let i = 0; i < 70; i++) {
      const a = Math.PI + (Math.random() - 0.5) * 1.9;
      const sp = 80 + Math.random() * 380;
      debris.push({ x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: 1 + Math.random() * 2.8, hot: Math.random() < 0.5 });
    }
    rings = [];
  }
  seed();
  function draw(now) {
    requestAnimationFrame(draw);
    if (!visible || !W || document.hidden) return;
    const t = ((now - start) / 1000) % CYCLE;
    const cycleIdx = Math.floor((now - start) / 1000 / CYCLE);
    if (cycleIdx !== lastPhase) { lastPhase = cycleIdx; seed(); }
    ctx.clearRect(0, 0, W, H);
    // grid
    ctx.strokeStyle = "rgba(170,180,150,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const px = W * 0.56, pw = Math.max(80, W * 0.2), ph = H * 0.68, py = (H - ph) / 2 - 10, cy = py + ph / 2;
    const tHit = 1.0;
    const k = Math.max(0, t - tHit);
    // bullet
    const bx0 = -40, bxHit = px - 6;
    let bx = t < tHit ? bx0 + (bxHit - bx0) * (t / tHit) : bxHit + Math.min(1, k / 0.35) * pw * 0.48;
    const stopped = t >= tHit;
    // plate layers with back bulge
    let x = px;
    const bulge = stopped ? Math.min(1, k / 0.35) * 16 * (1 - Math.min(1, Math.max(0, k - 1.6) / 1.5) * 0.4) : 0;
    LAYERS.forEach((L, i) => {
      const w = pw * L.w;
      const startB = i >= 2 ? bulge * (i === 2 ? 0.5 : 1) : 0;
      const endB = i >= 1 ? bulge * (i === 1 ? 0.5 : i === 2 ? 1 : 1) : 0;
      ctx.fillStyle = L.c;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.quadraticCurveTo(x + w + endB * 2, cy, x + w, py + ph);
      ctx.lineTo(x, py + ph);
      ctx.quadraticCurveTo(x + startB * 2, cy, x, py);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, py, 1, ph);
      ctx.save();
      ctx.translate(x + w / 2, py + ph + 18);
      ctx.fillStyle = "rgba(170,180,150,0.7)";
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.textAlign = "center";
      if (w > ctx.measureText(L.n).width + 6) ctx.fillText(L.n, 0, 0);
      ctx.restore();
      x += w;
    });
    // energy highlight on rows
    const activeRow = !stopped ? -1 : Math.min(3, Math.floor(k / 0.22));
    rows.forEach((r, i) => r.classList.toggle("on", i === activeRow && k < 2.2));
    // cracks
    if (stopped) {
      const g = Math.min(1, k / 0.25);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw * LAYERS[0].w, ph);
      ctx.clip();
      ctx.translate(px, cy);
      ctx.strokeStyle = "rgba(225,235,200,0.85)";
      ctx.lineWidth = 1.2;
      cracks.forEach((pts) => {
        ctx.beginPath();
        const n = Math.max(1, Math.floor(pts.length * g));
        ctx.moveTo(pts[0][0] * 0.35, pts[0][1]);
        for (let i = 1; i < n; i++) ctx.lineTo(Math.abs(pts[i][0]) * 0.35, pts[i][1]);
        ctx.stroke();
      });
      ctx.restore();
      // shock rings
      for (let r = 0; r < 3; r++) {
        const kk = k - r * 0.12;
        if (kk <= 0 || kk > 1) continue;
        ctx.strokeStyle = `rgba(179,210,127,${(1 - kk) * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, cy, kk * 160, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
      }
      // flash
      if (k < 0.18) {
        const fl = 1 - k / 0.18;
        const grd = ctx.createRadialGradient(px, cy, 0, px, cy, 120);
        grd.addColorStop(0, `rgba(255,236,190,${fl})`);
        grd.addColorStop(0.3, `rgba(255,170,60,${fl * 0.6})`);
        grd.addColorStop(1, "rgba(255,120,40,0)");
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(px, cy, 120, 0, Math.PI * 2); ctx.fill();
      }
      // debris
      debris.forEach((d) => {
        const tt = Math.min(k, 1.6);
        const dx = px + d.vx * tt, dy = cy + d.vy * tt + 120 * tt * tt;
        const a = Math.max(0, 1 - k / 1.6);
        ctx.fillStyle = d.hot ? `rgba(255,190,90,${a})` : `rgba(190,200,215,${a})`;
        ctx.fillRect(dx, dy, d.s, d.s);
      });
    }
    // bullet + trail
    const fade = t > 3.6 ? Math.max(0, 1 - (t - 3.6) / 0.5) : 1;
    if (!stopped) {
      const grd = ctx.createLinearGradient(bx - 180, 0, bx, 0);
      grd.addColorStop(0, "rgba(179,210,127,0)");
      grd.addColorStop(1, "rgba(210,230,170,0.9)");
      ctx.fillStyle = grd;
      ctx.fillRect(bx - 180, cy - 1.5, 180, 3);
    }
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(bx, cy);
    const squash = stopped ? Math.min(1, k / 0.35) : 0;
    ctx.fillStyle = "#c9a053";
    ctx.beginPath();
    const len = 30 * (1 - squash * 0.55), rad = 6 * (1 + squash * 0.9);
    ctx.moveTo(-len, -6); ctx.lineTo(-6, -6);
    ctx.quadraticCurveTo(6 - squash * 6, -rad, 6 - squash * 4, 0);
    ctx.quadraticCurveTo(6 - squash * 6, rad, -6, 6);
    ctx.lineTo(-len, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // readouts
    const v = !stopped ? 847 : Math.max(0, Math.round(847 * (1 - Math.min(1, k / 0.35))));
    const vTxt = v + " m/s", sTxt = !stopped ? "INBOUND" : k < 0.35 ? "IMPACT" : "STOPPED";
    if (vTxt !== lastV) { lastV = vTxt; impV.textContent = vTxt; }
    if (sTxt !== lastS) { lastS = sTxt; impS.textContent = sTxt; impS.parentElement.className = k >= 0.35 ? "ok" : "bad"; }
    // HUD labels
    ctx.fillStyle = "rgba(170,180,150,0.8)";
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.fillText("CROSS-SECTION · HARD ARMOUR PLATE", 20, 28);
    ctx.fillStyle = "rgba(179,210,127,0.9)";
    ctx.fillText("● LIVE SIMULATION", W - 150, 28);
  }
  requestAnimationFrame(draw);

  /* ---------- lab tabs ---------- */
  const labTabs = $("#labTabs");
  labTabs.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const m = b.dataset.mode;
    labTabs.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll(".lab-pane").forEach((p) => (p.hidden = p.dataset.pane !== m));
    document.querySelectorAll(".impact > div:first-child > [data-mode]").forEach((p) => (p.hidden = p.dataset.mode !== m));
  });

  /* ---------- helmet headform test (3D, slow motion) ---------- */
  (function helmetLab() {
    const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
    const v = new PXViewer.Viewer($("#helmetLab"), { autoRotate: false, camZ: 7.6, camY: 0.9, fov: 32 });
    v.target.set(0, 0.2, 0);

    // rig = helmet + headform, fitted so the stand sits on the floor
    const holder = PX3D.build({ type: "helmet", opts: { cut: "high" }, color: "olive" });
    const g = holder.userData.inner.children[0];
    const harness = g.getObjectByName("harness");
    if (harness) harness.visible = false;
    g.add(PX3D.buildHeadform());
    const rig = new T.Group();
    rig.add(holder);
    let box = new T.Box3().setFromObject(rig);
    holder.scale.multiplyScalar(2.9 / box.getSize(V()).y);
    box = new T.Box3().setFromObject(rig);
    const c0 = box.getCenter(V());
    holder.position.x -= c0.x;
    holder.position.z -= c0.z;
    holder.position.y += -1.2 - box.min.y;
    rig.rotation.y = 0.75;
    v.pivot.add(rig);
    v.current = rig;

    // find the exact impact point on the shell with a ray
    v.scene.updateMatrixWorld(true);
    const shell = g.children[0];
    const sb = new T.Box3().setFromObject(shell);
    const target = sb.getCenter(V()).add(V(0, sb.getSize(V()).y * 0.18, 0));
    const startW = target.clone().add(V(-7, 0.35, 1.1));
    const dirW = target.clone().sub(startW).normalize();
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const hit = new T.Raycaster(startW, dirW).intersectObject(holder, true).find((h) => h.face && shown(h.object));
    if (!hit) return;
    const P = v.pivot.worldToLocal(hit.point.clone());
    const N = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
    if (N.dot(dirW) > 0) N.negate();
    const S0 = v.pivot.worldToLocal(startW.clone());
    const dir = P.clone().sub(S0).normalize();
    const dist = P.distanceTo(S0);
    const qN = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), N);
    const fx = new T.Group();
    v.pivot.add(fx);

    // textures
    function tex(draw, w = 128, h = 128) {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      const t = new T.CanvasTexture(c);
      t.encoding = T.sRGBEncoding;
      return t;
    }
    const radial = (stops) => tex((x) => {
      const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      stops.forEach(([o, col]) => gr.addColorStop(o, col));
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    });
    const glowTex = radial([[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,225,160,0.9)"], [0.5, "rgba(255,140,50,0.35)"], [1, "rgba(255,100,30,0)"]]);
    const energyTex = radial([[0, "rgba(170,225,120,0.9)"], [0.45, "rgba(130,190,80,0.35)"], [1, "rgba(90,150,50,0)"]]);
    const dentTex = tex((x) => {
      const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(12,12,10,0.95)"); gr.addColorStop(0.22, "rgba(30,30,26,0.75)");
      gr.addColorStop(0.55, "rgba(40,40,34,0.25)"); gr.addColorStop(1, "rgba(40,40,34,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      x.strokeStyle = "rgba(15,15,12,0.55)"; x.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3, r = 22 + Math.random() * 30;
        x.beginPath(); x.moveTo(64 + Math.cos(a) * 10, 64 + Math.sin(a) * 10);
        x.lineTo(64 + Math.cos(a + 0.15) * r, 64 + Math.sin(a + 0.15) * r); x.stroke();
      }
    });
    const trailTex = tex((x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgb(205,225,160)"); gr.addColorStop(1, "rgb(0,0,0)");
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }, 4, 128);
    const stripeTex = tex((x, w, h) => {
      x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#ff3344"; x.fillRect(0, 0, w, h * 0.55);
    }, 4, 32);
    stripeTex.wrapS = stripeTex.wrapT = T.RepeatWrapping;
    stripeTex.repeat.set(1, dist * 5);
    const add = (o) => Object.assign(o, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });

    // laser sight + reticle
    const laser = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, dist, 6, 1, true), new T.MeshBasicMaterial(add({ map: stripeTex, color: 0xff3344 })));
    laser.position.copy(S0).add(P).multiplyScalar(0.5);
    laser.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    fx.add(laser);
    const reticle = new T.Group();
    const redMat = new T.MeshBasicMaterial(add({ color: 0xff3344, side: T.DoubleSide }));
    reticle.add(new T.Mesh(new T.RingGeometry(0.1, 0.115, 48), redMat));
    reticle.add(new T.Mesh(new T.RingGeometry(0.03, 0.038, 24), redMat));
    [0, Math.PI / 2].forEach((r) => {
      const l = new T.Mesh(new T.PlaneGeometry(0.34, 0.006), redMat);
      l.rotation.z = r;
      reticle.add(l);
    });
    reticle.position.copy(P).addScaledVector(N, 0.03);
    reticle.quaternion.copy(qN);
    fx.add(reticle);

    // bullet (9 mm FMJ, slightly enlarged for legibility) + motion trail
    const prof = [[0, 0], [0.042, 0], [0.046, 0.01], [0.046, 0.1], [0.042, 0.14], [0.028, 0.18], [0.01, 0.2], [0, 0.205]].map(([a, b]) => new T.Vector2(a, b));
    const bGeo = new T.LatheGeometry(prof, 32);
    bGeo.translate(0, -0.205, 0);
    const bullet = new T.Mesh(bGeo, new T.MeshStandardMaterial({ color: 0xc98b4e, metalness: 0.9, roughness: 0.28, transparent: true }));
    const trail = new T.Mesh(new T.CylinderGeometry(0.03, 0.004, 1.8, 16, 1, true), new T.MeshBasicMaterial(add({ map: trailTex })));
    trail.position.y = -0.205 - 0.9;
    trail.rotation.x = Math.PI;
    bullet.add(trail);
    fx.add(bullet);

    // impact effects
    const flash = new T.Sprite(new T.SpriteMaterial(add({ map: glowTex })));
    flash.position.copy(P).addScaledVector(N, 0.06);
    fx.add(flash);
    const energy = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(add({ map: energyTex })));
    energy.position.copy(P).addScaledVector(N, 0.02);
    energy.quaternion.copy(qN);
    fx.add(energy);
    const rings = [0, 1, 2].map(() => {
      const r = new T.Mesh(new T.RingGeometry(0.93, 1, 64), new T.MeshBasicMaterial(add({ color: 0xb7e08a, side: T.DoubleSide })));
      r.position.copy(P).addScaledVector(N, 0.02);
      r.quaternion.copy(qN);
      fx.add(r);
      return r;
    });
    const dent = new T.Mesh(new T.CircleGeometry(0.12, 32), new T.MeshBasicMaterial({ map: dentTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    dent.position.copy(P).addScaledVector(N, 0.006);
    dent.quaternion.copy(qN);
    fx.add(dent);
    const NS = 90, sPos = new Float32Array(NS * 3), sVel = [];
    const refl = dir.clone().sub(N.clone().multiplyScalar(2 * dir.dot(N)));
    for (let i = 0; i < NS; i++) {
      const rnd = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.6);
      const d = refl.clone().multiplyScalar(0.5).add(N.clone().multiplyScalar(0.7)).add(rnd).normalize();
      if (d.dot(N) < 0.05) d.addScaledVector(N, 0.4).normalize();
      sVel.push(d.multiplyScalar(1.2 + Math.random() * 3.4));
    }
    const sGeo = new T.BufferGeometry();
    sGeo.setAttribute("position", new T.BufferAttribute(sPos, 3));
    const sparks = new T.Points(sGeo, new T.PointsMaterial(add({ map: glowTex, size: 0.07, color: 0xffd08a })));
    fx.add(sparks);
    const fallV = N.clone().multiplyScalar(0.9).add(V(0, 0.9, 0)).addScaledVector(dir, -0.3);
    const spinAxis = V(0, 0, 1).cross(dir).normalize();

    // HUD + layer rows
    const el = (id) => document.getElementById(id);
    const rows = document.querySelectorAll("#layersHelmet .layer-row");
    const phase = el("hPhase");
    let lastKey = "";
    function hud(key, ph, ok, vel, pen, bfd, st) {
      const k = [ph, vel, pen, bfd, st].join("|");
      if (k === lastKey) return;
      lastKey = k;
      phase.textContent = ph;
      phase.classList.toggle("ok", ok);
      el("hV").textContent = vel;
      el("hP").textContent = pen;
      el("hB").textContent = bfd;
      el("hS").textContent = st;
      el("hS").parentElement.className = st === "STOPPED" ? "ok" : "bad";
    }

    const CYCLE = 6.6, T_FIRE = 1.15, T_HIT = 1.8;
    const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    v.onTick = (time) => {
      const t = time % CYCLE;
      const ti = t - T_HIT;
      // laser + reticle
      const aim = t < T_FIRE + 0.15;
      laser.visible = reticle.visible = aim;
      if (aim) {
        stripeTex.offset.y = -time * 2;
        const a = Math.min(1, t / 0.4) * (t > T_FIRE ? 1 - (t - T_FIRE) / 0.15 : 1);
        laser.material.opacity = a * (0.55 + 0.25 * Math.sin(time * 30));
        redMat.opacity = a;
        reticle.scale.setScalar(1.6 - ease(t / 0.8) * 0.6);
        reticle.rotation.z = 0;
        reticle.quaternion.copy(qN).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), time * 0.8));
      }
      // bullet
      bullet.visible = t >= T_FIRE && ti < 3.4;
      if (bullet.visible) {
        if (ti < 0) {
          const u = (t - T_FIRE) / (T_HIT - T_FIRE);
          bullet.position.copy(S0).addScaledVector(dir, dist * u);
          bullet.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
          bullet.scale.set(1, 1, 1);
          trail.visible = true;
          bullet.material.opacity = 1;
        } else {
          trail.visible = false;
          const sq = ease(ti / 0.12);
          bullet.scale.set(1 + sq * 0.9, 1 - sq * 0.62, 1 + sq * 0.9);
          if (ti < 0.35) {
            bullet.position.copy(P).addScaledVector(dir, -0.02);
            bullet.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
          } else {
            const tt = ti - 0.35;
            bullet.position.copy(P).addScaledVector(N, 0.05).addScaledVector(fallV, tt).add(V(0, -2.6 * tt * tt, 0));
            bullet.quaternion.setFromUnitVectors(V(0, 1, 0), dir).premultiply(new T.Quaternion().setFromAxisAngle(spinAxis, tt * 9));
          }
          bullet.material.opacity = ti > 2.6 ? Math.max(0, 1 - (ti - 2.6) / 0.6) : 1;
        }
      }
      // flash, energy, rings, sparks
      flash.visible = ti >= 0 && ti < 0.3;
      if (flash.visible) { const k = Math.sin((ti / 0.3) * Math.PI); flash.scale.setScalar(0.2 + k * 1.1); flash.material.opacity = k; }
      energy.visible = ti >= 0 && ti < 1.2;
      if (energy.visible) { energy.scale.setScalar(0.1 + ease(ti / 0.9) * 1.1); energy.material.opacity = 1 - ti / 1.2; }
      rings.forEach((r, i) => {
        const k = ti - i * 0.14;
        r.visible = k > 0 && k < 0.9;
        if (r.visible) { r.scale.setScalar(0.05 + ease(k / 0.9) * 0.55); r.material.opacity = (1 - k / 0.9) * 0.9; }
      });
      sparks.visible = ti >= 0 && ti < 1.3;
      if (sparks.visible) {
        for (let i = 0; i < NS; i++) {
          const s = sVel[i];
          sPos[i * 3] = P.x + s.x * ti;
          sPos[i * 3 + 1] = P.y + s.y * ti - 4.5 * ti * ti;
          sPos[i * 3 + 2] = P.z + s.z * ti;
        }
        sGeo.attributes.position.needsUpdate = true;
        sparks.material.opacity = 1 - ti / 1.3;
      }
      // permanent-looking scuff mark (no penetration)
      dent.visible = ti >= 0;
      if (dent.visible) {
        dent.scale.setScalar(ease(ti / 0.15));
        dent.material.opacity = t > CYCLE - 0.6 ? (CYCLE - t) / 0.6 : 1;
      }
      // head + helmet jolt (damped spring) and camera punch
      const j = ti > 0 ? Math.exp(-ti * 5) * Math.sin(ti * 26) : 0;
      rig.position.set(dir.x * j * 0.05, 0, dir.z * j * 0.05);
      rig.rotation.z = -dir.x * j * 0.035;
      v.zoom = 1 - (ti > 0 ? Math.exp(-ti * 2.5) * 0.06 : 0);

      // readouts
      if (t < T_FIRE) hud(0, "Target acquired", false, "436 m/s", "—", "—", "ARMED");
      else if (ti < 0) hud(0, "Round inbound", false, "436 m/s", "—", "—", "INBOUND");
      else {
        const vel = Math.round(436 * (1 - ease(ti / 0.12)));
        const bfd = ti > 0.5 ? (16.4 * ease((ti - 0.5) / 0.8)).toFixed(1) + " mm" : "—";
        hud(0, ti < 0.3 ? "Impact" : "Round stopped · head safe", ti >= 0.3, vel + " m/s", ti > 0.4 ? "NONE" : "—", bfd, ti < 0.3 ? "IMPACT" : "STOPPED");
      }
      const active = ti >= 0 && ti < 1.6 ? Math.min(3, Math.floor(ti / 0.3)) : -1;
      rows.forEach((r, i) => r.classList.toggle("on", i === active));
    };
  })();
})();
