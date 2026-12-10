/* ==========================================================================
   Model 3D – mobilier de mansardă (prima pagină, secțiunea „Proiectare 3D").
   Se încarcă doar când vizitatorul ajunge aproape de secțiune, ca prima
   pagină să rămână rapidă. Biblioteca 3D (three.js) vine de pe CDN.

   Dimensiunile sunt estimate după fotografii. Se schimbă aici, în centimetri.
   ========================================================================== */
(function () {
  'use strict';

  var DIM = {
    adancime: 60,        // adâncimea corpurilor (de la uși până la perete)
    inaltimeFata: 138,   // înălțimea în față (sus, unde se termină ușile)
    inaltimeSpate: 90,   // înălțimea în spate (peretele scund al mansardei)
    latimeCorp: 100,     // lățimea unui corp cu 2 uși
    nrCorpuri: 2,        // câte corpuri cu uși sunt
    latimeRaft: 43,      // lățimea raftului deschis din dreapta
    inaltimeSertar: 33,  // înălțimea frontului de sertar
    politaRaft: 73,      // înălțimea poliței din raftul deschis
    grosime: 1.8         // grosimea plăcii
  };
  var CULOARE = '#F4EEE3';           // vopsea crem, ca în fotografii
  var CULOARE_INTERIOR = '#ECE4D6';

  var THREE_URLS = [
    'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js',
    'https://unpkg.com/three@0.170.0/build/three.module.min.js'
  ];

  var box = document.querySelector('[data-model3d]');
  if (!box) return;
  var statusEl = box.querySelector('[data-model3d-status]');

  function fail(msg) { if (statusEl) statusEl.textContent = msg; }

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  function loadThree(i) {
    i = i || 0;
    return import(THREE_URLS[i]).catch(function (err) {
      if (i + 1 < THREE_URLS.length) return loadThree(i + 1);
      throw err;
    });
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    if (!hasWebGL()) { fail('Modelul 3D nu poate fi afișat pe acest dispozitiv.'); return; }
    loadThree().then(build).catch(function (e) {
      if (window.console) console.warn('Model 3D:', e);
      fail('Modelul 3D nu s-a putut încărca.');
    });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) { io.disconnect(); start(); }
    }, { rootMargin: '400px 0px' });
    io.observe(box);
  } else {
    start();
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function build(THREE) {
    var cm = function (v) { return v / 100; };
    var D = cm(DIM.adancime), HF = cm(DIM.inaltimeFata), HB = cm(DIM.inaltimeSpate);
    var W = cm(DIM.latimeCorp), N = DIM.nrCorpuri, WR = cm(DIM.latimeRaft);
    var HS = cm(DIM.inaltimeSertar), HP = cm(DIM.politaRaft), T = cm(DIM.grosime);
    var TF = 0.019;      // grosimea fronturilor (uși, sertare)
    var GAP = 0.003;     // rostul dintre fronturi
    var FLOOR = 0.008;   // distanța fronturilor față de podea
    var TOTAL = N * W + WR;

    /* ---------- randare ---------- */
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    var canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Model 3D. Săgețile stânga și dreapta rotesc piesa.');
    box.insertBefore(canvas, box.firstChild);

    var scene = new THREE.Scene();
    scene.environment = makeEnv();
    scene.environmentIntensity = 1.1;

    var camera = new THREE.PerspectiveCamera(30, 0.75, 0.05, 60);
    var fitCam = new THREE.PerspectiveCamera(30, 0.75, 0.05, 60);

    var center = new THREE.Vector3(TOTAL / 2, HF / 2, -D / 2);
    var target = new THREE.Vector3(TOTAL / 2, HF * 0.47, -D / 2);

    scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd9cfc2, 0.7));
    var sun = new THREE.DirectionalLight(0xfff3e4, 1.9);
    sun.position.set(center.x - 2.4, 4.2, center.z + 3.4);
    sun.target.position.copy(center);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera;
    sc.left = -2.4; sc.right = 2.4; sc.top = 2.4; sc.bottom = -2.4; sc.near = 0.5; sc.far = 14;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.012;
    scene.add(sun); scene.add(sun.target);

    var floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(center.x, 0, center.z);
    floor.receiveShadow = true;
    scene.add(floor);

    /* umbră fină de contact sub mobilier */
    (function () {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 128;
      var x = c.getContext('2d');
      x.shadowColor = 'rgba(0,0,0,1)';
      x.shadowBlur = 22;
      x.shadowOffsetX = 1000;
      x.fillRect(32 - 1000, 32, 192, 64);
      var tex = new THREE.CanvasTexture(c);
      var blob = new THREE.Mesh(
        new THREE.PlaneGeometry((TOTAL + 0.04) * 256 / 192, (D + 0.04) * 128 / 64),
        new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })
      );
      blob.rotation.x = -Math.PI / 2;
      blob.position.set(TOTAL / 2, 0.002, -D / 2 + 0.01);
      scene.add(blob);
    })();

    /* ---------- materiale ---------- */
    var mLac = new THREE.MeshStandardMaterial({ color: CULOARE, roughness: 0.5, metalness: 0 });
    var mInt = new THREE.MeshStandardMaterial({ color: CULOARE_INTERIOR, roughness: 0.75, metalness: 0 });
    var mMetal = new THREE.MeshStandardMaterial({ color: '#C8CACC', roughness: 0.25, metalness: 1 });
    var mLine = new THREE.LineBasicMaterial({ color: '#5E574D', transparent: true, opacity: 0.22 });

    function addMesh(geo, mat, parent, x, y, z, edges) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      if (edges !== false) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), mLine));
      parent.add(m);
      return m;
    }
    function block(w, h, d, mat, parent, x, y, z, edges) {
      return addMesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z, edges);
    }

    /* înălțimea acoperișului la adâncimea z (0 = față, -D = spate) */
    function roofY(z) { return HF + (HF - HB) * z / D; }

    /* latură cu tăietură oblică (urmează panta acoperișului) */
    function sidePanel(parent, x0) {
      var s = new THREE.Shape();
      s.moveTo(-D, 0); s.lineTo(0, 0); s.lineTo(0, HF); s.lineTo(-D, HB); s.lineTo(-D, 0);
      var g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
      g.rotateY(-Math.PI / 2);
      g.translate(x0 + T, 0, 0);
      return addMesh(g, mLac, parent, 0, 0, 0);
    }

    /* capac înclinat între două laturi */
    function slopedTop(parent, x0, x1) {
      var L = Math.sqrt(D * D + (HF - HB) * (HF - HB));
      var a = -Math.atan2(HF - HB, D);
      var m = addMesh(new THREE.BoxGeometry(x1 - x0, T, L), mLac, parent, (x0 + x1) / 2, 0, 0);
      m.rotation.x = a;
      m.position.y = (HF + HB) / 2 - Math.cos(a) * T / 2;
      m.position.z = -D / 2 - Math.sin(a) * T / 2;
      return m;
    }

    /* ramă profilată pe fronturi (ușă cu panou ridicat) */
    function ring(parent, hw, hh, bw, depth, z) {
      block(2 * hw, bw, depth, mLac, parent, 0, hh - bw / 2, z + depth / 2);
      block(2 * hw, bw, depth, mLac, parent, 0, -hh + bw / 2, z + depth / 2);
      block(bw, 2 * hh - 2 * bw, depth, mLac, parent, hw - bw / 2, 0, z + depth / 2);
      block(bw, 2 * hh - 2 * bw, depth, mLac, parent, -hw + bw / 2, 0, z + depth / 2);
    }
    function panelFront(parent, w, h, z) {
      var m = Math.min(0.065, w * 0.14, h * 0.2);
      var hw = w / 2 - m, hh = h / 2 - m;
      ring(parent, hw, hh, 0.012, 0.005, z);
      ring(parent, hw - 0.012, hh - 0.012, 0.014, 0.0025, z);
      block(2 * (hw - 0.032), 2 * (hh - 0.032), 0.003, mLac, parent, 0, 0, z + 0.0015);
    }

    /* mânere bară, din inox */
    function handle(parent, x, y, z, len, horizontal) {
      var r = 0.0055, off = 0.03, inset = 0.03;
      var bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), mMetal);
      bar.position.set(x, y, z + off);
      if (horizontal) bar.rotation.z = Math.PI / 2;
      bar.castShadow = true;
      parent.add(bar);
      [-1, 1].forEach(function (s) {
        var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, off, 12), mMetal);
        leg.rotation.x = Math.PI / 2;
        if (horizontal) leg.position.set(x + s * (len / 2 - inset), y, z + off / 2);
        else leg.position.set(x, y + s * (len / 2 - inset), z + off / 2);
        leg.castShadow = true;
        parent.add(leg);
      });
    }

    var doors = [], drawers = [];
    var root = new THREE.Group();
    scene.add(root);

    /* ușă: balamaua pe muchia exterioară, se deschide spre privitor */
    function door(parent, hingeX, y0, w, h, side) {
      var piv = new THREE.Group();
      piv.position.set(hingeX, y0, TF);
      parent.add(piv);
      var inner = new THREE.Group();
      inner.position.set(side * w / 2, h / 2, 0);
      piv.add(inner);
      block(w, h, TF, mLac, inner, 0, 0, -TF / 2);
      panelFront(inner, w, h, 0);
      var handleY = HS + 0.73 * (HF - HS);
      handle(inner, side * (w / 2 - 0.036), handleY - y0 - h / 2, 0, 0.28, false);
      doors.push({ pivot: piv, side: side });
    }

    /* sertar: front profilat + cutia din spate */
    function drawer(parent, x0) {
      var fw = W - GAP, fh = HS - GAP / 2 - FLOOR;
      var fy = FLOOR + fh / 2;
      var front = new THREE.Group();
      front.position.set(x0 + W / 2, fy, 0);
      parent.add(front);
      block(fw, fh, TF, mLac, front, 0, 0, TF / 2);
      panelFront(front, fw, fh, TF);
      handle(front, 0, fh / 2 - 0.045, TF, 0.28, true);
      var bw = W - 2 * T - 0.03, bd = D - 0.08, bh = Math.min(0.2, fh - 0.1);
      var by = 0.06 - fy;
      block(0.012, bh, bd, mInt, front, -bw / 2 + 0.006, by + bh / 2, -bd / 2);
      block(0.012, bh, bd, mInt, front, bw / 2 - 0.006, by + bh / 2, -bd / 2);
      block(bw - 0.024, bh, 0.012, mInt, front, 0, by + bh / 2, -bd + 0.006);
      block(bw - 0.024, 0.008, bd - 0.012, mInt, front, 0, by + 0.004, -bd / 2 - 0.006);
      drawers.push(front);
    }

    /* corp cu 2 uși și sertar */
    function corp(x0) {
      var g = new THREE.Group();
      root.add(g);
      sidePanel(g, x0);
      sidePanel(g, x0 + W - T);
      var ix0 = x0 + T, ix1 = x0 + W - T, iw = ix1 - ix0, icx = (ix0 + ix1) / 2;
      slopedTop(g, ix0, ix1);
      var dIn = D - 0.012;
      block(iw, T, dIn, mInt, g, icx, 0.03 + T / 2, -dIn / 2);                 // fund
      block(iw, HB - 0.03, 0.008, mInt, g, icx, 0.03 + (HB - 0.03) / 2, -D + 0.004); // spate
      block(iw, T, dIn, mInt, g, icx, HS - T / 2, -dIn / 2);                   // deasupra sertarului
      var s1 = HS + 0.42 * (HF - HS);                                         // poliță jos
      if (s1 + T < HB) block(iw, T, dIn, mInt, g, icx, s1, -dIn / 2);
      var s2 = HS + 0.75 * (HF - HS);                                         // poliță sus, scurtată de pantă
      var d2 = (HF - (s2 + T / 2 + 0.012)) * D / (HF - HB) - 0.01;
      if (d2 > 0.12) block(iw, T, Math.min(d2, dIn), mInt, g, icx, s2, -Math.min(d2, dIn) / 2);
      var y0 = HS + GAP / 2, dh = HF - y0, dw = (W - 2 * GAP) / 2;
      door(g, x0 + GAP / 2, y0, dw, dh, 1);
      door(g, x0 + W - GAP / 2, y0, dw, dh, -1);
      drawer(g, x0);
    }

    /* raftul deschis din capăt */
    function raft(x0) {
      var g = new THREE.Group();
      root.add(g);
      sidePanel(g, x0 + WR - T);
      var ix0 = x0, ix1 = x0 + WR - T, iw = ix1 - ix0, icx = (ix0 + ix1) / 2, dIn = D - 0.01;
      block(iw, 0.08, T, mLac, g, icx, 0.04, -0.02 - T / 2);                   // soclu
      block(iw, T, dIn, mLac, g, icx, 0.08 + T / 2, -dIn / 2);                 // fund
      block(iw, T, dIn, mLac, g, icx, HP - T / 2, -dIn / 2);                   // poliță
      block(iw, HB - 0.08, 0.008, mInt, g, icx, 0.08 + (HB - 0.08) / 2, -D + 0.004); // spate
    }

    for (var i = 0; i < N; i++) corp(i * W);
    raft(N * W);

    /* ---------- cameră și încadrare ---------- */
    var boxClosed = new THREE.Box3(new THREE.Vector3(0, 0, -D), new THREE.Vector3(TOTAL, HF, TF + 0.04));
    var boxOpen = boxClosed.clone();
    boxOpen.max.z = W / 2 + 0.06;
    var bMin = new THREE.Vector3(), bMax = new THREE.Vector3();
    var corners = [];
    for (var k = 0; k < 8; k++) corners.push(new THREE.Vector3());
    var tmp = new THREE.Vector3(), dir = new THREE.Vector3();

    var TH0 = -0.82;
    var view = { th: TH0, ph: 0.13, zoom: 1, dist: 0 };
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var interacted = false;
    var openT = 0, openGoal = 0;
    var t0 = performance.now(), last = t0;

    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    function setDir(th, ph) {
      return dir.set(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph));
    }

    function fitDistance() {
      var e = ease(openT);
      bMin.lerpVectors(boxClosed.min, boxOpen.min, e);
      bMax.lerpVectors(boxClosed.max, boxOpen.max, e);
      for (var c = 0; c < 8; c++) {
        corners[c].set(c & 1 ? bMax.x : bMin.x, c & 2 ? bMax.y : bMin.y, c & 4 ? bMax.z : bMin.z);
      }
      fitCam.aspect = camera.aspect;
      fitCam.updateProjectionMatrix();
      setDir(view.th, view.ph);
      var lo = 0.5, hi = 40;
      for (var it = 0; it < 22; it++) {
        var mid = (lo + hi) / 2, ok = true;
        fitCam.position.copy(target).addScaledVector(dir, mid);
        fitCam.lookAt(target);
        fitCam.updateMatrixWorld();
        for (var c2 = 0; c2 < 8; c2++) {
          tmp.copy(corners[c2]).project(fitCam);
          if (Math.abs(tmp.x) > 0.88 || Math.abs(tmp.y) > 0.88 || tmp.z > 1) { ok = false; break; }
        }
        if (ok) hi = mid; else lo = mid;
      }
      return hi;
    }

    function applyOpen() {
      var e = ease(openT);
      doors.forEach(function (d) { d.pivot.rotation.y = -d.side * e * 1.4; });
      drawers.forEach(function (f) { f.position.z = e * 0.3; });
    }

    /* ---------- bucla de desenare (doar cât e nevoie) ---------- */
    var running = false, visible = true, ready = false;
    function request() {
      if (!running && visible && !document.hidden) {
        running = true;
        requestAnimationFrame(frame);
      }
    }
    function frame(now) {
      running = false;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var moving = false;
      if (!interacted && !reduced) {
        /* mică mișcare de rotire la început, ca să se vadă că e 3D; se oprește singură după ~12 s */
        var sec = (now - t0) / 1000, amp = sec < 9 ? 1 : Math.max(0, 1 - (sec - 9) / 3);
        view.th = TH0 + 0.2 * amp * Math.sin(sec * 0.45);
        if (amp > 0) moving = true;
      }
      if (openT !== openGoal) {
        var step = dt / 0.9;
        openT = openGoal > openT ? Math.min(openGoal, openT + step) : Math.max(openGoal, openT - step);
        applyOpen();
        moving = true;
      }
      var goal = fitDistance() * view.zoom;
      if (!view.dist) view.dist = goal;
      view.dist += (goal - view.dist) * Math.min(1, dt * 8);
      if (Math.abs(goal - view.dist) > 0.002) moving = true;
      setDir(view.th, view.ph);
      camera.position.copy(target).addScaledVector(dir, view.dist);
      camera.lookAt(target);
      renderer.render(scene, camera);
      if (!ready) { ready = true; t0 = now; box.classList.add('is-ready'); }
      if (moving) request();
    }

    function resize() {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      request();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box);
    else window.addEventListener('resize', resize);
    resize();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) request();
      }).observe(box);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) request(); });

    /* ---------- comenzi: buton uși + indiciu ---------- */
    var ui = document.createElement('span');
    ui.className = 'viewer3d__ui';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'viewer3d__btn';
    btn.textContent = 'Deschide ușile';
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function () {
      openGoal = openGoal ? 0 : 1;
      btn.textContent = openGoal ? 'Închide ușile' : 'Deschide ușile';
      btn.setAttribute('aria-pressed', openGoal ? 'true' : 'false');
      request();
    });
    var hint = document.createElement('span');
    hint.className = 'viewer3d__hint';
    hint.textContent = 'Trage pentru a roti';
    ui.appendChild(btn);
    ui.appendChild(hint);
    box.appendChild(ui);

    function markInteracted() {
      if (interacted) return;
      interacted = true;
      hint.classList.add('is-hidden');
    }

    /* ---------- rotire (mouse, deget), zoom (ciupit, Ctrl + rotiță, dublu-click) ---------- */
    var pointers = new Map(), pinch0 = 0, zoom0 = 1;
    function pinchDist() {
      var p = Array.from(pointers.values());
      return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fără captură */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      markInteracted();
      box.classList.add('is-dragging');
      if (pointers.size === 2) { pinch0 = pinchDist(); zoom0 = view.zoom; }
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pointers.get(e.pointerId);
      if (!p) return;
      if (pointers.size === 1) {
        view.th -= (e.clientX - p.x) * 0.008;
        if (e.pointerType !== 'touch') view.ph = clamp(view.ph + (e.clientY - p.y) * 0.006, 0.03, 1.15);
      }
      p.x = e.clientX; p.y = e.clientY;
      if (pointers.size === 2 && pinch0) view.zoom = clamp(zoom0 * pinch0 / pinchDist(), 0.45, 1.5);
      request();
    });
    function up(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch0 = 0;
      if (!pointers.size) box.classList.remove('is-dragging');
    }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return; // rotița simplă derulează pagina
      e.preventDefault();
      markInteracted();
      view.zoom = clamp(view.zoom * Math.exp(e.deltaY * 0.01), 0.45, 1.5);
      request();
    }, { passive: false });
    canvas.addEventListener('dblclick', function () {
      markInteracted();
      view.zoom = view.zoom > 0.8 ? 0.6 : 1;
      request();
    });
    canvas.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { view.th += k === 'ArrowLeft' ? 0.15 : -0.15; }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { view.ph = clamp(view.ph + (k === 'ArrowUp' ? 0.1 : -0.1), 0.03, 1.15); }
      else if (k === '+' || k === '=') { view.zoom = clamp(view.zoom * 0.85, 0.45, 1.5); }
      else if (k === '-') { view.zoom = clamp(view.zoom / 0.85, 0.45, 1.5); }
      else return;
      e.preventDefault();
      markInteracted();
      request();
    });

    /* ---------- lumină de studio pentru reflexii (fără fișiere externe) ---------- */
    function makeEnv() {
      var s = new THREE.Scene();
      var room = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), new THREE.MeshBasicMaterial({ color: 0x7d766e, side: THREE.BackSide }));
      room.position.y = 3.5;
      s.add(room);
      function lamp(w, h, x, y, z, rx, ry, k) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.97, k * 0.92), side: THREE.DoubleSide }));
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, 0);
        s.add(m);
      }
      lamp(5, 3, -4, 3.5, 4, 0, Math.PI * 0.75, 5);
      lamp(8, 8, 0, 6.9, 0, Math.PI / 2, 0, 2.2);
      lamp(3, 3, 5, 2.5, -2, 0, -Math.PI / 2, 1.6);
      var pm = new THREE.PMREMGenerator(renderer);
      var tex = pm.fromScene(s, 0.04).texture;
      pm.dispose();
      return tex;
    }
  }
})();
