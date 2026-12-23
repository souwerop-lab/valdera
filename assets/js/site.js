/* Общее: меню, переключатель краски, проверка форм */
(function () {
  var V = window.VALDERA || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // меню
  var menu = $('#menu'), openers = $$('.menu-btn'), lastFocus = null;
  function openMenu(btn) { lastFocus = btn; menu.hidden = false; menu.classList.add('open'); openers.forEach(function (b) { b.setAttribute('aria-expanded', 'true'); }); document.body.style.overflow = 'hidden'; var c = $('.menu-close', menu); if (c) c.focus(); }
  function closeMenu() { menu.classList.remove('open'); menu.hidden = true; openers.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  if (menu) {
    openers.forEach(function (b) { b.addEventListener('click', function () { openMenu(b); }); });
    $('.menu-close', menu).addEventListener('click', closeMenu);
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) { menu.classList.remove('open'); menu.hidden = true; document.body.style.overflow = ''; } });
    document.addEventListener('keydown', function (e) {
      if (!menu.classList.contains('open')) return;
      if (e.key === 'Escape') closeMenu();
      if (e.key === 'Tab') {
        var f = $$('a,button', menu).filter(function (x) { return x.offsetParent !== null; }); if (!f.length) return;
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
  }

  // кадры: стороны, краски. Все кадры текущей модели грузятся заранее, показ без ожидания (З-3)
  var Views = window.Views = (function () {
    var cache = {}, ORDER = ['side', 'front', 'rear', 'detail'];
    var NAMES = { side: 'Side', front: 'Front 3/4', rear: 'Rear 3/4', detail: 'Detail' };
    function small() { return window.innerWidth < 900; }
    function url(key, p, v, t) { return 'assets/bikes/' + key + '-' + p + (v === 'side' ? '' : '-' + v) + (t || (small() ? '-800' : '')) + '.webp'; }
    function load(u) { var e = cache[u]; if (!e) { e = cache[u] = new Image(); e.decoding = 'async'; e.src = u; } return e; }
    function ready(u) { var e = cache[u]; return !!(e && e.complete && e.naturalWidth); }
    function show(img, key, p, v) {
      var u = url(key, p, v), t = url(key, p, v, '-t');
      load(u); img.classList.toggle('is-photo', v === 'detail');
      img.removeAttribute('srcset'); img.dataset.want = u;
      if (ready(u)) { img.classList.remove('is-loading'); img.src = u; return; }
      var te = load(t), e = cache[u], done = function () { if (img.dataset.want === u) { img.classList.remove('is-loading'); img.src = ready(u) ? u : t; } };
      if (ready(t)) { img.classList.remove('is-loading'); img.src = t; }   // мгновенно: миниатюра уже в кэше, полный кадр подставится сам
      else { img.classList.add('is-loading'); img.src = t; te.addEventListener('load', function () { if (img.dataset.want === u && !ready(u)) { img.classList.remove('is-loading'); img.src = t; } }, { once: true }); }   // медленная сеть: старая модель не остаётся на экране под новой подписью
      e.addEventListener('load', done, { once: true });
    }
    var done = false, queue = [];
    function idle(f) { if (window.requestIdleCallback) window.requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 200); }
    function pump() { var u = queue.shift(); if (!u) return; var e = load(u); if (e.complete) pump(); else { e.addEventListener('load', pump, { once: true }); e.addEventListener('error', pump, { once: true }); } }
    function thumbs(key, paints) { paints.forEach(function (p) { ORDER.forEach(function (v) { load(url(key, p, v, '-t')); }); }); }
    // key: модель, cur: выбранная краска. Миниатюры сразу, полные кадры — после первого экрана, сначала выбранная краска
    function warm(key, cur) {
      var ps = (V.PAINTS || []).map(function (p) { return p.id; }); if (!ps.length) return;
      thumbs(key, ps);
      var go = function () {
        var order = [cur].concat(ps.filter(function (p) { return p !== cur; }));
        order.forEach(function (p) { ORDER.forEach(function (v) { queue.push(url(key, p, v)); }); });
        pump(); pump();
      };
      if (done) go(); else { (window.addEventListener || function () { })('load', function () { done = true; idle(go); }); if (document.readyState === 'complete') { done = true; idle(go); } }
    }
    function allThumbs() { (V.MODELS || []).forEach(function (m) { thumbs(m.key, (V.PAINTS || []).map(function (p) { return p.id; })); }); }
    return { ORDER: ORDER, NAMES: NAMES, url: url, show: show, warm: warm, load: load, ready: ready, allThumbs: allThumbs };
  })();
  // переключатель видов: контейнер [data-views] с кнопками [data-view]; onPick(view)
  function bindViews(box, onPick) {
    var btns = $$('[data-view]', box);
    function pick(v, focus) {
      btns.forEach(function (b) { var on = b.dataset.view === v; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      onPick(v);
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(b.dataset.view); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
        e.preventDefault(); pick(btns[(i + d + btns.length) % btns.length].dataset.view, true);
      });
    });
    return { pick: pick, current: function () { var c = btns.filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0]; return c ? c.dataset.view : 'side'; }, btns: btns };
  }
  window.bindViews = bindViews;
  // свайп по кадру переключает вид
  function swipe(el, step) {
    var x0 = null, y0 = 0;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  window.viewSwipe = swipe;

  // переключатель краски: контейнер с .sw и img[data-pimg]; если есть [data-views] — ещё и виды
  function paintOf(id) { return (V.PAINTS || []).filter(function (p) { return p.id === id; })[0]; }
  function initPaint(box, key, startPaint) {
    var img = $('[data-pimg]', box), nameEl = $('[data-pname]', box), priceEl = $('[data-pprice]', box), link = $('[data-cfg-link]', box);
    var sws = $$('.sw', box), vbox = $('[data-views]', box), cur = 'sapphire', view = 'side', vw = null;
    if (!img) return;
    function thumbs() { if (!vbox) return; $$('[data-view] img', vbox).forEach(function (t) { t.src = Views.url(key, cur, t.parentNode.dataset.view, '-t'); }); }
    function paint() { Views.show(img, key, cur, view); }
    function set(id) {
      var p = paintOf(id); if (!p) return; cur = id;
      sws.forEach(function (s) { var on = s.dataset.paint === id; s.setAttribute('aria-checked', on ? 'true' : 'false'); s.tabIndex = on ? 0 : -1; });
      paint(); thumbs();
      box.style.setProperty('--pc', p.hex);
      if (nameEl) nameEl.textContent = p.name;
      if (priceEl) priceEl.textContent = p.price ? '+$' + p.price : 'Included';
      $$('main a[href*="configure.html"], main a[href*="test-ride.html?m="]').concat([link, $('[data-ride-link]', box)]).forEach(function (lk) { if (!lk) return; var u = new URL(lk.getAttribute('href'), location.href); u.searchParams.set('p', id); lk.setAttribute('href', u.pathname.split('/').pop() + u.search); });
    }
    if (vbox) {
      vw = bindViews(vbox, function (v) { view = v; paint(); });
      viewSwipe($('[data-pimg]', box).parentNode, function (d) { var o = Views.ORDER, i = (o.indexOf(view) + d + o.length) % o.length; vw.pick(o[i]); });
    }
    sws.forEach(function (s, i) {
      s.addEventListener('click', function () { set(s.dataset.paint); });
      s.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
        e.preventDefault(); var n = sws[(i + d + sws.length) % sws.length]; n.focus(); set(n.dataset.paint);
      });
    });
    var chk = sws.filter(function (s) { return s.getAttribute('aria-checked') === 'true'; })[0]; cur = startPaint || (chk ? chk.dataset.paint : sws[0].dataset.paint);
    set(cur);
    if (vbox) Views.warm(key, cur);
    else sws.forEach(function (s) { Views.load(Views.url(key, s.dataset.paint, 'side')); });
  }
  window.initPaint = initPaint;
  var pb = $('[data-paintband]'); if (pb) initPaint(pb, pb.dataset.key);
  var mh = $('[data-modelhero]');
  if (mh) { var m = (V.MODELS || []).filter(function (x) { return x.id === mh.dataset.model; })[0]; if (m) initPaint(mh, m.key); }

  // проверка форм
  var re = { email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, phone: /^[\d\s().+-]{7,}$/ };
  function digits(s) { return (s.match(/\d/g) || []).length; }
  window.Valid = {
    show: function (form, name, msg) {
      var e = $('[data-err="' + name + '"]', form); if (!e) return;
      e.textContent = msg || ''; e.hidden = !msg;
      var f = form.elements[name];
      if (!e.id) e.id = 'err-' + (form.id || form.getAttribute('data-form') !== null ? 'tr' : 'cf') + '-' + name;
      if (f && f.setAttribute) f.setAttribute('aria-describedby', e.id); if (f && f.setAttribute) { if (msg) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); }
    },
    field: function (form, name) {
      var f = form.elements[name]; if (!f) return true; var v = (f.value || '').trim(), msg = '';
      if (name === 'name') { if (v.length < 2) msg = 'Enter your full name.'; else if (!/\p{L}{2}/u.test(v)) msg = 'Use letters in your name.'; else if (v.split(/\s+/).length < 2) msg = 'Add your last name too.'; }
      else if (name === 'email') { if (!v) msg = 'Enter your email address.'; else if (!re.email.test(v)) msg = 'That email address looks incomplete. Use name@example.com.'; }
      else if (name === 'phone') { if (!v) msg = 'Enter a mobile number so the showroom can reach you.'; else if (/^\+(?!1\b)/.test(v)) msg = 'Use a US number, 10 digits.'; else if (!re.phone.test(v) || digits(v) < 10 || digits(v) > 11) msg = 'Enter a 10-digit US number, for example (555) 555-0100.'; }
      else if (name === 'message') { if (v.length < 10) msg = 'Write at least a short sentence (10 characters).'; }
      else if (name === 'licence') { if (!f.checked) msg = 'You need a valid motorcycle license to ride.'; }
      else if (name === 'terms') { if (!f.checked) msg = 'Accept the terms to continue.'; }
      this.show(form, name, msg); return !msg;
    },
    attach: function (form, names) {
      var self = this;
      names.forEach(function (n) {
        var f = form.elements[n]; if (!f) return; var ev = f.type === 'checkbox' ? 'change' : 'blur';
        f.addEventListener(ev, function () { self.field(form, n); });
        f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) self.field(form, n); });
      });
    },
    all: function (form, names) {
      var ok = true, first = null, self = this;
      names.forEach(function (n) { if (!self.field(form, n)) { ok = false; if (!first) first = form.elements[n]; } });
      if (first) first.focus(); return ok;
    }
  };

  // форма контактов
  var cf = $('[data-contact]');
  if (cf) {
    var names = ['name', 'email', 'message']; Valid.attach(cf, names);
    cf.addEventListener('submit', function (e) {
      e.preventDefault(); if (!Valid.all(cf, names)) return;
      var ok = $('[data-ok]', cf); ok.hidden = false;
      ok.textContent = 'Thanks, ' + cf.elements.name.value.trim().split(/\s+/)[0] + '. A showroom adviser will reply to ' + cf.elements.email.value.trim() + ' within one working day.';
      cf.elements.message.value = ''; ok.setAttribute('tabindex', '-1'); ok.focus();
    });
  }
})();

/* Окно открыто: страница под ним заблокирована (html/body {overflow:hidden}), полоса прокрутки исчезает, вёрстка не должна ехать.
   Пока блокировка включена, вместо полосы ставим отступ справа такой же ширины. Следит за class/style у html и body,
   поэтому работает с любым способом блокировки (стиль, класс). Источник: tools/site/scroll-lock-pad.snippet.js (2026-12-14). */
(function () {
  var h = document.documentElement, b, sw = 0, on = false;
  function locked() { return /hidden|clip/.test(getComputedStyle(h).overflowY) || /hidden|clip/.test(getComputedStyle(b).overflowY); }
  function measure() { if (!on) sw = Math.max(0, innerWidth - h.clientWidth); }
  function sync() {
    var l = locked();
    if (l && !on) { on = true; h.style.paddingRight = sw ? sw + 'px' : ''; }
    else if (!l && on) { on = false; h.style.paddingRight = ''; measure(); }
  }
  function start() {
    b = document.body; measure();
    var mo = new MutationObserver(sync), cfg = { attributes: true, attributeFilter: ['class', 'style'] };
    mo.observe(h, cfg); mo.observe(b, cfg);
    addEventListener('resize', measure);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
