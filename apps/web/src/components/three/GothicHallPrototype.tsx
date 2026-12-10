"use client";

const PILLAR_X = [-5.8, 5.8];
const PILLAR_Z = [-2, -7, -12];

/**
 * Multi-part Gothic stone columns (plinth, fluted shaft, capital, and overhead ribs)
 * framing the Great Hall viewport without blocking the center cinematic backdrop.
 */
export function GothicHallPrototype() {
  return (
    <group>
      {PILLAR_X.map((x) =>
        PILLAR_Z.map((z) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            {/* Stepped stone plinth */}
            <mesh position={[0, -1.6, 0]}>
              <boxGeometry args={[1.15, 0.9, 1.15]} />
              <meshStandardMaterial
                color="#141b17"
                roughness={0.92}
                metalness={0.08}
              />
            </mesh>
            {/* Fluted stone shaft */}
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.34, 0.42, 7.2, 16]} />
              <meshStandardMaterial
                color="#18201c"
                roughness={0.88}
                metalness={0.1}
              />
            </mesh>
            {/* Carved stone capital */}
            <mesh position={[0, 5.9, 0]}>
              <cylinderGeometry args={[0.58, 0.36, 0.55, 8]} />
              <meshStandardMaterial
                color="#1c2520"
                roughness={0.85}
                metalness={0.14}
              />
            </mesh>
            {/* Brass trim ring */}
            <mesh position={[0, 5.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.39, 0.025, 8, 24]} />
              <meshStandardMaterial
                color="#c4a264"
                roughness={0.35}
                metalness={0.82}
              />
            </mesh>
          </group>
        ))
      )}

      {/* Overhead Gothic vault ribs */}
      {PILLAR_Z.map((z) => (
        <mesh key={`arch-${z}`} position={[0, 5.8, z]}>
          <torusGeometry args={[5.8, 0.14, 10, 48, Math.PI]} />
          <meshStandardMaterial
            color="#151d19"
            roughness={0.9}
            metalness={0.08}
          />
        </mesh>
      ))}
    </group>
  );
}
