// Una lingua alla volta: italiano o inglese secondo il browser, oppure la scelta fatta con IT/EN
// (ricordata sul dispositivo). Senza JavaScript restano visibili tutte e due.
(function () {
  'use strict';
  var stored = null;
  try { stored = localStorage.getItem('duelati.lingua'); } catch (e) {}
  var asked = new URLSearchParams(location.search).get('lang') || (location.hash === '#en' ? 'en' : null);
  var guess = (navigator.language || 'it').toLowerCase().indexOf('it') === 0 ? 'it' : 'en';
  function apply(lang) {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-lang]').forEach(function (el) { el.hidden = el.getAttribute('data-lang') !== lang; });
    document.querySelectorAll('.lang a').forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('data-set') === lang)); });
  }
  apply(asked || stored || guess);
  document.querySelectorAll('.lang a').forEach(function (a) {
    a.addEventListener('click', function (event) {
      event.preventDefault();
      var lang = a.getAttribute('data-set');
      try { localStorage.setItem('duelati.lingua', lang); } catch (e) {}
      apply(lang);
    });
  });
})();
