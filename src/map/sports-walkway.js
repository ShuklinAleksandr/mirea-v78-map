import * as THREE from "three";
import { D_PLAN, sportsGallery } from "../data/sports-passage.js";

const { topDeck, baseDeck } = sportsGallery;

// On Д3 the real entrance is one storey below. Project the gallery's
// outline only, without adding a slab, stair, hit area or routing portal.
export function addPassageBelow(scene, flat) {
  const { plan, first, second } = sportsGallery;
  const y = scene.plan ? -0.02 : -scene.floorHeight;
  const fill = new THREE.MeshBasicMaterial({
    color: 0x6184a4,
    transparent: true,
    opacity: 0.29,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  fill.userData.darkColor = 0x84a8c8;
  const hint = new THREE.Mesh(flat(plan, y), fill);
  hint.name = "Переход этажом ниже";
  const boundary = new THREE.BufferGeometry().setFromPoints(
    [...plan.points, plan.points[0]].map(
      ([x, z]) => new THREE.Vector3(x, y, z),
    ),
  );
  const dash = new THREE.LineDashedMaterial({
    color: 0x385979,
    dashSize: 1.15,
    gapSize: 0.72,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  dash.userData.darkColor = 0xacc7dd;
  const outline = new THREE.Line(boundary, dash);
  outline.computeLineDistances();
  outline.renderOrder = 1;
  hint.add(outline);
  scene.model.add(hint);
  const middle = first.map((c, i) => (c + second[i]) / 2);
  const label = scene.addLabel(
    "Переход на 2-м этаже",
    middle,
    y,
    "room",
    null,
    "sports-passage-below",
    undefined,
    { interactive: false },
  );
  if (label)
    scene.roomLabels.at(-1).passageBoundary = boundary.attributes.position;
}

// Only the active level remains interactive. The adjacent deck is context,
// at its own elevation, without creating an extra floor or route surface.
export function sportsWalkway(floor, plan, solid, flat, linked = false) {
  if (
    !floor?.sportsPassage ||
    !floor.polygons.some((p) => p.id === floor.sportsPassage.id)
  )
    return null;
  const upper = floor.id === D_PLAN;
  if (plan) {
    // Limit the 2-D continuation to a stub at the open end. In particular
    // Д at the height of the raised portal is not the ground-floor Д-108.
    const d = upper ? baseDeck : topDeck;
    const points = d.points.map((p) => [...p]);
    const n = points.length;
    const ends = upper
      ? [
          [n / 2 - 1, n / 2 - 2],
          [n / 2, n / 2 + 1],
        ]
      : [
          [0, 1],
          [n - 1, n - 2],
        ];
    for (const [a, b] of linked ? [] : ends) {
      const length = Math.hypot(
        points[b][0] - points[a][0],
        points[b][1] - points[a][1],
      );
      points[a] = points[a].map(
        (c, k) => c + ((points[b][k] - c) * 2) / length,
      );
    }
    const mesh = new THREE.Mesh(
      flat({ points }, 0.07),
      new THREE.MeshBasicMaterial({ color: 0x9eaec3 }),
    );
    mesh.name = "Продолжение перехода на соседнем этаже";
    return mesh;
  }
  // Schematic section through the entire link, including the two bends.
  // Both floors build the exact same mesh with a translation of one rise.
  const xyz = [],
    rgb = [],
    normals = [];
  function append(geometry, color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const c = new THREE.Color(color);
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      xyz.push(position.getX(i), position.getY(i), position.getZ(i));
      normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      rgb.push(c.r, c.g, c.b);
    }
    if (g !== geometry) g.dispose();
    geometry.dispose();
  }
  // A sloping prism between two edge stations. Vertical sections share
  // endpoints with the deck, including the inside of both mitred corners.
  function rail(a, b, yA, yB, bottom, top, width, color) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      run = Math.hypot(dx, dz);
    const g = new THREE.BoxGeometry(run, top - bottom, width);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / run + 0.5;
      p.setY(i, p.getY(i) + (top + bottom) / 2 + yA + (yB - yA) * t);
    }
    g.computeVertexNormals();
    g.rotateY(-Math.atan2(dz, dx));
    g.translate((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
    append(g, color);
  }
  const decks = [topDeck, baseDeck];
  for (const [i, d] of decks.entries()) {
    const y = i ? 0 : 3.6;
    append(solid(d, 0.42, y - 0.29), 0xd6e0e9);
  }
  const glass = [];
  for (const outline of sportsGallery.rails) {
    for (let i = 1; i < outline.length; i++) {
      const [a, h] = outline[i - 1],
        [b, k] = outline[i];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        run = Math.hypot(dx, dz);
      rail(a, b, h, k, -0.31, 0.57, 0.165, 0xaabfd4);
      rail(a, b, h, k, 0.57, 0.635, 0.174, 0xf0f6fb);
      const glazed = i === 1;
      const cap = glazed ? 1.86 : 1;
      rail(a, b, h, k, cap - 0.077, cap, 0.1, 0x405e80);
      // A low cutaway of the windows on both sides leaves the route visible.
      if (glazed) {
        const pane = new THREE.PlaneGeometry(run, cap - 0.71);
        pane.rotateY(-Math.atan2(dz, dx));
        pane.translate(
          (a[0] + b[0]) / 2,
          h + (cap + 0.56) / 2,
          (a[1] + b[1]) / 2,
        );
        glass.push(pane);
        rail(a, b, h, k, 1.44, 1.47, 0.05, 0x68849f);
      }
      const count = Math.ceil(run / (glazed ? 1.8 : 2.5));
      for (let j = 0; j < count + Number(glazed); j++) {
        const t = j / count;
        append(
          new THREE.BoxGeometry(0.091, cap - 0.63, 0.091).translate(
            a[0] + dx * t,
            h + (k - h) * t + (cap + 0.63) / 2,
            a[1] + dz * t,
          ),
          0x526d87,
        );
      }
    }
  }
  // An elevated sill makes the entry visible above the room below.
  const a = topDeck.points[0],
    b = topDeck.points.at(-1);
  rail(a, b, 3.6, 3.6, -0.26, 0.14, 0.12, 0x617d95);
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of [
    ["position", xyz],
    ["normal", normals],
    ["color", rgb],
  ])
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 }),
  );
  if (glass.length) {
    const panels = new THREE.BufferGeometry();
    panels.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        glass.flatMap((g) => {
          const v = g.toNonIndexed(),
            values = Array.from(v.attributes.position.array);
          g.dispose();
          v.dispose();
          return values;
        }),
        3,
      ),
    );
    const panes = new THREE.Mesh(
      panels,
      new THREE.MeshBasicMaterial({
        color: 0x96d5fa,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    panes.material.forceSinglePass = true;
    mesh.add(panes);
  }
  mesh.name = "Крытый переход Д — спорткомплекс";
  mesh.position.y = upper ? -3.6 : 0;
  mesh.userData.schematic = true;
  return mesh;
}
