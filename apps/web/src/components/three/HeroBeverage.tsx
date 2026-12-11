"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Interactive procedural 3D signature beverage (Butterbeer chalice).
 *
 * - Thick-walled glass (outer + inner shell, rim, fresnel-boosted opacity;
 *   no transmission pass)
 * - Amber liquid with a vertex-colour depth gradient, rising bubbles
 * - Heaped ivory foam dome with bubble clusters
 * - Brass foot, collar and rim bands, glass handle with brass joints
 * - Orbiting golden motes, a glow pool beneath, flickering warm lights
 *
 * Group transform, drag inertia and scroll-driven centring are unchanged, so a
 * future Blender GLB can still replace the visuals without touching the rig.
 */

const TAU = Math.PI * 2;
const BUBBLE_COUNT = 36;
const FOAM_BUMPS = 34;
const MOTE_COUNT = 28;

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

function lathe(points: Array<[number, number]>, segments = 48) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  );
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

/** Boost opacity at grazing angles so the glass reads as glass. */
function addGlassFresnel(shader: { fragmentShader: string }) {
  const fresnel = /* glsl */ `
    gl_FragColor.a = clamp(
      gl_FragColor.a + pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0) * 0.55,
      0.0, 1.0);
  `;
  const frag = shader.fragmentShader;
  if (frag.includes("#include <opaque_fragment>")) {
    shader.fragmentShader = frag.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>\n${fresnel}`
    );
  } else {
    shader.fragmentShader = frag.replace(
      "#include <output_fragment>",
      `#include <output_fragment>\n${fresnel}`
    );
  }
}

export function HeroBeverage() {
  const groupRef = useRef<THREE.Group>(null);
  const contentRef = useRef<THREE.Group>(null);
  const liquidRef = useRef<THREE.Group>(null);
  const bubbleRef = useRef<THREE.InstancedMesh>(null);
  const foamBumpRef = useRef<THREE.InstancedMesh>(null);
  const motesRef = useRef<THREE.Points>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);

  const dragVelocity = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const pressScale = useRef(1);
  const tilt = useRef(0);

  const kit = useMemo(() => {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const glow = createGlowTexture();
    if (glow) track(glow);

    // Glass: outer shell, inner shell (reversed so normals face the cavity)
    const glassOuter = track(
      lathe([
        [0.0, -0.62],
        [0.3, -0.62],
        [0.335, -0.6],
        [0.345, -0.54],
        [0.3, -0.36],
        [0.31, -0.2],
        [0.37, 0.05],
        [0.42, 0.48],
        [0.44, 0.56],
      ])
    );
    const glassInner = track(
      lathe([
        [0.425, 0.56],
        [0.405, 0.48],
        [0.355, 0.05],
        [0.3, -0.2],
        [0.275, -0.35],
        [0.25, -0.5],
        [0.0, -0.5],
      ])
    );

    // Liquid with depth gradient
    const liquid = track(
      lathe([
        [0.0, -0.49],
        [0.245, -0.49],
        [0.27, -0.35],
        [0.295, -0.2],
        [0.35, 0.05],
        [0.398, 0.38],
        [0.405, 0.42],
        [0.0, 0.42],
      ])
    );
    {
      const pos = liquid.getAttribute("position");
      const colors = new Float32Array(pos.count * 3);
      const deep = new THREE.Color("#a85a16");
      const bright = new THREE.Color("#e8a542");
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const t = THREE.MathUtils.clamp((pos.getY(i) + 0.49) / 0.91, 0, 1);
        c.copy(deep).lerp(bright, Math.pow(t, 1.4));
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      liquid.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    }

    const foam = track(
      lathe(
        [
          [0.0, 0.42],
          [0.405, 0.42],
          [0.418, 0.46],
          [0.42, 0.52],
          [0.405, 0.57],
          [0.36, 0.61],
          [0.28, 0.645],
          [0.16, 0.665],
          [0.0, 0.672],
        ],
        40
      )
    );

    const foot = track(
      lathe([
        [0.3, -0.64],
        [0.36, -0.635],
        [0.375, -0.61],
        [0.37, -0.58],
        [0.345, -0.55],
        [0.335, -0.54],
      ])
    );

    const handle = track(
      new THREE.TubeGeometry(
        new THREE.CubicBezierCurve3(
          new THREE.Vector3(0.4, 0.32, 0),
          new THREE.Vector3(0.7, 0.36, 0),
          new THREE.Vector3(0.72, -0.2, 0),
          new THREE.Vector3(0.36, -0.22, 0)
        ),
        40,
        0.04,
        12,
        false
      )
    );

    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#f3ead8",
        transparent: true,
        opacity: 0.18,
        roughness: 0.03,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        ior: 1.5,
        envMapIntensity: 2.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    glassMat.onBeforeCompile = addGlassFresnel;
    glassMat.customProgramCacheKey = () => "hero-glass-fresnel";

    const liquidMat = track(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        emissive: new THREE.Color("#f2bb68"),
        emissiveIntensity: 0.3,
        roughness: 0.15,
        metalness: 0,
        clearcoat: 0.6,
        clearcoatRoughness: 0.1,
      })
    );
    const foamMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#f4ead5",
        roughness: 0.85,
        sheen: 0.6,
        sheenColor: new THREE.Color("#fff1d0"),
        sheenRoughness: 0.6,
        emissive: new THREE.Color("#7a5a2a"),
        emissiveIntensity: 0.12,
      })
    );
    const brassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#c4a264",
        roughness: 0.28,
        metalness: 1,
        clearcoat: 0.3,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.6,
      })
    );
    const bubbleMat = track(
      new THREE.MeshBasicMaterial({
        color: "#ffe7b0",
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );

    // Bubble state (deterministic)
    const rand = mulberry32(2024);
    const bubbles = Array.from({ length: BUBBLE_COUNT }, () => ({
      speed: 0.06 + rand() * 0.12,
      phase: rand(),
      size: 0.006 + rand() * 0.011,
      radFrac: Math.sqrt(rand()),
      angle: rand() * TAU,
      wob: 0.6 + rand() * 1.4,
    }));

    // Motes orbiting the vessel
    const moteSeeds = Array.from({ length: MOTE_COUNT }, () => ({
      radius: 0.7 + rand() * 0.35,
      y: -0.5 + rand() * 1.6,
      speed: 0.15 + rand() * 0.3,
      phase: rand() * TAU,
      bob: 0.05 + rand() * 0.1,
    }));
    const motePositions = new Float32Array(MOTE_COUNT * 3);
    const moteGeo = track(new THREE.BufferGeometry());
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));

    return {
      glow,
      glassOuter,
      glassInner,
      liquid,
      foam,
      foot,
      handle,
      glassMat,
      liquidMat,
      foamMat,
      brassMat,
      bubbleMat,
      bubbleGeo: track(new THREE.SphereGeometry(1, 10, 8)),
      bubbles,
      moteSeeds,
      motePositions,
      moteGeo,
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

  // Static foam bubble clusters on the dome.
  useLayoutEffect(() => {
    const mesh = foamBumpRef.current;
    if (!mesh) return;
    const rand = mulberry32(808);
    const m = new THREE.Matrix4();
    for (let i = 0; i < FOAM_BUMPS; i++) {
      const a = rand() * TAU;
      const r = Math.sqrt(rand()) * 0.34;
      const rad = 0.035 + rand() * 0.04;
      const y = 0.6725 - 0.075 * Math.pow(r / 0.42, 3) + rad * 0.2;
      m.compose(
        new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
        new THREE.Quaternion(),
        new THREE.Vector3(rad, rad * 0.85, rad)
      );
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isDragging.current = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    document.body.style.cursor = "grabbing";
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
    document.body.style.cursor = "";
  };

  const scratch = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      s: new THREE.Vector3(),
    }),
    []
  );

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const scrollProgress = scrollProgressRef.current;

    // Scroll-driven centring from right hero slot toward centre
    group.position.x = THREE.MathUtils.lerp(
      1.65,
      0,
      Math.min(scrollProgress * 2.5, 1)
    );
    group.position.y = 1.25 + Math.sin(t * 1.4) * 0.07;

    // Drag inertia with natural damping + subtle pointer tilt
    group.rotation.y += dragVelocity.current.y;
    group.rotation.x = THREE.MathUtils.clamp(
      group.rotation.x + dragVelocity.current.x,
      -0.35,
      0.35
    );
    dragVelocity.current.x *= 0.92;
    dragVelocity.current.y *= 0.92;

    if (!isDragging.current) {
      group.rotation.y = THREE.MathUtils.lerp(
        group.rotation.y,
        state.pointer.x * 0.35,
        0.04
      );
      group.rotation.x = THREE.MathUtils.lerp(
        group.rotation.x,
        state.pointer.y * 0.12,
        0.04
      );
    }

    // Press feedback
    pressScale.current = THREE.MathUtils.damp(
      pressScale.current,
      isDragging.current ? 1.04 : 1,
      10,
      dt
    );
    group.scale.setScalar(pressScale.current);

    // Liquid + foam slosh with drag velocity
    const liquidGroup = liquidRef.current;
    if (liquidGroup) {
      const target =
        THREE.MathUtils.clamp(-dragVelocity.current.y * 1.4, -0.07, 0.07) +
        Math.sin(t * 1.4) * 0.012;
      tilt.current = THREE.MathUtils.damp(tilt.current, target, 6, dt);
      liquidGroup.rotation.z = tilt.current;
    }

    // Rising bubbles
    const bubbleMesh = bubbleRef.current;
    if (bubbleMesh) {
      const { m, p, q, s } = scratch;
      for (let i = 0; i < kit.bubbles.length; i++) {
        const b = kit.bubbles[i];
        if (!b) continue;
        const prog = (t * b.speed + b.phase) % 1;
        const y = THREE.MathUtils.lerp(-0.46, 0.4, prog);
        const rMax = THREE.MathUtils.lerp(0.23, 0.37, (y + 0.46) / 0.86) - 0.03;
        const ang = b.angle + t * b.wob * 0.4;
        const rad = rMax * b.radFrac;
        const pop = 1 - THREE.MathUtils.smoothstep(prog, 0.92, 1);
        const size = b.size * (0.6 + 0.8 * prog) * pop;
        p.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
        s.setScalar(Math.max(size, 0.0001));
        m.compose(p, q, s);
        bubbleMesh.setMatrixAt(i, m);
      }
      bubbleMesh.instanceMatrix.needsUpdate = true;
    }

    // Orbiting motes
    const motes = motesRef.current;
    if (motes) {
      const pos = kit.motePositions;
      for (let i = 0; i < kit.moteSeeds.length; i++) {
        const sd = kit.moteSeeds[i];
        if (!sd) continue;
        const a = sd.phase + t * sd.speed;
        pos[i * 3] = Math.cos(a) * sd.radius;
        pos[i * 3 + 1] = sd.y + Math.sin(t * 1.2 + sd.phase) * sd.bob;
        pos[i * 3 + 2] = Math.sin(a) * sd.radius;
      }
      motes.geometry.getAttribute("position").needsUpdate = true;
    }

    // Candle-like light flicker
    if (rimLightRef.current) {
      rimLightRef.current.intensity =
        1.5 * (0.92 + 0.06 * Math.sin(t * 6.1) + 0.04 * Math.sin(t * 15.3));
    }
    if (coreLightRef.current) {
      coreLightRef.current.intensity = 0.8 + Math.sin(t * 2.2) * 0.12;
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
      onPointerOver={() => {
        if (!isDragging.current) document.body.style.cursor = "grab";
      }}
      onPointerOut={() => {
        if (!isDragging.current) document.body.style.cursor = "";
      }}
    >
      <group ref={contentRef}>
        {/* Liquid, bubbles and foam (slosh together) */}
        <group ref={liquidRef}>
          <mesh geometry={kit.liquid} material={kit.liquidMat} />
          <instancedMesh
            ref={bubbleRef}
            args={[kit.bubbleGeo, kit.bubbleMat, BUBBLE_COUNT]}
            frustumCulled={false}
          />
          <mesh geometry={kit.foam} material={kit.foamMat} />
          <instancedMesh
            ref={foamBumpRef}
            args={[kit.bubbleGeo, kit.foamMat, FOAM_BUMPS]}
            frustumCulled={false}
          />
        </group>

        {/* Glass walls (alpha-blended, no transmission pass) */}
        <mesh geometry={kit.glassInner} material={kit.glassMat} renderOrder={2} />
        <mesh geometry={kit.glassOuter} material={kit.glassMat} renderOrder={3} />
        <mesh
          position={[0, 0.56, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.glassMat}
          renderOrder={3}
        >
          <torusGeometry args={[0.433, 0.012, 10, 48]} />
        </mesh>

        {/* Antique brass: foot, collar with beads, rim band */}
        <mesh geometry={kit.foot} material={kit.brassMat} />
        <mesh
          position={[0, -0.38, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.brassMat}
        >
          <torusGeometry args={[0.29, 0.022, 12, 48]} />
        </mesh>
        {[-0.43, -0.33].map((y) => (
          <mesh
            key={y}
            position={[0, y, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            material={kit.brassMat}
          >
            <torusGeometry args={[0.292, 0.008, 8, 48]} />
          </mesh>
        ))}
        <mesh
          position={[0, 0.555, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={kit.brassMat}
        >
          <torusGeometry args={[0.441, 0.01, 8, 56]} />
        </mesh>

        {/* Glass handle with brass joints */}
        <mesh geometry={kit.handle} material={kit.glassMat} renderOrder={3} />
        {(
          [
            [0.4, 0.32],
            [0.36, -0.22],
          ] as const
        ).map(([x, y]) => (
          <mesh
            key={y}
            position={[x, y, 0]}
            rotation={[0, Math.PI / 2, 0]}
            material={kit.brassMat}
          >
            <torusGeometry args={[0.048, 0.012, 8, 20]} />
          </mesh>
        ))}

        {/* Glow pool beneath */}
        <mesh position={[0, -0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.9, 1.9]} />
          <meshBasicMaterial
            map={kit.glow ?? undefined}
            color="#f2bb68"
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>

        {/* Orbiting golden motes */}
        <points ref={motesRef} geometry={kit.moteGeo} frustumCulled={false}>
          <pointsMaterial
            map={kit.glow ?? undefined}
            size={0.05}
            sizeAttenuation
            color="#ffd592"
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>

      {/* Warm rim light + inner glow */}
      <pointLight
        ref={rimLightRef}
        position={[0.6, 0.5, 0.8]}
        intensity={1.5}
        distance={4}
        color="#f2bb68"
      />
      <pointLight
        ref={coreLightRef}
        position={[0, 0, 0]}
        intensity={0.8}
        distance={1.6}
        color="#f2a948"
      />
    </group>
  );
}