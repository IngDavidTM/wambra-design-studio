import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  Compass,
  Eye,
  Grid3X3,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';

const SUN_PRESETS = [
  {
    id: 'morning',
    label: 'MAÑANA',
    icon: Sunrise,
    pos: [-6.8, 4.8, 5.2],
    arcAngle: -0.92,
    color: '#FFE3BE',
    intensity: 1.95,
    interiorBoost: 0.85,
  },
  {
    id: 'noon',
    label: 'MEDIODÍA',
    icon: Sun,
    pos: [3.8, 9.8, 5.6],
    arcAngle: 0.15,
    color: '#FFF8EB',
    intensity: 2.45,
    interiorBoost: 0.55,
  },
  {
    id: 'sunset',
    label: 'ATARDECER',
    icon: Sunset,
    pos: [7.6, 2.8, -3.4],
    arcAngle: 1.05,
    color: '#FFA557',
    intensity: 2.6,
    interiorBoost: 1.65,
  },
];

const CAMERA_VIEWS = [
  { id: 'iso', label: 'ISO', yaw: -0.62, pitch: 0.44, zoom: 0 },
  { id: 'interior', label: 'DETALLE', yaw: -0.28, pitch: 0.2, zoom: -2.5 },
  { id: 'plan', label: 'PLANTA', yaw: 0.0, pitch: 1.32, zoom: 0.6 },
];

/* ==========================================================================
   PROCEDURAL PBR TEXTURES (Cached once in memory — tiny GPU footprint)
   ========================================================================== */
let cachedTexBundle = null;

function getProceduralTextures() {
  if (cachedTexBundle) return cachedTexBundle;

  // 1. Walnut & Warm Oak wood grain + bump
  const makeWood = (baseHex, streakHex, darkHex) => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas');
    b.width = b.height = size;
    const bctx = b.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 180; i++) {
      const y = Math.random() * size;
      const h = 1 + Math.random() * 3.5;
      ctx.fillStyle = i % 3 === 0 ? darkHex : streakHex;
      ctx.globalAlpha = 0.14 + Math.random() * 0.22;
      ctx.fillRect(0, y, size, h);

      bctx.fillStyle = i % 2 === 0 ? '#686868' : '#969696';
      bctx.globalAlpha = 0.25;
      bctx.fillRect(0, y, size, h);
    }
    // Subtle plank joints
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = darkHex;
    bctx.globalAlpha = 0.6;
    bctx.fillStyle = '#303030';
    for (let p = 32; p < size; p += 32) {
      ctx.fillRect(0, p, size, 1);
      bctx.fillRect(0, p, size, 1.5);
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
  };

  // 2. Historic Ashlar Limestone Masonry (Buñol stone wall)
  const makeStone = () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas');
    b.width = b.height = size;
    const bctx = b.getContext('2d');

    ctx.fillStyle = '#D8C7AE';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, size, size);

    const rowH = 32;
    const tones = ['#DFCDBA', '#CDB89D', '#E4D7C5', '#C4AE92'];
    for (let r = 0; r < size / rowH; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 32;
      let x = -offset;
      while (x < size) {
        const w = 48 + ((r * 17 + x) % 24);
        ctx.fillStyle = tones[Math.abs(r * 5 + x) % tones.length];
        ctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);
        bctx.fillStyle = '#B8B8B8';
        bctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);
        bctx.fillStyle = '#383838';
        bctx.fillRect(x, y, w, 2);
        bctx.fillRect(x, y, 2, rowH);
        x += w;
      }
    }
    // Fine stone grain
    for (let i = 0; i < 1200; i++) {
      const rx = Math.random() * size;
      const ry = Math.random() * size;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(90,70,50,0.12)' : 'rgba(255,250,240,0.14)';
      ctx.fillRect(rx, ry, 2, 2);
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2.2, 1.4);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2.2, 1.4);
    return { map, bumpMap };
  };

  // 3. Pitted Cast Concrete / Travertine
  const makeConcrete = (baseHex, poreHex) => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const b = document.createElement('canvas');
    b.width = b.height = size;
    const bctx = b.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const s = 1 + Math.random() * 2;
      ctx.fillStyle = Math.random() > 0.5 ? poreHex : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, s, s);
      bctx.fillStyle = Math.random() > 0.5 ? '#585858' : '#A8A8A8';
      bctx.fillRect(x, y, s, s);
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(b);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2, 2);
    return { map, bumpMap };
  };

  // 4. Checkerboard Marble (Casa Refugio signature)
  const makeChecker = () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const step = 32;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#F3EFE6' : '#2C2638';
        ctx.fillRect(x * step, y * step, step, step);
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };

  // 5. Valencian Geometric Mosaic Tile
  const makeMosaic = () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#F2EDE2';
    ctx.fillRect(0, 0, size, size);
    const tile = 64;
    for (let ty = 0; ty < size; ty += tile) {
      for (let tx = 0; tx < size; tx += tile) {
        ctx.strokeStyle = '#4B6B88';
        ctx.lineWidth = 3;
        ctx.strokeRect(tx + 2, ty + 2, tile - 4, tile - 4);
        ctx.fillStyle = '#D79A3B';
        ctx.beginPath();
        ctx.moveTo(tx + tile / 2, ty + 10);
        ctx.lineTo(tx + tile - 10, ty + tile / 2);
        ctx.lineTo(tx + tile / 2, ty + tile - 10);
        ctx.lineTo(tx + 10, ty + tile / 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4B6B88';
        ctx.beginPath();
        ctx.arc(tx + tile / 2, ty + tile / 2, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 3);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  };

  // 6. Soft Radial Contact Shadow under Plinth
  const makeShadow = () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(20, 11, 38, 0.58)');
    g.addColorStop(0.65, 'rgba(20, 11, 38, 0.22)');
    g.addColorStop(1, 'rgba(20, 11, 38, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  };

  cachedTexBundle = {
    walnut: makeWood('#8C552E', '#6E3F1E', '#482610'),
    oak: makeWood('#CFA26A', '#BA8B52', '#8E6434'),
    stone: makeStone(),
    concrete: makeConcrete('#C2BAD6', 'rgba(70,58,98,0.16)'),
    plinthConcrete: makeConcrete('#8E84A4', 'rgba(42,32,68,0.22)'),
    travertine: makeConcrete('#EAE3D5', 'rgba(165,145,118,0.18)'),
    checker: makeChecker(),
    mosaic: makeMosaic(),
    shadowMap: makeShadow(),
  };
  return cachedTexBundle;
}

function createMaquetaMaterials() {
  const tex = getProceduralTextures();

  return {
    matPlinth: new THREE.MeshStandardMaterial({
      map: tex.plinthConcrete.map,
      bumpMap: tex.plinthConcrete.bumpMap,
      bumpScale: 0.025,
      roughness: 0.84,
      metalness: 0.05,
    }),
    matConcrete: new THREE.MeshStandardMaterial({
      map: tex.concrete.map,
      bumpMap: tex.concrete.bumpMap,
      bumpScale: 0.018,
      roughness: 0.78,
      metalness: 0.05,
    }),
    matTravertine: new THREE.MeshStandardMaterial({
      map: tex.travertine.map,
      bumpMap: tex.travertine.bumpMap,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.04,
    }),
    matChecker: new THREE.MeshStandardMaterial({
      map: tex.checker,
      roughness: 0.35,
      metalness: 0.08,
    }),
    matMosaic: new THREE.MeshStandardMaterial({
      map: tex.mosaic,
      roughness: 0.42,
      metalness: 0.06,
    }),
    matStone: new THREE.MeshStandardMaterial({
      map: tex.stone.map,
      bumpMap: tex.stone.bumpMap,
      bumpScale: 0.045,
      roughness: 0.86,
      metalness: 0.03,
    }),
    matWhiteWall: new THREE.MeshStandardMaterial({
      color: '#F6F3FC',
      bumpMap: tex.travertine.bumpMap,
      bumpScale: 0.008,
      roughness: 0.68,
      metalness: 0.02,
    }),
    matWalnut: new THREE.MeshStandardMaterial({
      map: tex.walnut.map,
      bumpMap: tex.walnut.bumpMap,
      bumpScale: 0.022,
      roughness: 0.46,
      metalness: 0.06,
    }),
    matOak: new THREE.MeshStandardMaterial({
      map: tex.oak.map,
      bumpMap: tex.oak.bumpMap,
      bumpScale: 0.018,
      roughness: 0.52,
      metalness: 0.05,
    }),
    matOchre: new THREE.MeshStandardMaterial({
      color: '#ECCA75',
      bumpMap: tex.travertine.bumpMap,
      bumpScale: 0.012,
      roughness: 0.54,
      metalness: 0.1,
    }),
    matOchreDark: new THREE.MeshStandardMaterial({
      color: '#C78A38',
      roughness: 0.58,
      metalness: 0.12,
    }),
    matBrass: new THREE.MeshStandardMaterial({
      color: '#E5B95C',
      roughness: 0.22,
      metalness: 0.86,
    }),
    matDarkSteel: new THREE.MeshStandardMaterial({
      color: '#231C35',
      roughness: 0.36,
      metalness: 0.72,
    }),
    matPurple: new THREE.MeshStandardMaterial({
      color: '#5B4D87',
      bumpMap: tex.plinthConcrete.bumpMap,
      bumpScale: 0.012,
      roughness: 0.68,
      metalness: 0.08,
    }),
    matDeep: new THREE.MeshStandardMaterial({
      color: '#2A1E46',
      roughness: 0.62,
      metalness: 0.14,
    }),
    matFabric: new THREE.MeshStandardMaterial({
      color: '#D8C7DF',
      roughness: 0.9,
      metalness: 0.01,
    }),
    matTerracotta: new THREE.MeshStandardMaterial({
      color: '#CE6F46',
      roughness: 0.78,
      metalness: 0.04,
    }),
    matGlass: new THREE.MeshPhysicalMaterial({
      color: '#DCF2FF',
      roughness: 0.08,
      metalness: 0.08,
      ior: 1.48,
      reflectivity: 0.9,
      transparent: true,
      opacity: 0.44,
    }),
    matFrostedGlass: new THREE.MeshPhysicalMaterial({
      color: '#EFEAFF',
      roughness: 0.38,
      metalness: 0.05,
      transparent: true,
      opacity: 0.68,
    }),
    matWater: new THREE.MeshStandardMaterial({
      color: '#4E97B8',
      bumpMap: tex.walnut.bumpMap,
      bumpScale: 0.015,
      roughness: 0.1,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    }),
    matMoss: new THREE.MeshStandardMaterial({
      color: '#558450',
      bumpMap: tex.plinthConcrete.bumpMap,
      bumpScale: 0.04,
      roughness: 0.92,
      metalness: 0.02,
    }),
    matFoliage: new THREE.MeshStandardMaterial({
      color: '#467347',
      roughness: 0.86,
      metalness: 0.02,
    }),
    matScaleFigure: new THREE.MeshStandardMaterial({
      color: '#FAF6ED',
      roughness: 0.55,
      metalness: 0.05,
    }),
    matGlow: new THREE.MeshStandardMaterial({
      color: '#FFF0B8',
      emissive: '#F6BA33',
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
    matGlowOrange: new THREE.MeshStandardMaterial({
      color: '#FF9D5C',
      emissive: '#E66122',
      emissiveIntensity: 0.75,
      roughness: 0.3,
    }),
    shadowTex: tex.shadowMap,
  };
}

/* ==========================================================================
   ARCHITECTURAL GEOMETRY HELPERS (Optimized & Beveled)
   ========================================================================== */

function makeRoundedBox(w, h, d, r, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeBox(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Merges an array of Box/Cylinder specs into ONE single draw-call Mesh!
 * Keeps complex details (mullions, slats, pergola beams, books, stair balusters) ultra-fast at 60fps.
 */
function makeMergedBoxes(specs, mat) {
  const geos = specs.map(([w, h, d, x, y, z, rx = 0, ry = 0, rz = 0]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx || ry || rz) {
      const m4 = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
      g.applyMatrix4(m4);
    }
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeArchMesh(width, height, thickness, depth, mat) {
  const outerR = width / 2;
  const innerR = Math.max(0.06, outerR - thickness);
  const legH = Math.max(0.1, height - outerR);
  const shape = new THREE.Shape();
  shape.moveTo(-outerR, 0);
  shape.lineTo(-outerR, legH);
  shape.absarc(0, legH, outerR, Math.PI, 0, true);
  shape.lineTo(outerR, 0);
  shape.lineTo(innerR, 0);
  shape.lineTo(innerR, legH);
  shape.absarc(0, legH, innerR, 0, Math.PI, false);
  shape.lineTo(-innerR, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeLBlockMesh(size, depth, mat) {
  const s = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-s, -s);
  shape.lineTo(0, -s);
  shape.lineTo(0, 0);
  shape.lineTo(s, 0);
  shape.lineTo(s, s);
  shape.lineTo(-s, s);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Miniature 1:50 architectural scale human figure (adds instant real-world scale perception)
 */
function makeScaleFigure(mats, x, y, z) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.28, 10), mats.matScaleFigure);
  body.position.y = 0.14;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), mats.matScaleFigure);
  head.position.y = 0.32;
  head.castShadow = true;
  g.add(body, head);
  g.position.set(x, y, z);
  return g;
}

/**
 * Miniature stylized architectural tree (olive / patio tree or Mediterranean cypress)
 */
function makeMaquetaTree(mats, x, y, z, style = 'canopy') {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.55, 8), mats.matWalnut);
  trunk.position.y = 0.27;
  trunk.castShadow = true;
  g.add(trunk);

  if (style === 'cypress') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.45, 12), mats.matFoliage);
    cone.position.y = 0.95;
    cone.castShadow = true;
    g.add(cone);
  } else {
    [
      [0, 0.68, 0, 0.26],
      [0.14, 0.6, 0.1, 0.19],
      [-0.13, 0.62, -0.08, 0.2],
    ].forEach(([cx, cy, cz, r]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.matFoliage);
      crown.position.set(cx, cy, cz);
      crown.castShadow = true;
      g.add(crown);
    });
  }
  g.position.set(x, y, z);
  return g;
}

/**
 * Builds the museum-grade architectural maquette plinth shared by all 4 models
 */
function populateStudioPlinth(baseGroup, mats) {
  // Layered architectural presentation base (concrete slab + walnut sub-base + brass corner pins)
  baseGroup.add(makeRoundedBox(5.1, 0.24, 4.0, 0.04, mats.matPlinth, 0, -0.13, 0));
  baseGroup.add(makeRoundedBox(5.26, 0.1, 4.16, 0.03, mats.matWalnut, 0, -0.29, 0));
  baseGroup.add(makeBox(5.32, 0.03, 4.22, mats.matDeep, 0, -0.35, 0));

  // Brass corner pins & front scale bar
  const brassSpecs = [
    [0.09, 0.27, 0.09, -2.48, -0.13, 1.93],
    [0.09, 0.27, 0.09, 2.48, -0.13, 1.93],
    [0.09, 0.27, 0.09, -2.48, -0.13, -1.93],
    [0.09, 0.27, 0.09, 2.48, -0.13, -1.93],
    // Front architectural scale ruler bar
    [1.6, 0.025, 0.03, -1.35, -0.08, 2.01],
  ];
  for (let t = 0; t <= 8; t++) {
    brassSpecs.push([0.015, 0.06, 0.035, -2.15 + t * 0.2, -0.08, 2.01]);
  }
  baseGroup.add(makeMergedBoxes(brassSpecs, mats.matBrass));

  const grid = new THREE.GridHelper(4.8, 16, '#ECCA75', '#6B5F95');
  grid.position.y = 0.004;
  grid.material.opacity = 0.22;
  grid.material.transparent = true;
  baseGroup.add(grid);
}

/* ==========================================================================
   THE 4 DETAILED ARCHITECTURAL MAQUETAS
   ========================================================================== */

function buildArchitecturalMaqueta(disciplineId, mats) {
  const root = new THREE.Group();
  const base = new THREE.Group();
  const interior = new THREE.Group();
  const walls = new THREE.Group();
  const roof = new THREE.Group();
  const interiorLights = [];

  root.add(base, interior, walls, roof);
  populateStudioPlinth(base, mats);

  if (disciplineId === 'interiorismo') {
    /* ----------------------------------------------------------------------
       01 · HOGAR: Cocina Contemporánea + Casa Refugio (Doble Altura)
       ---------------------------------------------------------------------- */
    // Floor slabs: Travertine main floor + Checkerboard marble parlor + Garden bed
    base.add(makeRoundedBox(3.35, 0.09, 3.25, 0.015, mats.matTravertine, -0.45, 0.045, 0));
    base.add(makeBox(1.45, 0.095, 1.45, mats.matChecker, 0.42, 0.048, -0.78));
    base.add(makeRoundedBox(1.15, 0.08, 3.25, 0.015, mats.matMoss, 1.68, 0.04, 0));
    // Stepping stones in garden + 2 patio trees
    base.add(
      makeMergedBoxes(
        [
          [0.34, 0.03, 0.24, 1.42, 0.085, 0.95],
          [0.34, 0.03, 0.24, 1.52, 0.085, 0.52],
          [0.34, 0.03, 0.24, 1.44, 0.085, 0.08],
        ],
        mats.matTravertine
      )
    );
    base.add(makeMaquetaTree(mats, 1.82, 0.08, -0.95, 'canopy'));
    base.add(makeMaquetaTree(mats, 1.78, 0.08, 1.05, 'canopy'));

    // INTERIOR — Monolithic Walnut Waterfall Kitchen Island + Brass Faucet + 4 Stools
    interior.add(makeRoundedBox(1.58, 0.44, 0.58, 0.015, mats.matWalnut, -0.95, 0.31, 0.55));
    interior.add(makeRoundedBox(1.62, 0.045, 0.62, 0.01, mats.matTravertine, -0.95, 0.55, 0.55));
    // Sink basin + brass gooseneck faucet
    interior.add(makeBox(0.36, 0.02, 0.26, mats.matDarkSteel, -0.62, 0.568, 0.52));
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), mats.matBrass);
    faucetStem.position.set(-0.62, 0.66, 0.42);
    const faucetArc = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 14, Math.PI), mats.matBrass);
    faucetArc.position.set(-0.62, 0.74, 0.47);
    faucetArc.rotation.y = Math.PI / 2;
    interior.add(faucetStem, faucetArc);

    // 4 leather & iron barstools
    const stoolLegs = [];
    for (let i = 0; i < 4; i++) {
      const sx = -1.48 + i * 0.36;
      const seat = makeRoundedBox(0.22, 0.045, 0.2, 0.015, mats.matTerracotta, sx, 0.38, 1.02);
      interior.add(seat);
      stoolLegs.push(
        [0.018, 0.3, 0.018, sx - 0.07, 0.22, 0.95],
        [0.018, 0.3, 0.018, sx + 0.07, 0.22, 0.95],
        [0.018, 0.3, 0.018, sx - 0.07, 0.22, 1.09],
        [0.018, 0.3, 0.018, sx + 0.07, 0.22, 1.09]
      );
    }
    interior.add(makeMergedBoxes(stoolLegs, mats.matDarkSteel));

    // Rear White Kitchen Cabinetry + Walnut Upper Soffit (Cocina Contemporánea exact look)
    interior.add(makeBox(1.55, 0.48, 0.38, mats.matWhiteWall, -1.18, 0.33, -1.24));
    interior.add(makeBox(1.55, 0.32, 0.32, mats.matWalnut, -1.18, 1.22, -1.27));
    interior.add(makeBox(0.52, 1.38, 0.4, mats.matWhiteWall, -0.18, 0.78, -1.24));

    // L-Shaped Living Sofa + Cushions + Coffee Table
    interior.add(makeRoundedBox(1.05, 0.22, 0.44, 0.03, mats.matFabric, 0.42, 0.2, 0.88));
    interior.add(makeRoundedBox(0.42, 0.22, 0.82, 0.03, mats.matFabric, 0.74, 0.2, 0.56));
    interior.add(makeRoundedBox(1.05, 0.24, 0.12, 0.03, mats.matFabric, 0.42, 0.34, 1.05));
    interior.add(makeRoundedBox(0.46, 0.14, 0.32, 0.015, mats.matWalnut, 0.28, 0.16, 0.42));

    // Sculptural Helical Walnut Staircase + Brass Balusters (Casa Refugio)
    const stairParts = [];
    const balusterParts = [];
    for (let s = 0; s < 13; s++) {
      const a = s * 0.38 - 0.4;
      const sx = 0.56 + Math.cos(a) * 0.44;
      const sy = 0.15 + s * 0.112;
      const sz = -0.62 + Math.sin(a) * 0.44;
      stairParts.push([0.52, 0.045, 0.19, sx, sy, sz, 0, -a, 0]);
      const bx = 0.56 + Math.cos(a) * 0.66;
      const bz = -0.62 + Math.sin(a) * 0.66;
      balusterParts.push([0.018, 0.32, 0.018, bx, sy + 0.16, bz, 0, 0, 0]);
    }
    interior.add(makeMergedBoxes(stairParts, mats.matWalnut));
    interior.add(makeMergedBoxes(balusterParts, mats.matBrass));
    const stairCore = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.62, 18), mats.matWalnut);
    stairCore.position.set(0.56, 0.88, -0.62);
    stairCore.castShadow = true;
    interior.add(stairCore);

    // Mezzanine Monumental Bookcase + Colorful Book Spines
    interior.add(makeBox(1.5, 0.52, 0.18, mats.matWalnut, -1.05, 1.84, -1.32));
    const bookSpecs = [];
    for (let row = 0; row < 2; row++) {
      for (let b = 0; b < 14; b++) {
        bookSpecs.push([0.055, 0.16, 0.12, -1.68 + b * 0.092, 1.68 + row * 0.22, -1.26]);
      }
    }
    interior.add(makeMergedBoxes(bookSpecs, mats.matOchre));
    interior.add(makeScaleFigure(mats, -0.32, 0.09, 0.35));

    // Warm Kitchen Interior Point Light
    const warmLight = new THREE.PointLight('#FFCF7C', 1.25, 4.5, 1.8);
    warmLight.position.set(-0.9, 1.35, 0.35);
    interior.add(warmLight);
    interiorLights.push(warmLight);

    // WALLS — Plaster Envelope + Valencian Mosaic Feature + Mezzanine + Mullioned Glazing
    walls.add(makeBox(3.35, 2.08, 0.14, mats.matWhiteWall, -0.45, 1.12, -1.48));
    walls.add(makeBox(0.14, 2.08, 3.1, mats.matWhiteWall, -2.06, 1.12, 0));
    walls.add(makeBox(0.75, 1.35, 0.03, mats.matMosaic, 0.38, 0.78, -1.39));

    // Mezzanine slab + glass & brass railing
    walls.add(makeBox(1.85, 0.1, 1.25, mats.matConcrete, -1.08, 1.54, -0.82));
    walls.add(makeBox(1.82, 0.28, 0.03, mats.matGlass, -1.08, 1.72, -0.22));
    walls.add(makeBox(1.84, 0.025, 0.04, mats.matBrass, -1.08, 1.87, -0.22));

    // Side Bamboo/Oak Slatted Screen + Black-Mullioned Glass Curtain Wall
    const wallFrames = [];
    for (let i = 0; i < 9; i++) {
      wallFrames.push([0.045, 2.02, 0.075, 1.12, 1.1, -1.32 + i * 0.16]);
    }
    // Curtain wall mullions facing garden
    for (let m = 0; m < 4; m++) {
      wallFrames.push([0.04, 2.02, 0.04, 1.14, 1.1, 0.05 + m * 0.48]);
    }
    wallFrames.push([0.045, 0.045, 1.55, 1.14, 1.12, 0.78]);
    walls.add(makeMergedBoxes(wallFrames, mats.matDarkSteel));
    walls.add(makeBox(0.03, 1.98, 1.52, mats.matGlass, 1.14, 1.09, 0.78));

    // ROOF — Cantilevered Ochre & Concrete Roof + Skylight Atrium + Slatted Pendant Lamps + Pergola
    roof.add(makeRoundedBox(3.75, 0.18, 3.28, 0.02, mats.matOchre, -0.25, 2.22, 0));
    roof.add(makeBox(3.82, 0.05, 3.34, mats.matPurple, -0.25, 2.33, 0));
    // Skylight box
    roof.add(makeBox(1.42, 0.14, 0.98, mats.matDarkSteel, -0.95, 2.41, -0.45));
    roof.add(makeBox(1.26, 0.05, 0.82, mats.matGlass, -0.95, 2.47, -0.45));
    // 2 Slatted Wood Pendant Lamps hanging from ceiling over kitchen island
    [-1.22, -0.68].forEach((px) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), mats.matDarkSteel);
      cord.position.set(px, 1.92, 0.55);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.16, 12, 1, true), mats.matOak);
      shade.position.set(px, 1.68, 0.55);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.matGlow);
      bulb.position.set(px, 1.66, 0.55);
      roof.add(cord, shade, bulb);
    });
    // Garden timber pergola beams
    const pergolaSpecs = [];
    for (let p = 0; p < 8; p++) {
      pergolaSpecs.push([0.92, 0.065, 0.065, 1.68, 2.18, -1.28 + p * 0.36]);
    }
    pergolaSpecs.push([0.07, 0.08, 2.8, 2.08, 2.12, 0]);
    roof.add(makeMergedBoxes(pergolaSpecs, mats.matWalnut));
  } else if (disciplineId === 'comercial') {
    /* ----------------------------------------------------------------------
       02 · COMERCIAL: Cafetería y Casa Cultural (Buñol, España)
       ---------------------------------------------------------------------- */
    base.add(makeRoundedBox(3.35, 0.09, 3.3, 0.015, mats.matConcrete, -0.5, 0.045, 0));
    base.add(makeBox(1.5, 0.095, 1.35, mats.matMosaic, -1.25, 0.048, 0.65));
    // Courtyard Reflecting Pool + Stone Coping + Iconic Tall Mediterranean Cypress
    base.add(makeBox(1.18, 0.11, 2.85, mats.matTravertine, 1.65, 0.055, 0.1));
    const waterMesh = makeBox(0.98, 0.08, 2.65, mats.matWater, 1.65, 0.09, 0.1);
    waterMesh.userData.isWater = true;
    base.add(waterMesh);
    base.add(makeMaquetaTree(mats, 1.05, 0.09, 1.42, 'cypress'));
    base.add(makeMaquetaTree(mats, 2.12, 0.09, -1.32, 'canopy'));

    // INTERIOR — Ribbed Timber Café Bar + Bistro Tables & Chairs + Art Gallery Easels + Moss Arches
    interior.add(makeRoundedBox(1.58, 0.46, 0.46, 0.02, mats.matOak, -1.22, 0.32, -0.78));
    interior.add(makeBox(1.62, 0.045, 0.5, mats.matTravertine, -1.22, 0.57, -0.78));
    // Espresso machine & pastry glass display
    interior.add(makeBox(0.32, 0.2, 0.22, mats.matBrass, -1.55, 0.69, -0.78));
    interior.add(makeBox(0.44, 0.22, 0.26, mats.matFrostedGlass, -0.82, 0.7, -0.76));

    // 3 Round Bistro Tables + 9 Chairs
    const chairSpecs = [];
    [
      [-1.32, 0.68],
      [-0.48, 0.85],
      [-0.45, -0.05],
    ].forEach(([tx, tz]) => {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 20), mats.matOak);
      top.position.set(tx, 0.42, tz);
      top.castShadow = true;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.08, 0.34, 12), mats.matDarkSteel);
      ped.position.set(tx, 0.23, tz);
      interior.add(top, ped);

      for (let c = 0; c < 3; c++) {
        const ca = c * ((Math.PI * 2) / 3) + 0.4;
        const cx = tx + Math.cos(ca) * 0.38;
        const cz = tz + Math.sin(ca) * 0.38;
        chairSpecs.push([0.15, 0.03, 0.15, cx, 0.28, cz, 0, -ca, 0]);
        chairSpecs.push([0.03, 0.22, 0.15, cx + Math.cos(ca) * 0.06, 0.39, cz + Math.sin(ca) * 0.06, 0, -ca, 0]);
      }
    });
    interior.add(makeMergedBoxes(chairSpecs, mats.matWalnut));

    // Cultural Art Gallery Zone: 3 Wooden Easels with Colorful Canvases + Terracotta Poufs (Slide 28!)
    const easelSpecs = [];
    const canvasColors = ['#E66122', '#FABD09', '#574A82'];
    [0.25, 0.62, 0.98].forEach((ez, idx) => {
      easelSpecs.push([0.03, 0.68, 0.03, 0.22, 0.42, ez - 1.1, 0, 0, 0.12]);
      easelSpecs.push([0.03, 0.68, 0.03, 0.36, 0.42, ez - 1.1, 0, 0, -0.14]);
      const artMat = new THREE.MeshStandardMaterial({ color: canvasColors[idx], roughness: 0.5 });
      const canvasBoard = makeBox(0.03, 0.32, 0.26, artMat, 0.2, 0.52, ez - 1.1);
      interior.add(canvasBoard);
    });
    interior.add(makeMergedBoxes(easelSpecs, mats.matWalnut));

    // Terracotta gallery poufs + 1:50 scale visitor
    const pouf1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), mats.matTerracotta);
    pouf1.scale.set(1, 0.58, 1);
    pouf1.position.set(0.35, 0.16, 0.38);
    const pouf2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), mats.matOchre);
    pouf2.scale.set(1, 0.55, 1);
    pouf2.position.set(0.55, 0.15, 0.62);
    interior.add(pouf1, pouf2, makeScaleFigure(mats, -0.88, 0.09, 0.22));

    // Warm Cultural Café Interior Light
    const cafeLight = new THREE.PointLight('#FFD184', 1.35, 4.8, 1.7);
    cafeLight.position.set(-0.55, 1.3, 0.1);
    interior.add(cafeLight);
    interiorLights.push(cafeLight);

    // WALLS — Historic Buñol Limestone Wall + Moss Arch Niches + 3 Shelved Timber Arches!
    walls.add(makeBox(3.55, 1.78, 0.22, mats.matStone, -0.4, 0.98, -1.48));
    walls.add(makeBox(0.2, 1.78, 3.05, mats.matWhiteWall, -2.1, 0.98, 0));
    // Green-framed Mediterranean windows on left facade (Slide 26 & 30!)
    walls.add(makeBox(0.24, 0.46, 0.72, mats.matMoss, -2.1, 1.24, 0.58));
    walls.add(makeBox(0.26, 0.38, 0.64, mats.matGlass, -2.1, 1.24, 0.58));

    // 2 Arched Vertical Moss Gardens recessed into limestone wall (Slide 28 & 29!)
    [-0.95, 0.28].forEach((mx) => {
      const stoneArch = makeArchMesh(0.86, 1.32, 0.13, 0.08, mats.matTravertine);
      stoneArch.position.set(mx, 0.09, -1.35);
      const mossFill = makeBox(0.64, 1.18, 0.05, mats.matMoss, mx, 0.68, -1.37);
      walls.add(stoneArch, mossFill);
    });

    // 3 Signature Double Timber Arches with Glass Display Shelves & Jars (Slide 25 & 26!)
    const shelfSpecs = [];
    const jarSpecs = [];
    for (let a = 0; a < 3; a++) {
      const az = -0.96 + a * 0.96;
      const arch = makeArchMesh(0.92, 1.62, 0.13, 0.24, mats.matWalnut);
      arch.position.set(0.88, 0.09, az);
      arch.rotation.y = Math.PI / 2;
      walls.add(arch);

      // Add glass shelves & glowing jars inside middle/front arch piers
      if (a < 2) {
        const midZ = az + 0.48;
        for (let sh = 0; sh < 3; sh++) {
          const sy = 0.48 + sh * 0.28;
          shelfSpecs.push([0.18, 0.018, 0.34, 0.88, sy, midZ]);
          jarSpecs.push([0.045, 0.09, 0.045, 0.88, sy + 0.055, midZ - 0.08]);
          jarSpecs.push([0.045, 0.09, 0.045, 0.88, sy + 0.055, midZ + 0.08]);
        }
      }
    }
    walls.add(makeMergedBoxes(shelfSpecs, mats.matGlass));
    walls.add(makeMergedBoxes(jarSpecs, mats.matOchre));

    // ROOF — White Mediterranean Parapet + Curved Glass Conservatory + Courtyard Pergola
    roof.add(makeRoundedBox(3.15, 0.18, 3.12, 0.02, mats.matWhiteWall, -0.6, 1.94, 0));
    // Parapet rim
    roof.add(
      makeMergedBoxes(
        [
          [3.18, 0.12, 0.08, -0.6, 2.08, 1.52],
          [3.18, 0.12, 0.08, -0.6, 2.08, -1.52],
          [0.08, 0.12, 3.12, -2.15, 2.08, 0],
        ],
        mats.matWhiteWall
      )
    );
    // Curved Rooftop Glass Greenhouse Conservatory (Slide 30!)
    const domeGeo = new THREE.CylinderGeometry(0.66, 0.66, 1.92, 24, 1, false, 0, Math.PI);
    domeGeo.rotateZ(Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, mats.matGlass);
    dome.position.set(-0.58, 2.02, -0.12);
    roof.add(dome);
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.675, 0.024, 8, 24, Math.PI), mats.matMoss);
      rib.position.set(-1.5 + r * 0.37, 2.02, -0.12);
      rib.rotation.y = Math.PI / 2;
      roof.add(rib);
    }
    // Exterior Pergola over Reflecting Pool
    const poolPergola = [];
    for (let p = 0; p < 8; p++) {
      poolPergola.push([1.18, 0.055, 0.055, 1.55, 1.78, -1.22 + p * 0.36]);
    }
    poolPergola.push([0.07, 1.7, 0.07, 2.08, 0.94, -1.22]);
    poolPergola.push([0.07, 1.7, 0.07, 2.08, 0.94, 1.3]);
    poolPergola.push([0.07, 0.07, 2.65, 2.08, 1.74, 0.04]);
    roof.add(makeMergedBoxes(poolPergola, mats.matWalnut));
  } else if (disciplineId === 'branding') {
    /* ----------------------------------------------------------------------
       03 · BRANDING: Showroom & Tótem RV — Electro Industrial
       ---------------------------------------------------------------------- */
    base.add(makeRoundedBox(4.15, 0.1, 3.15, 0.02, mats.matDeep, 0, 0.05, 0));
    base.add(makeRoundedBox(2.85, 0.05, 2.15, 0.02, mats.matTravertine, -0.45, 0.12, 0.1));

    // INTERIOR — 3 Pantone Swatch Monoliths (Slide 37) + Logotype Grid (Slide 38) + Merch Table (Slide 39)
    const swatches = [
      { hex: '#FABD09', h: 1.05, x: -1.38 },
      { hex: '#14111F', h: 1.22, x: -0.82 },
      { hex: '#E66122', h: 1.12, x: -0.26 },
    ];
    swatches.forEach(({ hex, h, x }) => {
      const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.15 });
      interior.add(makeRoundedBox(0.42, h, 0.14, 0.04, m, x, 0.14 + h / 2, -0.62));
      interior.add(makeBox(0.46, 0.05, 0.2, mats.matBrass, x, 0.16, -0.62));
    });

    // Merchandising Display Table + Branded Bags + Tumbler + Cards
    interior.add(makeRoundedBox(1.45, 0.38, 0.62, 0.02, mats.matWalnut, -0.78, 0.32, 0.68));
    interior.add(makeBox(1.48, 0.04, 0.65, mats.matTravertine, -0.78, 0.53, 0.68));
    // Branded shopping bags with handles
    interior.add(makeRoundedBox(0.32, 0.42, 0.18, 0.015, mats.matWhiteWall, -1.18, 0.76, 0.66));
    interior.add(makeBox(0.14, 0.18, 0.19, mats.matGlow, -1.18, 0.75, 0.66));
    const bagHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.01, 6, 14, Math.PI), mats.matDarkSteel);
    bagHandle.position.set(-1.18, 0.97, 0.66);
    interior.add(bagHandle);

    // Metallic tumbler + business card stack
    const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.24, 14), mats.matBrass);
    tumbler.position.set(-0.72, 0.67, 0.68);
    interior.add(tumbler);
    interior.add(makeBox(0.24, 0.04, 0.15, mats.matWhiteWall, -0.35, 0.57, 0.72));
    interior.add(makeScaleFigure(mats, 0.28, 0.14, 0.72));

    const brandSpot = new THREE.PointLight('#FFD468', 1.45, 4.8, 1.6);
    brandSpot.position.set(0.3, 1.55, 0.3);
    interior.add(brandSpot);
    interiorLights.push(brandSpot);

    // WALLS — Curved WAMBRA "D" Backdrop + Timber Acoustic Slats + Tall Pylon Signpost
    const dShape = new THREE.Shape();
    dShape.moveTo(-1.35, -0.95);
    dShape.lineTo(0.25, -0.95);
    dShape.absarc(0.25, 0, 0.95, -Math.PI / 2, Math.PI / 2, false);
    dShape.lineTo(-1.35, 0.95);
    dShape.closePath();
    const dWallGeo = new THREE.ExtrudeGeometry(dShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      curveSegments: 32,
    });
    const dWall = new THREE.Mesh(dWallGeo, mats.matPurple);
    dWall.position.set(-0.55, 1.05, -1.18);
    dWall.castShadow = true;
    walls.add(dWall);

    // Vertical acoustic wood slats along left backdrop
    const slatSpecs = [];
    for (let s = 0; s < 10; s++) {
      slatSpecs.push([0.04, 1.72, 0.05, -1.86 + s * 0.11, 0.98, -0.96]);
    }
    walls.add(makeMergedBoxes(slatSpecs, mats.matOak));

    // Heavy steel street totem pylon + pedestal (Slide 36!)
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.58, 18), mats.matDarkSteel);
    pylon.position.set(1.32, 0.88, 0.18);
    pylon.castShadow = true;
    walls.add(pylon, makeRoundedBox(0.56, 0.12, 0.56, 0.02, mats.matBrass, 1.32, 0.14, 0.18));

    // ROOF / CROWN — Backlit Circular RV Electro Industrial Totem Sign + Gallery Track Ring
    const signGroup = new THREE.Group();
    const signRim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.2, 36), mats.matDarkSteel);
    signRim.rotation.x = Math.PI / 2;
    const signFace = new THREE.Mesh(new THREE.CylinderGeometry(0.59, 0.59, 0.22, 36), mats.matTravertine);
    signFace.rotation.x = Math.PI / 2;
    const signHalo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 10, 36), mats.matGlow);
    signGroup.add(signRim, signFace, signHalo);

    // 3D Extruded "R + Lightning + V" Emblem mounted on both front & back of the circular totem!
    const bolt = new THREE.Shape();
    bolt.moveTo(-0.04, 0.3);
    bolt.lineTo(0.14, 0.03);
    bolt.lineTo(0.01, 0.03);
    bolt.lineTo(0.1, -0.3);
    bolt.lineTo(-0.14, -0.01);
    bolt.lineTo(0.0, -0.01);
    bolt.closePath();
    const boltGeo = new THREE.ExtrudeGeometry(bolt, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012 });
    boltGeo.center();
    const boltMesh = new THREE.Mesh(boltGeo, mats.matGlowOrange);
    // Stylized R & V bars flanking the lightning bolt
    const rvBars = makeMergedBoxes(
      [
        [0.07, 0.44, 0.27, -0.26, 0.0, 0],
        [0.16, 0.07, 0.27, -0.2, 0.18, 0],
        [0.07, 0.44, 0.27, 0.22, 0.02, 0, 0, 0, 0.24],
        [0.07, 0.44, 0.27, 0.34, 0.02, 0, 0, 0, -0.24],
      ],
      mats.matDarkSteel
    );
    signGroup.add(boltMesh, rvBars);
    signGroup.position.set(1.32, 1.88, 0.18);
    signGroup.rotation.y = -0.32;
    roof.add(signGroup);

    // Suspended showroom lighting rig over stage
    const rig = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.028, 10, 44), mats.matBrass);
    rig.rotation.x = Math.PI / 2;
    rig.position.set(-0.65, 2.18, -0.1);
    roof.add(rig);
  } else {
    /* ----------------------------------------------------------------------
       04 · VISUALIZACIÓN 3D: Pabellón Axonométrico & Heliodón WAMBRA
       ---------------------------------------------------------------------- */
    base.add(makeRoundedBox(4.25, 0.09, 3.25, 0.02, mats.matTravertine, 0, 0.045, 0));
    const mirrorPool = makeBox(1.85, 0.06, 1.35, mats.matWater, 0.95, 0.08, 0.68);
    mirrorPool.userData.isWater = true;
    base.add(mirrorPool);

    // INTERIOR — Cascading Isometric Ochre Cube Pyramid + Walnut Cantilever Terraces + Scale Figures
    const pyrSpecs = [
      [-1.15, 0.32, 0.65],
      [-0.6, 0.32, 0.65],
      [-0.05, 0.32, 0.65],
      [-1.15, 0.32, 0.1],
      [-0.6, 0.32, 0.1],
      [-0.88, 0.8, 0.36],
      [-0.33, 0.8, 0.36],
      [-0.6, 1.28, 0.1],
    ];
    pyrSpecs.forEach(([x, y, z], i) => {
      interior.add(
        makeRoundedBox(0.5, 0.46, 0.5, 0.02, i % 2 === 0 ? mats.matOchre : mats.matOchreDark, x, y, z)
      );
    });
    interior.add(makeRoundedBox(1.55, 0.08, 0.72, 0.015, mats.matWalnut, 0.45, 0.96, -0.25));
    interior.add(makeScaleFigure(mats, 0.85, 0.09, -0.25));
    interior.add(makeScaleFigure(mats, 0.35, 1.0, -0.22));

    const coreGlow = new THREE.PointLight('#FFE082', 1.4, 4.5, 1.6);
    coreGlow.position.set(0.1, 1.25, 0.15);
    interior.add(coreGlow);
    interiorLights.push(coreGlow);

    // WALLS — Twin WAMBRA Purple Vault Bridges + Pitted Concrete D-Monolith + Cantilevered L-Blocks
    const vault1 = makeArchMesh(2.35, 1.72, 0.28, 0.44, mats.matPurple);
    vault1.position.set(-0.25, 0.09, -0.78);
    const vault2 = makeArchMesh(1.65, 1.32, 0.22, 0.38, mats.matDeep);
    vault2.position.set(0.88, 0.09, -0.35);
    vault2.rotation.y = Math.PI / 2;
    walls.add(vault1, vault2);

    const lA = makeLBlockMesh(0.88, 0.72, mats.matOchre);
    lA.position.set(-1.48, 1.05, -0.52);
    lA.rotation.y = 0.42;
    const lB = makeLBlockMesh(0.76, 0.66, mats.matConcrete);
    lB.position.set(1.45, 0.85, -0.82);
    lB.rotation.y = -0.55;
    walls.add(lA, lB);

    // ROOF — Calibrated Brass Heliodon Dome Rings + Crown Glowing WAMBRA L-Block
    const crownL = makeLBlockMesh(0.68, 0.62, mats.matGlow);
    crownL.position.set(-0.25, 2.18, -0.78);
    crownL.rotation.set(0.22, 0.78, 0);

    const ringAzimuth = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.022, 10, 56), mats.matBrass);
    ringAzimuth.rotation.x = Math.PI / 2;
    ringAzimuth.position.set(0, 1.98, -0.1);

    const ringMeridian = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.018, 10, 48, Math.PI),
      mats.matBrass
    );
    ringMeridian.position.set(0, 1.98, -0.1);
    roof.add(crownL, ringAzimuth, ringMeridian);
  }

  // Attach crisp CAD blueprint edge-lines (zero cost while hidden!)
  const blueprintLines = [];
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry && !obj.isLineSegments) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 28);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: '#F6DC8B', transparent: true, opacity: 0.92 })
      );
      line.visible = false;
      obj.add(line);
      blueprintLines.push(line);
    }
  });

  return {
    root,
    layers: { base, interior, walls, roof },
    blueprintLines,
    interiorLights,
  };
}

/* ==========================================================================
   MAIN COMPONENT
   ========================================================================== */

export default function WambraMaqueta3D({ discipline, paused }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [exploded, setExploded] = useState(false);
  const [blueprint, setBlueprint] = useState(false);
  const [sunIdx, setSunIdx] = useState(1);
  const [activeView, setActiveView] = useState('iso');
  const [hasDragged, setHasDragged] = useState(false);

  const stateRef = useRef({
    exploded: false,
    blueprint: false,
    sunIdx: 1,
    paused: false,
    autoRotate: true,
    targetYaw: -0.62,
    targetPitch: 0.44,
    yaw: -0.62,
    pitch: 0.44,
    targetZoom: 0,
    zoom: 0,
    explodeAmt: 0,
    sunArcAngle: 0.15,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const sceneRefs = useRef(null);

  useEffect(() => {
    stateRef.current.exploded = exploded;
  }, [exploded]);

  useEffect(() => {
    stateRef.current.blueprint = blueprint;
  }, [blueprint]);

  useEffect(() => {
    stateRef.current.sunIdx = sunIdx;
  }, [sunIdx]);

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  // Mount dedicated studio-lit Three.js renderer with PMREM RoomEnvironment
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    // Real studio reflections (makes brass, glass, water & wood come alive!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.52;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight('#FFF9F2', '#4D3F78', 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF8EB', 2.45);
    sunLight.position.set(3.8, 9.8, 5.6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 26;
    const d = 5.4;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#C7C3ED', 0.65);
    fillLight.position.set(-6, 3.5, -5);
    scene.add(fillLight);

    const mats = createMaquetaMaterials();
    Object.values(mats).forEach((m) => {
      if (m && m.isMaterial) {
        m.userData.origTransparent = Boolean(m.transparent);
        m.userData.origOpacity = m.opacity ?? 1;
        m.userData.origDepthWrite = m.depthWrite ?? true;
      }
    });

    // Soft ambient-occlusion contact shadow apron under turntable
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 5.8),
      new THREE.MeshBasicMaterial({
        map: mats.shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.37;
    scene.add(shadowPlane);

    // Visible Architectural Heliodon Sky Arc + Glowing Sun Orb
    const heliodonGroup = new THREE.Group();
    const skyArc = new THREE.Mesh(
      new THREE.TorusGeometry(3.55, 0.012, 8, 64, Math.PI * 0.86),
      new THREE.MeshBasicMaterial({ color: '#F1CF74', transparent: true, opacity: 0.35 })
    );
    skyArc.rotation.z = Math.PI * 0.07;
    skyArc.position.y = 0.35;
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#FFE494' })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#FFB84D', transparent: true, opacity: 0.28 })
    );
    sunOrb.add(sunHalo);
    heliodonGroup.add(skyArc, sunOrb);
    heliodonGroup.rotation.y = -0.35;
    scene.add(heliodonGroup);

    const turntable = new THREE.Group();
    scene.add(turntable);

    sceneRefs.current = {
      scene,
      camera,
      renderer,
      envTex,
      sunLight,
      sunOrb,
      turntable,
      mats,
      currentModel: null,
    };

    const resize = () => {
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId;
    let clockTime = 0;
    const targetSunPos = new THREE.Vector3();
    const targetSunCol = new THREE.Color();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = stateRef.current;
      clockTime += 0.016;

      if (!st.dragging && !st.paused && st.autoRotate) {
        st.targetYaw += 0.0036;
      }

      st.yaw += (st.targetYaw - st.yaw) * 0.1;
      st.pitch += (st.targetPitch - st.pitch) * 0.1;
      st.zoom += (st.targetZoom - st.zoom) * 0.12;

      const targetExplode = st.exploded ? 1 : 0;
      st.explodeAmt += (targetExplode - st.explodeAmt) * 0.1;

      // Orbit camera with zoom & automatic pull-back on exploded strata
      const radius = Math.max(5.8, Math.min(13.8, 10.1 + st.zoom + st.explodeAmt * 1.65));
      const clampedPitch = Math.max(0.12, Math.min(1.38, st.pitch));
      camera.position.x = Math.sin(st.yaw) * Math.cos(clampedPitch) * radius;
      camera.position.y = 0.92 + Math.sin(clampedPitch) * radius;
      camera.position.z = Math.cos(st.yaw) * Math.cos(clampedPitch) * radius;
      camera.lookAt(0, 0.88 + st.explodeAmt * 0.35, 0);

      // Smooth Sun Preset + Heliodon Orb position along sky arc
      const preset = SUN_PRESETS[st.sunIdx] || SUN_PRESETS[1];
      targetSunPos.set(...preset.pos);
      sunLight.position.lerp(targetSunPos, 0.08);
      targetSunCol.set(preset.color);
      sunLight.color.lerp(targetSunCol, 0.08);
      sunLight.intensity += (preset.intensity - sunLight.intensity) * 0.08;

      st.sunArcAngle += (preset.arcAngle - st.sunArcAngle) * 0.09;
      const theta = Math.PI * 0.5 - st.sunArcAngle;
      sunOrb.position.set(
        Math.cos(theta) * 3.55,
        0.35 + Math.sin(theta) * 3.55,
        0
      );
      sunOrb.material.color.copy(sunLight.color);

      // Subtle animated water ripples
      if (!st.paused && mats.matWater.bumpMap) {
        mats.matWater.bumpMap.offset.x = Math.sin(clockTime * 0.6) * 0.08;
        mats.matWater.bumpMap.offset.y = clockTime * 0.03;
      }

      const cur = sceneRefs.current?.currentModel;
      if (cur) {
        cur.layers.base.position.y = -0.26 * st.explodeAmt;
        cur.layers.interior.position.y = 0.44 * st.explodeAmt;
        cur.layers.walls.position.y = 1.12 * st.explodeAmt;
        cur.layers.roof.position.y = 1.98 * st.explodeAmt;

        cur.interiorLights.forEach((l) => {
          l.intensity += (preset.interiorBoost - l.intensity) * 0.08;
        });

        if (st.prevBlueprint !== st.blueprint || cur.appliedBlueprint !== st.blueprint) {
          st.prevBlueprint = st.blueprint;
          cur.appliedBlueprint = st.blueprint;
          Object.values(mats).forEach((m) => {
            if (m && m.isMaterial) {
              m.transparent = st.blueprint ? true : m.userData.origTransparent;
              m.opacity = st.blueprint ? 0.13 : m.userData.origOpacity;
              m.depthWrite = st.blueprint ? false : m.userData.origDepthWrite;
              m.needsUpdate = true;
            }
          });
          cur.blueprintLines.forEach((line) => {
            line.visible = st.blueprint;
          });
        }
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      envTex.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Swap detailed architectural maqueta cleanly on discipline change
  const modelKey = discipline.maquetaModel || discipline.id;
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    if (refs.currentModel) {
      refs.turntable.remove(refs.currentModel.root);
    }

    const built = buildArchitecturalMaqueta(modelKey, refs.mats);
    built.root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.userData.origTransparent = obj.material.transparent;
        obj.userData.origOpacity = obj.material.opacity;
      }
    });
    refs.turntable.add(built.root);
    refs.currentModel = built;

    stateRef.current.targetYaw += 0.48;
  }, [modelKey]);

  // Drag-to-orbit handlers
  const onPointerDown = (e) => {
    e.stopPropagation();
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    setHasDragged(true);
    setActiveView('custom');
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.targetYaw -= dx * 0.0095;
    stateRef.current.targetPitch = Math.max(
      0.12,
      Math.min(1.38, stateRef.current.targetPitch + dy * 0.0075)
    );
  };

  const onPointerUp = (e) => {
    stateRef.current.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const applyCameraPreset = (view) => {
    setActiveView(view.id);
    stateRef.current.autoRotate = view.id === 'iso';
    stateRef.current.targetYaw = view.yaw;
    stateRef.current.targetPitch = view.pitch;
    stateRef.current.targetZoom = view.zoom;
  };

  const adjustZoom = (delta) => {
    setActiveView('custom');
    stateRef.current.targetZoom = Math.max(-3.6, Math.min(2.8, stateRef.current.targetZoom + delta));
  };

  const resetView = () => {
    setActiveView('iso');
    stateRef.current.autoRotate = true;
    stateRef.current.targetYaw = -0.62;
    stateRef.current.targetPitch = 0.44;
    stateRef.current.targetZoom = 0;
    setExploded(false);
    setBlueprint(false);
    setSunIdx(1);
  };

  const currentSun = SUN_PRESETS[sunIdx];
  const SunIcon = currentSun.icon;

  return (
    <div className="maqueta-stage-shell">
      <div className="lab-frame-corner tl" />
      <div className="lab-frame-corner tr" />
      <div className="lab-frame-corner bl" />
      <div className="lab-frame-corner br" />

      {/* Top HUD: Scale indicator + Camera View Presets + Zoom/Reset */}
      <div className="maqueta-top-bar">
        <div className="lab-frame-header">
          <span className="lab-live-dot" />
          <span>MAQUETA 1:50 · {discipline.number}</span>
        </div>

        <div className="maqueta-view-pills" role="group" aria-label="Ángulos de cámara">
          {CAMERA_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`maqueta-mini-pill ${activeView === v.id ? 'is-active' : ''}`}
              onClick={() => applyCameraPreset(v)}
              data-cursor={v.label}
            >
              {v.id === 'interior' && <Eye size={11} />}
              <span>{v.label}</span>
            </button>
          ))}
        </div>

        <div className="maqueta-top-right">
          <button
            type="button"
            className="maqueta-reset-btn"
            onClick={() => adjustZoom(-1.2)}
            title="Acercar maqueta"
            aria-label="Acercar maqueta"
            data-cursor="ACERCAR"
          >
            <Maximize2 size={13} />
          </button>
          <button
            type="button"
            className="maqueta-reset-btn"
            onClick={() => adjustZoom(1.2)}
            title="Alejar maqueta"
            aria-label="Alejar maqueta"
            data-cursor="ALEJAR"
          >
            <Minimize2 size={13} />
          </button>
          <button
            type="button"
            className="maqueta-reset-btn"
            onClick={resetView}
            title="Restablecer vista de maqueta"
            aria-label="Restablecer vista de maqueta"
            data-cursor="RESET"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Dedicated Studio-Lit 3D Architectural Scale Model Canvas */}
      <div
        ref={containerRef}
        className="maqueta-canvas-wrap"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        data-cursor="ROTAR 360°"
      >
        <canvas ref={canvasRef} className="maqueta-canvas" />

        <span className={`maqueta-floating-drag ${hasDragged ? 'is-subtle' : ''}`}>
          <Compass size={12} /> ARRASTRA 360°
        </span>

        {exploded && (
          <div className="maqueta-layers-legend" aria-hidden="true">
            <span>04 CUBIERTA</span>
            <span>03 MUROS</span>
            <span>02 INTERIOR</span>
            <span>01 LOSA</span>
          </div>
        )}
      </div>

      {/* Bottom Interactive Architectural Controls Dock */}
      <div className="maqueta-controls-dock">
        <div className="maqueta-model-meta">
          <span className="lab-formation-label">MAQUETA ARQUITECTÓNICA ACTIVA</span>
          <strong className="lab-formation-name">{discipline.title}</strong>
        </div>

        <div className="maqueta-btn-row" role="group" aria-label="Controles de maqueta 3D">
          <button
            type="button"
            className={`maqueta-ctrl-btn ${exploded ? 'is-active' : ''}`}
            onClick={() => setExploded((v) => !v)}
            data-cursor="CAPAS"
          >
            <Layers size={14} />
            <span>{exploded ? 'UNIR CAPAS' : 'EXPLOTAR CAPAS'}</span>
          </button>

          <button
            type="button"
            className="maqueta-ctrl-btn"
            onClick={() => setSunIdx((i) => (i + 1) % SUN_PRESETS.length)}
            data-cursor="HELIODÓN"
          >
            <SunIcon size={14} />
            <span>SOL: {currentSun.label}</span>
          </button>

          <button
            type="button"
            className={`maqueta-ctrl-btn ${blueprint ? 'is-active' : ''}`}
            onClick={() => setBlueprint((v) => !v)}
            data-cursor="PLANO"
          >
            <Grid3X3 size={14} />
            <span>PLANO CAD</span>
          </button>
        </div>
      </div>
    </div>
  );
}
