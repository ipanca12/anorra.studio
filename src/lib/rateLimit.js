// shortcut: hitungan di memori per instance serverless (tidak dibagi antar instance); upgrade ke Upstash/Vercel KV bila diserang serius.
const hits = new Map();

export function tooMany(request, max = 30, windowMs = 60_000) {
  const ip = (request.headers.get("x-forwarded-for") || "anon").split(",")[0].trim();
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now > h.reset) {
    hits.set(ip, { n: 1, reset: now + windowMs });
    return false;
  }
  return ++h.n > max;
}
