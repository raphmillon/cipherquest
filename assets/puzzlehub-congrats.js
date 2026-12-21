(function () {
  'use strict';

  const TOTAL_PUZZLES = 26;
  const DEFAULT_MAX_POINTS = 40;
  const DEFAULT_TOTAL_MAX = TOTAL_PUZZLES * DEFAULT_MAX_POINTS;
  const JUST_COMPLETED_KEY = 'puzzlehub_just_completed_v1';

  async function fetchSupabaseTotals(supabaseClient, userId, puzzleMaxMap) {
    const { data, error } = await supabaseClient
      .from('puzzle_scores')
      .select('puzzle_id, points')
      .eq('user_id', userId);

    if (error) throw error;

    let totalPoints = 0;
    let completedCount = 0;

    for (const row of data || []) {
      const cap = Number(puzzleMaxMap?.[row.puzzle_id]) > 0
        ? Number(puzzleMaxMap[row.puzzle_id])
        : DEFAULT_MAX_POINTS;
      const pts = Math.max(0, Math.min(cap, Number(row.points) || 0));
      totalPoints += pts;
      if (pts >= cap) completedCount += 1;
    }

    return { totalPoints, completedCount };
  }

  window.showPuzzleCongrats = async function showPuzzleCongrats(opts) {
    const {
      supabaseClient,
      userId,
      puzzleId,
      earnedPoints = 40,
      maxPoints = 40,
      puzzleMaxMap = null,
      totalMax = DEFAULT_TOTAL_MAX,
      homeHref = '../index.html'
    } = opts || {};

    if (earnedPoints < maxPoints) return;

    let totalPoints = earnedPoints;
    let completedCount = 1;

    if (supabaseClient && userId) {
      const totals = await fetchSupabaseTotals(supabaseClient, userId, puzzleMaxMap);
      totalPoints = totals.totalPoints;
      completedCount = totals.completedCount;
    }

    try {
      sessionStorage.setItem(JUST_COMPLETED_KEY, JSON.stringify({
        puzzleId,
        earnedPoints,
        at: Date.now()
      }));
    } catch (_) {}

    document.getElementById('puzzleCongratsOverlay')?.remove();

    if (!document.getElementById('puzzleCongratsStyle')) {
      const style = document.createElement('style');
      style.id = 'puzzleCongratsStyle';
      style.textContent = `
        .ph-congrats-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.55);display:grid;place-items:center;padding:1rem;z-index:9999}
        .ph-congrats-card{width:100%;max-width:420px;background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-top:5px solid #16a34a;border-radius:12px;padding:1.5rem;box-shadow:0 18px 40px rgba(15,23,42,.22);font-family:system-ui,-apple-system,sans-serif}
        .ph-congrats-title{margin:0 0 .5rem;font-size:1.35rem;color:#00586F}
        .ph-congrats-lines{margin:0 0 1.25rem;display:grid;gap:.35rem;font-size:.98rem}
        .ph-congrats-lines p{margin:0}
        .ph-congrats-actions{display:flex;gap:.65rem}
        .ph-congrats-btn{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;padding:.7rem 1rem;border-radius:8px;font-weight:700;text-decoration:none;border:0;cursor:pointer;font-size:.92rem}
        .ph-congrats-primary{background:#00586F;color:#fff}
      `;
      document.head.appendChild(style);
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'puzzleCongratsOverlay';
    backdrop.className = 'ph-congrats-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'phCongratsTitle');

    backdrop.innerHTML = `
      <div class="ph-congrats-card">
        <h2 id="phCongratsTitle" class="ph-congrats-title">🎉 Puzzle Completed!</h2>
        <div class="ph-congrats-lines">
          <p>You've earned <strong>${earnedPoints}</strong> points!</p>
          <p>Your new total: <strong>${totalPoints} / ${totalMax}</strong> points</p>
          <p><strong>${completedCount}</strong> of ${TOTAL_PUZZLES} puzzles completed</p>
        </div>
        <div class="ph-congrats-actions">
          <a class="ph-congrats-btn ph-congrats-primary" href="${homeHref}">Return to Homepage</a>
        </div>
      </div>
    `;

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.body.appendChild(backdrop);
  };
})();