// Draws the body on Home. It is loaded only when needed, because the 3D library is large.
// The body files in public/body are made by tools/figure. They hold six shapes for each starting body.

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Build, Muscle, Sex } from '../shared';
import { subdivide, topology, type Topology } from './subdivide';

/** The muscles in the order that the body files use. */
const ORDER: Muscle[] = [
  'chest', 'lats', 'upper_back', 'lower_back', 'front_delts', 'side_delts', 'rear_delts', 'biceps',
  'triceps', 'forearms', 'abs', 'obliques', 'quads', 'hamstrings', 'glutes', 'calves',
];

/** How far along each of the six shapes is. The two at 0.7 have the same body, standing and flexing. */
const STOPS = [-1, 0, 0.36, 0.7, 0.7, 1];

export interface Look {
  sex: Sex;
  build: Build;
  shape: number; // -1 (long time off) to 1 (fully built)
  size: Partial<Record<Muscle, number>>; // how developed each muscle is, 0 to 1
  glow: Partial<Record<Muscle, number>>; // how strongly it is lit, 0 to 1
}

interface Skin {
  ids: Uint8Array[]; // the one or two muscles at each point
  heights: Uint8Array[];
  edges: Uint8Array[];
  base: Uint8Array;
  cover: Uint8Array; // shorts, top, hair
  fibre: Float32Array;
}

async function unpack(path: string): Promise<Uint8Array> {
  const res = await fetch(`/body/${path}.bin`);
  if (!res.ok || !res.body) throw new Error(`Could not load ${path}`);
  return new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Loads a file once, and tries again next time if it failed. */
const files = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!files.has(key)) {
    const p = load();
    files.set(key, p);
    p.catch(() => files.delete(key));
  }
  return files.get(key) as Promise<T>;
}

const loadMesh = () => once('mesh', async () => topology(new Uint16Array((await unpack('mesh')).buffer)));

const loadSkin = (sex: Sex, n: number) =>
  once(sex, async (): Promise<Skin> => {
    const b = await unpack(sex);
    const part = (i: number) => b.subarray(i * n, i * n + n);
    const cover = new Uint8Array(n * 3);
    for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) cover[i * 3 + c] = part(7 + c)[i];
    const fibre = Float32Array.from(new Int16Array(b.slice(10 * n).buffer), (v) => v / 2000);
    return { ids: [part(0), part(1)], heights: [part(2), part(3)], edges: [part(4), part(5)], base: part(6), cover, fibre };
  });

const loadShapes = (sex: Sex, build: Build, points: number) =>
  once(`${sex}-${build}`, async () => {
    // Low bytes, then high bytes. Each shape is stored as the change from the one before it.
    const b = await unpack(`${sex}-${build}`);
    const half = b.length / 2;
    const shapes: Float32Array[] = [];
    const sum = new Int32Array(points * 3);
    for (let s = 0; s < STOPS.length; s++) {
      for (let c = 0; c < 3; c++) {
        for (let v = 0; v < points; v++) {
          const at = (s * 3 + c) * points + v;
          sum[v * 3 + c] += ((b[at] | (b[half + at] << 8)) << 16) >> 16;
        }
      }
      shapes.push(Float32Array.from(sum, (x) => x / 500));
    }
    return shapes;
  });

function normals(p: Float32Array, tri: Uint32Array): Float32Array {
  const n = new Float32Array(p.length);
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3;
    const b = tri[i + 1] * 3;
    const c = tri[i + 2] * 3;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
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

function skinMaterial() {
  const material = new MeshPhysicalMaterial({ color: 0xb4b8c0, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  material.onBeforeCompile = (s) => {
    s.uniforms.uHot = { value: new Color(0xf2501f) };
    s.uniforms.uCloth = { value: new Color(0x111318) };
    s.uniforms.uHair = { value: new Color(0x15161a) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aMuscle;attribute vec3 aCover;varying vec4 vMuscle;varying vec3 vCover;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMuscle=aMuscle;vCover=aCover;');
    // vMuscle holds: inside a lit muscle, how strongly it is lit, muscle height, position across the fibres.
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vMuscle;varying vec3 vCover;uniform vec3 uHot,uCloth,uHair;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float cloth=smoothstep(.45,.55,max(vCover.x,vCover.y)),hair=smoothstep(.35,.65,vCover.z);
        float onMuscle=smoothstep(.02,.16,vMuscle.z),groove=1.-smoothstep(0.,.55,vMuscle.z);
        float across=vMuscle.w*46.,line=.5+.5*sin(across+sin(vMuscle.w*17.)*1.5);
        line*=(1.-smoothstep(1.,3.,fwidth(across)))*smoothstep(.15,.7,vMuscle.z);
        float lit=smoothstep(.36,.6,vMuscle.x),hot=lit*abs(vMuscle.y);
        vec3 skin=mix(diffuseColor.rgb,uHot,hot*.94);
        skin*=(1.-.6*onMuscle*groove*groove)*(1.-.25*pow(line,3.));
        diffuseColor.rgb=mix(mix(skin,uHair,hair),mix(uCloth,uHot,lit*max(0.,-vMuscle.y)*.8),cloth);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,max(cloth,hair));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uHot*hot*(1.-cloth)*.16;');
  };
  return material;
}

class Figure {
  readonly canvas = document.createElement('canvas');
  private renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
  private scene = new Scene();
  private camera = new PerspectiveCamera(20, 1, 1, 200);
  private lights: [DirectionalLight, number, number][] = [];
  private body = new Mesh(new BufferGeometry(), skinMaterial());
  private bun = new Mesh(new SphereGeometry(0.42, 32, 24), new MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 }));
  private turn = 0;
  private latest = 0;

  constructor() {
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.scene.environment = new PMREMGenerator(this.renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.2;
    const add = (color: number, strength: number, around: number, up: number, shadow: boolean) => {
      const l = new DirectionalLight(color, strength);
      if (shadow) {
        l.castShadow = true;
        l.shadow.mapSize.set(1024, 1024);
        Object.assign(l.shadow.camera, { left: -11, right: 11, top: 12, bottom: -12, near: 1, far: 60 });
        l.shadow.bias = -0.0005;
        l.shadow.normalBias = 0.05;
        l.shadow.radius = 4;
      }
      this.scene.add(l, l.target);
      this.lights.push([l, around, up]);
    };
    add(0xffffff, 2.9, -0.75, 0.75, true);
    add(0xffffff, 0.3, 0.9, 0.1, false);
    add(0x5f8dff, 3.2, -2.4, 0.25, true);
    add(0x5f8dff, 3.2, 2.4, 0.25, true);
    const person = new Group();
    person.add(this.body, this.bun);
    for (const m of [this.body, this.bun]) m.castShadow = m.receiveShadow = true;
    this.scene.add(person);
    this.canvas.addEventListener('webglcontextrestored', () => this.draw());
  }

  /** Returns false when a newer look was asked for in the meantime. */
  async show(look: Look): Promise<boolean> {
    const mine = ++this.latest;
    const mesh = await loadMesh();
    const [skin, shapes] = await Promise.all([loadSkin(look.sex, mesh.total), loadShapes(look.sex, look.build, mesh.points)]);
    if (mine !== this.latest) return false;
    this.build(mesh, skin, shapes, look);
    this.draw();
    return true;
  }

  private build(mesh: Topology, skin: Skin, shapes: Float32Array[], look: Look) {
    const at = Math.max(-1, Math.min(1, look.shape));
    // The arms can't slide from hanging to flexing, so the pose changes at once at 0.7.
    const from = at >= 0.7 ? 4 : at >= 0.36 ? 2 : at >= 0 ? 1 : 0;
    const t = (at - STOPS[from]) / (STOPS[from + 1] - STOPS[from]);
    const p = subdivide(mesh, shapes[from].map((v, i) => v + (shapes[from + 1][i] - v) * t));
    const flat = normals(p, mesh.triangles);
    const n = mesh.total;
    const size = ORDER.map((m) => look.size[m] ?? 0);
    const glow = ORDER.map((m) => look.glow[m] ?? 0);
    const all = size.reduce((a, b) => a + b, 0) / size.length;
    const muscle = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      let height = skin.base[i] * all;
      let relief = (skin.base[i] / 35) * all;
      for (let k = 0; k < 2; k++) {
        const id = skin.ids[k][i];
        height = Math.max(height, skin.heights[k][i] * size[id]);
        relief = Math.max(relief, Math.min(1, skin.heights[k][i] / 80) * Math.min(1, size[id] * 1.4));
        const edge = skin.edges[k][i] / 255;
        if (glow[id] > 0 && edge > muscle[i * 4]) {
          muscle[i * 4] = edge;
          // Glutes are marked with a minus sign, because they should show through the shorts.
          muscle[i * 4 + 1] = ORDER[id] === 'glutes' ? -glow[id] : glow[id];
        }
      }
      muscle[i * 4 + 2] = relief;
      muscle[i * 4 + 3] = skin.fibre[i];
      const covered = Math.max(skin.cover[i * 3], skin.cover[i * 3 + 1]) / 255;
      const push = (height / 700) * (1 - covered * 0.85);
      for (let c = 0; c < 3; c++) p[i * 3 + c] += flat[i * 3 + c] * push;
    }
    const g = new BufferGeometry();
    g.setIndex(new BufferAttribute(mesh.triangles, 1));
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('normal', new BufferAttribute(normals(p, mesh.triangles), 3));
    g.setAttribute('aMuscle', new BufferAttribute(muscle, 4));
    g.setAttribute('aCover', new BufferAttribute(skin.cover, 3, true));
    this.body.geometry.dispose();
    this.body.geometry = g;

    // A hair bun, on the back of the head.
    this.bun.visible = look.sex === 'female';
    if (this.bun.visible) {
      let top = 0;
      for (let i = 1; i < mesh.points; i++) if (p[i * 3 + 1] > p[top * 3 + 1] && Math.abs(p[i * 3]) < 0.5) top = i;
      let back = top;
      for (let i = 0; i < mesh.points; i++) if (Math.abs(p[i * 3]) < 0.15 && Math.abs(p[top * 3 + 1] - 0.45 - p[i * 3 + 1]) < 0.15 && p[i * 3 + 2] < p[back * 3 + 2]) back = i;
      this.bun.position.set(0, p[back * 3 + 1], p[back * 3 + 2] - 0.2);
    }
  }

  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.draw();
  }

  /** Turns the body. 0 is the front and half a turn (π) is the back. */
  turnTo(angle: number) {
    this.turn = angle;
    this.draw();
  }

  private draw() {
    if (!this.body.geometry.index) return;
    const target = 0.55;
    const away = 19.6 / 2 / Math.tan((10 * Math.PI) / 180);
    const place = (o: { position: { set(x: number, y: number, z: number): unknown } }, angle: number, up: number, d: number) =>
      o.position.set(Math.sin(angle) * Math.cos(up) * d, target + Math.sin(up) * d, Math.cos(angle) * Math.cos(up) * d);
    place(this.camera, this.turn, 0.03, away);
    this.camera.lookAt(0, target, 0);
    for (const [light, around, up] of this.lights) {
      place(light, this.turn + around, up, 25);
      light.target.position.set(0, target, 0);
    }
    this.renderer.render(this.scene, this.camera);
  }
}

let figure: Figure | undefined;
/** One figure is kept for the whole visit, because phones limit how many 3D canvases a page can open. */
export const getFigure = () => (figure ??= new Figure());
