import assert from "node:assert/strict";

// Probe the actual inscriptions and the centre of each door after layout.
// A correct canvas rectangle alone won't catch a tree, a lamp or a moved
// toolbar in front of the destination.
export async function inspectV78Approach(page) {
  await page.waitForFunction(
    () =>
      window.__atlas?.scene?.streetApproach && !window.__atlas.scene.transition,
  );
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  return page.evaluate(() => {
    const { scene } = window.__atlas;
    const { camera, model, context } = scene;
    const view = scene.renderer.domElement.getBoundingClientRect();
    const fascia = model.getObjectByProperty(
      "name",
      "Главный вход · каменная фасция и золотая вывеска",
    );
    if (!fascia) return ["missing curved sign"];
    const errors = [];
    const blockers = [];
    for (const root of [model, context])
      root.traverseVisible((o) => {
        if (o.isMesh && o.visible && o !== fascia && !o.material?.transparent)
          blockers.push(o);
      });
    const ray = new scene.raycaster.constructor();
    function check(point, id) {
      const projected = point.clone().project(camera);
      const x = view.x + (projected.x + 1) * view.width * 0.5;
      const y = view.y + (1 - projected.y) * view.height * 0.5;
      const button = document
        .elementFromPoint(x, y)
        ?.closest('button, input, [role="dialog"], [role="button"], .sidebar');
      if (
        Math.abs(projected.x) >= 1 ||
        Math.abs(projected.y) >= 1 ||
        Math.abs(projected.z) > 1
      )
        errors.push(id + " outside viewport");
      if (button)
        errors.push(id + " behind " + (button.id || button.className));
      ray.setFromCamera(projected, camera);
      ray.far = point.distanceTo(camera.position) - 0.125;
      const hit = ray.intersectObjects(blockers, false)[0];
      if (hit) errors.push(id + " occluded by " + hit.object.name);
    }
    const { uv, position } = fascia.geometry.attributes;
    // Include both ends and thin branches between adjacent letters.
    const intervals = 66;
    let tested = 0;
    for (let k = 0; k <= intervals; k++) {
      const u = (308 + (928 * k) / intervals) / 1536;
      for (let i = 0; i < uv.count; i += 6) {
        const a = uv.getX(i),
          b = uv.getX(i + 1);
        if (u < a || u > b) continue;
        const p = camera.position.clone().fromBufferAttribute(position, i);
        const q = camera.position.clone().fromBufferAttribute(position, i + 2);
        p.lerp(q, (u - a) / (b - a));
        p.y = (position.getY(i) + position.getY(i + 2)) / 2;
        check(fascia.localToWorld(p), "sign " + k);
        tested++;
        break;
      }
    }
    if (tested !== intervals + 1) errors.push("incomplete fascia geometry");
    const { a, b } = scene.entranceHall.entranceFrontSegment;
    for (let k = 0; k < 5; k++) {
      const t = (k + 0.5) / 5;
      const p = camera.position
        .clone()
        .set(a[0] + (b[0] - a[0]) * t, 1.43, a[1] + (b[1] - a[1]) * t + 0.39);
      check(p, "bay " + (k + 1));
    }
    return errors;
  });
}
export async function assertV78Approach(page, name) {
  const issues = await inspectV78Approach(page);
  assert.deepEqual(
    issues,
    [],
    name + " cannot see the full entrance: " + issues.join(", "),
  );
}
