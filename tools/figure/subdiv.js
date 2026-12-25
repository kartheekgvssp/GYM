// Smooths a coarse four-sided mesh once (Catmull-Clark), in the same vertex order as prep.py.
export function topology(quads, nb) {
  const nq = quads.length / 4,
    edge = new Map(),
    ends = [],
    faces = [];
  const fe = new Uint32Array(quads.length);
  for (let f = 0; f < nq; f++)
    for (let k = 0; k < 4; k++) {
      const a = quads[f * 4 + k],
        b = quads[f * 4 + ((k + 1) % 4)];
      const key = a < b ? a * 65536 + b : b * 65536 + a;
      let e = edge.get(key);
      if (e === undefined) {
        e = ends.length;
        edge.set(key, e);
        ends.push([Math.min(a, b), Math.max(a, b)]);
        faces.push([]);
      }
      faces[e].push(f);
      fe[f * 4 + k] = e;
    }
  const ne = ends.length,
    tri = new Uint32Array(nq * 24);
  let t = 0;
  for (let f = 0; f < nq; f++)
    for (let k = 0; k < 4; k++) {
      const a = quads[f * 4 + k],
        q = nb + fe[f * 4 + k],
        p = nb + fe[f * 4 + ((k + 3) % 4)],
        c = nb + ne + f;
      tri.set([a, q, c, a, c, p], t);
      t += 6;
    }
  return { nb, nq, ne, n: nb + ne + nq, quads, ends, faces, tri };
}
export function subdivide(t, p) {
  const { nb, nq, ne, quads, ends, faces } = t,
    o = new Float32Array(t.n * 3);
  const F = (nb + ne) * 3,
    val = new Uint16Array(nb),
    fs = new Float32Array(nb * 3),
    es = new Float32Array(nb * 3),
    bn = new Uint8Array(nb),
    bs = new Float32Array(nb * 3);
  for (let f = 0; f < nq; f++)
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += p[quads[f * 4 + k] * 3 + c];
      o[F + f * 3 + c] = s / 4;
    }
  for (let f = 0; f < nq; f++)
    for (let k = 0; k < 4; k++) {
      const v = quads[f * 4 + k];
      val[v]++;
      for (let c = 0; c < 3; c++) fs[v * 3 + c] += o[F + f * 3 + c];
    }
  for (let e = 0; e < ne; e++) {
    const [a, b] = ends[e],
      fc = faces[e];
    if (fc.length !== 2) {
      bn[a]++;
      bn[b]++;
    }
    for (let c = 0; c < 3; c++) {
      const x = p[a * 3 + c],
        y = p[b * 3 + c];
      o[(nb + e) * 3 + c] = fc.length === 2 ? (x + y + o[F + fc[0] * 3 + c] + o[F + fc[1] * 3 + c]) / 4 : (x + y) / 2;
      es[a * 3 + c] += x + y;
      es[b * 3 + c] += x + y;
      if (fc.length !== 2) {
        bs[a * 3 + c] += y;
        bs[b * 3 + c] += x;
      }
    }
  }
  for (let v = 0; v < nb; v++) {
    const n = val[v];
    for (let c = 0; c < 3; c++) {
      const x = p[v * 3 + c];
      o[v * 3 + c] = !n ? x : bn[v] === 2 ? 0.75 * x + 0.125 * bs[v * 3 + c] : bn[v] ? x : ((n - 3) / n) * x + fs[v * 3 + c] / n / n + es[v * 3 + c] / n / n;
    }
  }
  return o;
}
