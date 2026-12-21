import fs from "node:fs";
import vm from "node:vm";

const candidates = JSON.parse(fs.readFileSync("candidates.json", "utf8"));
const seedSql = fs.readFileSync("./supabase/seed_puzzle_answers.sql", "utf8");
const devJs = fs.readFileSync("./assets/answers.dev.js", "utf8");

const answerMap = new Map(); // "puzzle::key" -> { accepted: string[], points: number | null }

const addEntry = (puzzleId, itemKey, accepted, points = null) => {
  if (!puzzleId || !itemKey || !Array.isArray(accepted) || accepted.length === 0) return;
  const k = `${String(puzzleId).trim()}::${String(itemKey).trim()}`;
  const prev = answerMap.get(k) ?? { accepted: [], points: null };
  answerMap.set(k, {
    accepted: [...new Set([...prev.accepted, ...accepted.map(String)])],
    points:
      Number.isFinite(Number(points)) && Number(points) > 0
        ? Number(points)
        : prev.points,
  });
};

// 1. Parse VALUES tuples from seed_puzzle_answers.sql
const tupleRe =
  /\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'((?:''|[^'])*)'::jsonb\s*,\s*(\d+)\s*\)/g;
for (const m of seedSql.matchAll(tupleRe)) {
  try {
    const jsonText = m[3].replace(/''/g, "'");
    const arr = JSON.parse(jsonText);
    addEntry(m[1], m[2], arr, Number(m[4]));
  } catch {}
}

// 2. Evaluate answers.dev.js into window.DEV_PUZZLE_ANSWERS
const sandbox = { window: {} };
sandbox.globalThis = sandbox.window;
vm.runInNewContext(devJs, sandbox, { timeout: 1500 });

const devMap = sandbox.window.DEV_PUZZLE_ANSWERS ?? {};
for (const [puzzleId, items] of Object.entries(devMap)) {
  if (!items || typeof items !== "object") continue;
  for (const [itemKey, cfg] of Object.entries(items)) {
    if (!cfg || typeof cfg !== "object") continue;
    const accepted = Array.isArray(cfg.accepted)
      ? cfg.accepted
      : Array.isArray(cfg.accepted_answers)
        ? cfg.accepted_answers
        : [];
    addEntry(puzzleId, itemKey, accepted, cfg.points);
  }
}

// 3. Fill matching candidates first
let filled = 0;
const seenKeys = new Set();

const merged = candidates.map((item) => {
  const key =
    item.puzzle_id && item.item_key ? `${item.puzzle_id}::${item.item_key}` : null;
  if (key) seenKeys.add(key);

  const existing = Array.isArray(item.accepted_answers) ? item.accepted_answers : [];
  if (existing.length > 0) return item;

  const found = key ? answerMap.get(key) : null;
  if (found?.accepted.length) {
    filled++;
    return {
      ...item,
      accepted_answers: found.accepted,
      points: item.points > 0 ? item.points : (found.points ?? item.points),
    };
  }
  return item;
});

// 4. Append source entries that weren't in candidates.json (e.g., row-1..row-8)
let addedFromSources = 0;
for (const [key, val] of answerMap.entries()) {
  if (seenKeys.has(key)) continue;
  const [puzzle_id, item_key] = key.split("::");
  merged.push({
    file: "(from dev/seed)",
    puzzle_id,
    item_key,
    points: val.points ?? 0,
    accepted_answers: val.accepted,
    source: "dev_or_seed",
  });
  addedFromSources++;
}

fs.writeFileSync("candidates.json", JSON.stringify(merged, null, 2));

const withAnswers = merged.filter((x) => x.accepted_answers?.length).length;
console.log(`Source keys loaded: ${answerMap.size}`);
console.log(`Existing candidates filled: ${filled}`);
console.log(`Extra source keys appended: ${addedFromSources}`);
console.log(`Total entries with answers: ${withAnswers}/${merged.length}`);
