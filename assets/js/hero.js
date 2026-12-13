/* Карусель красок: один параметр pos управляет размером, подъёмом, размытием и цветом страницы.
   Механика по карточке superbike-showroom (шаг 1400 мс, cubic-bezier(.51,0,0,.98), автоплей 2 с, перетаскивание). */
(function () {
  var hero = document.querySelector('.hero');
  if (!hero) return;
  // высота первого экрана фиксируется один раз (панели браузера не меняют длину страницы)
  var lockW = innerWidth; hero.style.height = innerHeight + 'px';
  addEventListener('resize', function () { if (innerWidth !== lockW) { lockW = innerWidth; hero.style.height = innerHeight + 'px'; } });
  var bikes = [].slice.call(hero.querySelectorAll('.bike'));
  var N = bikes.length;
  var colors = bikes.map(function (b) { return hexToRgb(b.dataset.hex); });
  var names = bikes.map(function (b) { return b.dataset.name; });
  var word = hero.querySelector('.word'), dots = hero.querySelector('.dots'), panel = hero.querySelector('.panel');
  var arrows = { prev: hero.querySelector('.arrow-prev'), next: hero.querySelector('.arrow-next') };
  var drag = hero.querySelector('.drag'), live = hero.querySelector('.paint-live');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var staticMode = /[?&]static\b/.test(location.search);
  var DUR = 1400, SIDE = 0.596774, SIGMA = 4.5, REST = 2000;
  var AMOUNTS = [[0, -.34], [70, -.26], [120, -.20], [200, -.08], [248, 0], [300, .08], [380, .21], [450, .36], [530, .53], [610, .66], [700, .755], [810, .82]];
  var AR = bikes.map(function (b) { var i = b.querySelector('img'); return (i.getAttribute('height') / i.getAttribute('width')) || .55; });
  var L = null, pos = 0, anim = null, queue = 0, timer = 0, revealed = false, dragging = null, hover = false, paused = false;

  function hexToRgb(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function bez(x1, y1, x2, y2) {
    function f(t, a, b) { return 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t; }
    function ease(x) { var lo = 0, hi = 1, t = .5; for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (f(t, x1, x2) < x) lo = t; else hi = t; } return f(t, y1, y2); }
    function inv(y) { var lo = 0, hi = 1, t = .5; for (var i = 0; i < 24; i++) { t = (lo + hi) / 2; if (f(t, y1, y2) < y) lo = t; else hi = t; } return f(t, x1, x2); }
    return { ease: ease, inv: inv };
  }
  var E = bez(.51, 0, 0, .98);
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function layout() {
    var W = hero.clientWidth, H = hero.clientHeight, r = W / H, tier;
    if (r < 1.2) tier = 'tall'; else if (H <= 500 || W < 900) tier = 'short'; else tier = 'wide';
    var cols3 = (tier === 'tall' && W >= 560) || (tier === 'short' && W < 840);
    var narrow = tier === 'tall' && W < 360, roomy = tier === 'tall' && W < 560 && H >= 720, tablet = tier === 'tall' && W >= 580 && H >= 900;
    var u = tier === 'wide' ? Math.min(W / 1440, H / 810) : 1;
    hero.style.setProperty('--u', u + 'px');
    hero.className = hero.className.replace(/\b(t-\w+|cols-3|narrow|roomy|tablet)\b/g, '').replace(/\s+/g, ' ').trim() + ' t-' + tier + (cols3 ? ' cols-3' : '') + (narrow ? ' narrow' : '') + (roomy ? ' roomy' : '') + (tablet ? ' tablet' : '');
    var panelTop = panel.offsetTop;
    var o = { W: W, H: H, tier: tier }, ar = AR[0];
    if (tier === 'wide' || tier === 'short') {
      var ox, oy;
      if (tier === 'wide') {
        ox = W / 2 - 720 * u; oy = (H - 810 * u) * .5;
        var bikeH0 = 762 * ar, ground0 = 427 + bikeH0 / 2 - 0; // земля после выравнивания по линии 628
        var room = panelTop - 8 - (oy + 628 * u); if (room < 0) oy += room;
      } else {
        var band = panelTop - 46; u = Math.min(W / 1440, (band - 10) / 478);
        hero.style.setProperty('--u', '1px');
        ox = W / 2 - 720 * u; oy = 46 + (band - 478 * u) / 2 - 150 * u;
      }
      var bw = 762 * u, bh = bw * ar, ground = oy + 628 * u;
      o.word = { x: ox + 22.5 * u, y: oy + 159 * u, w: 1357 * u, h: 198.5 * u };
      o.bw = bw; o.bh = bh; o.cx = ox + 710 * u; o.cy = ground - bh / 2; o.ground = ground; o.step = 776 * u;
      o.arrow = { d: tier === 'wide' ? Math.max(28, 36 * u) : Math.max(28, 36 * u), lx: ox + 229 * u, rx: ox + 1197.5 * u, y: oy + 433 * u };
      o.unit = u; o.scaleDots = bw / 762;
    } else {
      var navB = tablet ? 84 : 58, band2 = panelTop - navB, wordK = (W - 14) / 1357, bikeW = .92 * W;
      var overlap = .34 * 198.5 * wordK, bikeH = ar * bikeW;
      var d = tablet ? 54 : 44, gap = 12 + d;
      var k = Math.min(1, (band2 - 16 - gap) / (overlap + bikeH));
      var top = navB + (band2 - (overlap + bikeH) * k - gap) * .45;
      o.word = { x: (W - 1357 * wordK * k) / 2, y: top, w: 1357 * wordK * k, h: 198.5 * wordK * k };
      o.bw = bikeW * k; o.bh = bikeH * k; o.cx = W / 2; o.cy = top + overlap * k + bikeH * k / 2; o.ground = top + (overlap + bikeH) * k;
      o.step = W / 2 - .022 * W + (bikeW * k * SIDE) / 2;
      o.arrow = { d: d, lx: W / 2 - .85 * d, rx: W / 2 + .85 * d, y: o.ground + 12 + d / 2 };
      o.scaleDots = o.bw / 762;
    }
    // слово: высота прописных = cap
    word.style.left = o.word.x + 'px'; word.style.top = o.word.y + 'px'; word.style.width = o.word.w + 'px'; word.style.height = o.word.h + 'px';
    var anchors = [[0, 0], [159, o.word.y], [628, o.ground], [810, H]];
    o.map = function (row) { for (var i = 0; i < 3; i++) { if (row <= anchors[i + 1][0]) { var a = anchors[i], b = anchors[i + 1]; return a[1] + (row - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); } } return H; };
    // точки
    var s = o.scaleDots, tw = Math.max(22, 45.4 * s), th = Math.max(20, 41 * s);
    dots.style.height = (o.word.y + .75 * o.word.h) + 'px';
    dots.style.backgroundSize = tw + 'px ' + th + 'px';
    dots.style.backgroundPosition = (((W / 2 - tw / 2) % tw + tw) % tw) + 'px ' + (31 * s - th / 2) + 'px';
    bikes.forEach(function (b, i) { var w = o.bw, h = w * AR[i]; b.style.width = w + 'px'; b.style.height = h + 'px'; });
    arrows.prev.style.setProperty('--d', o.arrow.d + 'px'); arrows.next.style.setProperty('--d', o.arrow.d + 'px');
    arrows.prev.style.left = o.arrow.lx + 'px'; arrows.prev.style.top = o.arrow.y + 'px';
    arrows.next.style.left = o.arrow.rx + 'px'; arrows.next.style.top = o.arrow.y + 'px';
    L = o; render();
  }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function shade(c, t) { return t < 0 ? c.map(function (v) { return Math.round(v * (1 + t)); }) : c.map(function (v) { return Math.round(v + (255 - v) * t); }); }
  function wrapIdx(i) { return ((i % N) + N) % N; }

  function render() {
    if (!L) return;
    var f = Math.floor(pos), t = pos - f, c = mix(colors[wrapIdx(f)], colors[wrapIdx(f + 1)], t);
    var stops = AMOUNTS.map(function (a) { var s = shade(c, a[1]); return 'rgb(' + s[0] + ',' + s[1] + ',' + s[2] + ') ' + L.map(a[0]).toFixed(1) + 'px'; });
    hero.style.background = 'linear-gradient(to bottom,' + stops.join(',') + ')';
    document.documentElement.style.setProperty('--paint', 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')');
    bikes.forEach(function (b, i) {
      var o = ((i - pos) % N + N) % N; if (o > N / 2) o -= N;
      var a = Math.abs(o), tt = Math.min(1, a), s = 1 + (SIDE - 1) * tt;
      var cx = L.cx + o * L.step, w = L.bw, h = w * AR[i];
      var cyI = L.ground - L.bh / 2; // центр по общей линии, земля поднимается при уменьшении
      var off = Math.abs(cx - L.W / 2) - w * s / 2;
      if (off > L.W / 2 + 20) { b.style.display = 'none'; return; }
      b.style.display = '';
      b.style.transform = 'translate3d(' + (cx - w / 2).toFixed(2) + 'px,' + (cyI - h / 2 + (L.bh - h) / 2 * 0).toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
      var sig = SIGMA * (L.bw / 762) * tt;
      b.style.filter = sig > .06 ? 'blur(' + sig.toFixed(2) + 'px)' : 'none';
      b.style.zIndex = String(10 - Math.round(a * 4));
    });
  }

  function now() { return performance.now(); }
  function go(to, start) {
    if (reduce.matches || staticMode) { pos = to; anim = null; render(); settle(); return; }
    anim = { from: pos, to: to, start: start == null ? now() : start }; loop();
  }
  var raf = 0;
  function loop() { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
  function tick() {
    if (!anim) return;
    var x = clamp((now() - anim.start) / DUR, 0, 1);
    pos = anim.from + (anim.to - anim.from) * E.ease(x); render();
    if (x >= 1) { pos = anim.to; anim = null; render(); settle(); } else raf = requestAnimationFrame(tick);
  }
  function settle() {
    if (queue) { var q = queue; queue = 0; go(Math.round(pos) + q); return; }
    schedule();
  }
  function canAuto() { return revealed && !reduce.matches && !staticMode && !dragging && !paused && !document.hidden && inView; }
  var inView = true;
  function schedule(first) {
    clearTimeout(timer); if (anim || !canAuto()) return;
    timer = setTimeout(function () { if (canAuto() && !anim) go(Math.round(pos) + 1); }, first || REST);
  }
  function announce(t) { if (live) live.textContent = names[wrapIdx(t == null ? Math.round(pos) : t)] + ' paint'; }
  function step(d) {
    if (dragging) return;
    clearTimeout(timer);
    var tgt = (anim ? anim.to : Math.round(pos)) + d;
    if (anim) { queue = d; } else { go(tgt); }
    announce(tgt);
  }
  arrows.prev.addEventListener('click', function () { step(-1); });
  arrows.next.addEventListener('click', function () { step(1); });
  [arrows.prev, arrows.next].forEach(function (a) {
    a.addEventListener('focus', function () { if (a.matches(':focus-visible')) { paused = true; clearTimeout(timer); } });
    a.addEventListener('blur', function () { setTimeout(function () { paused = hero.querySelector('.arrow:focus-visible') ? true : false; schedule(); }, 0); });
  });

  // перетаскивание
  drag.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragging) return;
    var dest = anim ? anim.to : null; anim = null; queue = 0; clearTimeout(timer);
    dragging = { id: e.pointerId, x0: e.clientX, y0: e.clientY, pos0: pos, active: false, dest: dest, trail: [] };
    try { drag.setPointerCapture(e.pointerId); } catch (_) { }
  });
  drag.addEventListener('pointermove', function (e) {
    var d = dragging; if (!d || e.pointerId !== d.id) return;
    var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.active) { if (Math.abs(dx) > 5 && Math.abs(dx) > Math.abs(dy)) { d.active = true; drag.classList.add('grabbing'); } else return; }
    pos = d.pos0 - dx / L.step; render();
    d.trail.push([now(), e.clientX]); while (d.trail.length && now() - d.trail[0][0] > 90) d.trail.shift();
  });
  function release(e, cancel) {
    var d = dragging; if (!d || (e && e.pointerId !== d.id)) return;
    dragging = null; drag.classList.remove('grabbing');
    if (!d.active) { if (d.dest != null) go(d.dest); else if (Math.abs(pos - Math.round(pos)) > .001) go(Math.round(pos)); else schedule(); return; }
    var speed = 0, tr = d.trail;
    if (tr.length > 1 && now() - tr[tr.length - 1][0] < 90) { var a = tr[0], b = tr[tr.length - 1]; speed = (b[1] - a[1]) / Math.max(1, b[0] - a[0]); }
    var target = Math.round(pos);
    if (Math.abs(speed) > .45 && !cancel) target = speed < 0 ? Math.ceil(pos) : Math.floor(pos);
    if (reduce.matches || staticMode) { pos = target; render(); settle(); announce(target); return; }
    var remaining = Math.min(1, Math.abs(target - pos)), dir = Math.sign(target - pos) || 1;
    if (remaining < .001) { pos = target; render(); settle(); announce(); return; }
    anim = { from: target - dir, to: target, start: now() - E.inv(1 - remaining) * DUR }; loop(); announce(target);
  }
  drag.addEventListener('pointerup', function (e) { release(e, false); });
  drag.addEventListener('pointercancel', function (e) { release(e, true); });
  drag.addEventListener('lostpointercapture', function (e) { release(e, true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else schedule(); });
  reduce.addEventListener && reduce.addEventListener('change', function () { if (reduce.matches) { clearTimeout(timer); if (anim) { pos = anim.to; anim = null; render(); } } else schedule(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) schedule(); else clearTimeout(timer); }).observe(hero);
  if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(hero); else addEventListener('resize', layout);
  hero.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { step(-1); } else if (e.key === 'ArrowRight') { step(1); } });

  // загрузка и появление
  layout();
  var imgs = bikes.slice(0, 3).map(function (b) { return b.querySelector('img'); });
  var ready = imgs.map(function (i) { return i.complete ? Promise.resolve() : new Promise(function (r) { i.addEventListener('load', r); i.addEventListener('error', r); }); });
  var fontP = document.fonts && document.fonts.load ? document.fonts.load('450 100px "Albert Sans"') : Promise.resolve();
  var done = false;
  function reveal() {
    if (done) return; done = true; layout();
    requestAnimationFrame(function () {
      hero.classList.remove('pending'); revealed = true;
      var kinds = [['.word', 0], ['.stage', 60], ['header', 120], ['.arrow', 150], ['.panel', 150]];
      if (!reduce.matches && !staticMode && hero.animate) kinds.forEach(function (k) {
        [].forEach.call(hero.querySelectorAll(k[0]), function (el) {
          var anim = { opacity: [0, 1], translate: ['0 16px', '0 0'] };
          try { el.animate(anim, { duration: 850, delay: k[1], easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); } catch (_) { }
        });
      });
      schedule(1000 + REST);
    });
  }
  Promise.all(ready.concat([fontP.catch(function () { })])).then(reveal);
  setTimeout(reveal, 6000);
})();
