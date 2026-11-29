const PIXEL_BUDGETS = {
  low: [1_400_000, 2_500_000],
  balanced: [2_500_000, 6_000_000],
  high: [3_800_000, 9_000_000],
  ultra: [5_500_000, 13_000_000],
};

export function mapQuality(
  setting,
  {
    pixelRatio = 1,
    touch = false,
    cores,
    memory,
    plan = false,
    adaptiveLevel = 0,
    width,
    height,
    maxDimension = Infinity,
  } = {},
) {
  const weak =
    (Number.isFinite(memory) && memory <= 4) ||
    (Number.isFinite(cores) && cores <= 4);
  const preset = Object.hasOwn(PIXEL_BUDGETS, setting)
    ? setting
    : weak
      ? "low"
      : "balanced";
  const low = preset === "low";
  const constrained = touch || weak;
  const adaptive = setting === "auto" ? adaptiveLevel : 0;
  const density =
    preset === "ultra"
      ? Math.min(constrained ? 2.3 : 2.5, Math.max(2, pixelRatio))
      : preset === "high"
        ? Math.min(2, Math.max(1.5, pixelRatio))
        : Math.min(pixelRatio, low ? 0.8 : touch || plan ? 1.25 : 1.5);
  const limit =
    Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0
      ? Math.min(
          Math.sqrt(
            PIXEL_BUDGETS[preset][constrained ? 0 : 1] / (width * height),
          ),
          maxDimension / Math.max(width, height),
        )
      : Infinity;
  return {
    pixelRatio: Math.min(
      density,
      limit,
      adaptive >= 2 ? 0.75 : adaptive > 0 ? 1 : Infinity,
    ),
    // Directional + hemisphere lighting retain shape without a second shadow
    // render pass or shadow-map allocation, on every device and preset.
    shadows: false,
    shadowSize: 0,
    detail: !low && adaptive < 2,
    autoFrameRate: low || adaptive >= 2 ? 30 : 60,
  };
}
