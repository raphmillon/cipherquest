/* Puzzle Hub: browser access guard. Server-side grading must still enforce auth. */
(function () {
  'use strict';
  const HOME = '../index.html';
  const URL = 'https://gxhqaeybkjplooscyuat.supabase.co';
  const KEY = 'sb_publishable_etaGzcWAjNqkKDM5XB8hsQ_UBnDmwA5';
  let finished = false;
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