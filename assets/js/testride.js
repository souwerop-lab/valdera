/* Тест-драйв: модель → шоурум → день и время → данные → подтверждение */
(function () {
  var V = window.VALDERA, root = document.querySelector('[data-tr]'); if (!root || !V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var form = $('[data-form]'), fsets = $$('fieldset[data-step]', form), steps = $$('.steps li', root);
  var next = $('[data-next]'), back = $('[data-back]'), submit = $('[data-submit]'), sdl = $('[data-sdl]'), done = $('[data-done]');
  var daysBox = $('[data-days]'), slotsBox = $('[data-slots]'), stockEl = $('[data-stock]'), buildNote = $('[data-build]');
  var cur = 1, sel = { day: null, slot: null };
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var model = function () { return V.MODELS.filter(function (m) { return m.id === form.elements.model.value; })[0]; };
  var showroom = function () { return V.SHOWROOMS.filter(function (s) { return s.id === form.elements.showroom.value; })[0]; };
  var paintById = function (id) { return V.PAINTS.filter(function (p) { return p.id === id; })[0]; };

  // предзаполнение из адреса
  var q = new URLSearchParams(location.search);
  if (q.get('m')) { var r = form.querySelector('input[name=model][value="' + q.get('m') + '"]'); if (r) r.checked = true; }
  if (q.get('showroom')) { var r2 = form.querySelector('input[name=showroom][value="' + q.get('showroom') + '"]'); if (r2) r2.checked = true; }
  if (q.get('m') && q.get('p')) {
    var bm = model(), bt = bm.trims.filter(function (t) { return t.id === q.get('t'); })[0] || bm.trims[0], bp = paintById(q.get('p'));
    var ex = (q.get('a') || '').split(',').filter(Boolean).map(function (id) { var a = V.ACCESSORIES.filter(function (x) { return x.id === id; })[0]; return a ? a.name : null; }).filter(Boolean);
    buildNote.hidden = false;
    buildNote.textContent = 'Your build: ' + bt.name + (bp ? ' in ' + bp.name : '') + (ex.length ? ' with ' + ex.join(', ') : '') + '. The showroom will bring the closest demo bike.';
  }

  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function days() {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
    while (out.length < 14) { if (d.getDay() !== 1) out.push(new Date(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  var DAYS = days();
  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function renderDays() {
    daysBox.innerHTML = DAYS.map(function (d, i) { var on = sel.day === key(d); return '<button type="button" class="day" role="radio" aria-checked="' + on + '" data-d="' + key(d) + '" aria-label="' + DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + '"><small>' + DOW[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + MON[d.getMonth()] + '</small></button>'; }).join('');
  }
  function hr(t) { var m = /(\d+)\s*(am|pm)/.exec(t); var h = +m[1] % 12 + (m[2] === 'pm' ? 12 : 0); return h; }
  function slotTimes(d) {
    var s = showroom(), row = s.hours[d.getDay() === 0 ? 1 : 0][1].split(/\s*[–-]\s*/), o = hr(row[0]), c = hr(row[1]), out = [];
    for (var h = o; h + 0.5 <= c - 0.5 + 0.001; h += 1.5) out.push(h);
    return out;
  }
  function fmt(h) { var hh = Math.floor(h), mm = h % 1 ? '30' : '00', ap = hh >= 12 ? 'pm' : 'am'; return (hh > 12 ? hh - 12 : hh) + ':' + mm + ' ' + ap; }
  function renderSlots() {
    var d = DAYS.filter(function (x) { return key(x) === sel.day; })[0];
    if (!d) { slotsBox.innerHTML = '<p class="stock">Pick a day to see times.</p>'; return; }
    var sr = showroom().id;
    slotsBox.innerHTML = slotTimes(d).map(function (h) {
      var label = fmt(h), taken = hash(sr + key(d) + label) % 4 === 0, on = sel.slot === label;
      return '<button type="button" class="slot" role="radio" aria-checked="' + on + '" data-s="' + label + '"' + (taken ? ' disabled aria-label="' + label + ', booked"' : '') + '>' + label + '</button>';
    }).join('');
    if (sel.slot && !$('.slot[data-s="' + sel.slot + '"]:not([disabled])', slotsBox)) sel.slot = null;
  }
  function stock() {
    var m = model(), s = showroom();
    stockEl.textContent = s.stock.indexOf(m.id) > -1 ? m.name + ' is on the floor at ' + s.name + '.' : m.name + ' is not on the floor in ' + s.city + '. The adviser will bring one from another showroom, which can add a day.';
  }
  function fullDate() { var d = DAYS.filter(function (x) { return key(x) === sel.day; })[0]; return d ? DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate() : ''; }
  function summary() {
    var rows = [['Bike', model().name], ['Showroom', showroom().city]];
    if (sel.day) rows.push(['When', fullDate() + (sel.slot ? ', ' + sel.slot : '')]);
    var n = form.elements.name.value.trim(); if (n) rows.push(['Rider', n]);
    sdl.innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
  }
  function show(n, focus) {
    cur = n;
    fsets.forEach(function (f) { f.classList.toggle('cur', +f.dataset.step === n); });
    steps.forEach(function (s) { var i = +s.dataset.s; s.classList.toggle('on', i === n); s.classList.toggle('ok', i < n); if (i === n) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    back.hidden = n === 1; next.hidden = n === 4; submit.hidden = n !== 4;
    summary();
    if (focus) { var f = fsets[n - 1]; f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: false }); }
  }
  function slotErr(m) { var e = $('[data-err="slot"]', form); e.textContent = m || ''; e.hidden = !m; }

  daysBox.addEventListener('click', function (e) { var b = e.target.closest('.day'); if (!b) return; sel.day = b.dataset.d; sel.slot = null; slotErr(''); renderDays(); renderSlots(); summary(); });
  slotsBox.addEventListener('click', function (e) { var b = e.target.closest('.slot'); if (!b || b.disabled) return; sel.slot = b.dataset.s; slotErr(''); renderSlots(); summary(); });
  form.addEventListener('change', function (e) { if (e.target.name === 'model' || e.target.name === 'showroom') { stock(); renderSlots(); } summary(); });
  var names = ['name', 'email', 'phone', 'licence', 'terms']; Valid.attach(form, names);
  next.addEventListener('click', function () {
    if (cur === 3) { if (!sel.day) { slotErr('Pick a day.'); return; } if (!sel.slot) { slotErr('Pick a time. Crossed-out times are taken.'); return; } }
    show(cur + 1, true);
  });
  back.addEventListener('click', function () { show(cur - 1, true); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!Valid.all(form, names)) return;
    var ref = 'VAL-' + (hash(form.elements.email.value + sel.day + sel.slot) % 90000 + 10000);
    $('[data-ref]', done).textContent = ref;
    $('[data-donetext]', done).textContent = form.elements.name.value.trim().split(/\s+/)[0] + ', your ' + model().name + ' test ride at ' + showroom().name + ' is requested for ' + fullDate() + ' at ' + sel.slot + '. The showroom adviser confirms by email to ' + form.elements.email.value.trim() + ' within one working day. Address: ' + showroom().addr + ', ' + showroom().zip + '. Bring your licence and photo ID. To move or cancel, reply to that email or call ' + showroom().phone + ' at least 24 hours before. This is a demo: nothing was sent.';
    form.hidden = true; $('.steps', root).hidden = true; done.hidden = false; done.focus();
    var s = $('[data-summary]', root); if (s) s.hidden = false; summary();
  });
  $('[data-edit]', done).addEventListener('click', function () { done.hidden = true; form.hidden = false; $('.steps', root).hidden = false; show(4, true); });
  renderDays(); stock(); renderSlots(); show(1, false);
})();
