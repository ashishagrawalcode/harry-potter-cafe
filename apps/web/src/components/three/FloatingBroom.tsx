"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Procedural wizarding broomstick.
 *
 * - Lathe-turned mahogany shaft with a seamless procedural grain + bump map
 * - Helical leather grip wrap, brass ferrule + decorative bands
 * - ~260 individually tapered, colour-varied straw bristles (single draw call)
 * - Twine-bound neck, bushy core fill, and a soft ember trail
 * - Glides on scroll, banks into its motion and reacts to the pointer
 *
 * Local build axis is +Y (handle tip) → -Y (bristles). The inner group rotates
 * that axis onto world X so the broom travels handle-first.
 */

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const SHAFT_BOTTOM = -1.0;
const SHAFT_TOP = 1.45;
const BRISTLE_TOP = -0.98;
const BRISTLE_COUNT = 260;
const TRAIL_COUNT = 72;
const TAIL_Y = -1.75;

const STRAW_PALETTE = ["#a68346", "#c9a45a", "#8a6a34", "#d7bd87", "#b5924d"];

const BAND_SPECS = [
  { y: 0.88, h: 0.05 },
  { y: 0.97, h: 0.026 },
  { y: 1.3, h: 0.06 },
  { y: 1.38, h: 0.022 },
] as const;

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shaftRadius(y: number) {
  const t = THREE.MathUtils.clamp(
    (y - SHAFT_BOTTOM) / (SHAFT_TOP - SHAFT_BOTTOM),
    0,
    1
  );
  return THREE.MathUtils.lerp(0.047, 0.03, Math.pow(t, 0.8));
}

/** Seamless-in-U procedural wood grain (colour + bump). */
function createWoodTextures() {
  if (typeof document === "undefined") return null;
  const w = 256;
  const h = 512;
  const TAU = Math.PI * 2;

  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = h;
  const cctx = colorCanvas.getContext("2d");
  const bctx = bumpCanvas.getContext("2d");
  if (!cctx || !bctx) return null;

  const cImg = cctx.createImageData(w, h);
  const bImg = bctx.createImageData(w, h);
  const rand = mulberry32(42);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const warp =
        Math.sin(y * 0.011 + (TAU * 3 * x) / w) * 0.012 +
        Math.sin(y * 0.031 - (TAU * 5 * x) / w) * 0.006;
      const u = x / w + warp;
      const ring = Math.sin(TAU * 22 * u);
      const fine = Math.sin(TAU * 96 * u + Math.sin(y * 0.05) * 0.7);
      const pore = rand();
      let v = 0.5 + ring * 0.2 + fine * 0.07 + (pore - 0.5) * 0.1;
      if (pore > 0.985) v -= 0.25;
      v = THREE.MathUtils.clamp(v, 0, 1);

      const i = (y * w + x) * 4;
      cImg.data[i] = 34 + v * 70;
      cImg.data[i + 1] = 17 + v * 36;
      cImg.data[i + 2] = 10 + v * 22;
      cImg.data[i + 3] = 255;

      const b = 255 * (0.3 + 0.7 * v);
      bImg.data[i] = b;
      bImg.data[i + 1] = b;
      bImg.data[i + 2] = b;
      bImg.data[i + 3] = 255;
    }
  }
  cctx.putImageData(cImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  for (const tex of [map, bump]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    tex.anisotropy = 8;
  }
  return { map, bump };
}

function createGlowTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,236,190,1)");
  g.addColorStop(0.25, "rgba(255,196,110,0.55)");
  g.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------- */
/*  Geometry builders                                                         */
/* -------------------------------------------------------------------------- */

function buildShaftGeometry() {
  const pts: THREE.Vector2[] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const y = THREE.MathUtils.lerp(SHAFT_BOTTOM, SHAFT_TOP, i / steps);
    const knot = Math.sin(i * 1.7) * 0.0006; // hand-turned irregularity
    pts.push(new THREE.Vector2(shaftRadius(y) + knot, y));
  }
  const rEnd = shaftRadius(SHAFT_TOP);
  for (let k = 1; k <= 8; k++) {
    const a = (k / 8) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        rEnd * Math.cos(a),
        SHAFT_TOP + rEnd * 1.4 * Math.sin(a)
      )
    );
  }
  return new THREE.LatheGeometry(pts, 28);
}

function buildBandGeometry(radius: number, height: number) {
  const hh = height / 2;
  const pts = [
    new THREE.Vector2(radius, -hh),
    new THREE.Vector2(radius + 0.006, -hh + 0.004),
    new THREE.Vector2(radius + 0.007, 0),
    new THREE.Vector2(radius + 0.006, hh - 0.004),
    new THREE.Vector2(radius, hh),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function buildFerruleGeometry() {
  const pts = [
    new THREE.Vector2(0.064, -1.03),
    new THREE.Vector2(0.073, -1.012),
    new THREE.Vector2(0.074, -0.97),
    new THREE.Vector2(0.066, -0.925),
    new THREE.Vector2(0.056, -0.885),
    new THREE.Vector2(0.052, -0.86),
    new THREE.Vector2(0.058, -0.845),
    new THREE.Vector2(0.054, -0.825),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

function buildGripWrapGeometry() {
  const y0 = 0.1;
  const y1 = 0.78;
  const turns = 15;
  const perTurn = 14;
  const total = turns * perTurn;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= total; i++) {
    const f = i / total;
    const y = THREE.MathUtils.lerp(y0, y1, f);
    const a = f * turns * Math.PI * 2;
    const r = shaftRadius(y) + 0.0045;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts),
    total * 2,
    0.0066,
    6,
    false
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function FloatingBroom() {
  const rootRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const bristleRef = useRef<THREE.InstancedMesh>(null);
  const trailRef = useRef<THREE.Points>(null);
  const smoothScroll = useRef(0);

  const kit = useMemo(() => {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const wood = createWoodTextures();
    if (wood) {
      track(wood.map);
      track(wood.bump);
    }
    const glow = createGlowTexture();
    if (glow) track(glow);

    const woodMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        map: wood?.map ?? null,
        bumpMap: wood?.bump ?? null,
        bumpScale: 1.2,
        roughness: 0.52,
        metalness: 0.02,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
        envMapIntensity: 1.1,
      })
    );
    const brassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#c4a264",
        roughness: 0.28,
        metalness: 1,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.6,
      })
    );
    const leatherMat = track(
      new THREE.MeshStandardMaterial({
        color: "#1d100a",
        roughness: 0.82,
        metalness: 0.02,
      })
    );
    const twineMat = track(
      new THREE.MeshStandardMaterial({
        color: "#6b5230",
        roughness: 1,
        metalness: 0,
      })
    );
    const strawMat = track(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.82,
        metalness: 0.04,
        side: THREE.DoubleSide,
        envMapIntensity: 0.8,
      })
    );
    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: "#5b4524",
        roughness: 1,
        side: THREE.DoubleSide,
      })
    );

    const strandGeo = track(
      new THREE.CylinderGeometry(0.0036, 0.0008, 1, 5, 1, true).translate(
        0,
        -0.5,
        0
      )
    );

    // Trail particles (local space, streaming away from the bristle tips)
    const rand = mulberry32(5);
    const positions = new Float32Array(TRAIL_COUNT * 3);
    const colors = new Float32Array(TRAIL_COUNT * 3);
    const seeds = new Float32Array(TRAIL_COUNT * 3);
    for (let i = 0; i < TRAIL_COUNT * 3; i++) seeds[i] = rand();
    const trailGeo = track(new THREE.BufferGeometry());
    trailGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    trailGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    return {
      woodMat,
      brassMat,
      leatherMat,
      twineMat,
      strawMat,
      coreMat,
      glow,
      shaft: track(buildShaftGeometry()),
      ferrule: track(buildFerruleGeometry()),
      grip: track(buildGripWrapGeometry()),
      bands: BAND_SPECS.map(({ y, h }) => ({
        y,
        geo: track(buildBandGeometry(shaftRadius(y) + 0.0015, h)),
      })),
      strandGeo,
      trail: { geometry: trailGeo, positions, colors, seeds },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }, []);

  useEffect(() => () => kit.dispose(), [kit]);

  // Fill the instanced straw bundle once.
  useLayoutEffect(() => {
    const mesh = bristleRef.current;
    if (!mesh) return;
    const rand = mulberry32(11);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const down = new THREE.Vector3(0, -1, 0);
    const col = new THREE.Color();

    for (let i = 0; i < BRISTLE_COUNT; i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * 0.05;
      const outer = rr / 0.05;
      pos.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      const splay = 0.02 + outer * 0.2 + rand() * 0.05;
      dir.set(Math.cos(a) * splay, -1, Math.sin(a) * splay).normalize();
      q.setFromUnitVectors(down, dir);
      const len = 0.78 + rand() * 0.28 - outer * 0.12;
      const thick = 0.8 + rand() * 0.7;
      scl.set(thick, len, thick);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);

      const hex = STRAW_PALETTE[Math.floor(rand() * STRAW_PALETTE.length)];
      col
        .set(hex ?? "#a68346")
        .offsetHSL(0, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.08);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    smoothScroll.current = THREE.MathUtils.damp(
      smoothScroll.current,
      scrollProgressRef.current,
      3.2,
      dt
    );
    const scroll = smoothScroll.current;

    const prevX = root.position.x;
    root.position.x = THREE.MathUtils.lerp(
      -2.4,
      2.2,
      Math.min(scroll * 1.4, 1)
    );
    root.position.y = 2.6 + Math.sin(t * 1.1) * 0.14 + Math.sin(t * 2.3) * 0.03;
    root.position.z = -2.5 + Math.sin(t * 0.45) * 0.35;

    const vx = dt > 0 ? (root.position.x - prevX) / dt : 0;
    root.rotation.z =
      -0.18 +
      Math.sin(t * 0.8) * 0.05 +
      THREE.MathUtils.clamp(vx * 0.02, -0.1, 0.1);
    root.rotation.y = 0.35 + state.pointer.x * 0.25 + scroll * 0.4;
    root.rotation.x = Math.sin(t * 0.9) * 0.06 + state.pointer.y * 0.05;

    // Bristle sway
    const tail = tailRef.current;
    if (tail) {
      tail.rotation.x = Math.sin(t * 2.6) * 0.035;
      tail.rotation.z = Math.sin(t * 2.1 + 1.1) * 0.05 + vx * 0.004;
    }

    // Ember trail
    const pts = trailRef.current;
    if (pts) {
      const { positions, colors, seeds } = kit.trail;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const i3 = i * 3;
        const s0 = seeds[i3] ?? 0;
        const s1 = seeds[i3 + 1] ?? 0;
        const s2 = seeds[i3 + 2] ?? 0;
        const age = (t * 0.38 + s0) % 1;
        const spread = 0.015 + age * 0.14;
        const ang = s1 * Math.PI * 2 + age * 4;
        positions[i3] = Math.cos(ang) * spread;
        positions[i3 + 1] = TAIL_Y - 0.15 - age * 1.5;
        positions[i3 + 2] = Math.sin(ang) * spread;
        const fade =
          Math.pow(1 - age, 1.8) * (0.55 + 0.45 * Math.sin(t * 7 + s2 * 20));
        colors[i3] = fade;
        colors[i3 + 1] = 0.78 * fade;
        colors[i3 + 2] = 0.4 * fade;
      }
      const geo = pts.geometry;
      const posAttr = geo.getAttribute("position");
      const colAttr = geo.getAttribute("color");
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  });

  return (
    <group ref={rootRef} position={[-2.4, 2.6, -2.5]} scale={0.72}>
      <group position={[0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        {/* Mahogany shaft */}
        <mesh geometry={kit.shaft} material={kit.woodMat} castShadow />

        {/* Brass bands */}
        {kit.bands.map(({ y, geo }) => (
          <mesh
            key={y}
            geometry={geo}
            material={kit.brassMat}
            position={[0, y, 0]}
          />
        ))}

        {/* Leather grip: under-layer + helical wrap */}
        <mesh
          position={[0, 0.44, 0]}
          material={kit.leatherMat}
        >
          <cylinderGeometry
            args={[shaftRadius(0.78) + 0.002, shaftRadius(0.1) + 0.002, 0.68, 24, 1, true]}
          />
        </mesh>
        <mesh geometry={kit.grip} material={kit.leatherMat} />

        {/* Brass ferrule at the bristle neck */}
        <mesh geometry={kit.ferrule} material={kit.brassMat} />

        {/* Bristle bundle (pivots at the neck so it can sway) */}
        <group ref={tailRef} position={[0, BRISTLE_TOP, 0]}>
          <instancedMesh
            ref={bristleRef}
            args={[kit.strandGeo, kit.strawMat, BRISTLE_COUNT]}
            frustumCulled={false}
            castShadow
          />

          {/* Dense inner fill so the bundle never looks hollow */}
          <mesh position={[0, -0.41, 0]} material={kit.coreMat}>
            <cylinderGeometry args={[0.062, 0.15, 0.82, 20, 1, true]} />
          </mesh>

          {/* Twine binding */}
          <mesh position={[0, -0.07, 0]} material={kit.twineMat}>
            <cylinderGeometry args={[0.058, 0.07, 0.18, 24]} />
          </mesh>
          {[-0.01, -0.07, -0.13].map((y, i) => (
            <mesh
              key={y}
              position={[0, y, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              material={kit.twineMat}
            >
              <torusGeometry args={[0.062 + i * 0.0045, 0.0085, 8, 28]} />
            </mesh>
          ))}
        </group>

        {/* Ember trail */}
        <points
          ref={trailRef}
          geometry={kit.trail.geometry}
          frustumCulled={false}
        >
          <pointsMaterial
            map={kit.glow ?? undefined}
            size={0.07}
            sizeAttenuation
            vertexColors
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>
    </group>
  );
}