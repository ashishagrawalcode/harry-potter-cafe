"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Lightweight procedural 3D Golden Snitch with fluttering wings.
 * Clicking it triggers a brief golden burst.
 */
export function GoldenSnitch() {
  const snitchRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const [caught, setCaught] = useState(false);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!snitchRef.current) return;

    snitchRef.current.position.x = Math.sin(t * 0.7) * 3.1;
    snitchRef.current.position.y = 2.1 + Math.cos(t * 1.3) * 0.55;
    snitchRef.current.position.z = -1.2 + Math.sin(t * 0.5) * 1.4;

    const flap = Math.sin(t * 28) * 0.55;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
  });

  return (
    <group
      ref={snitchRef}
      scale={caught ? 1.35 : 0.9}
      onClick={(e) => {
        e.stopPropagation();
        setCaught(true);
        setTimeout(() => setCaught(false), 1200);
      }}
    >
      <mesh>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial
          color="#d7bd87"
          emissive="#f2bb68"
          emissiveIntensity={caught ? 1.2 : 0.35}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      <mesh ref={leftWingRef} position={[-0.18, 0.03, 0]}>
        <boxGeometry args={[0.26, 0.02, 0.08]} />
        <meshStandardMaterial color="#e8dcc4" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh ref={rightWingRef} position={[0.18, 0.03, 0]}>
        <boxGeometry args={[0.26, 0.02, 0.08]} />
        <meshStandardMaterial color="#e8dcc4" metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}
