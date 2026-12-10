"use client";

export function EnvironmentLighting() {
  return (
    <>
      <fog attach="fog" args={["#080c0a", 8, 28]} />
      <ambientLight intensity={0.28} color="#234b36" />
      <directionalLight
        position={[4, 9, 5]}
        intensity={0.9}
        color="#c4a264"
      />
      <pointLight
        position={[0, 3.5, 1.5]}
        intensity={2.4}
        distance={16}
        color="#f2bb68"
      />
      <pointLight
        position={[-4, 2, -4]}
        intensity={1.1}
        distance={14}
        color="#234b36"
      />
    </>
  );
}
