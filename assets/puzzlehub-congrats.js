(function () {
  const SOUND_PREF_KEY = 'puzzlehub_congrats_sound_v1';

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function isSoundEnabled() {
    try {
      const v = localStorage.getItem(SOUND_PREF_KEY);
      return v === null ? true : v === '1';
    } catch (_) {
      return true;
    }
  }

  function setSoundEnabled(enabled) {
    try { localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0'); } catch (_) {}
  }

  function playVictoryFanfare() {
    if (!isSoundEnabled()) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
        const t = now + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.58);
      });

      // Soft shimmer chord at the end
      [523.25, 783.99, 1046.5].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + 0.34;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.05, t + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 1.15);
      });

      setTimeout(() => ctx.close().catch(() => {}), 1800);
    } catch (_) {}
  }

  function launchConfetti(canvas) {
    if (!canvas || prefersReducedMotion()) return () => {};
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    }
    resize();

    const colors = ['#7bc11b', '#fde047', '#38bdf8', '#f472b6', '#ffffff'];
    const particles = Array.from({ length: 85 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.38,
      vx: (Math.random() - 0.5) * 9 * dpr,
      vy: (-4 - Math.random() * 7) * dpr,
      size: (5 + Math.random() * 6) * dpr,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));

    let rafId = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particles) {
        if (p.life <= 0) continue;
        alive++;
        p.vy += 0.22 * dpr;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life -= 0.011;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      }
      if (alive > 0) rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }

  function animateCount(el, target, suffix = '') {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = `${target}${suffix}`;
      return;
    }
    const start = performance.now();
    const duration = 700;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function injectStyles() {
    if (document.getElementById('puzzlehub-congrats-fx-style')) return;
    const style = document.createElement('style');
    style.id = 'puzzlehub-congrats-fx-style';
    style.textContent = `
      .ph-congrats-backdrop {
        position: fixed; inset: 0; z-index: 9999;
        display: grid; place-items: center; padding: 1.25rem;
        background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(6px);
        animation: phFadeIn 220ms ease-out;
      }
      .ph-congrats-canvas {
        position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none;
      }
      .ph-congrats-card {
        position: relative; width: min(460px, 100%);
        background: linear-gradient(160deg, #1e323c 0%, #132229 100%);
        color: #f8fafc; border: 1px solid rgba(185, 210, 220, 0.45);
        border-radius: 16px; padding: 2rem 1.75rem; text-align: center;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(123, 193, 27, 0.25);
        animation: phPopIn 420ms cubic-bezier(0.22, 1.35, 0.36, 1);
        overflow: hidden;
      }
      .ph-congrats-card::before {
        content: ""; position: absolute; inset: -40% -20%; pointer-events: none;
        background: radial-gradient(circle, rgba(123, 193, 27, 0.28), transparent 60%);
        animation: phPulse 2.4s ease-in-out infinite;
      }
      .ph-congrats-badge {
        position: relative; width: 68px; height: 68px; margin: 0 auto 1rem;
        border-radius: 999px; display: grid; place-items: center; font-size: 2rem;
        background: rgba(123, 193, 27, 0.18); border: 2px solid #7bc11b;
        box-shadow: 0 0 28px rgba(123, 193, 27, 0.55);
      }
      .ph-congrats-title { position: relative; font-size: 1.75rem; font-weight: 800; margin-bottom: 0.35rem; }
      .ph-congrats-score { position: relative; font-size: 1.15rem; font-weight: 700; color: #fde047; margin-bottom: 1.25rem; }
      .ph-congrats-actions { position: relative; display: flex; gap: 0.65rem; justify-content: center; flex-wrap: wrap; }
      .ph-btn {
        border: 0; border-radius: 8px; padding: 0.7rem 1.15rem; font-weight: 700; cursor: pointer;
        text-decoration: none; font-size: 0.95rem;
      }
      .ph-btn-primary { background: #7bc11b; color: #0f172a; }
      .ph-btn-ghost { background: rgba(255,255,255,0.12); color: #f8fafc; border: 1px solid rgba(255,255,255,0.22); }
      @keyframes phFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes phPopIn {
        0% { opacity: 0; transform: scale(0.72) translateY(18px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes phPulse {
        0%, 100% { transform: scale(0.92); opacity: 0.7; }
        50% { transform: scale(1.08); opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .ph-congrats-backdrop, .ph-congrats-card, .ph-congrats-card::before { animation: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  window.showPuzzleCongrats = function showPuzzleCongrats(opts = {}) {
    injectStyles();
    const earned = Number(opts.earnedPoints) || 0;
    const maxPts = Number(opts.maxPoints) || 40;
    const homeHref = opts.homeHref || '../index.html';

    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'ph-congrats-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      const canvas = document.createElement('canvas');
      canvas.className = 'ph-congrats-canvas';

      const card = document.createElement('div');
      card.className = 'ph-congrats-card';

      const soundOn = isSoundEnabled();
      card.innerHTML = `
        <div class="ph-congrats-badge" aria-hidden="true">&#127942;</div>
        <h2 class="ph-congrats-title">Puzzle Cleared!</h2>
        <p class="ph-congrats-score"><span id="ph-score-num">0</span> / ${maxPts} pts</p>
        <p class="ph-congrats-hints" id="ph-hints-used" style="position:relative;margin:-0.75rem 0 1.25rem" hidden></p>
        <div class="ph-congrats-actions">
          <a class="ph-btn ph-btn-primary" href="${homeHref}">Back to Hub</a>
          <button type="button" class="ph-btn ph-btn-ghost" id="ph-replay-btn">Replay FX</button>
          <button type="button" class="ph-btn ph-btn-ghost" id="ph-sound-btn">${soundOn ? 'Sound: On' : 'Sound: Off'}</button>
          <button type="button" class="ph-btn ph-btn-ghost" id="ph-close-btn">Stay</button>
        </div>
      `;

      backdrop.append(canvas, card);
      document.body.appendChild(backdrop);

      // Shown only for puzzles that offer hints; revealed hints come back with their text.
      if (opts.supabaseClient && opts.puzzleId) {
        Promise.resolve(opts.supabaseClient.rpc('get_hints', { p_puzzle: opts.puzzleId })).then(({ data }) => {
          if (!data || !data.length) return;
          const line = card.querySelector('#ph-hints-used');
          line.textContent = 'Hints used: ' + data.filter((h) => h.hint_text !== null).length;
          line.hidden = false;
        }).catch((err) => console.warn('Could not load hint count:', err));
      }

      let stopConfetti = launchConfetti(canvas);
      playVictoryFanfare();
      animateCount(card.querySelector('#ph-score-num'), earned);

      function cleanup() {
        stopConfetti();
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        resolve();
      }

      function onKey(e) {
        if (e.key === 'Escape') cleanup();
      }

      card.querySelector('#ph-replay-btn').addEventListener('click', () => {
        stopConfetti();
        stopConfetti = launchConfetti(canvas);
        playVictoryFanfare();
        animateCount(card.querySelector('#ph-score-num'), earned);
      });

      const soundBtn = card.querySelector('#ph-sound-btn');
      soundBtn.addEventListener('click', () => {
        const next = !isSoundEnabled();
        setSoundEnabled(next);
        soundBtn.textContent = next ? 'Sound: On' : 'Sound: Off';
        if (next) playVictoryFanfare();
      });

      card.querySelector('#ph-close-btn').addEventListener('click', cleanup);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cleanup();
      });
      document.addEventListener('keydown', onKey);
      card.querySelector('.ph-btn-primary').focus();
    });
  };
})();