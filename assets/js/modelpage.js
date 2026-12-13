/* Страница модели: свой блок у каждой модели (краска — в site.js) */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var modes = $('[data-modes]');
  if (modes) {
    var info = {
      road: ['Full power, linear throttle and standard traction control. The mode most owners ride in.', 'Linear', 'Level 2'],
      rain: ['Peak power held to 90 hp, a softer first part of the throttle and stronger traction control for wet roads.', 'Soft', 'Level 4'],
      learner: ['Peak power limited to 70 hp. Set by the showroom for riders stepping up to a bigger bike, and reversible.', 'Soft', 'Level 4']
    };
    var tabs = [].slice.call(modes.querySelectorAll('[role=tab]'));
    var pick = function (t) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      var k = t.id.replace('mt-', ''), d = info[k];
      $('[data-mhp]', modes).textContent = t.dataset.hp; $('[data-bar]', modes).style.width = t.dataset.w + '%';
      $('[data-mdesc]', modes).textContent = d[0]; $('[data-mthr]', modes).textContent = d[1]; $('[data-mtc]', modes).textContent = d[2];
      $('#mp-road').setAttribute('aria-labelledby', t.id);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (n === null) return; n = (n + tabs.length) % tabs.length; tabs[n].focus(); pick(tabs[n]); e.preventDefault();
      });
    });
  }
  var rg = $('[data-range]');
  if (rg) {
    var sl = $('#rs'), out = $('[data-rmi]', rg), rv = $('[data-rv]', rg), rvl = $('[data-rvl]', rg);
    var calc = function () {
      var v = +sl.value, k = +rg.querySelector('input[name=bat]:checked').value;
      var mi = Math.round((190 - 1.45 * v) * k);
      out.textContent = mi; rv.textContent = v; rvl.textContent = v + ' mph';
    };
    sl.addEventListener('input', calc); [].forEach.call(rg.querySelectorAll('input[name=bat]'), function (r) { r.addEventListener('change', calc); });
    calc();
  }
})();
