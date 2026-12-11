// Rinvio al nuovo indirizzo, con query e frammento (il codice del tavolo, la lingua).
(function () {
  var path = location.pathname;
  if (path.indexOf('/duelati-site') === 0) path = path.slice(13);
  if (!path) path = '/';
  location.replace('https://duelati.app' + path + location.search + location.hash);
})();
