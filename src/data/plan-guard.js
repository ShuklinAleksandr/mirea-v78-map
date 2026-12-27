// Fast source-change detector for reviewed polygons. Never registers an
// intervention on a different outline just because its ID was reused.
export function planOutlineKey(p) {
  if (!Array.isArray(p?.points)) return null;
  let hash = 2166136261;
  for (const c of JSON.stringify([p.points, p.holes || []]))
    hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}
