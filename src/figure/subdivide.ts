// Smooths a coarse mesh of four-sided faces once (Catmull-Clark). The app downloads the coarse body
// and does this on the phone. New points come in this order: old points, edges, faces.

export interface Topology {
  points: number; // in the coarse mesh
  faces: number;
  total: number; // points in the smooth mesh
  quads: Uint16Array;
  ends: Uint16Array; // two points for each edge
  sides: Int32Array; // the faces on each side of an edge, or -1
  triangles: Uint32Array;
}

export function topology(quads: Uint16Array): Topology {
  const faces = quads.length / 4;
  let points = 0;
  for (const q of quads) if (q >= points) points = q + 1;
  const known = new Map<number, number>();
  const ends: number[] = [];
  const sides: number[] = [];
  const faceEdge = new Uint32Array(quads.length);
  for (let f = 0; f < faces; f++) {
    for (let k = 0; k < 4; k++) {
      const a = quads[f * 4 + k];
      const b = quads[f * 4 + ((k + 1) % 4)];
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      let e = known.get(key);
      if (e === undefined) {
        e = known.size;
        known.set(key, e);
        ends.push(Math.min(a, b), Math.max(a, b));
        sides.push(f, -1);
      } else sides[e * 2 + 1] = f;
      faceEdge[f * 4 + k] = e;
    }
  }
  const edges = known.size;
  const triangles = new Uint32Array(quads.length * 6);
  let t = 0;
  for (let f = 0; f < faces; f++) {
    for (let k = 0; k < 4; k++) {
      const corner = quads[f * 4 + k];
      const next = points + faceEdge[f * 4 + k];
      const before = points + faceEdge[f * 4 + ((k + 3) % 4)];
      const middle = points + edges + f;
      triangles.set([corner, next, middle, corner, middle, before], t);
      t += 6;
    }
  }
  return { points, faces, total: points + edges + faces, quads, ends: Uint16Array.from(ends), sides: Int32Array.from(sides), triangles };
}

export function subdivide({ points, faces, total, quads, ends, sides }: Topology, p: Float32Array): Float32Array {
  const out = new Float32Array(total * 3);
  const edges = ends.length / 2;
  const firstFace = points + edges;
  const touching = new Uint16Array(points);
  const open = new Uint8Array(points); // edges with a face on one side only
  const faceSum = new Float32Array(points * 3);
  const edgeSum = new Float32Array(points * 3);
  const openSum = new Float32Array(points * 3);

  for (let f = 0; f < faces; f++) {
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += p[quads[f * 4 + k] * 3 + c];
      out[(firstFace + f) * 3 + c] = sum / 4;
    }
    for (let k = 0; k < 4; k++) {
      const v = quads[f * 4 + k];
      touching[v]++;
      for (let c = 0; c < 3; c++) faceSum[v * 3 + c] += out[(firstFace + f) * 3 + c];
    }
  }
  for (let e = 0; e < edges; e++) {
    const a = ends[e * 2];
    const b = ends[e * 2 + 1];
    const one = firstFace + sides[e * 2];
    const other = sides[e * 2 + 1] < 0 ? -1 : firstFace + sides[e * 2 + 1];
    if (other < 0) {
      open[a]++;
      open[b]++;
    }
    for (let c = 0; c < 3; c++) {
      const x = p[a * 3 + c];
      const y = p[b * 3 + c];
      out[(points + e) * 3 + c] = other < 0 ? (x + y) / 2 : (x + y + out[one * 3 + c] + out[other * 3 + c]) / 4;
      edgeSum[a * 3 + c] += x + y;
      edgeSum[b * 3 + c] += x + y;
      if (other < 0) {
        openSum[a * 3 + c] += y;
        openSum[b * 3 + c] += x;
      }
    }
  }
  for (let v = 0; v < points; v++) {
    const n = touching[v];
    for (let c = 0; c < 3; c++) {
      const i = v * 3 + c;
      if (!n || (open[v] && open[v] !== 2)) out[i] = p[i];
      else if (open[v]) out[i] = 0.75 * p[i] + 0.125 * openSum[i];
      else out[i] = ((n - 3) / n) * p[i] + (faceSum[i] + edgeSum[i]) / (n * n);
    }
  }
  return out;
}
