// Hero de primeira visita — Emilia Decorações
// Aparece só na primeira vez (localStorage). Para rever: botão
// "Ver hero de novo" nas Opções ou abrir com ?hero=1 na URL.
(function () {
  var KEY = 'emilia-hero-vista';
  var hero = document.getElementById('emilia-hero');
  if (!hero) return;

  var force = /[?&]hero=1\b/.test(location.search);
  // Ctrl+F5 / recarregar a página também mostra a hero de novo
  try {
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload') force = true;
  } catch (e) { /* ignora */ }
  var seen = false;
  try { seen = localStorage.getItem(KEY) === '1'; } catch (e) { /* sem storage, mostra */ }

  function open() {
    hero.classList.remove('hero-hidden', 'hero-leaving');
    // reinicia as animações de entrada
    hero.querySelectorAll('.hero-copy p, .hero-cta, .hero-logo, .hero-scene').forEach(function (el) {
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    });
    var cta = document.getElementById('hero-cta');
    if (cta) cta.focus({ preventScroll: true });
  }

  function close() {
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignora */ }
    hero.classList.add('hero-leaving');
    setTimeout(function () { hero.classList.add('hero-hidden'); }, 720);
  }

  var cta = document.getElementById('hero-cta');
  if (cta) cta.addEventListener('click', close);

  var again = document.getElementById('btn-hero-again');
  if (again) again.addEventListener('click', open);

  if (force || !seen) open();
  else hero.classList.add('hero-hidden');
})();
