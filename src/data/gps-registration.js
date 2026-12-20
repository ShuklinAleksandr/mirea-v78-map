// Keep a single JSON import shared by the GPS, calibration and map modules.
// It must work in both the browser bundle and the Node data checks.
export { default } from "./gps-registration.json" with { type: "json" };
