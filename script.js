/* Mohamed Nady — site behaviour. Vanilla JS, no dependencies. */
(function () {
  "use strict";

  var AR_LANG = document.documentElement.lang === "ar";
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
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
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
          ctx.fillStyle = "rgba(229, 139, 95, " + (0.42 + near * 0.5).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(x, y, 1.5 + near * 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(245, 242, 236, " + (0.13 + near * 0.4).toFixed(3) + ")";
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

    /* the WebGL field takes over when it is ready; this stays as the fallback */
    window.__heroField = { start: start, stop: stop };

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

  /* ---------- work index: which project is in view ---------- */
  var wiLinks = Array.prototype.slice.call(document.querySelectorAll(".wi-item"));
  var workCards = Array.prototype.slice.call(document.querySelectorAll(".work-card[id]"));
  if (wiLinks.length && workCards.length) {
    var syncWork = function () {
      var line = window.innerHeight * 0.36;
      var active = null;
      workCards.forEach(function (card) {
        if (card.getBoundingClientRect().top - line <= 0) active = card;
      });
      if (!active) active = workCards[0];
      wiLinks.forEach(function (link) {
        var on = !!active && link.getAttribute("href") === "#" + active.id;
        link.classList.toggle("is-on", on);
        if (on) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };
    var workTick = false;
    window.addEventListener("scroll", function () {
      if (workTick) return;
      workTick = true;
      window.requestAnimationFrame(function () { workTick = false; syncWork(); });
    }, { passive: true });
    window.addEventListener("resize", syncWork);
    syncWork();
  }

  /* ---------- certificates: filter, preview, lightbox ---------- */
  var rows = Array.prototype.slice.call(document.querySelectorAll(".cert-row"));
  var rowBtn = function (row) { return row.querySelector(".cert-row-btn"); };
  rows.forEach(function (row, i) { row.style.setProperty("--ri", i % 14); });

  var preview = document.querySelector(".cert-preview");
  var cpFrame = preview ? preview.querySelector(".cp-frame") : null;
  var cpImg = preview ? preview.querySelector(".cp-img") : null;
  var cpCap = preview ? preview.querySelector(".cp-cap") : null;
  var activeRow = null;
  var wideScreen = window.matchMedia("(min-width: 1080px)");

  function previewRow(row) {
    if (!row || !cpImg || !wideScreen.matches) return;
    if (row === activeRow) return;
    var btn = rowBtn(row);
    if (activeRow) activeRow.classList.remove("is-active");
    activeRow = row;
    row.classList.add("is-active");
    cpFrame.classList.add("is-loading");
    var img = new Image();
    img.onload = function () {
      cpImg.src = img.src;
      cpImg.alt = btn.getAttribute("aria-label");
      cpCap.textContent = btn.getAttribute("data-sub");
      cpFrame.classList.remove("is-loading");
    };
    img.src = btn.getAttribute("data-full");
  }

  rows.forEach(function (row) {
    row.addEventListener("pointerenter", function () { previewRow(row); });
    rowBtn(row).addEventListener("focus", function () { previewRow(row); });
  });

  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip[data-filter]"));
  var LIMIT = 6;
  var currentFilter = "highlights";
  var expanded = false;
  var foot = document.querySelector(".cert-foot");
  var moreBtn = document.querySelector(".cert-more");
  var moreLabel = moreBtn ? moreBtn.querySelector(".cm-label") : null;
  var countEl = document.querySelector(".cert-count");

  function visibleRows() {
    return rows.filter(function (row) { return !row.hidden; });
  }

  function matchesFilter(row, filter) {
    if (filter === "all") return true;
    if (filter === "highlights") return row.getAttribute("data-feat") === "1";
    return row.getAttribute("data-cat") === filter;
  }

  function areaName(filter) {
    var chip = chips.filter(function (c) { return c.getAttribute("data-filter") === filter; })[0];
    if (!chip) return "";
    var n = chip.querySelector(".chip-n");
    return (n ? chip.textContent.replace(n.textContent, "") : chip.textContent).trim();
  }

  function applyView() {
    var matched = rows.filter(function (row) { return matchesFilter(row, currentFilter); });
    var open = expanded || matched.length <= LIMIT;
    var shown = 0;
    rows.forEach(function (row) { row.hidden = true; });
    matched.forEach(function (row, i) {
      if (open || i < LIMIT) { row.hidden = false; shown += 1; }
    });

    if (countEl) {
      var area = currentFilter === "all" ? "" : " \u00b7 " + areaName(currentFilter);
      countEl.textContent = AR_LANG
        ? shown + " من " + rows.length + " شهادة" + area
        : shown + " of " + rows.length + " shown" + area;
    }
    if (moreBtn && moreLabel) {
      var needsMore = matched.length > LIMIT;
      moreBtn.hidden = !needsMore;
      moreBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
      if (expanded) {
        moreLabel.textContent = AR_LANG ? "اعرض أقل" : "Show fewer";
      } else {
        var areaTxt = currentFilter === "all" ? "" : (AR_LANG ? " في " : " in ") + areaName(currentFilter);
        moreLabel.textContent = (AR_LANG ? "اعرض كل " : "Show all ") + matched.length + areaTxt;
      }
    }
    if (foot) foot.hidden = false;

    var first = visibleRows()[0];
    if (first) previewRow(first);
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (other) {
        var on = other === chip;
        other.classList.toggle("is-on", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      currentFilter = chip.getAttribute("data-filter");
      expanded = false;
      applyView();
    });
  });

  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      expanded = !expanded;
      applyView();
    });
  }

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
      lbImg.alt = btn.getAttribute("aria-label");
      lbCap.textContent = btn.getAttribute("data-sub");
      lbCount.textContent = (at + 1) + " / " + list.length;
    }

    rows.forEach(function (row) {
      rowBtn(row).addEventListener("click", function () {
        list = visibleRows().map(rowBtn);
        show(list.indexOf(rowBtn(row)));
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

  if (rows.length) applyView();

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

  /* ---------- motion layer: headings, cursor, tilt, parallax ---------- */
  (function motion() {
    if (reduceMotion) return;

    // section headings reveal word by word
    var heads = document.querySelectorAll(".section-head h2, .contact h2");
    var splits = [];
    heads.forEach(function (h) {
      var words = h.textContent.trim().split(/\s+/);
      var frag = document.createDocumentFragment();
      words.forEach(function (word, i) {
        var outer = document.createElement("span");
        outer.className = "w";
        var inner = document.createElement("span");
        inner.style.setProperty("--wd", i);
        inner.textContent = word;
        outer.appendChild(inner);
        frag.appendChild(outer);
        frag.appendChild(document.createTextNode(" "));
      });
      h.textContent = "";
      h.appendChild(frag);
      h.classList.add("split");
      splits.push(h);
    });

    if ("IntersectionObserver" in window) {
      var headObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            headObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.25, rootMargin: "0px 0px -8% 0px" });
      splits.forEach(function (h) { headObserver.observe(h); });
    } else {
      splits.forEach(function (h) { h.classList.add("is-visible"); });
    }

    if (!finePointer) return;

    // pointer ring
    var ring = document.createElement("div");
    ring.className = "cursor";
    ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring);
    var cx = 0, cy = 0, tx = 0, ty = 0, shown = false;
    window.addEventListener("pointermove", function (event) {
      tx = event.clientX; ty = event.clientY;
      if (!shown) { shown = true; ring.classList.add("is-on"); }
    }, { passive: true });
    document.addEventListener("pointerover", function (event) {
      ring.classList.toggle("is-hot", !!event.target.closest("a, button, .cert-row"));
    });
    (function ringLoop() {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      ring.style.transform = "translate(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px)";
      window.requestAnimationFrame(ringLoop);
    })();

    // tilt on the project cards and the certificate preview
    document.querySelectorAll(".work-card, .cp-frame").forEach(function (el) {
      el.classList.add("tilt");
      el.addEventListener("pointermove", function (event) {
        var r = el.getBoundingClientRect();
        var px = (event.clientX - r.left) / r.width - 0.5;
        var py = (event.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", (px * 5.5).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-py * 4.5).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--rx", "0deg");
      });
    });

    // parallax on the hero
    var heroTop = document.querySelector(".hero-top");
    var portrait = document.querySelector(".hero-portrait");
    var ticking = false;
    function parallax() {
      var y = window.scrollY || window.pageYOffset;
      if (y < 1100) {
        if (portrait) portrait.style.transform = "translate3d(0," + (y * 0.075).toFixed(1) + "px,0)";
        if (heroTop) {
          heroTop.style.transform = "translate3d(0," + (y * 0.05).toFixed(1) + "px,0)";
          heroTop.style.opacity = Math.max(0, 1 - y / 780).toFixed(3);
        }
      }
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(parallax); }
    }, { passive: true });
    parallax();
  })();

  /* ---------- active nav + rail ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"], .mobile-menu a[href^="#"]'));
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
  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector(".menu-btn");
  var mobileMenu = document.querySelector(".mobile-menu");
  if (menuBtn && mobileMenu) {
    var menuOpen = function () {
      return menuBtn.getAttribute("aria-expanded") === "true";
    };
    var setMenu = function (open, returnFocus) {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mobileMenu.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("menu-open", open);
      if (open) {
        var first = Array.prototype.slice.call(mobileMenu.querySelectorAll("a")).filter(function (a) { return a.offsetParent !== null; })[0];
        if (first) first.focus({ preventScroll: true });
      } else if (returnFocus) {
        menuBtn.focus({ preventScroll: true });
      }
    };
    menuBtn.addEventListener("click", function () { setMenu(!menuOpen(), false); });
    mobileMenu.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest("a") : null;
      if (link) setMenu(false, false);
    });
    document.addEventListener("keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && menuOpen()) setMenu(false, true);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 720 && menuOpen()) setMenu(false, false);
    });
  }
})();

/* language switch: remember the visitor's choice */
document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest ? e.target.closest('.lang-switch') : null;
  if (!a) return;
  try { localStorage.setItem('mn-lang', a.getAttribute('hreflang') || ''); } catch (err) {}
  // keep the visitor on the section they are reading when they switch language
  if (window.location.hash.length > 1) {
    a.setAttribute('href', a.getAttribute('href').split('#')[0] + window.location.hash);
  }
}, true);
