const RESTING_ACCELERATION = 9.81;
const between = (min, max) => min + Math.random() * (max - min);
// The campus and its seasonal dates are in Moscow, even when opened remotely.
const WINTER_START = Date.parse("2026-11-29T00:00:00+03:00");
const WINTER_END = Date.parse("2027-03-01T00:00:00+03:00");

export function isCampusWinter(now = Date.now()) {
  return now >= WINTER_START && now < WINTER_END;
}

export function watchCampusWinter(onChange) {
  let active;
  let timer;
  function check() {
    clearTimeout(timer);
    const now = Date.now();
    const winter = isCampusWinter(now);
    if (winter !== active) {
      active = winter;
      onChange(winter);
    }
    // A season exceeds the maximum signed 32-bit browser timer delay.
    if (now < WINTER_END)
      timer = setTimeout(
        check,
        Math.min((winter ? WINTER_END : WINTER_START) - now, 86_400_000),
      );
  }
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("atlas:app-state", check);
  check();
}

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

export function bindWinterTheme(setCovered) {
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
  if (phone && !motionAvailable)
    controls.querySelector(".micro-note").textContent =
      "Снег оседает сам. В этом браузере датчик движения недоступен.";
  const needsPermission =
    motionAvailable && typeof MotionEvent.requestPermission === "function";
  let permitted = motionAvailable && !needsPermission;
  let enabled = false,
    running = false,
    dark = false,
    appActive = document.documentElement.dataset.appActive !== "false";
  const modestHardware =
    navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  let economy = false;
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
    const depth = Math.random() ** 1.5;
    return {
      x: between(0, width),
      y: initial ? between(0, height) : -5,
      r: 0.75 + depth * 2.4,
      speed: 15 + depth * 39,
      sway: 6 + depth * 12,
      depth,
      phase: between(0, Math.PI * 2),
    };
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const preset = document.documentElement.dataset.mapQuality;
    const nextEconomy =
      preset === "low" || ((!preset || preset === "auto") && modestHardware);
    const nextRatio = Math.min(
      window.devicePixelRatio || 1,
      nextEconomy ? 1 : 1.5,
      Math.sqrt(2_500_000 / (nextWidth * nextHeight)),
    );
    if (
      width === nextWidth &&
      height === nextHeight &&
      ratio === nextRatio &&
      economy === nextEconomy
    )
      return;
    economy = nextEconomy;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.min(
      economy ? 32 : 58,
      Math.max(17, Math.round((width * height) / (economy ? 21500 : 14500))),
    );
    flakes = Array.from({ length: count }, () => flake(true));
    fallingSnow = [];
  }

  function getLedges() {
    return panels.flatMap((panel) => {
      const rect = panel?.getBoundingClientRect();
      if (
        !rect ||
        rect.top < 0 ||
        rect.top >= height ||
        rect.right <= 0 ||
        rect.left >= width ||
        rect.width < 44 ||
        rect.height <= 0 ||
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
      deposit = { delay: between(0.25, 0.7), piles: [] };
      deposits.set(ledge.panel, deposit);
    }
    const limit = Math.min(7, Math.max(1, Math.round(ledge.length / 47)));
    if (deposit.piles.length < limit) {
      deposit.delay -= dt;
      if (deposit.delay <= 0) {
        deposit.piles.push({
          position: Math.random(),
          width: between(39, 73),
          height: between(5.5, 9.5),
          peak: between(0.28, 0.72),
          duration: between(1.6, 3.2),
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
    const progress = 1 - (1 - pile.age / pile.duration) ** 2;
    const span = Math.min(ledge.length, pile.width * (0.6 + 0.4 * progress));
    const x = ledge.x + (ledge.length - span) * pile.position;
    return { x, span, y: ledge.y, depth: pile.height * progress };
  }

  // Combine deposits into a single silhouette so growing drifts merge
  // without dark outlines crossing the snow. The small ripples stay fixed
  // relative to the ledge, even when the map or sheet moves underneath.
  function drawSnowLip(ledge, dt) {
    const piles = advanceDeposits(ledge, dt);
    if (!piles.length) return;
    const deposit = deposits.get(ledge.panel);
    const settled = piles.every((pile) => pile.age >= pile.duration);
    const steps = Math.ceil(ledge.length / (economy ? 2 : 1.25));
    if (
      !deposit.profile ||
      deposit.length !== ledge.length ||
      !deposit.settled ||
      !settled
    ) {
      const profile = new Float32Array(steps + 1);
      const dx = ledge.length / steps;
      for (const pile of piles) {
        const { x, span, depth } = measurePile(ledge, pile);
        const start = x - ledge.x;
        for (
          let i = Math.ceil(start / dx);
          i <= Math.min(steps, Math.floor((start + span) / dx));
          i++
        ) {
          const t = (i * dx - start) / span;
          const u = t < pile.peak ? t / pile.peak : (1 - t) / (1 - pile.peak);
          const dome = u * u * (3 - 2 * u);
          const grain =
            0.93 +
            0.07 * Math.sin(16 * t + pile.position * 8) +
            0.038 * Math.sin(35 * t);
          const height =
            depth *
            (0.53 * Math.sin(Math.PI * t) ** 0.68 + 0.47 * dome) *
            grain;
          profile[i] = Math.max(profile[i], height);
        }
      }
      deposit.profile = profile;
      deposit.length = ledge.length;
      deposit.settled = settled;
    }
    const { profile } = deposit;
    const { x, y, length } = ledge;
    context.save();
    const gradient = context.createLinearGradient(0, y - 7, 0, y + 1.25);
    gradient.addColorStop(0, dark ? "#eef8ff" : "#ffffff");
    gradient.addColorStop(0.58, dark ? "#ddecff" : "#f6fcff");
    gradient.addColorStop(1, dark ? "#94b4d7" : "#b3cde4");
    context.fillStyle = gradient;
    context.strokeStyle = dark ? "#e8f6ffcc" : "#ffffffed";
    context.lineWidth = 0.8;
    context.lineJoin = "round";
    context.beginPath();
    for (let i = 0; i < steps; i++) {
      if (profile[i] < 0.24) continue;
      const start = i;
      context.moveTo(x + (i * length) / steps, y);
      while (i < steps && profile[i] >= 0.24) {
        context.lineTo(x + (i * length) / steps, y - profile[i]);
        i++;
      }
      context.lineTo(x + (i * length) / steps, y);
      context.quadraticCurveTo(
        x + ((start + i) * length) / (2 * steps),
        y + 1.65,
        x + (start * length) / steps,
        y,
      );
    }
    if (!economy) {
      context.shadowColor = dark ? "#08203b9c" : "#51749a6b";
      context.shadowOffsetY = 1;
      context.shadowBlur = 2;
    }
    context.fill();
    context.shadowColor = "transparent";
    context.stroke();
    context.restore();
  }

  function dot(x, y, radius) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
    context.fill();
  }

  function paint(timestamp) {
    frame = requestAnimationFrame(paint);
    const interval = 1000 / (economy ? 20 : 30);
    if (lastFrame && timestamp - lastFrame < interval - 1) return;
    const elapsed = lastFrame ? (timestamp - lastFrame) / 1000 : 0;
    const dt = Math.min(0.07, elapsed);
    lastFrame = timestamp;
    resize();
    if (!width || !height) return;
    ledges = phone ? getLedges() : [];
    context.clearRect(0, 0, width, height);
    context.lineWidth = 1;
    context.fillStyle = dark ? "#f3faffdf" : "#ffffffed";
    context.strokeStyle = dark ? "#d5eaff46" : "#789fbe82";
    const breeze = Math.sin(timestamp * 0.00025) * 7 + 4;
    for (let i = 0; i < flakes.length; i++) {
      const p = flakes[i];
      const oscillation = timestamp * 0.0014 + p.phase;
      p.x += (breeze + Math.sin(oscillation) * p.sway) * dt;
      p.y += p.speed * dt;
      if (p.y > height + 5) {
        flakes[i] = flake();
        continue;
      }
      if (p.x < -4) p.x = width + 3;
      if (p.x > width + 4) p.x = -3;
      context.globalAlpha = 0.45 + p.depth * 0.52;
      if (p.depth < 0.78) {
        dot(p.x, p.y, p.r);
        continue;
      }
      // A few close flakes tumble. Six spokes stay distinct at phone DPR.
      const turn = oscillation * 0.6;
      context.beginPath();
      for (let arm = 0; arm < 3; arm++) {
        const angle = turn + (arm * Math.PI) / 3;
        const dx = Math.cos(angle) * p.r;
        const dy = Math.sin(angle) * p.r * (0.8 + 0.2 * Math.cos(turn));
        context.moveTo(p.x - dx, p.y - dy);
        context.lineTo(p.x + dx, p.y + dy);
      }
      context.strokeStyle = dark ? "#eff8ff" : "#c4d7e2";
      context.stroke();
      context.strokeStyle = dark ? "#d5eaff46" : "#789fbe82";
      dot(p.x, p.y, p.r * 0.36);
    }
    context.globalAlpha = 1;

    // Keep the text and controls on these panels clear of the ambient flakes.
    for (const { rect } of ledges)
      context.clearRect(rect.left, rect.top + 7, rect.width, rect.height);
    for (const ledge of ledges) drawSnowLip(ledge, elapsed);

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
    detectLift(
      event,
      performance.now(),
      window.screen.orientation?.angle ?? window.orientation ?? 0,
    );
  };
  function synchronize() {
    const visible =
      enabled &&
      appActive &&
      !document.hidden &&
      document.body.dataset.cleanMap !== "true";
    // Keep the last snow layer in place behind a dialog. Neither the particles
    // nor the motion sensor need to run until the last dialog closes.
    const covered = Boolean(document.querySelector("dialog[open]"));
    setCovered(covered);
    if (!visible) canvas.remove();
    const active = visible && !covered;
    if (active !== running) {
      running = active;
      if (running) {
        lastFrame = 0;
        frame = requestAnimationFrame(paint);
      } else {
        cancelAnimationFrame(frame);
        detectLift = createUpwardJerkDetector(shedSnow);
      }
    }
    if (visible && !canvas.isConnected) document.body.append(canvas);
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
    subtree: true,
    attributeFilter: ["data-clean-map", "open"],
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
      const wasEnabled = enabled;
      enabled = value && Boolean(context);
      dark = darkTheme;
      controls.hidden = !enabled || !phone;
      permissionButton.hidden = !needsPermission || permitted;
      synchronize();
      if (wasEnabled && !enabled) {
        deposits.clear();
        flakes = [];
        fallingSnow = [];
        ledges = [];
        width = height = ratio = 0;
        canvas.width = canvas.height = 0;
      }
    },
  };
}
