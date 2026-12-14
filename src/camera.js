import * as THREE from 'three';
import { HALF_BOARD, ZOOM_PRESETS } from './constants.js';

// Fixed oblique Japanese miniature camera (45° azimuth, ~37° elevation)
const AZIMUTH = Math.PI * 0.25;
const ELEVATION = 0.65; // ~37.2 degrees

export class IsometricCameraController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    this.target = new THREE.Vector3(-1.2, 0, -0.4);
    this.desiredTarget = this.target.clone();

    this.distance = 22.5; // Opening view: warm mid-close on starter road & house
    this.desiredDistance = 22.5;

    this.dirOffset = new THREE.Vector3(
      Math.cos(ELEVATION) * Math.sin(AZIMUTH),
      Math.sin(ELEVATION),
      Math.cos(ELEVATION) * Math.cos(AZIMUTH)
    );

    // Screen-right and screen-up ground projection vectors for intuitive panning
    this.rightVec = new THREE.Vector3(Math.cos(AZIMUTH), 0, -Math.sin(AZIMUTH));
    this.forwardVec = new THREE.Vector3(-Math.sin(AZIMUTH), 0, -Math.cos(AZIMUTH));

    this.applyImmediate();
  }

  panByScreenDelta(dx, dy) {
    const h = Math.max(1, this.domElement.clientHeight);
    // Scale pan speed proportionally to current zoom distance & FOV
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const worldPerPx = (2 * this.distance * Math.tan(fovRad * 0.5)) / h;

    this.desiredTarget.addScaledVector(this.rightVec, -dx * worldPerPx);
    this.desiredTarget.addScaledVector(this.forwardVec, dy * worldPerPx * 1.48);

    const limit = HALF_BOARD - 2.0;
    this.desiredTarget.x = THREE.MathUtils.clamp(this.desiredTarget.x, -limit, limit);
    this.desiredTarget.z = THREE.MathUtils.clamp(this.desiredTarget.z, -limit, limit);
  }

  zoomByFactor(factor) {
    this.desiredDistance = THREE.MathUtils.clamp(
      this.desiredDistance * factor,
      ZOOM_PRESETS.min,
      ZOOM_PRESETS.max
    );
  }

  setZoomDistance(dist) {
    this.desiredDistance = THREE.MathUtils.clamp(dist, ZOOM_PRESETS.min, ZOOM_PRESETS.max);
  }

  toggleZoomPreset() {
    const mid = (ZOOM_PRESETS.far + ZOOM_PRESETS.near) * 0.5;
    if (this.desiredDistance > mid) {
      this.desiredDistance = ZOOM_PRESETS.near;
      return 'near';
    }
    this.desiredDistance = ZOOM_PRESETS.far;
    return 'far';
  }

  isNearZoom() {
    return this.desiredDistance <= (ZOOM_PRESETS.far + ZOOM_PRESETS.near) * 0.5;
  }

  focusOn(wx, wz) {
    const limit = HALF_BOARD - 2.0;
    this.desiredTarget.x = THREE.MathUtils.clamp(wx, -limit, limit);
    this.desiredTarget.z = THREE.MathUtils.clamp(wz, -limit, limit);
  }

  applyImmediate() {
    this.target.copy(this.desiredTarget);
    this.distance = this.desiredDistance;
    this.camera.position.copy(this.target).addScaledVector(this.dirOffset, this.distance);
    this.camera.lookAt(this.target);
  }

  update(dt) {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 11);
    this.target.lerp(this.desiredTarget, k);
    this.distance = THREE.MathUtils.lerp(this.distance, this.desiredDistance, k);

    this.camera.position.copy(this.target).addScaledVector(this.dirOffset, this.distance);
    this.camera.lookAt(this.target);
  }
}
