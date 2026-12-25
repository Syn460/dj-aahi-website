/* ==========================================================================
   DJ AAHI — main.js
   Vanilla JS only. No dependencies, no build step.
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function storeGet(key) {
    try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function storeSet(key, val) {
    try { window.sessionStorage.setItem(key, val); } catch (e) { /* private mode */ }
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  /* ------------------------------------------------------------------------
     Boot preloader
     ------------------------------------------------------------------------ */
  (function initBoot() {
    var boot = $('#boot');
    if (!boot) return;

    function finish() {
      boot.classList.add('is-done');
      setTimeout(function () { if (boot && boot.parentNode) boot.parentNode.removeChild(boot); }, 600);
    }

    if (reduceMotion || storeGet('djaahi_booted') === '1') {
      finish();
      return;
    }

    var bar = $('#bootBar');
    var lines = $$('[data-boot-line]', boot);
    var total = lines.length + 4;
    var step = 0;

    var timer = setInterval(function () {
      step++;
      if (step <= lines.length) lines[step - 1].classList.add('is-on');
      if (bar) bar.style.width = Math.min(100, Math.round((step / total) * 100)) + '%';
      if (step >= total) {
        clearInterval(timer);
        storeSet('djaahi_booted', '1');
        setTimeout(finish, 180);
      }
    }, 145);
  })();

  /* ------------------------------------------------------------------------
     Header, scroll progress, mobile nav, active link
     ------------------------------------------------------------------------ */
  (function initNavigation() {
    var header = $('#siteHeader');
    var progress = $('#scrollProgress');
    var toggle = $('#navToggle');
    var menu = $('#navMenu');
    var ticking = false;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      if (header) header.classList.toggle('is-scrolled', y > 24);
      if (progress) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
      }
    }, { passive: true });
    onScroll();

    // Mobile menu
    function setMenu(open) {
      if (!toggle || !menu) return;
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        setMenu(!menu.classList.contains('is-open'));
      });
      $$('a', menu).forEach(function (link) {
        link.addEventListener('click', function () { setMenu(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) {
          setMenu(false);
          toggle.focus();
        }
      });
      document.addEventListener('click', function (e) {
        if (!menu.classList.contains('is-open')) return;
        if (e.target.closest('#navMenu') || e.target.closest('#navToggle')) return;
        setMenu(false);
      });
      window.addEventListener('resize', debounce(function () {
        if (window.innerWidth > 980) setMenu(false);
      }, 120));
    }

    // Active section highlighting
    var links = $$('.nav__link');
    var map = {};
    links.forEach(function (link) {
      var id = link.getAttribute('href');
      if (id && id.charAt(0) === '#') map[id.slice(1)] = link;
    });

    if ('IntersectionObserver' in window && links.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (l) { l.classList.remove('is-active'); });
          var active = map[entry.target.id];
          if (active) active.classList.add('is-active');
        });
      }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });

      Object.keys(map).forEach(function (id) {
        var section = document.getElementById(id);
        if (section) spy.observe(section);
      });
    }
  })();

  /* ------------------------------------------------------------------------
     Ticker — duplicate the group for a seamless loop
     ------------------------------------------------------------------------ */
  (function initTicker() {
    var track = $('#tickerTrack');
    if (!track) return;
    var group = $('.ticker__group', track);
    if (!group) return;
    var clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  })();

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  (function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    items.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------------
     Animated stat counters
     ------------------------------------------------------------------------ */
  (function initCounters() {
    var counters = $$('[data-count]');
    if (!counters.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    function animate(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) return;
      var duration = 1400;
      var start = null;
      function frame(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) window.requestAnimationFrame(frame);
        else el.textContent = String(target);
      }
      window.requestAnimationFrame(frame);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    counters.forEach(function (el) { io.observe(el); });
  })();

  /* ------------------------------------------------------------------------
     Gallery filter
     ------------------------------------------------------------------------ */
  (function initGalleryFilter() {
    var filters = $$('.filter');
    var items = $$('.gallery__item');
    if (!filters.length || !items.length) return;

    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var filter = btn.getAttribute('data-filter');
        filters.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        items.forEach(function (item) {
          var show = filter === 'all' || item.getAttribute('data-cat') === filter;
          item.classList.toggle('is-hidden', !show);
        });
      });
    });
  })();

  /* ------------------------------------------------------------------------
     Lightbox (gallery + flyers)
     ------------------------------------------------------------------------ */
  (function initLightbox() {
    var lb = $('#lightbox');
    var img = $('#lightboxImg');
    var caption = $('#lightboxCaption');
    var count = $('#lightboxCount');
    var btnClose = $('#lbClose');
    var btnPrev = $('#lbPrev');
    var btnNext = $('#lbNext');
    if (!lb || !img) return;

    var items = [];
    var index = 0;
    var lastFocus = null;

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function visibleInGroup(group) {
      return $$('[data-lb-group="' + group + '"]').filter(function (el) {
        return !el.closest('.is-hidden');
      });
    }

    function show(i) {
      if (!items.length) return;
      index = (i + items.length) % items.length;
      var el = items[index];
      var full = el.getAttribute('data-lb-full') || '';
      var text = el.getAttribute('data-lb-caption') || '';
      img.src = full;
      img.alt = text;
      if (caption) caption.textContent = text;
      if (count) count.textContent = pad(index + 1) + ' / ' + pad(items.length);
      if (btnPrev) btnPrev.hidden = items.length < 2;
      if (btnNext) btnNext.hidden = items.length < 2;

      // Preload neighbours
      if (items.length > 1) {
        [index + 1, index - 1].forEach(function (k) {
          var neighbour = items[(k + items.length) % items.length];
          var src = neighbour && neighbour.getAttribute('data-lb-full');
          if (src) { var pre = new Image(); pre.src = src; }
        });
      }
    }

    function open(trigger) {
      lastFocus = document.activeElement;
      items = visibleInGroup(trigger.getAttribute('data-lb-group') || 'gallery');
      var idx = items.indexOf(trigger);
      show(idx < 0 ? 0 : idx);
      lb.hidden = false;
      document.body.classList.add('no-scroll');
      if (btnClose) btnClose.focus();
    }

    function close() {
      if (lb.hidden) return;
      lb.hidden = true;
      document.body.classList.remove('no-scroll');
      img.removeAttribute('src');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest ? e.target.closest('[data-lb-group]') : null;
      if (trigger) { open(trigger); return; }
      if (lb.hidden) return;
      if (e.target === lb || (e.target.closest && e.target.closest('#lbClose'))) { close(); return; }
      if (e.target.closest && e.target.closest('#lbPrev')) { show(index - 1); return; }
      if (e.target.closest && e.target.closest('#lbNext')) { show(index + 1); }
    });

    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'ArrowRight') { show(index + 1); return; }
      if (e.key === 'ArrowLeft') { show(index - 1); return; }
      if (e.key === 'Tab') {
        var focusables = $$('button:not([hidden])', lb);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  })();

  /* ------------------------------------------------------------------------
     Toast + copy email
     ------------------------------------------------------------------------ */
  var toastTimer = null;
  function showToast(message) {
    var toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  (function initCopyEmail() {
    var btn = $('#copyEmail');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email') || 'aahinaskar@gmail.com';
      copyText(email).then(function (ok) {
        showToast(ok ? 'Email copied: ' + email : 'Copy failed — email is ' + email);
      });
    });
  })();

  /* ------------------------------------------------------------------------
     Booking form → pre-filled mailto
     ------------------------------------------------------------------------ */
  (function initBookingForm() {
    var form = $('#bookingForm');
    var status = $('#formStatus');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

      var data = new FormData(form);
      var val = function (k) { return String(data.get(k) || '').trim(); };

      var name = val('name');
      var email = val('email');
      var type = val('type');
      var city = val('city');
      var date = val('date');
      var venue = val('venue');
      var brief = val('message');

      var subject = 'Booking Enquiry — ' + (type || 'Event') + ' — ' + city;
      var lines = [
        'Hi Aahi,',
        '',
        'I would like to enquire about a booking.',
        '',
        'Name: ' + name,
        'Email: ' + email,
        'Event type: ' + type,
        'City: ' + city,
        'Event date: ' + (date || 'To be decided'),
        'Venue / event: ' + (venue || 'To be decided'),
        '',
        'The brief:',
        brief,
        '',
        'Thanks,',
        name
      ];

      var mailto = 'mailto:aahinaskar@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
      window.location.href = mailto;

      if (status) {
        status.textContent = '> Opening your email app with the brief pre-filled… If nothing opens, email aahinaskar@gmail.com directly.';
      }
    });
  })();

  /* ------------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------------ */
  (function initYear() {
    var el = $('#year');
    if (el) el.textContent = String(new Date().getFullYear());
  })();

  /* ------------------------------------------------------------------------
     Hero scene — diagonal ember streaks (canvas) + pointer parallax
     ------------------------------------------------------------------------ */
  (function initHeroScene() {
    var hero = document.querySelector('.hero');
    var canvas = $('#heroCanvas');
    if (!hero) return;

    // Pointer parallax (desktop / fine pointers only)
    if (!reduceMotion && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
      var apply = function () {
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        hero.style.setProperty('--hx', cx.toFixed(3));
        hero.style.setProperty('--hy', cy.toFixed(3));
        if (Math.abs(cx - tx) > 0.004 || Math.abs(cy - ty) > 0.004) {
          window.requestAnimationFrame(apply);
        } else {
          running = false;
        }
      };
      var kick = function () { if (!running) { running = true; window.requestAnimationFrame(apply); } };
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        kick();
      });
      hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    }

    if (!canvas || reduceMotion || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var W = 0, H = 0, dpr = 1, streaks = [], raf = null;
    var colors = ['0,240,255', '255,47,109', '255,255,255', '255,96,136'];
    var ANGLE = 0.46; // ~26 degree diagonal, matches the background speed-lines
    var ux = -Math.cos(ANGLE), uy = Math.sin(ANGLE);

    function makeStreak(anywhere) {
      var s = {
        x: Math.random() * (W + 400) - 100,
        y: anywhere ? Math.random() * (H + 200) - 100 : -40 - Math.random() * 160,
        len: 26 + Math.random() * 110,
        sp: 0.45 + Math.random() * 1.6,
        w: 0.8 + Math.random() * 1.5,
        a: 0.1 + Math.random() * 0.3,
        c: colors[Math.floor(Math.random() * colors.length)],
        ph: Math.random() * Math.PI * 2
      };
      if (!anywhere) s.x = W * (0.3 + Math.random() * 0.9) + Math.random() * 160;
      return s;
    }

    function resize() {
      W = Math.max(1, hero.clientWidth);
      H = Math.max(1, hero.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(34, Math.max(14, Math.round(W / 46)));
      streaks = [];
      for (var i = 0; i < count; i++) streaks.push(makeStreak(true));
    }

    function draw(ts) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (var i = 0; i < streaks.length; i++) {
        var s = streaks[i];
        s.x += ux * s.sp;
        s.y += uy * s.sp;
        if (s.x < -180 || s.y > H + 180) {
          var fresh = makeStreak(false);
          s.x = fresh.x; s.y = fresh.y; s.len = fresh.len; s.sp = fresh.sp;
          s.w = fresh.w; s.a = fresh.a; s.c = fresh.c; s.ph = fresh.ph;
        }
        var tailX = s.x - ux * s.len;
        var tailY = s.y - uy * s.len;
        var al = s.a * (0.72 + 0.28 * Math.sin((ts || 0) * 0.0012 + s.ph));
        var g = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
        g.addColorStop(0, 'rgba(' + s.c + ',' + al.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + s.c + ',0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = s.w;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      raf = window.requestAnimationFrame(draw);
    }

    function start() { if (raf === null) raf = window.requestAnimationFrame(draw); }
    function stop() { if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; } }

    resize();
    start();
    window.addEventListener('resize', debounce(function () { resize(); }, 150));
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { if (!document.hidden) start(); }
          else stop();
        });
      }, { threshold: 0.02 });
      io.observe(hero);
    }
  })();

  /* ------------------------------------------------------------------------
     Ambient particle field (canvas)
     ------------------------------------------------------------------------ */
  (function initParticles() {
    var canvas = $('#fxParticles');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return;

    var W = 0, H = 0, dpr = 1;
    var parts = [];
    var raf = null;
    var colors = ['0,240,255', '255,47,109', '177,75,255', '244,240,255'];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(46, Math.max(16, Math.round((W * H) / 34000)));
      parts = [];
      for (var i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -(0.08 + Math.random() * 0.26),
          r: 0.8 + Math.random() * 1.7,
          c: colors[Math.floor(Math.random() * colors.length)],
          a: 0.22 + Math.random() * 0.45,
          tw: Math.random() * Math.PI * 2
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // Faint links between nearby particles
      for (var i = 0; i < parts.length; i++) {
        for (var j = i + 1; j < parts.length; j++) {
          var a = parts[i], b = parts[j];
          var dx = a.x - b.x, dy = a.y - b.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 12100) { // 110px
            var alpha = (1 - Math.sqrt(d2) / 110) * 0.11;
            ctx.strokeStyle = 'rgba(0,240,255,' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (var k = 0; k < parts.length; k++) {
        var p = parts[k];
        p.x += p.vx;
        p.y += p.vy;
        p.tw += 0.018;
        if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
        if (p.x < -20) p.x = W + 20;
        else if (p.x > W + 20) p.x = -20;
        var al = p.a * (0.65 + 0.35 * Math.sin(p.tw));
        ctx.fillStyle = 'rgba(' + p.c + ',' + al.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = window.requestAnimationFrame(draw);
    }

    function start() {
      if (raf === null) raf = window.requestAnimationFrame(draw);
    }
    function stop() {
      if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; }
    }

    resize();
    start();
    window.addEventListener('resize', debounce(resize, 160));
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else start();
    });
  })();

})();
