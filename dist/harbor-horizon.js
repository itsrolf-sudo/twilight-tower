export const oceanSkyReflectionGain=.88;

// Linear radiance of the low marine haze, shared by the sky and water.
// The broad coral lobe follows the same low sun as the existing dusk sky.
export const harborHorizonGLSL = `
vec3 harborHorizon(float alignment) {
  float towardSun = clamp(alignment, 0., 1.);
  float glow = towardSun * towardSun * (.5 + .5 * towardSun);
  return mix(vec3(.162, .132, .178), vec3(1.08, .53, .32), glow);
}`;
