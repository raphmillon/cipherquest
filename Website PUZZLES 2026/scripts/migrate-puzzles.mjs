import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has('--dry-run');

const ROOT = process.cwd();
const PUZZLES_DIR = path.join(ROOT, 'puzzles');
const ASSETS_DIR = path.join(ROOT, 'assets');
const SUPABASE_DIR = path.join(ROOT, 'supabase');
const DEV_ANSWERS_PATH = path.join(ASSETS_DIR, 'answers.dev.js');
const SQL_OUT_PATH = path.join(SUPABASE_DIR, 'seed_puzzle_answers.sql');

const SKIP_FILES = new Set([
  '01 a plague of rats.html',
]);

const ROW_CONST_NAMES = [
  'PUZZLE_ROWS',
  'ROWS',
  'ENTRIES',
  'TABLE_ROWS',
  'IPA_ROWS',
  'ANIMAL_ROWS',
  'TABLE_RULES',
];

function normalize(val) {
  return String(val ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function sqlEscape(str) {
  return String(str).replace(/'/g, "''");
}

function slugFromFilename(filename) {
  return filename
    .replace(/\.html$/i, '')
    .replace(/^\d+[\s._-]+/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function extractPuzzleId(html, filename) {
  const m = html.match(/const\s+PUZZLE_ID\s*=\s*['"]([^'"]+)['"]/);
  return m ? m[1] : slugFromFilename(filename);
}

function extractConstArray(html, constName) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*(\\[[\\s\\S]*?\\n\\s*\\]);`);
  const match = html.match(re);
  if (!match) return null;
  try {
    return vm.runInNewContext(`(${match[1]})`, {}, { timeout: 1000 });
  } catch {
    return null;
  }
}

function extractExpectedQuestions(html) {
  const out = [];
  for (const n of [1, 2, 3]) {
    const m = html.match(new RegExp(`const\\s+EXPECTED_Q${n}\\s*=\\s*(['"])([\\s\\S]*?)\\1\\s*;`));
    if (m && m[2].trim()) {
      out.push({ key: `q${n}`, answer: m[2], points: 0 });
    }
  }
  return out;
}

function loadExistingDevAnswers() {
  if (!fs.existsSync(DEV_ANSWERS_PATH)) return {};
  const src = fs.readFileSync(DEV_ANSWERS_PATH, 'utf8');
  const match = src.match(/window\.DEV_PUZZLE_ANSWERS\s*=\s*(\{[\s\S]*?\});?\s*$/m);
  if (!match) return {};
  try {
    return vm.runInNewContext(`(${match[1]})`, {}, { timeout: 1000 });
  } catch {
    return {};
  }
}

function injectGraderScripts(html) {
  if (html.includes('../assets/grader.js')) return html;

  const snippet = [
    '  <script src="../assets/grader.js"></script>',
    '  <script>',
    "    if (['localhost', '127.0.0.1', ''].includes(window.location.hostname)) {",
    '      const devScript = document.createElement(\'script\');',
    '      devScript.src = \'../assets/answers.dev.js\';',
    '      document.currentScript.after(devScript);',
    '    }',
    '  </script>',
  ].join('\n');

  const scriptIdx = html.lastIndexOf('<script>');
  if (scriptIdx !== -1) {
    return html.slice(0, scriptIdx) + snippet + '\n' + html.slice(scriptIdx);
  }
  return html.replace('</body>', `${snippet}\n</body>`);
}

function stripAnswersFromRows(html) {
  return html.replace(/^\s*answer\s*:\s*(['"]).*?\1\s*,?\s*\r?\n/gm, '');
}

function main() {
  if (!fs.existsSync(PUZZLES_DIR)) {
    console.error(`Missing puzzles directory: ${PUZZLES_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(PUZZLES_DIR)
    .filter((f) => f.toLowerCase().endsWith('.html') && !SKIP_FILES.has(f))
    .sort();

  const devAnswers = loadExistingDevAnswers();
  const sqlRows = [];
  let patchedCount = 0;
  let extractedItems = 0;
  const zeroFiles = [];

  for (const file of files) {
    const fullPath = path.join(PUZZLES_DIR, file);
    const original = fs.readFileSync(fullPath, 'utf8');
    const puzzleId = extractPuzzleId(original, file);

    let updated = original;
    let fileExtracted = 0;
    devAnswers[puzzleId] = devAnswers[puzzleId] || {};

    for (const constName of ROW_CONST_NAMES) {
      const rows = extractConstArray(original, constName);
      if (!Array.isArray(rows)) continue;

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        if (!row || typeof row !== 'object') continue;
        const itemKey = typeof row.id === 'string' && row.id.trim()
          ? row.id.trim()
          : `row-${i + 1}`;
        const rawAnswer = row.answer ?? row.solution ?? row.expected;
        if (typeof rawAnswer === 'string' && rawAnswer.trim()) {
          const norm = normalize(rawAnswer);
          const points = Number(row.points) || 0;
          devAnswers[puzzleId][itemKey] = { accepted: [norm], points };
          sqlRows.push({ puzzleId, itemKey, accepted: [norm], points });
          fileExtracted++;
        }
      }
      updated = stripAnswersFromRows(updated);
    }

    const expectedQs = extractExpectedQuestions(original);
    for (const q of expectedQs) {
      const norm = normalize(q.answer);
      devAnswers[puzzleId][q.key] = { accepted: [norm], points: q.points };
      sqlRows.push({ puzzleId, itemKey: q.key, accepted: [norm], points: q.points });
      fileExtracted++;
    }

    if (fileExtracted === 0) {
      zeroFiles.push(file);
    }

    updated = injectGraderScripts(updated);

    if (updated !== original) {
      patchedCount++;
      extractedItems += fileExtracted;
      console.log(`${DRY_RUN ? '[dry-run] ' : ''}Patched ${file} (id=${puzzleId}, extracted=${fileExtracted})`);
      if (!DRY_RUN) {
        fs.writeFileSync(fullPath, updated, 'utf8');
      }
    } else {
      console.log(`Skipped ${file} (no changes needed, extracted=${fileExtracted})`);
    }
  }

  const sqlLines = [
    '-- Auto-generated by scripts/migrate-puzzles.mjs',
    '-- Review before running in Supabase SQL Editor.',
    '',
  ];

  for (const r of sqlRows) {
    const jsonArr = JSON.stringify(r.accepted).replace(/'/g, "''");
    sqlLines.push(
      `INSERT INTO public.puzzle_answers (puzzle_id, item_key, accepted_answers, points)\n` +
      `VALUES ('${sqlEscape(r.puzzleId)}', '${sqlEscape(r.itemKey)}', '${jsonArr}'::jsonb, ${r.points})\n` +
      `ON CONFLICT (puzzle_id, item_key) DO UPDATE\n` +
      `SET accepted_answers = EXCLUDED.accepted_answers, points = EXCLUDED.points;`
    );
  }

  if (!DRY_RUN) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    fs.mkdirSync(SUPABASE_DIR, { recursive: true });

    const devJs =
      '// Local-only dev fallback answers (gitignored).\n' +
      `window.DEV_PUZZLE_ANSWERS = ${JSON.stringify(devAnswers, null, 2)};\n`;
    fs.writeFileSync(DEV_ANSWERS_PATH, devJs, 'utf8');
    fs.writeFileSync(SQL_OUT_PATH, sqlLines.join('\n\n') + '\n', 'utf8');
  }

  console.log(
    `\nSummary: ${patchedCount} HTML files ${DRY_RUN ? 'would be ' : ''}patched, ` +
    `${extractedItems} items ${DRY_RUN ? 'would be ' : ''}exported.`
  );
  if (zeroFiles.length) {
    console.log(`0 items extracted (manual review): ${zeroFiles.join(', ')}`);
  }
  console.log(`SQL output: ${path.relative(ROOT, SQL_OUT_PATH)}`);
  console.log(`Dev answers: ${path.relative(ROOT, DEV_ANSWERS_PATH)}`);
}

main();
