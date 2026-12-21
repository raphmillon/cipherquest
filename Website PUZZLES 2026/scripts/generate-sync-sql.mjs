import fs from "node:fs";

const items = JSON.parse(fs.readFileSync("candidates.json", "utf8"));
const esc = (s) => String(s).replace(/'/g, "''");

// Deduplicate by (puzzle_id, item_key) and keep only rows that have answers
const deduped = new Map();
for (const item of items) {
  if (!item.puzzle_id || !item.item_key) continue;
  if (!Array.isArray(item.accepted_answers) || item.accepted_answers.length === 0) continue;

  const key = `${item.puzzle_id}::${item.item_key}`;
  deduped.set(key, item);
}

const rows = [...deduped.values()].map((x) => {
  const jsonArr = esc(JSON.stringify(x.accepted_answers));
  const pts = Number.isFinite(Number(x.points)) ? Number(x.points) : 0;
  return `('${esc(x.puzzle_id)}', '${esc(x.item_key)}', '${jsonArr}'::jsonb, ${pts})`;
});

if (rows.length === 0) {
  console.error("No rows with non-empty accepted_answers found in candidates.json.");
  process.exit(1);
}

const sql = `begin;

with incoming(puzzle_id, item_key, accepted_answers, points) as (
  values
    ${rows.join(",\n    ")}
)
update public.puzzle_answers t
set
  accepted_answers = i.accepted_answers,
  points = case when i.points > 0 then i.points else t.points end,
  updated_at = now()
from incoming i
where t.puzzle_id = i.puzzle_id
  and t.item_key = i.item_key
  and jsonb_array_length(i.accepted_answers) > 0;

with incoming(puzzle_id, item_key, accepted_answers, points) as (
  values
    ${rows.join(",\n    ")}
)
insert into public.puzzle_answers (puzzle_id, item_key, accepted_answers, points)
select i.puzzle_id, i.item_key, i.accepted_answers, i.points
from incoming i
where not exists (
  select 1
  from public.puzzle_answers t
  where t.puzzle_id = i.puzzle_id
    and t.item_key = i.item_key
)
returning puzzle_id, item_key;

commit;
`;

fs.writeFileSync("sync_puzzle_answers.sql", sql, "utf8");
console.log(`Wrote ${rows.length} rows to sync_puzzle_answers.sql`);
