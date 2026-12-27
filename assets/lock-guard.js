/* Cipher Quest puzzle lock.
   Add to a puzzle page AFTER supabase.js, auth-guard.js and game-config.js:
   <script src="../assets/lock-guard.js"></script>                          */
(function () {
  'use strict';

  /* Read the single source of truth from game-config.js. */
  var UNLOCK_RULES = window.CipherQuestConfig && window.CipherQuestConfig.unlockRules;
  if (!UNLOCK_RULES) {
    document.documentElement.classList.add('lock-pending');
    var failStyle = document.createElement('style');
    failStyle.textContent = 'html.lock-pending #puzzle-app{display:none!important}';
    document.head.appendChild(failStyle);
    console.error('lock-guard: unlocking rules unavailable; access denied.');
    return;
  }
  var SUPABASE_URL = 'https://gxhqaeybkjplooscyuat.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_etaGzcWAjNqkKDM5XB8hsQ_UBnDmwA5';
  var DEFAULT_MAX_POINTS = 40;

  /* Find this page in game-config.js by its file name (with or without ".html"). */
  function pageName(path) {
    var last = String(path || '').split('/').pop();
    try { last = decodeURIComponent(last); } catch (_) {}
    return last.replace(/\.html?$/i, '').toLowerCase();
  }
  var puzzles = (window.CipherQuestConfig && window.CipherQuestConfig.puzzles) || [];
  var here = pageName(location.pathname);
  var row = puzzles.filter(function (p) { return pageName(p[2]) === here; })[0];
  if (!row) { console.warn('lock-guard: this page is not listed in game-config.js, so it is not locked.'); return; }

  var id = row[0];
  var rule = UNLOCK_RULES[row[6] || 'easy'];
  /* An easy puzzle (no rule) is locked only while it is for sale in the shop and not bought. */

  /* Keep the puzzle hidden until we know it is open. */
  var root = document.documentElement;
  root.classList.add('lock-pending');
  var style = document.createElement('style');
  style.textContent =
    'html.lock-pending #puzzle-app{display:none!important}' +
    '#lock-screen{max-width:420px;margin:4rem auto;padding:2.5rem 1.5rem;border-radius:12px;text-align:center;' +
    'background:radial-gradient(circle at 50% 35%,#2c434f,#0b1318);color:#f0f9ff;font-family:system-ui,sans-serif}' +
    '#lock-screen .q{font-size:5rem;font-weight:800;line-height:1;opacity:.85}' +
    '#lock-screen h1{font-size:1.25rem;margin:.75rem 0 .5rem;color:#fff}' +
    '#lock-screen p{margin:0 0 1.25rem;color:#cbd5e1}' +
    '#lock-screen a{display:inline-block;margin:0 .25rem;padding:.55rem 1rem;border-radius:6px;background:#fff;color:#00586F;font-weight:600;text-decoration:none}';
  document.head.appendChild(style);

  function whenBodyReady(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function showScreen(heading, text, canRetry) {
    whenBodyReady(function () {
      var box = document.getElementById('lock-screen');
      if (!box) { box = document.createElement('div'); box.id = 'lock-screen'; document.body.prepend(box); }
      box.textContent = '';
      function add(tag, cls, content) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        el.textContent = content;
        box.appendChild(el);
        return el;
      }
      add('div', 'q', '?').setAttribute('aria-hidden', 'true');
      add('h1', '', heading);
      add('p', '', text);
      add('a', '', 'Back to homepage').href = '../index.html';
      if (canRetry) add('a', '', 'Try again').href = location.href;
    });
  }

  function open() {
    root.classList.remove('lock-pending');
    var box = document.getElementById('lock-screen');
    if (box) box.remove();
  }

  function reasonFor(solved, hardSolved) {
    var more = Math.max(0, rule.solved - solved);
    var needHard = Math.max(0, (rule.hard || 0) - hardSolved);
    var parts = [];
    if (more) parts.push(more + ' more puzzle' + (more === 1 ? '' : 's'));
    if (needHard) parts.push((more ? 'including ' : '') + needHard + ' Hard puzzle' + (needHard === 1 ? '' : 's'));
    return parts.length ? 'Solve ' + parts.join(', ') + ' to unlock.' : '';
  }

  async function check() {
    var client = window.__puzzleHubSupabaseClient;
    if (!client) {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY,
        { auth: { storage: window.sessionStorage, persistSession: true, detectSessionInUrl: false } });
      window.__puzzleHubSupabaseClient = client;
    }
    var session = await client.auth.getSession();
    if (session.error) throw session.error;
    var user = session.data && session.data.session && session.data.session.user;
    if (!user) return showScreen('Please sign in', 'Sign in on the homepage to play this puzzle.');

    var results = await Promise.all([
      client.from('puzzle_scores').select('puzzle_id,points').eq('user_id', user.id),
      client.from('puzzle_unlocks').select('puzzle_id').eq('user_id', user.id),
      client.from('puzzle_unlock_offers').select('puzzle_id,price')
    ]);
    var scores = results[0], bought = results[1];
    if (scores.error) throw scores.error;
    if (bought.error) throw bought.error;

    var points = {};
    (scores.data || []).forEach(function (s) { points[s.puzzle_id] = Number(s.points) || 0; });

    /* Already started, or bought in the shop: always open. */
    if (points[id] > 0) return open();
    if ((bought.data || []).some(function (b) { return b.puzzle_id === id; })) return open();

    if (!rule) {
      var offers = results[2];
      if (offers.error) throw offers.error;
      var offer = (offers.data || []).filter(function (o) { return o.puzzle_id === id; })[0];
      return offer ? showScreen('This puzzle is locked', 'Buy it in the shop for ' + offer.price + ' coins to unlock.') : open();
    }

    var solved = 0, hardSolved = 0;
    puzzles.forEach(function (p) {
      var max = Number(p[5]) > 0 ? Number(p[5]) : DEFAULT_MAX_POINTS;
      if ((points[p[0]] || 0) >= max) { solved++; if (p[6] === 'hard') hardSolved++; }
    });
    var reason = reasonFor(solved, hardSolved);
    if (reason) showScreen('This puzzle is locked', reason);
    else open();
  }

  var timer;
  Promise.race([
    check(),
    new Promise(function (_, reject) { timer = setTimeout(function () { reject(new Error('timed out')); }, 15000); })
  ]).catch(function (err) {
    console.warn('lock-guard:', err);
    showScreen('Could not check this puzzle', 'Check your connection and try again.', true);
  }).finally(function () { clearTimeout(timer); });

  /* Re-check if the browser restores a locked page with the Back button. */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && root.classList.contains('lock-pending')) location.reload();
  });
})();
