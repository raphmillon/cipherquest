import fs from "node:fs";
import path from "node:path";

const PUZZLE_DIR = "./puzzles";
const files = fs
  .readdirSync(PUZZLE_DIR)
  .filter((f) => f.toLowerCase().endsWith(".html"))
  .sort();

const items = [];

for (const file of files) {
  const html = fs.readFileSync(path.join(PUZZLE_DIR, file), "utf8");
  const puzzleId =
    html.match(/\b(?:const|let|var)\s+PUZZLE_ID\s*=\s*['"`]([^'"`]+)['"`]/)?.[1] ?? null;

  // 1. Inline *_ACCEPTED arrays (e.g., Q3_ACCEPTED = ['CASTLE'])
  for (const m of html.matchAll(/\b([A-Z0-9_]+)_ACCEPTED\s*=\s*(\[[\s\S]*?\])/g)) {
    const prefix = m[1].toLowerCase();
    const ptsMatch = html.match(new RegExp(`\\b${m[1]}_POINTS\\s*=\\s*(\\d+)`));
    let accepted = [];
    try {
      accepted = Function(`"use strict"; return (${m[2]});`)();
    } catch {
      accepted = [];
    }
    items.push({
      file,
      puzzle_id: puzzleId,
      item_key: prefix,
      points: ptsMatch ? Number(ptsMatch[1]) : 0,
      accepted_answers: Array.isArray(accepted) ? accepted : [],
      source: "inline_accepted",
    });
  }

  // 2. status-qN / questionScores.qN keys (catches q1, q2, q3 without *_ACCEPTED)
  const keys = new Set([
    ...[...html.matchAll(/\bstatus-(q\d+)\b/gi)].map((x) => x[1].toLowerCase()),
    ...[...html.matchAll(/\bquestionScores\.(q\d+)\b/gi)].map((x) => x[1].toLowerCase()),
  ]);

  for (const key of [...keys].sort()) {
    if (items.some((x) => x.file === file && x.item_key === key)) continue;
    const upper = key.toUpperCase();
    const ptsMatch = html.match(new RegExp(`\\b${upper}_POINTS\\s*=\\s*(\\d+)`));
    items.push({
      file,
      puzzle_id: puzzleId,
      item_key: key,
      points: ptsMatch ? Number(ptsMatch[1]) : 0,
      accepted_answers: [],
      source: "dom_key_only",
    });
  }

  // 3. Legacy PuzzleGrader.check calls
  for (const m of html.matchAll(/PuzzleGrader\.check\(\s*\{([\s\S]*?)\}\s*\)/g)) {
    const body = m[1];
    const itemExpr = body.match(/\bitemKey\s*:\s*([^,\n}]+)/)?.[1]?.trim() ?? null;
    const ptsExpr = body.match(/\b(?:fallbackPoints|points)\s*:\s*(\d+)/)?.[1];
    items.push({
      file,
      puzzle_id: puzzleId,
      item_key: null,
      item_expr: itemExpr,
      points: ptsExpr ? Number(ptsExpr) : 0,
      accepted_answers: [],
      source: "puzzle_grader",
    });
  }
}

fs.writeFileSync("candidates.json", JSON.stringify(items, null, 2));

const byPuzzle = new Map();
for (const x of items) {
  const k = x.puzzle_id ?? `(no PUZZLE_ID: ${x.file})`;
  byPuzzle.set(k, (byPuzzle.get(k) ?? 0) + 1);
}

console.log(`Total candidate entries: ${items.length}`);
console.log(`Distinct puzzles found: ${byPuzzle.size}`);
console.log("Missing answers count:", items.filter((x) => x.accepted_answers.length === 0).length);
