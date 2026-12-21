import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
'Access-Control-Allow-Origin': '*',
'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function normalize(v: unknown): string {
return String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function getServerKey(): string | undefined {
const rawSecrets = Deno.env.get('SUPABASE_SECRET_KEYS');
if (rawSecrets) {
try {
  const parsed = JSON.parse(rawSecrets);
  if (typeof parsed === 'string' && parsed) return parsed;
  if (Array.isArray(parsed)) {
    const first = parsed.find((x) => typeof x === 'string' && x.length > 0);
    if (first) return first;
  }
  if (parsed && typeof parsed === 'object') {
    for (const val of Object.values(parsed as Record<string, unknown>)) {
      if (typeof val === 'string' && val.length > 0) return val;
    }
  }
} catch (_) {
  return rawSecrets;
}
}
return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

Deno.serve(async (req) => {
if (req.method === 'OPTIONS') {
return new Response('ok', { headers: corsHeaders });
}
if (req.method !== 'POST') {
return new Response(JSON.stringify({ error: 'Method not allowed' }), {
  status: 405,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
}

try {
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serverKey = getServerKey();
if (!supabaseUrl || !serverKey) {
  throw new Error('Missing SUPABASE_URL or server secret key');
}

const { puzzleId, itemKey, guess } = await req.json();
if (!puzzleId || !itemKey) {
  return new Response(JSON.stringify({ error: 'Missing puzzleId or itemKey' }), {
    status: 400,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const supabase = createClient(supabaseUrl, serverKey);
const { data, error } = await supabase
  .from('puzzle_answers')
  .select('accepted_answers, points')
  .eq('puzzle_id', puzzleId)
  .eq('item_key', itemKey)
  .maybeSingle();

if (error) throw error;
if (!data) {
  return new Response(JSON.stringify({ error: 'Unknown puzzle item' }), {
    status: 404,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const normalizedGuess = normalize(guess);
const accepted = Array.isArray(data.accepted_answers)
  ? data.accepted_answers.map(normalize)
  : [];
const correct = accepted.includes(normalizedGuess);

return new Response(
  JSON.stringify({
    correct,
    points: correct ? Number(data.points) || 0 : 0,
    source: 'supabase',
  }),
  { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
);
} catch (err) {
console.error('grade-puzzle error:', err);
return new Response(
  JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }),
  { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
);
}
});