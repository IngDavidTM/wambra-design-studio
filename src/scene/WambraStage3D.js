import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Invokes a drawing callback across seamless tile boundaries when a shape
 * sits within `margin` pixels of any edge of a `size x size` canvas.
 */
function drawSeamless(size, x, y, margin, drawFn) {
  const xs = [x];
  const ys = [y];
  if (x < margin) xs.push(x + size);
  else if (x > size - margin) xs.push(x - size);
  if (y < margin) ys.push(y + size);
  else if (y > size - margin) ys.push(y - size);

  for (let ix = 0; ix < xs.length; ix++) {
    for (let iy = 0; iy < ys.length; iy++) {
      drawFn(xs[ix], ys[iy]);
    }
  }
}

/**
 * Generates high-definition seamless procedural PBR mineral/concrete/sandstone textures
 * (albedo map + Sobel tangent-space normalMap + micro-surface roughnessMap)
 * preserving WAMBRA's exact Behance material palette.
 */
function createMineralTextures({
  baseHex = '#ECCA75',
  speckleA = '#C78A38',
  speckleB = '#F8E3A6',
  pores = 420,
  grainCount = 3400,
  normalStrength = 2.1,
  anisotropy = 8,
  size = 1024,
}) {
  const scale = size / 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hctx = heightCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Neutral mid-height (128) and normalized base roughness (~228/255 = 0.894)
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#E4E4E4';
  rctx.fillRect(0, 0, size, size);

  // 1. Subtle mottled plaster/cast-stone clouds (seamlessly wrapped)
  for (let i = 0; i < 64; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = (36 + Math.random() * 98) * scale;
    const isLight = i % 2 === 0;

    drawSeamless(size, x, y, r, (ox, oy) => {
      const grad = ctx.createRadialGradient(ox, oy, 2, ox, oy, r);
      grad.addColorStop(0, isLight ? 'rgba(255,255,255,0.055)' : 'rgba(40,25,65,0.055)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();

      const hgrad = hctx.createRadialGradient(ox, oy, 2, ox, oy, r);
      hgrad.addColorStop(0, isLight ? 'rgba(255,255,255,0.085)' : 'rgba(0,0,0,0.085)');
      hgrad.addColorStop(1, 'rgba(128,128,128,0)');
      hctx.fillStyle = hgrad;
      hctx.beginPath();
      hctx.arc(ox, oy, r, 0, Math.PI * 2);
      hctx.fill();

      const rgrad = rctx.createRadialGradient(ox, oy, 2, ox, oy, r);
      rgrad.addColorStop(0, isLight ? 'rgba(205,205,205,0.16)' : 'rgba(250,250,250,0.16)');
      rgrad.addColorStop(1, 'rgba(228,228,228,0)');
      rctx.fillStyle = rgrad;
      rctx.beginPath();
      rctx.arc(ox, oy, r, 0, Math.PI * 2);
      rctx.fill();
    });
  }

  // 2. Fine mineral aggregate & quartz/sandstone grain speckles
  const scaledGrains = Math.round(grainCount * 2.6);
  for (let i = 0; i < scaledGrains; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = (0.65 + Math.random() * 1.85) * scale;
    const isLightGrain = Math.random() <= 0.45;
    const alpha = 0.14 + Math.random() * 0.22;
    const raised = Math.random() > 0.48;

    drawSeamless(size, x, y, s + 2, (ox, oy) => {
      ctx.fillStyle = isLightGrain ? speckleB : speckleA;
      ctx.globalAlpha = alpha;
      ctx.fillRect(ox, oy, s, s);

      hctx.fillStyle = raised ? '#A6A6A6' : '#5C5C5C';
      hctx.globalAlpha = 0.34;
      hctx.fillRect(ox, oy, s, s);

      // Crystalline light flecks have slightly smoother satin micro-roughness
      rctx.fillStyle = isLightGrain ? '#B4B4B4' : '#F0F0F0';
      rctx.globalAlpha = 0.32;
      rctx.fillRect(ox, oy, s, s);
    });
  }

  // 3. Tactile cast-concrete / cut-sandstone air pores with soft recessed rims
  const scaledPores = Math.round(pores * 2.1);
  for (let i = 0; i < scaledPores; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = (0.75 + Math.random() * 2.85) * scale;
    const cAlpha = 0.24 + Math.random() * 0.24;

    drawSeamless(size, x, y, r + 3, (ox, oy) => {
      ctx.globalAlpha = cAlpha;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fillStyle = speckleA;
      ctx.fill();

      // Smooth conical/hemispherical depression in height map for clean normal bevels
      const pGrad = hctx.createRadialGradient(ox, oy, r * 0.12, ox, oy, r * 1.25);
      pGrad.addColorStop(0, 'rgba(18,18,18,0.72)');
      pGrad.addColorStop(0.72, 'rgba(42,42,42,0.42)');
      pGrad.addColorStop(1, 'rgba(128,128,128,0)');
      hctx.globalAlpha = 1;
      hctx.fillStyle = pGrad;
      hctx.beginPath();
      hctx.arc(ox, oy, r * 1.25, 0, Math.PI * 2);
      hctx.fill();

      // Pores are more matte inside (higher roughness)
      rctx.globalAlpha = 0.55;
      rctx.beginPath();
      rctx.arc(ox, oy, r, 0, Math.PI * 2);
      rctx.fillStyle = '#FFFFFF';
      rctx.fill();
    });
  }

  ctx.globalAlpha = 1;
  hctx.globalAlpha = 1;
  rctx.globalAlpha = 1;

  // 4. Convert height buffer into a crisp Sobel 3x3 tangent-space Normal Map
  const hData = hctx.getImageData(0, 0, size, size).data;
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nctx = normalCanvas.getContext('2d');
  const nImg = nctx.createImageData(size, size);
  const nData = nImg.data;
  const mask = size - 1; // size is power-of-two (1024)
  const inv255 = normalStrength / 255;

  for (let y = 0; y < size; y++) {
    const ym1 = ((y - 1) & mask) * size;
    const y0 = y * size;
    const yp1 = ((y + 1) & mask) * size;

    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1) & mask;
      const xp1 = (x + 1) & mask;

      const tl = hData[(ym1 + xm1) << 2];
      const t = hData[(ym1 + x) << 2];
      const tr = hData[(ym1 + xp1) << 2];
      const l = hData[(y0 + xm1) << 2];
      const r = hData[(y0 + xp1) << 2];
      const bl = hData[(yp1 + xm1) << 2];
      const b = hData[(yp1 + x) << 2];
      const br = hData[(yp1 + xp1) << 2];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * inv255;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * inv255;

      const nx = -dX;
      const ny = dY;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);

      const idx = (y0 + x) << 2;
      nData[idx] = (nx * invLen * 0.5 + 0.5) * 255;
      nData[idx + 1] = (ny * invLen * 0.5 + 0.5) * 255;
      nData[idx + 2] = (nz * invLen * 0.5 + 0.5) * 255;
      nData[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = anisotropy;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates a soft circular bokeh sprite texture so floating architectural dust motes
 * render as smooth optical spheres instead of hard pixel squares.
 */
function createMoteSpriteTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 1, half, half, half);
  g.addColorStop(0, 'rgba(255, 250, 232, 1)');
  g.addColorStop(0.42, 'rgba(245, 219, 140, 0.72)');
  g.addColorStop(1, 'rgba(245, 219, 140, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Applies uniform world-scale tri-planar box UVs per triangle on non-indexed
 * ExtrudeGeometry meshes so side walls, bevels, and curved arches have crisp,
 * un-stretched mineral pores matching the front faces.
 */
function applyArchitecturalUVs(geometry, uvScale = 0.65) {
  const pos = geometry.attributes.position;
  let uv = geometry.attributes.uv;
  if (!uv || uv.count !== pos.count) {
    uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
    geometry.setAttribute('uv', uv);
  }

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  for (let i = 0; i + 2 < pos.count; i += 3) {
    vA.fromBufferAttribute(pos, i);
    vB.fromBufferAttribute(pos, i + 1);
    vC.fromBufferAttribute(pos, i + 2);

    cb.subVectors(vC, vB);
    ab.subVectors(vA, vB);
    cb.cross(ab);

    const ax = Math.abs(cb.x);
    const ay = Math.abs(cb.y);
    const az = Math.abs(cb.z);

    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const vx = pos.getX(idx);
      const vy = pos.getY(idx);
      const vz = pos.getZ(idx);

      if (az >= ax && az >= ay) {
        uv.setXY(idx, vx * uvScale, vy * uvScale);
      } else if (ax >= ay) {
        uv.setXY(idx, vz * uvScale, vy * uvScale);
      } else {
        uv.setXY(idx, vx * uvScale, vz * uvScale);
      }
    }
  }
  uv.needsUpdate = true;
  return geometry;
}

/**
 * Builds a C1-continuous 2D THREE.Shape with smooth micro-filleted corners
 * for both convex outer edges and concave architectural notches.
 */
function createFilletedPolygonShape(points, cornerRadius = 0.032) {
  const shape = new THREE.Shape();
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];
    const next = points[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.min(cornerRadius, len1 * 0.35, len2 * 0.35);
    const startX = curr[0] + (v1x / len1) * r;
    const startY = curr[1] + (v1y / len1) * r;
    const endX = curr[0] + (v2x / len2) * r;
    const endY = curr[1] + (v2y / len2) * r;

    if (i === 0) {
      shape.moveTo(startX, startY);
    } else {
      shape.lineTo(startX, startY);
    }
    shape.quadraticCurveTo(curr[0], curr[1], endX, endY);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds WAMBRA's exact notched 3D L-block cantilever geometry (from slide_01, slide_05, slide_07)
 * with smooth 3D chamfers on all 6 profile edges as well as front/back caps.
 */
function createWambraLBlockGeometry(size = 0.92, depth = 0.88) {
  const s = size / 2;
  const shape = createFilletedPolygonShape(
    [
      [-s, -s],
      [0, -s],
      [0, 0],
      [s, 0],
      [s, s],
      [-s, s],
    ],
    0.034
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.036,
    bevelSegments: 6,
    curveSegments: 14,
  });
  geo.center();
  return applyArchitecturalUVs(geo, 0.88);
}

/**
 * Builds WAMBRA's signature solid "D" architectural monolith (flat left wall + semicircular right arch,
 * directly from DESIGN STUDIO letters and the concrete slab on slides 07, 24, 35).
 */
function createWambraDMonolithGeometry(radius = 2.6, depth = 0.42) {
  const lx = -radius * 0.72;
  const cr = 0.085;
  const shape = new THREE.Shape();
  shape.moveTo(lx + cr, -radius);
  shape.lineTo(0, -radius);
  shape.absarc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(lx + cr, radius);
  shape.quadraticCurveTo(lx, radius, lx, radius - cr);
  shape.lineTo(lx, -radius + cr);
  shape.quadraticCurveTo(lx, -radius, lx + cr, -radius);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.066,
    bevelSize: 0.056,
    bevelSegments: 7,
    curveSegments: 96,
  });
  geo.center();
  return applyArchitecturalUVs(geo, 0.44);
}

/**
 * Builds WAMBRA's curved extruded letter-bridge arch (from the vaulted tops of W-A and M-B-R-A in the logo).
 */
function createWambraVaultArchGeometry(width = 3.2, height = 1.65, thickness = 0.36, depth = 0.65) {
  const outerR = width / 2;
  const innerR = Math.max(0.2, outerR - thickness);
  const legH = Math.max(0.2, height - outerR * 0.55);
  const fr = Math.min(0.028, thickness * 0.22);

  const shape = new THREE.Shape();
  shape.moveTo(-outerR, -legH + fr);
  shape.lineTo(-outerR, 0);
  shape.absarc(0, 0, outerR, Math.PI, 0, true);
  shape.lineTo(outerR, -legH + fr);
  shape.quadraticCurveTo(outerR, -legH, outerR - fr, -legH);
  shape.lineTo(innerR + fr, -legH);
  shape.quadraticCurveTo(innerR, -legH, innerR, -legH + fr);
  shape.lineTo(innerR, 0);
  shape.absarc(0, 0, innerR, 0, Math.PI, false);
  shape.lineTo(-innerR, -legH + fr);
  shape.quadraticCurveTo(-innerR, -legH, -innerR - fr, -legH);
  shape.lineTo(-outerR + fr, -legH);
  shape.quadraticCurveTo(-outerR, -legH, -outerR, -legH + fr);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.03,
    bevelSegments: 6,
    curveSegments: 80,
  });
  geo.center();
  return applyArchitecturalUVs(geo, 0.56);
}

/**
 * Computes target positions & rotations for all 36 modular WAMBRA blocks across
 * the 6 scroll acts AND the 4 interactive Lab disciplines.
 */
function buildFormations(count = 36) {
  const formations = {
    hero: [],
    intro: [],
    studio: [],
    gallery: [],
    contact: [],
    // Lab interactive formations
    cantilever: [],
    arches: [],
    prism: [],
    axonometric: [],
  };

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const side = i % 2 === 0 ? -1 : 1;
    const idxSide = Math.floor(i / 2);

    // 1. HERO: Sculptural architectural twin constellations framing center hero
    {
      const col = idxSide % 3;
      const row = Math.floor(idxSide / 3);
      const x = side * (4.1 + col * 1.15 + Math.sin(row * 1.3) * 0.55);
      const y = (row - 2.4) * 1.18 + (col - 1) * 0.35;
      const z = -1.8 - col * 1.15 + Math.cos(i * 0.9) * 0.7;
      formations.hero.push({
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(0.45 + (i % 4) * 0.22, -0.65 * side + col * 0.25, (i % 3) * 0.15),
        scale: 0.65 + (i % 3) * 0.19,
      });
    }

    // 2. INTRO: Sweeping diagonal cantilevered staircase / colonnade
    {
      const step = i - count / 2;
      const x = step * 0.52 + Math.sin(i * 0.7) * 0.9;
      const y = -step * 0.26 + Math.cos(i * 0.55) * 1.35;
      const z = -3.4 + Math.sin(i * 0.45) * 2.1;
      formations.intro.push({
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(0.32, Math.PI * 0.25 + (i % 4) * (Math.PI / 2), 0.12),
        scale: 0.72 + (i % 4) * 0.12,
      });
    }

    // 3. STUDIO: Orbiting architectural ideas around concrete D-monolith
    {
      const angle = t * Math.PI * 2 * 2.1;
      const ring = 3.2 + (i % 3) * 1.45;
      const x = 1.6 + Math.cos(angle) * ring * 1.18;
      const y = Math.sin(angle) * ring * 0.68;
      const z = -2.2 + Math.sin(angle * 2) * 1.8;
      formations.studio.push({
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(angle * 0.4, angle * 0.6, 0.25),
        scale: 0.58 + (i % 3) * 0.16,
      });
    }

    // 4. GALLERY: Wide architectural floating horizon framing horizontal cards
    {
      const lane = i % 2 === 0 ? 1 : -1;
      const spreadX = (t - 0.5) * 18.0;
      const y = lane * (3.1 + (i % 4) * 0.55);
      const z = -3.8 - (i % 5) * 0.95;
      formations.gallery.push({
        pos: new THREE.Vector3(spreadX, y, z),
        rot: new THREE.Euler(0.55, 0.78 + (i % 3) * 0.4, 0),
        scale: 0.62 + (i % 3) * 0.14,
      });
    }

    // 5. CONTACT: Iconic WAMBRA stepped isometric pyramid (slides 02 & 40)
    {
      // Arrange blocks on a crisp 3D stepped isometric pyramid grid
      let layer = 0;
      let rem = i;
      let layerSize = 1;
      while (rem >= layerSize * layerSize && layer < 4) {
        rem -= layerSize * layerSize;
        layer++;
        layerSize = layer + 1;
      }
      const gx = rem % layerSize;
      const gz = Math.floor(rem / layerSize);
      const spacing = 1.04;
      const px = (gx - (layerSize - 1) / 2) * spacing;
      const pz = (gz - (layerSize - 1) / 2) * spacing;
      const py = (2.1 - layer * 0.88) + 0.55;
      // Rotate grid 45deg for classic isometric silhouette
      const isoX = (px - pz) * 0.85 + 2.4;
      const isoZ = (px + pz) * 0.85 - 2.0;
      formations.contact.push({
        pos: new THREE.Vector3(isoX, py, isoZ),
        rot: new THREE.Euler(0.46, Math.PI * 0.25, 0),
        scale: 0.86,
      });
    }

    // LAB 1: CANTILEVER HOUSE (Interiorismo)
    {
      const gx = (i % 6) - 2.5;
      const gy = Math.floor(i / 6) - 2.5;
      const cantileverShift = gy > 0 ? 0.95 : -0.25;
      formations.cantilever.push({
        pos: new THREE.Vector3(3.45 + gx * 0.72 + cantileverShift, gy * 0.72, -1.0 + (i % 2) * 0.76),
        rot: new THREE.Euler(0.28, -0.58, 0),
        scale: 0.74,
      });
    }

    // LAB 2: ARCHED COLONNADE (Comercial & Cultural)
    {
      const archIdx = i % 3;
      const inArch = Math.floor(i / 3) / 11;
      const theta = inArch * Math.PI;
      const r = 2.15;
      const x = 3.55 + Math.cos(theta) * r;
      const y = Math.sin(theta) * r - 0.65;
      const z = -0.8 - archIdx * 1.25;
      formations.arches.push({
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(0, 0, theta - Math.PI / 2),
        scale: 0.66,
      });
    }

    // LAB 3: PRISM MONOGRAM (Branding — bold diagonal RV / lightning energy)
    {
      const branch = i % 3;
      const u = Math.floor(i / 3) / 11;
      let x = 3.6;
      let y = 0;
      if (branch === 0) {
        x = 2.1 + u * 1.0;
        y = -2.0 + u * 4.0;
      } else if (branch === 1) {
        x = 3.45 + (u - 0.5) * 1.4;
        y = 1.7 - u * 3.4;
      } else {
        x = 4.6 + u * 1.1;
        y = -1.9 + u * 3.8;
      }
      formations.prism.push({
        pos: new THREE.Vector3(x, y, -1.1 + Math.sin(u * Math.PI) * 0.95),
        rot: new THREE.Euler(0.45, 0.78, -0.35),
        scale: 0.64 + (branch === 1 ? 0.16 : 0),
      });
    }

    // LAB 4: EXPLODED AXONOMETRIC MATRIX (Visualización 3D)
    {
      const ix = i % 3;
      const iy = Math.floor(i / 3) % 3;
      const iz = Math.floor(i / 9);
      const gap = 1.15;
      formations.axonometric.push({
        pos: new THREE.Vector3(
          3.65 + (ix - 1) * gap,
          (iy - 1) * gap,
          -1.1 + (iz - 1.5) * gap
        ),
        rot: new THREE.Euler(0.58, 0.78, 0.15),
        scale: 0.65,
      });
    }
  }

  return formations;
}

const SMOOTHSTEP = (x) => {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
};

export class WambraStage3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    this.scrollVelocity = 0;
    this.galleryProgress = 0;
    this.labFormation = 'cantilever';
    this.theme = 'day';
    this.paused = false;
    this.disposed = false;

    this.mouseNDC = new THREE.Vector2(0, 0);
    this.smoothMouse = new THREE.Vector2(0, 0);
    this.pointerWorld = new THREE.Vector3(999, 999, 0);
    this.pointerActive = false;

    this.shockwaves = [];
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this._initScene();
    this._buildWorld();
    this._bindEvents();
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.bgColorCurrent = new THREE.Color('#A29CC7');
    this.bgColorTarget = new THREE.Color('#A29CC7');
    this.scene.fog = new THREE.FogExp2('#A29CC7', 0.038);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.set(0, 0.4, 11.2);
    this.cameraTarget = new THREE.Vector3(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Calibrated PMREM architectural studio environment reflections (preserves exact brand hues)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.045);
    roomEnv.dispose();
    pmrem.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.32;

    // Warm architectural studio lighting
    this.hemiLight = new THREE.HemisphereLight('#F7F1FF', '#4B3C72', 1.04);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF1D6', 1.9);
    this.keyLight.position.set(7, 11, 9);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 32.0;
    this.keyLight.shadow.camera.left = -10.5;
    this.keyLight.shadow.camera.right = 10.5;
    this.keyLight.shadow.camera.top = 8.5;
    this.keyLight.shadow.camera.bottom = -8.5;
    this.keyLight.shadow.bias = -0.0003;
    this.keyLight.shadow.normalBias = 0.022;
    this.keyLight.shadow.radius = 2.4;
    this.keyLight.shadow.camera.updateProjectionMatrix();
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#C7C3ED', 1.05);
    this.rimLight.position.set(-9, -4, 6);
    this.scene.add(this.rimLight);

    this.ochreGlow = new THREE.PointLight('#FFCF6B', 2.4, 14, 1.6);
    this.ochreGlow.position.set(0, 0, 4);
    this.scene.add(this.ochreGlow);

    this.raycaster = new THREE.Raycaster();
    this.interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.4);
  }

  _buildWorld() {
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this._disposables = [];

    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);

    // 1. High-definition procedural PBR WAMBRA materials
    const ochreTex = createMineralTextures({
      baseHex: '#ECC66C',
      speckleA: '#AF7739',
      speckleB: '#FAE5A2',
      pores: 260,
      grainCount: 3800,
      normalStrength: 1.85,
      anisotropy: maxAniso,
    });
    const concreteTex = createMineralTextures({
      baseHex: '#8E84A2',
      speckleA: '#5D5275',
      speckleB: '#BCB4CF',
      pores: 560,
      grainCount: 4400,
      normalStrength: 2.65,
      anisotropy: maxAniso,
    });
    const purpleTex = createMineralTextures({
      baseHex: '#6B5F95',
      speckleA: '#392A56',
      speckleB: '#9B92C4',
      pores: 220,
      grainCount: 2800,
      normalStrength: 1.65,
      anisotropy: maxAniso,
    });

    this.ochreMat = new THREE.MeshStandardMaterial({
      map: ochreTex.map,
      normalMap: ochreTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: ochreTex.roughnessMap,
      roughness: 0.76,
      metalness: 0.06,
      envMapIntensity: 0.58,
    });

    this.ochreDeepMat = new THREE.MeshStandardMaterial({
      map: ochreTex.map,
      normalMap: ochreTex.normalMap,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: ochreTex.roughnessMap,
      color: new THREE.Color('#E3B758'),
      roughness: 0.72,
      metalness: 0.08,
      envMapIntensity: 0.62,
    });

    this.concreteMat = new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      normalMap: concreteTex.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: concreteTex.roughnessMap,
      roughness: 0.95,
      metalness: 0.03,
      envMapIntensity: 0.75,
    });

    this.purpleArchMat = new THREE.MeshStandardMaterial({
      map: purpleTex.map,
      normalMap: purpleTex.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughnessMap: purpleTex.roughnessMap,
      roughness: 0.82,
      metalness: 0.07,
      envMapIntensity: 0.78,
    });

    // 2. Signature WAMBRA Concrete "D" Monolith (flat left, semicircular arch right)
    const dGeo = createWambraDMonolithGeometry(3.05, 0.48);
    this.dMonolith = new THREE.Mesh(dGeo, this.concreteMat);
    this.dMonolith.castShadow = true;
    this.dMonolith.receiveShadow = true;
    this.dMonolith.position.set(-4.2, -0.3, -3.5);
    this.worldGroup.add(this.dMonolith);

    // Sculpted satin brass-ochre rim ring orbiting the concrete D-monolith
    const ringGeo = new THREE.TorusGeometry(3.45, 0.024, 24, 160);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#F2CF76',
      emissive: '#E5B84B',
      emissiveIntensity: 0.28,
      roughness: 0.34,
      metalness: 0.62,
      transparent: true,
      opacity: 0.58,
    });
    this.dRing = new THREE.Mesh(ringGeo, ringMat);
    this.dRing.position.copy(this.dMonolith.position);
    this.worldGroup.add(this.dRing);

    // 3. Signature WAMBRA Extruded Letter Vault Bridges (from logo W-A / M-B-R-A arches)
    const archGeo = createWambraVaultArchGeometry(3.1, 1.7, 0.36, 0.56);
    this.vaultArchA = new THREE.Mesh(archGeo, this.purpleArchMat);
    this.vaultArchA.position.set(4.5, 2.2, -3.4);
    this.vaultArchA.rotation.set(0.38, -0.62, -0.18);
    this.vaultArchA.castShadow = true;
    this.vaultArchA.receiveShadow = true;
    this.worldGroup.add(this.vaultArchA);

    this.vaultArchB = new THREE.Mesh(archGeo, this.purpleArchMat);
    this.vaultArchB.scale.setScalar(0.82);
    this.vaultArchB.position.set(-4.6, -2.5, -2.8);
    this.vaultArchB.rotation.set(-0.25, 0.55, 0.28);
    this.vaultArchB.castShadow = true;
    this.vaultArchB.receiveShadow = true;
    this.worldGroup.add(this.vaultArchB);

    // 4. 36 Interactive Modular Ochre L-Blocks & Chamfered Isometric Cubes (shared geometries)
    this.blockCount = 36;
    this.formations = buildFormations(this.blockCount);

    const lGeo = createWambraLBlockGeometry(0.88, 0.84);
    const cubeGeo = new RoundedBoxGeometry(0.77, 0.77, 0.77, 5, 0.052);

    this.blocks = [];
    for (let i = 0; i < this.blockCount; i++) {
      const isLBlock = i % 3 !== 2; // 2/3 signature notched L-blocks, 1/3 chamfered cubes
      const mesh = new THREE.Mesh(
        isLBlock ? lGeo : cubeGeo,
        i % 2 === 0 ? this.ochreMat : this.ochreDeepMat
      );
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const init = this.formations.hero[i];
      mesh.position.copy(init.pos);
      mesh.rotation.copy(init.rot);
      mesh.scale.setScalar(init.scale);
      this.worldGroup.add(mesh);

      this.blocks.push({
        mesh,
        pos: init.pos.clone(),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(init.rot.x, init.rot.y, init.rot.z),
        rotVel: new THREE.Vector3(),
        scale: init.scale,
        phase: Math.random() * Math.PI * 2,
        floatAmp: 0.08 + Math.random() * 0.14,
        floatSpeed: 0.7 + Math.random() * 0.8,
        hoverBoost: 0,
      });
    }

    // 5. Floating Architectural Bokeh Dust Motes
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 26;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      motePos[i * 3 + 2] = -8 + Math.random() * 11;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteSprite = createMoteSpriteTexture();
    const moteMat = new THREE.PointsMaterial({
      color: '#F5DB8C',
      map: moteSprite,
      size: 0.115,
      transparent: true,
      opacity: 0.58,
      alphaTest: 0.01,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.motes = new THREE.Points(moteGeo, moteMat);
    this.worldGroup.add(this.motes);

    this._disposables.push(
      ochreTex.map,
      ochreTex.normalMap,
      ochreTex.roughnessMap,
      concreteTex.map,
      concreteTex.normalMap,
      concreteTex.roughnessMap,
      purpleTex.map,
      purpleTex.normalMap,
      purpleTex.roughnessMap,
      moteSprite,
      this.ochreMat,
      this.ochreDeepMat,
      this.concreteMat,
      this.purpleArchMat,
      ringMat,
      moteMat,
      dGeo,
      ringGeo,
      archGeo,
      lGeo,
      cubeGeo,
      moteGeo
    );
  }

  _bindEvents() {
    this._onResize = () => {
      if (this.disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this._onPointerMove = (e) => {
      this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.pointerActive = true;
    };

    this._onPointerLeave = () => {
      this.pointerActive = false;
    };

    this._onClick = (e) => {
      // Avoid triggering shockwave when clicking inside modal dialogs
      if (e.target && e.target.closest && e.target.closest('.project-modal')) return;
      const ndc = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.interactionPlane, hit)) {
        this.triggerShockwave(hit);
      }
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerleave', this._onPointerLeave, { passive: true });
    window.addEventListener('pointerdown', this._onClick, { passive: true });
  }

  setScrollState({ progress = 0, velocity = 0, galleryProgress = 0 }) {
    this.targetScrollProgress = Math.max(0, Math.min(1, progress));
    this.scrollVelocity = velocity;
    this.galleryProgress = galleryProgress;
  }

  setLabFormation(formationKey) {
    if (this.formations[formationKey]) {
      this.labFormation = formationKey;
      this.triggerShockwave(new THREE.Vector3(2.6, 0, -1.2), 0.55);
    }
  }

  setTheme(theme) {
    this.theme = theme;
  }

  setPaused(paused) {
    this.paused = paused;
  }

  triggerShockwave(origin = new THREE.Vector3(0, 0, 0), strength = 0.85) {
    this.shockwaves.push({
      origin: origin.clone(),
      radius: 0.1,
      strength,
      age: 0,
    });
    if (this.shockwaves.length > 4) this.shockwaves.shift();
  }

  _getBlendedTarget(blockIdx, p) {
    // Keyframe stops along scroll 0..1
    const f = this.formations;
    const labF = f[this.labFormation] || f.cantilever;

    const stops = [
      { at: 0.0, data: f.hero[blockIdx] },
      { at: 0.21, data: f.intro[blockIdx] },
      { at: 0.35, data: f.studio[blockIdx] },
      { at: 0.58, data: f.gallery[blockIdx] },
      { at: 0.83, data: labF[blockIdx] },
      { at: 0.96, data: f.contact[blockIdx] },
      { at: 1.0, data: f.contact[blockIdx] },
    ];

    let a = stops[0];
    let b = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (p >= stops[i].at && p <= stops[i + 1].at) {
        a = stops[i];
        b = stops[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, b.at - a.at);
    const t = SMOOTHSTEP((p - a.at) / span);

    const pos = new THREE.Vector3().lerpVectors(a.data.pos, b.data.pos, t);
    const rot = new THREE.Vector3(
      THREE.MathUtils.lerp(a.data.rot.x, b.data.rot.x, t),
      THREE.MathUtils.lerp(a.data.rot.y, b.data.rot.y, t),
      THREE.MathUtils.lerp(a.data.rot.z, b.data.rot.z, t)
    );
    const scale = THREE.MathUtils.lerp(a.data.scale, b.data.scale, t);
    return { pos, rot, scale };
  }

  _animate() {
    if (this.disposed) return;
    this._raf = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (!this.paused) {
      this.elapsed += dt;
    }

    // Smooth scroll progress
    this.scrollProgress = THREE.MathUtils.lerp(
      this.scrollProgress,
      this.targetScrollProgress,
      0.08
    );
    const p = this.scrollProgress;

    // Smooth mouse
    this.smoothMouse.x = THREE.MathUtils.lerp(
      this.smoothMouse.x,
      this.pointerActive ? this.mouseNDC.x : 0,
      0.07
    );
    this.smoothMouse.y = THREE.MathUtils.lerp(
      this.smoothMouse.y,
      this.pointerActive ? this.mouseNDC.y : 0,
      0.07
    );

    // Update theme + atmospheric lighting dynamically across scroll acts
    const isNight = this.theme === 'night';
    const actDarkness =
      SMOOTHSTEP((p - 0.14) / 0.12) * (1 - SMOOTHSTEP((p - 0.27) / 0.1)) * 0.55 +
      SMOOTHSTEP((p - 0.88) / 0.1) * 0.4;

    const targetFogHex = isNight ? '#261C3D' : actDarkness > 0.28 ? '#6B5F95' : '#A29CC7';
    this.bgColorTarget.set(targetFogHex);
    this.bgColorCurrent.lerp(this.bgColorTarget, 0.06);
    this.scene.fog.color.copy(this.bgColorCurrent);

    this.keyLight.intensity = THREE.MathUtils.lerp(
      this.keyLight.intensity,
      isNight ? 1.52 : 1.92,
      0.06
    );
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      isNight ? 0.64 : 1.04,
      0.06
    );
    this.scene.environmentIntensity = THREE.MathUtils.lerp(
      this.scene.environmentIntensity,
      isNight ? 0.22 : 0.32,
      0.06
    );

    // Camera choreography reacting to scroll + mouse orbit + velocity lean
    const velClamp = Math.max(-1.8, Math.min(1.8, this.scrollVelocity * 0.015));
    const camX =
      Math.sin(p * Math.PI * 2.2) * 1.45 +
      this.smoothMouse.x * 1.35 +
      (this.galleryProgress - 0.5) * 1.6;
    const camY =
      0.35 +
      Math.cos(p * Math.PI * 3.0) * 0.65 +
      this.smoothMouse.y * 0.9;
    const camZ = 11.1 - Math.sin(p * Math.PI) * 1.25 - Math.abs(velClamp) * 0.35;

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, camX, 0.06);
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, camY, 0.06);
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, camZ, 0.06);
    this.camera.lookAt(
      this.smoothMouse.x * 0.35,
      this.smoothMouse.y * 0.22,
      -1.2
    );

    // Project pointer ray to 3D world plane for magnetic block physics
    if (this.pointerActive && !this.paused) {
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      this.raycaster.ray.intersectPlane(this.interactionPlane, this.pointerWorld);
      this.ochreGlow.position.lerp(
        new THREE.Vector3(this.pointerWorld.x, this.pointerWorld.y, 2.8),
        0.12
      );
    } else {
      this.pointerWorld.set(999, 999, 0);
      this.ochreGlow.position.lerp(
        new THREE.Vector3(Math.sin(this.elapsed * 0.5) * 3.5, Math.cos(this.elapsed * 0.4) * 2, 3.2),
        0.04
      );
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      sw.radius += dt * 11.5;
      if (sw.age > 1.3) this.shockwaves.splice(i, 1);
    }

    // Animate Concrete D-Monolith & Vault Bridges across acts
    const dTargetX =
      p < 0.25 ? -4.8 :
      p < 0.44 ? -2.9 :
      p < 0.78 ? -5.8 + this.galleryProgress * 11.6 :
      p < 0.91 ? -3.4 : -4.4;
    const dTargetY =
      p < 0.44 ? -0.2 :
      p < 0.78 ? 0.1 : -0.35;
    const dTargetZ =
      p > 0.25 && p < 0.44 ? -2.4 : -4.4;

    this.dMonolith.position.x = THREE.MathUtils.lerp(this.dMonolith.position.x, dTargetX, 0.05);
    this.dMonolith.position.y = THREE.MathUtils.lerp(
      this.dMonolith.position.y,
      dTargetY + (this.paused ? 0 : Math.sin(this.elapsed * 0.6) * 0.22),
      0.05
    );
    this.dMonolith.position.z = THREE.MathUtils.lerp(this.dMonolith.position.z, dTargetZ, 0.05);
    this.dMonolith.rotation.y = THREE.MathUtils.lerp(
      this.dMonolith.rotation.y,
      0.28 + p * Math.PI * 1.4 + this.smoothMouse.x * 0.35,
      0.05
    );
    this.dMonolith.rotation.x = THREE.MathUtils.lerp(
      this.dMonolith.rotation.x,
      this.smoothMouse.y * 0.2 + velClamp * 0.12,
      0.06
    );

    this.dRing.position.copy(this.dMonolith.position);
    this.dRing.rotation.set(
      this.dMonolith.rotation.x + 0.5,
      this.dMonolith.rotation.y - (this.paused ? 0 : this.elapsed * 0.18),
      0.3
    );

    // Vault arches floating gently in spatial depth
    this.vaultArchA.position.x = THREE.MathUtils.lerp(
      this.vaultArchA.position.x,
      4.8 - p * 3.2 - this.smoothMouse.x * 0.6,
      0.04
    );
    this.vaultArchA.position.y = THREE.MathUtils.lerp(
      this.vaultArchA.position.y,
      2.3 - p * 1.4 + (this.paused ? 0 : Math.cos(this.elapsed * 0.55) * 0.25),
      0.04
    );
    this.vaultArchA.rotation.y = -0.62 + p * 2.1 + this.smoothMouse.x * 0.25;

    this.vaultArchB.position.x = THREE.MathUtils.lerp(
      this.vaultArchB.position.x,
      -4.7 + p * 4.5 + this.smoothMouse.x * 0.45,
      0.04
    );
    this.vaultArchB.rotation.z = 0.28 - p * 1.6 + velClamp * 0.25;

    // Update all 36 modular ochre L-blocks with spring physics + magnetic mouse repulsion
    const tmpDiff = new THREE.Vector3();
    for (let i = 0; i < this.blockCount; i++) {
      const b = this.blocks[i];
      const target = this._getBlendedTarget(i, p);

      // Horizontal parallax shift while gliding through gallery
      if (p > 0.38 && p < 0.80) {
        const galInfluence =
          SMOOTHSTEP((p - 0.38) / 0.08) * (1 - SMOOTHSTEP((p - 0.72) / 0.08));
        target.pos.x -= (this.galleryProgress - 0.5) * 8.5 * galInfluence;
      }

      // Gentle architectural breathing float
      const floatY = this.paused
        ? 0
        : Math.sin(this.elapsed * b.floatSpeed + b.phase) * b.floatAmp;
      const floatX = this.paused
        ? 0
        : Math.cos(this.elapsed * b.floatSpeed * 0.7 + b.phase) * (b.floatAmp * 0.55);

      const desiredX = target.pos.x + floatX;
      const desiredY = target.pos.y + floatY;
      const desiredZ = target.pos.z;

      // Spring pull toward target formation
      const stiffness = 0.068;
      const damping = 0.82;
      b.vel.x = (b.vel.x + (desiredX - b.pos.x) * stiffness) * damping;
      b.vel.y = (b.vel.y + (desiredY - b.pos.y) * stiffness) * damping;
      b.vel.z = (b.vel.z + (desiredZ - b.pos.z) * stiffness) * damping;

      // Mouse magnetic repulsion & kinetic levitation (temrysh.com feel!)
      let nearFactor = 0;
      if (this.pointerActive && !this.paused) {
        tmpDiff.subVectors(b.pos, this.pointerWorld);
        const dist = tmpDiff.length();
        const radius = 3.85;
        if (dist < radius && dist > 0.001) {
          nearFactor = 1 - dist / radius;
          const force = nearFactor * nearFactor * 0.22;
          tmpDiff.normalize();
          b.vel.x += tmpDiff.x * force;
          b.vel.y += tmpDiff.y * force;
          b.vel.z += force * 1.45; // Lift toward camera
          b.rotVel.x += tmpDiff.y * nearFactor * 0.045;
          b.rotVel.y -= tmpDiff.x * nearFactor * 0.045;
        }
      }

      // Click shockwave impulse
      for (let s = 0; s < this.shockwaves.length; s++) {
        const sw = this.shockwaves[s];
        tmpDiff.subVectors(b.pos, sw.origin);
        const d = tmpDiff.length();
        const band = Math.abs(d - sw.radius);
        if (band < 1.35 && d > 0.01) {
          const imp = (1 - band / 1.35) * sw.strength * 0.18 * (1 - sw.age / 1.3);
          tmpDiff.normalize();
          b.vel.addScaledVector(tmpDiff, imp);
          b.vel.z += imp * 0.8;
          b.rotVel.x += imp * 0.35;
          b.rotVel.y += imp * 0.35;
        }
      }

      // Scroll velocity momentum lean (eightythree-design.de feel!)
      b.rotVel.x += velClamp * 0.008;

      b.pos.add(b.vel);

      // Rotational spring back to target orientation
      const targetRotX = target.rot.x + (this.paused ? 0 : Math.sin(this.elapsed * 0.4 + b.phase) * 0.08);
      const targetRotY = target.rot.y + (this.paused ? 0 : Math.cos(this.elapsed * 0.35 + b.phase) * 0.1);
      const targetRotZ = target.rot.z;

      b.rotVel.x = (b.rotVel.x + (targetRotX - b.rot.x) * 0.075) * 0.84;
      b.rotVel.y = (b.rotVel.y + (targetRotY - b.rot.y) * 0.075) * 0.84;
      b.rotVel.z = (b.rotVel.z + (targetRotZ - b.rot.z) * 0.075) * 0.84;
      b.rot.add(b.rotVel);

      b.hoverBoost = THREE.MathUtils.lerp(b.hoverBoost, nearFactor * 0.24, 0.12);
      b.scale = THREE.MathUtils.lerp(b.scale, target.scale + b.hoverBoost, 0.09);

      b.mesh.position.copy(b.pos);
      b.mesh.rotation.set(b.rot.x, b.rot.y, b.rot.z);
      b.mesh.scale.setScalar(b.scale);
    }

    // Subtle rotation on architectural dust motes
    if (!this.paused) {
      this.motes.rotation.y = this.elapsed * 0.025 + p * 0.8;
      this.motes.rotation.x = this.smoothMouse.y * 0.08;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerleave', this._onPointerLeave);
    window.removeEventListener('pointerdown', this._onClick);
    if (this._disposables) {
      for (const item of this._disposables) {
        item?.dispose?.();
      }
      this._disposables = [];
    }
    this.envRT?.dispose?.();
    this.renderer.dispose();
  }
}
