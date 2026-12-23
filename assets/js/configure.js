/* Конфигуратор: модель, краска (отдельный кадр на краску), комплектация, аксессуары, итог, ссылка на сборку */
(function () {
  var V = window.VALDERA, root = document.querySelector('[data-cfg]'); if (!root || !V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + n.toLocaleString('en-US'); };
  var stage = $('[data-stage]'), img1 = $('[data-cimg]'), cap = $('[data-ccap]'), vbox = $('[data-views]', stage), vw = null, view = 'side';
  var trimsBox = $('[data-trims]'), accsBox = $('[data-accs]'), list = $('[data-sumlist]'), totalEl = $('[data-total]'), barTotal = $('[data-bartotal]');
  var book = $('[data-book]'), book2 = $('[data-book2]'), msg = $('[data-msg]');
  var st = { m: V.MODELS[0].id, p: V.PAINTS[0].id, t: 'base', a: [] };
  var model = function () { return V.MODELS.filter(function (x) { return x.id === st.m; })[0]; };
  var paint = function () { return V.PAINTS.filter(function (x) { return x.id === st.p; })[0]; };
  var trim = function () { var m = model(); return m.trims.filter(function (x) { return x.id === st.t; })[0] || m.trims[0]; };
  var accFor = function () { return V.ACCESSORIES.filter(function (a) { return a.for.indexOf(st.m) > -1; }); };
  var incl = function (a) { return (a.included[st.m] || []).indexOf(st.t) > -1; };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  img1.removeAttribute('srcset');

  // параметры из адреса
  var q = new URLSearchParams(location.search);
  if (q.get('m') && V.MODELS.some(function (x) { return x.id === q.get('m'); })) st.m = q.get('m');
  if (q.get('p') && V.PAINTS.some(function (x) { return x.id === q.get('p'); })) st.p = q.get('p');
  if (q.get('t') && model().trims.some(function (x) { return x.id === q.get('t'); })) st.t = q.get('t');
  if (q.get('a')) st.a = q.get('a').split(',').filter(function (id) { return accFor().some(function (a) { return a.id === id && !incl(a); }); });

  // кадр меняется сразу: все кадры модели уже в кэше (Views.warm), без перехода
  function setImage() {
    var m = model(), p = paint();
    stage.style.setProperty('--pc', p.hex);
    cap.textContent = trim().name + ' · ' + p.name + ' · ' + Views.NAMES[view];
    img1.alt = m.name + ' in ' + p.name.toLowerCase() + ' satin, ' + Views.NAMES[view].toLowerCase() + ' view';
    Views.show(img1, m.key, p.id, view);
    $$('[data-view] img', vbox).forEach(function (t) { var v = t.parentNode.dataset.view; t.src = Views.url(m.key, p.id, v, '-t'); });
  }
  function renderTrims() {
    var m = model();
    trimsBox.innerHTML = m.trims.map(function (t) {
      return '<label class="opt"><input type="radio" name="trim" value="' + t.id + '"' + (t.id === st.t ? ' checked' : '') + '><span><strong>' + t.name + '</strong><em>' + (t.price ? '+' + money(t.price) : 'Base') + ' · ' + t.text + '</em></span></label>';
    }).join('');
  }
  function renderAccs() {
    accsBox.innerHTML = accFor().map(function (a) {
      var inc = incl(a), on = inc || st.a.indexOf(a.id) > -1;
      return '<label class="acc-row' + (inc ? ' inc' : '') + '"><input type="checkbox" name="acc" value="' + a.id + '"' + (on ? ' checked' : '') + (inc ? ' disabled' : '') + '><span>' + a.name + '</span><b>' + (inc ? 'Included' : '+' + money(a.price)) + '</b></label>';
    }).join('');
  }
  function total() {
    var m = model(), t = trim(), p = paint(), sum = m.price + t.price + p.price + V.FEES.destination;
    accFor().forEach(function (a) { if (!incl(a) && st.a.indexOf(a.id) > -1) sum += a.price; });
    return sum;
  }
  function renderSummary() {
    var m = model(), t = trim(), p = paint(), rows = [];
    rows.push([m.name + ' base', money(m.price)]);
    rows.push(['Trim: ' + t.name.replace(m.name, '').trim() || 'Base', t.price ? '+' + money(t.price) : 'Base']);
    rows.push([p.name + ' paint', p.price ? '+' + money(p.price) : 'Included']);
    accFor().forEach(function (a) { if (incl(a)) rows.push([a.name, 'Included']); else if (st.a.indexOf(a.id) > -1) rows.push([a.name, '+' + money(a.price)]); });
    rows.push(['Destination fee', money(V.FEES.destination)]);
    list.innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    var tt = money(total()); totalEl.textContent = tt; barTotal.textContent = tt;
  }
  function params() { var u = new URLSearchParams(); u.set('m', st.m); u.set('p', st.p); u.set('t', st.t); if (st.a.length) u.set('a', st.a.join(',')); return u; }
  function sync() {
    var u = params();
    try { history.replaceState(null, '', location.pathname + '?' + u.toString()); } catch (e) { }
    var href = 'test-ride.html?' + u.toString();
    book.setAttribute('href', href); book2.setAttribute('href', href);
    document.title = model().name + ' build ' + money(total()) + ' | Valdera Motorcycles';
  }
  function checkInputs() {
    $$('input[name=model]').forEach(function (i) { i.checked = i.value === st.m; });
    $$('input[name=paint]').forEach(function (i) { i.checked = i.value === st.p; });
  }
  function update() { setImage(); renderSummary(); sync(); }
  root.addEventListener('change', function (e) {
    var el = e.target;
    if (el.name === 'model') { st.m = el.value; Views.warm(model().key, st.p); st.t = 'base'; st.a = st.a.filter(function (id) { return accFor().some(function (a) { return a.id === id; }); }); renderTrims(); renderAccs(); }
    else if (el.name === 'paint') { st.p = el.value; }
    else if (el.name === 'trim') { st.t = el.value; st.a = st.a.filter(function (id) { return accFor().some(function (a) { return a.id === id && !incl(a); }); }); renderAccs(); }
    else if (el.name === 'acc') { var i = st.a.indexOf(el.value); if (el.checked && i < 0) st.a.push(el.value); if (!el.checked && i > -1) st.a.splice(i, 1); }
    update();
  });
  $('[data-copy]').addEventListener('click', function () {
    var url = location.origin + location.pathname + '?' + params().toString();
    function done(ok) { msg.textContent = ok ? 'Build link copied.' : 'Copy this link: ' + url; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
  $('[data-reset]').addEventListener('click', function () { st = { m: V.MODELS[0].id, p: V.PAINTS[0].id, t: 'base', a: [] }; view = 'side'; vw.pick('side'); checkInputs(); renderTrims(); renderAccs(); update(); msg.textContent = 'Build reset.'; });
  checkInputs(); renderTrims(); renderAccs();
  vw = bindViews(vbox, function (v) { view = v; setImage(); });
  viewSwipe(img1.parentNode, function (d) { var o = Views.ORDER, i = (o.indexOf(view) + d + o.length) % o.length; vw.pick(o[i]); });
  Views.allThumbs(); Views.warm(model().key, st.p);
  update();
})();
