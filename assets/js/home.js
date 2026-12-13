/* Главная: после первого экрана показываем липкую шапку с меню */
(function () {
  var hero = document.querySelector('.hero'), bar = document.querySelector('.nav-late');
  if (!hero || !bar || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (en) { bar.classList.toggle('show', !en[0].isIntersecting); }).observe(hero);
})();
