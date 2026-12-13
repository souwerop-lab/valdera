(function () {
  var chips = [].slice.call(document.querySelectorAll('.chip')), cards = [].slice.call(document.querySelectorAll('.mc')), empty = document.querySelector('.empty');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { var on = x === c; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var f = c.dataset.f, n = 0;
      cards.forEach(function (card) { var show = f === 'all' || card.dataset.kind === f; card.hidden = !show; if (show) n++; });
      empty.hidden = n > 0;
    });
  });
})();
