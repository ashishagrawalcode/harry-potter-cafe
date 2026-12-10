"use client";

import { useMemo, useRef } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Interactive procedural 3D signature beverage (Butterbeer chalice).
 * Designed with a modular group transform so a future Blender GLB model
 * can drop in without changing the pointer/scroll interaction rig.
 */
export function HeroBeverage() {
  const groupRef = useRef<THREE.Group>(null);
  const dragVelocity = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });

  const glassGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0.0, -0.62),
      new THREE.Vector2(0.32, -0.62),
      new THREE.Vector2(0.34, -0.54),
      new THREE.Vector2(0.28, -0.35),
      new THREE.Vector2(0.35, 0.05),
      new THREE.Vector2(0.42, 0.48),
      new THREE.Vector2(0.44, 0.56),
    ];
    return new THREE.LatheGeometry(points, 32);
  }, []);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isDragging.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastPointer.current.x;
    const dy = e.clientY - lastPointer.current.y;
    dragVelocity.current.y += dx * 0.008;
    dragVelocity.current.x += dy * 0.004;
    lastPointer.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const scrollProgress = scrollProgressRef.current;

    // Scroll-driven centering from right hero slot toward center
    groupRef.current.position.x = THREE.MathUtils.lerp(
      1.65,
      0,
      Math.min(scrollProgress * 2.5, 1)
    );
    groupRef.current.position.y = 1.25 + Math.sin(t * 1.4) * 0.07;

    // Apply drag inertia with natural damping + subtle pointer tilt
    groupRef.current.rotation.y += dragVelocity.current.y;
    groupRef.current.rotation.x = THREE.MathUtils.clamp(
      groupRef.current.rotation.x + dragVelocity.current.x,
      -0.35,
      0.35
    );
    dragVelocity.current.x *= 0.92;
    dragVelocity.current.y *= 0.92;

    if (!isDragging.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.35,
        0.04
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.12,
        0.04
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={[1.65, 1.25, 0.4]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Curved Lathe glass vessel (alpha-blended, no expensive transmission pass) */}
      <mesh geometry={glassGeometry}>
        <meshStandardMaterial
          color="#e8dcc4"
          transparent
          opacity={0.28}
          roughness={0.08}
          metalness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Antique brass collar */}
      <mesh position={[0, -0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.29, 0.022, 12, 32]} />
        <meshStandardMaterial
          color="#c4a264"
          roughness={0.32}
          metalness={0.85}
        />
      </mesh>

      {/* Mug handle */}
      <mesh position={[0.42, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.25, 0.05, 12, 24, Math.PI]} />
        <meshPhysicalMaterial
          color="#e8dcc4"
          transparent
          opacity={0.35}
          roughness={0.1}
        />
      </mesh>

      {/* Glowing amber Butterbeer liquid */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.37, 0.27, 0.86, 28]} />
        <meshStandardMaterial
          color="#c47a2c"
          emissive="#f2bb68"
          emissiveIntensity={0.35}
          roughness={0.2}
          metalness={0.1}
        />
      </mesh>

      {/* Ivory foam dome */}
      <mesh position={[0, 0.46, 0]}>
        <cylinderGeometry args={[0.4, 0.38, 0.2, 28]} />
        <meshStandardMaterial
          color="#f4ead5"
          roughness={0.85}
          metalness={0.02}
        />
      </mesh>

      {/* Warm rim light */}
      <pointLight
        position={[0.6, 0.5, 0.8]}
        intensity={1.5}
        distance={4}
        color="#f2bb68"
      />
    </group>
  );
}
