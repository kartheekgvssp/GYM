const Sd = await import('/tools/figure/subdiv.js');
const qb = new Uint16Array(await (await fetch('.cache/quads.bin')).arrayBuffer());
const nb = 13380;
const topo = Sd.topology(qb, nb);
let same = topo.n === H.D.n;
for (let i = 0; i < topo.tri.length && same; i++);
console.log('order', same, topo.n, H.D.n);
const E = P.euler;
const slump = { pelvis: [0, 0.05, 0], chestQ: E(14), headQ: E(20), arms: { both: { hand: [0.72, -5, 0.9], pole: [0.5, 0, -1], fwd: -8 } } },
  low = { pelvis: [0, 0.05, 0], chestQ: E(19), headQ: E(28), arms: { both: { hand: [0.6, -5, 1.05], pole: [0.5, 0, -1], fwd: -10 } } },
  stand = { arms: { both: { hand: [1.15, -4.85, 0.45], pole: [0.8, 0, -1], grip: 0.6 } }, chestQ: E(-2) },
  flex = { arms: { both: { hand: [1.0, 2.15, 0.2], pole: [1, 0.25, -0.2], palm: [-0.5, -0.2, -1], grip: 1.05, lift: 10 } }, chestQ: E(-3), headQ: E(-2) };
const poses = [low, slump, stand, stand, flex, flex];
const S = {
  male: {
    bulky: [
      [-0.35, 1],
      [-0.2, 0.95],
      [0.2, 0.5],
      [0.6, 0.12],
      [0.6, 0.12],
      [0.95, -0.12],
    ],
    average: [
      [-0.55, -0.25],
      [-0.05, 0.1],
      [0.25, 0],
      [0.6, -0.05],
      [0.6, -0.05],
      [0.95, -0.12],
    ],
    slim: [
      [-0.8, -0.8],
      [-0.45, -0.5],
      [-0.05, -0.35],
      [0.35, -0.2],
      [0.35, -0.2],
      [0.8, -0.15],
    ],
  },
  female: {
    bulky: [
      [-0.4, 1],
      [-0.25, 0.9],
      [0.05, 0.5],
      [0.3, 0.12],
      [0.3, 0.12],
      [0.55, -0.1],
    ],
    average: [
      [-0.55, -0.3],
      [-0.1, 0.05],
      [0.1, -0.02],
      [0.3, -0.06],
      [0.3, -0.06],
      [0.55, -0.1],
    ],
    slim: [
      [-0.8, -0.8],
      [-0.5, -0.55],
      [-0.2, -0.38],
      [0.1, -0.2],
      [0.1, -0.2],
      [0.45, -0.12],
    ],
  },
};
const out = {};
for (const sex in S)
  for (const b in S[sex]) {
    const all = new Int16Array(6 * nb * 3);
    S[sex][b].forEach(([m, w], k) => {
      const p = H.blend(sex, m, w),
        J = H.blend(sex, m, w, H.D.joints);
      P.makePose(poses[k])(p, J);
      H.relax(p);
      const want = p.subarray(0, nb * 3);
      let cage = Float32Array.from(want);
      for (let it = 0; it < 3; it++) {
        const g = Sd.subdivide(topo, cage);
        for (let i = 0; i < nb * 3; i++) cage[i] += (want[i] - g[i]) * 0.8;
      }
      let err = 0;
      const g = Sd.subdivide(topo, cage);
      for (let i = 0; i < g.length; i++) err = Math.max(err, Math.abs(g[i] - p[i]));
      if (k == 1) console.log(sex, b, 'max error', err.toFixed(3));
      for (let i = 0; i < nb * 3; i++) all[k * nb * 3 + i] = Math.round(cage[i] * 500);
    });
    let s = '';
    const u = new Uint8Array(all.buffer);
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    out[sex + '-' + b] = btoa(s);
  }
return 'x,' + btoa(JSON.stringify(out));
