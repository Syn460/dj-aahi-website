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
    // Sections without their own nav link clear the highlight instead of leaving an old one lit.
    ['engagements', 'faq', 'book'].forEach(function (id) { map[id] = null; });

    if ('IntersectionObserver' in window && links.length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (l) {
            l.classList.remove('is-active');
            l.removeAttribute('aria-current');
          });
          var active = map[entry.target.id];
          if (active) {
            active.classList.add('is-active');
            active.setAttribute('aria-current', 'true');
          }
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
    $$('.ticker__track').forEach(function (track) {
      var group = $('.ticker__group', track);
      if (!group) return;
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      track.appendChild(clone);
    });
  })();

  /* ------------------------------------------------------------------------
     FAQ — single-open accordion (works without the native details[name] support)
     ------------------------------------------------------------------------ */
  (function initFaq() {
    var list = $('.faq__list');
    if (!list) return;
    var items = $$('details.qa', list);
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) return;
        items.forEach(function (other) {
          if (other !== item && other.open) other.open = false;
        });
      });
    });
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
     Email guard — blocks temp / disposable mailboxes, checks MX via DNS-over-HTTPS
     ------------------------------------------------------------------------ */
  var emailGuard = (function () {
    // Small built-in fallback list: works before the full list loads, offline, or on file://.
    var CORE = [
      'mailinator.com', 'mailinator.net', 'mailinator2.com', '10minutemail.com', '10minutemail.net',
      '20minutemail.com', 'temp-mail.org', 'temp-mail.io', 'tempmail.com', 'tempmail.net', 'tempmail.org',
      'tempmail.plus', 'temp-mail.plus', 'tempmailo.com', 'tempmail.de', 'tempmailit.net', 'tempr.email',
      'tempmailaddress.com', 'tmpmail.org', 'tmpmail.net', 'tmpeml.com', 'throwawaymail.com', 'throwaway.email',
      'yopmail.com', 'yopmail.fr', 'yopmail.net', 'yopmail.org', 'guerrillamail.com', 'guerrillamail.biz',
      'guerrillamail.de', 'guerrillamail.info', 'guerrillamail.net', 'guerrillamail.org', 'sharklasers.com',
      'grr.la', 'mail.tm', 'maildrop.cc', 'getnada.com', 'nada.email', 'dispostable.com', 'mohmal.com',
      'minuteinbox.com', 'mailnesia.com', 'mailcatch.com', 'trashmail.com', 'trashmail.de', 'trashmail.net',
      'trashmail.org', 'trashmail.me', 'fakeinbox.com', 'emailondeck.com', 'burnermail.io', 'tempail.com',
      'moakt.com', 'emailfake.com', 'generator.email', 'spam4.me', '33mail.com', 'mailnull.com',
      'tempmailbox.net', 'tempmailnow.net', 'disposablemail.com', 'luxusmail.org', 'mail-temp.com',
      'temporarymail.com', 'tempinbox.com', 'fakemail.net', 'mailmetrash.com', 'discard.email', 'jetable.org',
      'meltmail.com', 'getairmail.com', 'airmail.cc', 'smailpro.com', '10mail.org', '1secmail.com',
      '1secmail.net', '1secmail.org', 'tempmail.altmails.com', 'spamgourmet.com', 'mail-temp.com'
    ];
    var coreSet = {};
    for (var i = 0; i < CORE.length; i++) coreSet[CORE[i]] = 1;

    var fullSet = null;
    var loadPromise = null;
    var LIST_URL = 'assets/data/disposable-domains.json';

    function toSet(list) {
      var s = {};
      for (var i = 0; i < list.length; i++) {
        var d = String(list[i] || '').trim().toLowerCase();
        if (d) s[d] = 1;
      }
      return s;
    }

    function load() {
      if (loadPromise) return loadPromise;
      if (typeof fetch !== 'function') { loadPromise = Promise.resolve(); return loadPromise; }
      loadPromise = fetch(LIST_URL, { cache: 'force-cache' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (list) {
          if (Array.isArray(list) && list.length) fullSet = toSet(list);
        })
        .catch(function () { /* keep using the built-in fallback list */ });
      return loadPromise;
    }

    function domainOf(email) {
      var value = String(email || '');
      var at = value.lastIndexOf('@');
      if (at < 1) return '';
      return value.slice(at + 1).trim().toLowerCase().replace(/\.+$/, '');
    }

    function isDisposableDomain(domain) {
      if (!domain) return false;
      var parts = domain.split('.');
      for (var i = 0; i < parts.length - 1; i++) {
        var candidate = parts.slice(i).join('.');
        if (coreSet[candidate] || (fullSet && fullSet[candidate])) return true;
      }
      return false;
    }

    // Ask Cloudflare DNS-over-HTTPS whether the domain actually accepts mail.
    // Network errors are treated as inconclusive so offline users are never blocked.
    function checkDomainMail(domain) {
      return new Promise(function (resolve) {
        if (typeof fetch !== 'function') { resolve({ ok: true, inconclusive: true }); return; }
        var ctrl = ('AbortController' in window) ? new AbortController() : null;
        var settled = false;
        var timer = setTimeout(function () {
          if (ctrl) { try { ctrl.abort(); } catch (e) {} }
          finish({ ok: true, inconclusive: true });
        }, 5000);

        function finish(res) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(res);
        }

        function query(type) {
          var url = 'https://cloudflare-dns.com/dns-query?name=' + encodeURIComponent(domain) + '&type=' + type;
          return fetch(url, {
            headers: { accept: 'application/dns-json' },
            signal: ctrl ? ctrl.signal : undefined
          }).then(function (r) {
            if (!r.ok) throw new Error('dns ' + r.status);
            return r.json();
          });
        }

        query('MX').then(function (mx) {
          var answers = (mx && mx.Answer) || [];
          var hasMx = answers.some(function (a) {
            // type 15 = MX; a null MX ("." / "0 .") means the domain explicitly refuses mail
            return a.type === 15 && a.data && String(a.data).trim() !== '.' && String(a.data).trim() !== '0 .';
          });
          if (hasMx) { finish({ ok: true, inconclusive: false }); return; }
          return query('A').then(function (a) {
            var aAns = (a && a.Answer) || [];
            var hasA = aAns.some(function (x) { return x.type === 1; });
            finish({ ok: hasA, inconclusive: false });
          });
        }).catch(function () { finish({ ok: true, inconclusive: true }); });
      });
    }

    var EMAIL_RE = /^[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

    function validate(email) {
      var value = String(email || '').trim();
      if (!value) return Promise.resolve({ ok: false, message: 'Enter your email address.' });
      if (!EMAIL_RE.test(value)) return Promise.resolve({ ok: false, message: 'Enter a valid email like name@domain.com.' });
      var domain = domainOf(value);
      if (!domain || domain.indexOf('.') === -1) return Promise.resolve({ ok: false, message: 'Enter a valid email like name@domain.com.' });

      // Instant reject for common temp-mail providers (no network wait)
      if (isDisposableDomain(domain)) {
        return Promise.resolve({
          ok: false,
          message: 'Temp-mail / disposable email blocked. Use a permanent address (Gmail, Outlook, work or college mail).'
        });
      }

      return load().then(function () {
        if (isDisposableDomain(domain)) {
          return {
            ok: false,
            message: 'Temp-mail / disposable email blocked. Use a permanent address (Gmail, Outlook, work or college mail).'
          };
        }
        return checkDomainMail(domain).then(function (res) {
          if (!res.ok) return { ok: false, message: 'This domain cannot receive email. Check the address or use another inbox.' };
          return { ok: true, message: res.inconclusive ? 'Email accepted.' : 'Email verified — domain accepts mail.' };
        });
      });
    }

    return { load: load, validate: validate, isDisposable: isDisposableDomain };
  })();

  /* ------------------------------------------------------------------------
     Booking form → validated, pre-filled mailto
     ------------------------------------------------------------------------ */
  (function initBookingForm() {
    var form = $('#bookingForm');
    var status = $('#formStatus');
    var submitBtn = $('#bookSubmit');
    var emailField = $('#emailField');
    var emailInput = $('#emailInput');
    var emailError = $('#emailError');
    if (!form) return;

    var busy = false;
    var submitHTML = submitBtn ? submitBtn.innerHTML : '';

    function paintEmail(state, message) {
      if (!emailField || !emailInput || !emailError) return;
      emailField.classList.toggle('is-invalid', state === 'error');
      emailField.classList.toggle('is-valid', state === 'ok');
      emailError.textContent = message || '';
      emailError.classList.toggle('is-visible', !!message);
      emailError.classList.toggle('is-ok', state === 'ok');
      if (state === 'error') emailInput.setAttribute('aria-invalid', 'true');
      else emailInput.removeAttribute('aria-invalid');
    }

    if (emailInput) {
      emailInput.addEventListener('focus', function () { emailGuard.load(); });

      emailInput.addEventListener('input', function () {
        if (emailField && (emailField.classList.contains('is-invalid') || emailField.classList.contains('is-valid'))) {
          paintEmail('', '');
        }
        if (status && status.textContent) status.textContent = '';
      });

      emailInput.addEventListener('blur', function () {
        var value = emailInput.value.trim();
        if (!value) { paintEmail('', ''); return; }
        emailGuard.validate(value).then(function (res) {
          if (emailInput.value.trim() !== value) return; // changed while checking
          paintEmail(res.ok ? 'ok' : 'error', res.message);
        });
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      if (typeof form.reportValidity === 'function' && !form.reportValidity()) return;

      var data = new FormData(form);
      var val = function (k) { return String(data.get(k) || '').trim(); };
      var email = val('email');

      busy = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'CHECKING EMAIL…'; }
      if (status) status.textContent = '> Verifying email…';

      emailGuard.validate(email).then(function (res) {
        busy = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = submitHTML; }
        paintEmail(res.ok ? 'ok' : 'error', res.message);

        if (!res.ok) {
          if (emailInput) emailInput.focus();
          if (status) status.textContent = '> Enquiry blocked — no email app was opened. ' + res.message;
          return;
        }

        var name = val('name');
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
          status.textContent = '> Email verified. Opening your email app with the brief pre-filled… If nothing opens, email aahinaskar@gmail.com directly.';
        }
      });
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
