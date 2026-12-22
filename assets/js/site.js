// Kinzie Black Car (TFS demo): small vanilla helpers, the scroll expand gallery and the hover wordmark.
(function () {
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: clear over the hero, solid after 40px
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('is-solid', window.scrollY > 40 || document.body.classList.contains('menu-open'));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (menuBtn && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.querySelector('span').textContent = open ? 'Close' : 'Menu';
      onScroll();
    };
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    menu.querySelectorAll('a[href^="#"]').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  }

  // Fade up once on scroll
  var ups = document.querySelectorAll('[data-up]');
  if (!calm && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('can-up');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting || en.boundingClientRect.top < 0) { en.target.classList.add('is-up'); io.unobserve(en.target); }
      });
    }, { threshold: 0.2 });
    ups.forEach(function (el) { io.observe(el); });
  }

  // FAQ: one open at a time
  document.querySelectorAll('.faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      d.parentElement.querySelectorAll('details[open]').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  // Car seat slider: prev/next scroll one card; swipe works as normal
  var seatTrack = document.querySelector('[data-seat-track]');
  var seatNav = document.querySelector('[data-seat-nav]');
  if (seatTrack && seatNav) {
    var prevBtn = seatNav.querySelector('[data-seat-prev]'), nextBtn = seatNav.querySelector('[data-seat-next]');
    var stepW = function () { var li = seatTrack.querySelector('li'); return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(seatTrack).columnGap || 0) : seatTrack.clientWidth; };
    var update = function () {
      var max = seatTrack.scrollWidth - seatTrack.clientWidth;
      prevBtn.disabled = seatTrack.scrollLeft <= 2;
      nextBtn.disabled = seatTrack.scrollLeft >= max - 2;
      seatNav.hidden = max <= 2;
    };
    prevBtn.addEventListener('click', function () { seatTrack.scrollBy({ left: -stepW(), behavior: 'smooth' }); });
    nextBtn.addEventListener('click', function () { seatTrack.scrollBy({ left: stepW(), behavior: 'smooth' }); });
    seatTrack.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();

// Scroll Expand Gallery by Cycloto (https://cycloto.com, MIT), ported from React to vanilla JS for v3.
// Scroll mode: the section pins while you scroll; each next photo grows from a point in the middle until it fills
// the frame, covering the one before it. Settings as in the component demo: startSize 0, cardRadius 12,
// scrollPerSlide 90 (vh), hold 15 (%), smoothing 50. Reduced motion: the photos simply stack, no pinning.
(function () {
  var root = document.querySelector('[data-sxg]');
  if (!root) return;
  var layers = Array.prototype.slice.call(root.querySelectorAll('.sxg__layer'));
  var counts = Array.prototype.slice.call(root.querySelectorAll('.sxg__count li'));
  var n = layers.length;
  var START = 0, RADIUS = 12, PER = 90, HOLD = 15, SMOOTH = 50;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var raf = 0, cur = -1, target = 0, active = -1, on = false;

  var grow = function (layer, t) {
    var v;
    if (t <= 0) v = 'inset(50% 50% 50% 50%)';
    else if (t >= 1) v = 'none';
    else {
      var s0 = clamp(START, 0, 95) / 100;
      var edge = ((1 - (s0 + (1 - s0) * t)) * 50).toFixed(3) + '%';
      v = 'inset(' + edge + ' ' + edge + ' ' + edge + ' ' + edge + ' round ' + (RADIUS * (1 - t)).toFixed(2) + 'px)';
    }
    layer.style.clipPath = v; layer.style.webkitClipPath = v;
  };
  var apply = function (p) {
    var pos = p * (n - 1), h = clamp(HOLD / 100, 0, 0.9);
    for (var i = 1; i < n; i++) grow(layers[i], clamp((pos - (i - 1) - h / 2) / (1 - h), 0, 1));
    var a = Math.round(pos);
    if (a !== active) {
      active = a;
      counts.forEach(function (c, i) { c.classList.toggle('is-on', i === a); });
      layers.forEach(function (l, i) { l.setAttribute('aria-hidden', i === a ? 'false' : 'true'); });
    }
  };
  var tick = function () {
    raf = 0;
    var k = 1 - (0.5 + 0.45 * clamp(SMOOTH, 0, 95) / 100);
    cur = cur < 0 ? target : cur + (target - cur) * k;
    if (Math.abs(target - cur) < 0.00005) cur = target;
    apply(cur);
    if (cur !== target) raf = requestAnimationFrame(tick);
  };
  // 0 when the section top reaches the top of the screen, 1 when its end reaches the bottom
  var onScroll = function () {
    if (!on) return;
    var r = root.getBoundingClientRect(), vh = window.innerHeight || 800;
    target = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
    if (!raf) raf = requestAnimationFrame(tick);
  };
  var setup = function () {
    on = !mq.matches && n > 1;
    root.classList.toggle('sxg--live', on);
    root.style.height = on ? 'calc(100vh + ' + (n - 1) * PER + 'vh)' : '';
    layers.forEach(function (l, i) {
      l.style.zIndex = String(i + 1);
      if (on) grow(l, i === 0 ? 1 : 0); else { l.style.clipPath = ''; l.style.webkitClipPath = ''; l.removeAttribute('aria-hidden'); }
    });
    // load the next photos early so a growing card is never blank
    if (on) root.querySelectorAll('img').forEach(function (img) { img.loading = 'eager'; });
    cur = -1; active = -1;
    onScroll();
  };
  if (mq.addEventListener) mq.addEventListener('change', setup);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  setup();
})();

// Hover wordmark in the footer: TextHoverEffect (Nur UI hover footer, MIT) ported to plain JS.
// The outline draws in once the footer is on screen; a radial mask follows the cursor to show the sheen stroke.
(function () {
  var svg = document.querySelector('[data-hover-mark]');
  if (!svg) return;
  var reveal = svg.querySelector('#hmReveal');
  var texts = svg.querySelectorAll('text');
  // Fit the viewBox to the real width of the lettering once the font is in, so it spans the card edge to edge
  var vb = [0, 0, 1400, 200];
  var rect = svg.querySelector('mask rect'), sheen = svg.querySelector('#hmSheen');
  var fit = function () {
    try {
      var b = texts[0].getBBox();
      if (b.width > 0) {
        var pad = 6;
        vb = [b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2];
        svg.setAttribute('viewBox', vb.map(function (n) { return n.toFixed(1); }).join(' '));
      }
    } catch (e) {}
    // user-space coordinates, so the mask and the sheen line up with the fitted viewBox
    rect.setAttribute('x', vb[0]); rect.setAttribute('y', vb[1]); rect.setAttribute('width', vb[2]); rect.setAttribute('height', vb[3]);
    sheen.setAttribute('x1', vb[0]); sheen.setAttribute('x2', vb[0] + vb[2]); sheen.setAttribute('y1', 0); sheen.setAttribute('y2', 0);
    reveal.setAttribute('r', (0.2 * Math.sqrt((vb[2] * vb[2] + vb[3] * vb[3]) / 2)).toFixed(1));
    reveal.setAttribute('cx', vb[0] + vb[2] / 2); reveal.setAttribute('cy', vb[1] + vb[3] / 2);
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); else fit();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { svg.classList.add('is-drawn'); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(svg);
  } else svg.classList.add('is-drawn');
  var raf = 0, cx = 0, cy = 0;
  svg.addEventListener('mouseenter', function () { svg.classList.add('is-hovered'); });
  svg.addEventListener('mouseleave', function () { svg.classList.remove('is-hovered'); });
  svg.addEventListener('mousemove', function (e) {
    cx = e.clientX; cy = e.clientY;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var r = svg.getBoundingClientRect();
      reveal.setAttribute('cx', (vb[0] + (cx - r.left) / r.width * vb[2]).toFixed(1));
      reveal.setAttribute('cy', (vb[1] + (cy - r.top) / r.height * vb[3]).toFixed(1));
    });
  });
})();

// Demo booking form: it never sends anything. On submit it just explains that this is a demo.
(function () {
  var form = document.querySelector('[data-demo-book]');
  var done = document.querySelector('[data-demo-done]');
  if (!form || !done) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    done.hidden = false;
    done.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
})();
