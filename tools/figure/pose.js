import * as T from 'three';
import { D, B } from './human.js';
const v = (a) => new T.Vector3(...a);
const orth = (a, n) => a.clone().addScaledVector(n, -a.dot(n)).normalize();
const frame = (y, z) => {
  y = y.clone().normalize();
  z = orth(z, y);
  const x = new T.Vector3().crossVectors(y, z);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
};
const toQ = (y0, z0, y1, z1) => frame(y1, z1).multiply(frame(y0, z0).invert());
const sl = (a, b, t) => a.clone().slerp(b, t);
export const euler = (x = 0, y = 0, z = 0) =>
  new T.Quaternion().setFromEuler(new T.Euler((x * Math.PI) / 180, (y * Math.PI) / 180, (z * Math.PI) / 180, 'YXZ'));
/** Bends the body into a pose. Lengths are in decimetres. Returns the hand frames, for props. */
export function makePose(q) {
  const out = {};
  const fn = (p, Jr) => {
    const jn = D.jn,
      ji = Object.fromEntries(jn.map((n, i) => [n, i]));
    const J = (n) => v(Jr[ji[n]]);
    const hd = (n) => J(B[n].h),
      tl = (n) => J(B[n].t);
    const Q = {},
      N = {};
    const pq = q.pelvisQ || new T.Quaternion(),
      cq = q.chestQ || pq,
      hq = q.headQ || cq;
    const root = hd('root').add(v(q.pelvis || [0, 0.07, 0]));
    const place = (n) => {
      const b = B[n];
      if (!b.p) {
        N[n] = root.clone();
        return;
      }
      if (!N[b.p]) place(b.p);
      if (!Q[b.p]) Q[b.p] = inherit(b.p);
      N[n] = N[b.p].clone().add(hd(n).sub(hd(b.p)).applyQuaternion(Q[b.p]));
    };
    const inherit = (n) => Q[n] || (B[n].p ? inherit(B[n].p) : pq);
    Q.root = pq;
    ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'].forEach((n, i) => (Q[n] = sl(pq, cq, [0.2, 0.5, 0.8, 1, 1][i])));
    Q.neck01 = sl(cq, hq, 0.35);
    Q.neck02 = sl(cq, hq, 0.6);
    Q.neck03 = sl(cq, hq, 0.85);
    Q.head = hq;
    for (const S of ['R', 'L']) {
      const s = S === 'L' ? 1 : -1;
      const mir = (a) => v([a[0] * s, a[1], a[2]]);
      const a = (q.arms && (q.arms[S] || q.arms.both)) || {};
      // the shoulder blade lifts with the arm
      Q['clavicle.' + S] = cq.clone().multiply(euler(0, (a.fwd || 0) * -s, (a.lift || 0) * s));
      place('shoulder01.' + S);
      Q['shoulder01.' + S] = Q['clavicle.' + S];
      place('upperarm01.' + S);
      const Sh = N['upperarm01.' + S],
        s0 = hd('upperarm01.' + S),
        e0 = hd('lowerarm01.' + S),
        w0 = hd('wrist.' + S);
      const l1 = e0.distanceTo(s0),
        l2 = w0.distanceTo(e0);
      const rel = mir(a.hand || [0.75, -5.1, 0.35]);
      const tgt = a.world ? v(a.world) : Sh.clone().add(a.abs ? rel : rel.applyQuaternion(cq));
      let d = tgt.clone().sub(Sh),
        Ln = Math.min(d.length(), (l1 + l2) * 0.998);
      d.normalize();
      const pole = mir(a.pole || [0.5, 0, -1]);
      if (!a.abs && !a.world) pole.applyQuaternion(cq);
      const c = (l1 * l1 + Ln * Ln - l2 * l2) / (2 * l1 * Ln),
        h = l1 * Math.sqrt(Math.max(0, 1 - c * c));
      const El = Sh.clone()
          .addScaledVector(d, l1 * c)
          .addScaledVector(orth(pole, d), h),
        Wr = Sh.clone().addScaledVector(d, Ln);
      const y0 = s0.clone().sub(e0),
        z0 = w0.clone().sub(e0),
        y1 = Sh.clone().sub(El),
        z1 = orth(pole, d).negate();
      const U = toQ(y0, z0, y1, z1);
      Q['shoulder01.' + S] = sl(Q['clavicle.' + S], U, 0.18);
      Q['upperarm01.' + S] = U;
      Q['upperarm02.' + S] = U;
      const F = toQ(e0.clone().sub(w0), s0.clone().sub(e0), El.clone().sub(Wr), z1);
      Q['lowerarm01.' + S] = F;
      const k3 = hd('finger3-1.' + S),
        k2 = hd('finger2-1.' + S),
        k5 = hd('finger5-1.' + S);
      const hy = k3.clone().sub(w0).normalize();
      let pn = new T.Vector3().crossVectors(k2.clone().sub(k5), hy).normalize();
      if (pn.dot(tl('finger3-3.' + S).sub(k3)) < 0) pn.negate();
      pn = orth(pn, hy);
      const fy = Wr.clone().sub(El).normalize();
      const palm = mir(a.palm || [-1, 0, 0.2]);
      if (!a.abs && !a.world) palm.applyQuaternion(cq);
      let hdir = fy.clone();
      if (a.bend) hdir = fy.clone().multiplyScalar(Math.cos(a.bend)).addScaledVector(orth(palm, fy), Math.sin(a.bend));
      const H = toQ(hy, pn, hdir, palm);
      Q['lowerarm02.' + S] = sl(F, H, 0.55);
      Q['wrist.' + S] = H;
      const grip = a.grip ?? 0.25;
      const ax = new T.Vector3().crossVectors(hy, pn).normalize();
      for (let f = 2; f <= 5; f++)
        ['1', '2', '3'].forEach((k, i) => {
          const n = `finger${f}-${k}.${S}`,
            pn2 = i ? `finger${f}-${i}.${S}` : null;
          const an = ([72, 92, 58][i] * grip * Math.PI) / 180;
          Q[n] = (pn2 ? Q[pn2] : H).clone().multiply(new T.Quaternion().setFromAxisAngle(ax, an));
        });
      const across = k5.clone().sub(k2).normalize();
      ['1', '2', '3'].forEach((k, i) => {
        const n = `finger1-${k}.${S}`;
        const td = tl(n).sub(hd(n)).normalize();
        const tx = new T.Vector3().crossVectors(td, i ? across : pn).normalize();
        const an = ([62, 34, 40][i] * Math.min(1, grip) * Math.PI) / 180;
        Q[n] = (i ? Q[`finger1-${i}.${S}`] : H).clone().multiply(new T.Quaternion().setFromAxisAngle(tx, an));
      });
      place('wrist.' + S);
      const W = N['wrist.' + S];
      const hy1 = hy.clone().applyQuaternion(H),
        pn1 = pn.clone().applyQuaternion(H);
      out[S] = {
        wrist: W,
        y: hy1,
        palm: pn1,
        axis: new T.Vector3().crossVectors(hy1, pn1).normalize(),
        grip: W.clone()
          .addScaledVector(hy1, k3.distanceTo(w0) * 1.02)
          .addScaledVector(pn1, 0.33),
        elbow: El,
        shoulder: Sh,
      };
      // leg
      const g = (q.legs && (q.legs[S] || q.legs.both)) || {};
      Q['pelvis.' + S] = pq;
      place('upperleg01.' + S);
      const Hp = N['upperleg01.' + S],
        h0 = hd('upperleg01.' + S),
        kn = hd('lowerleg01.' + S),
        an = hd('foot.' + S);
      const m1 = kn.distanceTo(h0),
        m2 = an.distanceTo(kn);
      const ft = g.foot ? mir(g.foot) : v([1.22 * s, an.y, -0.05]);
      let e = ft.sub(Hp),
        el = Math.min(e.length(), (m1 + m2) * 0.999);
      e.normalize();
      const kp = g.pole ? mir(g.pole) : v([0.3 * s, 0, 1]);
      const cc = (m1 * m1 + el * el - m2 * m2) / (2 * m1 * el),
        hh = m1 * Math.sqrt(Math.max(0, 1 - cc * cc));
      const kd = orth(kp, e);
      const K = Hp.clone()
          .addScaledVector(e, m1 * cc)
          .addScaledVector(kd, hh),
        A = Hp.clone().addScaledVector(e, el);
      const fz = v([0, 0, 1]);
      const Th = toQ(h0.clone().sub(kn), fz, Hp.clone().sub(K), kd);
      Q['upperleg01.' + S] = sl(pq, Th, 0.85);
      Q['upperleg02.' + S] = Th;
      Q['upperleg01.' + S] = Th;
      const Sn = toQ(kn.clone().sub(an), fz, K.clone().sub(A), kd);
      Q['lowerleg01.' + S] = Sn;
      Q['lowerleg02.' + S] = Sn;
      const toe0 = tl('foot.' + S).sub(an);
      toe0.y = 0;
      Q['foot.' + S] = toQ(v([0, 1, 0]), toe0, g.up ? v(g.up) : v([0, 1, 0]), g.toe ? mir(g.toe) : v([0.32 * s, 0, 1]));
      if (g.toeBend)
        for (const n in B) if (/^toe/.test(n) && n.endsWith(S)) Q[n] = toQ(v([0, 1, 0]), toe0, v([0, 1, 0]), g.toe ? mir(g.toe) : v([0.32 * s, 0, 1]));
      out['foot' + S] = { knee: K, ankle: A, hip: Hp };
    }
    const names = D.bones.map((b) => b.n),
      M = names.map((n) => {
        if (!N[n]) place(n);
        const qn = inherit(n);
        const h = hd(n);
        const m = new T.Matrix4().makeRotationFromQuaternion(qn);
        const t = N[n].clone().sub(h.applyQuaternion(qn));
        m.setPosition(t);
        return m.elements;
      });
    for (let i = 0; i < D.n; i++) {
      const x = p[i * 3],
        y = p[i * 3 + 1],
        z = p[i * 3 + 2];
      let X = 0,
        Y = 0,
        Z = 0;
      for (let k = 0; k < 4; k++) {
        const w = D.sw[i * 4 + k];
        if (!w) continue;
        const m = M[D.si[i * 4 + k]];
        X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
        Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
        Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
      }
      p[i * 3] = X;
      p[i * 3 + 1] = Y;
      p[i * 3 + 2] = Z;
    }
    out.head = { at: N.head, q: hq };
  };
  fn.out = out;
  return fn;
}
const met = new T.MeshStandardMaterial({ color: 0x9a9da3, metalness: 0.9, roughness: 0.3 }),
  blk = new T.MeshStandardMaterial({ color: 0x15161a, roughness: 0.55, metalness: 0.1 });
const cyl = (a, b, r, m, seg = 28) => {
  const g = new T.CylinderGeometry(r, r, a.distanceTo(b), seg);
  const o = new T.Mesh(g, m);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const rod = cyl;
export const mats = { met, blk };
export function dumbbell(at, ax, size = 1) {
  const P = (t) => at.clone().addScaledVector(ax, t);
  const o = [cyl(P(-0.75), P(0.75), 0.14, met)];
  for (const s of [-1, 1]) {
    const r = 0.5 * size;
    o.push(
      cyl(P(s * 0.62), P(s * 0.7), 0.3, met),
      cyl(P(s * 0.7), P(s * 0.95), r, blk),
      cyl(P(s * 0.98), P(s * 1.22), r * 0.94, blk),
      cyl(P(s * 1.24), P(s * 1.42), r * 0.74, blk),
      cyl(P(s * 1.42), P(s * 1.47), 0.2, met),
    );
  }
  return o;
}

const box = (w, h, d, x, y, z, m, rx = 0) => {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d, 1, 1, 1), m);
  o.position.set(x, y, z);
  o.rotation.x = (rx * Math.PI) / 180;
  o.castShadow = o.receiveShadow = true;
  return o;
};
const pad = new T.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.6 }),
  steel = new T.MeshStandardMaterial({ color: 0x6e7279, metalness: 0.6, roughness: 0.4 });
/** A bench along z. back tilts the part behind z0, in degrees up from flat. */
export function bench({ x = 0, top = -3.9, z0 = -6.2, z1 = 1.2, back = 0, hinge = 0 } = {}) {
  const o = [];
  const G = -8.05;
  if (back) {
    const L = 7.4,
      r = (back * Math.PI) / 180;
    o.push(box(2.6, 0.5, hinge < z1 ? z1 - hinge : 2, x, top - 0.25, (hinge + z1) / 2, pad));
    o.push(box(2.6, 0.5, L, x, top - 0.25 + (Math.sin(r) * L) / 2, hinge - (Math.cos(r) * L) / 2, pad, back));
    o.push(cyl(new T.Vector3(x, G + 0.2, hinge - 3.6), new T.Vector3(x, top + Math.sin(r) * 3.6 - 0.6, hinge - Math.cos(r) * 3.6), 0.16, steel));
    z0 = hinge - 4;
  } else o.push(box(2.6, 0.5, z1 - z0, x, top - 0.25, (z0 + z1) / 2, pad));
  for (const z of [z0 + 0.7, z1 - 0.7]) {
    if (!(back && z < hinge)) o.push(cyl(new T.Vector3(x, G, z), new T.Vector3(x, top - 0.5, z), 0.16, steel));
    o.push(box(2.6, 0.25, 0.35, x, G + 0.12, z, steel));
  }
  o.push(box(0.3, 0.25, z1 - z0 - 1.4, x, G + 0.12, (z0 + z1) / 2, steel));
  return o;
}
