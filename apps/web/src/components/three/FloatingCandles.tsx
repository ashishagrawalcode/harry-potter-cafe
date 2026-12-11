"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useStorefrontStore } from "@/stores/useStorefrontStore";

interface FloatingCandlesProps {
  count?: number;
}

/**
 * Floating Great Hall candles.
 *
 * Per candle (all instanced, 6 draw calls total for the whole swarm):
 *  - lathe-turned wax body with a melted pool at the top and a warm
 *    vertex-colour gradient that fakes subsurface glow
 *  - charred wick and two wax drips
 *  - teardrop flame driven by a vertex/fragment shader (sway, flicker,
 *    blue-white-amber-red gradient, HDR core so Bloom picks it up)
 *  - camera-facing additive halo
 * On "high" quality a few real point lights flicker over the nearest candles
 * so the stone, brass and wood actually pick up warm light.
 */

/* -------------------------------------------------------------------------- */
/*  Constants                                                                 */
/* -------------------------------------------------------------------------- */

const BODY_HALF = 0.29;
const WICK_Y = 0.305;
const FLAME_BASE_Y = 0.322;
const FLAME_H = 0.17;
const HALO_Y = 0.41;
const DRIPS_PER_CANDLE = 2;
const LIGHT_COUNT_HIGH = 4;

/* -------------------------------------------------------------------------- */
/*  Shaders                                                                   */
/* -------------------------------------------------------------------------- */

const FLAME_VERT = /* glsl */ `
  attribute float aPhase;
  uniform float uTime;
  varying float vH;
  varying vec3 vN;

  void main() {
    float h = clamp(position.y / ${FLAME_H.toFixed(3)}, 0.0, 1.0);
    float t = uTime * 6.5 + aPhase;
    float k = h * h;

    vec3 p = position;
    p.x += (sin(t * 1.7) * 0.6 + sin(t * 3.9 + 1.3) * 0.4) * 0.022 * k;
    p.z += (cos(t * 1.3 + 0.7) * 0.6 + sin(t * 4.3) * 0.4) * 0.016 * k;
    p.y *= 0.9 + 0.12 * sin(t * 2.9) + 0.05 * sin(t * 7.1);

    vH = h;

    vec4 wp = vec4(p, 1.0);
    mat3 nm = mat3(1.0);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
      nm = mat3(instanceMatrix);
    #endif
    vN = normalize(normalMatrix * nm * normal);
    gl_Position = projectionMatrix * modelViewMatrix * wp;
  }
`;

const FLAME_FRAG = /* glsl */ `
  varying float vH;
  varying vec3 vN;

  void main() {
    float facing = clamp(abs(normalize(vN).z), 0.0, 1.0);
    float core = pow(facing, 1.4);

    vec3 blue  = vec3(0.25, 0.45, 1.0);
    vec3 white = vec3(1.0, 0.93, 0.72);
    vec3 amber = vec3(1.0, 0.62, 0.18);
    vec3 red   = vec3(0.9, 0.25, 0.05);

    vec3 col = mix(blue, white, smoothstep(0.0, 0.18, vH));
    col = mix(col, amber, smoothstep(0.25, 0.65, vH));
    col = mix(col, red, smoothstep(0.7, 1.0, vH));

    float alpha = core
      * (1.0 - smoothstep(0.82, 1.0, vH))
      * (0.35 + 0.65 * smoothstep(0.0, 0.12, vH));
    float hdr = 1.0 + 2.2 * core * (1.0 - vH);

    gl_FragColor = vec4(col * hdr, alpha);
    #include <colorspace_fragment>
  }
`;

const HALO_VERT = /* glsl */ `
  attribute float aPhase;
  uniform float uTime;
  varying vec2 vUv;
  varying float vFlick;

  void main() {
    vUv = uv;
    vFlick = 0.82 + 0.12 * sin(uTime * 7.0 + aPhase)
                  + 0.06 * sin(uTime * 19.0 + aPhase * 2.0);

    mat4 im = mat4(1.0);
    #ifdef USE_INSTANCING
      im = instanceMatrix;
    #endif

    vec4 center = modelViewMatrix * im * vec4(0.0, 0.0, 0.0, 1.0);
    float s = length(im[0].xyz);
    center.xy += position.xy * s;
    gl_Position = projectionMatrix * center;
  }
`;

const HALO_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vFlick;

  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.4) * 0.5 * vFlick;
    gl_FragColor = vec4(vec3(1.0, 0.66, 0.28) * 1.4, a);
    #include <colorspace_fragment>
  }
`;

/* -------------------------------------------------------------------------- */
/*  Geometry builders                                                         */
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

function buildBodyGeometry() {
  const profile: Array<[number, number]> = [
    [0.0, -BODY_HALF],
    [0.046, -BODY_HALF],
    [0.054, -0.282],
    [0.0545, -0.2],
    [0.052, 0.0],
    [0.0505, 0.15],
    [0.0495, 0.23],
    [0.0485, 0.274],
    [0.047, BODY_HALF],
    // melted wax pool
    [0.04, 0.283],
    [0.026, 0.272],
    [0.012, 0.268],
    [0.0, 0.267],
  ];
  const geo = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    24
  );

  // Warm gradient toward the flame: cheap fake subsurface scattering.
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const base = new THREE.Color("#cdbf9f");
  const warm = new THREE.Color("#ffe2a8");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp(
      (pos.getY(i) + BODY_HALF) / (BODY_HALF * 2),
      0,
      1
    );
    c.copy(base).lerp(warm, Math.pow(t, 3.2));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geo;
}

function buildFlameGeometry() {
  const pts: THREE.Vector2[] = [];
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const h = i / n;
    const r = 0.026 * Math.pow(Math.sin(Math.PI * Math.pow(h, 0.62)), 0.95);
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), h * FLAME_H));
  }
  return new THREE.LatheGeometry(pts, 14);
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function FloatingCandles({ count = 28 }: FloatingCandlesProps) {
  const quality = useStorefrontStore((s) => s.quality);
  const lightCount = quality === "high" ? LIGHT_COUNT_HIGH : 0;

  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const wickRef = useRef<THREE.InstancedMesh>(null);
  const dripRef = useRef<THREE.InstancedMesh>(null);
  const flameRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.InstancedMesh>(null);
  const lightRefs = useRef<Array<THREE.PointLight | null>>([]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const scratch = useMemo(
    () => ({
      candleM: new THREE.Matrix4(),
      tmp: new THREE.Matrix4(),
      pos: new THREE.Vector3(),
      scl: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      euler: new THREE.Euler(),
    }),
    []
  );

  const candles = useMemo(() => {
    const rand = mulberry32(1337);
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
        tiltX: (rand() - 0.5) * 0.08,
        tiltZ: (rand() - 0.5) * 0.08,
        yaw: rand() * Math.PI * 2,
      };
    });
  }, [count]);

  const kit = useMemo(() => {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const phases = new Float32Array(count);
    candles.forEach((c, i) => {
      phases[i] = c.phase;
    });

    const flameGeo = track(buildFlameGeometry());
    flameGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));
    const haloGeo = track(new THREE.PlaneGeometry(1, 1));
    haloGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phases, 1));

    // Local (candle-space) transforms for each part.
    const wickLocal = new THREE.Matrix4().makeTranslation(0, WICK_Y, 0);
    const flameLocal = new THREE.Matrix4().makeTranslation(0, FLAME_BASE_Y, 0);
    const haloLocal = new THREE.Matrix4().compose(
      new THREE.Vector3(0, HALO_Y, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(0.8, 0.8, 0.8)
    );

    const rand = mulberry32(99);
    const dripLocals: THREE.Matrix4[] = [];
    for (let i = 0; i < count * DRIPS_PER_CANDLE; i++) {
      const a = rand() * Math.PI * 2;
      const len = 0.6 + rand() * 0.7;
      const y = BODY_HALF - 0.03 - 0.03 * len - rand() * 0.02;
      dripLocals.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(Math.cos(a) * 0.0495, y, Math.sin(a) * 0.0495),
          new THREE.Quaternion(),
          new THREE.Vector3(1, len, 1)
        )
      );
    }

    return {
      bodyGeo: track(buildBodyGeometry()),
      wickGeo: track(new THREE.CylinderGeometry(0.004, 0.0055, 0.07, 6)),
      dripGeo: track(new THREE.CapsuleGeometry(0.0085, 0.06, 3, 8)),
      flameGeo,
      haloGeo,
      wickLocal,
      flameLocal,
      haloLocal,
      dripLocals,
      dispose: () => disposables.forEach((d) => d.dispose()),
    };
  }, [count, candles]);

  useEffect(() => () => kit.dispose(), [kit]);

  // Make sure first paint has valid matrices (avoids a one-frame pile at origin).
  useLayoutEffect(() => {
    for (const ref of [bodyRef, wickRef, dripRef, flameRef, haloRef]) {
      const mesh = ref.current;
      if (mesh) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
  }, []);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;

    const body = bodyRef.current;
    const wick = wickRef.current;
    const drips = dripRef.current;
    const flame = flameRef.current;
    const halo = haloRef.current;
    if (!body || !wick || !drips || !flame || !halo) return;

    const { candleM, tmp, pos, scl, quat, euler } = scratch;

    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      if (!c) continue;

      const bobY = c.y + Math.sin(t * c.speed + c.phase) * 0.16;
      const swayX = c.x + pointer.x * 0.12 * c.scale;

      pos.set(swayX, bobY, c.z);
      euler.set(
        c.tiltX + Math.sin(t * 0.5 + c.phase) * 0.05,
        c.yaw,
        c.tiltZ + Math.cos(t * 0.43 + c.phase) * 0.05
      );
      quat.setFromEuler(euler);
      scl.setScalar(c.scale);
      candleM.compose(pos, quat, scl);

      body.setMatrixAt(i, candleM);
      wick.setMatrixAt(i, tmp.multiplyMatrices(candleM, kit.wickLocal));
      flame.setMatrixAt(i, tmp.multiplyMatrices(candleM, kit.flameLocal));
      halo.setMatrixAt(i, tmp.multiplyMatrices(candleM, kit.haloLocal));

      for (let k = 0; k < DRIPS_PER_CANDLE; k++) {
        const idx = i * DRIPS_PER_CANDLE + k;
        const local = kit.dripLocals[idx];
        if (local) drips.setMatrixAt(idx, tmp.multiplyMatrices(candleM, local));
      }
    }

    body.instanceMatrix.needsUpdate = true;
    wick.instanceMatrix.needsUpdate = true;
    drips.instanceMatrix.needsUpdate = true;
    flame.instanceMatrix.needsUpdate = true;
    halo.instanceMatrix.needsUpdate = true;

    // Real flickering lights on a handful of candles.
    for (let j = 0; j < lightCount; j++) {
      const light = lightRefs.current[j];
      if (!light) continue;
      const ci = Math.floor((j * candles.length) / lightCount);
      const c = candles[ci];
      if (!c) continue;
      light.position.set(
        c.x + pointer.x * 0.12 * c.scale,
        c.y + Math.sin(t * c.speed + c.phase) * 0.16 + 0.42 * c.scale,
        c.z
      );
      light.intensity =
        14 *
        (0.82 +
          0.18 * Math.sin(t * 9 + c.phase) +
          0.08 * Math.sin(t * 23 + c.phase * 2));
    }
  });

  return (
    <group>
      {/* Wax body */}
      <instancedMesh
        ref={bodyRef}
        geometry={kit.bodyGeo}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial
          vertexColors
          roughness={0.42}
          metalness={0}
          sheen={0.6}
          sheenColor="#ffd9a0"
          sheenRoughness={0.5}
          clearcoat={0.25}
          clearcoatRoughness={0.4}
          emissive="#7a4a1c"
          emissiveIntensity={0.3}
          envMapIntensity={0.7}
        />
      </instancedMesh>

      {/* Charred wick */}
      <instancedMesh
        ref={wickRef}
        geometry={kit.wickGeo}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#1a1410" roughness={1} />
      </instancedMesh>

      {/* Wax drips */}
      <instancedMesh
        ref={dripRef}
        geometry={kit.dripGeo}
        args={[undefined, undefined, count * DRIPS_PER_CANDLE]}
        frustumCulled={false}
      >
        <meshPhysicalMaterial
          color="#efe3c9"
          roughness={0.35}
          clearcoat={0.4}
          clearcoatRoughness={0.3}
          emissive="#7a4a1c"
          emissiveIntensity={0.25}
        />
      </instancedMesh>

      {/* Flames */}
      <instancedMesh
        ref={flameRef}
        geometry={kit.flameGeo}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        renderOrder={3}
      >
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={FLAME_VERT}
          fragmentShader={FLAME_FRAG}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Soft additive halos */}
      <instancedMesh
        ref={haloRef}
        geometry={kit.haloGeo}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        renderOrder={2}
      >
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={HALO_VERT}
          fragmentShader={HALO_FRAG}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Warm light cast on stone, brass and wood */}
      {Array.from({ length: lightCount }, (_, j) => (
        <pointLight
          key={j}
          ref={(el) => {
            lightRefs.current[j] = el;
          }}
          color="#ffb86b"
          intensity={14}
          distance={9}
          decay={2}
        />
      ))}
    </group>
  );
}