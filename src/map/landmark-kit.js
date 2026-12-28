import * as THREE from "three";

// Batch by primitive and material, not by object. The scene owns all buffers
// and textures. These meshes are landmarks only, never pick or route surfaces.
export function landmarkKit(name, baseY = 0, { sphereDetail = 1 } = {}) {
  const group = new THREE.Group();
  group.name = name;
  group.position.y = baseY;
  const batches = new Map();
  const materials = {
    stone: [0xffffff, 0x9caeca],
    light: [0xfff4dc, 0xffe6ae],
    blue: [0x526af4, 0x5979ff],
    glazing: [0x7197a9, 0xffd697],
    glass: [0xffffff, 0x9fc8db],
    reflection: [0x3e6680, 0xb98451],
    lawn: [0x82b990, 0x466e66, 0xd3e4ed, 0x8195af],
    paving: [0xa8b5bd, 0x586982, 0xb9c7d1, 0x637993],
  };
  function add(
    shape,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    angle = 0,
    roll = 0,
    style = "stone",
    pitch = 0,
  ) {
    const key = shape + "-" + style;
    if (!batches.has(key)) batches.set(key, { shape, style, items: [] });
    batches
      .get(key)
      .items.push({ x, y, z, w, h, d, color, angle, roll, pitch });
  }
  function box(x, y, z, w, h, d, color, angle = 0, style = "stone", roll = 0) {
    add("box", x, y, z, w, h, d, color, angle, roll, style);
  }
  // Thin interior faces are visible only from inside a tall room. A
  // cutaway viewed from the opposite side stays open to the camera.
  function panel(x, y, z, w, h, color, angle = 0, style = "stone") {
    add("panel", x, y, z, w, h, 1, color, angle, 0, style);
  }
  function dot(x, y, z, r, color, angle = 0, depth = 0.022) {
    add("round", x, y, z, r, depth, r, color, angle, 0, "stone", Math.PI / 2);
  }
  function taper(x, y, z, w, h, d, color, angle = 0) {
    add("taper", x, y, z, w, h, d, color, angle);
  }
  function roller(x, y, z, r, length, color, angle = 0) {
    add("round", x, y, z, r, length, r, color, angle, Math.PI / 2);
  }
  function round(x, y, z, r, h, color, style = "stone") {
    add("round", x, y, z, r, h, r, color, 0, 0, style);
  }
  // One 60° triangular section of a hexagonal table. All colours and
  // orientations share a single draw call. The two radial sides meet
  // the next section, leaving only the outer edge visible.
  function hexSection(x, y, z, r, h, color, angle) {
    add("section", x, y, z, r, h, r, color, angle);
  }
  function cone(x, y, z, r, h, color, angle = 0) {
    add("cone", x, y, z, r, h, r, color, angle);
  }
  function dome(x, y, z, r, color, style = "glass") {
    add("dome", x, y, z, r, r, r, color, 0, 0, style);
  }
  function sphere(x, y, z, r, color, style = "stone") {
    add("sphere", x, y, z, r, r, r, color, 0, 0, style);
  }
  function oval(x, y, z, rx, ry, rz, color, angle = 0, roll = 0) {
    add("sphere", x, y, z, rx, ry, rz, color, angle, roll);
  }
  function blossom(x, y, z, r, color, angle, roll) {
    add("blossom", x, y, z, r, r * 0.76, r * 0.83, color, angle, roll);
  }
  function beam([x, y, z], [X, Y, Z], size, color, style = "stone") {
    const length = Math.hypot(X - x, Y - y, Z - z);
    if (length < 0.001) return;
    add(
      "box",
      (X + x) / 2,
      (Y + y) / 2,
      (Z + z) / 2,
      length,
      size,
      size,
      color,
      -Math.atan2(Z - z, X - x),
      Math.asin((Y - y) / length),
      style,
    );
  }
  function sign(
    x,
    y,
    z,
    w,
    h,
    lines,
    {
      color = "#243951",
      angle = 0,
      background = null,
      nightInk = null,
      paint = null,
      resolution = 1024,
      relief = true,
      doubleSided = false,
    } = {},
  ) {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(
      resolution,
      Math.max(64, Math.round((resolution * w) / h)),
    );
    canvas.height = Math.min(
      resolution,
      Math.max(64, Math.round((resolution * h) / w)),
    );
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return;
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // These letters have their own light at night. Keep an untinted
    // alpha mask so the emissive colour can change with the scene.
    const backlit = nightInk !== null && !background;
    ctx.fillStyle = backlit ? "#ffffff" : color;
    if (backlit && relief) {
      ctx.shadowColor = "rgba(10,21,30,0.65)";
      ctx.shadowOffsetX = 1.8;
      ctx.shadowOffsetY = 4;
      ctx.shadowBlur = 4.5;
    }
    const lineHeight = canvas.height / lines.length;
    if (paint) paint(ctx, canvas.width, canvas.height);
    else
      lines.forEach((text, i) => {
        ctx.font =
          "600 " + Math.floor(lineHeight * 0.75) + "px Arial,sans-serif";
        ctx.fillText(
          text,
          canvas.width / 2,
          (i + 0.52) * lineHeight,
          canvas.width * 0.957,
        );
      });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map,
      color: backlit ? color : 0xffffff,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    if (doubleSided) {
      material.side = THREE.DoubleSide;
      material.forceSinglePass = true;
    }
    material.userData.darkColor = backlit ? nightInk : 0xffffff;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    label.name = lines.join(" ");
    label.position.set(x, y, z);
    label.rotation.y = angle;
    group.add(label);
  }
  function finish() {
    const pose = new THREE.Object3D(),
      tint = new THREE.Color();
    for (const [name, { shape, style, items }] of batches) {
      const geometry =
        shape === "taper"
          ? new THREE.CylinderGeometry(
              0.17,
              Math.SQRT1_2,
              1,
              4,
              1,
              false,
              Math.PI / 4,
            )
          : shape === "panel"
            ? new THREE.PlaneGeometry()
            : shape === "box"
              ? new THREE.BoxGeometry()
              : shape === "round"
                ? new THREE.CylinderGeometry(1, 1, 1, 12)
                : shape === "section"
                  ? new THREE.CylinderGeometry(
                      1,
                      1,
                      1,
                      1,
                      1,
                      false,
                      -Math.PI / 6,
                      Math.PI / 3,
                    )
                  : shape === "cone"
                    ? new THREE.ConeGeometry(1, 1, 9)
                    : shape === "dome"
                      ? new THREE.SphereGeometry(
                          1,
                          16,
                          6,
                          0,
                          Math.PI * 2,
                          0,
                          Math.PI / 2,
                        )
                      : new THREE.IcosahedronGeometry(
                          1,
                          shape === "blossom" ? 0 : sphereDetail,
                        );
      const [color, darkColor, winterLight, winterDark] = materials[style];
      const material =
        style === "light" || style === "blue"
          ? new THREE.MeshBasicMaterial({ color, toneMapped: false })
          : new THREE.MeshStandardMaterial({ color, roughness: 0.87 });
      material.userData = { darkColor, winterLight, winterDark };
      if (style === "glass") {
        material.transparent = true;
        material.opacity = 0.51;
        material.depthWrite = false;
        material.roughness = 0.38;
      }
      const mesh = new THREE.InstancedMesh(geometry, material, items.length);
      mesh.name = name;
      items.forEach(
        ({ x, y, z, w, h, d, color, angle, roll, pitch = 0 }, i) => {
          pose.position.set(x, y, z);
          pose.scale.set(w, h, d);
          pose.rotation.set(pitch, angle, roll, "YXZ");
          pose.updateMatrix();
          mesh.setMatrixAt(i, pose.matrix);
          mesh.setColorAt(i, tint.setHex(color));
        },
      );
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    return group;
  }
  return {
    box,
    round,
    hexSection,
    roller,
    taper,
    panel,
    cone,
    sphere,
    dome,
    oval,
    blossom,
    beam,
    sign,
    dot,
    finish,
  };
}
