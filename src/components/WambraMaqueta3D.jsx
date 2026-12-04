import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  Grid3X3,
  Layers,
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
    pos: [-7, 5.5, 5],
    color: '#FFE5C4',
    intensity: 1.75,
    hemiSky: '#F3EEFF',
    hemiGround: '#5A4D82',
  },
  {
    id: 'noon',
    label: 'MEDIODÍA',
    icon: Sun,
    pos: [5.5, 10.5, 6.5],
    color: '#FFF6E3',
    intensity: 2.15,
    hemiSky: '#FFFFFF',
    hemiGround: '#6B5F95',
  },
  {
    id: 'sunset',
    label: 'ATARDECER',
    icon: Sunset,
    pos: [8.5, 3.2, -3.5],
    color: '#FFB46E',
    intensity: 2.35,
    hemiSky: '#E9C6FF',
    hemiGround: '#342352',
  },
];

/**
 * Shared architectural model materials in WAMBRA's exact palette
 */
function createMaquetaMaterials() {
  const matPlinth = new THREE.MeshStandardMaterial({
    color: '#8E84A2',
    roughness: 0.88,
    metalness: 0.04,
  });
  const matConcrete = new THREE.MeshStandardMaterial({
    color: '#B8B0CF',
    roughness: 0.82,
    metalness: 0.05,
  });
  const matWhiteWall = new THREE.MeshStandardMaterial({
    color: '#F4F1FA',
    roughness: 0.72,
    metalness: 0.03,
  });
  const matOchre = new THREE.MeshStandardMaterial({
    color: '#ECCA75',
    roughness: 0.65,
    metalness: 0.08,
  });
  const matOchreDark = new THREE.MeshStandardMaterial({
    color: '#C78A38',
    roughness: 0.68,
    metalness: 0.08,
  });
  const matWood = new THREE.MeshStandardMaterial({
    color: '#A96D3B',
    roughness: 0.62,
    metalness: 0.06,
  });
  const matPurple = new THREE.MeshStandardMaterial({
    color: '#574A82',
    roughness: 0.74,
    metalness: 0.08,
  });
  const matDeep = new THREE.MeshStandardMaterial({
    color: '#2E214A',
    roughness: 0.7,
    metalness: 0.12,
  });
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: '#D8F1FF',
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.62,
    transparent: true,
    opacity: 0.55,
  });
  const matWater = new THREE.MeshStandardMaterial({
    color: '#5B9AB8',
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.84,
  });
  const matMoss = new THREE.MeshStandardMaterial({
    color: '#5C8A58',
    roughness: 0.92,
    metalness: 0.02,
  });
  const matGlow = new THREE.MeshStandardMaterial({
    color: '#FFE082',
    emissive: '#F5B82E',
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  return {
    matPlinth,
    matConcrete,
    matWhiteWall,
    matOchre,
    matOchreDark,
    matWood,
    matPurple,
    matDeep,
    matGlass,
    matWater,
    matMoss,
    matGlow,
  };
}

function makeBox(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makeArchMesh(width, height, thickness, depth, mat) {
  const outerR = width / 2;
  const innerR = Math.max(0.08, outerR - thickness);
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
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 24,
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
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds 4 layered architectural maquetas:
 * Each returns { root, layers: { base, interior, walls, roof } }
 * so the user can explode them cleanly into architectural strata!
 */
function buildArchitecturalMaqueta(disciplineId, mats) {
  const root = new THREE.Group();
  const base = new THREE.Group();
  const interior = new THREE.Group();
  const walls = new THREE.Group();
  const roof = new THREE.Group();

  root.add(base, interior, walls, roof);

  // Common architectural scale-model plinth (ESCALA 1:50)
  const plinth = makeBox(4.8, 0.28, 3.8, mats.matPlinth, 0, -0.14, 0);
  const plinthTrim = makeBox(4.92, 0.06, 3.92, mats.matDeep, 0, -0.28, 0);
  const grid = new THREE.GridHelper(4.6, 12, '#ECCA75', '#6B5F95');
  grid.position.y = 0.008;
  grid.material.opacity = 0.28;
  grid.material.transparent = true;
  base.add(plinth, plinthTrim, grid);

  if (disciplineId === 'interiorismo') {
    // 01: HOGAR — Cantilevered contemporary house + monolithic wood island + spiral stair
    base.add(makeBox(4.2, 0.08, 3.2, mats.matConcrete, 0, 0.04, 0));
    // Garden strip
    base.add(makeBox(0.95, 0.09, 2.9, mats.matMoss, 1.55, 0.045, 0));

    // Interior: monolithic walnut kitchen island + stools + living sofa + spiral stair
    interior.add(makeBox(1.55, 0.44, 0.56, mats.matWood, -0.75, 0.3, 0.45));
    interior.add(makeBox(1.58, 0.05, 0.58, mats.matOchre, -0.75, 0.54, 0.45));
    for (let i = 0; i < 3; i++) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.32, 14), mats.matOchreDark);
      stool.position.set(-1.15 + i * 0.4, 0.24, 0.96);
      stool.castShadow = true;
      interior.add(stool);
    }
    // Tall bookcase wall in back
    interior.add(makeBox(1.8, 1.45, 0.26, mats.matWood, -0.85, 0.8, -1.12));
    // Sculptural spiral staircase (Casa Refugio tribute)
    for (let s = 0; s < 11; s++) {
      const a = s * 0.44;
      const step = makeBox(0.56, 0.055, 0.2, mats.matWood);
      step.position.set(0.62 + Math.cos(a) * 0.36, 0.14 + s * 0.13, -0.42 + Math.sin(a) * 0.36);
      step.rotation.y = -a;
      interior.add(step);
    }
    const stairCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.65, 16), mats.matOchreDark);
    stairCore.position.set(0.62, 0.9, -0.42);
    interior.add(stairCore);

    // Walls: rear concrete wall, side timber slat screen, panoramic glass facade
    walls.add(makeBox(3.5, 1.72, 0.16, mats.matWhiteWall, -0.25, 0.94, -1.36));
    walls.add(makeBox(0.16, 1.72, 2.75, mats.matWhiteWall, -1.94, 0.94, 0));
    // Warm timber louver screen
    for (let i = 0; i < 8; i++) {
      walls.add(makeBox(0.05, 1.68, 0.08, mats.matWood, 1.02, 0.92, -1.15 + i * 0.22));
    }
    // Mezzanine floor slab
    walls.add(makeBox(2.2, 0.12, 1.45, mats.matConcrete, -0.78, 1.48, -0.62));
    // Panoramic window glazing
    walls.add(makeBox(0.04, 1.56, 2.4, mats.matGlass, 1.08, 0.86, 0.1));

    // Roof: Dramatic cantilevered ochre architectural slab + skylight frame
    roof.add(makeBox(4.15, 0.22, 3.1, mats.matOchre, -0.05, 1.92, -0.05));
    roof.add(makeBox(1.5, 0.14, 1.05, mats.matPurple, -0.8, 2.08, -0.35));
    roof.add(makeBox(1.26, 0.06, 0.82, mats.matGlass, -0.8, 2.16, -0.35));
    // Pergola beams extending over garden
    for (let i = 0; i < 6; i++) {
      roof.add(makeBox(0.95, 0.08, 0.08, mats.matWood, 1.5, 1.88, -1.1 + i * 0.44));
    }
  } else if (disciplineId === 'comercial') {
    // 02: COMERCIAL — Cafetería y Casa Cultural (Buñol): 3 timber arches, stone wall, moss niches, rooftop glass conservatory
    base.add(makeBox(4.3, 0.08, 3.3, mats.matConcrete, 0, 0.04, 0));
    // Courtyard reflecting pool
    base.add(makeBox(1.15, 0.1, 2.7, mats.matWater, 1.48, 0.05, 0.1));

    // Interior: Café counter + 3 round social tables + art gallery easels
    interior.add(makeBox(1.5, 0.48, 0.48, mats.matWood, -1.05, 0.32, -0.88));
    interior.add(makeBox(1.52, 0.05, 0.5, mats.matOchre, -1.05, 0.58, -0.88));
    [[-0.95, 0.65], [-0.1, 0.82], [-0.15, -0.15]].forEach(([tx, tz]) => {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), mats.matOchre);
      top.position.set(tx, 0.42, tz);
      top.castShadow = true;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.36, 12), mats.matDeep);
      leg.position.set(tx, 0.22, tz);
      interior.add(top, leg);
    });
    // Vertical moss garden panels in stone wall niches
    interior.add(makeBox(0.72, 1.12, 0.1, mats.matMoss, -1.1, 0.68, -1.32));
    interior.add(makeBox(0.72, 1.12, 0.1, mats.matMoss, 0.08, 0.68, -1.32));

    // Walls: Historic stone back wall + signature 3 WAMBRA timber arches colonnade
    walls.add(makeBox(3.75, 1.65, 0.22, mats.matWhiteWall, -0.25, 0.9, -1.44));
    walls.add(makeBox(0.2, 1.65, 2.85, mats.matWhiteWall, -2.02, 0.9, 0));
    for (let a = 0; a < 3; a++) {
      const arch = makeArchMesh(0.92, 1.52, 0.14, 0.22, mats.matWood);
      arch.position.set(0.68, 0.08, -0.95 + a * 0.96);
      arch.rotation.y = Math.PI / 2;
      walls.add(arch);
    }

    // Roof: Mediterranean white slab + glass greenhouse conservatory + courtyard pergola
    roof.add(makeBox(2.85, 0.18, 3.0, mats.matWhiteWall, -0.65, 1.82, 0));
    // Curved rooftop glass greenhouse (exact slide_30 signature!)
    const domeGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.85, 20, 1, false, 0, Math.PI);
    domeGeo.rotateZ(Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, mats.matGlass);
    dome.position.set(-0.68, 1.92, -0.15);
    roof.add(dome);
    // Steel conservatory ribs
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.69, 0.025, 8, 20, Math.PI),
        mats.matMoss
      );
      rib.position.set(-1.55 + r * 0.44, 1.92, -0.15);
      rib.rotation.y = Math.PI / 2;
      roof.add(rib);
    }
    // Courtyard wooden pergola over pool
    for (let p = 0; p < 7; p++) {
      roof.add(makeBox(1.2, 0.07, 0.07, mats.matWood, 1.45, 1.72, -1.2 + p * 0.4));
    }
  } else if (disciplineId === 'branding') {
    // 03: BRANDING — Physical Brand Showroom + Circular Illuminated Totem (RV Electro Industrial)
    base.add(makeBox(4.0, 0.1, 3.0, mats.matDeep, 0, 0.05, 0));

    // Interior: Color swatch monoliths + packaging plinths
    const swatchColors = ['#FABD09', '#251A3D', '#E66122'];
    swatchColors.forEach((hex, idx) => {
      const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, metalness: 0.1 });
      interior.add(makeBox(0.42, 0.85 + idx * 0.16, 0.18, m, -1.15 + idx * 0.56, 0.5 + idx * 0.08, -0.55));
    });
    // Packaging bags / display cubes
    interior.add(makeBox(0.55, 0.65, 0.35, mats.matWhiteWall, -0.95, 0.42, 0.65));
    interior.add(makeBox(0.32, 0.48, 0.24, mats.matOchre, -0.32, 0.34, 0.72));

    // Walls: Curved D-wall display backdrop
    const dShape = new THREE.Shape();
    dShape.moveTo(-1.1, -1.0);
    dShape.lineTo(0.2, -1.0);
    dShape.absarc(0.2, 0, 1.0, -Math.PI / 2, Math.PI / 2, false);
    dShape.lineTo(-1.1, 1.0);
    dShape.closePath();
    const dWallGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, curveSegments: 32 });
    const dWall = new THREE.Mesh(dWallGeo, mats.matPurple);
    dWall.position.set(-0.35, 1.05, -1.05);
    dWall.castShadow = true;
    walls.add(dWall);

    // Circular illuminated street totem sign (slide_36 tribute!)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.45, 16), mats.matDeep);
    pole.position.set(1.28, 0.8, 0.25);
    walls.add(pole);

    // Roof / Crown: Glowing circular sign + floating 3D lightning prism monogram
    const signRim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 32), mats.matDeep);
    signRim.rotation.x = Math.PI / 2;
    signRim.position.set(1.28, 1.72, 0.25);
    const signFace = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.2, 32), mats.matGlow);
    signFace.rotation.x = Math.PI / 2;
    signFace.position.set(1.28, 1.72, 0.25);
    roof.add(signRim, signFace);

    // Bold 3D lightning bolt prism emblem floating above showroom
    const bolt = new THREE.Shape();
    bolt.moveTo(-0.1, 0.55);
    bolt.lineTo(0.26, 0.05);
    bolt.lineTo(0.02, 0.05);
    bolt.lineTo(0.18, -0.55);
    bolt.lineTo(-0.26, -0.02);
    bolt.lineTo(0.0, -0.02);
    bolt.closePath();
    const boltGeo = new THREE.ExtrudeGeometry(bolt, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02 });
    boltGeo.center();
    const boltMesh = new THREE.Mesh(boltGeo, mats.matGlow);
    boltMesh.position.set(-0.2, 2.25, 0.1);
    roof.add(boltMesh);
  } else {
    // 04: VISUALIZACIÓN 3D — WAMBRA Modular Axonometric Pavilion (L-blocks + Vault Arch + Isometric Stair)
    base.add(makeBox(4.1, 0.1, 3.1, mats.matConcrete, 0, 0.05, 0));

    // Interior: Stepped isometric cube pyramid core
    const stairCoords = [
      [-0.8, 0.32, 0.5],
      [-0.25, 0.32, 0.5],
      [0.3, 0.32, 0.5],
      [-0.52, 0.82, 0.05],
      [0.03, 0.82, 0.05],
      [-0.25, 1.32, -0.35],
    ];
    stairCoords.forEach(([x, y, z], i) => {
      interior.add(makeBox(0.5, 0.48, 0.5, i % 2 === 0 ? mats.matOchre : mats.matOchreDark, x, y, z));
    });

    // Walls: Signature WAMBRA Vault Bridge + Concrete L-blocks
    const vault = makeArchMesh(2.4, 1.65, 0.28, 0.52, mats.matPurple);
    vault.position.set(0.15, 0.1, -0.68);
    walls.add(vault);

    const l1 = makeLBlockMesh(0.85, 0.75, mats.matOchre);
    l1.position.set(-1.25, 0.82, -0.35);
    l1.rotation.y = 0.45;
    const l2 = makeLBlockMesh(0.75, 0.72, mats.matConcrete);
    l2.position.set(1.32, 0.72, 0.48);
    l2.rotation.y = -0.6;
    walls.add(l1, l2);

    // Roof: Floating crown L-block & light study ring
    const crownL = makeLBlockMesh(0.72, 0.68, mats.matGlow);
    crownL.position.set(0.15, 2.28, -0.65);
    crownL.rotation.set(0.25, 0.78, 0);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.025, 10, 48), mats.matOchre);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 2.08, -0.1);
    roof.add(crownL, halo);
  }

  // Attach crisp blueprint edge-line overlays (hidden until wireframe/blueprint mode is toggled)
  const blueprintLines = [];
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      const edges = new THREE.EdgesGeometry(obj.geometry, 24);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: '#F5DB8C', transparent: true, opacity: 0.92 })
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
  };
}

export default function WambraMaqueta3D({ discipline, paused }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const [exploded, setExploded] = useState(false);
  const [blueprint, setBlueprint] = useState(false);
  const [sunIdx, setSunIdx] = useState(1); // Mediodía default
  const [hasDragged, setHasDragged] = useState(false);

  const stateRef = useRef({
    exploded: false,
    blueprint: false,
    sunIdx: 1,
    paused: false,
    targetYaw: -0.58,
    targetPitch: 0.42,
    yaw: -0.58,
    pitch: 0.42,
    explodeAmt: 0,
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

  // Initialize dedicated Three.js maqueta renderer
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    camera.position.set(0, 3.2, 8.2);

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
    renderer.toneMappingExposure = 1.08;

    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#5A4D82', 1.05);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF6E3', 2.15);
    sunLight.position.set(5.5, 10.5, 6.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 26;
    const d = 5.5;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0006;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#C7C3ED', 0.72);
    fillLight.position.set(-6, 3, -5);
    scene.add(fillLight);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const mats = createMaquetaMaterials();

    sceneRefs.current = {
      scene,
      camera,
      renderer,
      hemiLight,
      sunLight,
      turntable,
      mats,
      currentModel: null,
    };

    const resize = () => {
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId;
    const targetSunPos = new THREE.Vector3();
    const targetSunCol = new THREE.Color();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = stateRef.current;

      // Gentle auto-turntable when not dragging and not paused
      if (!st.dragging && !st.paused) {
        st.targetYaw += 0.0042;
      }

      st.yaw += (st.targetYaw - st.yaw) * 0.1;
      st.pitch += (st.targetPitch - st.pitch) * 0.1;

      // Spherical orbit camera around maqueta center (gently pulls back when layers explode)
      const targetExplode = st.exploded ? 1 : 0;
      st.explodeAmt += (targetExplode - st.explodeAmt) * 0.1;

      const radius = 10.2 + st.explodeAmt * 1.65;
      const clampedPitch = Math.max(0.14, Math.min(1.18, st.pitch));
      camera.position.x = Math.sin(st.yaw) * Math.cos(clampedPitch) * radius;
      camera.position.y = 0.95 + Math.sin(clampedPitch) * radius;
      camera.position.z = Math.cos(st.yaw) * Math.cos(clampedPitch) * radius;
      camera.lookAt(0, 0.95 + st.explodeAmt * 0.35, 0);

      // Smooth Sun Preset transition
      const preset = SUN_PRESETS[st.sunIdx] || SUN_PRESETS[1];
      targetSunPos.set(...preset.pos);
      sunLight.position.lerp(targetSunPos, 0.08);
      targetSunCol.set(preset.color);
      sunLight.color.lerp(targetSunCol, 0.08);
      sunLight.intensity += (preset.intensity - sunLight.intensity) * 0.08;

      const cur = sceneRefs.current?.currentModel;
      if (cur) {
        cur.layers.base.position.y = -0.25 * st.explodeAmt;
        cur.layers.interior.position.y = 0.42 * st.explodeAmt;
        cur.layers.walls.position.y = 1.05 * st.explodeAmt;
        cur.layers.roof.position.y = 1.92 * st.explodeAmt;

        // Blueprint wireframe toggle
        cur.root.traverse((obj) => {
          if (obj.isMesh && obj.material && !obj.isLineSegments) {
            obj.material.transparent = st.blueprint ? true : obj.userData.origTransparent ?? false;
            obj.material.opacity = st.blueprint ? 0.16 : obj.userData.origOpacity ?? 1;
          }
        });
        cur.blueprintLines.forEach((line) => {
          line.visible = st.blueprint;
        });
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Swap architectural scale model cleanly when discipline changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    if (refs.currentModel) {
      refs.turntable.remove(refs.currentModel.root);
    }

    const built = buildArchitecturalMaqueta(discipline.id, refs.mats);
    built.root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        obj.userData.origTransparent = obj.material.transparent;
        obj.userData.origOpacity = obj.material.opacity;
      }
    });
    refs.turntable.add(built.root);
    refs.currentModel = built;

    // Give a lively welcoming quarter-turn spin on discipline switch
    stateRef.current.targetYaw += 0.55;
  }, [discipline.id]);

  // Pointer drag-to-orbit handlers
  const onPointerDown = (e) => {
    e.stopPropagation();
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    setHasDragged(true);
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
      0.14,
      Math.min(1.18, stateRef.current.targetPitch + dy * 0.0075)
    );
  };

  const onPointerUp = (e) => {
    stateRef.current.dragging = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const resetView = () => {
    stateRef.current.targetYaw = -0.58;
    stateRef.current.targetPitch = 0.42;
    setExploded(false);
    setBlueprint(false);
    setSunIdx(1);
  };

  const currentSun = SUN_PRESETS[sunIdx];
  const SunIcon = currentSun.icon;

  return (
    <div className="maqueta-stage-shell">
      {/* Architectural corner registration marks */}
      <div className="lab-frame-corner tl" />
      <div className="lab-frame-corner tr" />
      <div className="lab-frame-corner bl" />
      <div className="lab-frame-corner br" />

      {/* Top HUD inside Maqueta Viewport */}
      <div className="maqueta-top-bar">
        <div className="lab-frame-header">
          <span className="lab-live-dot" />
          <span>MAQUETA ESCALA 1:50 · {discipline.number}</span>
        </div>

        <div className="maqueta-top-right">
          <span className={`maqueta-drag-hint ${hasDragged ? 'is-subtle' : ''}`}>
            <Compass size={13} /> ARRASTRA 360°
          </span>
          <button
            type="button"
            className="maqueta-reset-btn"
            onClick={resetView}
            title="Restablecer vista de maqueta"
            aria-label="Restablecer vista de maqueta"
            data-cursor="RESET"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Dedicated Interactive 3D Architectural Scale Model Canvas */}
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
          <span className="lab-formation-label">MAQUETA ACTIVA</span>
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
            data-cursor="LUZ SOLAR"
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
