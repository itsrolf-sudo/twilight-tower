import * as T from './vendor/three.module.js';

const groups = new WeakMap();

// Keep unlit wakes, spray and entry ripples together so a depth-aware water
// composite can draw them after the surface, using the same live geometry.
export function waterSurfaceEffects(scene) {
 if (scene.userData.waterSurfaceEffects) return scene;
 let group = groups.get(scene);
 if (!group) {
  group = new T.Group();
  group.name = 'water-surface-effects';
  group.userData.waterSurfaceEffects = true;
  scene.add(group);
  groups.set(scene, group);
 }
 return group;
}

export function findWaterSurfaceEffects(scene) { return groups.get(scene); }
