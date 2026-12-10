"use client";

import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { EnvironmentLighting } from "./EnvironmentLighting";
import { GothicHallPrototype } from "./GothicHallPrototype";
import { FloatingCandles } from "./FloatingCandles";
import { MagicParticles } from "./MagicParticles";
import { CameraRig } from "./CameraRig";
import { HeroBeverage } from "./HeroBeverage";
import { FloatingBroom } from "./FloatingBroom";
import { GoldenSnitch } from "./GoldenSnitch";
import { EnchantedRunes } from "./EnchantedRunes";
import { useStorefrontStore } from "@/stores/useStorefrontStore";

function WebGLFallback() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 bg-gradient-to-b from-midnight-forest via-obsidian to-obsidian"
    />
  );
}

export function WorldCanvas() {
  const quality = useStorefrontStore((s) => s.quality);
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return <WebGLFallback />;
  }

  const dpr: [number, number] = quality === "high" ? [1, 1.5] : [1, 1];

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 1.6, 5.5], fov: 45, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", () =>
            setHasError(true)
          );
        }}
      >
        <Suspense fallback={null}>
          <EnvironmentLighting />
          <GothicHallPrototype />
          <FloatingCandles count={quality === "low" ? 14 : 28} />
          <MagicParticles count={quality === "low" ? 80 : 160} />
          <HeroBeverage />
          <FloatingBroom />
          <GoldenSnitch />
          <EnchantedRunes />
          <CameraRig />
        </Suspense>
      </Canvas>
    </div>
  );
}
