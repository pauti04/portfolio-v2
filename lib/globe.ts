// ----------------------------------------------------------------------------
// The maths behind the globe in the opening: an orthographic projection, the
// great-circle route, and a deliberately simplified set of coastlines drawn by
// hand for this page. Pure functions, no dependencies, no DOM, so the first
// frame is rendered at build and the same code redraws it when it's dragged.
// ----------------------------------------------------------------------------

export type LonLat = readonly [lon: number, lat: number];
type Vec = readonly [number, number, number];

export const SIZE = 600; // the drawing is SIZE × SIZE units
export const R = 276;
const C = SIZE / 2;
const RAD = Math.PI / 180;

// Coastlines, coarse on purpose. Longitudes past 180 carry on past the date line.
const LAND: LonLat[][] = [
  // Africa
  [[-17, 15], [-16, 20], [-13, 27], [-10, 30], [-6, 35.5], [0, 36], [10, 37], [11, 33.5], [20, 31], [25, 32], [32, 31], [34, 28], [37, 21], [40, 15], [43, 11.5], [51, 11.5], [48, 5], [43, -1], [40, -5], [40, -14], [35, -20], [35, -25], [32, -28], [27, -34], [18.5, -34], [15, -27], [12, -17], [13.5, -9], [9, -1], [9.5, 4], [4, 6], [-4, 5], [-8, 4.5], [-13, 8.5]],
  // Europe and Asia
  [[-9, 37], [-9, 43], [-2, 43.5], [-1, 46], [-4.5, 48.5], [2, 51], [8, 54], [8, 57], [10.5, 57.5], [10.5, 54.5], [18, 54.7], [21, 57], [24, 59], [29, 60], [23, 60], [21.5, 63], [25, 65.5], [21, 65.5], [17, 61.5], [18.5, 59.5], [16, 56.5], [13, 55.5], [11, 59], [6, 58.5], [5, 62], [13, 66.5], [19, 70], [27, 71], [33, 69.5], [41, 67], [38, 64], [44, 66], [44, 68.5], [54, 68.5], [60, 69], [68, 68.5], [69, 73], [80, 73], [87, 75], [104, 77.5], [113, 74], [130, 71], [140, 73], [160, 70], [170, 69.5], [180, 69], [190, 66], [180, 65], [178, 62.5], [170, 60], [163, 58], [162, 55], [157, 51], [155.5, 57], [163, 61.5], [155, 59], [142, 59], [135, 54.5], [141, 52], [139, 47], [132, 43], [129, 41], [129, 36], [126.5, 34.5], [126, 38], [121, 40], [118, 39], [122, 37], [119.5, 35], [122, 31], [121, 27], [117, 23.5], [110, 21], [108, 21.5], [106, 18.5], [109, 13], [107, 10.5], [105, 9], [105, 10.5], [100.5, 13.5], [99.5, 10], [103, 5], [104, 1.5], [101, 3], [98.5, 8], [98, 15], [94.5, 16], [91.5, 22.5], [88, 21.5], [82, 16.5], [80, 13.5], [79.8, 10], [77.5, 8], [74.8, 13.4], [73, 17], [72.8, 21], [69, 22.5], [66.5, 25.3], [57, 25.5], [56.5, 27], [51, 28], [48, 30], [50, 26.5], [51.5, 25], [56, 26], [59.5, 22.5], [55, 17.5], [45, 12.8], [43, 13.5], [39, 21.5], [35, 28], [34.5, 31], [36, 36], [30, 36.5], [27, 37], [26.5, 40], [31, 41.2], [41, 41.2], [37.5, 45], [34, 45], [30.5, 46], [28, 43], [28.5, 41], [24, 40.5], [23, 37], [20, 40], [13.5, 45.5], [13, 43.5], [18.3, 40], [16, 38], [12.5, 41.5], [9, 44.3], [3.5, 43.3], [0, 40], [-2, 37], [-5.5, 36]],
  // North and Central America
  [[-168, 66], [-156, 71], [-135, 69], [-115, 68], [-95, 68], [-82, 68], [-87, 64], [-94, 60], [-92, 57], [-82, 55], [-79.5, 51.5], [-79, 55], [-77, 62], [-70, 61], [-65, 59], [-57, 53], [-60, 50], [-66, 50], [-65, 47.5], [-61, 46], [-66, 44], [-70, 43.5], [-70.5, 41.5], [-74, 40.5], [-76, 37], [-75.7, 35.2], [-81, 31.5], [-80, 26], [-81.5, 25.5], [-83, 29.5], [-89, 30], [-94, 29.5], [-97.3, 27], [-97.5, 22], [-94.5, 18.2], [-91, 19], [-90, 21], [-87, 21.5], [-88.5, 16], [-83.5, 15], [-83.5, 10.5], [-79.5, 9.5], [-77.5, 8], [-80, 7.5], [-85.5, 10], [-92, 14.5], [-96, 15.8], [-105.5, 20], [-109, 25.5], [-114.5, 31.5], [-109.7, 23], [-115, 29.5], [-117.2, 32.7], [-121, 35], [-124, 40], [-124, 47], [-130, 54.5], [-139, 59.5], [-150, 60], [-160, 55.5], [-157, 58.5], [-165, 61.5], [-161, 64.5]],
  // South America
  [[-77, 8], [-72, 12], [-62, 10.5], [-52, 5], [-50, 0], [-44, -2.5], [-35, -6], [-39, -13], [-41, -22], [-48, -26], [-54, -34], [-58, -34.5], [-57, -38], [-62, -39], [-65, -43], [-66, -48], [-69, -52], [-68, -55], [-74, -52], [-75, -46], [-73.5, -38], [-71, -30], [-70, -18], [-76, -14], [-81, -5], [-80, 1]],
  // Greenland, Iceland, and the Canadian Arctic
  [[-55, 82], [-32, 83.5], [-18, 80], [-22, 72], [-25, 69.5], [-40, 65], [-44, 60], [-51, 63], [-53.5, 67.5], [-55, 71], [-60, 76], [-72, 78]],
  [[-24, 65.5], [-16, 66.5], [-14, 65], [-19, 63.4]],
  [[-80, 73.5], [-68, 70], [-62, 66.5], [-66, 62.5], [-73, 64.5], [-74, 68], [-88, 71]],
  [[-117, 73], [-105, 73], [-102, 69], [-115, 69.3]],
  [[-90, 81.5], [-65, 83], [-75, 78.5], [-88, 76.5]],
  // Britain and Ireland
  [[-5, 50], [1, 51], [1.5, 52.7], [-1.5, 55], [-3, 58.5], [-5.5, 57.5], [-3, 54], [-4.5, 52]],
  [[-10, 52], [-6, 52.2], [-6, 55], [-10, 54]],
  // Sri Lanka, Madagascar, Japan, the Philippines
  [[80, 9.5], [81.8, 7], [80.5, 6], [79.8, 8]],
  [[49, -12.5], [50, -16], [47, -25], [44, -24], [44, -17]],
  [[130, 31.5], [136, 33.5], [140.7, 35.5], [142, 40], [145, 43.5], [141.7, 45.3], [140, 41], [136.5, 37], [131, 34.5]],
  [[120.5, 18.5], [122, 16], [126, 7], [122, 7], [120, 14]],
  // Indonesia, New Guinea, Australia, New Zealand
  [[95.5, 5.5], [104, -2], [105.5, -5.8], [100.5, -1.5]],
  [[109, 1.5], [117, 7], [118, 1], [116, -4], [110, -3]],
  [[105.5, -6], [114, -7], [114, -8.4], [106, -7.5]],
  [[131, -1], [141, -2.6], [147, -6], [150, -10.5], [142, -9], [138, -8], [133, -4]],
  [[114, -22], [122, -18], [130, -12], [136, -12], [140.5, -17.5], [142.5, -11], [146, -19], [153, -26], [150, -37], [144, -38.5], [138, -34], [131, -31.5], [124, -33], [115.5, -34]],
  [[173, -34.5], [178, -38], [174, -41.5], [167, -46.5], [172, -40.5]],
  // Cuba and Hispaniola
  [[-84.5, 22], [-74.5, 20.2], [-78, 20], [-82, 23]],
  [[-74, 19.8], [-68.5, 18.6], [-74, 18.3]],
  // Antarctica
  [[-180, -78], [-150, -77], [-120, -74], [-100, -72], [-75, -72], [-60, -64], [-62, -75], [-35, -78], [-15, -72], [15, -70], [45, -67.5], [75, -69], [100, -66], [135, -66], [165, -71], [170, -78]],
];
const LAKES: LonLat[][] = [[[47, 45], [53, 46.5], [53, 42], [54, 37], [50, 37.5], [48.5, 41.5]]];

const toVec = ([lon, lat]: LonLat): Vec => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];

/** Insert points so no step is longer than `max` degrees. */
function densify(ring: LonLat[], max: number, closed: boolean): Vec[] {
  const out: Vec[] = [];
  const n = closed ? ring.length : ring.length - 1;
  for (let i = 0; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    // the short way round, so a ring about the pole closes on itself
    const dLon = ((b[0] - a[0] + 540) % 360) - 180;
    const dLat = b[1] - a[1];
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dLon), Math.abs(dLat)) / max));
    for (let s = 0; s < steps; s++)
      out.push(toVec([a[0] + (dLon * s) / steps, a[1] + (dLat * s) / steps]));
  }
  if (!closed) out.push(toVec(ring[ring.length - 1]));
  return out;
}

/** Great circle from a to b, lifted off the surface in the middle. */
function arc(a: LonLat, b: LonLat, lift: number, steps: number): Vec[] {
  const p = toVec(a);
  const q = toVec(b);
  const angle = Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = Math.sin((1 - t) * angle) / Math.sin(angle);
    const v = Math.sin(t * angle) / Math.sin(angle);
    const h = 1 + lift * Math.sin(Math.PI * t);
    return [(p[0] * u + q[0] * v) * h, (p[1] * u + q[1] * v) * h, (p[2] * u + q[2] * v) * h] as const;
  });
}

const LAND_V = LAND.map((r) => densify(r, 4, true));
const LAKES_V = LAKES.map((r) => densify(r, 4, true));
const GRID_V: Vec[][] = [
  ...Array.from({ length: 12 }, (_, i) => i * 30 - 180).map((lon) =>
    Array.from({ length: 33 }, (_, j) => toVec([lon, j * 5 - 80])),
  ),
  ...[-60, -30, 0, 30, 60].map((lat) =>
    Array.from({ length: 73 }, (_, j) => toVec([j * 5 - 180, lat])),
  ),
];

export type View = { lon: number; lat: number };

/** Rotate a point so the view's centre faces the reader: x right, y up, z out. */
function turner({ lon, lat }: View) {
  const [sl, cl] = [Math.sin(lon * RAD), Math.cos(lon * RAD)];
  const [sp, cp] = [Math.sin(lat * RAD), Math.cos(lat * RAD)];
  return ([x, y, z]: Vec): Vec => {
    const fwd = x * cl + y * sl;
    return [y * cl - x * sl, z * cp - fwd * sp, z * sp + fwd * cp];
  };
}

const xy = (x: number, y: number) => `${(C + x * R).toFixed(1)} ${(C - y * R).toFixed(1)}`;

/** A filled shape. Points over the horizon are pulled to the edge of the disc. */
function shape(ring: Vec[], turn: (v: Vec) => Vec): string {
  let seen = false;
  const pts = ring.map((v) => {
    const [x, y, z] = turn(v);
    if (z >= 0) {
      seen = true;
      return xy(x, y);
    }
    const d = Math.hypot(x, y) || 1;
    return xy(x / d, y / d);
  });
  return seen ? `M${pts.join("L")}Z` : "";
}

/** A line, broken wherever the globe itself is in the way. */
function line(pts: Vec[], turn: (v: Vec) => Vec): string {
  let d = "";
  let down = false;
  for (const v of pts) {
    const [x, y, z] = turn(v);
    const visible = z >= 0 || Math.hypot(x, y) > 1;
    if (visible) d += `${down ? "L" : "M"}${xy(x, y)}`;
    down = visible;
  }
  return d;
}

export type Drawing = {
  land: string;
  lakes: string;
  grid: string;
  route: string;
  stops: { x: number; y: number; visible: boolean }[];
};

/** Points on the short first leg and the long second one. */
const STEPS = [8, 72];

/** Where you are on the ground, `p` of the way (0 to 1) from a to b. */
export function between(a: LonLat, b: LonLat, p: number): LonLat {
  const steps = 60;
  const [x, y, z] = arc(a, b, 0, steps)[Math.round(p * steps)];
  return [Math.atan2(y, x) / RAD, Math.asin(z) / RAD];
}

/**
 * Everything on the globe, for one view of it. `done` says how much of each leg
 * to draw, 0 to 1; left out, the whole route is there.
 */
export function draw(view: View, stops: LonLat[], done: number[] = [1, 1]): Drawing {
  const turn = turner(view);
  const legs = stops.slice(1).flatMap((b, i) => {
    const steps = STEPS[i];
    const shown = Math.round(done[i] * steps);
    return shown > 0 ? [arc(stops[i], b, i === 0 ? 0.02 : 0.2, steps).slice(0, shown + 1)] : [];
  });
  return {
    land: LAND_V.map((r) => shape(r, turn)).join(""),
    lakes: LAKES_V.map((r) => shape(r, turn)).join(""),
    grid: GRID_V.map((g) => line(g, turn)).join(""),
    route: legs.map((l) => line(l, turn)).join(""),
    stops: stops.map((s) => {
      const [x, y, z] = turn(toVec(s));
      return {
        x: Number((C + x * R).toFixed(1)),
        y: Number((C - y * R).toFixed(1)),
        visible: z > 0,
      };
    }),
  };
}
