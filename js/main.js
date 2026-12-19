/* =========================================================
   PROTEXIA — shared UI: layout, preloader, cursor, reveals
   ========================================================= */
(function () {
  const PAGE = document.body.dataset.page || "home";
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M4 12l5 5L20 6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };
  window.PX_ICON = ICON;

  const NAV = [
    { href: "index.html", id: "home", label: "Home" },
    { href: "products.html", id: "products", label: "Products" },
    { href: "technology.html", id: "technology", label: "Technology" },
    { href: "about.html", id: "about", label: "About" },
    { href: "contact.html", id: "contact", label: "Contact" }
  ];

  /* ---------- layout injection ---------- */
  function header() {
    const links = NAV.map((n) => `<a href="${n.href}" class="${n.id === PAGE ? "active" : ""}">${n.label}</a>`).join("");
    const mlinks = NAV.map((n, i) => `<a href="${n.href}">${n.label}<small>0${i + 1}</small></a>`).join("");
    return `
      <header class="header" id="header">
        <div class="container">
          <a href="index.html" class="logo" aria-label="Protexia home"><img src="assets/logo.png" alt="PROTEXIA"></a>
          <nav class="nav">${links}</nav>
          <div class="header-cta">
            <a href="contact.html" class="btn btn-primary btn-sm" data-magnetic>Request a Quote ${ICON.arrow}</a>
            <button class="burger" aria-label="Menu"><span></span><span></span></button>
          </div>
        </div>
      </header>
      <div class="mobile-menu">${mlinks}
        <a href="contact.html" class="btn btn-primary" style="margin-top:30px;font-size:15px;justify-content:center;border:0">Request a Quote</a>
      </div>`;
  }
  function footer() {
    const c = window.PX_CONTACT || {};
    const cats = (window.PX_CATEGORIES || []).map((k) => `<li><a href="products.html#${k.id}">${k.name}</a></li>`).join("");
    return `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a href="index.html" class="logo"><img src="assets/logo.png" alt="PROTEXIA"></a>
              <p>Lightweight ballistic helmets, bullet resistant jackets, shields and armour panels for armed forces, paramilitary and law enforcement.</p>
            </div>
            <div><h5>Products</h5><ul>${cats}</ul></div>
            <div><h5>Company</h5><ul>
              <li><a href="about.html">About Us</a></li>
              <li><a href="technology.html">Technology</a></li>
              <li><a href="products.html">Catalogue</a></li>
              <li><a href="contact.html">Contact</a></li></ul></div>
            <div><h5>Contact</h5><ul>
              <li><a href="tel:${(c.phone || "").replace(/\s/g, "")}">${c.phone || ""}</a></li>
              <li><a href="mailto:${c.email || ""}">${c.email || ""}</a></li>
              <li style="color:var(--muted);font-size:14.5px">${c.address || ""}</li></ul></div>
          </div>
          <div class="footer-big">PROTEXIA</div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} PROTEXIA. All rights reserved.</span>
            <span>DEFENCE · PARAMILITARY · LAW ENFORCEMENT</span>
          </div>
        </div>
      </footer>`;
  }

  // preloader only when the website is opened or refreshed; not when moving between pages inside the site
  let seen = false;
  try {
    const nav = (performance.getEntriesByType("navigation")[0] || {}).type;
    seen = sessionStorage.getItem("px-nav") === "1" || nav === "back_forward";
    sessionStorage.removeItem("px-nav");
  } catch (e) {}
  document.body.insertAdjacentHTML("afterbegin", `
    <div class="bg-grid"></div><div class="noise"></div>
    <div class="progress"></div>
    <div class="curtain"></div>
    <div class="cursor"></div><div class="cursor-dot"></div>
    ${seen ? "" : `<div class="preloader"><div class="preloader-inner">
      <img src="assets/logo.png" alt="PROTEXIA">
      <div class="bar"><span></span></div>
      <div class="meta"><span>INITIALISING ARMOUR SYSTEMS</span><span class="pct">0%</span></div>
    </div></div>`}
    ${header()}`);
  const footHost = $("#site-footer");
  if (footHost) footHost.outerHTML = footer();

  /* ---------- preloader (first visit only) ---------- */
  function ready() {
    document.body.classList.remove("loading");
    document.body.classList.add("ready");
    document.dispatchEvent(new Event("px:ready"));
  }
  if (seen) {
    // page scripts after this one register their px:ready listeners first, then content reveals at once
    document.body.classList.add("page-enter");
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
    else setTimeout(ready, 0);
  } else {
    document.body.classList.add("loading");
    const pre = $(".preloader"), bar = $(".preloader .bar span"), pct = $(".preloader .pct");
    let p = 0;
    const tick = setInterval(() => {
      p = Math.min(p + Math.random() * 16, 96);
      bar.style.width = p + "%";
      pct.textContent = Math.round(p) + "%";
    }, 90);
    const finish = () => {
      clearInterval(tick);
      bar.style.width = "100%";
      pct.textContent = "100%";
      setTimeout(() => { pre.classList.add("done"); ready(); setTimeout(() => pre.remove(), 1200); }, 450);
    };
    const t0 = performance.now();
    window.addEventListener("load", () => setTimeout(finish, Math.max(0, 1400 - (performance.now() - t0))));
  }

  /* ---------- header behaviour + progress ---------- */
  const hdr = $("#header"), prog = $(".progress");
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY;
    hdr.classList.toggle("scrolled", y > 40);
    hdr.classList.toggle("hide", y > 500 && y > lastY && !document.body.classList.contains("menu-open"));
    lastY = y;
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  }
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; onScroll(); });
  }, { passive: true });
  onScroll();

  /* ---------- smooth (inertial) wheel scrolling, desktop only ---------- */
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.PX_reduced = REDUCED;
  const smooth = { target: scrollY, cur: scrollY, running: false, last: 0 };
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  function canScrollInside(el, dy) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if ((dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || (dy < 0 && el.scrollTop > 0)) return true;
      }
    }
    return false;
  }
  function smoothStep(now) {
    const dt = Math.min(0.05, (now - (smooth.last || now)) / 1000 || 1 / 60);
    smooth.last = now;
    smooth.cur += (smooth.target - smooth.cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(smooth.target - smooth.cur) < 0.4) smooth.cur = smooth.target;
    window.scrollTo(0, smooth.cur);
    if (smooth.cur !== smooth.target) requestAnimationFrame(smoothStep);
    else { smooth.running = false; smooth.last = 0; }
  }
  window.PX_scrollTo = (y) => {
    smooth.target = Math.max(0, Math.min(maxScroll(), y));
    if (!smooth.running) { smooth.cur = scrollY; smooth.running = true; requestAnimationFrame(smoothStep); }
  };
  if (FINE && !REDUCED) {
    document.documentElement.classList.add("px-smooth");
    window.addEventListener("wheel", (e) => {
      if (e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const b = document.body.classList;
      if (b.contains("loading") || b.contains("menu-open")) return;
      let dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
      if (canScrollInside(e.target, dy)) return;
      e.preventDefault();
      if (!smooth.running) smooth.target = scrollY;
      window.PX_scrollTo(smooth.target + dy);
    }, { passive: false });
    // keyboard, scrollbar drag, find-in-page: keep in sync
    window.addEventListener("scroll", () => { if (!smooth.running) smooth.target = smooth.cur = scrollY; }, { passive: true });
  }

  $(".burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));

  /* ---------- cursor ---------- */
  const cur = $(".cursor"), dot = $(".cursor-dot");
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy, cursorOn = false, lastT = 0;
  function cursorLoop(now) {
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    const k = 1 - Math.exp(-dt * 14);
    cx += (tx - cx) * k; cy += (ty - cy) * k;
    cur.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%,-50%)`;
    dot.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%,-50%)`;
    if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3) requestAnimationFrame(cursorLoop);
    else { cursorOn = false; lastT = 0; }
  }
  if (FINE) window.addEventListener("pointermove", (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!document.body.classList.contains("cursor-on")) { cx = tx; cy = ty; document.body.classList.add("cursor-on"); }
    if (!cursorOn) { cursorOn = true; requestAnimationFrame(cursorLoop); }
  }, { passive: true });
  document.addEventListener("pointerover", (e) => {
    cur.classList.toggle("hover", !!e.target.closest("a, button, .card, input, select, textarea, canvas"));
  });

  /* ---------- page transitions ---------- */
  const curtain = $(".curtain");
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    const url = new URL(a.href, location.href);
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    try { sessionStorage.setItem("px-nav", "1"); } catch (e) {}
    curtain.classList.add("in");
    setTimeout(() => (location.href = a.href), 180);
  });
  window.addEventListener("pageshow", () => curtain.classList.remove("in"));

  /* ---------- split words ---------- */
  $$("[data-split]").forEach((el) => {
    el.classList.add("split-words");
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            const w = document.createElement("span");
            w.className = "w";
            w.innerHTML = `<span style="--i:${i++}">${part}</span>`;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add("in");
      io.unobserve(el);
      // once revealed, drop the reveal timing so hover/tilt reacts instantly
      const d = parseFloat(getComputedStyle(el).transitionDelay) || 0;
      setTimeout(() => el.classList.add("done"), 1000 + d * 1000);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  window.PX_observe = (root = document) => $$("[data-reveal], [data-split], .process, .mat-card, [data-count]", root).forEach((el) => io.observe(el));
  document.addEventListener("px:ready", () => window.PX_observe());

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length;
      const t0 = performance.now(), dur = 1800;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), v = end * (1 - Math.pow(1 - k, 4));
        el.textContent = v.toFixed(dec);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => cio.observe(el));

  /* ---------- tilt + magnetic ---------- */
  window.PX_tilt = (root = document) => {
    if (matchMedia("(hover: none)").matches) return;
    $$(".card", root).forEach((c) => {
      if (c.dataset.tilt) return;
      c.dataset.tilt = "1";
      let r = null, ex = 0, ey = 0, queued = false;
      const apply = () => {
        queued = false;
        if (!r) return;
        const x = (ex - r.left) / r.width, y = (ey - r.top) / r.height;
        c.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
        c.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        c.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      };
      c.addEventListener("pointerenter", () => { r = c.getBoundingClientRect(); c.classList.add("tilting"); });
      c.addEventListener("pointermove", (e) => {
        ex = e.clientX; ey = e.clientY;
        if (!r) r = c.getBoundingClientRect();
        if (!queued) { queued = true; requestAnimationFrame(apply); }
      }, { passive: true });
      c.addEventListener("pointerleave", () => { r = null; c.classList.remove("tilting"); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
    window.addEventListener("scroll", () => $$(".card.tilting", root).forEach((c) => c.dispatchEvent(new Event("pointerenter"))), { passive: true });
  };
  function magnetic() {
    if (matchMedia("(hover: none)").matches) return;
    $$("[data-magnetic]").forEach((b) => {
      let r = null;
      b.addEventListener("pointerenter", () => (r = b.getBoundingClientRect()));
      b.addEventListener("pointermove", (e) => {
        if (!r) r = b.getBoundingClientRect();
        b.style.setProperty("--bx", (e.clientX - r.left - r.width / 2) * 0.25 + "px");
        b.style.setProperty("--by", (e.clientY - r.top - r.height / 2) * 0.35 + "px");
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--bx", "0px"); b.style.setProperty("--by", "0px"); });
    });
  }
  magnetic();

  /* ---------- product cards ---------- */
  window.PX_card = function (p) {
    const cat = PX_CATEGORIES.find((c) => c.id === p.category);
    return `
      <a class="card" href="product.html?id=${p.id}" data-cat="${p.category}" data-search="${(p.name + " " + p.code + " " + p.material + " " + (p.level || p.badge || "") + " " + (cat ? cat.name : "")).toLowerCase()}">
        <div class="card-media skeleton${p.image && p.fit === "cover" ? " photo" : ""}">
          <span class="code">${p.code}</span>
          <span class="level">${p.level ? "LVL " + p.level : p.badge || ""}</span>
          <img data-snap="${p.id}" alt="${p.name}" loading="lazy">
        </div>
        <div class="card-body">
          <h3>${p.name}</h3>
          <p>${p.tagline}</p>
          <div class="card-meta"><span>WT <b>${p.weight.split(" (")[0]}</b></span><span>${p.material.split(" ")[0]}</span>${p.compare ? `<span class="lite">−${Math.round((1 - p.wkg / p.compare.kg) * 100)}% WEIGHT</span>` : ""}</div>
          <span class="card-go">${ICON.arrow}</span>
        </div>
      </a>`;
  };
  // fill <img data-snap> progressively from the 3D renderer (or a real photo if provided)
  // product images: cached ones show instantly; others render visible-first, one per frame slot
  const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 16));
  const snapQueue = new Set();
  let snapBusy = false;
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50; };
  function loadSnap(img) {
    const p = PX_PRODUCTS.find((x) => x.id === img.dataset.snap);
    if (!p) return Promise.resolve();
    img.onload = () => { img.parentElement.classList.remove("skeleton"); img.classList.add("loaded"); };
    if (p.image || !p.model) { if (p.image) img.src = p.image; return Promise.resolve(); }
    return PXViewer.snapshotAsync(Object.assign({}, p.model, { color: p.colors[0] }), 640, 560)
      .then((url) => { img.src = url; }).catch((err) => console.warn(err));
  }
  function pumpSnaps() {
    if (snapBusy || !snapQueue.size) return;
    snapBusy = true;
    const list = [...snapQueue];
    const img = list.find(inView) || list[0]; // on-screen cards first
    snapQueue.delete(img);
    const run = () => loadSnap(img).then(() => { snapBusy = false; requestAnimationFrame(pumpSnaps); });
    if (inView(img)) requestAnimationFrame(run); else idle(run, { timeout: 300 });
  }
  const snapIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      snapIO.unobserve(e.target);
      snapQueue.add(e.target);
    });
    pumpSnaps();
  }, { rootMargin: "1200px 0px" });
  window.PX_fillSnaps = function (root = document) {
    $$("img[data-snap]", root).filter((i) => !i.src && !i.dataset.q).forEach((i) => {
      i.dataset.q = "1";
      const p = PX_PRODUCTS.find((x) => x.id === i.dataset.snap);
      const hit = p && !p.image && p.model && PXViewer.cachedSnapshot(Object.assign({}, p.model, { color: p.colors[0] }), 640, 560);
      if (hit) { i.onload = () => { i.parentElement.classList.remove("skeleton"); i.classList.add("loaded"); }; i.src = hit; }
      else snapIO.observe(i);
    });
  };

  window.PX_$ = $;
  window.PX_$$ = $$;
})();
