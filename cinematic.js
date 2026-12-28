/* Interactions for the v2 portfolio. Vanilla JS, no dependencies. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* intro */
  var intro = document.querySelector('.intro');
  if (intro) {
    var letters = intro.querySelectorAll('.intro-mark span');
    letters.forEach(function (el, i) { el.style.animationDelay = (i * 0.055) + 's'; });
    var close = function () {
      intro.classList.add('done');
      document.body.classList.remove('locked');
      window.setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 900);
    };
    document.body.classList.add('locked');
    window.setTimeout(close, reduce ? 60 : 1650);
  }

  /* rotating role line */
  var rot = document.querySelector('[data-rotate]');
  if (rot) {
    var items = JSON.parse(rot.getAttribute('data-rotate'));
    var i = 0;
    rot.textContent = items[0];
    if (!reduce && items.length > 1) {
      window.setInterval(function () {
        rot.style.opacity = 0;
        window.setTimeout(function () {
          i = (i + 1) % items.length;
          rot.textContent = items[i];
          rot.style.opacity = 1;
        }, 320);
      }, 2600);
    }
    rot.style.transition = 'opacity .3s ease';
  }

  /* scroll reveals */
  var revealables = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('in'); });
  }

  /* progress bar */
  var bar = document.querySelector('.progress i');
  var onScroll = function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? (h.scrollTop || document.body.scrollTop) / max : 0;
    if (bar) bar.style.width = (pct * 100) + '%';
    var top = h.scrollTop;
    document.querySelectorAll('.site-header .nav-capsule').forEach(function (n) {
      n.classList.toggle('stuck', top > 40);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* custom cursor */
  if (!reduce && window.matchMedia('(hover:hover)').matches) {
    var dot = document.createElement('div');
    var ring = document.createElement('div');
    dot.className = 'cursor'; ring.className = 'cursor-ring';
    document.body.appendChild(dot); document.body.appendChild(ring);
    var tx = 0, ty = 0, rx = 0, ry = 0;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px) translate(-50%,-50%)';
    });
    (function loop() {
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      window.requestAnimationFrame(loop);
    })();
    document.querySelectorAll('a,button,.card,.project,.also-item,.c-cell').forEach(function (el) {
      el.addEventListener('mouseenter', function () { ring.classList.add('hot'); });
      el.addEventListener('mouseleave', function () { ring.classList.remove('hot'); });
    });
  }

  /* mobile sheet */
  var toggle = document.querySelector('.menu-toggle');
  var sheet = document.querySelector('.mobile-sheet');
  if (toggle && sheet) {
    toggle.addEventListener('click', function () {
      var open = sheet.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('locked', open);
    });
    sheet.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        sheet.classList.remove('open');
        document.body.classList.remove('locked');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* active nav link */
  var sections = Array.prototype.slice.call(document.querySelectorAll('section[id]'));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { io2.observe(s); });
  }

  /* marquee: duplicate the track so the loop is seamless */
  document.querySelectorAll('.marquee-track').forEach(function (track) {
    track.innerHTML = track.innerHTML + track.innerHTML;
  });

  /* certificate filter */
  var certList = document.querySelector('.cert-list[data-filterable]');
  var chips = document.querySelectorAll('.cert-bar .chip');
  if (certList && chips.length) {
    var showAllRows = function () {
      certList.querySelectorAll('.cert-row').forEach(function (r) { r.classList.add('in'); });
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        certList.setAttribute('data-show', chip.getAttribute('data-filter'));
        showAllRows();
      });
    });
    showAllRows();
  }

  /* year */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
