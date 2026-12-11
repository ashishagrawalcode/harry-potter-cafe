"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollProgressRef } from "@/stores/useStorefrontStore";

/**
 * Floating enchanted dust.
 *
 * One draw call. Everything animates on the GPU:
 *  - soft glowing sprites instead of hard square points
 *  - slow rise with looping wrap-around and fade at the loop edges
 *  - layered sine drift so no two motes follow the same path
 *  - twinkle, pointer parallax, near-camera and distance fade
 *  - ~22% are brighter "embers" with a small four-point flare (HDR, so they bloom)
 *  - mostly gold/amber with a few pale and faint green motes
 *
 * `count` is the base count; the field is 2.5x denser internally because the
 * camera now travels the full length of the hall.
 */

interface MagicParticlesProps {
  count?: number;
}

const DENSITY = 2.5;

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

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  uniform vec2 uPointer;
  uniform float uScroll;
  attribute vec4 aSeed; // x phase, y speed, z size, w kind
  varying vec3 vColor;
  varying float vAlpha;
  varying float vEmber;

  void main() {
    float ember = step(0.78, aSeed.w);
    float spd = aSeed.y;
    float ph = aSeed.x * 6.28318;

    vec3 p = position;
    float rise = (0.05 + ember * 0.18) * (0.6 + spd) * uTime;
    p.y = mod(p.y + 0.5 + rise, 7.0) - 0.5;
    float h = (p.y + 0.5) / 7.0;

    float t = uTime * (0.35 + spd * 0.5);
    p.x += sin(t * 1.3 + ph) * 0.35 + sin(t * 0.53 + p.y * 0.9) * 0.3;
    p.z += cos(t * 1.1 + ph * 1.7) * 0.35 + cos(t * 0.47 + p.y * 0.7) * 0.3;
    p.x += uPointer.x * (0.25 + aSeed.z * 2.0);
    p.y += uPointer.y * 0.12;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float dist = -mv.z;
    float size = aSeed.z * (1.0 + ember * 1.2);
    gl_PointSize = clamp(size * uScale / max(dist, 0.1), 1.0, 72.0);

    float twinkle = 0.55 + 0.45 * sin(uTime * (1.2 + spd * 2.8) + ph * 5.0);
    float edge = smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.82, 1.0, h));
    float nearFade = smoothstep(0.4, 2.0, dist);
    float farFade = exp(-dist * 0.045);
    vAlpha = twinkle * edge * nearFade * farFade;

    float hsh = fract(aSeed.x * 7.31 + aSeed.z * 131.7);
    vec3 gold = vec3(0.84, 0.74, 0.53);
    vec3 amber = vec3(0.95, 0.73, 0.41);
    vec3 pale = vec3(1.0, 0.95, 0.82);
    vec3 green = vec3(0.45, 0.85, 0.62);
    vec3 c = mix(gold, amber, step(0.45, hsh));
    c = mix(c, pale, step(0.78, hsh));
    c = mix(c, green, step(0.94, hsh));
    vColor = c * (0.9 + ember * 2.4 + uScroll * 0.4);
    vEmber = ember;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vEmber;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 9.0);
    float halo = exp(-d * d * 2.5) * 0.35;
    float flare =
      (exp(-abs(uv.x) * 60.0) * exp(-abs(uv.y) * 6.0) +
       exp(-abs(uv.y) * 60.0) * exp(-abs(uv.x) * 6.0)) * 0.5 * vEmber;
    float a = (core + halo + flare) * vAlpha;
    gl_FragColor = vec4(vColor, a);
  }
`;

export function MagicParticles({ count = 160 }: MagicParticlesProps) {
  const total = Math.max(1, Math.round(count * DENSITY));

  const geometry = useMemo(() => {
    const rand = mulberry32(1337);
    const positions = new Float32Array(total * 3);
    const seeds = new Float32Array(total * 4);
    for (let i = 0; i < total; i++) {
      positions[i * 3] = (rand() - 0.5) * 18;
      positions[i * 3 + 1] = rand() * 7 - 0.5;
      positions[i * 3 + 2] = rand() * 22 - 16;
      seeds[i * 4] = rand();
      seeds[i * 4 + 1] = rand();
      seeds[i * 4 + 2] = 0.035 + rand() * 0.06;
      seeds[i * 4 + 3] = rand();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    return geo;
  }, [total]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScale: { value: 600 },
      uPointer: { value: new THREE.Vector2() },
      uScroll: { value: 0 },
    }),
    []
  );

  useFrame(({ clock, pointer, size, gl }, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uScale.value = size.height * gl.getPixelRatio() * 0.9;
    uniforms.uPointer.value.x = THREE.MathUtils.damp(
      uniforms.uPointer.value.x,
      pointer.x,
      2.5,
      dt
    );
    uniforms.uPointer.value.y = THREE.MathUtils.damp(
      uniforms.uPointer.value.y,
      pointer.y,
      2.5,
      dt
    );
    uniforms.uScroll.value = scrollProgressRef.current;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  );
}