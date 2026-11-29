import test from "node:test";
import assert from "node:assert/strict";
import {
  createUpwardJerkDetector,
  isWinterPhone,
} from "../src/ui/winter-theme.js";

const axes = ([x, y, z]) => ({ x, y, z });
const motion = (x, y, z) => ({ acceleration: axes([x, y, z]) });

test("snow buildup is restricted to touch phones", () => {
  assert.equal(isWinterPhone({ maxTouchPoints: 5, userAgent: "iPhone" }), true);
  assert.equal(
    isWinterPhone({
      maxTouchPoints: 5,
      userAgent: "Mozilla/5.0 (Linux; Android 16) Chrome/133.0 Mobile Safari",
    }),
    true,
  );
  assert.equal(
    isWinterPhone({ maxTouchPoints: 5, userAgentData: { mobile: true } }),
    true,
  );
  for (const userAgent of [
    "Macintosh",
    "Windows NT 10.0",
    "iPad",
    "Android 16",
  ])
    assert.equal(isWinterPhone({ maxTouchPoints: 5, userAgent }), false);
  assert.equal(
    isWinterPhone({
      maxTouchPoints: 0,
      userAgentData: { mobile: true },
    }),
    false,
  );
  assert.equal(
    isWinterPhone({ maxTouchPoints: 0, userAgent: "iPhone" }, true),
    true,
  );
});

test("lifting promptly and then braking sheds snow, with a cooldown", () => {
  let lifts = 0;
  const detect = createUpwardJerkDetector(() => lifts++);
  detect(motion(0, 2, 0), 0);
  detect(motion(0, -15, 0), 100);
  detect(motion(0, 14, 0), 180);
  assert.equal(lifts, 0, "a down-up sequence does not trigger the effect");
  detect(motion(0, 0, 0), 240);
  detect(motion(0, -7, 0), 295);
  assert.equal(lifts, 1);
  detect(motion(0, 15, 0), 395);
  detect(motion(0, -8, 0), 510);
  assert.equal(lifts, 1);
  detect(motion(0, 15, 0), 1400);
  detect(motion(0, -8, 0), 1490);
  assert.equal(lifts, 2);
});

test("sideways shaking and slow changes leave the snow in place", () => {
  let lifts = 0;
  const detect = createUpwardJerkDetector(() => lifts++);
  detect(motion(18, 8, 0), 0);
  detect(motion(-18, -7, 0), 130);
  detect(motion(0, 10, 0), 260);
  detect(motion(0, -7, 0), 720);
  assert.equal(lifts, 0);
  detect(motion(0, 10, 0), 830);
  detect(motion(0, -7, 0), 940);
  assert.equal(lifts, 1);
});

test("gravity picks physical up in any phone posture", () => {
  for (const up of [
    [0, 1, 0],
    [-1, 0, 0],
    [1, 0, 0],
    [0, 0, 1],
  ]) {
    let lifts = 0;
    const detect = createUpwardJerkDetector(() => lifts++);
    const signal = (force) => ({
      acceleration: axes(up.map((axis) => axis * force)),
      accelerationIncludingGravity: axes(
        up.map((axis) => axis * (9.81 + force)),
      ),
    });
    detect(signal(0), 0);
    detect(signal(11), 80);
    detect(signal(-7), 160);
    assert.equal(lifts, 1);
  }
});

test("screen orientation supplies direction when gravity data is missing", () => {
  for (const [angle, x] of [
    [90, -1],
    [270, 1],
  ]) {
    let lifts = 0;
    const detect = createUpwardJerkDetector(() => lifts++);
    detect(motion(x * 12, 0, 0), 40, angle);
    detect(motion(x * -7, 0, 0), 130, angle);
    assert.equal(lifts, 1);
  }
});

test("gravity-only sensors require a lift, not a change in device tilt", () => {
  let lifts = 0;
  const detect = createUpwardJerkDetector(() => lifts++);
  const gravity = (x, z) => ({ accelerationIncludingGravity: axes([x, 0, z]) });
  detect({}, 0);
  detect(gravity(0, 9.81), 50);
  detect(gravity(3, 9.3), 150);
  detect(gravity(6, 7.8), 250);
  detect(gravity(3, 9.3), 320);
  detect(gravity(0, 9.81), 380);
  assert.equal(lifts, 0);
  detect(gravity(0, 22), 450);
  detect(gravity(0, 3), 550);
  assert.equal(lifts, 1);
});
