(function () {
  'use strict';

  const SUPABASE_URL = 'https://gxhqaeybkjplooscyuat.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_etaGzcWAjNqkKDM5XB8hsQ_UBnDmwA5';
  const ENDPOINT = `${SUPABASE_URL}/functions/v1/grade-puzzle`;
  const HUB_SCORES_KEY = 'puzzlehub_scores_v1';

  function isLocalDev() {
    return ['localhost', '127.0.0.1', ''].includes(window.location.hostname);
  }

  function normalize(v) {
    return String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function getAuthToken(fallbackKey) {
    try {
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const parsed = JSON.parse(sessionStorage.getItem(k) || 'null');
          if (parsed?.access_token) return parsed.access_token;
        }
      }
    } catch (_) {}
    return fallbackKey;
  }

  function localDevGrade(puzzleId, itemKey, guess, fallbackPoints) {
    const devMap = window.DEV_PUZZLE_ANSWERS?.[puzzleId]?.[itemKey];
    if (!devMap) return null;
    const rawList = Array.isArray(devMap.answers)
      ? devMap.answers
      : Array.isArray(devMap.accepted)
        ? devMap.accepted
        : [];
    const accepted = rawList.map(normalize);
    const correct = accepted.includes(normalize(guess));
    const points = correct ? (Number(devMap.points ?? fallbackPoints) || 0) : 0;
    return { correct, points, source: 'dev-local' };
  }

  function saveHubScore(id, perQuestion, max) {
    try {
      const all = JSON.parse(localStorage.getItem(HUB_SCORES_KEY) || '{}');
      const prev = (all[id] && all[id].q) || {};
      const merged = {};
      let sum = 0;
      Object.keys(perQuestion || {}).forEach((k) => {
        merged[k] = Math.max(Number(prev[k]) || 0, Number(perQuestion[k]) || 0);
        sum += merged[k];
      });
      all[id] = { q: merged, points: sum, max: Number(max) || 0 };
      localStorage.setItem(HUB_SCORES_KEY, JSON.stringify(all));
    } catch (_) {}
  }

  function showSignInNotice() {
    if (document.getElementById('ph-signin-notice')) return;
    const d = document.createElement('div');
    d.id = 'ph-signin-notice';
    d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;left:50%;bottom:1rem;transform:translateX(-50%);max-width:90vw;background:#991b1b;color:#fff;padding:.7rem 1.1rem;border-radius:8px;font:600 .9rem system-ui,sans-serif;z-index:9999;box-shadow:0 4px 12px #0004';
    d.textContent = 'Please sign in on the homepage to check answers (your session may have expired).';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 8000);
  }

  async function check({
    puzzleId,
    itemKey,
    guess,
    answer,
    practice = false,
    checkOnly = false,
    fallbackPoints = 0,
    endpoint = ENDPOINT,
    anonKey = SUPABASE_ANON_KEY,
  }) {
    const resolvedGuess = guess !== undefined ? guess : answer;
    const token = getAuthToken(anonKey);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          puzzleId,
          itemKey,
          guess: resolvedGuess,
          practice: Boolean(practice),
          checkOnly: Boolean(checkOnly),
        }),
      });
      if (res.status === 401) { showSignInNotice(); throw new Error('Sign in required'); }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (isLocalDev()) {
        const local = localDevGrade(puzzleId, itemKey, resolvedGuess, fallbackPoints);
        if (local) return local;
      }
      throw err;
    }
  }

  window.PuzzleGrader = {
    check,
    grade(puzzleId, itemKey, guess, fallbackPoints = 0, practice = false, checkOnly = false) {
      return check({ puzzleId, itemKey, guess, fallbackPoints, practice, checkOnly });
    },
    saveHubScore,
  };
})();