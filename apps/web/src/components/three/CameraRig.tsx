"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Cinematic scroll-driven fly-through.
 *
 * The old rig ended with the camera sitting exactly on its own look-at target
 * (z = -3 at scroll = 1), which makes lookAt degenerate and the view flip.
 * This version moves the camera along a spline and the look-at target along a
 * second spline, so the camera always looks *ahead* of itself.
 *
 * Both splines have 7 control points, so the same parameter t lines the camera
 * up with the right part of the view (CatmullRom spends equal t per segment).
 *
 * Path beats:
 *   0.00  hero framing (identical to the old start)
 *   0.17-0.50  arc around the left side of the chalice, keeping it in frame
 *   0.50-0.83  swing forward and glide through the astrolabe rings
 *   1.00  deep in the hall, looking down the nave
 *
 * Assumes HeroBeverage sits at about [0, 1.25, 0.4] once centred.
 */

const CAMERA_PATH = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(0, 1.65, 5.5),
    new THREE.Vector3(-0.4, 1.7, 3.7),
    new THREE.Vector3(-1.45, 1.8, 1.5),
    new THREE.Vector3(-1.4, 1.9, -0.5),
    new THREE.Vector3(-0.4, 2.0, -2.6),
    new THREE.Vector3(0.9, 2.2, -4.9),
    new THREE.Vector3(0.1, 2.5, -8.5),
  ],
  false,
  "centripetal"
);

const LOOK_PATH = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(0, 1.4, -3),
    new THREE.Vector3(0.1, 1.35, -0.8),
    new THREE.Vector3(0, 1.3, 0.4),
    new THREE.Vector3(0, 1.28, 0.4),
    new THREE.Vector3(0, 1.5, -3.5),
    new THREE.Vector3(0, 1.55, -6),
    new THREE.Vector3(0, 2.2, -14),
  ],
  false,
  "centripetal"
);

const BASE_FOV = 45;

export function CameraRig() {
  const state = useRef({
    ready: false,
    progress: 0,
    px: 0,
    py: 0,
    fov: BASE_FOV,
    reduced: false,
    camPos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    lookTarget: new THREE.Vector3(),
  });

  useFrame((frame, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;

    const { camera, pointer, clock } = frame;
    const t = clock.elapsedTime;
    const target = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);

    if (!s.ready) {
      s.reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      s.progress = target;
      LOOK_PATH.getPoint(target, s.look);
      s.ready = true;
    }

    // Smooth the scroll value itself so wheel ticks glide instead of stepping
    const prev = s.progress;
    s.progress = THREE.MathUtils.damp(prev, target, s.reduced ? 12 : 3.2, dt);
    const velocity = (s.progress - prev) / dt;

    s.px = THREE.MathUtils.damp(s.px, s.reduced ? 0 : pointer.x, 3, dt);
    s.py = THREE.MathUtils.damp(s.py, s.reduced ? 0 : pointer.y, 3, dt);

    // Position on the path + pointer parallax + slow handheld drift
    CAMERA_PATH.getPoint(s.progress, s.camPos);
    const sway = s.reduced ? 0 : 1;
    s.camPos.x +=
      s.px * 0.5 + sway * (Math.sin(t * 0.41) * 0.03 + Math.sin(t * 0.97) * 0.012);
    s.camPos.y += s.py * 0.25 + sway * Math.sin(t * 0.53) * 0.025;
    camera.position.copy(s.camPos);

    // Look target, smoothed per axis so direction changes feel weighted
    LOOK_PATH.getPoint(s.progress, s.lookTarget);
    s.look.x = THREE.MathUtils.damp(s.look.x, s.lookTarget.x, 6, dt);
    s.look.y = THREE.MathUtils.damp(s.look.y, s.lookTarget.y, 6, dt);
    s.look.z = THREE.MathUtils.damp(s.look.z, s.lookTarget.z, 6, dt);
    camera.lookAt(s.look);

    // Slight bank with pointer and with scroll speed
    const roll =
      -s.px * 0.014 +
      THREE.MathUtils.clamp(velocity, -1, 1) * 0.012 +
      sway * Math.sin(t * 0.3) * 0.004;
    camera.rotateZ(roll);

    // Gentle push-in on fast scrolls
    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const cam = camera as THREE.PerspectiveCamera;
      const targetFov = BASE_FOV + (s.reduced ? 0 : Math.min(Math.abs(velocity), 1.5) * 3);
      s.fov = THREE.MathUtils.damp(s.fov, targetFov, 4, dt);
      if (Math.abs(cam.fov - s.fov) > 0.01) {
        cam.fov = s.fov;
        cam.updateProjectionMatrix();
      }
    }
  });

  return null;
}