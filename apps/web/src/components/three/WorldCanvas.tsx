"use client";

import {
  Component,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode } from "postprocessing";
import * as THREE from "three";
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

/* -------------------------------------------------------------------------- */
/*  Fallback (no WebGL, context lost, or still booting)                        */
/* -------------------------------------------------------------------------- */

const FALLBACK_CANDLES = [
  { left: "9%", top: "16%", size: 150, delay: "0s", duration: "2.6s" },
  { left: "24%", top: "30%", size: 110, delay: "0.7s", duration: "3.1s" },
  { left: "41%", top: "12%", size: 130, delay: "1.4s", duration: "2.9s" },
  { left: "63%", top: "26%", size: 120, delay: "0.3s", duration: "3.4s" },
  { left: "79%", top: "14%", size: 160, delay: "1.1s", duration: "2.7s" },
  { left: "90%", top: "34%", size: 100, delay: "1.8s", duration: "3.2s" },
] as const;

function WebGLFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-obsidian"
      style={{
        backgroundImage: [
          "radial-gradient(120% 80% at 50% 0%, rgba(35,75,54,0.38) 0%, transparent 60%)",
          "radial-gradient(70% 45% at 50% 100%, rgba(196,162,100,0.14) 0%, transparent 70%)",
          "linear-gradient(to bottom, #121C16 0%, #080C0A 100%)",
        ].join(", "),
      }}
    >
      {FALLBACK_CANDLES.map((c, i) => (
        <div
          key={i}
          className="absolute animate-pulse rounded-full"
          style={{
            left: c.left,
            top: c.top,
            width: c.size,
            height: c.size,
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(circle, rgba(242,187,104,0.5) 0%, rgba(242,187,104,0.12) 40%, transparent 70%)",
            animationDelay: c.delay,
            animationDuration: c.duration,
          }}
        />
      ))}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, rgba(8,12,10,0.85) 100%)",
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Error boundary (render-time failures inside the Canvas)                    */
/* -------------------------------------------------------------------------- */

interface BoundaryProps {
  children: ReactNode;
}

class CanvasBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[WorldCanvas] 3D scene failed, showing fallback.", error);
  }

  render() {
    return this.state.failed ? <WebGLFallback /> : this.props.children;
  }
}

/* -------------------------------------------------------------------------- */
/*  Renderer tuning + post-processing                                          */
/* -------------------------------------------------------------------------- */

/** With the composer, tone mapping happens in the ToneMapping effect instead. */
function RendererTuning({ post }: { post: boolean }) {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    gl.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
  }, [gl, post]);

  return null;
}

function PostFX() {
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <Bloom
        intensity={0.85}
        luminanceThreshold={0.82}
        luminanceSmoothing={0.35}
        mipmapBlur
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette
        offset={0.28}
        darkness={0.7}
        blendFunction={BlendFunction.NORMAL}
      />
    </EffectComposer>
  );
}

/* -------------------------------------------------------------------------- */
/*  WorldCanvas                                                                */
/* -------------------------------------------------------------------------- */

export function WorldCanvas() {
  const storeQuality = useStorefrontStore((s) => s.quality);

  // Runtime adaptation: first drop resolution, then drop to the low tier.
  const [dprCap, setDprCap] = useState(1.5);
  const [degraded, setDegraded] = useState(false);

  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const quality = degraded ? "low" : storeQuality;
  const high = quality === "high";
  const dpr: [number, number] = high ? [1, dprCap] : [1, 1];

  return (
    <CanvasBoundary>
      {(!ready || contextLost) && <WebGLFallback />}

      <div
        aria-hidden="true"
        className={`fixed inset-0 z-0 transition-opacity duration-[1800ms] ease-out ${ready && !contextLost ? "opacity-100" : "opacity-0"
          }`}
      >
        <Canvas
          key={canvasKey}
          dpr={dpr}
          camera={{ position: [0, 1.6, 5.5], fov: 45, near: 0.1, far: 60 }}
          gl={{
            antialias: !high, // the composer provides MSAA on high
            alpha: true,
            powerPreference: "high-performance",
            stencil: false,
          }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            el.addEventListener("webglcontextlost", (event) => {
              event.preventDefault(); // allow the browser to restore it
              setContextLost(true);
            });
            el.addEventListener("webglcontextrestored", () => {
              setContextLost(false);
              setCanvasKey((k) => k + 1); // rebuild GPU resources cleanly
            });
            setReady(true);
          }}
        >
          <RendererTuning post={high} />
          <fogExp2 attach="fog" args={["#080C0A", 0.03]} />

          <PerformanceMonitor
            onDecline={() => {
              if (dprCap > 1) setDprCap(1);
              else setDegraded(true);
            }}
          />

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

          {high && <PostFX />}
        </Canvas>
      </div>
    </CanvasBoundary>
  );
}