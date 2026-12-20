// Repeatable, seamless value noise for small world-aligned surface textures.
export function random(i) {
  let n = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 16), 0xc2b2ae35);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

export function field(x, y, nx, ny) {
  const u = Math.floor(x),
    v = Math.floor(y);
  const a = x - u,
    b = y - v;
  const blend = (p, q, t) => p + (q - p) * t * t * (3 - 2 * t);
  const sample = (i, j) => random((i % nx) + 323 * (j % ny) + 41 * nx);
  return blend(
    blend(sample(u, v), sample(u + 1, v), a),
    blend(sample(u, v + 1), sample(u + 1, v + 1), a),
    b,
  );
}
