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

/* Puzzle Hub: browser access guard. Server-side grading must still enforce auth. */
(function () {
  'use strict';
  const HOME = '../index.html';
  const URL = 'https://gxhqaeybkjplooscyuat.supabase.co';
  const KEY = 'sb_publishable_etaGzcWAjNqkKDM5XB8hsQ_UBnDmwA5';
  let finished = false;
  // If the homepage flagged "window closed" moments ago, this was really a move to a puzzle: cancel it.
  try {
    const at = Number(window.localStorage.getItem('puzzlehub_closed_v1'));
    if (at && Date.now() - at < 10000) window.localStorage.removeItem('puzzlehub_closed_v1');
  } catch (_) {}
  function deny() {
    if (finished) return;
    finished = true;
    window.location.replace(HOME);
  }
  async function verify() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') return deny();
    try {
      const client =
        window.__puzzleHubSupabaseClient ||
        window.supabase.createClient(URL, KEY, {
          auth: { storage: window.sessionStorage, persistSession: true, detectSessionInUrl: false }
        });
      window.__puzzleHubSupabaseClient = client;
      const sessionResult = await client.auth.getSession();
      if (sessionResult.error || !sessionResult.data?.session?.access_token) return deny();
      const result = await client.auth.getUser();
      if (result.error || !result.data?.user) return deny();
      finished = true;
      document.documentElement.classList.add('auth-verified');
    } catch (err) {
      console.warn('Puzzle access verification failed:', err);
      deny();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', verify, { once: true });
  else verify();
})();