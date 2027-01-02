/* Puzzle Hub: log out a tab that comes back after being away from the site (e.g. a reopened closed tab). */
(function () {
  'use strict';
  var LEFT = 'puzzlehub_left_v1';
  var EXPIRED = 'puzzlehub_expired_v1';
  var LIMIT = 3000; // milliseconds away from the site before the login is dropped
  function stamp() {
    try { window.sessionStorage.setItem(LEFT, String(Date.now())); } catch (_) {}
  }
  function expire() {
    try {
      var at = Number(window.sessionStorage.getItem(LEFT) || 0);
      if (!at || Date.now() - at <= LIMIT) return false;
      var keys = Object.keys(window.sessionStorage).filter(function (k) { return k.indexOf('sb-') === 0; });
      keys.forEach(function (k) { window.sessionStorage.removeItem(k); });
      if (keys.length) window.sessionStorage.setItem(EXPIRED, '1');
      return keys.length > 0;
    } catch (_) { return false; }
  }
  var nav = window.performance && window.performance.getEntriesByType('navigation')[0];
  if (!nav || nav.type !== 'reload') expire();
  stamp();
  window.addEventListener('pagehide', stamp);
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && expire()) window.location.reload();
    else stamp();
  });
  window.setInterval(stamp, 1000); // covers a crash or a close where pagehide never runs
})();
