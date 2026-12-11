"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Enchanted armillary astrolabe.
 *
 * - Three counter-rotating gimbal rings. Each one is a dark brass band with an
 *   engraved rune inscription (glyphs are drawn procedurally, an original
 *   invented script) framed by two brass rims and a ring of index ticks.
 * - The runes glow through a small shader: a pulse of light travels around each
 *   ring, and the whole thing "awakens" (brighter, faster pulse) as you scroll.
 * - A burning core with a halo and flickering light, two crossed inner rings and
 *   five small satellites orbiting on tilted planes.
 *
 * The group sits at [0, 1.5, -4.5] like before, and ring radii are unchanged.
 */

const TAU = Math.PI * 2;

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

function createGlowTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,236,190,1)");
  g.addColorStop(0.3, "rgba(255,196,110,0.5)");
  g.addColorStop(1, "rgba(255,170,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * A strip of invented runic glyphs (alpha only). Each glyph is a stem with a few
 * branches on a small lattice, so it reads as a script without copying one.
 */
function createRuneTexture(glyphCount: number, cellAspect: number, seed: number) {
  if (typeof document === "undefined") return null;
  const h = 112;
  const cellW = Math.round(h * cellAspect);
  const canvas = document.createElement("canvas");
  canvas.width = cellW * glyphCount;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = mulberry32(seed);
  const lw = h * 0.05;
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = lw * 1.6;

  // Framing rails
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = lw * 0.55;
  for (const y of [h * 0.09, h * 0.91]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = lw;

  const gh = h * 0.56;
  const gw = Math.min(cellW * 0.5, gh * 0.62);
  const levels = [-1, -0.5, 0, 0.5, 1];

  for (let g = 0; g < glyphCount; g++) {
    const cx = g * cellW + cellW / 2;
    const cy = h / 2;
    const pt = (u: number, v: number): readonly [number, number] =>
      [cx + (u * gw) / 2, cy + (v * gh) / 2] as const;

    const stemX = rand() < 0.2 ? (rand() < 0.5 ? -0.5 : 0.5) : 0;
    ctx.beginPath();
    const [sx0, sy0] = pt(stemX, -1);
    const [sx1, sy1] = pt(stemX, 1);
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx1, sy1);

    const branches = 2 + Math.floor(rand() * 3);
    for (let b = 0; b < branches; b++) {
      const a = levels[Math.floor(rand() * levels.length)] ?? 0;
      const c = levels[Math.floor(rand() * levels.length)] ?? 0;
      const side = rand() < 0.5 ? -1 : 1;
      const [ax, ay] = pt(stemX, a);
      const [bx, by] = pt(side, c);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    ctx.stroke();

    if (rand() < 0.3) {
      const [dx, dy] = pt(0, rand() < 0.5 ? -1.35 : 1.35);
      ctx.beginPath();
      ctx.arc(dx, dy, lw * 0.8, 0, TAU);
      ctx.fill();
    }

    // Separator dot between glyphs
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc((g + 1) * cellW, cy, lw * 0.5, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

interface RingSpec {
  radius: number;
  band: number;
  tube: number;
  ticks: number;
  spin: number;
  scrollSpin: number;
  tilt: readonly [number, number];
  pointer: number;
  color: string;
  seed: number;
}

const RING_SPECS: RingSpec[] = [
  {
    radius: 2.6,
    band: 0.2,
    tube: 0.024,
    ticks: 96,
    spin: 0.14,
    scrollSpin: 1.2,
    tilt: [0.4, 0.0],
    pointer: 1,
    color: "#f2bb68",
    seed: 11,
  },
  {
    radius: 2.25,
    band: 0.16,
    tube: 0.02,
    ticks: 72,
    spin: -0.22,
    scrollSpin: -1.5,
    tilt: [-0.15, 0.3],
    pointer: -0.8,
    color: "#ffd592",
    seed: 23,
  },
  {
    radius: 1.95,
    band: 0.13,
    tube: 0.016,
    ticks: 60,
    spin: 0.3,
    scrollSpin: 1.9,
    tilt: [0.9, -0.2],
    pointer: 1.3,
    color: "#f2bb68",
    seed: 37,
  },
];

function RuneRing({ spec }: { spec: RingSpec }) {
  const groupRef = useRef<THREE.Group>(null);
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const awake = useRef(0);

  const kit = useMemo(() => {
    const glyphs = 16;
    const circ = TAU * spec.radius;
    const repeat = Math.max(1, Math.round(circ / (spec.band * 0.82 * glyphs)));
    const cellAspect = circ / (repeat * glyphs) / spec.band;
    const tex = createRuneTexture(glyphs, cellAspect, spec.seed);

    const uniforms = {
      uMap: { value: tex },
      uColor: { value: new THREE.Color(spec.color) },
      uTime: { value: 0 },
      uAwake: { value: 0 },
      uPhase: { value: spec.seed },
      uRepeat: { value: repeat },
    };

    const bandMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        uniform float uTime;
        uniform float uAwake;
        uniform float uPhase;
        uniform float uRepeat;
        varying vec2 vUv;
        void main() {
          float a = texture2D(uMap, vec2(vUv.x * uRepeat, vUv.y)).a;
          float travel = 0.5 + 0.5 * sin(vUv.x * 12.56637 - uTime * (1.1 + uAwake) + uPhase);
          float pulse = pow(travel, 5.0);
          float k = 0.55 + uAwake * 0.9 + pulse * (1.2 + uAwake * 1.6);
          gl_FragColor = vec4(uColor * k, a * 0.9);
        }
      `,
    });

    const bandGeo = new THREE.CylinderGeometry(spec.radius, spec.radius, spec.band, 160, 1, true);
    bandGeo.rotateX(Math.PI / 2);
    const backGeo = new THREE.CylinderGeometry(spec.radius, spec.radius, spec.band, 160, 1, true);
    backGeo.rotateX(Math.PI / 2);
    const backMat = new THREE.MeshStandardMaterial({
      color: "#150f08",
      metalness: 0.7,
      roughness: 0.45,
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
    });

    const rimGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 12, 160);
    const tickGeo = new THREE.BoxGeometry(0.012, 0.07, 0.014);
    const brassMat = new THREE.MeshStandardMaterial({
      color: "#c4a264",
      metalness: 0.92,
      roughness: 0.26,
      envMapIntensity: 1.5,
      emissive: new THREE.Color("#3a2a10"),
      emissiveIntensity: 0.4,
    });

    return {
      tex,
      uniforms,
      bandMat,
      bandGeo,
      backGeo,
      backMat,
      rimGeo,
      tickGeo,
      brassMat,
      outerScale: (spec.radius + 0.004) / spec.radius,
      innerScale: (spec.radius - 0.004) / spec.radius,
    };
  }, [spec]);

  useEffect(
    () => () => {
      kit.tex?.dispose();
      kit.bandMat.dispose();
      kit.bandGeo.dispose();
      kit.backGeo.dispose();
      kit.backMat.dispose();
      kit.rimGeo.dispose();
      kit.tickGeo.dispose();
      kit.brassMat.dispose();
    },
    [kit]
  );

  // Index ticks around the outside of the band
  useLayoutEffect(() => {
    const mesh = ticksRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const axis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < spec.ticks; i++) {
      const a = (i / spec.ticks) * TAU;
      const major = i % 6 === 0;
      const r = spec.radius + (major ? 0.045 : 0.035);
      p.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      q.setFromAxisAngle(axis, a - Math.PI / 2);
      s.set(1, major ? 1.8 : 1, 1);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [spec]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const scroll = scrollProgressRef.current;

    awake.current = THREE.MathUtils.damp(
      awake.current,
      THREE.MathUtils.smoothstep(scroll, 0.25, 0.85),
      2.5,
      dt
    );

    g.rotation.set(
      spec.tilt[0] + state.pointer.y * 0.15 * spec.pointer + Math.sin(t * 0.2 + spec.seed) * 0.03,
      spec.tilt[1] + state.pointer.x * 0.2 * spec.pointer,
      t * spec.spin + scroll * spec.scrollSpin
    );

    kit.uniforms.uTime.value = t;
    kit.uniforms.uAwake.value = awake.current;
  });

  return (
    <group ref={groupRef}>
      <mesh geometry={kit.backGeo} material={kit.backMat} />
      <mesh
        geometry={kit.bandGeo}
        material={kit.bandMat}
        scale={[kit.outerScale, kit.outerScale, 1]}
        renderOrder={4}
      />
      <mesh
        geometry={kit.bandGeo}
        material={kit.bandMat}
        scale={[kit.innerScale, kit.innerScale, 1]}
        renderOrder={4}
      />
      <mesh geometry={kit.rimGeo} material={kit.brassMat} position={[0, 0, spec.band / 2]} />
      <mesh geometry={kit.rimGeo} material={kit.brassMat} position={[0, 0, -spec.band / 2]} />
      <instancedMesh
        ref={ticksRef}
        args={[kit.tickGeo, kit.brassMat, spec.ticks]}
        frustumCulled={false}
      />
    </group>
  );
}

const SATELLITES = [
  { r: 0.7, tiltX: 0.5, tiltZ: 0.2, speed: 0.9, phase: 0.0, size: 0.045 },
  { r: 0.95, tiltX: -0.8, tiltZ: 0.4, speed: -0.65, phase: 1.7, size: 0.035 },
  { r: 1.2, tiltX: 1.1, tiltZ: -0.3, speed: 0.5, phase: 3.1, size: 0.055 },
  { r: 1.4, tiltX: -0.3, tiltZ: -0.7, speed: -0.38, phase: 4.4, size: 0.04 },
  { r: 0.55, tiltX: 1.4, tiltZ: 0.9, speed: 1.2, phase: 5.6, size: 0.03 },
] as const;

function ArcaneCore() {
  const lightRef = useRef<THREE.PointLight>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const orbRef = useRef<THREE.Mesh>(null);
  const crossRef = useRef<THREE.Group>(null);
  const pivots = useRef<Array<THREE.Group | null>>([]);
  const awake = useRef(0);

  const kit = useMemo(() => {
    const glow = createGlowTexture();
    const coreColor = new THREE.Color("#ffd592").multiplyScalar(4);
    const satColor = new THREE.Color("#ffe3a8").multiplyScalar(2.5);
    const orbGeo = new THREE.SphereGeometry(0.16, 24, 24);
    const satGeo = new THREE.SphereGeometry(1, 12, 12);
    const crossGeoA = new THREE.TorusGeometry(0.42, 0.006, 8, 64);
    const crossGeoB = new THREE.TorusGeometry(0.3, 0.005, 8, 64);
    const brassMat = new THREE.MeshStandardMaterial({
      color: "#c4a264",
      metalness: 0.92,
      roughness: 0.25,
      envMapIntensity: 1.5,
    });
    return { glow, coreColor, satColor, orbGeo, satGeo, crossGeoA, crossGeoB, brassMat };
  }, []);

  useEffect(
    () => () => {
      kit.glow?.dispose();
      kit.orbGeo.dispose();
      kit.satGeo.dispose();
      kit.crossGeoA.dispose();
      kit.crossGeoB.dispose();
      kit.brassMat.dispose();
    },
    [kit]
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    awake.current = THREE.MathUtils.damp(
      awake.current,
      THREE.MathUtils.smoothstep(scrollProgressRef.current, 0.25, 0.85),
      2.5,
      dt
    );
    const a = awake.current;

    if (lightRef.current) {
      lightRef.current.intensity =
        (1.6 + a * 2.4) * (0.92 + 0.05 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 13.7));
    }
    if (haloRef.current) {
      const s = (2.0 + a * 1.2) * (1 + Math.sin(t * 2.1) * 0.05);
      haloRef.current.scale.set(s, s, 1);
    }
    if (orbRef.current) {
      orbRef.current.scale.setScalar(1 + Math.sin(t * 2.6) * 0.05 + a * 0.15);
    }
    if (crossRef.current) {
      crossRef.current.rotation.y = t * 0.35;
      crossRef.current.rotation.x = Math.sin(t * 0.2) * 0.3;
    }
    for (let i = 0; i < SATELLITES.length; i++) {
      const sat = SATELLITES[i];
      const pivot = pivots.current[i];
      if (!sat || !pivot) continue;
      pivot.rotation.y = sat.phase + t * sat.speed * (1 + a * 0.6);
    }
  });

  return (
    <group>
      <mesh ref={orbRef} geometry={kit.orbGeo}>
        <meshBasicMaterial color={kit.coreColor} toneMapped={false} />
      </mesh>
      <sprite ref={haloRef} scale={[2, 2, 1]}>
        <spriteMaterial
          map={kit.glow ?? undefined}
          color="#ffc46e"
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </sprite>
      <pointLight ref={lightRef} intensity={1.6} distance={8} decay={2} color="#f2bb68" />

      <group ref={crossRef}>
        <mesh geometry={kit.crossGeoA} material={kit.brassMat} rotation={[Math.PI / 2, 0, 0]} />
        <mesh geometry={kit.crossGeoB} material={kit.brassMat} rotation={[0, Math.PI / 2, 0]} />
      </group>

      {SATELLITES.map((sat, i) => (
        <group key={i} rotation={[sat.tiltX, 0, sat.tiltZ]}>
          <group
            ref={(el) => {
              pivots.current[i] = el;
            }}
          >
            <mesh
              geometry={kit.satGeo}
              position={[sat.r, 0, 0]}
              scale={sat.size}
            >
              <meshBasicMaterial color={kit.satColor} toneMapped={false} />
            </mesh>
            <sprite position={[sat.r, 0, 0]} scale={[sat.size * 7, sat.size * 7, 1]}>
              <spriteMaterial
                map={kit.glow ?? undefined}
                color="#ffcf80"
                transparent
                opacity={0.7}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                toneMapped={false}
                fog={false}
              />
            </sprite>
          </group>
        </group>
      ))}
    </group>
  );
}

export function EnchantedRunes() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const scroll = scrollProgressRef.current;
    g.position.y = 1.5 + Math.sin(t * 0.6) * 0.06;
    g.scale.setScalar(THREE.MathUtils.lerp(0.92, 1.08, THREE.MathUtils.smoothstep(scroll, 0.2, 0.8)));
  });

  return (
    <group ref={groupRef} position={[0, 1.5, -4.5]}>
      <ArcaneCore />
      {RING_SPECS.map((spec) => (
        <RuneRing key={spec.seed} spec={spec} />
      ))}
    </group>
  );
}