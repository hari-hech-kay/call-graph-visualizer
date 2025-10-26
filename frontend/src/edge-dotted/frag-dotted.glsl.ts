// language=GLSL
const SHADER_SOURCE = /*glsl*/ `
precision mediump float;

varying vec4 v_color;
varying vec2 v_normal;
varying float v_thickness;
varying float v_feather;
varying float v_lineProgress;

void main() {
const vec4 transparent = vec4(0.0, 0.0, 0.0, 0.0);
  // --- dotted line pattern ---
  float dashLength = 0.05;
  float gapLength  = 0.05;
  float total = dashLength + gapLength;
  float patternPos = mod(v_lineProgress, total);
  if (patternPos > dashLength && patternPos < dashLength + gapLength/2.) discard;

  // --- smooth edge fading ---
  float distToCenter = abs(v_normal.x); // assuming x=perpendicular distance
  float alpha = smoothstep(v_thickness, v_thickness - v_feather, distToCenter);

  gl_FragColor = mix(v_color, transparent, alpha);
}
`;

export default SHADER_SOURCE;
