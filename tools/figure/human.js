import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
let D, R, scene, cam, key;
const un = (s, C) => new C(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
export const pos = {},
  att = {};
export const IDS = [
  'chest',
  'lats',
  'upper_back',
  'lower_back',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'obliques',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
];
export let B = {};
export async function init(cv) {
  D = await (await fetch('.cache/body2.json')).json();
  D.tri = un(D.tri, Uint32Array);
  D.si = un(D.si, Uint8Array);
  D.sw = un(D.sw, Float32Array);
  for (const k in D.pos) pos[k] = un(D.pos[k], Float32Array);
  for (const s in D.att) {
    const a = D.att[s];
    att[s] = { M: un(a.M, Uint8Array), H: un(a.H, Uint8Array), H0: un(a.H0, Uint8Array), f: un(a.f, Float32Array), c: un(a.c, Uint8Array) };
  }
  D.bones.forEach((b, i) => (B[b.n] = { ...b, i }));
  R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.toneMapping = T.NeutralToneMapping;
  scene = new T.Scene();
  const pm = new T.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  cam = new T.PerspectiveCamera(20, 1, 1, 400);
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  for (const n of ['key', 'fill', 'rimL', 'rimR']) {
    lights[n] = new T.DirectionalLight();
    scene.add(lights[n], lights[n].target);
  }
  for (const n of ['key', 'rimL', 'rimR']) {
    const key = lights[n];
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 12, bottom: -12, near: 1, far: 60 });
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.04;
    key.shadow.radius = 5;
  }
}
const lights = {};
export const STYLE = {
  grey: {
    skin: 0xb4b8c0,
    hot: 0xf2501f,
    cloth: 0x111318,
    hair: 0x15161a,
    env: 0.2,
    rough: 0.5,
    coat: 0.25,
    key: [2.9, 0xffffff],
    fill: [0.3, 0xffffff],
    rim: [3.2, 0x5f8dff],
    fib: 0.6,
    cav: 1.1,
    skin2: 0,
  },
  real: {
    skin: 0x94705c,
    hot: 0xff5a2a,
    cloth: 0x10141f,
    hair: 0x120d0b,
    env: 0.22,
    rough: 0.46,
    coat: 0.28,
    key: [3.1, 0xfff8f0],
    fill: [0.35, 0xffeee0],
    rim: [3.6, 0x4f86ff],
    fib: 0.1,
    cav: 0.75,
    skin2: 0,
    soft: 0.35,
  },
  xray: {
    skin: 0x0b1f55,
    hot: 0x39d0ff,
    cloth: 0x081434,
    hair: 0x0b1f55,
    env: 0.05,
    rough: 0.6,
    coat: 0,
    key: [0.5, 0x6fa0ff],
    fill: [0.1, 0x3355ff],
    rim: [5, 0x2f7bff],
    fib: 0.0,
    cav: 0.2,
    skin2: 0,
    holo: 1,
  },
  paper: {
    skin: 0xaeb2b9,
    hot: 0xe8451a,
    cloth: 0x17181b,
    hair: 0x1c1d20,
    env: 0.2,
    rough: 0.5,
    coat: 0.25,
    key: [3.0, 0xffffff],
    fill: [0.3, 0xffffff],
    rim: [1.5, 0xffffff],
    fib: 0.75,
    cav: 1.15,
    skin2: 0,
  },
  night: {
    skin: 0xc9cedb,
    skin2: 0,
    hot: 0x0f58ff,
    cloth: 0x0c1222,
    hair: 0x12151e,
    env: 0.2,
    rough: 0.3,
    coat: 0.8,
    key: [2.1, 0xffffff],
    fill: [0.5, 0x5f8dff],
    rim: [6.5, 0x2f66ff],
    fib: 0.12,
    cav: 0.95,
    egg: 1,
  },
};
export { D, R, scene };
export function blend(sex, m, w, src = pos) {
  const mm = m < 0 ? ['min', 'average', m + 1] : ['average', 'max', m],
    ww = w < 0 ? ['min', 'average', w + 1] : ['average', 'max', w];
  const A = (a, b) => src[sex[0] + '_' + a + '_' + b];
  const a = A(mm[0], ww[0]),
    b = A(mm[1], ww[0]),
    c = A(mm[0], ww[1]),
    d = A(mm[1], ww[1]),
    u = mm[2],
    v = ww[2];
  const f = (a, b, c, d) => (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  return Array.isArray(a) ? a.map((p, i) => p.map((_, k) => f(a[i][k], b[i][k], c[i][k], d[i][k]))) : Float32Array.from(a, (_, i) => f(a[i], b[i], c[i], d[i]));
}
function normals(p, tri) {
  const n = new Float32Array(p.length);
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3,
      b = tri[i + 1] * 3,
      c = tri[i + 2] * 3;
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2],
      vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}
/** level: how developed each muscle is, 0..1. glow: how strongly it is lit, 0..1. */
export function body({ sex = 'male', m = 0, w = 0, level = {}, glow = {}, style = 'paper', pose }) {
  const a = att[sex[0]],
    p = blend(sex, m, w),
    nn = normals(p, D.tri),
    N = D.n;
  const G = new Float32Array(N),
    V = new Float32Array(N),
    st = new Float32Array(N);
  const lv = IDS.map((i) => (typeof level === 'number' ? level : (level[i] ?? 0))),
    gl = IDS.map((i) => glow[i] ?? 0),
    base = typeof level === 'number' ? level : 0.5;
  for (let i = 0; i < N; i++) {
    let h = a.H0[i] * base,
      g = 0,
      v = (a.H0[i] / 35) * base;
    for (let k = 0; k < 16; k++) {
      const hh = a.H[i * 16 + k],
        mm = a.M[i * 16 + k] / 255;
      if (hh * lv[k] > h) h = hh * lv[k];
      const vv = Math.min(1, hh / 80) * Math.min(1, lv[k] * 1.4);
      if (vv > v) v = vv;
      if (gl[k] > 0 && mm > 0.02 && mm > g) {
        g = mm;
        st[i] = k === 14 ? -gl[k] : gl[k];
      }
    }
    const c = Math.max(a.c[i * 3], a.c[i * 3 + 1]) / 255;
    const d = (h / 700) * (1 - c * 0.85);
    p[i * 3] += nn[i * 3] * d;
    p[i * 3 + 1] += nn[i * 3 + 1] * d;
    p[i * 3 + 2] += nn[i * 3 + 2] * d;
    G[i] = g;
    V[i] = v;
  }
  const J = blend(sex, m, w, D.joints);
  let egg;
  if (STYLE[style].egg) {
    headW ??= headWeights();
    let lo = 1e9,
      hi = -1e9,
      zl = 1e9,
      zh = -1e9,
      xh = 0;
    for (let i = 0; i < N; i++)
      if (headW[i] > 0.95) {
        const y = p[i * 3 + 1],
          z = p[i * 3 + 2];
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
        zl = Math.min(zl, z);
        zh = Math.max(zh, z);
        xh = Math.max(xh, Math.abs(p[i * 3]));
      }
    const c = [0, (lo + hi) / 2 + 0.04, (zl + zh) / 2 - 0.05];
    for (let i = 0; i < N; i++) {
      const t = headW[i] * 0.42;
      if (t > 0.1) {
        for (let k = 0; k < 3; k++) p[i * 3 + k] += (c[k] - p[i * 3 + k]) * t;
      }
    }
    const g = new T.SphereGeometry(1, 64, 48);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i);
      const n = 1 - 0.16 * Math.max(0, -y);
      q.setX(i, q.getX(i) * n);
      q.setZ(i, q.getZ(i) * n + Math.max(0, -y) * 0.1);
    }
    g.computeVertexNormals();
    egg = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: STYLE[style].skin, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }));
    egg.scale.set(xh * 0.86, ((hi - lo) / 2) * 0.92, ((zh - zl) / 2) * 0.9);
    egg.position.set(...c);
    egg.castShadow = true;
  }
  if (pose) {
    pose(p, J);
    relax(p);
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(D.tri, 1));
  geo.setAttribute('position', new T.BufferAttribute(p, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normals(p, D.tri), 3));
  geo.setAttribute('aG', new T.BufferAttribute(G, 1));
  geo.setAttribute('aS', new T.BufferAttribute(st, 1));
  geo.setAttribute('aV', new T.BufferAttribute(V, 1));
  geo.setAttribute('aF', new T.BufferAttribute(a.f, 1));
  geo.setAttribute('aC', new T.BufferAttribute(a.c, 3, true));
  const s = STYLE[style];
  const mat = new T.MeshPhysicalMaterial({ color: s.skin, roughness: s.rough, clearcoat: s.coat, clearcoatRoughness: 0.35 });
  const C = (x) => ({ value: new T.Color(x) });
  mat.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, {
      uHot: C(s.hot),
      uCloth: C(s.cloth),
      uHair: C(s.hair),
      uSkin2: C(s.skin2),
      uSoft: { value: s.soft || 1 },
      uHolo: { value: s.holo || 0 },
      uFib: { value: s.fib },
      uCav: { value: s.cav },
    });
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aG,aV,aF,aS;varying float vS;attribute vec3 aC;varying float vG,vV,vF;varying vec3 vC;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vS=aS;vV=aV;vF=aF;vC=aC;');
    q.fragmentShader = q.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vG,vV,vF;varying vec3 vC;varying float vS;uniform float uSoft,uHolo;uniform vec3 uHot,uCloth,uHair,uSkin2;uniform float uFib,uCav;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   float cl=smoothstep(.45,.55,max(vC.x,vC.y)),sc=smoothstep(.35,.65,vC.z);
   float groove=1.-smoothstep(.0,.55,vV);float isM=smoothstep(.02,.16,vV);
   float fw=fwidth(vF)*46.;float ln=(.5+.5*sin(vF*46.+sin(vF*17.)*1.5))*(1.-smoothstep(1.,3.,fw))*smoothstep(.15,.7,vV);
   float hot=smoothstep(.36,.6,vG)*abs(vS)*uSoft;vec3 skin=mix(diffuseColor.rgb,uHot,hot*.94);
   skin*=1.-uCav*.55*isM*groove*groove;skin*=1.-uFib*.42*pow(ln,3.);
   diffuseColor.rgb=mix(mix(skin,uHair,sc),mix(uCloth,uHot,smoothstep(.36,.6,vG)*max(0.,-vS)*.8),cl);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,max(cl,sc));')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uHot*hot*(1.-cl)*mix(.16,.75,uHolo);if(uHolo>.5){float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),1.7);float ed=smoothstep(.25,.0,abs(vV-.3))*isM;totalEmissiveRadiance+=vec3(.12,.42,1.)*(fr*1.5+ed*.45);}',
      );
  };
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  if (egg) {
    if (pose) {
      const o = pose.out.head,
        h0 = J[D.jn.indexOf(D.bones.find((b) => b.n === 'head').h)];
      egg.position
        .sub(new T.Vector3(...h0))
        .applyQuaternion(o.q)
        .add(o.at);
      egg.quaternion.copy(o.q);
    }
    const gr = new T.Group();
    gr.add(mesh, egg);
    return gr;
  }
  return mesh;
}
let headW, nbr, fold;
function boneSum(re) {
  const ok = D.bones.map((b) => {
    for (let x = b; x; x = x.p && B[x.p]) if (re.test(x.n)) return 1;
    return 0;
  });
  return Float32Array.from({ length: D.n }, (_, i) => {
    let s = 0;
    for (let k = 0; k < 4; k++) if (ok[D.si[i * 4 + k]]) s += D.sw[i * 4 + k];
    return s;
  });
}
const headWeights = () => boneSum(/^head$/);
/** Smooths the creases that bending leaves at the armpits and hips. */
export function relax(p) {
  if (!nbr) {
    const s = Array.from({ length: D.n }, () => new Set());
    for (let i = 0; i < D.tri.length; i += 3) {
      const [a, b, c] = [D.tri[i], D.tri[i + 1], D.tri[i + 2]];
      s[a].add(b).add(c);
      s[b].add(a).add(c);
      s[c].add(a).add(b);
    }
    nbr = s.map((x) => [...x]);
    const a = boneSum(/^upperarm01/),
      l = boneSum(/^upperleg01/);
    fold = [];
    for (let i = 0; i < D.n; i++) {
      const w = Math.max(4 * a[i] * (1 - a[i]), 4 * l[i] * (1 - l[i]));
      if (w > 0.08) fold.push([i, Math.min(1, w * 1.6)]);
    }
  }
  for (let it = 0; it < 22; it++) {
    const u = fold.map(([i, w]) => {
      let x = 0,
        y = 0,
        z = 0;
      const n = nbr[i];
      for (const j of n) {
        x += p[j * 3];
        y += p[j * 3 + 1];
        z += p[j * 3 + 2];
      }
      const k = 0.6 * w,
        m = 1 / n.length;
      return [p[i * 3] + (x * m - p[i * 3]) * k, p[i * 3 + 1] + (y * m - p[i * 3 + 1]) * k, p[i * 3 + 2] + (z * m - p[i * 3 + 2]) * k];
    });
    fold.forEach(([i], q) => {
      p[i * 3] = u[q][0];
      p[i * 3 + 1] = u[q][1];
      p[i * 3 + 2] = u[q][2];
    });
  }
}
let shown = [];
export function draw(objs, { style = 'paper', W = 400, H = 700, yaw = 0, pitch = 0.03, c = [0, 0.4, 0], h = 18.5 } = {}) {
  shown.forEach((o) => scene.remove(o));
  shown = objs;
  objs.forEach((o) => scene.add(o));
  const s = STYLE[style];
  scene.environmentIntensity = s.env;
  const set = (l, [i, col], az, el) => {
    l.intensity = i;
    l.color.set(col);
    const a = yaw + az;
    l.position.set(Math.sin(a) * Math.cos(el) * 25 + c[0], Math.sin(el) * 25 + c[1], Math.cos(a) * Math.cos(el) * 25 + c[2]);
    l.target.position.set(...c);
  };
  set(lights.key, s.key, -0.75, 0.75);
  set(lights.fill, s.fill, 0.9, 0.1);
  set(lights.rimL, s.rim, -2.4, 0.25);
  set(lights.rimR, s.rim, 2.4, 0.25);
  R.setSize(W, H, false);
  cam.aspect = W / H;
  cam.updateProjectionMatrix();
  const d = h / 2 / Math.tan((10 * Math.PI) / 180);
  cam.position.set(c[0] + Math.sin(yaw) * Math.cos(pitch) * d, c[1] + Math.sin(pitch) * d, c[2] + Math.cos(yaw) * Math.cos(pitch) * d);
  cam.lookAt(...c);
  R.render(scene, cam);
}
