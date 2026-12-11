"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  scrollProgressRef,
  useStorefrontStore,
} from "@/stores/useStorefrontStore";

/**
 * Lighting for the Great Hall.
 *
 * 1. A procedural image-based-lighting environment (no HDR download). A tiny
 *    "light room" with moonlit lancet windows, a warm candle field overhead and
 *    a dim stone floor is baked through PMREM and assigned to scene.environment.
 *    This is what lets brass, gold, glass and clearcoat read as real materials.
 * 2. Exponential fog for depth (this replaces any fog set earlier in the tree).
 * 3. Cool moon fill + warm key + green accent, with candle-style flicker.
 * 4. A "lumos" torch that follows the camera, so the hall lights up as you
 *    fly through it. Spot beams from the windows on medium/high quality.
 */

function hdr(hex: string, k: number) {
  return new THREE.Color(hex).multiplyScalar(k);
}

function buildEnvironment() {
  const scene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];

  const domeGeo = new THREE.SphereGeometry(60, 32, 16);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vP;
      void main() {
        vP = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vP;
      void main() {
        float h = vP.y * 0.5 + 0.5;
        vec3 floorC = vec3(0.012, 0.018, 0.014);
        vec3 mid = vec3(0.03, 0.07, 0.05);
        vec3 top = vec3(0.01, 0.02, 0.035);
        vec3 c = mix(floorC, mid, smoothstep(0.0, 0.5, h));
        c = mix(c, top, smoothstep(0.5, 1.0, h));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  disposables.push(domeGeo, domeMat);
  scene.add(new THREE.Mesh(domeGeo, domeMat));

  const panelGeo = new THREE.PlaneGeometry(1, 1);
  disposables.push(panelGeo);
  const panel = (
    color: THREE.Color,
    pos: [number, number, number],
    size: [number, number]
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(size[0], size[1], 1);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    disposables.push(mat);
  };

  // Moonlit lancet windows, left and right
  panel(hdr("#8fb4ff", 5), [-16, 9, -4], [3, 9]);
  panel(hdr("#8fb4ff", 5), [16, 9, -4], [3, 9]);
  panel(hdr("#8fb4ff", 3.5), [-16, 9, -14], [3, 9]);
  panel(hdr("#8fb4ff", 3.5), [16, 9, -14], [3, 9]);
  // Dim warm glow at the far end of the hall
  panel(hdr("#ff9d4a", 1.6), [0, 6, -30], [22, 12]);
  // Overhead candle field
  panel(hdr("#ffb866", 3), [0, 14, -2], [20, 6]);
  // Faint green fill from behind the camera
  panel(hdr("#7fd9ae", 0.6), [0, 4, 26], [16, 6]);
  // Warm bounce from the floor
  panel(hdr("#8a5a2a", 0.4), [0, -8, 0], [30, 30]);
  // Warm strip light that gives brass its long highlight
  panel(hdr("#ffcf8a", 4), [-12, 6, 8], [3, 10]);

  return {
    scene,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function EnvironmentLighting() {
  const quality = useStorefrontStore((s) => s.quality);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  const keyRef = useRef<THREE.PointLight>(null);
  const accentRef = useRef<THREE.PointLight>(null);
  const torchRef = useRef<THREE.PointLight>(null);
  const forward = useRef(new THREE.Vector3());

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = buildEnvironment();
    const target = pmrem.fromScene(env.scene, 0.03);
    scene.environment = target.texture;
    (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.7;
    pmrem.dispose();
    env.dispose();
    return () => {
      if (scene.environment === target.texture) scene.environment = null;
      target.dispose();
    };
  }, [gl, scene]);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    const scroll = scrollProgressRef.current;

    if (keyRef.current) {
      keyRef.current.intensity =
        2.4 * (0.93 + 0.05 * Math.sin(t * 5.7) + 0.03 * Math.sin(t * 13.1));
    }
    if (accentRef.current) {
      accentRef.current.intensity = 1.6 * (0.9 + 0.1 * Math.sin(t * 1.9 + 1.3));
    }
    if (torchRef.current) {
      camera.getWorldDirection(forward.current);
      torchRef.current.position
        .copy(camera.position)
        .addScaledVector(forward.current, 0.6);
      torchRef.current.position.y += 0.35;
      torchRef.current.intensity =
        (0.7 + scroll * 1.4) *
        (0.94 + 0.04 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 17.9));
    }
  });

  const rich = quality !== "low";

  return (
    <>
      <fogExp2 attach="fog" args={["#070b09", 0.034]} />

      <hemisphereLight args={["#2a4c63", "#1a120a", 0.35]} />
      <ambientLight intensity={0.18} color="#234b36" />

      {/* Moon fill from the upper left, warm key from the upper right */}
      <directionalLight position={[-6, 10, -4]} intensity={0.8} color="#8fb4d9" />
      <directionalLight position={[4, 9, 5]} intensity={0.7} color="#c4a264" />

      {/* Hero key light over the chalice */}
      <pointLight
        ref={keyRef}
        position={[0, 3.5, 1.5]}
        intensity={2.4}
        distance={16}
        color="#f2bb68"
      />
      {/* Green accent deep in the hall */}
      <pointLight
        ref={accentRef}
        position={[-4, 2, -4]}
        intensity={1.6}
        distance={14}
        color="#2f7a55"
      />
      {/* Warm back-rim so metal and glass pick up an edge */}
      <pointLight position={[3.2, 2.4, -1.5]} intensity={1.4} distance={9} color="#ff9d4a" />

      {rich && (
        <>
          {/* Moon beams through the lancet windows */}
          <spotLight
            position={[-7, 10, -8]}
            angle={0.45}
            penumbra={1}
            intensity={30}
            distance={32}
            decay={2}
            color="#8fb4d9"
          />
          <spotLight
            position={[7, 10, -13]}
            angle={0.45}
            penumbra={1}
            intensity={24}
            distance={32}
            decay={2}
            color="#8fb4d9"
          />
          {/* Lumos: follows the camera */}
          <pointLight ref={torchRef} intensity={0.7} distance={7} decay={2} color="#ffd9a0" />
        </>
      )}
    </>
  );
}