/* Mohamed Nady — 3D hero field.
   A quiet three.js scene behind the hero: contour lines receding into the
   distance like a data surface, with a thin drift of points above them.
   three.js is fetched lazily, after the page has loaded and only once the hero
   is on screen, so the scene never competes with the first paint. If WebGL or
   the module is unavailable the layer is dropped and the flat 2D point field
   in script.js keeps running instead. */
(function () {
  "use strict";

  var canvas = document.querySelector(".hero-gl");
  if (!canvas) return;

  var THREE_URL = "/three.module.min.js";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var loaded = false;

  function webglAvailable() {
    try {
      var probe = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (probe.getContext("webgl2") || probe.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  /* Nothing to show: leave the flat field alone and take the empty layer away. */
  function giveUp() {
    canvas.setAttribute("data-gl", "failed");
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    document.documentElement.classList.remove("has-hero3d");
    if (window.__heroField && window.__heroField.start) window.__heroField.start();
  }

  if (!webglAvailable()) {
    giveUp();
    return;
  }

  function whenIdle(fn) {
    if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 1600 });
    else window.setTimeout(fn, 300);
  }

  function load() {
    if (loaded) return;
    loaded = true;
    import(THREE_URL).then(init).catch(giveUp);
  }

  /* Load three.js only once the page has finished loading and the hero has
     come into view, so the scene never competes with the first paint. */
  function schedule() {
    var pageReady = document.readyState === "complete";
    var inView = false;

    function maybe() {
      if (pageReady && inView) whenIdle(load);
    }

    if (!pageReady) window.addEventListener("load", function () { pageReady = true; maybe(); });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        inView = true;
        maybe();
      }, { rootMargin: "240px 0px" }).observe(canvas);
    } else {
      inView = true;
    }

    maybe();
  }

  var WAVE = [
    "float wave(vec2 p, float t) {",
    "  return sin(p.x * 0.20 + t * 0.42) * 0.62",
    "       + cos(p.y * 0.15 - t * 0.30) * 0.78",
    "       + sin((p.x + p.y) * 0.075 + t * 0.18) * 0.95;",
    "}"
  ].join("\n");

  var LINE_VERT = [
    "uniform float uTime;",
    "uniform float uBase;",
    "attribute float aAccent;",
    "varying float vAlpha;",
    "varying float vAccent;",
    WAVE,
    "void main() {",
    "  vec3 p = position;",
    "  p.y += wave(vec2(p.x, p.z), uTime);",
    "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
    "  float depth = -mv.z;",
    "  gl_Position = projectionMatrix * mv;",
    "  float fadeFar = 1.0 - smoothstep(34.0, 60.0, depth);",
    "  float fadeNear = smoothstep(1.5, 5.0, depth);",
    "  vAlpha = fadeFar * fadeNear * mix(uBase, uBase * 2.3, aAccent);",
    "  vAccent = aAccent;",
    "}"
  ].join("\n");

  var POINT_VERT = [
    "uniform float uTime;",
    "uniform float uPixelRatio;",
    "uniform float uSize;",
    "attribute float aSeed;",
    "attribute float aAccent;",
    "varying float vAlpha;",
    "varying float vAccent;",
    WAVE,
    "void main() {",
    "  vec3 p = position;",
    "  p.z = mod(p.z + uTime * (0.7 + aSeed * 0.7) + 54.0, 60.0) - 54.0;",
    "  p.y += sin(uTime * 0.4 + aSeed * 6.2831) * 0.45;",
    "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
    "  float depth = -mv.z;",
    "  gl_Position = projectionMatrix * mv;",
    "  gl_PointSize = clamp(uSize * (0.5 + aSeed * 0.9) * (16.0 / max(depth, 0.6)) * uPixelRatio, 1.0, 18.0);",
    "  float fadeFar = 1.0 - smoothstep(32.0, 54.0, depth);",
    "  float fadeNear = smoothstep(3.0, 9.0, depth);",
    "  vAlpha = fadeFar * fadeNear * mix(0.26, 0.55, aAccent);",
    "  vAccent = aAccent;",
    "}"
  ].join("\n");

  var FRAG_LINE = [
    "uniform vec3 uInk;",
    "uniform vec3 uAccentColor;",
    "varying float vAlpha;",
    "varying float vAccent;",
    "void main() {",
    "  gl_FragColor = vec4(mix(uInk, uAccentColor, vAccent), vAlpha);",
    "}"
  ].join("\n");

  var FRAG_POINT = [
    "uniform vec3 uInk;",
    "uniform vec3 uAccentColor;",
    "varying float vAlpha;",
    "varying float vAccent;",
    "void main() {",
    "  float r = length(gl_PointCoord - vec2(0.5));",
    "  float a = smoothstep(0.5, 0.14, r);",
    "  if (a <= 0.002) discard;",
    "  gl_FragColor = vec4(mix(uInk, uAccentColor, vAccent), a * vAlpha);",
    "}"
  ].join("\n");

  function init(THREE) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power"
      });
    } catch (e) {
      giveUp();
      return;
    }
    if (!renderer) {
      giveUp();
      return;
    }

    var mobile = window.matchMedia("(max-width: 760px)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 220);
    /* a tall, narrow phone viewport needs a flatter look across the surface,
       otherwise the horizon sits below the fold and the field never shows */
    var eyeY = mobile ? 2.4 : 1.6;
    var aimY = mobile ? -4.6 : -3.1;
    camera.position.set(0, eyeY, 11.5);
    camera.lookAt(0, aimY, -12);

    var group = new THREE.Group();
    group.rotation.y = -0.06;
    scene.add(group);

    var uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uSize: { value: mobile ? 1.4 : 1.6 },
      uInk: { value: new THREE.Color(0xf5f2ec) },
      uAccentColor: { value: new THREE.Color(0xe58b5f) }
    };

    /* ---- contour rows: the surface, drawn as thin lines ---- */
    var rows = mobile ? 24 : 34;
    var cols = mobile ? 84 : 112;
    var xSpan = 54;
    var zNear = 9, zFar = -64;
    var accentRows = { 3: 1, 9: 1 };

    var linePos = [];
    var lineAccent = [];
    for (var r = 0; r < rows; r++) {
      var zt = Math.pow(r / (rows - 1), 1.45);
      var z = zNear + (zFar - zNear) * zt;
      var acc = accentRows[r] || 0;
      var prevX = -xSpan / 2, prevZ = z;
      for (var c = 1; c < cols; c++) {
        var x = -xSpan / 2 + (xSpan * c) / (cols - 1);
        linePos.push(prevX, 0, prevZ, x, 0, z);
        lineAccent.push(acc, acc);
        prevX = x;
        prevZ = z;
      }
    }

    var lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    lineGeo.setAttribute("aAccent", new THREE.Float32BufferAttribute(lineAccent, 1));

    function lineMaterial(base) {
      var u = Object.create(uniforms);
      u.uBase = { value: base };
      return new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: LINE_VERT,
        fragmentShader: FRAG_LINE,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
    }

    var surface = new THREE.LineSegments(lineGeo, lineMaterial(mobile ? 0.38 : 0.30));
    surface.frustumCulled = false;
    surface.position.y = -4.0;
    group.add(surface);

    /* ---- the same surface seen along the other axis: the lines that make the
       perspective read as depth rather than stripes ---- */
    var lanes = mobile ? 9 : 13;
    var laneSteps = 46;
    var lanePos = [];
    var laneAccent = [];
    for (var l = 0; l < lanes; l++) {
      var lx = -xSpan / 2 + (xSpan * (l + 0.5)) / lanes;
      var prevZ2 = zNear;
      for (var k = 1; k <= laneSteps; k++) {
        var kz = zNear + (zFar - zNear) * Math.pow(k / laneSteps, 1.45);
        lanePos.push(lx, 0, prevZ2, lx, 0, kz);
        laneAccent.push(0, 0);
        prevZ2 = kz;
      }
    }

    var laneGeo = new THREE.BufferGeometry();
    laneGeo.setAttribute("position", new THREE.Float32BufferAttribute(lanePos, 3));
    laneGeo.setAttribute("aAccent", new THREE.Float32BufferAttribute(laneAccent, 1));

    var lanesMesh = new THREE.LineSegments(laneGeo, lineMaterial(mobile ? 0.14 : 0.105));
    lanesMesh.frustumCulled = false;
    lanesMesh.position.y = -4.0;
    group.add(lanesMesh);

    /* ---- a thin drift of points above the surface ---- */
    var count = mobile ? 700 : 1500;
    var pos = new Float32Array(count * 3);
    var seed = new Float32Array(count);
    var accent = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      var i3 = i * 3;
      pos[i3] = (Math.random() * 2 - 1) * 26;
      pos[i3 + 1] = Math.random() * 12 - 1.5;
      pos[i3 + 2] = Math.random() * 60 - 54;
      seed[i] = Math.random();
      accent[i] = Math.random() < 0.07 ? 1 : 0;
    }

    var pointGeo = new THREE.BufferGeometry();
    pointGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    pointGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    pointGeo.setAttribute("aAccent", new THREE.BufferAttribute(accent, 1));

    var pointMat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: POINT_VERT,
      fragmentShader: FRAG_POINT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    });

    var dust = new THREE.Points(pointGeo, pointMat);
    dust.frustumCulled = false;
    group.add(dust);

    function resize() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width));
      var h = Math.max(1, Math.round(r.height));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }

    var px = 0, py = 0, tx = 0, ty = 0;
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        tx = e.clientX / window.innerWidth - 0.5;
        ty = e.clientY / window.innerHeight - 0.5;
      }, { passive: true });
    }

    function placeCamera() {
      camera.position.x = px * 2.4;
      camera.position.y = eyeY - py * 1.1;
      camera.lookAt(0, aimY, -12);
    }

    var raf = 0, last = 0, t = 0;

    function frame(now) {
      raf = window.requestAnimationFrame(frame);
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      t += dt;
      uniforms.uTime.value = t;
      if (finePointer) {
        px += (tx - px) * 0.045;
        py += (ty - py) * 0.045;
        placeCamera();
      }
      renderer.render(scene, camera);
    }

    function start() {
      if (reduce || raf) return;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }

    function stop() {
      if (!raf) return;
      window.cancelAnimationFrame(raf);
      raf = 0;
    }

    function reveal() {
      resize();
      canvas.classList.add("is-ready");
      canvas.setAttribute("data-gl", "ready");
      document.documentElement.classList.add("has-hero3d");
      if (window.__heroField && window.__heroField.stop) window.__heroField.stop();
    }

    var inView = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && !document.hidden) start();
        else stop();
      }, { threshold: 0 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else if (inView) start();
    });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      stop();
      giveUp();
    });

    var resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    });

    if (reduce) {
      uniforms.uTime.value = 7.5;
      placeCamera();
      reveal();
      return;
    }

    placeCamera();
    reveal();
    start();
  }

  schedule();
})();
