import * as THREE from "three";

// Altair 003–004 and 006–007. The yellow simulator has two curved side
// panels, the red one has open rings. They face the central aisle. Keep
// the two shells in one mesh, registered to the existing obstacle boxes.
export function cabinShells() {
  const positions = [],
    colors = [],
    indices = [];
  function shell(item, turn, yellow) {
    const x = (item.x + item.u) / 2,
      z = (item.z + item.v) / 2;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    function surface(tint, n, m, point) {
      const first = positions.length / 3,
        color = new THREE.Color(tint);
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const [u, h, v] = point(i / n, j / m);
          positions.push(x + c * u + s * v, h, z - s * u + c * v);
          colors.push(color.r, color.g, color.b);
          if (i && j) {
            const k = first + i * (m + 1) + j;
            indices.push(k - m - 2, k - m - 1, k, k, k - 1, k - m - 2);
          }
        }
    }
    const paint = yellow ? 0xffcd10 : 0xd32320;
    const y = yellow ? 1.311 : 1.074;
    const rx = yellow ? 0.718 : 0.605,
      ry = yellow ? 0.832 : 0.691,
      rz = yellow ? 0.623 : 0.637;
    const inner = yellow ? 0.449 : 0.406,
      outer = yellow ? Math.PI / 2 : 0.792;
    const at = (a, b, k = 1) => [
      rx * Math.sin(a) * k,
      y + ry * Math.cos(b) * Math.cos(a) * k,
      rz * Math.sin(b) * Math.cos(a) * k,
    ];
    const tau = Math.PI * 2;
    for (const dir of [-1, 1]) {
      surface(paint, yellow ? 9 : 5, 28, (u, v) =>
        at(dir * (inner + u * (outer - inner)), v * tau),
      );
      surface(yellow ? 0x23252c : 0xff5d46, 2, 28, (u, v) =>
        at(dir * inner, v * tau, 1.008 - u * 0.063),
      );
      if (!yellow)
        surface(0xb9231e, 2, 28, (u, v) =>
          at(dir * outer, v * tau, 1 - u * 0.085),
        );
    }
    // A joining strip behind the seat, leaving the front fully open.
    surface(yellow ? 0x252731 : paint, 7, 16, (u, v) =>
      at((2 * u - 1) * inner, -Math.PI + v * (Math.PI + 0.261)),
    );
    if (!yellow)
      surface(0x282731, 5, 24, (u, v) => {
        const r = 0.635 * Math.cos(u * 1.153);
        return [
          r * Math.cos(v * tau),
          0.032 + 0.391 * Math.sin(u * 1.153),
          r * Math.sin(v * tau),
        ];
      });
  }
  return {
    shell,
    finish() {
      if (!positions.length) return null;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3),
      );
      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3),
      );
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({
          roughness: 0.45,
          vertexColors: true,
          side: THREE.DoubleSide,
        }),
      );
      mesh.name = "Альтаир 101 · кабины тренажёров";
      return mesh;
    },
  };
}
