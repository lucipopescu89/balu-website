/* AtelierBalu – prețurile din Shop.
   Prețurile sunt în lei, pentru dimensiunile din fotografii.
   Pentru „Preț la cerere”, se scrie 0 în loc de preț.
   Fiecare preț apare automat pe pagina Shop, pe pagina piesei și în mesajul de rezervare. */
(function () {
  'use strict';

  var PRETURI = {
    'masa-frasin': 10900,   /* Masă din frasin cu îmbinări aparente */
    'birou-frasin': 11900,  /* Birou din frasin cu sertare suspendate */
    'masa-rotunda': 6400    /* Masă rotundă joasă cu picior central */
  };

  /* Cursul folosit pentru echivalentul orientativ în euro (lei pentru 1 euro) */
  var CURS_EURO = 5.35;

  function puncte(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  document.querySelectorAll('[data-price]').forEach(function (el) {
    var pret = PRETURI[el.getAttribute('data-price')];
    if (!pret) return; /* rămâne „Preț la cerere” */
    el.textContent = puncte(pret) + ' lei';
    var eur = el.parentNode.querySelector('[data-price-eur]');
    if (eur && CURS_EURO) {
      eur.textContent = '≈ ' + puncte(Math.round(pret / CURS_EURO / 10) * 10) + ' €';
      eur.hidden = false;
    }
  });
})();
