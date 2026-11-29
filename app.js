(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var nav = document.getElementById('nav');
  var lb = document.getElementById('lightbox');
  var lbVideo = document.getElementById('lb-video');
  var lbStage = document.getElementById('lb-stage');
  var lbTitle = document.getElementById('lb-title');
  var lbMeta = document.getElementById('lb-meta');
  var lastFocus = null;
  var closeTimer = null;

  var hero = document.querySelector('.hero');
  var heroBg = document.querySelector('.hero-bg');
  var bar = document.querySelector('#progress i');
  var lastY = window.scrollY;
  var ticking = false;

  /* ---------- scroll: progress bar, nav state, hero parallax ---------- */
  function onFrame() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;

    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';

    if (nav) {
      if (y > 24) nav.classList.add('solid');
      else nav.classList.remove('solid');
      if (y > 420 && y > lastY + 4) nav.classList.add('hide');
      else if (y < lastY - 4 || y < 220) nav.classList.remove('hide');
    }

    if (!reduce && hero && y < window.innerHeight * 1.3) {
      root.style.setProperty('--py', String(Math.round(y)));
    }

    lastY = y;
    ticking = false;
  }

  function requestFrame() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onFrame);
    }
  }

  onFrame();
  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });

  /* ---------- pointer glow in the hero ---------- */
  if (hero && heroBg && !reduce && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      heroBg.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      heroBg.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  /* ---------- reveal on scroll, staggered inside grids ---------- */
  var items = [].slice.call(document.querySelectorAll('.reveal'));

  function gridIndex(el) {
    var grid = el.parentElement;
    if (!grid) return 0;
    return Math.max(0, [].slice.call(grid.children).indexOf(el));
  }

  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    items.forEach(function (el) {
      el.style.transitionDelay = Math.min(gridIndex(el), 5) * 85 + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- hero counters ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    if (reduce || target === 0) { el.textContent = String(target); return; }
    var start = null;
    var dur = 1200;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var stats = [].slice.call(document.querySelectorAll('[data-count]'));
  if (stats.length) {
    if ('IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            countUp(e.target);
            sio.unobserve(e.target);
          }
        });
      }, { threshold: 0.5 });
      stats.forEach(function (s) { sio.observe(s); });
    } else {
      stats.forEach(countUp);
    }
  }

  /* ---------- lightbox ---------- */
  function open(el) {
    var src = el.getAttribute('data-video');
    if (!src) return;
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    lastFocus = el;
    lbTitle.textContent = el.getAttribute('data-title') || '';
    lbMeta.textContent = el.getAttribute('data-meta') || '';
    lbStage.style.setProperty('--ar', el.getAttribute('data-ar') || '9/16');
    lbVideo.setAttribute('src', src);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(function () { lb.classList.add('open'); });
    var p = lbVideo.play();
    if (p && p.catch) p.catch(function () { /* the play button is still there */ });
    var closeBtn = lb.querySelector('.lb-close');
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!lb || lb.hidden) return;
    lb.classList.remove('open');
    lbVideo.pause();
    document.body.style.overflow = '';

    function done() {
      lb.hidden = true;
      lbVideo.removeAttribute('src');
      lbVideo.load();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      closeTimer = null;
    }

    if (reduce) done();
    else closeTimer = setTimeout(done, 260);
  }

  [].slice.call(document.querySelectorAll('[data-video]')).forEach(function (el) {
    el.addEventListener('click', function () { open(el); });
  });

  [].slice.call(lb.querySelectorAll('[data-close]')).forEach(function (el) {
    el.addEventListener('click', close);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lb.hidden) close();
  });

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
