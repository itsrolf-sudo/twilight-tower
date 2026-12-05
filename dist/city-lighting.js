import * as T from './vendor/three.module.js';
import {createSky} from './sky.js';
import {bounceData} from './harbor-bounce-data.js';

// Composite the offline diffuse bounce into the existing PMREM at load time.
// All PBR objects, including moving characters, use the resulting environment.
export function installCityLighting(renderer, scene) {
  const pixels = Uint8Array.from(atob(bounceData), c => c.charCodeAt(0));
  const bounce = new T.DataTexture(pixels, 32, 16, T.RGBAFormat);
  bounce.wrapS = T.RepeatWrapping;
  bounce.minFilter = bounce.magFilter = T.LinearFilter;
  bounce.needsUpdate = true;

  const environment = new T.Scene();
  const sky = createSky(bounce);
  environment.add(sky);
  const generator = new T.PMREMGenerator(renderer);
  try {
    generator.compileCubemapShader();
    const target = generator.fromScene(environment, 0, 1, 22000);
    scene.environment = target.texture;
    scene.environmentIntensity = .78;
    return target;
  } finally {
    sky.geometry.dispose();
    sky.material.dispose();
    generator.dispose();
    bounce.dispose();
  }
}
