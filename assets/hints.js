// Paid hints. A puzzle page calls PuzzleHints.mount(...) once the player's scores have loaded.
(function () {
  'use strict';
  let state = null;

  const CSS = `
    .ph-hints { background:#B9D2DC; border:1px solid #8fb3c2; border-radius:8px; padding:1.5rem; }
    .ph-hints h2 { font-size:1.25rem; margin:0 0 .25rem; }
    .ph-hints > p { font-size:.9rem; color:#374151; margin:0 0 .5rem; }
    .ph-hint { padding:.75rem 0; border-top:1px solid #94b8c7; }
    .ph-hint button { padding:.5rem .9rem; border:0; border-radius:6px; background:#00586F; color:#fff; font-weight:600; cursor:pointer; }
    .ph-hint button:disabled { background:#cbd5e1; color:#475569; cursor:not-allowed; }
    .ph-hint-text { margin:0; padding:.65rem .85rem; background:#edf5f8; border-radius:6px; white-space:pre-line; }
    .ph-hint-error { color:#991b1b; font-size:.85rem; font-weight:600; margin:.3rem 0 0; }`;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // Numbers the hints when a question has more than one.
  function label(hint) {
    const same = state.rows.map((row) => row.hint).filter((h) => h.item_key === hint.item_key);
    const number = same.length > 1 ? ' ' + (same.indexOf(hint) + 1) : '';
    return 'Hint' + number + ' for question ' + hint.item_key.replace(/^q/, '');
  }

  function render() {
    if (!state) return;
    state.rows.forEach(({ hint, box, error }) => {
      box.replaceChildren();
      if (hint.hint_text !== null) {
        const p = el('p', 'ph-hint-text');
        p.append(el('strong', '', label(hint) + ': '), hint.hint_text);
        box.append(p);
        return;
      }
      const solved = state.solved.has(hint.item_key);
      const button = el('button', '', solved
        ? label(hint) + ' (already solved)'
        : label(hint) + ' (−' + hint.cost + ' points)');
      button.type = 'button';
      button.disabled = solved;
      button.addEventListener('click', () => reveal(hint, button, error));
      box.append(button);
    });
  }

  async function reveal(hint, button, error) {
    if (!window.confirm('Reveal this hint? It will take ' + hint.cost + ' points off your total score.')) return;
    button.disabled = true;
    button.textContent = 'Revealing...';
    error.textContent = '';
    try {
      const { data, error: failed } = await state.client.rpc('reveal_hint', { p_puzzle: state.puzzleId, p_hint: hint.hint_key });
      if (failed) throw failed;
      hint.hint_text = data;
    } catch (err) {
      console.warn('Could not reveal hint:', err);
      error.textContent = 'Could not reveal the hint: ' + (err.message || 'please try again.');
    }
    render();
  }

  // Remembers solved questions, so editing an answer box does not put its hint back on sale.
  function refresh() {
    if (!state) return;
    Object.entries(state.scores).forEach(([key, points]) => { if (points > 0) state.solved.add(key); });
    render();
  }

  async function mount({ client, puzzleId, container, scores }) {
    const { data, error } = await client.rpc('get_hints', { p_puzzle: puzzleId });
    if (error) { console.warn('Could not load hints:', error); return; }
    if (!data || !data.length) return;

    const old = container.querySelector('.ph-hints');
    if (old) old.remove();
    else document.head.append(el('style', '', CSS));
    const section = el('section', 'ph-hints');
    section.append(el('h2', '', 'Stuck? Get a hint'),
      el('p', '', 'Each hint costs points from your total score. Once revealed, it stays visible for free.'));
    const rows = data.map((hint) => {
      const wrap = el('div', 'ph-hint');
      const box = el('div');
      const message = el('p', 'ph-hint-error');
      message.setAttribute('role', 'alert');
      wrap.append(box, message);
      section.append(wrap);
      return { hint, box, error: message };
    });
    container.append(section);
    state = { client, puzzleId, scores, rows, solved: new Set() };
    refresh();
  }

  window.PuzzleHints = { mount, refresh };
})();
