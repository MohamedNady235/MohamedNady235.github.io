/* Mohamed Nady — site behaviour. Vanilla JS, no dependencies. */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- header state + scroll progress ---------- */
  var header = document.querySelector(".site-header");
  var bar = document.getElementById("progressBar");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("scrolled", y > 12);
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(y / max, 1) : 0) + ")";
    }
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------- reveal on scroll ---------- */
  var revealables = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
    revealables.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- counters ---------- */
  function fmt(value, decimals) {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: decimals, maximumFractionDigits: decimals
    });
  }
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var prefix = el.getAttribute("data-prefix") || "";
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = prefix + fmt(target, decimals) + suffix; return; }
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / 1500, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + fmt(target * eased, decimals) + suffix;
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { animateCounter(entry.target); counterObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  } else {
    counters.forEach(animateCounter);
  }

  /* ---------- ticker: duplicate the run for a seamless loop ---------- */
  var track = document.querySelector(".ticker-track");
  if (track) {
    track.innerHTML = track.innerHTML + track.innerHTML;
  }

  /* ---------- hero canvas: a slow field of points ---------- */
  (function heroField() {
    var canvas = document.querySelector(".hero-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var hero = canvas.parentElement;
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var dots = [];
    var running = true, raf = 0, t0 = performance.now();
    var mouse = { x: -999, y: -999 };

    function build() {
      var r = canvas.getBoundingClientRect();
      w = Math.max(r.width, 1);
      h = Math.max(r.height, 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var gap = w < 700 ? 30 : 34;
      dots = [];
      for (var y = gap * 0.5; y < h; y += gap) {
        for (var x = gap * 0.5; x < w; x += gap) {
          dots.push({
            x: x, y: y,
            phase: (x * 0.013 + y * 0.011),
            accent: (Math.round(x / gap) * 7 + Math.round(y / gap) * 3) % 17 === 0
          });
        }
      }
    }

    function draw(now) {
      if (!running) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        var wob = reduceMotion ? 0 : Math.sin(t * 0.55 + d.phase) * 2.6;
        var x = d.x, y = d.y + wob;

        var dx = x - mouse.x, dy = y - mouse.y;
        var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 150);

        if (d.accent) {
          ctx.fillStyle = "rgba(229, 139, 95, " + (0.34 + near * 0.5).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(x, y, 1.5 + near * 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(245, 242, 236, " + (0.11 + near * 0.4).toFixed(3) + ")";
          ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
        }
      }
      raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (running && raf) return;
      running = true;
      t0 = performance.now();
      raf = window.requestAnimationFrame(draw);
    }
    function stop() {
      running = false;
      window.cancelAnimationFrame(raf);
      raf = 0;
    }

    build();
    if (reduceMotion) { running = true; draw(performance.now()); running = false; }
    else start();

    var resizeTimer;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { build(); if (!reduceMotion) start(); }, 180);
    });

    if (finePointer) {
      hero.addEventListener("pointermove", function (event) {
        var r = canvas.getBoundingClientRect();
        mouse.x = event.clientX - r.left;
        mouse.y = event.clientY - r.top;
      });
      hero.addEventListener("pointerleave", function () { mouse.x = -999; mouse.y = -999; });
    }

    if ("IntersectionObserver" in window) {
      var vis = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !reduceMotion) start();
          else if (!entry.isIntersecting) stop();
        });
      }, { threshold: 0.02 });
      vis.observe(hero);
    }
  })();

  /* ---------- pointer spotlight on work cards ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".work-card").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - r.left) + "px");
        card.style.setProperty("--my", (event.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- certificates: filter + lightbox ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".cert-card"));

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var filter = chip.getAttribute("data-filter");
      chips.forEach(function (other) {
        var on = other === chip;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      cards.forEach(function (card) {
        card.hidden = !(filter === "all" || card.getAttribute("data-cat") === filter);
      });
    });
  });

  var lightbox = document.getElementById("lightbox");
  if (lightbox) {
    var lbImg = lightbox.querySelector(".lightbox-img");
    var lbCap = lightbox.querySelector(".lightbox-cap");
    var lbCount = lightbox.querySelector(".lb-count");
    var list = [];
    var at = 0;

    function show(i) {
      if (!list.length) return;
      at = (i + list.length) % list.length;
      var btn = list[at];
      lbImg.src = btn.getAttribute("data-full");
      lbImg.alt = btn.querySelector("img").alt;
      lbCap.textContent = btn.getAttribute("data-sub");
      lbCount.textContent = (at + 1) + " / " + list.length;
    }

    document.querySelectorAll(".cert-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        list = Array.prototype.slice.call(document.querySelectorAll(".cert-card:not([hidden]) .cert-btn"));
        show(list.indexOf(btn));
        if (typeof lightbox.showModal === "function") lightbox.showModal();
        else lightbox.setAttribute("open", "");
      });
    });

    function closeLb() {
      if (typeof lightbox.close === "function") lightbox.close();
      else lightbox.removeAttribute("open");
    }

    lightbox.addEventListener("click", function (event) {
      if (event.target.closest("[data-next]")) { show(at + 1); return; }
      if (event.target.closest("[data-prev]")) { show(at - 1); return; }
      if (event.target === lightbox || event.target.closest("[data-close]")) closeLb();
    });
    lightbox.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); show(at + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); show(at - 1); }
    });
  }

  /* ---------- copy email ---------- */
  var copyBtn = document.querySelector(".copy-btn");
  if (copyBtn) {
    var copyLabel = copyBtn.querySelector(".copy-btn-label");
    var original = copyLabel.textContent;
    copyBtn.addEventListener("click", function () {
      var text = copyBtn.getAttribute("data-copy");
      function done() {
        copyLabel.textContent = "Copied";
        copyBtn.classList.add("is-done");
        window.setTimeout(function () {
          copyLabel.textContent = original;
          copyBtn.classList.remove("is-done");
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
    });
  }

  /* ---------- local time ---------- */
  var clock = document.getElementById("localClock");
  if (clock) {
    try {
      var fmtTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false
      });
      function tick() { clock.textContent = "Cairo " + fmtTime.format(new Date()); }
      tick();
      window.setInterval(tick, 20000);
    } catch (e) {
      clock.textContent = "Egypt";
    }
  }

  /* ---------- active nav + rail ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-link"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));

  function mark(id) {
    navLinks.forEach(function (link) {
      link.classList.toggle("active", link.getAttribute("href") === "#" + id);
    });
    railLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) mark(entry.target.id);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (section) { navObserver.observe(section); });
  }
})();
