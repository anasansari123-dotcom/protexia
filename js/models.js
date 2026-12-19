/* =========================================================
   PROTEXIA — procedural 3D product models (Three.js r149)
   PX3D.build({type, opts, color}) -> THREE.Group
   ========================================================= */
(function () {
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false;
  const PX3D = (window.PX3D = {});
  const V3 = (x, y, z) => new T.Vector3(x, y, z);

  /* ---------- shared textures ---------- */
  const texCache = {};
  function weaveTexture() {
    if (texCache.weave) return texCache.weave;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#d8d8d8";
    g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        const odd = ((x + y) / 4) % 2;
        g.fillStyle = odd ? "#c4c4c4" : "#ececec";
        g.fillRect(x, y, odd ? 4 : 3, odd ? 3 : 4);
      }
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(6, 6);
    t.encoding = T.sRGBEncoding;
    return (texCache.weave = t);
  }
  function quiltTexture() {
    if (texCache.quilt) return texCache.quilt;
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#e6e6e6";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#9a9a9a";
    g.lineWidth = 2;
    g.setLineDash([6, 5]);
    for (let i = -256; i < 512; i += 42) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke();
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(1.2, 1.2);
    t.encoding = T.sRGBEncoding;
    return (texCache.quilt = t);
  }
  function labelTexture(lines, opts = {}) {
    const w = opts.w || 512, h = opts.h || 256;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
    if (opts.border) {
      g.strokeStyle = opts.border; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    const n = lines.length;
    lines.forEach((ln, i) => {
      const size = ln.size || 40;
      g.font = `${ln.weight || 700} ${size}px "Chakra Petch", "Arial Narrow", Arial, sans-serif`;
      g.fillStyle = ln.color || "#eef1e6";
      if (ln.spacing && "letterSpacing" in g) g.letterSpacing = ln.spacing + "px";
      const y = ln.y != null ? ln.y * h : ((i + 0.5) / n) * h;
      g.fillText(ln.text, w / 2, y);
      if ("letterSpacing" in g) g.letterSpacing = "0px";
    });
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }

  /* ---------- materials ---------- */
  function hex(c) {
    if (typeof c === "number") return c;
    if (!c) return 0x4b5528;
    if (window.PX_COLORS && PX_COLORS[c]) c = PX_COLORS[c].hex;
    return parseInt(String(c).replace("#", ""), 16);
  }
  function M(color) {
    const base = new T.Color(hex(color));
    const darker = base.clone().multiplyScalar(0.62);
    return {
      shell: new T.MeshPhysicalMaterial({ color: base, roughness: 0.62, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.55 }),
      fabric: new T.MeshStandardMaterial({ color: base, roughness: 0.95, metalness: 0, map: weaveTexture(), bumpMap: weaveTexture(), bumpScale: 0.004 }),
      fabricDark: new T.MeshStandardMaterial({ color: darker, roughness: 0.95, map: weaveTexture(), bumpMap: weaveTexture(), bumpScale: 0.004 }),
      rubber: new T.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, metalness: 0 }),
      inner: new T.MeshStandardMaterial({ color: 0x24272c, roughness: 0.95, side: T.BackSide }),
      metal: new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.9, roughness: 0.32 }),
      gunmetal: new T.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.85, roughness: 0.42 }),
      ceramic: new T.MeshPhysicalMaterial({ color: 0x2a2d33, metalness: 0.15, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      glass: new T.MeshPhysicalMaterial({ color: 0xb6cfa8, metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.26, clearcoat: 1, clearcoatRoughness: 0, side: T.DoubleSide, depthWrite: false }),
      lens: new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfe4ff, emissiveIntensity: 2.2, roughness: 0.2 }),
      backer: new T.MeshStandardMaterial({ color: 0xe3e1da, roughness: 0.7, metalness: 0 })
    };
  }

  /* ---------- helpers ---------- */
  function subdivideRange(pos, uv, start, count, maxEdge, outP, outU) {
    const P = [], U = [];
    const push = (a, b, c, ua, ub, uc, depth) => {
      const dAB = Math.hypot(a[0] - b[0], a[1] - b[1]), dBC = Math.hypot(b[0] - c[0], b[1] - c[1]), dCA = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const m = Math.max(dAB, dBC, dCA);
      if (m <= maxEdge || depth > 12) { outP.push(...a, ...b, ...c); outU.push(...ua, ...ub, ...uc); return; }
      const mid = (p, q) => p.map((v, i) => (v + q[i]) / 2);
      if (m === dAB) { const M_ = mid(a, b), mu = mid(ua, ub); push(a, M_, c, ua, mu, uc, depth + 1); push(M_, b, c, mu, ub, uc, depth + 1); }
      else if (m === dBC) { const M_ = mid(b, c), mu = mid(ub, uc); push(a, b, M_, ua, ub, mu, depth + 1); push(a, M_, c, ua, mu, uc, depth + 1); }
      else { const M_ = mid(c, a), mu = mid(uc, ua); push(a, b, M_, ua, ub, mu, depth + 1); push(M_, b, c, mu, ub, uc, depth + 1); }
    };
    for (let i = start; i < start + count; i += 3) {
      const v = (k) => [pos.getX(k), pos.getY(k), pos.getZ(k)], w = (k) => [uv.getX(k), uv.getY(k)];
      push(v(i), v(i + 1), v(i + 2), w(i), w(i + 1), w(i + 2), 0);
    }
  }
  // Bend a flat slab (Extrude/Plane geometry) along z = z0 + fn(x, y), with smooth caps.
  function bendGeometry(geo, fn, maxEdge = 0.06) {
    if (geo.index) geo = geo.toNonIndexed();
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count: pos.count, materialIndex: 0 }];
    const outP = [], outU = [], newGroups = [];
    groups.forEach((gr) => {
      const before = outP.length / 3;
      if (gr.materialIndex === 0) subdivideRange(pos, uv, gr.start, gr.count, maxEdge, outP, outU);
      else for (let i = gr.start; i < gr.start + gr.count; i++) { outP.push(pos.getX(i), pos.getY(i), pos.getZ(i)); outU.push(uv.getX(i), uv.getY(i)); }
      newGroups.push({ start: before, count: outP.length / 3 - before, materialIndex: gr.materialIndex });
    });
    const out = new T.BufferGeometry();
    out.setAttribute("position", new T.Float32BufferAttribute(outP, 3));
    out.setAttribute("uv", new T.Float32BufferAttribute(outU, 2));
    if (geo.groups.length) newGroups.forEach((g) => out.addGroup(g.start, g.count, g.materialIndex));
    const p = out.attributes.position;
    const capFlags = new Uint8Array(p.count);
    newGroups.forEach((g) => { if (g.materialIndex === 0) for (let i = g.start; i < g.start + g.count; i++) capFlags[i] = 1; });
    const zs = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { zs[i] = p.getZ(i); p.setZ(i, zs[i] + fn(p.getX(i), p.getY(i))); }
    out.computeVertexNormals();
    const n = out.attributes.normal, e = 0.001;
    for (let i = 0; i < p.count; i++) {
      if (!capFlags[i]) continue;
      const x = p.getX(i), y = p.getY(i), f = fn(x, y);
      const fx = (fn(x + e, y) - f) / e, fy = (fn(x, y + e) - f) / e;
      const sgn = n.getZ(i) >= 0 ? 1 : -1;
      const v = new T.Vector3(-fx * sgn, -fy * sgn, sgn).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    return out;
  }
  function roundRectShape(w, h, r, cx = 0, cy = 0, rTop) {
    const s = new T.Shape();
    const x = cx - w / 2, y = cy - h / 2;
    const rt = rTop == null ? r : rTop;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - rt);
    s.quadraticCurveTo(x + w, y + h, x + w - rt, y + h);
    s.lineTo(x + rt, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - rt);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function roundRectPath(w, h, r, cx, cy) {
    const p = new T.Path();
    const x = cx - w / 2, y = cy - h / 2;
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r);
    p.quadraticCurveTo(x, y, x + r, y);
    return p;
  }
  function rbox(w, h, d, r = 0.02) {
    const s = roundRectShape(w, h, Math.min(r, w / 2, h / 2));
    const g = new T.ExtrudeGeometry(s, { depth: d - r * 2 > 0 ? d - r * 2 : d * 0.5, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.8, bevelSegments: 3, curveSegments: 6 });
    g.center();
    return g;
  }
  function strap(points, width, thick, closed = false) {
    const curve = new T.CatmullRomCurve3(points, closed);
    const s = new T.Shape();
    s.moveTo(-width / 2, -thick / 2);
    s.lineTo(width / 2, -thick / 2);
    s.lineTo(width / 2, thick / 2);
    s.lineTo(-width / 2, thick / 2);
    s.lineTo(-width / 2, -thick / 2);
    return new T.ExtrudeGeometry(s, { steps: 48, bevelEnabled: false, extrudePath: curve });
  }
  function mesh(geo, mat, cast = true) {
    const m = new T.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }

  /* =========================================================
     HELMET  (FAST-style high-cut / MICH-style full-cut)
     convention: p = 0 front (+z), ±PI/2 sides, PI back; theta from crown
     ========================================================= */
  function buildHelmet(opts, mat) {
    const g = new T.Group();
    const cut = opts.cut || "high";
    const PI = Math.PI;
    const S = V3(1.0, 1.06, 1.16); // width, height, length (real helmets are ~15% longer than wide)

    // rim line, defined by key points (phi, theta/PI) and smooth-stepped between them
    const KEYS = cut === "high"
      ? [[0, 0.515], [0.5, 0.52], [0.78, 0.47], [0.98, 0.385], [1.9, 0.385], [2.2, 0.5], [2.45, 0.6], [PI, 0.615]]
      : [[0, 0.515], [0.55, 0.53], [1.05, 0.62], [2.15, 0.64], [2.55, 0.63], [PI, 0.62]];
    function rim(p) {
      let a = Math.abs(Math.atan2(Math.sin(p), Math.cos(p)));
      for (let i = 0; i < KEYS.length - 1; i++) {
        const [p0, v0] = KEYS[i], [p1, v1] = KEYS[i + 1];
        if (a <= p1) {
          const t = (a - p0) / (p1 - p0), s = t * t * (3 - 2 * t);
          return PI * (v0 + (v1 - v0) * s);
        }
      }
      return PI * KEYS[KEYS.length - 1][1];
    }
    // slightly flattened crown + near-vertical sides
    const prof = (th) => 1 - 0.05 * Math.pow(Math.cos(th), 4);
    function surf(th, p, r = 1) {
      const k = r * prof(th);
      return V3(Math.sin(th) * Math.sin(p) * k * S.x, Math.cos(th) * k * S.y, Math.sin(th) * Math.cos(p) * k * S.z);
    }
    function normalAt(th, p) {
      const e = 0.002;
      const a = surf(th + e, p).sub(surf(th - e, p));
      const b = surf(th, p + e).sub(surf(th, p - e));
      const n = new T.Vector3().crossVectors(b, a).normalize();
      if (th < 0.01) n.set(0, 1, 0);
      return n;
    }
    function orient(obj, th, p, r) {
      const n = normalAt(th, p);
      const up = surf(Math.max(0.001, th - 0.01), p).sub(surf(th + 0.01, p)).normalize(); // towards crown
      const x = new T.Vector3().crossVectors(up, n).normalize();
      const y = new T.Vector3().crossVectors(n, x).normalize();
      obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n));
      obj.position.copy(surf(th, p, r));
      return obj;
    }

    // ---- shell ----
    const TL = PI * 0.65;
    const shellGeo = new T.SphereGeometry(1, 160, 90, 0, PI * 2, 0, TL);
    const pos = shellGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const theta = Math.acos(Math.max(-1, Math.min(1, y)));
      const p = Math.atan2(x, z);
      const v = surf((theta / TL) * rim(p), p);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    shellGeo.computeVertexNormals();
    g.add(mesh(shellGeo, mat.shell));
    // interior (dark padding colour) — slightly smaller copy, back faces only
    const inGeo = shellGeo.clone().scale(0.965, 0.965, 0.965);
    g.add(mesh(inGeo, mat.inner, false));

    // rubber edge trim
    const rimPts = [];
    for (let i = 0; i < 240; i++) {
      const p = (i / 240) * PI * 2;
      rimPts.push(surf(rim(p), p, 0.985));
    }
    g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPts, true, "centripetal"), 480, 0.03, 10, true), mat.rubber));

    // ---- loop (velcro) panels: sit just proud of the shell ----
    function panel(p0, p1, t0, t1) {
      const geo = new T.SphereGeometry(1, 24, 10, p0 + PI / 2, p1 - p0, t0, t1 - t0);
      const pp = geo.attributes.position;
      for (let i = 0; i < pp.count; i++) {
        const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
        const th = Math.acos(Math.max(-1, Math.min(1, y))), p = Math.atan2(x, z);
        const v = surf(th, p, 1.012);
        pp.setXYZ(i, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      return mesh(geo, mat.fabricDark);
    }
    if (cut === "high") {
      g.add(panel(-0.42, 0.42, 0.06 * PI, 0.3 * PI));           // crown strip
      g.add(panel(PI - 0.55, PI + 0.55, 0.3 * PI, 0.5 * PI));   // rear
      [-1, 1].forEach((s) => {
        const a = s > 0 ? 1.05 : -1.85, b = s > 0 ? 1.85 : -1.05;
        g.add(panel(a, b, 0.2 * PI, 0.3 * PI));                  // sides above rails
      });
    } else {
      g.add(panel(-0.35, 0.35, 0.04 * PI, 0.18 * PI));
      g.add(panel(PI - 0.4, PI + 0.4, 0.34 * PI, 0.46 * PI));
    }

    if (cut === "high") {
      // ---- ARC accessory rails along each side ----
      const RT = 0.335 * PI;
      [-1, 1].forEach((s) => {
        const N = 16, segGeo = rbox(1, 0.11, 0.05, 0.014);
        for (let i = 0; i < N; i++) {
          const pa = s * (0.95 + (i / N) * 1.0), pb = s * (0.95 + ((i + 1) / N) * 1.0);
          const A = surf(RT, pa, 1.03), B = surf(RT, pb, 1.03);
          const pm = (pa + pb) / 2, nrm = normalAt(RT, pm);
          const tan = B.clone().sub(A), len = tan.length();
          tan.normalize();
          const bit = new T.Vector3().crossVectors(nrm, tan).normalize();
          const n2 = new T.Vector3().crossVectors(tan, bit).normalize();
          const seg = mesh(segGeo, mat.gunmetal);
          seg.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tan, bit, n2));
          seg.position.copy(A).add(B).multiplyScalar(0.5);
          seg.scale.x = len * 1.06;
          g.add(seg);
        }
        // rail slots + screws
        for (let k = 0; k < 5; k++) {
          const p = s * (1.05 + k * 0.2);
          const slot = orient(mesh(rbox(0.07, 0.03, 0.02, 0.008), mat.rubber), RT, p, 1.058);
          g.add(slot);
        }
        [1.0, 1.45, 1.9].forEach((pp) => {
          const b = orient(new T.Group(), RT, s * pp, 1.06);
          const head = mesh(new T.CylinderGeometry(0.022, 0.022, 0.02, 14), mat.metal);
          head.rotation.x = PI / 2;
          b.add(head);
          g.add(b);
        });
      });

      // ---- NVG shroud (front, above the brow) ----
      const shroud = new T.Group();
      const sh = new T.Shape();
      sh.moveTo(-0.2, -0.1); sh.lineTo(0.2, -0.1); sh.lineTo(0.15, 0.12); sh.quadraticCurveTo(0, 0.16, -0.15, 0.12); sh.lineTo(-0.2, -0.1);
      const shGeo = new T.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 });
      shroud.add(mesh(shGeo, mat.gunmetal));
      const hole = mesh(rbox(0.14, 0.055, 0.03, 0.012), mat.rubber);
      hole.position.set(0, -0.035, 0.045);
      shroud.add(hole);
      [-0.13, 0.13].forEach((x) => {
        const sc = mesh(new T.CylinderGeometry(0.016, 0.016, 0.02, 12), mat.metal);
        sc.rotation.x = PI / 2;
        sc.position.set(x, 0.07, 0.05);
        shroud.add(sc);
      });
      orient(shroud, 0.41 * PI, 0, 1.0);
      g.add(shroud);
    } else {
      // full cut: harness bolts + small front shroud mount
      [-1, 1].forEach((s) => {
        const b = orient(new T.Group(), 0.5 * PI, s * PI * 0.5, 1.01);
        const head = mesh(new T.CylinderGeometry(0.035, 0.035, 0.025, 16), mat.gunmetal);
        head.rotation.x = PI / 2;
        b.add(head);
        g.add(b);
      });
      const b = orient(new T.Group(), 0.44 * PI, 0, 1.01);
      const head = mesh(new T.CylinderGeometry(0.03, 0.03, 0.025, 16), mat.gunmetal);
      head.rotation.x = PI / 2;
      b.add(head);
      g.add(b);
    }

    // ---- interior pads (visible from low angles) ----
    [[0, 0], [0.32 * PI, 0], [0.32 * PI, PI], [0.32 * PI, PI / 2], [0.32 * PI, -PI / 2]].forEach(([th, p]) => {
      const pad = orient(mesh(rbox(0.24, 0.2, 0.05, 0.04), mat.fabricDark, false), Math.max(th, 0.02), p, 0.86);
      g.add(pad);
    });

    // ---- retention harness: webbing straps + chin cup + rear dial ----
    const hz = new T.Group();
    hz.name = "harness";
    const web = opts.webbing ? mat.fabric : mat.rubber;
    g.add(hz);
    const chin = V3(0, -0.86, 0.5);
    [-1, 1].forEach((s) => {
      const pf = s * 0.95, pb = s * 2.05;
      const fa = surf(rim(pf) - 0.03, pf, 0.95), ba = surf(rim(pb) - 0.03, pb, 0.95);
      const meet = V3(s * 0.72, -0.5, 0.2);
      hz.add(mesh(strap([fa, V3(fa.x * 0.98, fa.y - 0.18, fa.z * 0.9), meet], 0.05, 0.01), web));
      hz.add(mesh(strap([ba, V3(ba.x * 0.98, ba.y - 0.12, ba.z * 0.85), meet], 0.05, 0.01), web));
      hz.add(mesh(strap([meet, V3(s * 0.55, -0.72, 0.38), V3(s * 0.14, chin.y, chin.z)], 0.05, 0.01), web));
      const buckle = mesh(rbox(0.06, 0.08, 0.025, 0.01), mat.gunmetal);
      buckle.position.copy(meet);
      buckle.lookAt(V3(0, -0.5, 0.2));
      hz.add(buckle);
    });
    const cup = mesh(new T.SphereGeometry(0.13, 24, 12, 0, PI * 2, PI * 0.45, PI * 0.4), mat.rubber);
    cup.scale.set(1.1, 0.7, 0.75);
    cup.position.copy(chin).add(V3(0, 0.05, 0));
    cup.rotation.x = -0.5;
    hz.add(cup);
    const dial = mesh(new T.CylinderGeometry(0.075, 0.075, 0.04, 24), mat.rubber);
    dial.rotation.x = PI / 2;
    dial.position.copy(surf(rim(PI) + 0.06 * PI, PI, 0.8));
    hz.add(dial);
    const neck = strap([surf(rim(2.05) - 0.03, 2.05, 0.93), dial.position.clone(), surf(rim(-2.05) - 0.03, -2.05, 0.93)], 0.06, 0.012);
    hz.add(mesh(neck, web));

    // ---- optional ballistic visor ----
    if (opts.visor) {
      const vg = new T.SphereGeometry(1.1, 64, 32, PI / 2 - 1.05, 2.1, PI * 0.38, PI * 0.36);
      vg.scale(S.x, S.y, S.z);
      const visor = mesh(vg, mat.glass, false);
      visor.renderOrder = 2;
      g.add(visor);
      const vt = new T.SphereGeometry(1.105, 64, 4, PI / 2 - 1.07, 2.14, PI * 0.375, PI * 0.02);
      vt.scale(S.x, S.y, S.z);
      g.add(mesh(vt, mat.rubber));
      [-1, 1].forEach((s) => {
        const hinge = orient(new T.Group(), 0.45 * PI, s * 1.2, 1.05);
        const hc = mesh(new T.CylinderGeometry(0.1, 0.1, 0.06, 24), mat.gunmetal);
        hc.rotation.x = PI / 2;
        hinge.add(hc);
        g.add(hinge);
      });
    }

    const wrap = new T.Group();
    wrap.add(g);
    wrap.rotation.x = 0.1;
    return wrap;
  }

  /* =========================================================
     VEST / BULLET RESISTANT JACKET
     ========================================================= */
  function buildVest(opts, mat) {
    const g = new T.Group();
    const conceal = !!opts.concealable;
    const bendK = 0.38;
    const DEPTH = conceal ? 0.1 : 0.2;
    const FRONT_Z = 0.32;

    function panelShape(neckY, front) {
      const s = new T.Shape();
      const W = conceal ? 0.78 : 0.8;
      const B = conceal ? -1.05 : -0.98;
      s.moveTo(-W + 0.12, B);
      s.lineTo(W - 0.12, B);
      s.quadraticCurveTo(W, B, W, B + 0.12);
      s.lineTo(W, 0.42);
      s.quadraticCurveTo(W - 0.02, 0.72, 0.6, 0.8);
      s.lineTo(0.54, 1.12);
      s.quadraticCurveTo(0.53, 1.18, 0.46, 1.18);
      s.lineTo(0.33, 1.18);
      s.quadraticCurveTo(0.28, neckY, 0, neckY);
      s.quadraticCurveTo(-0.28, neckY, -0.33, 1.18);
      s.lineTo(-0.46, 1.18);
      s.quadraticCurveTo(-0.53, 1.18, -0.54, 1.12);
      s.lineTo(-0.6, 0.8);
      s.quadraticCurveTo(-W + 0.02, 0.72, -W, 0.42);
      s.lineTo(-W, B + 0.12);
      s.quadraticCurveTo(-W, B, -W + 0.12, B);
      return s;
    }
    function panel(neckY, sign) {
      const geo = new T.ExtrudeGeometry(panelShape(neckY), { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4, curveSegments: 28 });
      geo.translate(0, 0, -DEPTH / 2);
      const bent = bendGeometry(geo, (x) => -x * x * bendK);
      if (sign < 0) bent.rotateY(Math.PI);
      return bent;
    }
    const frontZ = (x) => FRONT_Z + DEPTH / 2 + 0.05 - x * x * bendK;

    const front = mesh(panel(0.78, 1), mat.fabric);
    front.position.z = FRONT_Z;
    g.add(front);
    const back = mesh(panel(1.0, -1), mat.fabric);
    back.position.z = -0.42;
    g.add(back);
    // dark interior liner visible through arm holes
    const torso = mesh(new T.CylinderGeometry(0.72, 0.7, 1.9, 48, 1, true), new T.MeshStandardMaterial({ color: 0x111316, roughness: 1, side: T.DoubleSide }), false);
    torso.scale.set(1, 1, 0.55);
    torso.position.set(0, 0.08, -0.05);
    g.add(torso);

    // shoulder straps
    [-1, 1].forEach((s) => {
      const x = s * 0.44;
      const pts = [V3(x, 1.08, frontZ(x) - 0.06), V3(x, 1.3, 0.2), V3(x, 1.34, -0.1), V3(x, 1.25, -0.36), V3(x, 1.08, -0.52)];
      g.add(mesh(strap(pts, 0.2, 0.06), mat.fabricDark));
    });

    // sides
    if (conceal) {
      [-1, 1].forEach((s) => {
        [-0.75, -0.2].forEach((y) => {
          const pts = [V3(s * 0.7, y, 0.14), V3(s * 0.86, y, 0.06), V3(s * 0.88, y, -0.16), V3(s * 0.7, y, -0.24)];
          g.add(mesh(strap(pts, 0.11, 0.025), mat.rubber));
        });
      });
    } else {
      [-1, 1].forEach((s) => {
        const pts = [V3(s * 0.7, -0.58, 0.14), V3(s * 0.9, -0.58, 0.06), V3(s * 0.92, -0.58, -0.16), V3(s * 0.7, -0.58, -0.24)];
        g.add(mesh(strap(pts, 0.6, 0.07), mat.fabricDark));
      });
    }

    // MOLLE webbing
    if (opts.molle) {
      const rows = opts.loop ? [0.2, -0.86] : opts.pouches ? [0.42, 0.25, -0.86] : [0.42, 0.25, -0.05, -0.3, -0.55, -0.8];
      rows.forEach((y) => {
        for (let x = -0.66; x <= 0.67; x += 0.19) {
          const w = mesh(new T.BoxGeometry(0.16, 0.05, 0.022), mat.fabricDark);
          w.position.set(x, y, frontZ(x) + 0.008);
          w.rotation.y = Math.atan(2 * bendK * x);
          g.add(w);
        }
      });
    }
    // mag pouches
    if (opts.pouches) {
      [-0.42, 0, 0.42].forEach((x) => {
        const ry = Math.atan(2 * bendK * x);
        const body = mesh(rbox(0.32, 0.46, 0.16, 0.035), mat.fabric);
        body.position.set(x, -0.45, frontZ(x) + 0.08);
        body.rotation.y = ry;
        g.add(body);
        const flap = mesh(rbox(0.34, 0.15, 0.18, 0.03), mat.fabricDark);
        flap.position.set(x, -0.2, frontZ(x) + 0.09);
        flap.rotation.y = ry;
        g.add(flap);
        const tab = mesh(new T.BoxGeometry(0.08, 0.06, 0.02), mat.rubber);
        tab.position.set(x + Math.sin(ry) * 0.0, -0.27, frontZ(x) + 0.19);
        tab.rotation.y = ry;
        g.add(tab);
      });
    }
    // hook-and-loop ID panel across the upper chest
    if (opts.loop) {
      let lg = new T.BoxGeometry(1.02, 0.26, 0.03, 24, 1, 1);
      lg.translate(0, 0.42, 0);
      lg = bendGeometry(lg, (x) => frontZ(x) + 0.02);
      g.add(mesh(lg, mat.fabricDark));
      for (let i = 1; i < 6; i++) {
        const x = -0.51 + i * 0.17;
        const seam = mesh(new T.BoxGeometry(0.006, 0.24, 0.006), mat.fabric);
        seam.position.set(x, 0.42, frontZ(x) + 0.038);
        g.add(seam);
      }
    }
    // side utility pouches
    if (opts.sidePouches) {
      [-1, 1].forEach((s) => {
        const x = s * 0.74, p = mesh(rbox(0.2, 0.36, 0.16, 0.04), mat.fabric);
        p.position.set(x, -0.42, frontZ(x) + 0.02);
        p.rotation.y = Math.atan(2 * bendK * x) + s * 0.35;
        g.add(p);
        const f = mesh(rbox(0.21, 0.1, 0.17, 0.03), mat.fabricDark);
        f.position.set(x, -0.24, frontZ(x) + 0.025);
        f.rotation.y = p.rotation.y;
        g.add(f);
      });
    }
    // name tape / ID patch
    const patch = mesh(rbox(conceal ? 0.38 : 0.5, 0.14, 0.02, 0.01), conceal ? mat.fabricDark : mat.fabricDark);
    patch.position.set(0, conceal ? 0.5 : 0.62, frontZ(0) + 0.008);
    g.add(patch);
    const tagTex = labelTexture([{ text: "PROTEXIA", size: 92, spacing: 10 }], { w: 512, h: 128 });
    const tag = new T.Mesh(new T.PlaneGeometry(conceal ? 0.34 : 0.44, 0.1), new T.MeshStandardMaterial({ map: tagTex, transparent: true, roughness: 0.8 }));
    tag.position.set(0, conceal ? 0.5 : 0.62, frontZ(0) + 0.022);
    g.add(tag);

    // collar
    if (opts.collar) {
      const c = mesh(new T.TorusGeometry(0.42, 0.075, 16, 48, Math.PI * 1.25), mat.fabric);
      c.rotation.x = Math.PI / 2 - 0.15;
      c.rotation.z = -Math.PI * 0.125 - Math.PI;
      c.position.set(0, 1.12, -0.05);
      c.scale.set(1, 0.82, 1);
      g.add(c);
    }
    // groin protector
    if (opts.groin) {
      const s = new T.Shape();
      s.moveTo(-0.3, 0);
      s.lineTo(0.3, 0);
      s.lineTo(0.22, -0.48);
      s.quadraticCurveTo(0, -0.6, -0.22, -0.48);
      s.lineTo(-0.3, 0);
      const geo = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 });
      const gp = mesh(geo, mat.fabric);
      gp.position.set(0, -1.0, frontZ(0) - 0.16);
      gp.rotation.x = 0.06;
      g.add(gp);
    }
    g.scale.setScalar(0.92);
    g.position.y = -0.05;
    return g;
  }

  /* =========================================================
     SHIELD
     ========================================================= */
  /* =========================================================
     SMART BALLISTIC SHIELD (PX-S400)
     body-profile shield, shoulder cut-outs, top display with
     thermal + HD view, twin side cameras with LED illuminators
     ========================================================= */
  function smartScreenTexture() {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 400;
    const g = c.getContext("2d");
    g.fillStyle = "#07090b"; g.fillRect(0, 0, 1024, 400);
    // status bar
    g.fillStyle = "#e8ecef"; g.font = "bold 26px Arial";
    g.fillText("THERMAL", 70, 42); g.fillText("HD VISION", 560, 42);
    g.font = "22px Arial"; g.fillText("330  345   N   15   30", 250, 40); g.fillText("87%  14:32", 880, 40);
    g.fillStyle = "#3bd16f"; g.fillRect(830, 22, 40, 20);
    // thermal half
    const th = g.createLinearGradient(0, 60, 0, 390);
    th.addColorStop(0, "#2a0b5c"); th.addColorStop(0.55, "#6d1a8a"); th.addColorStop(1, "#c2367a");
    g.fillStyle = th; g.fillRect(60, 60, 440, 330);
    const body = (x, y, s) => {
      const hg = g.createRadialGradient(x, y + 60 * s, 4, x, y + 60 * s, 90 * s);
      hg.addColorStop(0, "#fff7b0"); hg.addColorStop(0.45, "#ffc21a"); hg.addColorStop(1, "rgba(255,120,0,0)");
      g.fillStyle = hg;
      g.beginPath(); g.arc(x, y, 16 * s, 0, Math.PI * 2); g.fill();
      g.fillRect(x - 22 * s, y + 18 * s, 44 * s, 80 * s);
      g.fillRect(x - 18 * s, y + 98 * s, 14 * s, 70 * s); g.fillRect(x + 4 * s, y + 98 * s, 14 * s, 70 * s);
    };
    body(170, 160, 1.05); body(285, 175, 0.85); body(420, 160, 1.05);
    // temperature scale
    const sc = g.createLinearGradient(0, 80, 0, 370);
    sc.addColorStop(0, "#fff36b"); sc.addColorStop(0.5, "#ff4d00"); sc.addColorStop(1, "#4b00a8");
    g.fillStyle = sc; g.fillRect(70, 80, 10, 290);
    // HD half
    const hd = g.createLinearGradient(0, 60, 0, 390);
    hd.addColorStop(0, "#9aa29c"); hd.addColorStop(1, "#3b403d");
    g.fillStyle = hd; g.fillRect(510, 60, 380, 330);
    g.fillStyle = "#1a1d1c";
    [[600, 170], [680, 185], [760, 175]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillRect(x - 16, y + 12, 32, 120); });
    g.strokeStyle = "#39ff6a"; g.lineWidth = 3;
    g.strokeRect(655, 150, 60, 60);
    g.beginPath(); g.arc(820, 320, 50, 0, 7); g.stroke();
    g.fillStyle = "#ff2a2a"; g.beginPath(); g.arc(820, 320, 6, 0, 7); g.fill();
    // side buttons
    g.strokeStyle = "#8fa3b3"; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) g.strokeRect(915, 70 + i * 70, 56, 56);
    g.fillStyle = "#3bd16f"; g.fillRect(925, 360, 8, 30);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function buildSmartShield(opts, mat) {
    const g = new T.Group();
    const D = 0.08, bendK = 0.16, PI = Math.PI;
    // outline: narrow head section, shoulder notches, wide body, chamfered base
    const s = new T.Shape();
    s.moveTo(-0.3, -0.98);
    s.lineTo(0.3, -0.98);
    s.lineTo(0.53, -0.62);
    s.lineTo(0.53, 0.5);
    s.quadraticCurveTo(0.53, 0.58, 0.47, 0.58);
    s.absarc(0.385, 0.58, 0.085, 0, PI, true);
    s.lineTo(0.3, 0.9);
    s.quadraticCurveTo(0.3, 0.98, 0.22, 0.98);
    s.lineTo(-0.22, 0.98);
    s.quadraticCurveTo(-0.3, 0.98, -0.3, 0.9);
    s.lineTo(-0.3, 0.58);
    s.absarc(-0.385, 0.58, 0.085, 0, PI, true);
    s.quadraticCurveTo(-0.53, 0.58, -0.53, 0.5);
    s.lineTo(-0.53, -0.62);
    s.lineTo(-0.3, -0.98);
    let geo = new T.ExtrudeGeometry(s, { depth: D, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 20 });
    geo.translate(0, 0, -D / 2);
    geo = bendGeometry(geo, (x) => -x * x * bendK);
    const face = new T.MeshStandardMaterial({ color: mat.shell.color.clone(), roughness: 0.88, metalness: 0.05, bumpMap: weaveTexture(), bumpScale: 0.006 });
    g.add(mesh(geo, [face, mat.rubber]));
    const frontZ = (x) => D / 2 + 0.02 - x * x * bendK;

    // display housing + screen
    const housing = mesh(rbox(0.56, 0.27, 0.06, 0.02), mat.gunmetal);
    housing.position.set(0, 0.77, frontZ(0) + 0.025);
    g.add(housing);
    const scr = new T.Mesh(new T.PlaneGeometry(0.5, 0.2), new T.MeshStandardMaterial({ map: smartScreenTexture(), emissive: 0xffffff, emissiveMap: smartScreenTexture(), emissiveIntensity: 0.9, roughness: 0.25 }));
    scr.position.set(0, 0.77, frontZ(0) + 0.057);
    g.add(scr);
    [[-0.25, 0.65], [0.25, 0.65], [-0.25, 0.89], [0.25, 0.89]].forEach(([x, y]) => {
      const b = mesh(new T.CylinderGeometry(0.008, 0.008, 0.01, 8), mat.metal);
      b.rotation.x = PI / 2; b.position.set(x, y, frontZ(0) + 0.058); g.add(b);
    });

    // twin side cameras with LED illuminators
    [-1, 1].forEach((sd) => {
      const cam = new T.Group();
      cam.add(mesh(rbox(0.11, 0.13, 0.08, 0.015), mat.gunmetal));
      const barrel = mesh(new T.CylinderGeometry(0.035, 0.035, 0.05, 20), mat.rubber);
      barrel.rotation.x = PI / 2; barrel.position.set(0, 0.015, 0.05); cam.add(barrel);
      const lens = mesh(new T.CircleGeometry(0.024, 20), new T.MeshPhysicalMaterial({ color: 0x1a2a6a, metalness: 0.3, roughness: 0.05, clearcoat: 1 }), false);
      lens.position.set(0, 0.015, 0.076); cam.add(lens);
      const led = mesh(new T.BoxGeometry(0.03, 0.02, 0.01), new T.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd86b, emissiveIntensity: 1.6 }), false);
      led.position.set(0, -0.042, 0.045); cam.add(led);
      cam.position.set(sd * 0.36, 0.8, frontZ(0.36) + 0.03);
      g.add(cam);
    });

    // six mounting studs (rear handle and arm brace)
    [[-0.3, 0.25], [0.3, 0.25], [-0.3, -0.12], [0.3, -0.12], [-0.13, -0.6], [0.13, -0.6]].forEach(([x, y]) => {
      const st = mesh(new T.SphereGeometry(0.022, 16, 10, 0, PI * 2, 0, PI / 2), mat.metal);
      st.rotation.x = PI / 2; st.position.set(x, y, frontZ(x)); g.add(st);
    });
    // rear handle
    const hp = [V3(-0.12, 0.05, -D / 2), V3(-0.12, 0.05, -0.18), V3(0.12, 0.05, -0.18), V3(0.12, 0.05, -D / 2)];
    g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp), 24, 0.025, 10), mat.rubber));
    // stand feet
    [-0.17, 0.17].forEach((x) => {
      const f = mesh(new T.BoxGeometry(0.05, 0.1, 0.22), mat.rubber);
      f.position.set(x, -1.02, -0.04); g.add(f);
    });
    return g;
  }

  function buildShield(opts, mat) {
    if (opts.smart) return buildSmartShield(opts, mat);
    const g = new T.Group();
    const mobile = !!opts.mobile, rifle = !!opts.rifle;
    const W = mobile ? 1.6 : rifle ? 1.15 : 1.05;
    const H = mobile ? 2.3 : rifle ? 2.05 : 1.95;
    const D = rifle ? 0.12 : mobile ? 0.14 : 0.07;
    const bendK = mobile ? 0.12 : 0.32;
    const shape = roundRectShape(W, H, 0.1, 0, 0, mobile ? 0.14 : 0.3);
    const vp = [];
    if (mobile) {
      vp.push({ w: 0.42, h: 0.15, x: -0.33, y: H / 2 - 0.42 }, { w: 0.42, h: 0.15, x: 0.33, y: H / 2 - 0.42 });
    } else {
      vp.push({ w: rifle ? 0.56 : 0.46, h: rifle ? 0.17 : 0.15, x: 0, y: H / 2 - 0.42 });
    }
    vp.forEach((v) => shape.holes.push(roundRectPath(v.w, v.h, 0.03, v.x, v.y)));
    let geo = new T.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 24 });
    geo.translate(0, 0, -D / 2);
    geo = bendGeometry(geo, (x) => -x * x * bendK);
    const faceMat = rifle ? mat.fabric : mat.shell;
    const body = mesh(geo, [faceMat, mat.rubber]);
    g.add(body);
    const frontZ = (x) => D / 2 + 0.025 - x * x * bendK;

    vp.forEach((v) => {
      let pg = new T.PlaneGeometry(v.w + 0.04, v.h + 0.04, 16, 1);
      pg.translate(v.x, v.y, 0);
      pg = bendGeometry(pg, (x) => -x * x * bendK);
      const glass = new T.Mesh(pg, mat.glass);
      glass.renderOrder = 2;
      g.add(glass);
    });

    // badge
    const lw = mobile ? 0.9 : 0.62;
    let lg = new T.PlaneGeometry(lw, lw * 0.3, 24, 1);
    lg.translate(0, mobile ? 0.2 : -0.05, 0);
    lg = bendGeometry(lg, (x) => frontZ(x) + 0.004);
    const lt = labelTexture([
      { text: "PROTEXIA", size: 92, spacing: 14, y: 0.42 },
      { text: rifle ? "BALLISTIC SHIELD · LEVEL III" : mobile ? "MOBILE SHIELD · LEVEL IV" : "BALLISTIC SHIELD · LEVEL IIIA", size: 28, spacing: 4, color: "#b9c4a3", y: 0.82 }
    ], { w: 1024, h: 300 });
    g.add(new T.Mesh(lg, new T.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.6 })));

    // stripe
    let sg = new T.PlaneGeometry(W * 0.86, 0.025, 32, 1);
    sg.translate(0, mobile ? -0.15 : -0.32, 0);
    sg = bendGeometry(sg, (x) => frontZ(x) + 0.004);
    g.add(new T.Mesh(sg, new T.MeshStandardMaterial({ color: 0x9bcf5e, emissive: 0x4d7a1f, emissiveIntensity: 0.6 })));

    // light module
    if (!mobile) {
      const lx = W / 2 - 0.16;
      const lm = new T.Group();
      const housing = mesh(new T.CylinderGeometry(0.075, 0.075, 0.12, 24), mat.gunmetal);
      housing.rotation.x = Math.PI / 2;
      lm.add(housing);
      const lens = mesh(new T.CircleGeometry(0.06, 24), mat.lens, false);
      lens.position.z = 0.061;
      lm.add(lens);
      lm.position.set(lx, H / 2 - 0.2, frontZ(lx) + 0.05);
      lm.rotation.y = Math.atan(2 * bendK * lx);
      g.add(lm);
    }
    // back handle
    const hp = [V3(-0.12, 0.05, -D / 2), V3(-0.12, 0.05, -0.18), V3(0.12, 0.05, -0.18), V3(0.12, 0.05, -D / 2)];
    g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp), 24, 0.025, 10), mat.rubber));
    if (rifle) {
      const cuff = mesh(new T.TorusGeometry(0.11, 0.03, 10, 24, Math.PI), mat.rubber);
      cuff.position.set(0, -0.25, -0.12);
      cuff.rotation.x = Math.PI / 2;
      g.add(cuff);
    }

    if (mobile) {
      // frame + wheels
      [-1, 1].forEach((s) => {
        const post = mesh(new T.BoxGeometry(0.06, H * 0.9, 0.06), mat.gunmetal);
        post.position.set(s * (W / 2 - 0.22), -0.02, -0.26 - (W / 2 - 0.22) ** 2 * bendK * 0);
        g.add(post);
        const leg = mesh(new T.BoxGeometry(0.06, 0.06, 0.6), mat.gunmetal);
        leg.position.set(s * (W / 2 - 0.22), -H / 2 + 0.05, -0.5);
        g.add(leg);
        const wheel = mesh(new T.CylinderGeometry(0.16, 0.16, 0.1, 32), mat.rubber);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(s * (W / 2 - 0.12), -H / 2 - 0.02, -0.72);
        g.add(wheel);
        const hub = mesh(new T.CylinderGeometry(0.07, 0.07, 0.11, 20), mat.metal);
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(wheel.position);
        g.add(hub);
      });
      const bar = mesh(new T.CylinderGeometry(0.03, 0.03, W - 0.4, 12), mat.metal);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 0.25, -0.3);
      g.add(bar);
      // firing port
      const port = mesh(rbox(0.16, 0.22, 0.03, 0.02), mat.rubber);
      port.position.set(0.5, -0.3, frontZ(0.5) + 0.01);
      g.add(port);
      g.scale.setScalar(0.85);
      g.rotation.x = -0.06;
    }
    return g;
  }

  /* =========================================================
     ARMOUR PANELS
     ========================================================= */
  function sapiShape(w, h) {
    const s = new T.Shape();
    const x = w / 2, y = h / 2, r = 0.08;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y * 0.42);
    s.quadraticCurveTo(x, y * 0.5, x - 0.04, y * 0.56);
    s.lineTo(x * 0.6, y - 0.02);
    s.quadraticCurveTo(x * 0.56, y, x * 0.48, y);
    s.lineTo(-x * 0.48, y);
    s.quadraticCurveTo(-x * 0.56, y, -x * 0.6, y - 0.02);
    s.lineTo(-x + 0.04, y * 0.56);
    s.quadraticCurveTo(-x, y * 0.5, -x, y * 0.42);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }
  function insideSapi(px, py, w, h, m) {
    const x = w / 2 - m, y = h / 2 - m;
    if (Math.abs(px) > x || Math.abs(py) > y) return false;
    // chamfer line from (x, y*0.5) to (x*0.6, y)
    if (py > y * 0.5) {
      const t = (py - y * 0.5) / (y * 0.5);
      const lim = x - t * x * 0.42;
      if (Math.abs(px) > lim) return false;
    }
    return true;
  }
  function hexTiles(w, h, r, depth, zf, mat, insideFn) {
    const geo = new T.CylinderGeometry(r * 0.975, r * 0.975, depth, 6);
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(Math.PI / 6);
    const pts = [];
    const dx = r * Math.sqrt(3), dy = r * 1.5;
    for (let row = -Math.ceil(h / dy); row <= Math.ceil(h / dy); row++) {
      for (let col = -Math.ceil(w / dx); col <= Math.ceil(w / dx); col++) {
        const x = col * dx + (row % 2 ? dx / 2 : 0), y = row * dy;
        if (insideFn(x, y)) pts.push([x, y]);
      }
    }
    const inst = new T.InstancedMesh(geo, mat, pts.length);
    const m4 = new T.Matrix4(), q = new T.Quaternion();
    pts.forEach(([x, y], i) => {
      const z = zf(x, y);
      const sx = 0.001;
      const nx = -(zf(x + sx, y) - z) / sx, ny = -(zf(x, y + sx) - z) / sx;
      q.setFromUnitVectors(V3(0, 0, 1), V3(nx, ny, 1).normalize());
      m4.compose(V3(x, y, z), q, V3(1, 1, 1));
      inst.setMatrixAt(i, m4);
    });
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.userData.tiles = pts;
    return inst;
  }

  function buildPanel(opts, mat) {
    const g = new T.Group();
    const kind = opts.kind || "hard";
    if (kind === "vehicle") {
      const W = 2.0, H = 1.4, D = 0.12;
      const base = new T.ExtrudeGeometry(roundRectShape(W, H, 0.05), { depth: D, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
      base.translate(0, 0, -D);
      const plate = mesh(base, new T.MeshStandardMaterial({ color: mat.shell.color.clone().multiplyScalar(0.8), metalness: 0.55, roughness: 0.5 }));
      g.add(plate);
      const frame = mesh(new T.ExtrudeGeometry((() => { const s = roundRectShape(W, H, 0.05); s.holes.push(roundRectPath(W - 0.16, H - 0.16, 0.03, 0, 0)); return s; })(), { depth: 0.08, bevelEnabled: false }), mat.gunmetal);
      g.add(frame);
      const tiles = hexTiles(W - 0.16, H - 0.16, 0.075, 0.06, () => 0.035, mat.ceramic, (x, y) => Math.abs(x) < (W - 0.2) / 2 - 0.06 && Math.abs(y) < (H - 0.2) / 2 - 0.06);
      g.add(tiles);
      g.userData.tiles = tiles;
      for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) {
        const b = mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 6), mat.metal);
        b.rotation.x = Math.PI / 2;
        b.position.set(sx * (W / 2 - 0.04), sy * (H / 2 - 0.04), 0.095);
        g.add(b);
      }
      for (const sy of [-1, 1]) for (const sx of [-0.5, 0.5]) {
        const b = mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 6), mat.metal);
        b.rotation.x = Math.PI / 2;
        b.position.set(sx * W * 0.5, sy * (H / 2 - 0.04), 0.095);
        g.add(b);
      }
      g.scale.setScalar(1.05);
      return g;
    }

    const W = kind === "soft" ? 1.45 : 1.3;
    const H = kind === "soft" ? 1.8 : 1.68;
    const D = kind === "soft" ? 0.05 : kind === "ceramic" ? 0.1 : 0.12;
    const curve = kind === "soft" ? (x, y) => -x * x * 0.22 : (x, y) => -(x * x * 0.32 + y * y * 0.1);
    const shape = kind === "soft" ? roundRectShape(W, H, 0.28, 0, 0, 0.4) : sapiShape(W, H);
    let geo = new T.ExtrudeGeometry(shape, { depth: D, bevelEnabled: true, bevelThickness: kind === "soft" ? 0.03 : 0.04, bevelSize: 0.04, bevelSegments: 5, curveSegments: 28 });
    geo.translate(0, 0, -D / 2);
    // remap UVs to 0..1 for quilt texture
    if (kind === "soft") {
      const uv = geo.attributes.uv, p = geo.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    }
    geo = bendGeometry(geo, curve);
    let faceMat = mat.fabric;
    if (kind === "soft") {
      faceMat = new T.MeshStandardMaterial({ color: mat.shell.color, roughness: 0.75, map: quiltTexture(), bumpMap: quiltTexture(), bumpScale: 0.01 });
    }
    const body = mesh(geo, kind === "ceramic" ? mat.rubber : faceMat);
    g.add(body);
    const fz = (x, y) => D / 2 + 0.04 + curve(x, y);

    if (kind === "ceramic") {
      // backer (white UHMWPE) + ceramic hex strike face + cover edge
      const tiles = hexTiles(W, H, 0.085, 0.07, (x, y) => fz(x, y) + 0.03, mat.ceramic, (x, y) => insideSapi(x, y, W, H, 0.07));
      g.add(tiles);
      g.userData.tiles = tiles;
      let ringGeo = new T.ExtrudeGeometry((() => { const s = sapiShape(W + 0.06, H + 0.06); s.holes.push(sapiShape(W - 0.08, H - 0.08)); return s; })(), { depth: D + 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 28 });
      ringGeo.translate(0, 0, -D / 2 - 0.02);
      ringGeo = bendGeometry(ringGeo, curve);
      g.add(mesh(ringGeo, mat.fabric));
    } else {
      // label
      const lw = kind === "soft" ? 0.8 : 0.72;
      let lg = new T.PlaneGeometry(lw, lw * 0.62, 20, 12);
      lg.translate(0, -0.12, 0);
      lg = bendGeometry(lg, (x, y) => fz(x, y) + 0.003);
      const lt = labelTexture([
        { text: "PROTEXIA", size: 64, spacing: 10, y: 0.2 },
        { text: kind === "soft" ? "SOFT ARMOUR PANEL" : "HARD ARMOUR PLATE", size: 26, color: "#c3cbb0", y: 0.42 },
        { text: kind === "soft" ? "NIJ LEVEL IIIA" : "NIJ LEVEL III · ICW / SA", size: 34, color: "#ffd27a", y: 0.6 },
        { text: "THIS SIDE FACES THREAT ▲", size: 22, color: "#c3cbb0", y: 0.82 }
      ], { w: 512, h: 320, bg: "rgba(12,15,10,0.78)", border: "#6f9440" });
      const label = new T.Mesh(lg, new T.MeshStandardMaterial({ map: lt, roughness: 0.6, transparent: true }));
      g.add(label);
    }
    return g;
  }

  /* =========================================================
     PUBLIC
     ========================================================= */
  PX3D.build = function (spec) {
    const mat = M(spec.color);
    let obj;
    switch (spec.type) {
      case "helmet": obj = buildHelmet(spec.opts || {}, mat); break;
      case "vest": obj = buildVest(spec.opts || {}, mat); break;
      case "shield": obj = buildShield(spec.opts || {}, mat); break;
      default: obj = buildPanel(spec.opts || {}, mat);
    }
    // normalise size
    const box = new T.Box3().setFromObject(obj);
    const size = box.getSize(new T.Vector3());
    const center = box.getCenter(new T.Vector3());
    const holder = new T.Group();
    obj.position.sub(center);
    holder.add(obj);
    const s = 2.2 / Math.max(size.x, size.y, size.z);
    holder.scale.setScalar(s);
    holder.userData.spec = spec;
    holder.userData.inner = obj;
    return holder;
  };

  /* layered armour cross-section for the Technology page */
  PX3D.buildLayers = function () {
    const g = new T.Group();
    const layers = [
      { name: "Cover", color: 0x2a3a24, d: 0.03, rough: 0.95 },
      { name: "Ceramic strike face", color: 0x30343b, d: 0.12, tiles: true },
      { name: "Aramid spall layer", color: 0xc9a641, d: 0.05, rough: 0.8 },
      { name: "UHMWPE backer", color: 0xe3e1da, d: 0.18, rough: 0.6 },
      { name: "Trauma pad", color: 0x29321f, d: 0.06, rough: 0.9 },
      { name: "Inner cover", color: 0x2a3a24, d: 0.03, rough: 0.95 }
    ];
    const W = 1.5, H = 1.9;
    const curve = (x, y) => -(x * x * 0.18 + y * y * 0.06);
    layers.forEach((L, i) => {
      let m;
      if (L.tiles) {
        const base = new T.Group();
        const mat = new T.MeshPhysicalMaterial({ color: L.color, roughness: 0.3, metalness: 0.15, clearcoat: 0.7 });
        base.add(hexTiles(W, H, 0.09, L.d, (x, y) => curve(x, y), mat, (x, y) => insideSapi(x, y, W, H, 0.06)));
        m = base;
      } else {
        let geo = new T.ExtrudeGeometry(sapiShape(W, H), { depth: L.d, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24 });
        geo.translate(0, 0, -L.d / 2);
        geo = bendGeometry(geo, curve);
        const mat = new T.MeshStandardMaterial({ color: L.color, roughness: L.rough, map: i === 0 || i === 5 ? weaveTexture() : null });
        if (i === 0 || i === 5) { mat.transparent = true; mat.opacity = 0.92; }
        m = mesh(geo, mat);
      }
      m.userData.index = i;
      m.userData.layer = L;
      g.add(m);
    });
    g.userData.layers = layers;
    g.userData.setExplode = function (t) {
      const n = g.children.length;
      g.children.forEach((c, i) => {
        const k = i - (n - 1) / 2;
        c.position.z = -k * 0.08 - k * 0.42 * t;
        c.position.x = k * 0.3 * t;
        c.position.y = -k * 0.04 * t;
      });
    };
    g.userData.setExplode(0);
    return g;
  };

  /* ballistic test headform (in helmet coordinates: shell radius ~1, crown up, face +z) */
  PX3D.buildHeadform = function () {
    const g = new T.Group();
    const skin = new T.MeshPhysicalMaterial({ color: 0x737d8c, roughness: 0.5, metalness: 0.05, clearcoat: 0.4, clearcoatRoughness: 0.35 });
    const steel = new T.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.85, roughness: 0.35 });
    const geo = new T.SphereGeometry(1, 128, 96);
    const p = geo.attributes.position;
    const d = new T.Vector3();
    const F = [
      [V3(0, -0.2, 1), 0.15, 0.17],     // nose
      [V3(0, -0.05, 1), 0.1, 0.05],     // bridge
      [V3(0.34, 0.1, 0.93), 0.13, -0.07], [V3(-0.34, 0.1, 0.93), 0.13, -0.07], // eye sockets
      [V3(0, 0.24, 0.97), 0.3, 0.035],  // brow
      [V3(0, -0.42, 0.9), 0.11, 0.03],  // lips
      [V3(0, -0.64, 0.77), 0.17, 0.07], // chin
      [V3(0.5, -0.22, 0.84), 0.2, 0.03], [V3(-0.5, -0.22, 0.84), 0.2, 0.03] // cheeks
    ].map(([c, w, a]) => [c.normalize(), w, a]);
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i);
      let r = 1;
      F.forEach(([c, w, a]) => { r += a * Math.exp(-d.distanceToSquared(c) / (w * w)); });
      let x = d.x * 0.78, y = d.y * (d.y > 0 ? 0.95 : 0.88), z = d.z * (d.z < 0 ? 0.99 : 0.92);
      if (d.y < 0) x *= 1 - 0.26 * Math.min(1, -d.y * 1.3) * (d.z > -0.2 ? 1 : 0.4);
      p.setXYZ(i, x * r, y * r, z * r);
    }
    geo.computeVertexNormals();
    g.add(mesh(geo, skin));
    [-1, 1].forEach((s) => {
      const ear = mesh(new T.SphereGeometry(0.16, 24, 16), skin);
      ear.scale.set(0.32, 1, 0.62);
      ear.position.set(s * 0.77, -0.08, -0.04);
      ear.rotation.y = s * 0.25;
      g.add(ear);
    });
    const neck = mesh(new T.CylinderGeometry(0.36, 0.42, 1.0, 48), skin);
    neck.position.set(0, -1.05, -0.12);
    g.add(neck);
    const collar = mesh(new T.CylinderGeometry(0.5, 0.56, 0.12, 48), steel);
    collar.position.set(0, -1.58, -0.12);
    g.add(collar);
    const base = mesh(rbox(1.5, 1.2, 0.09, 0.03), steel);
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, -1.68, -0.12);
    g.add(base);
    g.position.y = -0.15;
    return g;
  };

  PX3D.colorHex = hex;
})();
