"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Procedural 3D wizarding broomstick that glides gently through the Great Hall
 * and responds to scroll progress & pointer movement.
 */
export function FloatingBroom() {
  const broomRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!broomRef.current) return;
    const t = state.clock.getElapsedTime();
    const scroll = scrollProgressRef.current;

    broomRef.current.position.x = THREE.MathUtils.lerp(
      -2.4,
      2.2,
      Math.min(scroll * 1.4, 1)
    );
    broomRef.current.position.y = 2.6 + Math.sin(t * 1.1) * 0.14;
    broomRef.current.rotation.z = -0.18 + Math.sin(t * 0.8) * 0.05;
    broomRef.current.rotation.y =
      0.35 + state.pointer.x * 0.25 + scroll * 0.4;
  });

  return (
    <group ref={broomRef} position={[-2.4, 2.6, -2.5]} scale={0.75}>
      {/* Mahogany shaft */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.045, 2.6, 12]} />
        <meshStandardMaterial color="#3b1f14" roughness={0.55} metalness={0.1} />
      </mesh>

      {/* Brass binding bands */}
      <mesh position={[-0.78, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.052, 0.052, 0.08, 12]} />
        <meshStandardMaterial color="#c4a264" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[-0.92, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.058, 0.058, 0.06, 12]} />
        <meshStandardMaterial color="#c4a264" roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Golden-straw bristles */}
      <mesh position={[-1.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.22, 0.85, 16]} />
        <meshStandardMaterial color="#a68346" roughness={0.88} metalness={0.05} />
      </mesh>
    </group>
  );
}
