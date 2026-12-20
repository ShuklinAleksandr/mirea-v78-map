import {
  NoToneMapping,
  ACESFilmicToneMapping,
  NeutralToneMapping,
} from "three";

// Daylight should preserve the difference between lawns, paving and roofs.
// Keep the original indoor palette: contrast of routes, room colours and
// night glazing was calibrated with those lights and ACES.
export function applySceneLighting(view) {
  const { renderer, hemisphere, sun, plan, mode, theme, winterTheme } = view;
  if (!renderer) return;
  const dark = theme === "dark";
  const daylight = !plan && !dark && mode === "overview";
  renderer.toneMapping = plan
    ? NoToneMapping
    : daylight
      ? NeutralToneMapping
      : ACESFilmicToneMapping;
  renderer.toneMappingExposure = dark
    ? 1.08
    : daylight
      ? winterTheme
        ? 1.01
        : 0.965
      : 0.94;
  if (!hemisphere || !sun) return;
  hemisphere.color.setHex(
    daylight ? (winterTheme ? 0xf1f6ff : 0xe9f3ff) : 0xf8fbff,
  );
  hemisphere.groundColor.setHex(
    daylight ? (winterTheme ? 0xc2cbd8 : 0xb9ac9c) : 0xa7adb5,
  );
  hemisphere.intensity = dark ? 2.2 : daylight ? (winterTheme ? 2 : 1.82) : 1.9;
  sun.color.setHex(daylight && !winterTheme ? 0xfff0d9 : 0xfff7ed);
  sun.intensity = dark ? 1.4 : daylight ? 1.99 : 2.2;
}
