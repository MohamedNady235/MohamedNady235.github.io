/* Certificates section: area filter, empty-group hiding, certificate lightbox. */
(function () {
  var groups = document.querySelector('.certs-groups[data-filterable]');
  var chips = document.querySelectorAll('.certs-chip');
  var links = Array.prototype.slice.call(document.querySelectorAll('.certs-card, .certs-item'));
  var rtl = (document.documentElement.getAttribute('dir') === 'rtl');
  var LBL = rtl
    ? { close: 'إغلاق', prev: 'السابق', next: 'التالي', lb: 'شهادة' }
    : { close: 'Close', prev: 'Previous', next: 'Next', lb: 'Certificate' };

  /* ---- filter ---- */
  function syncGroups() {
    if (!groups) return;
    groups.querySelectorAll('.certs-group').forEach(function (g) {
      var visible = 0;
      g.querySelectorAll('.certs-item').forEach(function (i) {
        if (i.getClientRects().length) visible++;
      });
      g.hidden = visible === 0;
    });
  }
  if (groups && chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        groups.setAttribute('data-show', chip.getAttribute('data-filter'));
        syncGroups();
      });
    });
    syncGroups();
  }

  /* ---- lightbox ---- */
  if (!links.length) return;
  var lb, img, capB, capS, lastFocus = null, pool = [], idx = 0;

  function build() {
    lb = document.createElement('div');
    lb.className = 'certs-lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', LBL.lb);
    lb.innerHTML =
      '<button type="button" class="certs-lb-btn certs-lb-close" aria-label="' + LBL.close + '">&times;</button>' +
      '<button type="button" class="certs-lb-btn certs-lb-prev" aria-label="' + LBL.prev + '">&#8249;</button>' +
      '<figure class="certs-lb-fig"><img class="certs-lb-img" alt="" decoding="async">' +
      '<figcaption class="certs-lb-cap"><b></b><span></span></figcaption></figure>' +
      '<button type="button" class="certs-lb-btn certs-lb-next" aria-label="' + LBL.next + '">&#8250;</button>';
    document.body.appendChild(lb);
    img = lb.querySelector('.certs-lb-img');
    capB = lb.querySelector('.certs-lb-cap b');
    capS = lb.querySelector('.certs-lb-cap span');
    lb.querySelector('.certs-lb-close').addEventListener('click', close);
    lb.querySelector('.certs-lb-prev').addEventListener('click', function () { step(-1); });
    lb.querySelector('.certs-lb-next').addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(rtl ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(rtl ? 1 : -1); }
    });
  }

  function paint() {
    var el = pool[idx];
    if (!el) return;
    var title = el.getAttribute('data-title') || '';
    var issuer = el.getAttribute('data-issuer') || '';
    var date = el.getAttribute('data-date') || '';
    img.src = el.getAttribute('href');
    img.alt = title + (issuer ? ' — ' + issuer : '');
    capB.textContent = title;
    capS.textContent = [issuer, date].filter(Boolean).join(' · ');
    var many = pool.length > 1;
    lb.querySelector('.certs-lb-prev').style.display = many ? '' : 'none';
    lb.querySelector('.certs-lb-next').style.display = many ? '' : 'none';
  }

  function step(d) {
    if (!pool.length) return;
    idx = (idx + d + pool.length) % pool.length;
    paint();
  }

  function open(el) {
    if (!lb) build();
    var kind = el.classList.contains('certs-card') ? '.certs-card' : '.certs-item';
    pool = links.filter(function (l) {
      return l.classList.contains(kind.slice(1)) && l.getClientRects().length;
    });
    idx = Math.max(0, pool.indexOf(el));
    lastFocus = el;
    paint();
    lb.classList.add('open');
    document.body.classList.add('certs-locked');
    lb.querySelector('.certs-lb-close').focus();
  }

  function close() {
    lb.classList.remove('open');
    document.body.classList.remove('certs-locked');
    img.removeAttribute('src');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  links.forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; /* let the new tab happen */
      e.preventDefault();
      open(el);
    });
  });
})();
