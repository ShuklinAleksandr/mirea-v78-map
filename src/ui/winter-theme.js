const FRAME_INTERVAL = 1000 / 30;
const RESTING_ACCELERATION = 9.81;
const between = (min, max) => min + Math.random() * (max - min);

function acceleration(value) {
  const axes = [value?.x, value?.y, value?.z];
  return axes.every(Number.isFinite) ? axes : null;
}

export function isWinterPhone(
  { maxTouchPoints, userAgent, userAgentData },
  coarsePointer = false,
) {
  return (
    (maxTouchPoints > 0 || coarsePointer) &&
    (userAgentData?.mobile === true ||
      /\b(?:iPhone|iPod|Windows Phone|Android.*Mobile)\b/iu.test(userAgent))
  );
}

// Project acceleration onto physical up. A positive impulse followed by
// braking distinguishes a lift from shaking side to side or putting it down.
export function createUpwardJerkDetector(onLift) {
  let gravity, liftStarted;
  let lastSample = -Infinity;
  let lastLift = -Infinity;
  return (event, time, screenAngle = 0) => {
    let force = acceleration(event.acceleration);
    const raw = acceleration(event.accelerationIncludingGravity);
    if (time - lastSample > 600) {
      gravity = null;
      liftStarted = null;
    }
    lastSample = time;
    if (raw) {
      const resting = force ? raw.map((value, i) => value - force[i]) : raw;
      if (Math.abs(Math.hypot(...resting) - RESTING_ACCELERATION) < 2) {
        gravity =
          force || !gravity
            ? resting
            : gravity.map((axis, i) => axis + (resting[i] - axis) * 0.16);
      }
      if (!force && gravity) force = raw.map((value, i) => value - gravity[i]);
    }
    if (!force || time - lastLift < 950) return;
    const gravityLength = gravity ? Math.hypot(...gravity) : 0;
    const radians = (screenAngle * Math.PI) / 180;
    const up =
      gravityLength > 4
        ? gravity.map((value) => value / gravityLength)
        : [-Math.sin(radians), Math.cos(radians), 0];
    const vertical = force.reduce((sum, value, i) => sum + value * up[i], 0);
    const strength = Math.hypot(...force);
    if (liftStarted != null && time - liftStarted > 420) liftStarted = null;
    if (vertical >= 7.5 && vertical >= strength * 0.65) {
      liftStarted ??= time;
      return;
    }
    if (
      liftStarted != null &&
      time - liftStarted >= 25 &&
      vertical <= -4.5 &&
      -vertical >= strength * 0.55
    ) {
      liftStarted = null;
      lastLift = time;
      onLift();
    }
  };
}

export function bindWinterTheme() {
  const controls = document.querySelector("#winter-controls");
  const permissionButton = document.querySelector("#winter-motion-enable");
  const status = document.querySelector("#winter-motion-status");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  canvas.className = "winter-snow";
  canvas.setAttribute("aria-hidden", "true");
  const panels = [".sidebar", "#route-guidance-dock", "#mode-toggle"].map(
    (selector) => document.querySelector(selector),
  );
  const phone = isWinterPhone(
    navigator,
    window.matchMedia("(pointer: coarse)").matches,
  );
  const MotionEvent = window.DeviceMotionEvent;
  const motionAvailable = phone && Boolean(MotionEvent);
  const needsPermission =
    motionAvailable && typeof MotionEvent.requestPermission === "function";
  let permitted = motionAvailable && !needsPermission;
  let motionReady = false;
  let enabled = false,
    running = false,
    dark = false,
    appActive = true;
  let width = 0,
    height = 0,
    ratio = 0,
    frame = 0,
    lastFrame = 0;
  let flakes = [],
    fallingSnow = [],
    ledges = [];
  const deposits = new Map();

  function flake(initial = false) {
    return {
      x: between(0, width),
      y: initial ? between(0, height) : -5,
      r: between(1.1, 2.5),
      speed: between(22, 55),
      sway: between(8, 19),
      phase: between(0, Math.PI * 2),
    };
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextRatio = Math.min(
      window.devicePixelRatio || 1,
      1.5,
      Math.sqrt(2_500_000 / (nextWidth * nextHeight)),
    );
    if (width === nextWidth && height === nextHeight && ratio === nextRatio)
      return;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(
      58,
      Math.max(17, Math.round((width * height) / 14500)),
    );
    flakes = Array.from({ length: count }, () => flake(true));
    fallingSnow = [];
  }

  function getLedges() {
    const hudHidden = document.body.dataset.mapHudHidden === "true";
    return panels.flatMap((panel, index) => {
      if (hudHidden && index !== 1) return [];
      const rect = panel?.getBoundingClientRect();
      if (
        !rect ||
        rect.top < 2 ||
        rect.top >= height ||
        rect.width < 45 ||
        getComputedStyle(panel).visibility === "hidden"
      )
        return [];
      const inset = Math.min(22, rect.width * 0.16);
      return [
        {
          panel,
          x: rect.left + inset,
          y: rect.top + 1,
          length: rect.width - 2 * inset,
          rect,
        },
      ];
    });
  }

  function advanceDeposits(ledge, dt) {
    let deposit = deposits.get(ledge.panel);
    if (!deposit) {
      deposit = { delay: between(0.6, 2.8), piles: [] };
      deposits.set(ledge.panel, deposit);
    }
    const limit = Math.min(7, Math.max(1, Math.round(ledge.length / 47)));
    if (deposit.piles.length < limit) {
      deposit.delay -= dt;
      if (deposit.delay <= 0) {
        deposit.piles.push({
          position: Math.random(),
          width: between(16, 48),
          height: between(4, 11),
          peak: between(0.28, 0.72),
          duration: between(2.5, 7.5),
          age: 0,
        });
        deposit.delay = between(1.1, 3.7);
      }
    }
    for (const pile of deposit.piles)
      pile.age = Math.min(pile.duration, pile.age + dt);
    return deposit.piles;
  }

  function measurePile(ledge, pile) {
    const progress = pile.age / pile.duration;
    const span = Math.min(ledge.length, pile.width * (0.6 + 0.4 * progress));
    const x = ledge.x + (ledge.length - span) * pile.position;
    return { x, span, y: ledge.y, depth: pile.height * progress };
  }

  function drawPile(ledge, pile) {
    const { x, y, span, depth } = measurePile(ledge, pile);
    if (depth < 0.35) return;
    const peak = x + span * pile.peak;
    context.beginPath();
    context.moveTo(x, y);
    context.bezierCurveTo(
      x + span * 0.17,
      y,
      peak - span * 0.2,
      y - depth,
      peak,
      y - depth,
    );
    context.bezierCurveTo(
      peak + span * 0.22,
      y - depth,
      x + span * 0.78,
      y,
      x + span,
      y,
    );
    context.quadraticCurveTo(x + span * 0.54, y + depth * 0.36, x, y);
    context.stroke();
    context.fill();
  }

  function dot(x, y, radius) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
    context.fill();
  }

  function paint(timestamp) {
    frame = requestAnimationFrame(paint);
    if (lastFrame && timestamp - lastFrame < FRAME_INTERVAL - 1) return;
    const dt = lastFrame ? Math.min(0.07, (timestamp - lastFrame) / 1000) : 0;
    lastFrame = timestamp;
    resize();
    if (!width || !height) return;
    ledges = permitted && motionReady ? getLedges() : [];
    context.clearRect(0, 0, width, height);
    context.lineWidth = 1;
    context.fillStyle = dark ? "#f3faffdf" : "#ffffffed";
    context.strokeStyle = dark ? "#d5eaff46" : "#789fbe82";
    flakes = flakes.map((particle) => {
      particle.x +=
        Math.sin(timestamp * 0.0014 + particle.phase) * particle.sway * dt;
      particle.y += particle.speed * dt;
      if (particle.y > height + 5) return flake();
      dot(particle.x, particle.y, particle.r);
      return particle;
    });

    // Keep the text and controls on these panels clear of the ambient flakes.
    for (const { rect } of ledges)
      context.clearRect(rect.left, rect.top + 7, rect.width, rect.height);
    for (const ledge of ledges)
      for (const pile of advanceDeposits(ledge, dt)) drawPile(ledge, pile);

    for (const particle of fallingSnow) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 240 * dt;
      particle.life -= dt;
      context.globalAlpha = Math.max(0, Math.min(1, particle.life * 2));
      dot(particle.x, particle.y, particle.r);
    }
    context.globalAlpha = 1;
    fallingSnow = fallingSnow.filter(({ life }) => life > 0);
  }

  function shedSnow() {
    if (!running) return;
    fallingSnow = ledges.flatMap((ledge) =>
      (deposits.get(ledge.panel)?.piles || []).flatMap((pile) => {
        const { x, y, span, depth } = measurePile(ledge, pile);
        if (depth < 0.35) return [];
        const count = Math.min(8, Math.max(2, Math.round((span * depth) / 36)));
        return Array.from({ length: count }, () => ({
          x: x + between(0, span),
          y: y - between(0, depth),
          vx: between(-55, 55),
          vy: between(-28, 28),
          r: between(1.2, 2.8),
          life: between(0.55, 1.2),
        }));
      }),
    );
    deposits.clear();
  }

  let detectLift = createUpwardJerkDetector(shedSnow);
  const motion = (event) => {
    if (!motionReady)
      motionReady = Boolean(
        acceleration(event.acceleration) ||
          acceleration(event.accelerationIncludingGravity),
      );
    detectLift(
      event,
      performance.now(),
      window.screen.orientation?.angle ?? window.orientation ?? 0,
    );
  };
  function synchronize() {
    const active =
      enabled &&
      appActive &&
      !document.hidden &&
      document.body.dataset.cleanMap !== "true";
    if (active !== running) {
      running = active;
      if (running) {
        document.body.append(canvas);
        lastFrame = 0;
        frame = requestAnimationFrame(paint);
      } else {
        cancelAnimationFrame(frame);
        canvas.remove();
        motionReady = false;
        detectLift = createUpwardJerkDetector(shedSnow);
      }
    }
    if (running && permitted) window.addEventListener("devicemotion", motion);
    else window.removeEventListener("devicemotion", motion);
  }

  document.addEventListener("visibilitychange", synchronize);
  window.addEventListener("atlas:app-state", (event) => {
    appActive = event.detail.isActive;
    synchronize();
  });
  new MutationObserver(synchronize).observe(document.body, {
    attributes: true,
    attributeFilter: ["data-clean-map"],
  });
  permissionButton.onclick = async () => {
    permissionButton.disabled = true;
    try {
      permitted = (await MotionEvent.requestPermission()) === "granted";
    } catch {
      permitted = false;
    }
    permissionButton.disabled = false;
    permissionButton.hidden = permitted;
    status.hidden = false;
    status.textContent = permitted
      ? "Датчик движения включён."
      : "Доступ к датчику движения не предоставлен.";
    synchronize();
  };

  return {
    setEnabled(value, darkTheme) {
      enabled = value && Boolean(context);
      dark = darkTheme;
      controls.hidden = !enabled || !motionAvailable;
      permissionButton.hidden = !needsPermission || permitted;
      if (!enabled) {
        deposits.clear();
        fallingSnow = [];
      }
      synchronize();
    },
  };
}
