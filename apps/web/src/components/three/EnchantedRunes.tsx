"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Counter-rotating 3D antique-gold arcane astrolabe rings & orbiting orbs
 * adding depth and wizarding geometry to the Great Hall world.
 */
export function EnchantedRunes() {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const scroll = scrollProgressRef.current;

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.14 + scroll * 1.2;
      outerRingRef.current.rotation.x = 0.4 + state.pointer.y * 0.15;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.22 - scroll * 1.5;
      innerRingRef.current.rotation.y = 0.3 + state.pointer.x * 0.2;
    }
  });

  return (
    <group position={[0, 1.5, -4.5]}>
      <mesh ref={outerRingRef}>
        <torusGeometry args={[2.6, 0.02, 10, 64]} />
        <meshStandardMaterial
          color="#c4a264"
          emissive="#c4a264"
          emissiveIntensity={0.25}
          metalness={0.85}
          roughness={0.25}
        />
      </mesh>
      <mesh ref={innerRingRef}>
        <torusGeometry args={[1.95, 0.016, 10, 56]} />
        <meshStandardMaterial
          color="#f2bb68"
          emissive="#f2bb68"
          emissiveIntensity={0.35}
          metalness={0.8}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
}
