"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

const TARGET = new THREE.Vector3(0, 1.4, -3);

export function CameraRig() {
  useFrame((state) => {
    const scrollProgress = scrollProgressRef.current;
    const targetX = state.pointer.x * 0.55 + Math.sin(scrollProgress * Math.PI) * 0.6;
    const targetY = 1.65 + state.pointer.y * 0.25 - scrollProgress * 0.5;
    const targetZ = 5.5 - scrollProgress * 8.5;

    state.camera.position.x = THREE.MathUtils.lerp(
      state.camera.position.x,
      targetX,
      0.05
    );
    state.camera.position.y = THREE.MathUtils.lerp(
      state.camera.position.y,
      targetY,
      0.05
    );
    state.camera.position.z = THREE.MathUtils.lerp(
      state.camera.position.z,
      targetZ,
      0.05
    );
    state.camera.lookAt(TARGET);
  });

  return null;
}
