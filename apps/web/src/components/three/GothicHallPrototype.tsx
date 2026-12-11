"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useStorefrontStore } from "@/stores/useStorefrontStore";

/**
 * Gothic Great Hall.
 *
 * Frames the viewport without blocking the centre backdrop:
 *  - clustered piers (stepped plinth, moulded base, core + 8 colonnettes,
 *    carved capital with leaf crockets, brass rings) — one merged geometry
 *    reused for all six piers
 *  - pointed transverse arches, wall ribs, diagonal groin ribs, ridge rib and
 *    brass bosses
 *  - lancet stained-glass windows in stone frames with fogged light shafts
 *  - swaying burgundy banners and glowing wall sconces
 *  - wet flagstone floor (planar reflections on "high" quality, radial
 *    alpha fade so it melts into the backdrop). Pass floor={false} if
 *    EnvironmentLighting already provides a floor.
 */

interface GothicHallPrototypeProps {
  floor?: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Layout constants                                                          */
/* -------------------------------------------------------------------------- */

const PILLAR_X = [-5.8, 5.8] as const;
const PILLAR_Z = [-2, -7, -12] as const;
const FLOOR_Y = -2.05;
const SPRING_Y = 6.16;
const HALF_SPAN = 5.8;
const ARCH_RATIO = 0.92;
const WINDOW_X = 9.4;
const WINDOW_Z = [-4.5, -9.5, -14.5] as const;

const TAU = Math.PI * 2;

/* -------------------------------------------------------------------------- */
/*  Noise + texture generators                                                */
/* -------------------------------------------------------------------------- */

function hash2(ix: number, iy: number, seed: number) {
  let h =
    Math.imul(ix, 374761393) ^
    Math.imul(iy, 668265263) ^
    Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(x: number, y: number, period: number, seed: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const m = (n: number) => ((n % period) + period) % period;
  const a = hash2(m(x0), m(y0), seed);
  const b = hash2(m(x0 + 1), m(y0), seed);
  const c = hash2(m(x0), m(y0 + 1), seed);
  const d = hash2(m(x0 + 1), m(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Tileable fractal noise, u,v in [0,1). */
function fbm(u: number, v: number, basePeriod: number, octaves: number, seed: number) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise(u * period, v * period, period, seed + o * 17);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  return ctx ? { canvas: c, ctx } : null;
}

interface PbrTextures {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
}

function finishTextures(
  canvases: { color: HTMLCanvasElement; bump: HTMLCanvasElement; rough: HTMLCanvasElement },
  repeatX: number,
  repeatY: number
): PbrTextures {
  const map = new THREE.CanvasTexture(canvases.color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(canvases.bump);
  const rough = new THREE.CanvasTexture(canvases.rough);
  for (const tex of [map, bump, rough]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
  }
  return { map, bump, rough };
}

function createStoneTextures(): PbrTextures | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const c = makeCanvas(size, size);
  const b = makeCanvas(size, size);
  const r = makeCanvas(size, size);
  if (!c || !b || !r) return null;
  const ci = c.ctx.createImageData(size, size);
  const bi = b.ctx.createImageData(size, size);
  const ri = r.ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const n = fbm(u, v, 4, 5, 1);
      const fine = fbm(u, v, 32, 2, 9);
      const crack = Math.abs(fbm(u, v, 6, 3, 5) - 0.5);
      let l = 0.3 + n * 0.6 + (fine - 0.5) * 0.2;
      l -= Math.max(0, 0.03 - crack) * 8;
      l = THREE.MathUtils.clamp(l, 0, 1);

      const i = (y * size + x) * 4;
      ci.data[i] = 20 + l * 60;
      ci.data[i + 1] = 28 + l * 70;
      ci.data[i + 2] = 24 + l * 62;
      ci.data[i + 3] = 255;
      const bv = 255 * l;
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = bv;
      bi.data[i + 3] = 255;
      const rv = 255 * THREE.MathUtils.clamp(0.7 + n * 0.3, 0, 1);
      ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = rv;
      ri.data[i + 3] = 255;
    }
  }
  c.ctx.putImageData(ci, 0, 0);
  b.ctx.putImageData(bi, 0, 0);
  r.ctx.putImageData(ri, 0, 0);
  return finishTextures({ color: c.canvas, bump: b.canvas, rough: r.canvas }, 2, 3);
}

function createFloorTextures(): PbrTextures | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const c = makeCanvas(size, size);
  const b = makeCanvas(size, size);
  const r = makeCanvas(size, size);
  if (!c || !b || !r) return null;
  const ci = c.ctx.createImageData(size, size);
  const bi = b.ctx.createImageData(size, size);
  const ri = r.ctx.createImageData(size, size);

  const cols = 4;
  const rows = 6; // even → running bond tiles seamlessly
  const cellPxX = size / cols;
  const cellPxY = size / rows;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const sv = v * rows;
      const row = Math.floor(sv);
      const off = row % 2 ? 0.5 : 0;
      const su = u * cols + off;
      const col = Math.floor(su);
      const fx = su - col;
      const fy = sv - row;

      const edge = Math.min(
        Math.min(fx, 1 - fx) * cellPxX,
        Math.min(fy, 1 - fy) * cellPxY
      );
      const grout = smooth(1.5, 4.5, edge);
      const cellB = hash2(((col % cols) + cols) % cols, ((row % rows) + rows) % rows, 3);
      const n = fbm(u, v, 8, 4, 2);

      const tone = cellB * 0.6 + n * 0.4;
      const shade = 0.25 + 0.75 * grout;
      const i = (y * size + x) * 4;
      ci.data[i] = (18 + tone * 38) * shade;
      ci.data[i + 1] = (24 + tone * 46) * shade;
      ci.data[i + 2] = (21 + tone * 40) * shade;
      ci.data[i + 3] = 255;

      const hgt = 255 * THREE.MathUtils.clamp(grout * 0.8 + n * 0.16, 0, 1);
      bi.data[i] = bi.data[i + 1] = bi.data[i + 2] = hgt;
      bi.data[i + 3] = 255;

      // slabs are polished/wet (low roughness), grout is rough
      const rough = grout > 0.5 ? 90 + cellB * 60 + n * 40 : 255;
      ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = rough;
      ri.data[i + 3] = 255;
    }
  }
  c.ctx.putImageData(ci, 0, 0);
  b.ctx.putImageData(bi, 0, 0);
  r.ctx.putImageData(ri, 0, 0);
  return finishTextures({ color: c.canvas, bump: b.canvas, rough: r.canvas }, 12, 8);
}

function createRadialAlphaTexture() {
  if (typeof document === "undefined") return null;
  const c = makeCanvas(256, 256);
  if (!c) return null;
  const g = c.ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#000000");
  c.ctx.fillStyle = g;
  c.ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c.canvas);
}

function createGlassTexture() {
  if (typeof document === "undefined") return null;
  const w = 256;
  const h = 640;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const { ctx } = c;
  ctx.fillStyle = "#06100b";
  ctx.fillRect(0, 0, w, h);

  const palette = ["#1f6b4a", "#2f8a5f", "#702a38", "#8f3a4c", "#c4a264", "#e0c07e", "#17402f"];
  const rand = (() => {
    let a = 77;
    return () => {
      a = (a * 1664525 + 1013904223) >>> 0;
      return a / 4294967296;
    };
  })();

  const cw = 32;
  const ch = 48;
  for (let r = -1; r < h / (ch / 2) + 1; r++) {
    for (let col = -1; col < w / cw + 1; col++) {
      const cx = col * cw + (r % 2 ? cw / 2 : 0);
      const cy = r * (ch / 2);
      const base = palette[Math.floor(rand() * palette.length)] ?? "#1f6b4a";
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ch / 2);
      ctx.lineTo(cx + cw / 2, cy);
      ctx.lineTo(cx, cy + ch / 2);
      ctx.lineTo(cx - cw / 2, cy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#050806";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // light pooling toward the middle of the window
  const glow = ctx.createLinearGradient(0, 0, 0, h);
  glow.addColorStop(0, "rgba(255,225,160,0.35)");
  glow.addColorStop(0.5, "rgba(255,225,160,0.05)");
  glow.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBannerTexture() {
  if (typeof document === "undefined") return null;
  const w = 256;
  const h = 768;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const { ctx } = c;

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(w / 2, h - 90);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.clip();

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#7d3040");
  bg.addColorStop(1, "#4a1824");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // velvet speckle
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  ctx.strokeStyle = "#c4a264";
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // eight-point star sigil
  const cx = w / 2;
  const cy = h * 0.38;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2;
    const rad = i % 2 === 0 ? 74 : 30;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, TAU);
  ctx.fillStyle = "#c4a264";
  ctx.fill();

  // diamond row
  for (let i = 0; i < 4; i++) {
    const dy = h * 0.66 + i * 34;
    ctx.beginPath();
    ctx.moveTo(cx, dy - 12);
    ctx.lineTo(cx + 12, dy);
    ctx.lineTo(cx, dy + 12);
    ctx.lineTo(cx - 12, dy);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createGlowTexture() {
  if (typeof document === "undefined") return null;
  const c = makeCanvas(64, 64);
  if (!c) return null;
  const g = c.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,236,190,1)");
  g.addColorStop(0.25, "rgba(255,196,110,0.5)");
  g.addColorStop(1, "rgba(255,170,70,0)");
  c.ctx.fillStyle = g;
  c.ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRayTexture() {
  if (typeof document === "undefined") return null;
  const w = 64;
  const h = 256;
  const c = makeCanvas(w, h);
  if (!c) return null;
  const img = c.ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const uFade = Math.pow(Math.sin((Math.PI * x) / (w - 1)), 1.5);
      const vFade = Math.pow(Math.sin((Math.PI * y) / (h - 1)), 0.8);
      const a = 255 * uFade * vFade;
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = a;
    }
  }
  c.ctx.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c.canvas);
}

/* -------------------------------------------------------------------------- */
/*  Geometry builders                                                         */
/* -------------------------------------------------------------------------- */

function placed<T extends THREE.BufferGeometry>(geo: T, x = 0, y = 0, z = 0): T {
  geo.translate(x, y, z);
  return geo;
}

function lathe(points: Array<[number, number]>, segments = 32) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  );
}

function merge(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged ?? new THREE.BufferGeometry();
}

function buildPier() {
  const stone: THREE.BufferGeometry[] = [];
  const brass: THREE.BufferGeometry[] = [];

  // Stepped plinth
  stone.push(placed(new THREE.BoxGeometry(1.35, 0.5, 1.35), 0, -1.8, 0));
  stone.push(placed(new THREE.BoxGeometry(1.1, 0.3, 1.1), 0, -1.4, 0));

  // Moulded base
  stone.push(
    lathe([
      [0.0, -1.25],
      [0.6, -1.25],
      [0.62, -1.22],
      [0.62, -1.16],
      [0.56, -1.12],
      [0.54, -1.08],
      [0.57, -1.04],
      [0.57, -0.98],
      [0.5, -0.94],
      [0.46, -0.9],
      [0.46, -0.8],
      [0.0, -0.8],
    ])
  );

  // Core shaft + 8 clustered colonnettes
  stone.push(placed(new THREE.CylinderGeometry(0.32, 0.34, 6.4, 32, 1), 0, 2.4, 0));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + Math.PI / 8;
    const x = Math.cos(a) * 0.4;
    const z = Math.sin(a) * 0.4;
    stone.push(placed(new THREE.CylinderGeometry(0.08, 0.085, 6.3, 12, 1), x, 2.35, z));
    for (const by of [1.2, 4.2]) {
      brass.push(
        placed(
          new THREE.TorusGeometry(0.088, 0.012, 8, 16).rotateX(Math.PI / 2),
          x,
          by,
          z
        )
      );
    }
  }

  // Carved capital
  stone.push(
    lathe([
      [0.0, 5.5],
      [0.5, 5.5],
      [0.52, 5.54],
      [0.5, 5.6],
      [0.58, 5.72],
      [0.7, 5.9],
      [0.74, 6.0],
      [0.76, 6.02],
      [0.76, 6.14],
      [0.7, 6.16],
      [0.0, 6.16],
    ])
  );

  // Leaf crockets around the capital
  for (let k = 0; k < 16; k++) {
    const leaf = new THREE.ConeGeometry(0.07, 0.24, 5, 1);
    leaf.translate(0, 0.12, 0);
    leaf.rotateZ(-0.45);
    leaf.translate(0.62, 5.62, 0);
    leaf.rotateY((k / 16) * TAU);
    stone.push(leaf);
  }

  // Brass rings
  brass.push(placed(new THREE.TorusGeometry(0.5, 0.022, 8, 32).rotateX(Math.PI / 2), 0, 5.45, 0));
  brass.push(placed(new THREE.TorusGeometry(0.48, 0.022, 8, 32).rotateX(Math.PI / 2), 0, -0.72, 0));

  return { stone: merge(stone), brass: merge(brass) };
}

/** Points of a pointed (two-centred) arch, as [offset, rise]. */
function pointedArch(halfSpan: number, ratio: number, segs: number): Array<[number, number]> {
  const R = halfSpan * 2 * ratio;
  const cx = R - halfSpan;
  const apex = Math.acos(-cx / R);
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= segs; i++) {
    const phi = THREE.MathUtils.lerp(Math.PI, apex, i / segs);
    out.push([cx + R * Math.cos(phi), R * Math.sin(phi)]);
  }
  for (let i = segs - 1; i >= 0; i--) {
    const phi = THREE.MathUtils.lerp(Math.PI, apex, i / segs);
    out.push([-(cx + R * Math.cos(phi)), R * Math.sin(phi)]);
  }
  return out;
}

function archRise(halfSpan: number, ratio: number) {
  const R = halfSpan * 2 * ratio;
  const cx = R - halfSpan;
  return Math.sqrt(R * R - cx * cx);
}

function tube(points: THREE.Vector3[], radius: number, segments: number) {
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points, false, "centripetal"),
    segments,
    radius,
    8,
    false
  );
}

function buildVault() {
  const ribs: THREE.BufferGeometry[] = [];
  const bosses: THREE.BufferGeometry[] = [];
  const rise = archRise(HALF_SPAN, ARCH_RATIO);
  const ridgeY = SPRING_Y + rise;

  // Transverse pointed arches
  for (const z of PILLAR_Z) {
    const pts = pointedArch(HALF_SPAN, ARCH_RATIO, 40).map(
      ([u, h]) => new THREE.Vector3(u, SPRING_Y + h, z)
    );
    ribs.push(tube(pts, 0.15, 120));
    bosses.push(placed(new THREE.SphereGeometry(0.22, 16, 12).scale(1, 0.6, 1), 0, ridgeY - 0.05, z));
  }

  // Longitudinal wall ribs + diagonal groin ribs per bay
  for (let b = 0; b < PILLAR_Z.length - 1; b++) {
    const za = PILLAR_Z[b];
    const zb = PILLAR_Z[b + 1];
    if (za === undefined || zb === undefined) continue;
    const zMid = (za + zb) / 2;
    const half = Math.abs(zb - za) / 2;

    for (const x of PILLAR_X) {
      const pts = pointedArch(half, 0.85, 24).map(
        ([u, h]) => new THREE.Vector3(x, SPRING_Y + h, zMid + u)
      );
      ribs.push(tube(pts, 0.12, 64));
    }

    for (const [fromX, toX, fromZ, toZ] of [
      [-HALF_SPAN, HALF_SPAN, za, zb],
      [HALF_SPAN, -HALF_SPAN, za, zb],
    ] as const) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        pts.push(
          new THREE.Vector3(
            THREE.MathUtils.lerp(fromX, toX, t),
            SPRING_Y + rise * Math.pow(Math.sin(Math.PI * t), 0.85),
            THREE.MathUtils.lerp(fromZ, toZ, t)
          )
        );
      }
      ribs.push(tube(pts, 0.13, 100));
    }

    bosses.push(placed(new THREE.SphereGeometry(0.26, 16, 12).scale(1, 0.6, 1), 0, ridgeY - 0.05, zMid));
    bosses.push(
      placed(new THREE.TorusGeometry(0.3, 0.03, 8, 24).rotateX(Math.PI / 2), 0, ridgeY - 0.08, zMid)
    );
  }

  // Ridge rib
  const zFirst = PILLAR_Z[0] ?? -2;
  const zLast = PILLAR_Z[PILLAR_Z.length - 1] ?? -12;
  ribs.push(
    tube(
      [new THREE.Vector3(0, ridgeY, zFirst), new THREE.Vector3(0, ridgeY, zLast)],
      0.09,
      24
    )
  );

  return { ribs: merge(ribs), bosses: merge(bosses) };
}

function lancetShape(w: number, straightH: number, tip: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, straightH);
  s.bezierCurveTo(-w / 2, straightH + tip * 0.55, -w * 0.1, straightH + tip * 0.95, 0, straightH + tip);
  s.bezierCurveTo(w * 0.1, straightH + tip * 0.95, w / 2, straightH + tip * 0.55, w / 2, straightH);
  s.lineTo(w / 2, 0);
  s.lineTo(-w / 2, 0);
  return s;
}

function lancetGlassGeometry(w: number, straightH: number, tip: number) {
  const geo = new THREE.ShapeGeometry(lancetShape(w, straightH, tip), 24);
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const total = straightH + tip;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, pos.getY(i) / total);
  }
  return geo;
}

/* -------------------------------------------------------------------------- */
/*  Asset kit                                                                 */
/* -------------------------------------------------------------------------- */

const RAY_TINTS = ["#e6c27a", "#5fbf8f", "#c4566e"] as const;

function buildKit() {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const stoneTex = createStoneTextures();
  if (stoneTex) {
    track(stoneTex.map);
    track(stoneTex.bump);
    track(stoneTex.rough);
  }
  const floorTex = createFloorTextures();
  if (floorTex) {
    track(floorTex.map);
    track(floorTex.bump);
    track(floorTex.rough);
  }
  const alphaTex = createRadialAlphaTexture();
  if (alphaTex) track(alphaTex);
  const glassTex = createGlassTexture();
  if (glassTex) track(glassTex);
  const bannerTex = createBannerTexture();
  if (bannerTex) track(bannerTex);
  const glowTex = createGlowTexture();
  if (glowTex) track(glowTex);
  const rayTex = createRayTexture();
  if (rayTex) track(rayTex);

  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      map: stoneTex?.map ?? null,
      bumpMap: stoneTex?.bump ?? null,
      roughnessMap: stoneTex?.rough ?? null,
      roughness: 1,
      bumpScale: 2.2,
      metalness: 0.06,
      envMapIntensity: 0.65,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: "#c4a264",
      roughness: 0.32,
      metalness: 0.9,
      envMapIntensity: 1.4,
    })
  );
  const glassMat = track(
    new THREE.MeshBasicMaterial({
      map: glassTex ?? null,
      color: "#d8d8d8",
      toneMapped: false,
    })
  );
  const bannerMat = track(
    new THREE.MeshPhysicalMaterial({
      map: bannerTex ?? null,
      alphaTest: 0.5,
      roughness: 0.85,
      sheen: 1,
      sheenColor: new THREE.Color("#c06a7a"),
      sheenRoughness: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const rayMats = RAY_TINTS.map((tint) =>
    track(
      new THREE.MeshBasicMaterial({
        map: rayTex ?? null,
        color: tint,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    )
  );

  const pier = buildPier();
  const vault = buildVault();

  const glassGeo = track(lancetGlassGeometry(2.0, 5.2, 2.2));
  const frameGeo = track(
    new THREE.ExtrudeGeometry(lancetShape(2.7, 5.45, 2.3), {
      depth: 0.3,
      bevelEnabled: false,
      curveSegments: 24,
    })
  );

  return {
    stoneMat,
    brassMat,
    glassMat,
    bannerMat,
    rayMats,
    glowTex,
    floorTex,
    alphaTex,
    pierStone: track(pier.stone),
    pierBrass: track(pier.brass),
    ribGeo: track(vault.ribs),
    bossGeo: track(vault.bosses),
    glassGeo,
    frameGeo,
    lanternColor: new THREE.Color("#ffd592").multiplyScalar(2.6),
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

type Kit = ReturnType<typeof buildKit>;

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                            */
/* -------------------------------------------------------------------------- */

function Banner({ material, phase }: { material: THREE.Material; phase: number }) {
  const geoRef = useRef<THREE.PlaneGeometry>(null);
  const base = useRef<Float32Array | null>(null);

  useLayoutEffect(() => {
    const g = geoRef.current;
    if (!g) return;
    base.current = Float32Array.from(g.getAttribute("position").array as ArrayLike<number>);
  }, []);

  useFrame(({ clock }) => {
    const g = geoRef.current;
    const b = base.current;
    if (!g || !b) return;
    const t = clock.getElapsedTime();
    const attr = g.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < attr.count; i++) {
      const bx = b[i * 3] ?? 0;
      const by = b[i * 3 + 1] ?? 0;
      const w = (1.6 - by) / 3.2; // 0 at the rod, 1 at the hem
      arr[i * 3 + 2] =
        Math.sin(t * 1.3 + bx * 3.1 + by * 1.8 + phase) * 0.05 * w * (0.4 + w) +
        Math.sin(t * 0.7 + by * 2.3 + phase) * 0.02 * w;
    }
    attr.needsUpdate = true;
    g.computeVertexNormals();
  });

  return (
    <mesh material={material}>
      <planeGeometry ref={geoRef} args={[1, 3.2, 6, 18]} />
    </mesh>
  );
}

function Sconce({ s, kit }: { s: number; kit: Kit }) {
  return (
    <group position={[-s * 0.4, 4.9, 0]}>
      <mesh position={[-s * 0.18, 0, 0]} material={kit.brassMat}>
        <boxGeometry args={[0.4, 0.035, 0.035]} />
      </mesh>
      <group position={[-s * 0.4, 0.1, 0]}>
        <mesh material={kit.brassMat}>
          <cylinderGeometry args={[0.1, 0.07, 0.04, 6]} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
          <meshBasicMaterial color={kit.lanternColor} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={kit.brassMat}>
          <coneGeometry args={[0.1, 0.1, 6]} />
        </mesh>
        <sprite position={[0, 0.1, 0]} scale={[0.9, 0.9, 1]}>
          <spriteMaterial
            map={kit.glowTex ?? undefined}
            color="#ffb86b"
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function GothicHallPrototype({ floor = true }: GothicHallPrototypeProps) {
  const quality = useStorefrontStore((s) => s.quality);
  const high = quality === "high";

  const kit = useMemo(() => buildKit(), []);
  useEffect(() => () => kit.dispose(), [kit]);

  // Slow breathing in the light shafts.
  const rayTime = useRef(0);
  useFrame(({ clock }) => {
    if (!high) return;
    rayTime.current = clock.getElapsedTime();
    kit.rayMats.forEach((m, i) => {
      m.opacity = 0.085 + 0.025 * Math.sin(rayTime.current * 0.35 + i * 1.7);
    });
  });

  const rays = useMemo(() => {
    const out: Array<{
      key: string;
      pos: [number, number, number];
      rotZ: number;
      length: number;
      tint: number;
    }> = [];
    for (const s of [-1, 1]) {
      WINDOW_Z.forEach((z, wi) => {
        [5.4, 2.6].forEach((y0, k) => {
          const drop = y0 - FLOOR_Y;
          const dx = 0.75 * drop;
          const sx = s * WINDOW_X;
          const ex = sx - s * dx;
          const dir = new THREE.Vector2(ex - sx, FLOOR_Y - y0);
          out.push({
            key: `${s}-${z}-${k}`,
            pos: [(sx + ex) / 2, (y0 + FLOOR_Y) / 2, z + (k ? 0.45 : -0.45)],
            rotZ: Math.atan2(-dir.x, dir.y),
            length: dir.length(),
            tint: wi % RAY_TINTS.length,
          });
        });
      });
    }
    return out;
  }, []);

  return (
    <group>
      {/* Clustered piers + banners + sconces */}
      {PILLAR_X.map((x) =>
        PILLAR_Z.map((z, zi) => {
          const s = Math.sign(x);
          return (
            <group key={`${x}-${z}`} position={[x, 0, z]}>
              <mesh geometry={kit.pierStone} material={kit.stoneMat} castShadow receiveShadow />
              <mesh geometry={kit.pierBrass} material={kit.brassMat} />

              <group position={[-s * 0.82, 2.55, 0]} rotation={[0, -s * (Math.PI / 2), 0]}>
                <Banner material={kit.bannerMat} phase={zi * 1.7 + (s > 0 ? 0.9 : 0)} />
              </group>
              <mesh
                position={[-s * 0.82, 4.22, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={kit.brassMat}
              >
                <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
              </mesh>

              <Sconce s={s} kit={kit} />
            </group>
          );
        })
      )}

      {/* Ribbed pointed vault */}
      <mesh geometry={kit.ribGeo} material={kit.stoneMat} castShadow />
      <mesh geometry={kit.bossGeo} material={kit.brassMat} />

      {/* Lancet stained-glass windows */}
      {[-1, 1].map((s) =>
        WINDOW_Z.map((z) => (
          <group
            key={`w-${s}-${z}`}
            position={[s * WINDOW_X, -0.75, z]}
            rotation={[0, -s * (Math.PI / 2), 0]}
          >
            <mesh
              geometry={kit.frameGeo}
              material={kit.stoneMat}
              position={[0, -0.25, -0.32]}
            />
            <mesh geometry={kit.glassGeo} material={kit.glassMat} />
            <mesh position={[0, 3.7, 0.02]} material={kit.stoneMat}>
              <boxGeometry args={[0.07, 7.4, 0.06]} />
            </mesh>
            <mesh position={[0, 3.3, 0.02]} material={kit.stoneMat}>
              <boxGeometry args={[2.0, 0.06, 0.06]} />
            </mesh>
          </group>
        ))
      )}

      {/* Light shafts (high quality only) */}
      {high &&
        rays.map((r) => {
          const mat = kit.rayMats[r.tint];
          if (!mat) return null;
          return (
            <mesh
              key={r.key}
              position={r.pos}
              rotation={[0, 0, r.rotZ]}
              material={mat}
              renderOrder={1}
            >
              <planeGeometry args={[1.1, r.length]} />
            </mesh>
          );
        })}

      {/* Flagstone floor */}
      {floor && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, FLOOR_Y, -12]}
          receiveShadow
        >
          <planeGeometry args={[80, 80]} />
          {high ? (
            <MeshReflectorMaterial
              color="#ffffff"
              map={kit.floorTex?.map ?? null}
              roughnessMap={kit.floorTex?.rough ?? null}
              bumpMap={kit.floorTex?.bump ?? null}
              bumpScale={1.5}
              alphaMap={kit.alphaTex ?? null}
              transparent
              roughness={1}
              metalness={0.35}
              mirror={0}
              blur={[300, 100]}
              mixBlur={1}
              mixStrength={14}
              mixContrast={1}
              resolution={512}
              depthScale={0.8}
              minDepthThreshold={0.4}
              maxDepthThreshold={1.4}
            />
          ) : (
            <meshStandardMaterial
              color="#ffffff"
              map={kit.floorTex?.map ?? null}
              roughnessMap={kit.floorTex?.rough ?? null}
              bumpMap={kit.floorTex?.bump ?? null}
              bumpScale={1.5}
              alphaMap={kit.alphaTex ?? null}
              transparent
              roughness={1}
              metalness={0.2}
              envMapIntensity={0.5}
            />
          )}
        </mesh>
      )}
    </group>
  );
}