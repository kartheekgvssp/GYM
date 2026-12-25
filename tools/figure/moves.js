import * as P from './pose.js';
const { euler } = P;
const L = (a, b, t) => a + (b - a) * t,
  rad = Math.PI / 180;
const FY = -7.47;
// t runs from 0 (start) to 1 (end of the movement)
export const MOVES = {
  curl: {
    glow: { biceps: 1, forearms: 0.45 },
    yaw: 0.55,
    h: 20,
    pose: (t) => {
      const a = (12 + t * 122) * rad;
      return {
        arms: {
          both: {
            hand: [0.32 + 0.1 * Math.sin(a), -2.46 - 2.66 * Math.cos(a), -0.05 + 0.2 * t + 2.66 * Math.sin(a)],
            pole: [0.12, -1, -0.7],
            palm: [0, Math.sin(a), Math.cos(a)],
            grip: 1,
          },
        },
      };
    },
  },
  press: {
    glow: { front_delts: 1, side_delts: 0.6, triceps: 0.5 },
    yaw: 0.35,
    h: 24,
    c: [0, 1.9, 0],
    pose: (t) => ({
      arms: { both: { hand: [L(1.5, 0.75, t * t), L(0.75, 4.95, t), L(0.45, 0.1, t)], pole: [0.9, -1, 0.05], palm: [0, 0.05, 1], grip: 1, lift: L(4, 20, t) } },
    }),
  },
  lateral: {
    glow: { side_delts: 1 },
    yaw: 0.35,
    h: 24,
    pose: (t) => {
      const a = (9 + t * 80) * rad;
      return {
        arms: {
          both: {
            hand: [5.02 * Math.sin(a), -5.02 * Math.cos(a), 0.35 + 0.35 * t],
            pole: [-0.25 * t, 0.25 * t, -1],
            palm: [-Math.cos(a), -Math.sin(a), 0.05],
            grip: 1,
            lift: 12 * t,
          },
        },
      };
    },
  },
  squat: {
    glow: { quads: 1, glutes: 0.6 },
    yaw: 0.7,
    h: 20,
    one: 1,
    pose: (t) => ({
      pelvis: [0, L(0.02, -3.55, t), L(0, -1.9, t)],
      pelvisQ: euler(L(0, 30, t)),
      chestQ: euler(L(2, 24, t)),
      headQ: euler(L(0, 6, t)),
      arms: { both: { hand: [-1.62, -1.55, 2.0], pole: [0.55, -1, -0.2], palm: [-1, 0.12, 0.15], grip: 0.7 } },
      legs: { both: { foot: [1.65, FY, 0], toe: [0.55, 0, 1], pole: [0.55, 0, 1] } },
    }),
  },
  lunge: {
    glow: { quads: 1, glutes: 0.6 },
    yaw: 1.05,
    h: 20,
    pose: (t) => ({
      pelvis: [0, L(-0.55, -3.1, t), L(-0.2, -0.1, t)],
      chestQ: euler(4),
      arms: { both: { hand: [0.42, -5, 0.2], palm: [-1, 0, 0.1], grip: 1 } },
      legs: {
        R: { foot: [1.0, FY, 2.3], toe: [0.08, 0, 1], pole: [0.05, 0, 1] },
        L: { foot: [1.0, -6.75, -3.1], toe: [0.05, -0.72, 0.7], up: [0, 0.7, 0.72], toeBend: 1, pole: [0.05, -0.4, 1] },
      },
    }),
  },
  rdl: {
    glow: { hamstrings: 1, glutes: 0.7, lower_back: 0.4 },
    yaw: 1.85,
    h: 20,
    pose: (t) => ({
      pelvis: [0, L(0.04, -0.35, t), L(0, -1.75, t)],
      pelvisQ: euler(L(0, 72, t)),
      chestQ: euler(L(0, 78, t)),
      headQ: euler(L(0, 52, t)),
      arms: { both: { abs: 1, hand: [L(0.3, -0.35, t), L(-5.05, -5.0, t), L(0.75, 0.15, t)], pole: [0.4, 0, -1], palm: [0, 0, -1], grip: 1 } },
      legs: { both: { foot: [1.25, FY, 0], pole: [0.2, 0, 1] } },
    }),
  },
  hammer: {
    glow: { biceps: 1, forearms: 0.45 },
    yaw: 0.75,
    h: 20,
    pose: (t) => {
      const a = (10 + t * 118) * rad;
      return {
        arms: {
          both: { hand: [0.32, -2.46 - 2.66 * Math.cos(a), -0.05 + 0.2 * t + 2.66 * Math.sin(a)], pole: [0.12, -1, -0.7], palm: [-1, 0, 0.05], grip: 1 },
        },
      };
    },
  },
  bench: {
    glow: { chest: 1, front_delts: 0.5, triceps: 0.5 },
    yaw: 0.95,
    pitch: 0.3,
    h: 20,
    c: [0, -2.1, -1.6],
    props: () => P.bench({ z0: -7.6, z1: 0.9 }),
    pose: (t) => ({
      pelvis: [0, -3.72, 0],
      pelvisQ: euler(-90),
      chestQ: euler(-88),
      headQ: euler(-84),
      arms: { both: { hand: [L(1.35, 0.15, t), L(-1.1, -0.1, t), L(0.75, 5.0, t)], pole: [1, -0.6, -0.9], palm: [0, -1, 0], grip: 1 } },
      legs: { both: { foot: [1.9, FY, 3.1], pole: [0.35, 1, 0.6], toe: [0.4, 0, 1] } },
    }),
  },
  incline: {
    glow: { chest: 1, front_delts: 0.6, triceps: 0.4 },
    yaw: 0.95,
    pitch: 0.18,
    h: 21,
    c: [0, -0.9, -0.6],
    props: () => P.bench({ hinge: -0.7, z1: 1.5, back: 36 }),
    pose: (t) => ({
      pelvis: [0, -3.65, 0.35],
      pelvisQ: euler(-48),
      chestQ: euler(-52),
      headQ: euler(-42),
      arms: { both: { hand: [L(1.35, 0.15, t), L(-0.6, 0.9, t), L(0.8, 4.9, t)], pole: [1, -0.7, -0.8], palm: [0, -1, 0.1], grip: 1 } },
      legs: { both: { foot: [1.9, FY, 4.0], pole: [0.35, 1, 0.5], toe: [0.4, 0, 1] } },
    }),
  },
  row: {
    glow: { lats: 1, upper_back: 0.5, biceps: 0.45 },
    yaw: -1.15,
    pitch: 0.22,
    h: 18,
    c: [0, -2.8, 1.2],
    one: 'R',
    props: () => P.bench({ x: 1.0, top: -3.95, z0: -3.6, z1: 5.2 }),
    pose: (t) => ({
      pelvis: [0, -0.7, 0.1],
      pelvisQ: euler(74),
      chestQ: euler(80, 0, L(-2, 5, t)),
      headQ: euler(58),
      arms: {
        L: { world: [1.6, -3.55, 4.5], pole: [0.6, 0, -0.6], palm: [0, -1, 0], bend: 0, grip: 0.05 },
        R: { abs: 1, hand: [L(0.05, 0.2, t), L(-5.0, -1.05, t), L(0.2, -2.25, t)], pole: [0.25, 1, -1], palm: [-1, 0, 0], grip: 1 },
      },
      legs: {
        L: { foot: [1.05, -3.55, -4.0], pole: [0, -1, 0.75], toe: [0, -0.15, -1], up: [0, -1, 0.15] },
        R: { foot: [1.35, FY, -0.9], pole: [0.25, 0, 1] },
      },
    }),
  },
  triceps: {
    glow: { triceps: 1 },
    yaw: 0.8,
    h: 24,
    c: [0, 1.9, 0],
    one: 1,
    pose: (t) => ({
      arms: {
        both: {
          hand: [-1.62, L(2.15, 4.75, t), L(-2.05, -0.1, t)],
          pole: [0.35, L(1, 0.4, t), L(0.9, 0.8, t)],
          palm: [-0.8, L(-0.2, 0.5, t), L(0.5, 0, t)],
          grip: 0.6,
          lift: 22,
        },
      },
    }),
    axis: (t) => [0, Math.cos((1 - t) * 0.9), -Math.sin((1 - t) * 0.9)],
  },
  reversefly: {
    glow: { rear_delts: 1, upper_back: 0.6 },
    yaw: 0.55,
    pitch: 0.3,
    h: 20,
    c: [0, -1.2, 0.8],
    pose: (t) => {
      const a = (4 + t * 82) * rad;
      return {
        pelvis: [0, -0.5, -1.5],
        pelvisQ: euler(68),
        chestQ: euler(72),
        headQ: euler(40),
        arms: {
          both: {
            abs: 1,
            hand: [4.9 * Math.sin(a) - 0.2 * (1 - t), -4.9 * Math.cos(a), 0.3],
            pole: [0.2, 0.6, -0.8],
            palm: [-Math.cos(a), -Math.sin(a), 0],
            grip: 1,
          },
        },
        legs: { both: { foot: [1.3, FY, 0], pole: [0.25, 0, 1] } },
      };
    },
  },
  bulgarian: {
    glow: { quads: 1, glutes: 0.6, hamstrings: 0.4 },
    yaw: 1.1,
    h: 20,
    c: [0, 0.5, -1],
    props: () => {
      const b = P.bench({ x: 0, top: -4.3, z0: -6.2, z1: -3.4 });
      return b;
    },
    pose: (t) => ({
      pelvis: [0, L(-0.45, -2.75, t), L(-0.35, -0.55, t)],
      pelvisQ: euler(L(4, 14, t)),
      chestQ: euler(L(6, 16, t)),
      headQ: euler(4),
      arms: { both: { abs: 1, hand: [0.45, -5, 0.2], palm: [-1, 0, 0.1], grip: 1 } },
      legs: {
        R: { foot: [1.0, FY, 1.6], toe: [0.08, 0, 1], pole: [0.05, 0, 1] },
        L: { foot: [1.0, -3.75, -3.9], toe: [0, -0.25, -1], up: [0, -1, 0.25], pole: [0.05, -1, 0.7] },
      },
    }),
  },
};
export function move(H, T, id, t, opt = {}) {
  const m = MOVES[id];
  const f = P.makePose(m.pose(t));
  const o = [H.body({ sex: 'male', m: 0.9, w: -0.1, level: 1, glow: m.glow, style: 'paper', pose: f, ...opt })];
  if (m.props) o.push(...m.props());
  if (m.one === 'R') o.push(...P.dumbbell(f.out.R.grip, f.out.R.axis));
  else if (m.one) {
    const a = f.out.L.grip.clone().add(f.out.R.grip).multiplyScalar(0.5);
    a.y += 0.0;
    o.push(...P.dumbbell(a, new T.Vector3(...(m.axis ? m.axis(t) : [0, 1, 0])), 1.1));
  } else for (const S of 'LR') o.push(...P.dumbbell(f.out[S].grip, f.out[S].axis));
  return o;
}
