// These are recognition aids, not floor plans. Draw only the street-facing
// parts visible in the university campus gallery, cropped around the entrance.
// Rendered off-line so the directory needs no second WebGL context on phones.
import * as T from "three";
import { addTrees } from "../../src/map/site-landscape.js";
import { landmarkKit } from "../../src/map/landmark-kit.js";

const glass = [0x536d7f, 0x7495a8, 0x5d8195, 0x90adbb, 0x425d70];
const trim = 0xe7ebe8,
  metal = 0x556371,
  dark = 0x283644;
function frontage(name) {
  const { box, round, sign, sphere, cone, finish } = landmarkKit(name);
  const firs = [];
  let seed = 977;
  const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  function pane(x, y, width, height, columns, z = 0, frame = trim, bar = 0) {
    box(x, y, z + 0.05, width + 0.18, height + 0.2, 0.15, frame);
    const step = width / columns;
    for (let i = 0; i < columns; i++) {
      const tone = glass[Math.floor(random() * glass.length)];
      const left = x - width / 2 + i * step;
      box(left + step / 2, y, z + 0.12, step - 0.065, height, 0.065, tone);
      const reflection = new T.Color(tone)
        .lerp(new T.Color(0xd0edf7), 0.33)
        .getHex();
      box(
        left + step / 2,
        y + height * 0.29,
        z + 0.154,
        step - 0.066,
        height * 0.42,
        0.007,
        reflection,
      );
      box(
        left + step / 2,
        y + height * 0.31,
        z + 0.159,
        step - 0.075,
        0.031,
        0.009,
        0xacc5cc,
      );
    }
    if (bar) box(x, y + height * bar, z + 0.165, width, 0.07, 0.07, frame);
    box(x, y - height / 2 - 0.07, z + 0.13, width + 0.23, 0.07, 0.31, frame);
  }
  function doors(x, z, width, base, count, frame) {
    const w = width / count;
    const high = 2.28,
      y = base + high / 2;
    for (let i = 0; i < count; i++) {
      const left = x - width / 2 + i * w,
        mid = left + w / 2;
      const handle = left + (i % 2 === 0 ? 0.8 : 0.2) * w;
      box(mid, y, z, w, high, 0.11, frame);
      box(mid, y + 0.17, z + 0.06, w - 0.14, high - 0.53, 0.06, 0x293f4d);
      box(mid, y + 0.68, z + 0.098, w - 0.15, 0.68, 0.022, 0x405964);
      box(handle, y - 0.1, z + 0.177, 0.058, 0.59, 0.08, 0xf3d9b2);
      if (i === 1 || i === count - 2)
        box(mid, y + 0.29, z + 0.124, 0.24, 0.31, 0.033, 0xedece3);
      if (i === 0 || i === count - 1)
        box(mid, y + 0.26, z + 0.142, 0.15, 0.15, 0.046, 0xf9bd29);
    }
  }
  function steps(width, n = 4, z = 0) {
    for (let i = 0; i < n; ++i)
      box(
        0,
        0.075 * (i + 1),
        z + (n - i) * 0.18,
        width - i * 0.15,
        0.15 * (i + 1),
        (n - i) * 0.36,
        i % 2 ? 0xa5abb1 : 0xc2c5c6,
      );
  }
  function flowers(x, z) {
    box(x, 0.24, z, 1.58, 0.48, 0.68, 0xeee9dd);
    box(x, 0.49, z, 1.44, 0.05, 0.57, 0x704c37);
    for (let i = -2; i <= 2; ++i) {
      sphere(x + i * 0.27, 0.58, z, 0.21, 0x48683b);
      sphere(
        x + i * 0.27,
        0.72 + random() * 0.08,
        z + 0.04,
        0.121,
        i % 2 ? 0xffbe48 : 0xe45838,
      );
    }
  }
  function brick(x, z, width, height, colors) {
    box(x, height / 2, z - 2, width, height, 4, colors[0]);
    // Alternating running bond at the scale of the final small illustration.
    for (let j = 0; j < height / 0.21; j++) {
      const y = j * 0.21 + 0.095;
      for (let i = 0; i < width / 0.54 - 1; ++i) {
        const tint = colors[Math.floor(random() * colors.length)];
        box(
          x - width / 2 + 0.27 + i * 0.54 + (j % 2) * 0.27,
          y,
          z + 0.007,
          0.515,
          0.19,
          0.015,
          tint,
        );
      }
    }
  }
  function tree(x, z, h) {
    round(x, h * 0.27, z, 0.175, h * 0.54, 0x684d3e);
    for (let i = 0; i < 50; i++) {
      const a = i * 2.39,
        b = random() * 1.7 + 0.3;
      sphere(
        x + Math.cos(a) * b,
        h * 0.8 + (random() - 0.5) * 2.65,
        z + Math.sin(a) * b,
        0.58 + random() * 0.86,
        [0x658856, 0x528564, 0x90ab5a, 0x8db653][i % 4],
      );
    }
  }
  function spruce(x, z, h) {
    if (h > 4) {
      firs.push([x, z, h]);
      return;
    }
    for (let i = 0; i < 8; i++) {
      const radius = h * (0.04 + (8 - i) * 0.024);
      cone(
        x,
        (h * (i + 2.25)) / 11,
        z,
        radius,
        h * 0.34,
        i % 2 ? 0x3f785c : 0x305e50,
      );
      for (let j = 0; j < 7; j++) {
        const a = 2.4 * j + i;
        cone(
          x + Math.cos(a) * radius * 0.74,
          (h * (i + 1.47 + random() * 0.45)) / 11,
          z + Math.sin(a) * radius * 0.74,
          0.28 * radius,
          0.24 * h,
          random() < 0.45 ? 0x4f8067 : 0x447155,
          a,
        );
      }
    }
  }
  function path() {
    box(0, -0.17, 5, 55, 0.32, 19, 0xc0c2bd);
    for (let i = -19; i <= 19; i += 2)
      box(i, -0.01, 6, 0.019, 0.012, 16, 0x777878);
    for (let j = 1; j <= 11; j += 1.2)
      box(0, -0.009, j, 44, 0.012, 0.02, 0x777878);
  }
  path();
  return {
    box,
    sign,
    spruce,
    tree,
    pane,
    doors,
    steps,
    flowers,
    brick,
    finish() {
      const group = finish();
      addTrees(group, firs);
      return group;
    },
  };
}

export function directoryFacade(site) {
  const {
    box,
    sign,
    spruce,
    tree,
    pane,
    doors,
    steps,
    flowers,
    brick,
    finish,
  } = frontage(site);
  if (site === "sg-22") {
    brick(0, 0, 49, 15, [0xaf7963, 0xb87e68, 0x9f715f, 0xbb856a, 0xc49373]);
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 3; j++)
        pane(i * 4.6, 5.25 + 3.1 * j, 3.33, 1.42, 4, 0, 0x897970);
    for (const dir of [-1, 1]) {
      pane(dir * 12, 2.1, 3.85, 1.5, 5);
      box(dir * 6.04, 1.8, 0.24, 6.65, 3, 0.48, 0xf2d88f);
      pane(dir * 6.04, 2.12, 3.7, 1.48, 5, 0.5, 0xb9a687);
      box(dir * 3.42, 2.55, 0.55, 0.72, 0.69, 0.08, 0x51412e);
    }
    box(0, 0.37, 0, 48, 0.74, 0.36, 0x655455);
    box(0, 2.22, 0.55, 5.4, 3.28, 1.1, 0x6a3d24);
    for (let i = -2; i <= 2; i++) {
      pane(i * 0.98, 2.5, 0.75, 1, 1, 1.08, 0x814722);
      pane(i * 0.98, 3.42, 0.75, 0.49, 1, 1.08, 0x7d4827);
      box(i * 0.98 + 0.27, 1.65, 1.22, 0.07, 0.45, 0.08, 0xd4b485);
    }
    box(0, 4, 0.63, 19.5, 0.32, 5.6, 0xc6c6bf);
    box(0, 4.14, 0.63, 19.5, 0.075, 5.7, 0xf1eee7);
    steps(12, 4, 0.99);
    for (const x of [-7, -2.5, 2.5, 7]) flowers(x, 5.7);
    tree(-12.4, 4, 7.8);
    tree(12.2, 3.85, 9.3);
  } else if (site === "sh-23") {
    box(0, 6, -3.3, 36, 14, 4.9, 0xafa695);
    for (let i = -10; i <= 10; i++)
      for (let j = 0; j < 12; j++) {
        box(
          1.63 * i,
          j * 1.03 + 0.5,
          -0.4,
          1.61,
          1.01,
          0.8,
          j < 2 ? 0x817e79 : j % 3 === 0 ? 0xc0b7ad : 0xc9bfb3,
        );
      }
    for (const side of [-1, 1]) {
      const x = side * 3.53;
      for (let i = 0; i < 5; i++)
        box(
          x + side * i * 0.216,
          5.6,
          0.19 - i * 0.043,
          0.23,
          11.2,
          0.83 - i * 0.084,
          0xd1c2b2,
        );
      for (let i = 0; i < 3; i++)
        pane(side * (6.85 + i * 3.83), 6.63, 2.31, 3.8, 3, 0, trim, 0.2);
      for (let i = 0; i < 2; i++)
        pane(side * (7.04 + i * 4.1), 2.27, 2.3, 2.1, 3, 0, metal);
      flowers(side * 3.13, 1.85);
      box(side * 1.88, 2.39, 0.15, 0.65, 0.76, 0.14, 0x9e7235);
    }
    pane(0, 7.85, 6.34, 4.57, 6, 0, trim, -0.2);
    pane(0, 1.63, 3.16, 3, 4, 0.16, 0xa7afb5, 0.31);
    doors(0, 0.39, 3.16, 0, 4, 0xa7afb5);
    box(0, 3.98, 0.83, 8.78, 0.53, 2.75, 0x89857a);
    box(0, 4.3, 0.83, 9, 0.12, 2.9, 0x57534a);
    sign(
      0,
      3.99,
      2.23,
      8.5,
      0.45,
      ["КОЛЛЕДЖ ПРОГРАММИРОВАНИЯ И КИБЕРБЕЗОПАСНОСТИ"],
      { color: "#fff3cf" },
    );
    // Blue medallion and bronze silhouette above the canopy.
    for (let i = -4; i <= 4; i++)
      box(
        0.22 * i,
        5.04 + 0.04 * Math.abs(i),
        1.69,
        0.2,
        1.21 - 0.115 * Math.abs(i),
        0.15,
        0x8e744d,
        -0.04 * i,
        "stone",
        -0.13 * i,
      );
    box(0, 5.04, 1.79, 0.65, 0.76, 0.09, 0x243b80);
    sign(0, 5.04, 1.86, 0.59, 0.63, ["Λ"], { color: "#fef5cb" });
    box(-4.56, 3.76, 0.66, 1.67, 0.43, 0.09, 0x2a5590);
  } else if (site === "u-7") {
    const red = [0x90472c, 0x9b472f, 0x974930, 0xb25736];
    brick(0, 0, 10, 11.24, red);
    for (let k = 0; k < 8; k++) {
      box(0, 1.56 + k * 3.2, -11, 48, 3.19, 7, 0xa97963);
      for (let j = -12; j <= 12; j++)
        pane(j * 1.95, 1.63 + k * 3.2, 1.82, 1.68, 1, -7.5, 0x9a8b7b);
    }
    for (const side of [-1, 1]) {
      brick(side * 9.39, 1.44, 9.66, 11.98, red);
      box(side * 9.38, 11.76, 1.29, 9.79, 0.3, 0.78, 0x724332);
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 3; i++)
          pane(
            side * (5.78 + i * 3.34),
            2.52 + j * 3.6,
            1.96,
            2.26,
            3,
            1.45,
            0xc2b1a3,
            0.24,
          );
        pane(side * 3, 2.52 + j * 3.62, 1.57, 1.85, 2, 0, 0xcdc0ae);
      }
      for (let i = 0; i < 3; i++)
        pane(side * (5.98 + i * 3.34), 0.47, 1.86, 0.55, 2, 1.45, metal);
      for (let i = 0; i < 3; i++)
        box(side * (2.5 + i * 2.7), 0.12, 4.68, 0.78, 0.24, 0.45, 0xa6a6a4);
    }
    pane(-0.81, 7.12, 1.7, 7.81, 2, 0, 0xd1d6d8, 0.1);
    pane(0.28, 1.55, 3.77, 2.96, 4, 0.05, metal);
    doors(0.28, 0.29, 3.78, 0, 4, dark);
    box(0.28, 3.12, 0.89, 4.71, 0.32, 1.94, metal);
    box(0.28, 3.32, 1.87, 4.64, 0.58, 0.2, 0xbf3924);
    sign(0.28, 3.32, 1.98, 4.19, 0.47, ["ВОЕННЫЙ УЧЕБНЫЙ ЦЕНТР"], {
      color: "#ffdf95",
    });
    tree(15, 1.42, 8.4);
    box(0, 11.37, 0, 9.35, 0.24, 0.38, 0x713925);
    box(-0.8, 11.56, 0, 2.71, 1, 0.47, 0x8f462e);
  } else if (site === "stavropol") {
    brick(0, 0, 39, 14, [0xc5ac88, 0xd1b995, 0xd6c09f, 0xe3ccab]);
    for (let i = -3; i <= 3; i++)
      for (let j = 0; j < 3; j++) {
        if (!i && !j) continue;
        pane(i * 5.31, 2.27 + j * 3.6, 4.32, 2.08, 6, 0, trim, 0.28);
        if ((i + j) % 3 === 1) {
          box(i * 5.31 - 2, 1.12 + j * 3.6, 0.45, 0.9, 0.72, 0.57, 0xdbd6c7);
          box(i * 5.31 - 2, 1.12 + j * 3.6, 0.75, 0.53, 0.49, 0.038, 0x879293);
        }
      }
    pane(0, 1.78, 4.22, 3.33, 5, 0.1, trim, 0.23);
    doors(0, 0.32, 4.22, 0, 4, trim);
    box(-2.51, 2.01, 0.13, 0.48, 0.89, 0.12, 0xbd9135);
    for (const x of [-7.3, 7.3]) {
      box(x, 0.09, 1.73, 9.3, 0.18, 2.43, 0x89a276);
      box(x, 0.16, 2.94, 9.5, 0.34, 0.16, 0x93988f);
      for (let i = -4; i <= 4; i++) spruce(x + i, 2, 1.3 + Math.sin(i) * 0.18);
    }
    spruce(6.51, 2.65, 9);
    spruce(-10, 1.66, 7.2);
  } else if (site === "fryazino") {
    // The technopark entrance in the gallery, not an asserted branch entry.
    box(0, 6, -2.1, 44, 14, 4, 0x26374c);
    for (let i = -10; i <= 10; i++)
      for (let j = 0; j <= 4; j++) {
        pane(
          i * 2.03,
          1.96 + j * 3.1,
          1.96,
          3,
          1,
          0,
          j > 1 ? trim : dark,
          j > 1 ? -0.22 : 0.27,
        );
      }
    doors(0, 0.42, 6.3, 0.45, 6, 0x152635);
    box(0, 4.06, 1.65, 17.1, 1.29, 3.95, 0xeaeae6);
    box(8.05, 1.72, 1.72, 1.02, 3.45, 3.72, 0xe8ebe9);
    pane(0, 1.97, 6.3, 2.95, 6, 0.22, dark, 0.24);
    sign(0, 4.05, 3.65, 5.16, 1.09, ["ТЕХНОПАРК", "«ИСТОК» РТУ МИРЭА"], {
      color: "#104e8a",
    });
    steps(26, 3, 3.54);
    for (const x of [-8.08, -5.65, 5.56])
      box(x, 1.8, 1.85, 0.57, 3.59, 0.66, 0x243147);
    box(9.86, 0.53, 2.13, 2.5, 0.85, 1.41, 0x8c9898);
    for (let i = 0; i < 4; i++) spruce(9.1 + i * 0.54, 2.13, 1.87);
  } else throw new Error("Missing facade " + site);
  return finish();
}
export { T };
