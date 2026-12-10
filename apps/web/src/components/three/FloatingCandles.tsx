"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface FloatingCandlesProps {
  count?: number;
}

export function FloatingCandles({ count = 28 }: FloatingCandlesProps) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const candles = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const radius = 3.8 + (i % 6) * 1.65;
      return {
        x: Math.cos(angle) * radius,
        y: 1.8 + ((i * 0.67) % 3.4),
        z: Math.sin(angle) * radius - 3,
        speed: 0.6 + (i % 4) * 0.18,
        phase: i * 1.13,
        scale: 0.75 + (i % 3) * 0.18,
      };
    });
  }, [count]);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    if (!bodyRef.current || !flameRef.current || !haloRef.current) return;

    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      if (!c) continue;
      const bobY = c.y + Math.sin(t * c.speed + c.phase) * 0.16;
      const swayX = c.x + pointer.x * 0.12 * c.scale;

      dummy.position.set(swayX, bobY, c.z);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      bodyRef.current.setMatrixAt(i, dummy.matrix);

      const flicker = 0.85 + Math.sin(t * 7.5 + c.phase) * 0.15;
      dummy.position.set(swayX, bobY + 0.36 * c.scale, c.z);
      dummy.scale.set(c.scale * 0.9, c.scale * flicker, c.scale * 0.9);
      dummy.updateMatrix();
      flameRef.current.setMatrixAt(i, dummy.matrix);

      dummy.position.set(swayX, bobY + 0.36 * c.scale, c.z);
      dummy.scale.setScalar(c.scale * (1.1 + flicker * 0.2));
      dummy.updateMatrix();
      haloRef.current.setMatrixAt(i, dummy.matrix);
    }

    bodyRef.current.instanceMatrix.needsUpdate = true;
    flameRef.current.instanceMatrix.needsUpdate = true;
    haloRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, count]}>
        <cylinderGeometry args={[0.045, 0.052, 0.58, 12]} />
        <meshStandardMaterial
          color="#e8dcc4"
          roughness={0.65}
          metalness={0.05}
        />
      </instancedMesh>

      <instancedMesh ref={flameRef} args={[undefined, undefined, count]}>
        <coneGeometry args={[0.032, 0.13, 8]} />
        <meshBasicMaterial color="#f2bb68" />
      </instancedMesh>

      <instancedMesh ref={haloRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial
          color="#f2bb68"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
