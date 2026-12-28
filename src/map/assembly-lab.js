import { table, iron, ink, porcelain } from "./interior-furniture.js";

const steel = 0xa9afb6,
  shade = 0x535961,
  hose = 0x252731,
  orange = 0xf27032,
  yellow = 0xf4bd22,
  trim = 0x943642;

export function assemblySymbols({ w, d, line, rect, circle, monitor }, type) {
  switch (type) {
    case "extractor":
      rect(0, -0.144, w - 0.037, 0.706);
      line(-w / 2 + 0.047, -0.264, w / 2 - 0.047, -0.264);
      monitor(-0.041, -0.183, 0.419, 0.223, 0.329, 0.112);
      rect(0.387, -0.063, 0.172, 0.22);
      line(-0.223, -0.417, -0.422, -0.271);
      line(-0.422, -0.271, -0.351, 0.012);
      circle(-0.35, 0.029, 0.084);
      circle(0, 0.331, 0.134);
      break;
    case "window":
      for (const x of [-1.422, -0.802])
        monitor(x, -0.202, 0.431, 0.283, 0.372, 0.115);
      rect(0.313, -0.019, 0.723, 0.522);
      line(-0.03, 0.128, 0.653, 0.128);
      rect(1.285, -0.016, 0.653, 0.545);
      rect(1.285, -0.016, 0.428, 0.379);
      break;
    case "tools":
      rect(0, 0.161, w - 0.047, d - 0.381);
      for (const z of [-0.258, 0.228, 0.655]) {
        rect(-0.071, z, 0.363, 0.353);
        circle(-0.085, z, 0.065);
      }
      circle(0, -0.747, 0.128);
      break;
    case "parts":
      for (let j = 1; j < 6; j++) {
        const x = w * (j / 6 - 0.5);
        line(x, -d / 2 + 0.03, x, d / 2 - 0.03);
      }
      break;
    case "locker":
      line(0, -d / 2 + 0.03, 0, d / 2 - 0.03);
      break;
    case "basin":
      rect(0, 0.036, w - 0.143, d - 0.232);
      line(-0.023, -0.207, -0.023, -0.021);
      break;
  }
}
function terminal({ box }, x, z) {
  box(x, 0.908, z, 0.044, 0.264, 0.052, steel);
  box(x, 1.087, z, 0.432, 0.25, 0.047, hose);
  box(x, 1.087, z + 0.025, 0.407, 0.222, 0.009, ink);
  box(x, 0.79, z + 0.261, 0.345, 0.029, 0.108, hose);
}
function perch({ box, round }, v) {
  round(0, 0.482, v, 0.139, 0.043, hose);
  round(0, 0.265, v, 0.025, 0.398, iron);
  for (let i = 0; i < 3; i++)
    box(0, 0.069, v, 0.308, 0.038, 0.031, steel, (i * Math.PI) / 3);
}
function extractor(frame) {
  const { w, box, round, beam, taper } = frame;
  table(frame, 0, -0.144, w - 0.037, 0.706, shade);
  box(0, 0.751, 0.206, w - 0.037, 0.031, 0.013, trim);
  box(0, 1.084, -0.449, w - 0.034, 0.65, 0.045, steel);
  box(0, 1.4, -0.332, w - 0.046, 0.034, 0.281, shade);
  for (const s of [-1, 1]) {
    box(s * (w / 2 - 0.056), 1.376, -0.368, 0.043, 1.36, 0.061, steel);
    box(s * (w / 2 - 0.056), 2.032, -0.181, 0.047, 0.059, 0.431, steel);
  }
  box(0, 2.025, -0.014, w - 0.042, 0.063, 0.088, steel);
  box(0, 1.983, 0.009, w - 0.121, 0.023, 0.063, porcelain);
  for (const x of [-0.244, 0.188]) {
    box(x, 1.512, -0.331, 0.344, 0.192, 0.219, porcelain);
    box(x - 0.056, 1.511, -0.217, 0.179, 0.115, 0.019, iron);
    for (const a of [0.072, 0.123])
      box(x + a, 1.507, -0.216, 0.027, 0.074, 0.014, shade);
  }
  terminal(frame, -0.041, -0.183);
  box(0.388, 0.919, -0.063, 0.168, 0.295, 0.223, orange);
  box(0.388, 0.982, 0.057, 0.122, 0.075, 0.018, ink);
  box(0.357, 0.801, 0.112, 0.252, 0.058, 0.159, ink);
  perch(frame, 0.331);

  // The duct turns over the shelf. Its dark intake hangs to one
  // side of the screen and stays within the bench footprint.
  const path = [
    [-0.227, 1.864, -0.427],
    [-0.273, 2.096, -0.423],
    [-0.342, 2.269, -0.326],
    [-0.413, 2.291, -0.182],
    [-0.442, 2.163, -0.056],
    [-0.382, 1.892, 0.011],
    [-0.35, 1.761, 0.052],
  ];
  for (let i = 1; i < path.length; i++)
    beam(path[i - 1], path[i], 0.105, i === 2 || i === 5 ? yellow : hose);
  box(-0.223, 1.868, -0.441, 0.229, 0.157, 0.112, hose);
  round(-0.351, 1.744, 0.052, 0.058, 0.076, hose);
  taper(-0.35, 1.636, 0.096, 0.199, 0.172, 0.189, hose);
  round(-0.35, 1.544, 0.096, 0.117, 0.032, ink);
}

export function assemblyFurniture(frame, type) {
  const { w, d, box, round } = frame;
  switch (type) {
    case "extractor":
      extractor(frame);
      break;
    case "window":
      table(frame, 0, 0, w - 0.043, d - 0.056, porcelain);
      for (const x of [-1.422, -0.802]) terminal(frame, x, -0.202);
      box(-0.335, 0.928, -0.187, 0.421, 0.304, 0.225, orange);
      box(0.313, 0.855, -0.023, 0.723, 0.176, 0.51, shade);
      box(0.313, 1.056, -0.032, 0.679, 0.236, 0.448, ink);
      box(0.313, 1.194, -0.074, 0.601, 0.062, 0.348, shade);
      box(0.313, 0.923, 0.241, 0.498, 0.029, 0.025, steel);
      box(1.285, 0.842, -0.017, 0.662, 0.143, 0.539, porcelain);
      box(1.285, 0.939, -0.017, 0.428, 0.053, 0.379, shade);
      for (const x of [1.046, 1.513])
        box(x, 1.089, -0.02, 0.044, 0.455, 0.059, steel);
      box(1.285, 1.31, -0.02, 0.586, 0.075, 0.073, steel);
      box(1.354, 1.304, -0.009, 0.12, 0.228, 0.102, 0x2d6694);
      box(1.166, 1.183, -0.267, 0.365, 0.239, 0.05, ink);
      break;
    case "tools":
      table(frame, 0, 0.161, w - 0.047, d - 0.381, porcelain);
      for (const [j, z] of [-0.258, 0.228, 0.655].entries()) {
        box(-0.071, 0.819, z, 0.36, 0.093, 0.335, shade);
        round(-0.07, 0.999, z + 0.085, 0.024, 0.336, steel);
        box(-0.07, 1.119, z, 0.132, 0.123, 0.257, j === 1 ? iron : yellow);
        round(-0.07, 1.01, z - 0.09, 0.025, 0.134, iron);
      }
      perch(frame, -0.75);
      break;
    case "locker":
    case "parts": {
      const bins = type === "parts";
      box(0, 0.877, -0.052, w - 0.028, 1.751, d - 0.132, steel);
      const n = bins ? 6 : 2,
        rows = bins ? 10 : 1;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const x = w * ((i + 0.5) / n - 0.5),
            y = 0.057 + (1.645 * (j + 0.5)) / rows;
          box(
            x,
            y,
            d / 2 - 0.073,
            w / n - 0.029,
            1.635 / rows - 0.022,
            0.103,
            bins ? 0x204597 : 0x90979e,
          );
          box(
            bins ? x : x * 0.215,
            y,
            d / 2 - 0.017,
            0.061,
            0.032,
            0.019,
            iron,
          );
        }
      break;
    }
    case "basin":
      box(0, 0.423, 0, w - 0.067, 0.813, d - 0.072, 0xd4cbb1);
      box(0, 0.851, 0, w - 0.029, 0.053, d - 0.048, porcelain);
      box(0, 0.884, 0.036, w - 0.143, 0.018, d - 0.232, steel);
      round(-0.022, 0.972, -0.209, 0.022, 0.198, iron);
      box(-0.023, 1.051, -0.11, 0.035, 0.034, 0.208, iron);
      break;
  }
}
