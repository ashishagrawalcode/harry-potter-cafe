"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Golden Snitch.
 *
 * - Engraved gold sphere (procedural filigree colour + bump maps), brass
 *   equator band and studs
 * - Two wings built from fanned, tapered metallic feathers + a leading spar
 * - Evasive spring-driven darting: picks new targets, overshoots, banks and
 *   yaws so the wings stay perpendicular to travel
 * - Soft glow sprite + small warm light
 * - Click to catch: scale pulse, wing frenzy, golden spark burst, then it
 *   bolts away to a new position
 */

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const SPRING_K = 9;
const SPRING_C = 5.2;
const CATCH_DURATION = 1.2;
const BURST_COUNT = 56;
const BURST_RADIUS = 0.9;

const TAU = Math.PI * 2;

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

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  let d = (target - current) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return current + d * (1 - Math.exp(-lambda * dt));
}

function drawFiligree(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: string,
  ink: string,
  lineWidth: number
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";

  const cols = 12;
  const rows = 6;
  const cw = w / cols;
  const rh = h / rows;

  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, h);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(w, r * rh);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * cw + cw / 2;
      const cy = r * rh;
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.32, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, cw * 0.18, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - cw * 0.06, lineWidth * 0.9, 0, TAU);
      ctx.fill();
    }
  }
}

function createSnitchTextures() {
  if (typeof document === "undefined") return null;
  const w = 1024;
  const h = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = w;
  colorCanvas.height = bumpCanvas.height = h;
  const cctx = colorCanvas.getContext("2d");
  const bctx = bumpCanvas.getContext("2d");
  if (!cctx || !bctx) return null;

  drawFiligree(cctx, w, h, "#ffffff", "#8f7336", 3);
  drawFiligree(bctx, w, h, "#b4b4b4", "#2a2a2a", 3);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  for (const tex of [map, bump]) {
    tex.wrapS = THREE.RepeatWrapping;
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
  g.addColorStop(0, "rgba(255,240,200,1)");
  g.addColorStop(0.3, "rgba(255,205,120,0.5)");
  g.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One wing: fanned feathers lying in the XZ plane, spar along +X. */
function buildWingGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const feathers = 9;
  for (let i = 0; i < feathers; i++) {
    const f = i / (feathers - 1);
    const len = 0.36 - Math.abs(f - 0.35) * 0.18;
    const wid = 0.028 + (1 - f) * 0.01;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(len * 0.45, wid, len, 0);
    s.quadraticCurveTo(len * 0.5, -wid * 0.7, 0, 0);
    const g = new THREE.ShapeGeometry(s, 6);
    g.rotateX(-Math.PI / 2);
    g.rotateY(THREE.MathUtils.lerp(0.35, -0.75, f));
    parts.push(g);
  }
  const spar = new THREE.CylinderGeometry(0.0035, 0.0022, 0.38, 6, 1);
  spar.rotateZ(-Math.PI / 2);
  spar.translate(0.19, 0, 0.01);
  parts.push(spar);

  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function GoldenSnitch() {
  const clock = useThree((s) => s.clock);

  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const glowMatRef = useRef<THREE.SpriteMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const burstRef = useRef<THREE.Points>(null);

  const motion = useRef({
    pos: new THREE.Vector3(0, 2.1, -1.2),
    vel: new THREE.Vector3(),
    target: new THREE.Vector3(2, 2.3, -0.5),
    tmp: new THREE.Vector3(),
    nextAt: 0,
    yaw: 0,
    scale: 0.9,
    caughtAt: -100,
  });

  const kit = useMemo(() => {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const tex = createSnitchTextures();
    if (tex) {
      track(tex.map);
      track(tex.bump);
    }
    const glow = createGlowTexture();
    if (glow) track(glow);

    const bodyMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#d7bd87",
        map: tex?.map ?? null,
        bumpMap: tex?.bump ?? null,
        bumpScale: 1.4,
        metalness: 1,
        roughness: 0.22,
        clearcoat: 0.3,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.6,
        emissive: "#f2bb68",
        emissiveIntensity: 0.25,
      })
    );
    const wingMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#e8dcc4",
        metalness: 0.85,
        roughness: 0.28,
        side: THREE.DoubleSide,
        iridescence: 0.5,
        iridescenceIOR: 1.6,
        envMapIntensity: 1.3,
      })
    );
    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: "#c4a264",
        metalness: 1,
        roughness: 0.3,
        envMapIntensity: 1.4,
      })
    );

    // Spark burst
    const rand = mulberry32(21);
    const dirs = new Float32Array(BURST_COUNT * 3);
    const positions = new Float32Array(BURST_COUNT * 3);
    const colors = new Float32Array(BURST_COUNT * 3);
    const speeds = new Float32Array(BURST_COUNT);
    const dir = new THREE.Vector3();
    for (let i = 0; i < BURST_COUNT; i++) {
      dir.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
      dirs[i * 3] = dir.x;
      dirs[i * 3 + 1] = dir.y;
      dirs[i * 3 + 2] = dir.z;
      speeds[i] = 0.5 + rand() * 0.5;
    }
    const burstGeo = track(new THREE.BufferGeometry());
    burstGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    burstGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    return {
      bodyMat,
      wingMat,
      brassMat,
      glow,
      wingGeo: track(buildWingGeometry()),
      burst: { geometry: burstGeo, dirs, positions, colors, speeds },
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }, []);

  useEffect(() => () => kit.dispose(), [kit]);

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    []
  );

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const m = motion.current;

    const sinceCatch = t - m.caughtAt;
    const caught = sinceCatch >= 0 && sinceCatch < CATCH_DURATION;

    // Pick a fresh evasive target every second or two.
    if (t >= m.nextAt) {
      m.target.set(
        THREE.MathUtils.randFloatSpread(6.4),
        THREE.MathUtils.randFloat(1.3, 3.4),
        THREE.MathUtils.randFloat(-3.2, 0.8)
      );
      m.nextAt = t + THREE.MathUtils.randFloat(1.0, 2.8);
    }

    // Underdamped spring toward the target: overshoots like a darting insect.
    m.tmp
      .copy(m.target)
      .sub(m.pos)
      .multiplyScalar(SPRING_K)
      .addScaledVector(m.vel, -SPRING_C);
    m.vel.addScaledVector(m.tmp, dt);
    m.pos.addScaledVector(m.vel, dt);

    root.position.set(
      m.pos.x + Math.sin(t * 13) * 0.012,
      m.pos.y + Math.sin(t * 17 + 1) * 0.014 + Math.sin(t * 2.1) * 0.03,
      m.pos.z + Math.cos(t * 11) * 0.01
    );

    // Wings stay perpendicular to travel; bank into turns.
    const speed = Math.hypot(m.vel.x, m.vel.z);
    if (speed > 0.25) {
      m.yaw = dampAngle(m.yaw, Math.atan2(m.vel.x, m.vel.z), 8, dt);
    }
    root.rotation.y = m.yaw;
    root.rotation.z = THREE.MathUtils.clamp(-m.vel.x * 0.05, -0.35, 0.35);
    root.rotation.x = THREE.MathUtils.clamp(m.vel.z * 0.04, -0.3, 0.3);

    // Scale pulse on catch
    const targetScale = caught ? 1.4 : 0.9 + Math.sin(t * 3) * 0.03;
    m.scale = THREE.MathUtils.damp(m.scale, targetScale, 10, dt);
    root.scale.setScalar(m.scale);

    // Wing flutter (left mirrored via negative scale, so opposite sign)
    const flapRate = caught ? 62 : 40;
    const flap = Math.sin(t * flapRate) * 0.7 + 0.15;
    if (rightWingRef.current) rightWingRef.current.rotation.z = flap;
    if (leftWingRef.current) leftWingRef.current.rotation.z = -flap;

    // Glow + light
    const catchFade = caught ? 1 - sinceCatch / CATCH_DURATION : 0;
    if (glowMatRef.current) {
      glowMatRef.current.opacity = 0.55 + Math.sin(t * 5) * 0.12 + catchFade * 0.45;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 4 + catchFade * 14 + Math.sin(t * 9) * 0.6;
    }

    // Spark burst
    const burst = burstRef.current;
    if (burst) {
      const active = sinceCatch >= 0 && sinceCatch < CATCH_DURATION;
      burst.visible = active;
      if (active) {
        const k = sinceCatch / CATCH_DURATION;
        const ease = 1 - Math.pow(1 - k, 2.2);
        const { dirs, positions, colors, speeds } = kit.burst;
        for (let i = 0; i < BURST_COUNT; i++) {
          const i3 = i * 3;
          const sp = (speeds[i] ?? 0.5) * BURST_RADIUS * ease;
          positions[i3] = (dirs[i3] ?? 0) * sp;
          positions[i3 + 1] = (dirs[i3 + 1] ?? 0) * sp - 0.35 * k * k;
          positions[i3 + 2] = (dirs[i3 + 2] ?? 0) * sp;
          const fade =
            Math.pow(1 - k, 1.5) * (0.6 + 0.4 * Math.sin(t * 30 + i * 1.7));
          colors[i3] = fade;
          colors[i3 + 1] = 0.8 * fade;
          colors[i3 + 2] = 0.42 * fade;
        }
        burst.geometry.getAttribute("position").needsUpdate = true;
        burst.geometry.getAttribute("color").needsUpdate = true;
      }
    }
  });

  return (
    <group
      ref={rootRef}
      scale={0.9}
      onClick={(e) => {
        e.stopPropagation();
        const m = motion.current;
        m.caughtAt = clock.getElapsedTime();
        m.nextAt = 0; // bolt to a new spot immediately
        m.vel.add(
          new THREE.Vector3(
            THREE.MathUtils.randFloatSpread(8),
            THREE.MathUtils.randFloatSpread(4),
            THREE.MathUtils.randFloatSpread(6)
          )
        );
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Engraved gold body */}
      <mesh material={kit.bodyMat} castShadow>
        <sphereGeometry args={[0.09, 48, 32]} />
      </mesh>

      {/* Brass equator band + studs */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={kit.brassMat}>
        <torusGeometry args={[0.0905, 0.0045, 10, 48]} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.0925, 0, Math.sin(a) * 0.0925]}
            material={kit.brassMat}
          >
            <sphereGeometry args={[0.006, 10, 8]} />
          </mesh>
        );
      })}

      {/* Wings */}
      <group ref={rightWingRef} position={[0.07, 0.01, 0]}>
        <mesh geometry={kit.wingGeo} material={kit.wingMat} />
      </group>
      <group ref={leftWingRef} position={[-0.07, 0.01, 0]} scale={[-1, 1, 1]}>
        <mesh geometry={kit.wingGeo} material={kit.wingMat} />
      </group>

      {/* Glow + light */}
      <sprite scale={[0.6, 0.6, 1]}>
        <spriteMaterial
          ref={glowMatRef}
          map={kit.glow ?? undefined}
          color="#f2bb68"
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <pointLight
        ref={lightRef}
        color="#f2bb68"
        intensity={4}
        distance={4}
        decay={2}
      />

      {/* Catch burst */}
      <points
        ref={burstRef}
        geometry={kit.burst.geometry}
        visible={false}
        frustumCulled={false}
        raycast={() => null}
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
  );
}