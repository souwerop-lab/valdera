(function () {
  var root = document.querySelector('[data-compare]'); if (!root) return;
  var sels = [].slice.call(root.querySelectorAll('select[data-col]')), diff = root.querySelector('[data-diff]');
  var table = root.querySelector('table');
  var ids = [].slice.call(table.querySelectorAll('thead th[data-m]')).map(function (t) { return t.dataset.m; });
  var num = function (s) { var m = (s.match(/[\d.,]+/) || ['0'])[0].replace(/,/g, ''); return parseFloat(m); };
  // для строк, где «лучше» = меньше
  var lowerBetter = { '0–60 mph': 1, 'Wet weight': 1, 'Price from': 1, 'Seat height': 0 };
  var higherBetter = { 'Power': 1, 'Torque': 1, 'Top speed': 1, 'Range': 1 };
  function update() {
    var chosen = sels.map(function (s) { return s.value; }).filter(Boolean);
    var uniq = chosen.filter(function (v, i) { return chosen.indexOf(v) === i; });
    ids.forEach(function (id) { [].slice.call(table.querySelectorAll('[data-m="' + id + '"]')).forEach(function (c) { c.hidden = uniq.indexOf(id) < 0; }); });
    var order = uniq.slice();
    [].slice.call(table.querySelectorAll('tr')).forEach(function (tr) {
      var cells = order.map(function (id) { return tr.querySelector('[data-m="' + id + '"]'); }).filter(Boolean);
      cells.forEach(function (c) { tr.appendChild(c); });
      if (!tr.parentNode || tr.parentNode.tagName === 'THEAD') return;
      var label = ((tr.querySelector('th') || {}).textContent || '').replace(/[\u2060\u200b]/g, '').replace(/[\u00a0\u202f]/g, ' ').trim();
      var vals = cells.map(function (c) { return c.textContent.trim(); });
      var same = vals.length < 2 || vals.every(function (v) { return v === vals[0]; });
      cells.forEach(function (c) { c.classList.remove('best', 'diff'); if (!same) c.classList.add('diff'); });
      if (!same && (lowerBetter[label] || higherBetter[label])) {
        var ns = vals.map(num), best = lowerBetter[label] ? Math.min.apply(null, ns) : Math.max.apply(null, ns);
        cells.forEach(function (c, i) { if (ns[i] === best) c.classList.add('best'); });
      }
      tr.hidden = !!(diff.checked && same);
    });
    var note = document.querySelector('[data-cmpnote]');
    if (!note) { note = document.createElement('p'); note.className = 'fine'; note.setAttribute('data-cmpnote', ''); note.setAttribute('role', 'status'); table.parentNode.insertBefore(note, table.nextSibling); }
    note.textContent = uniq.length < 2 ? 'Pick a second bike to compare.' : (chosen.length !== uniq.length ? 'Each bike can only be in one column.' : '');
    var head = table.querySelector('thead tr');
    order.forEach(function (id) { var th = head.querySelector('[data-m="' + id + '"]'); if (th) head.appendChild(th); });
  }
  sels.forEach(function (s) { s.addEventListener('change', update); });
  diff.addEventListener('change', update);
  update();
})();
