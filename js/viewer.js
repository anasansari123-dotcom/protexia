/* =========================================================
   PROTEXIA — WebGL viewer, studio lighting & snapshots
   ========================================================= */
(function () {
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;

  function makeEnv(renderer) {
    const pmrem = new T.PMREMGenerator(renderer);
    const s = new T.Scene();
    const room = new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0x0c110a, side: T.BackSide }));
    s.add(room);
    const panel = (w, h, color, pos, look) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color, side: T.DoubleSide }));
      m.position.copy(pos);
      m.lookAt(look || new T.Vector3());
      s.add(m);
    };
    panel(10, 4, new T.Color(3.2, 3.2, 3.4), new T.Vector3(0, 9, 2));
    panel(4, 8, new T.Color(1.5, 1.9, 1.3), new T.Vector3(-9, 2, 2));
    panel(4, 8, new T.Color(2.2, 1.9, 1.5), new T.Vector3(9, 1, -2));
    panel(8, 3, new T.Color(0.9, 1, 1.2), new T.Vector3(0, 1, 9));
    const tex = pmrem.fromScene(s, 0.035).texture;
    pmrem.dispose();
    return tex;
  }

  function addLights(scene) {
    const hemi = new T.HemisphereLight(0xd8e3c8, 0x0c1009, 0.35);
    scene.add(hemi);
    const key = new T.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.0005;
    scene.add(key);
    const rim = new T.DirectionalLight(0xa6cf86, 2.2);
    rim.position.set(-4, 2, -4);
    scene.add(rim);
    const warm = new T.DirectionalLight(0xffc98a, 0.6);
    warm.position.set(4, -1, -3);
    scene.add(warm);
  }

  function makeRenderer(canvas, opts = {}) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.75));
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.physicallyCorrectLights = false;
    return r;
  }

  /* ---------- glowing particles ---------- */
  function particleField(count = 900, radius = 6, color = 0xa8dc7c) {
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = radius * (0.35 + Math.random() * 0.65);
      const th = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * radius * 0.9;
      pos[i * 3] = Math.cos(th) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(th) * r;
      seed[i] = Math.random();
    }
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("seed", new T.BufferAttribute(seed, 1));
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uColor: { value: new T.Color(color) }, uPx: { value: Math.min(window.devicePixelRatio, 2) } },
      vertexShader: `
        attribute float seed; uniform float uTime; uniform float uPx; varying float vA;
        void main(){
          vec3 p = position;
          float a = uTime * (0.05 + seed * 0.08);
          float c = cos(a), s = sin(a);
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 0.6 + seed * 20.0) * 0.15;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.5 + seed * 3.0) * uPx * (6.0 / -mv.z);
          vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.0 + seed * 40.0));
        }`,
      fragmentShader: `
        uniform vec3 uColor; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA;
          gl_FragColor = vec4(uColor, a);
        }`
    });
    const pts = new T.Points(geo, mat);
    pts.userData.update = (t) => (mat.uniforms.uTime.value = t);
    return pts;
  }

  /* ---------- holographic scan ring + floor ---------- */
  function hudRig() {
    const g = new T.Group();
    const ringMat = new T.MeshBasicMaterial({ color: 0x8fd06a, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const ring = new T.Mesh(new T.RingGeometry(1.55, 1.58, 128), ringMat);
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    const dash = new T.Mesh(new T.RingGeometry(1.7, 1.74, 64, 1, 0, Math.PI * 1.2), ringMat.clone());
    dash.material.opacity = 0.3;
    dash.rotation.x = -Math.PI / 2;
    g.add(dash);
    const ticks = new T.Group();
    for (let i = 0; i < 72; i++) {
      const t = new T.Mesh(new T.PlaneGeometry(0.012, i % 6 === 0 ? 0.12 : 0.05), ringMat.clone());
      t.material.opacity = i % 6 === 0 ? 0.5 : 0.22;
      const a = (i / 72) * Math.PI * 2;
      t.position.set(Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9);
      t.rotation.x = -Math.PI / 2;
      t.rotation.z = -a + Math.PI / 2;
      ticks.add(t);
    }
    g.add(ticks);
    // scanning band
    const scanMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime;
        void main(){ float a = smoothstep(0.0, 1.0, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));
        float lines = 0.6 + 0.4 * step(0.5, fract(vUv.y * 40.0));
        gl_FragColor = vec4(0.55, 0.9, 0.4, a * 0.1 * lines); }`
    });
    const scan = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 0.25, 96, 1, true), scanMat);
    g.add(scan);
    const floorMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTime;
        void main(){
          vec2 p = (vUv - 0.5) * 16.0;
          vec2 g = abs(fract(p) - 0.5);
          float line = 1.0 - smoothstep(0.0, 0.04, min(g.x, g.y));
          float d = length(vUv - 0.5) * 2.0;
          float fade = 1.0 - smoothstep(0.2, 1.0, d);
          float pulse = smoothstep(0.06, 0.0, abs(d - fract(uTime * 0.18) * 1.2));
          gl_FragColor = vec4(0.42, 0.72, 0.3, (line * 0.22 + pulse * 0.25) * fade);
        }`
    });
    const floor = new T.Mesh(new T.PlaneGeometry(12, 12), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    g.add(floor);
    g.userData.update = (t) => {
      ticks.rotation.y = t * 0.15;
      dash.rotation.z = -t * 0.4;
      scan.position.y = 0.2 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 2.0;
      scan.material.uniforms.uTime.value = t;
      floorMat.uniforms.uTime.value = t;
    };
    return g;
  }

  /* =========================================================
     Viewer
     ========================================================= */
  class Viewer {
    constructor(container, opts = {}) {
      this.opts = Object.assign({ interactive: false, autoRotate: true, particles: false, hud: false, parallax: true, zoom: false, camZ: 5.2, camY: 0.35, rotateSpeed: 0.25, fov: 35 }, opts);
      this.container = container;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "px-canvas";
      container.appendChild(this.canvas);
      this.renderer = makeRenderer(this.canvas);
      this.scene = new T.Scene();
      this.scene.environment = makeEnv(this.renderer);
      this.camera = new T.PerspectiveCamera(this.opts.fov, 1, 0.1, 100);
      this.camera.position.set(0, this.opts.camY, this.opts.camZ);
      this.target = new T.Vector3(0, 0, 0);
      addLights(this.scene);

      this.stage = new T.Group();
      this.scene.add(this.stage);
      this.pivot = new T.Group();
      this.stage.add(this.pivot);

      const shadow = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ opacity: 0.35 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -1.22;
      shadow.receiveShadow = true;
      this.scene.add(shadow);
      this.shadowPlane = shadow;

      if (this.opts.hud) {
        this.hud = hudRig();
        this.hud.position.y = -1.2;
        this.scene.add(this.hud);
      }
      if (this.opts.particles) {
        this.particles = particleField(this.opts.particleCount || 900, 6);
        this.scene.add(this.particles);
      }

      this.rot = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
      this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
      this.zoom = 1;
      this.clock = new T.Clock();
      this.visible = true;
      this.transition = null;
      this.dpr = this.renderer.getPixelRatio();
      this.perf = { acc: 0, n: 0, good: 0 };
      this._bind();
      this._resize();
      this._loop = this._loop.bind(this);
      requestAnimationFrame(this._loop);
    }

    _bind() {
      const ro = new ResizeObserver(() => this._resize());
      ro.observe(this.container);
      const io = new IntersectionObserver((e) => (this.visible = e[0].isIntersecting), { threshold: 0, rootMargin: "120px 0px" });
      io.observe(this.container);
      if (this.opts.parallax) {
        window.addEventListener("pointermove", (e) => {
          this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
          this.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
        });
      }
      if (this.opts.interactive) {
        const c = this.canvas;
        let down = false, lx = 0, ly = 0;
        c.style.cursor = "grab";
        c.style.touchAction = "pan-y";
        c.addEventListener("pointerdown", (e) => { down = true; lx = e.clientX; ly = e.clientY; c.setPointerCapture(e.pointerId); c.style.cursor = "grabbing"; this.lastInteract = performance.now(); });
        c.addEventListener("pointermove", (e) => {
          if (!down) return;
          const dx = e.clientX - lx, dy = e.clientY - ly;
          lx = e.clientX; ly = e.clientY;
          this.rot.vy = dx * 0.008;
          this.rot.vx = dy * 0.006;
          this.rot.y += dx * 0.008;
          this.rot.x = Math.max(-0.7, Math.min(0.7, this.rot.x + dy * 0.006));
          this.lastInteract = performance.now();
        });
        const up = () => { down = false; c.style.cursor = "grab"; };
        c.addEventListener("pointerup", up);
        c.addEventListener("pointercancel", up);
        if (this.opts.zoom) {
          c.addEventListener("wheel", (e) => {
            e.preventDefault();
            this.zoom = Math.max(0.65, Math.min(1.6, this.zoom * (e.deltaY > 0 ? 1.08 : 0.92)));
          }, { passive: false });
        }
      }
    }

    _resize() {
      const w = this.container.clientWidth || 1, h = this.container.clientHeight || 1;
      if (w === this._w && h === this._h) return;
      this._w = w; this._h = h;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      const narrow = w / h < 0.9;
      this.camera.fov = narrow ? this.opts.fov * 1.35 : this.opts.fov;
      this.camera.updateProjectionMatrix();
    }

    /* build a model ahead of time and compile its shaders, so switching to it later
       costs no geometry build or shader compile (the usual cause of a switch hitch) */
    prepare(spec) {
      const o = window.PX3D.build(spec);
      o.userData.baseScale = o.scale.x;
      o.userData.cached = true;
      o.scale.setScalar(o.userData.baseScale * 0.001);
      // one invisible-size draw uploads buffers and builds shadow-pass shaders too
      this.pivot.add(o);
      try { this.renderer.compile(this.scene, this.camera); this.renderer.render(this.scene, this.camera); } catch (e) { /* ignore */ }
      this.pivot.remove(o);
      return o;
    }

    setModel(spec, { instant = false } = {}) {
      const next = spec && spec.isObject3D ? spec : window.PX3D.build(spec);
      if (next.userData.baseScale == null) next.userData.baseScale = next.scale.x;
      // finish any running transition: drop everything except the model currently shown
      if (this.transition) {
        const keep = this.transition.next;
        this.transition = null;
        keep.scale.setScalar(keep.userData.baseScale);
        keep.rotation.y = 0;
        keep.position.y = 0;
      }
      [...this.pivot.children].forEach((c) => { if (c !== this.current) this._dispose(c); });
      if (next === this.current) return next;
      if (next.parent) next.parent.remove(next);
      next.rotation.y = 0;
      next.position.y = 0;
      next.scale.setScalar(next.userData.baseScale);
      if (this.current && !instant) {
        this.transition = { t: 0, old: this.current, next };
        next.scale.setScalar(next.userData.baseScale * 0.001);
      } else if (this.current) {
        this._dispose(this.current);
      }
      this.pivot.add(next);
      this.current = next;
      return next;
    }

    _dispose(obj) {
      this.pivot.remove(obj);
      if (obj.userData.cached) return; // reused later, keep its GPU buffers
      obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }

    /* drop / restore resolution so the frame rate stays smooth on weaker GPUs */
    _adapt(raw) {
      const p = this.perf;
      if (raw > 0.25) return; // tab switch or hiccup, ignore
      p.acc += raw; p.n++;
      if (p.n < 45) return;
      const avg = p.acc / p.n;
      p.acc = 0; p.n = 0;
      const maxDpr = Math.min(window.devicePixelRatio || 1, 1.75);
      let next = this.dpr;
      if (avg > 1 / 45) { next = Math.max(0.75, this.dpr - 0.25); p.good = 0; }
      else if (avg < 1 / 58) { if (++p.good >= 4) { next = Math.min(maxDpr, this.dpr + 0.25); p.good = 0; } }
      if (next !== this.dpr) {
        this.dpr = next;
        this.renderer.setPixelRatio(next);
        this.renderer.setSize(this._w, this._h, false);
      }
    }

    _loop() {
      requestAnimationFrame(this._loop);
      if (!this.visible || document.hidden) { this.clock.getDelta(); return; }
      const raw = this.clock.getDelta();
      const dt = Math.min(raw, 0.05);
      const t = this.clock.elapsedTime;
      this._adapt(raw);
      const k05 = 1 - Math.exp(-dt * 3), k10 = 1 - Math.exp(-dt * 6);

      // transitions
      if (this.transition) {
        const tr = this.transition;
        tr.t = Math.min(1, tr.t + dt * 1.25);
        // old model leaves during the first 60%, new one arrives over the last 70%:
        // a short overlap reads as one continuous motion instead of pop-out / pop-in
        const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x ** 3 : 1 - Math.pow(-2 * x + 2, 3) / 2);
        const eo = ease(tr.t / 0.6);
        const en = 1 - Math.pow(1 - Math.max(0, Math.min(1, (tr.t - 0.3) / 0.7)), 3);
        const ob = tr.old.userData.baseScale;
        tr.old.scale.setScalar(ob * Math.max(0.001, 1 - eo));
        tr.old.rotation.y = eo * 1.4;
        tr.old.position.y = eo * 0.35;
        const nb = tr.next.userData.baseScale;
        tr.next.scale.setScalar(nb * Math.max(0.001, en));
        tr.next.rotation.y = (1 - en) * -1.4;
        tr.next.position.y = (1 - en) * -0.35;
        if (tr.t >= 1) {
          this._dispose(tr.old);
          tr.next.rotation.y = 0;
          tr.next.position.y = 0;
          this.transition = null;
        }
      }

      // rotation
      const idle = !this.lastInteract || performance.now() - this.lastInteract > 2500;
      if (this.opts.autoRotate && idle) this.rot.y += dt * this.opts.rotateSpeed;
      const f60 = dt * 60;
      if (!idle) { this.rot.vy *= Math.pow(0.92, f60); } else if (this.opts.interactive) { this.rot.y += this.rot.vy * f60; this.rot.vy *= Math.pow(0.94, f60); this.rot.x *= Math.pow(0.985, f60); }
      this.pivot.rotation.y = this.rot.y;
      this.pivot.rotation.x = this.rot.x;

      // float + parallax
      this.mouse.sx += (this.mouse.x - this.mouse.sx) * k05;
      this.mouse.sy += (this.mouse.y - this.mouse.sy) * k05;
      this.stage.position.y = Math.sin(t * 1.1) * 0.05;
      this.stage.rotation.z = this.mouse.sx * -0.04;
      this.stage.rotation.x = this.mouse.sy * 0.06;
      const z = this.opts.camZ * this.zoom;
      this.camera.position.x += (this.mouse.sx * 0.5 - this.camera.position.x) * k05;
      this.camera.position.y += (this.opts.camY - this.mouse.sy * 0.25 - this.camera.position.y) * k05;
      this.camera.position.z += (z - this.camera.position.z) * k10;
      this.camera.lookAt(this.target);

      if (this.particles) this.particles.userData.update(t);
      if (this.hud) this.hud.userData.update(t);
      if (this.onTick) this.onTick(t, dt);
      this.renderer.render(this.scene, this.camera);
    }
  }

  /* =========================================================
     Snapshots — render product "photos" from the 3D models
     ========================================================= */
  let snapR = null, snapScene = null, snapCam = null;
  const snapCache = {};
  function snapshot(spec, w = 720, h = 720) {
    const key = JSON.stringify(spec) + w + "x" + h;
    if (snapCache[key]) return snapCache[key];
    if (!snapR) {
      const c = document.createElement("canvas");
      snapR = makeRenderer(c, { preserve: true, maxDpr: 1 });
      snapR.setPixelRatio(1);
      snapScene = new T.Scene();
      snapScene.environment = makeEnv(snapR);
      addLights(snapScene);
      const shadow = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: 0.4 }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -1.15;
      shadow.receiveShadow = true;
      snapScene.add(shadow);
      snapCam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    }
    snapR.setSize(w, h, false);
    snapCam.aspect = w / h;
    snapCam.updateProjectionMatrix();
    snapCam.position.set(2.6, 1.25, 5.4);
    snapCam.lookAt(0, -0.05, 0);
    const m = window.PX3D.build(spec);
    m.rotation.y = spec.type === "vest" || spec.type === "shield" || spec.type === "panel" ? 0.35 : 0.75;
    snapScene.add(m);
    snapR.render(snapScene, snapCam);
    const url = snapR.domElement.toDataURL("image/png");
    snapScene.remove(m);
    m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    snapCache[key] = url;
    return url;
  }

  const blobCache = {};
  const LS = "pxsnap:v2:";
  function cachedSnapshot(spec, w = 720, h = 720) {
    const key = JSON.stringify(spec) + w + "x" + h;
    if (snapCache[key]) return snapCache[key];
    try { const d = localStorage.getItem(LS + key); if (d) return (snapCache[key] = d); } catch (e) {}
    return null;
  }
  function snapshotAsync(spec, w = 720, h = 720) {
    const key = JSON.stringify(spec) + w + "x" + h;
    if (blobCache[key]) return blobCache[key];
    const hit = cachedSnapshot(spec, w, h);
    if (hit) return (blobCache[key] = Promise.resolve(hit));
    blobCache[key] = new Promise((resolve) => {
      if (snapCache[key]) return resolve(snapCache[key]);
      if (!snapR) snapshot({ type: "panel" }, 8, 8); // init renderer
      snapR.setSize(w, h, false);
      snapCam.aspect = w / h;
      snapCam.updateProjectionMatrix();
      snapCam.position.set(2.6, 1.25, 5.4);
      snapCam.lookAt(0, -0.05, 0);
      const m = window.PX3D.build(spec);
      m.rotation.y = spec.type === "vest" || spec.type === "shield" || spec.type === "panel" ? 0.35 : 0.75;
      snapScene.add(m);
      snapR.render(snapScene, snapCam);
      snapScene.remove(m);
      m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      snapR.domElement.toBlob((b) => {
        const url = b ? URL.createObjectURL(b) : snapR.domElement.toDataURL("image/png");
        snapCache[key] = url;
        resolve(url);
        // keep a copy so the next page / visit shows it instantly
        if (b) {
          const fr = new FileReader();
          fr.onload = () => { try { localStorage.setItem(LS + key, fr.result); } catch (e) {} };
          fr.readAsDataURL(b);
        }
      }, "image/webp", 0.92);
    });
    return blobCache[key];
  }

  window.PXViewer = { Viewer, snapshot, snapshotAsync, cachedSnapshot, makeRenderer, makeEnv, addLights, particleField };
})();
