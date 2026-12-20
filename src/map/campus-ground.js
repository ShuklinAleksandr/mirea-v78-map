import * as THREE from "three";

// Draw the grid on the existing ground plane. Model geometry occludes it, and
// zooming or rotating the camera keeps every intersection in world space.
export function createCampusGround() {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      baseColor: { value: new THREE.Color(0xd5e4ef) },
      gridInk: { value: 0 },
      gridOpacity: { value: 0.08 },
      exterior: { value: 0 },
    },
    toneMapped: false,
    vertexShader: `
      varying vec2 groundPoint;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        groundPoint = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 baseColor;
      uniform float gridInk;
      uniform float gridOpacity;
      uniform float exterior;
      varying vec2 groundPoint;

      float gridCoverage(float spacing) {
        vec2 cells = groundPoint / spacing;
        vec2 footprint = max(fwidth(cells), vec2(0.00001));
        vec2 distancePx = abs(fract(cells + 0.5) - 0.5) / footprint;
        // Fade each axis before its repeating lines become subpixel.
        vec2 lines = (1.0 - smoothstep(vec2(0.15), vec2(1.1), distancePx))
                   * (1.0 - smoothstep(vec2(0.12), vec2(0.45), footprint));
        return max(lines.x, lines.y);
      }
      void main() {
        float lines = max(0.65 * gridCoverage(16.0), gridCoverage(64.0));
        float fade = 1.0 - smoothstep(420.0, 1600.0, distance(groundPoint, cameraPosition.xz));
        gl_FragColor = vec4(baseColor, 1.0);
        #include <colorspace_fragment>
        // Lift the foreground under the site and let the construction
        // grid recede gradually into a clean horizon in the street view.
        float distanceFromSite = length(groundPoint);
        float sky = smoothstep(0.0, 0.65, cameraPosition.y / max(1.0, length(vec3(groundPoint - cameraPosition.xz, cameraPosition.y))));
        float air = (1.0 - smoothstep(50.0, 650.0, distanceFromSite)) * exterior * sky;
        gl_FragColor.rgb += mix(vec3(0.048, 0.042, 0.035),vec3(0.053, 0.067, 0.086),gridInk) * air;
        fade *= mix(1.0, 0.52 * sky, exterior);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(gridInk), gridOpacity * lines * fade);
      }
    `,
  });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(10000, 10000),
    material,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.28;
  return ground;
}
