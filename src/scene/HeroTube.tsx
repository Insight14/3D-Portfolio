import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore, OVERLOAD_DURATION_MS, BREACH_TIMINGS } from '../store';
import { labAudio } from '../utils/labAudio';

export interface TubeTuning {
  waterAlpha: number;
  bubbleCount: number;
  bubbleSpeed: number;
  glassOpacity: number;
  bobAmplitude: number;
  innerLightIntensity: number;
  emissiveTint: number;
}

const DEFAULT_TUNE: TubeTuning = {
  waterAlpha: 0.11,
  bubbleCount: 250,
  bubbleSpeed: 1.0,
  glassOpacity: 0.11,
  bobAmplitude: 0.085,
  innerLightIntensity: 4.5,
  emissiveTint: 0.14,
};

const waterVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vLocalY;
  uniform float uHeight;

  void main() {
    vUv = uv;
    vLocalY = (position.y + uHeight * 0.5) / uHeight;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const waterFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uAlpha;
  uniform float uPulse; // 0..1 progress of psychic ripple, or -1 if inactive
  uniform float uAlarm; // 0..1 red alarm blend
  uniform float uOverload; // 0..1 sustained purple psychic overload
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uAlarmColor;
  uniform vec3 uPsychicColor;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vLocalY;

  void main() {
    float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 2.4);

    // Base vertical depth gradient
    vec3 col = mix(uDeepColor, uShallowColor, smoothstep(0.0, 1.0, vLocalY));

    // Subtle rising caustic bands
    float band1 = sin(vLocalY * 22.0 - uTime * 1.15 + vUv.x * 6.28318 * 2.0) * 0.5 + 0.5;
    float band2 = sin(vLocalY * 37.0 - uTime * 0.78 - vUv.x * 6.28318 * 3.0) * 0.5 + 0.5;
    float caustic = pow(band1 * band2, 2.2) * 0.35;
    col += uShallowColor * caustic;

    // Brighter meniscus rim near top & bottom
    float edgeGlow = smoothstep(0.88, 1.0, vLocalY) * 0.5 + smoothstep(0.14, 0.0, vLocalY) * 0.35;
    col += uShallowColor * edgeGlow * 0.45;

    // Fresnel edge highlight
    col += mix(uShallowColor, vec3(0.85, 0.98, 1.0), 0.3) * fresnel * 0.95;

    // Psychic shockwave ripple
    float rippleAlpha = 0.0;
    if (uPulse >= 0.0 && uPulse <= 1.0) {
      float ringDist = abs(vLocalY - uPulse);
      float ring = exp(-ringDist * ringDist * 140.0) * (1.0 - uPulse * 0.75);
      col += uPsychicColor * ring * 2.1;
      rippleAlpha = ring * 0.45;
    }

    // Sustained purple overload glow across the entire tube water column
    vec3 purpleDeep = vec3(0.28, 0.06, 0.56);
    vec3 purpleBright = vec3(0.76, 0.42, 1.0);
    col = mix(col, mix(purpleDeep, purpleBright, smoothstep(0.0, 1.0, vLocalY)) + purpleBright * fresnel * 0.9, uOverload * 0.94);

    // Alarm blend
    col = mix(col, mix(uAlarmColor * 0.55, uAlarmColor, vLocalY), uAlarm * 0.8);

    float alpha = clamp(uAlpha * (0.55 + fresnel * 1.65 + edgeGlow * 0.65) + rippleAlpha + uOverload * 0.22, 0.0, 0.9);
    gl_FragColor = vec4(col, alpha);
  }
`;

const bubbleVertexShader = /* glsl */ `
  attribute float aSeed;
  attribute float aSize;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aPhase;

  uniform float uTime;
  uniform float uHeight;
  uniform float uSpeedMul;
  uniform float uPixelRatio;
  uniform float uWobble;

  varying float vFade;
  varying float vSeed;

  void main() {
    vSeed = aSeed;
    float speed = (0.055 + aSeed * 0.12) * uSpeedMul;
    float yNorm = fract((aPhase + uTime * speed) / uHeight);
    float y = (yNorm - 0.5) * uHeight;

    float wobX = sin(uTime * (0.8 + aSeed * 1.1) + aSeed * 25.0) * uWobble;
    float wobZ = cos(uTime * (0.7 + aSeed * 0.9) + aSeed * 19.0) * uWobble;

    vec3 pos = vec3(
      cos(aAngle) * aRadius + wobX,
      y,
      sin(aAngle) * aRadius + wobZ
    );

    vFade = smoothstep(0.0, 0.09, yNorm) * smoothstep(1.0, 0.87, yNorm);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float dist = max(0.5, -mvPos.z);
    gl_PointSize = aSize * uPixelRatio * (180.0 / dist);
  }
`;

const bubbleFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vFade;
  varying float vSeed;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;

    float rim = smoothstep(0.32, 0.48, r) * (1.0 - smoothstep(0.47, 0.5, r));
    float fill = (1.0 - smoothstep(0.0, 0.48, r)) * 0.16;
    float spec = exp(-length(p - vec2(-0.16, -0.17)) * 12.0) * 0.9;

    float alpha = (rim * 0.8 + fill + spec) * vFade * (0.55 + vSeed * 0.45);
    vec3 col = uColor * (0.75 + rim * 0.6) + vec3(spec);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createBubbleGeometry(count: number, radiusMax: number, height: number, ventMode = false) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const phases = new Float32Array(count);

  // Deterministic pseudo-random helper for consistent aesthetics
  const rand = (i: number, salt: number) => {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };

  for (let i = 0; i < count; i++) {
    const s = rand(i, 1);
    seeds[i] = s;
    angles[i] = ventMode
      ? Math.floor(rand(i, 2) * 4) * (Math.PI * 0.5) + (rand(i, 3) - 0.5) * 0.25 + 0.785
      : rand(i, 2) * Math.PI * 2;
    radii[i] = ventMode
      ? radiusMax * (0.62 + rand(i, 4) * 0.14)
      : radiusMax * (0.28 + Math.sqrt(rand(i, 4)) * 0.66);
    sizes[i] = ventMode ? 0.08 + rand(i, 5) * 0.11 : 0.07 + rand(i, 5) * 0.19;
    phases[i] = rand(i, 6) * height;
    positions[i * 3] = 0;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = 0;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  return geo;
}

const crackVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const crackFragmentShader = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uProgress;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uTex, vUv);
    if (tex.a < 0.05 || uProgress <= 0.01) discard;

    // Reveal cracks outward from front center (works from all sides around the cylinder!)
    float distCenter = length(vec2(fract(vUv.x + 0.5) - 0.5, (vUv.y - 0.52) * 1.1));
    float radialProgress = 0.22 + uProgress * 0.95;
    float mask = smoothstep(radialProgress + 0.06, radialProgress - 0.08, distCenter);
    float shimmer = 0.88 + 0.12 * sin(uTime * 18.0 + vUv.y * 24.0);
    vec3 crackCol = mix(vec3(0.45, 0.85, 1.0), vec3(0.95, 0.98, 1.0), tex.r);
    gl_FragColor = vec4(crackCol * (1.28 * shimmer), tex.a * mask * min(1.0, uProgress * 2.4) * 0.78);
  }
`;

function createCrackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 1024);

  // Deterministic pseudo-random helper so crack pattern is sharp & dramatic
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const drawBranch = (x: number, y: number, angle: number, length: number, width: number, depth: number) => {
    if (depth <= 0 || length < 14) return;
    let cx = x;
    let cy = y;
    const steps = Math.max(3, Math.floor(length / 24));
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let i = 0; i < steps; i++) {
      angle += (rand() - 0.5) * 0.42;
      cx += Math.cos(angle) * (length / steps);
      cy += Math.sin(angle) * (length / steps);
      ctx.lineTo(cx, cy);
      if (rand() < 0.28 && depth > 1) {
        drawBranch(cx, cy, angle + (rand() > 0.5 ? 0.65 : -0.65), length * 0.52, width * 0.62, depth - 1);
      }
    }
    // Outer electric blue glow (subtle so Mewtwo stays crisp behind cracks)
    ctx.strokeStyle = 'rgba(90, 195, 255, 0.48)';
    ctx.lineWidth = width * 2.0;
    ctx.lineCap = 'round';
    ctx.stroke();
    // Crisp bright white fracture core
    ctx.strokeStyle = 'rgba(245, 252, 255, 0.92)';
    ctx.lineWidth = width;
    ctx.stroke();
  };

  // Three clean tempered-glass impact hubs radiating across front & sides
  const hubs = [
    { x: 512, y: 450, rays: 7, len: 265, w: 2.4 },
    { x: 256, y: 610, rays: 5, len: 195, w: 1.9 },
    { x: 768, y: 390, rays: 5, len: 195, w: 1.9 },
  ];
  hubs.forEach((h) => {
    for (let i = 0; i < h.rays; i++) {
      const a = (i / h.rays) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      drawBranch(h.x, h.y, a, h.len * (0.72 + rand() * 0.48), h.w, 3);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const psychicBubbleVertexShader = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPower;

  void main() {
    vUv = uv;
    float ripple = sin(position.y * 8.0 + uTime * 9.0) * cos(position.x * 7.0 - uTime * 7.0);
    vec3 displaced = position + normal * ripple * (0.015 + uPower * 0.055);
    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const psychicBubbleFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uOpacity;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    float ndv = abs(dot(normalize(vNormalW), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 2.0);
    float arc1 = smoothstep(0.76, 1.0, sin(vUv.x * 38.0 + uTime * 14.0 + sin(vUv.y * 22.0 - uTime * 11.0)) * 0.5 + 0.5);
    float arc2 = smoothstep(0.8, 1.0, sin(vUv.y * 44.0 - uTime * 18.0 + cos(vUv.x * 26.0 + uTime * 9.0)) * 0.5 + 0.5);
    float veins = (arc1 + arc2) * (0.65 + uPower * 0.9);

    vec3 deep = vec3(0.28, 0.04, 0.72);
    vec3 bright = vec3(0.76, 0.24, 1.0);
    vec3 hot = vec3(0.96, 0.85, 1.0);

    vec3 col = mix(deep, bright, fresnel) + hot * veins * 0.95 + hot * pow(uPower, 3.0) * 0.4;
    float alpha = clamp((0.24 + fresnel * 0.86 + veins * 0.4) * uOpacity, 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;

interface ShardSeed {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

function createShardSeeds(count: number, radius: number, height: number, seedBase: number, radialBoost: number): ShardSeed[] {
  let s = seedBase;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => {
    const ang = rand() * Math.PI * 2;
    const spd = radialBoost * (0.55 + rand() * 0.95);
    const yOff = (rand() - 0.5) * height;
    return {
      x: Math.cos(ang) * radius,
      y: yOff,
      z: Math.sin(ang) * radius,
      vx: Math.cos(ang) * spd,
      vy: 0.8 + rand() * 4.2,
      vz: Math.sin(ang) * spd,
      rx: (rand() - 0.5) * 14,
      ry: (rand() - 0.5) * 14,
      rz: (rand() - 0.5) * 14,
      sx: 0.07 + rand() * 0.14,
      sy: 0.08 + rand() * 0.22,
      sz: 0.02 + rand() * 0.04,
    };
  });
}

function HangingCable({
  points,
  radius = 0.028,
}: {
  points: [number, number, number][];
  radius?: number;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 20, radius, 8, false);
  }, [points, radius]);

  useEffect(() => () => geo.dispose(), [geo]);

  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#182430" roughness={0.55} metalness={0.65} />
    </mesh>
  );
}

export function HeroTube({ tuning = DEFAULT_TUNE }: { tuning?: TubeTuning }) {
  const tubeGltf = useGLTF('/models/tube.glb', '/draco/');
  const mewtwoGltf = useGLTF('/models/mewtwo.glb', '/draco/');

  const isLowEnd = useLabStore((s) => s.isLowEnd);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const introState = useLabStore((s) => s.introState);
  const psychicPulse = useLabStore((s) => s.psychicPulse);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const overloadStartedAt = useLabStore((s) => s.overloadStartedAt);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const registerTubeClick = useLabStore((s) => s.registerTubeClick);

  const mewtwoGroupRef = useRef<THREE.Group>(null);
  const innerLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const baseGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const meniscusMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const shaftMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const waterMeshRef = useRef<THREE.Mesh>(null);
  const crackMeshRef = useRef<THREE.Mesh>(null);
  const meniscusMeshRef = useRef<THREE.Mesh>(null);
  const shaftMeshRef = useRef<THREE.Mesh>(null);
  const bubblesMainRef = useRef<THREE.Points>(null);
  const bubblesVentRef = useRef<THREE.Points>(null);
  const glassShardsRef = useRef<THREE.InstancedMesh>(null);
  const armorShardsRef = useRef<THREE.InstancedMesh>(null);
  const eyeGlowGroupRef = useRef<THREE.Group>(null);
  const psychicBubbleRef = useRef<THREE.Mesh>(null);
  const lightningLinesRef = useRef<THREE.LineSegments>(null);
  const supernovaRef = useRef<THREE.Mesh>(null);
  const visorMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const eyeMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const armorMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const bodyMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const armorMeshesRef = useRef<THREE.Mesh[]>([]);
  const visorMeshesRef = useRef<THREE.Mesh[]>([]);
  const alarmBlendRef = useRef(0);
  const overloadBlendRef = useRef(0);
  const introGlowRef = useRef(0);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  // Measure tube_glass & configure materials once
  const tubeSetup = useMemo(() => {
    const scene = tubeGltf.scene.clone(true);
    scene.updateMatrixWorld(true);

    let glassNode: THREE.Mesh | null = null;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.name.toLowerCase().includes('glass')) {
          glassNode = mesh;
        } else {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (m && 'envMapIntensity' in m) {
              const sm = m as THREE.MeshStandardMaterial;
              sm.envMapIntensity = 1.15;
              // Crisp clean metallic look for white/dark tube housing
              if (sm.name.toLowerCase().includes('white')) {
                sm.roughness = Math.min(sm.roughness, 0.42);
                sm.metalness = Math.max(sm.metalness, 0.18);
              }
            }
          });
        }
      }
    });

    let center = new THREE.Vector3(0, 2.21, 0);
    let radius = 0.7;
    let height = 2.38;
    let bottom = 1.01;
    let top = 3.39;

    if (glassNode) {
      const g = glassNode as THREE.Mesh;
      const box = new THREE.Box3().setFromObject(g);
      const size = box.getSize(new THREE.Vector3());
      center = box.getCenter(new THREE.Vector3());
      radius = (Math.min(size.x, size.z) / 2) * 0.945;
      bottom = box.min.y + 0.04;
      top = box.max.y - 0.05;
      height = Math.max(0.5, top - bottom);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#9eefff'),
        transparent: true,
        opacity: DEFAULT_TUNE.glassOpacity,
        roughness: 0.05,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      g.material = glassMat;
      g.renderOrder = 3;
      g.castShadow = false;
      g.receiveShadow = false;
    }

    return { scene, glassNode, center, radius, height, bottom, top };
  }, [tubeGltf.scene]);

  // Update glass opacity when tuned
  useEffect(() => {
    if (tubeSetup.glassNode) {
      const mat = (tubeSetup.glassNode as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
      mat.opacity = tuning.glassOpacity;
    }
  }, [tubeSetup.glassNode, tuning.glassOpacity]);

  // Clone Mewtwo and center pivot at bounding box center of mass
  const mewtwoSetup = useMemo(() => {
    const cloned = mewtwoGltf.scene.clone(true);
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const center = box.getCenter(new THREE.Vector3());
    // Shift mesh inside group so group origin is Mewtwo's center
    cloned.position.sub(center);

    const visorMats: THREE.MeshStandardMaterial[] = [];
    const eyeMats: THREE.MeshStandardMaterial[] = [];
    const armorMats: THREE.MeshStandardMaterial[] = [];
    const bodyMats: THREE.MeshStandardMaterial[] = [];
    const armorMeshes: THREE.Mesh[] = [];
    const visorMeshes: THREE.Mesh[] = [];

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const original = mesh.material as THREE.MeshStandardMaterial;
        const mat = original.clone();
        const lower = mesh.name.toLowerCase();

        if (lower.includes('eyes')) {
          mat.emissive = new THREE.Color('#9effff');
          mat.emissiveIntensity = 1.4;
          mat.roughness = 0.08;
          mat.metalness = 0.65;
          mat.toneMapped = false;
          eyeMats.push(mat);
          visorMats.push(mat);
        } else if (lower.includes('visor')) {
          mat.emissive = new THREE.Color('#46e6ff');
          mat.emissiveIntensity = 0.45;
          mat.roughness = 0.12;
          mat.metalness = 0.85;
          mat.toneMapped = false;
          visorMats.push(mat);
          visorMeshes.push(mesh);
        } else if (lower.includes('armor')) {
          mat.emissive = new THREE.Color('#2aa8c0');
          mat.emissiveIntensity = DEFAULT_TUNE.emissiveTint;
          mat.envMapIntensity = 1.25;
          armorMats.push(mat);
          armorMeshes.push(mesh);
        } else {
          mat.emissive = new THREE.Color('#2aa8c0');
          mat.emissiveIntensity = DEFAULT_TUNE.emissiveTint;
          mat.envMapIntensity = 1.1;
          bodyMats.push(mat);
        }
        mesh.material = mat;
      }
    });

    visorMatsRef.current = visorMats;
    eyeMatsRef.current = eyeMats;
    armorMatsRef.current = armorMats;
    bodyMatsRef.current = bodyMats;
    armorMeshesRef.current = armorMeshes;
    visorMeshesRef.current = visorMeshes;

    // Compute exact local center of Mewtwo's actual eyes mesh so glow flares land dead-center on eyes!
    cloned.updateMatrixWorld(true);
    let eyesLocalCenter = new THREE.Vector3(0, 0.36, 0.16);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.name.toLowerCase().includes('eyes')) {
        const eyeBox = new THREE.Box3().setFromObject(obj);
        if (!eyeBox.isEmpty()) {
          eyeBox.getCenter(eyesLocalCenter);
        }
      }
    });

    // Position vertically centered in water
    const waterMidY = (tubeSetup.bottom + tubeSetup.top) * 0.5;
    return {
      cloned,
      baseY: waterMidY - 0.02,
      baseX: tubeSetup.center.x,
      baseZ: tubeSetup.center.z,
      eyesLocalCenter,
    };
  }, [mewtwoGltf.scene, tubeSetup]);

  const waterMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: waterVertexShader,
        fragmentShader: waterFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uHeight: { value: tubeSetup.height },
          uAlpha: { value: DEFAULT_TUNE.waterAlpha },
          uPulse: { value: -1 },
          uAlarm: { value: 0 },
          uOverload: { value: 0 },
          uDeepColor: { value: new THREE.Color('#046a94') },
          uShallowColor: { value: new THREE.Color('#5ff0ff') },
          uAlarmColor: { value: new THREE.Color('#ff3344') },
          uPsychicColor: { value: new THREE.Color('#c88dff') },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [tubeSetup.height]
  );

  const mainBubbleCount = isLowEnd ? Math.min(100, tuning.bubbleCount) : tuning.bubbleCount;
  const ventBubbleCount = isLowEnd ? 32 : 85;

  const mainBubbleGeo = useMemo(
    () => createBubbleGeometry(mainBubbleCount, tubeSetup.radius * 0.92, tubeSetup.height, false),
    [mainBubbleCount, tubeSetup.radius, tubeSetup.height]
  );
  const ventBubbleGeo = useMemo(
    () => createBubbleGeometry(ventBubbleCount, tubeSetup.radius * 0.92, tubeSetup.height, true),
    [ventBubbleCount, tubeSetup.radius, tubeSetup.height]
  );

  const mainBubbleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uHeight: { value: tubeSetup.height },
          uSpeedMul: { value: 1.0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
          uWobble: { value: 0.032 },
          uColor: { value: new THREE.Color('#8af4ff') },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [tubeSetup.height]
  );

  const ventBubbleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: bubbleVertexShader,
        fragmentShader: bubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uHeight: { value: tubeSetup.height },
          uSpeedMul: { value: 1.65 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
          uWobble: { value: 0.018 },
          uColor: { value: new THREE.Color('#b6fbff') },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [tubeSetup.height]
  );

  const crackTex = useMemo(() => createCrackTexture(), []);
  const crackMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: crackVertexShader,
        fragmentShader: crackFragmentShader,
        uniforms: {
          uTex: { value: crackTex },
          uProgress: { value: 0 },
          uTime: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [crackTex]
  );

  // Shattering glass & armor blast resources
  const glassShardsSeeds = useMemo(
    () => createShardSeeds(92, tubeSetup.radius * 0.98, tubeSetup.height * 0.95, 505, 5.8),
    [tubeSetup.radius, tubeSetup.height]
  );
  const armorShardsSeeds = useMemo(
    () => createShardSeeds(48, 0.35, 1.3, 909, 6.8),
    []
  );
  const shardGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const glassShardMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#a6f4ff',
        emissive: '#6ad8ff',
        emissiveIntensity: 0.75,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.78,
        toneMapped: false,
      }),
    []
  );
  const armorShardMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#dce8f5',
        emissive: '#6a9aff',
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.78,
      }),
    []
  );

  const psychicBubbleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: psychicBubbleVertexShader,
        fragmentShader: psychicBubbleFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uPower: { value: 0 },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  // Dynamic 3D crackling lightning bolts around Mewtwo's psychic sphere
  const ARC_COUNT = 12;
  const ARC_SEGS = 6;
  const lightningGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(ARC_COUNT * ARC_SEGS * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);
  const lightningMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#eed6ff',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      waterMaterial.dispose();
      mainBubbleGeo.dispose();
      ventBubbleGeo.dispose();
      mainBubbleMat.dispose();
      ventBubbleMat.dispose();
      crackTex.dispose();
      crackMat.dispose();
      shardGeo.dispose();
      glassShardMat.dispose();
      armorShardMat.dispose();
      psychicBubbleMat.dispose();
      lightningGeo.dispose();
      lightningMat.dispose();
    };
  }, [
    waterMaterial,
    mainBubbleGeo,
    ventBubbleGeo,
    mainBubbleMat,
    ventBubbleMat,
    crackTex,
    crackMat,
    shardGeo,
    glassShardMat,
    armorShardMat,
    psychicBubbleMat,
    lightningGeo,
    lightningMat,
  ]);

  useFrame(({ clock, camera }, delta) => {
    const t = clock.elapsedTime;
    const motionMul = reducedMotion ? 0.15 : 1.0;

    // Feed real-time camera distance to tube into Web Audio bubble proximity engine
    const distToTube = Math.hypot(camera.position.x - tubeSetup.center.x, camera.position.z - tubeSetup.center.z);
    const proximity = THREE.MathUtils.clamp((10.2 - distToTube) / (10.2 - 3.35), 0, 1);
    labAudio.setTubeProximity(proximity);

    // Smooth alarm blend
    const targetAlarm = alarmActive ? 1 : 0;
    alarmBlendRef.current = THREE.MathUtils.lerp(alarmBlendRef.current, targetAlarm, Math.min(1, delta * 3.5));
    const alarm = alarmBlendRef.current;

    // Check emergency red-button containment breach timeline (seconds)
    const inBreach = breachPhase === 'sequence' && breachStartedAt > 0;
    const breachT = inBreach ? (performance.now() - breachStartedAt) / 1000 : -1;
    const isShattered = inBreach && breachT >= BREACH_TIMINGS.SHATTER_AT;
    const isEyesOpen = inBreach && breachT >= BREACH_TIMINGS.EYES_OPEN_AT;
    const isEyesGlowing = inBreach && breachT >= BREACH_TIMINGS.EYES_GLOW_AT;
    const breachPreGlow =
      inBreach && breachT < BREACH_TIMINGS.SHATTER_AT
        ? THREE.MathUtils.clamp(breachT / BREACH_TIMINGS.SHATTER_AT, 0, 1)
        : 0;
    const breachBubblePower =
      inBreach && breachT >= BREACH_TIMINGS.BUBBLE_START_AT
        ? THREE.MathUtils.clamp(
            (breachT - BREACH_TIMINGS.BUBBLE_START_AT) /
              (BREACH_TIMINGS.BLAST_AT - BREACH_TIMINGS.BUBBLE_START_AT),
            0,
            1
          )
        : 0;

    // Toggle intact tube glass, water & armor visibility on shatter/reset
    if (tubeSetup.glassNode) (tubeSetup.glassNode as THREE.Mesh).visible = !isShattered;
    if (waterMeshRef.current) waterMeshRef.current.visible = !isShattered;
    if (crackMeshRef.current) crackMeshRef.current.visible = !isShattered;
    if (meniscusMeshRef.current) meniscusMeshRef.current.visible = !isShattered;
    if (shaftMeshRef.current) shaftMeshRef.current.visible = !isShattered;
    if (bubblesMainRef.current) bubblesMainRef.current.visible = !isShattered;
    if (bubblesVentRef.current) bubblesVentRef.current.visible = !isShattered;
    for (const am of armorMeshesRef.current) am.visible = !isShattered;
    for (const vm of visorMeshesRef.current) vm.visible = !isShattered;

    // Shattered glass & blasted armor shard physics after t = 6.0s
    if (glassShardsRef.current) {
      glassShardsRef.current.visible = isShattered;
      if (isShattered) {
        const dtS = breachT - BREACH_TIMINGS.SHATTER_AT;
        glassShardsSeeds.forEach((s, i) => {
          const px = tubeSetup.center.x + s.x + s.vx * dtS;
          const rawY = tubeSetup.center.y + s.y + s.vy * dtS - 4.9 * dtS * dtS;
          const py = rawY < 0.06 ? Math.abs(rawY - 0.06) * 0.25 + 0.06 : rawY;
          const pz = tubeSetup.center.z + s.z + s.vz * dtS;
          dummyObj.position.set(px, py, pz);
          dummyObj.rotation.set(s.rx * dtS, s.ry * dtS, s.rz * dtS);
          const fade = Math.max(0.001, 1 - Math.max(0, dtS - 3.5) / 3.0);
          dummyObj.scale.set(s.sx * fade, s.sy * fade, s.sz * fade);
          dummyObj.updateMatrix();
          glassShardsRef.current!.setMatrixAt(i, dummyObj.matrix);
        });
        glassShardsRef.current.instanceMatrix.needsUpdate = true;
      }
    }
    if (armorShardsRef.current) {
      armorShardsRef.current.visible = isShattered;
      if (isShattered) {
        const dtS = breachT - BREACH_TIMINGS.SHATTER_AT;
        armorShardsSeeds.forEach((s, i) => {
          const px = mewtwoSetup.baseX + s.x + s.vx * dtS;
          const rawY = mewtwoSetup.baseY + s.y + s.vy * dtS - 5.2 * dtS * dtS;
          const py = rawY < 0.08 ? Math.abs(rawY - 0.08) * 0.2 + 0.08 : rawY;
          const pz = mewtwoSetup.baseZ + s.z + s.vz * dtS;
          dummyObj.position.set(px, py, pz);
          dummyObj.rotation.set(s.rx * dtS, s.ry * dtS, s.rz * dtS);
          const fade = Math.max(0.001, 1.3 * (1 - Math.max(0, dtS - 3.8) / 3.2));
          dummyObj.scale.set(s.sx * fade, s.sy * fade, s.sz * 2.2 * fade);
          dummyObj.updateMatrix();
          armorShardsRef.current!.setMatrixAt(i, dummyObj.matrix);
        });
        armorShardsRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Overload sustained purple/blue state + progressive crack reveal over 3s (or 6s during breach!)
    const targetOverload = overloadActive || (inBreach && !isShattered) ? 1 : 0;
    overloadBlendRef.current = THREE.MathUtils.lerp(
      overloadBlendRef.current,
      targetOverload,
      Math.min(1, delta * (targetOverload ? 14.0 : 5.5))
    );
    const overload = overloadBlendRef.current;

    let crackProgress = 0;
    if (inBreach && !isShattered) {
      crackProgress = THREE.MathUtils.clamp(0.05 + breachPreGlow * 1.15, 0, 1);
    } else if (overloadActive && overloadStartedAt > 0) {
      const elapsedRatio = (performance.now() - overloadStartedAt) / OVERLOAD_DURATION_MS;
      crackProgress = THREE.MathUtils.clamp(0.18 + elapsedRatio * 1.05, 0, 1);
    }
    crackMat.uniforms.uProgress.value = crackProgress;
    crackMat.uniforms.uTime.value = t;

    // Psychic pulse elapsed (0..1 over 1.3s)
    let pulseProgress = -1;
    let pulseFlash = 0;
    if (psychicPulse > 0) {
      const elapsed = (performance.now() - psychicPulse) / 1300;
      if (elapsed >= 0 && elapsed <= 1) {
        pulseProgress = elapsed;
        pulseFlash = Math.sin(elapsed * Math.PI);
      }
    }

    // Intro eye flash when entering reveal state
    if (introState === 'reveal') {
      introGlowRef.current = Math.min(1, introGlowRef.current + delta * 1.6);
    } else {
      introGlowRef.current = Math.max(0, introGlowRef.current - delta * 1.2);
    }

    // Water shader uniforms
    waterMaterial.uniforms.uTime.value = t * (motionMul + overload * 2.1);
    waterMaterial.uniforms.uAlpha.value = tuning.waterAlpha;
    waterMaterial.uniforms.uPulse.value = pulseProgress;
    waterMaterial.uniforms.uAlarm.value = alarm;
    waterMaterial.uniforms.uOverload.value = overload;

    // Bubble shaders (churn wildly faster during overload!)
    mainBubbleMat.uniforms.uTime.value = t * motionMul;
    mainBubbleMat.uniforms.uSpeedMul.value = tuning.bubbleSpeed * (reducedMotion ? 0.25 : 1 + overload * 2.8);
    ventBubbleMat.uniforms.uTime.value = t * motionMul;
    ventBubbleMat.uniforms.uSpeedMul.value = tuning.bubbleSpeed * (reducedMotion ? 0.25 : 1.65 + overload * 3.0);

    const bubbleColor = overload > 0.25 ? '#d094ff' : alarm > 0.2 ? '#ff8b94' : pulseFlash > 0.1 ? '#dcb8ff' : '#8af4ff';
    mainBubbleMat.uniforms.uColor.value.set(bubbleColor);
    ventBubbleMat.uniforms.uColor.value.set(bubbleColor);

    // Mewtwo very slow floating bob; after glass shatters, glide forward into the open lab
    // so Mewtwo's head & psychic bubble are 100% clear of the top tube cap!
    if (mewtwoGroupRef.current) {
      const g = mewtwoGroupRef.current;
      const tremor = reducedMotion ? 0 : overload * 0.032 + breachPreGlow * 0.045;
      const escapeT = isShattered
        ? THREE.MathUtils.clamp((breachT - BREACH_TIMINGS.SHATTER_AT) / 1.85, 0, 1)
        : 0;
      const escapeEase = 1 - Math.pow(1 - escapeT, 3);
      const stepOutZ = escapeEase * 2.05; // cleanly clear of tube top cap radius!
      const postShatterRise = escapeEase * 0.14;
      g.position.x = mewtwoSetup.baseX + Math.sin(t * 42) * tremor;
      g.position.y =
        mewtwoSetup.baseY +
        Math.sin(t * 0.35 * motionMul) * (reducedMotion ? 0.015 : tuning.bobAmplitude) +
        overload * 0.1 +
        postShatterRise;
      g.position.z = mewtwoSetup.baseZ + stepOutZ;
      g.rotation.y = isShattered
        ? THREE.MathUtils.lerp(g.rotation.y, 0, Math.min(1, delta * 3))
        : Math.sin(t * 0.16 * motionMul) * (reducedMotion ? 0.02 : 0.16);
      // Slight head-down dramatic tilt during the 3s lull before eyes glow!
      g.rotation.x = isShattered
        ? THREE.MathUtils.lerp(
            g.rotation.x,
            isEyesGlowing ? -0.08 : 0.14,
            Math.min(1, delta * 2.5)
          )
        : 0;
      g.rotation.z =
        (isShattered ? 0 : Math.sin(t * 0.23 * motionMul) * (reducedMotion ? 0.005 : 0.028)) +
        Math.cos(t * 36) * tremor;
    }

    // Visor/helmet electric BLUE glow during overload, tube water/lights PURPLE!
    const cyanColor = new THREE.Color('#46e6ff');
    const redColor = new THREE.Color('#ff3444');
    const psychicPurple = new THREE.Color('#a452ff');
    const helmetBlue = new THREE.Color('#1da4ff');

    const bodyTint = cyanColor
      .clone()
      .lerp(redColor, alarm)
      .lerp(
        psychicPurple,
        Math.max(pulseFlash * 0.8, overload * 0.92, breachBubblePower * 1.0, isEyesGlowing ? 0.65 : 0)
      );

    for (const bm of bodyMatsRef.current) {
      bm.emissive.copy(bodyTint);
      bm.emissiveIntensity =
        tuning.emissiveTint +
        pulseFlash * 0.32 +
        overload * 0.26 +
        breachPreGlow * 0.85 +
        breachBubblePower * 1.45;
    }

    // Helmet armor flares intense blue during overload!
    for (const am of armorMatsRef.current) {
      am.emissive.copy(bodyTint.clone().lerp(helmetBlue, overload));
      am.emissiveIntensity =
        tuning.emissiveTint + pulseFlash * 0.3 + overload * (2.1 + Math.sin(t * 22) * 0.35) + breachPreGlow * 2.6;
    }

    const visorPulse =
      0.55 +
      Math.sin(t * 1.4) * 0.15 +
      introGlowRef.current * 1.8 +
      pulseFlash * 3.4 +
      overload * (3.9 + Math.sin(t * 26) * 0.8) +
      breachPreGlow * 4.5;
    for (const vm of visorMatsRef.current) {
      vm.emissive.copy(
        overload > 0.25
          ? helmetBlue
          : alarm > 0.5
          ? redColor
          : new THREE.Color('#5ef0ff').lerp(psychicPurple, pulseFlash * 0.9)
      );
      vm.emissiveIntensity = visorPulse;
    }

    // Dedicated Mewtwo eyes sequence: dim during lull -> open -> blaze purple-white after 3 seconds!
    if (isShattered) {
      const eyeIntensity = isEyesGlowing
        ? 8.5 + breachBubblePower * 5.0 + Math.sin(t * 24) * 1.2
        : isEyesOpen
        ? 1.8
        : 0.12;
      const eyeColor = isEyesGlowing ? new THREE.Color('#f0c8ff') : new THREE.Color('#d299ff');
      for (const em of eyeMatsRef.current) {
        em.emissive.copy(eyeColor);
        em.emissiveIntensity = eyeIntensity;
      }
    }
    if (eyeGlowGroupRef.current) {
      eyeGlowGroupRef.current.visible = isEyesGlowing;
      if (isEyesGlowing && mewtwoGroupRef.current) {
        const c = mewtwoSetup.eyesLocalCenter;
        eyeGlowGroupRef.current.position.set(
          mewtwoGroupRef.current.position.x + c.x,
          mewtwoGroupRef.current.position.y + c.y - 0.02,
          mewtwoGroupRef.current.position.z + c.z + 0.06
        );
        const s = 0.65 + breachBubblePower * 0.55 + Math.sin(t * 32) * 0.1;
        eyeGlowGroupRef.current.scale.setScalar(s);
      }
    }

    // Purple electric-psychic energy bubble + crackling 3D lightning arcs!
    if (psychicBubbleRef.current && mewtwoGroupRef.current) {
      const showBubble = inBreach && breachT >= BREACH_TIMINGS.BUBBLE_START_AT && breachT < BREACH_TIMINGS.EXTERIOR_AT;
      psychicBubbleRef.current.visible = showBubble;
      if (showBubble) {
        const isSupernova = breachT >= BREACH_TIMINGS.BLAST_AT;
        // Brief compression anticipation right before detonation!
        const compress =
          breachT >= BREACH_TIMINGS.BLAST_AT - 0.55 && !isSupernova
            ? 1 - ((breachT - (BREACH_TIMINGS.BLAST_AT - 0.55)) / 0.55) * 0.26
            : 1;
        const radius = isSupernova
          ? 2.4
          : (0.25 + Math.pow(breachBubblePower, 0.85) * 2.55) * compress;
        psychicBubbleRef.current.position.copy(mewtwoGroupRef.current.position);
        psychicBubbleRef.current.scale.setScalar(radius);
        psychicBubbleMat.uniforms.uTime.value = t;
        psychicBubbleMat.uniforms.uPower.value = breachBubblePower;
        psychicBubbleMat.uniforms.uOpacity.value = Math.min(1, breachBubblePower * 2.2);

        // Regenerate crackling jagged 3D lightning bolts radiating across bubble surface
        if (lightningLinesRef.current) {
          lightningLinesRef.current.visible = true;
          lightningLinesRef.current.position.copy(mewtwoGroupRef.current.position);
          const attr = lightningGeo.getAttribute('position') as THREE.BufferAttribute;
          const arr = attr.array as Float32Array;
          let ptr = 0;
          for (let a = 0; a < ARC_COUNT; a++) {
            const theta = (a / ARC_COUNT) * Math.PI * 2 + Math.sin(t * 9 + a * 2.3) * 0.6;
            const phi = Math.sin(t * 11 + a * 1.7) * 0.9;
            let px = Math.cos(theta) * Math.cos(phi) * 0.25;
            let py = Math.sin(phi) * 0.25;
            let pz = Math.sin(theta) * Math.cos(phi) * 0.25;
            const maxR = radius * (1.02 + Math.random() * 0.35);
            for (let s = 1; s <= ARC_SEGS; s++) {
              const frac = s / ARC_SEGS;
              const j = (0.12 + breachBubblePower * 0.28) * (s < ARC_SEGS ? 1 : 0.3);
              const nx = Math.cos(theta) * Math.cos(phi) * maxR * frac + (Math.random() - 0.5) * j * 2;
              const ny = Math.sin(phi) * maxR * frac + (Math.random() - 0.5) * j * 2;
              const nz = Math.sin(theta) * Math.cos(phi) * maxR * frac + (Math.random() - 0.5) * j * 2;
              arr[ptr++] = px; arr[ptr++] = py; arr[ptr++] = pz;
              arr[ptr++] = nx; arr[ptr++] = ny; arr[ptr++] = nz;
              px = nx; py = ny; pz = nz;
            }
          }
          attr.needsUpdate = true;
        }
      } else if (lightningLinesRef.current) {
        lightningLinesRef.current.visible = false;
      }
    }

    // Supernova room-blast sphere expanding out to engulf camera at t = 14.2s!
    if (supernovaRef.current && mewtwoGroupRef.current) {
      if (inBreach && breachT >= BREACH_TIMINGS.BLAST_AT && breachT < BREACH_TIMINGS.EXTERIOR_AT) {
        const dtB = breachT - BREACH_TIMINGS.BLAST_AT;
        supernovaRef.current.visible = true;
        supernovaRef.current.position.copy(mewtwoGroupRef.current.position);
        const s = 1.6 + Math.pow(dtB / 0.75, 1.35) * 34;
        supernovaRef.current.scale.setScalar(s);
      } else {
        supernovaRef.current.visible = false;
      }
    }

    // Point lights & bloom discs locked onto purple during overload
    const tubeGlowColor = new THREE.Color('#46e6ff')
      .lerp(redColor, alarm)
      .lerp(psychicPurple, Math.max(pulseFlash * 0.65, overload));

    if (innerLightRef.current) {
      const osc = Math.sin(t * 1.05) * 0.7;
      const overloadFlicker = overload * (6.5 + Math.sin(t * 31) * 2.2);
      innerLightRef.current.intensity = tuning.innerLightIntensity + osc + pulseFlash * 7.5 + overloadFlicker;
      innerLightRef.current.color.copy(tubeGlowColor);
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(overload > 0.25 ? helmetBlue : alarm > 0.5 ? redColor : new THREE.Color('#7eefff'));
      rimLightRef.current.intensity = 2.8 + Math.sin(t * 0.7 + 1.2) * 0.4 + pulseFlash * 3.0 + overload * 4.2;
    }
    if (baseGlowMatRef.current) {
      baseGlowMatRef.current.color.copy(
        new THREE.Color('#56ecff').lerp(redColor, alarm).lerp(psychicPurple, Math.max(pulseFlash * 0.6, overload))
      );
      baseGlowMatRef.current.opacity = 0.82 + Math.sin(t * 1.2) * 0.08 + pulseFlash * 0.18 + overload * 0.18;
    }
    if (meniscusMatRef.current) {
      meniscusMatRef.current.color.copy(new THREE.Color('#80f6ff').lerp(redColor, alarm).lerp(psychicPurple, overload));
    }
    if (shaftMatRef.current) {
      shaftMatRef.current.color.copy(
        new THREE.Color('#4be8ff').lerp(redColor, alarm).lerp(psychicPurple, Math.max(pulseFlash * 0.5, overload))
      );
      shaftMatRef.current.opacity = 0.065 + Math.sin(t * 0.65) * 0.015 + pulseFlash * 0.08 + overload * 0.14;
    }
  });

  const cablePairs: [number, number, number][][] = useMemo(
    () => [
      [
        [-0.68, 4.35, -0.35],
        [-0.95, 4.9, -0.58],
        [-1.38, 5.25, -0.82],
        [-1.85, 5.55, -1.0],
      ],
      [
        [0.68, 4.35, -0.35],
        [0.95, 4.9, -0.58],
        [1.38, 5.25, -0.82],
        [1.85, 5.55, -1.0],
      ],
      [
        [-0.62, 4.38, 0.35],
        [-0.92, 4.92, 0.52],
        [-1.32, 5.3, 0.78],
        [-1.75, 5.55, 0.92],
      ],
      [
        [0.62, 4.38, 0.35],
        [0.92, 4.92, 0.52],
        [1.32, 5.3, 0.78],
        [1.75, 5.55, 0.92],
      ],
    ],
    []
  );

  return (
    <group name="hero-tube-assembly">
      {/* Blender containment tube (contains tube_glass with custom physical material) */}
      <primitive object={tubeSetup.scene} />

      {/* Mewtwo sibling inside water (pivot at center of mass) */}
      <group
        ref={mewtwoGroupRef}
        name="mewtwo-pivot"
        position={[mewtwoSetup.baseX, mewtwoSetup.baseY, mewtwoSetup.baseZ]}
      >
        <primitive object={mewtwoSetup.cloned} />
      </group>

      {/* Clickable hitbox over glass cylinder (rapid 4x clicks trigger 3s psychic overload!) */}
      <mesh
        position={[tubeSetup.center.x, tubeSetup.center.y, tubeSetup.center.z]}
        onClick={(e) => {
          e.stopPropagation();
          if (e.delta > 6) return;
          registerTubeClick();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'grab';
        }}
      >
        <cylinderGeometry args={[tubeSetup.radius * 1.08, tubeSetup.radius * 1.08, tubeSetup.height, 20]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Progressive glass-crack fracture overlay (appears during 3s overload, gone cleanly after!) */}
      <mesh
        ref={crackMeshRef}
        name="tube-glass-cracks"
        position={[tubeSetup.center.x, tubeSetup.center.y, tubeSetup.center.z]}
        rotation={[0, -Math.PI / 2, 0]}
        material={crackMat}
        renderOrder={4}
      >
        <cylinderGeometry args={[tubeSetup.radius * 1.06, tubeSetup.radius * 1.06, tubeSetup.height * 1.01, 40, 1, true]} />
      </mesh>

      {/* Water volume cylinder (renderOrder 2 so behind glass renderOrder 3) */}
      <mesh
        ref={waterMeshRef}
        name="tube-water"
        position={[tubeSetup.center.x, (tubeSetup.bottom + tubeSetup.top) * 0.5, tubeSetup.center.z]}
        material={waterMaterial}
        renderOrder={2}
      >
        <cylinderGeometry args={[tubeSetup.radius * 0.96, tubeSetup.radius * 0.96, tubeSetup.height, 40, 1, true]} />
      </mesh>

      {/* Water surface meniscus disc seen from below/side */}
      <mesh
        ref={meniscusMeshRef}
        position={[tubeSetup.center.x, tubeSetup.top, tubeSetup.center.z]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
      >
        <circleGeometry args={[tubeSetup.radius * 0.95, 40]} />
        <meshBasicMaterial
          ref={meniscusMatRef}
          color="#80f6ff"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle volumetric light shaft shining down from top cap */}
      <mesh
        ref={shaftMeshRef}
        position={[tubeSetup.center.x, (tubeSetup.bottom + tubeSetup.top) * 0.5 + 0.08, tubeSetup.center.z]}
        renderOrder={2}
      >
        <cylinderGeometry args={[tubeSetup.radius * 0.48, tubeSetup.radius * 0.9, tubeSetup.height * 0.94, 28, 1, true]} />
        <meshBasicMaterial
          ref={shaftMatRef}
          color="#4be8ff"
          transparent
          opacity={0.065}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main rising bubble column */}
      <points
        ref={bubblesMainRef}
        name="tube-bubbles-main"
        geometry={mainBubbleGeo}
        material={mainBubbleMat}
        position={[tubeSetup.center.x, (tubeSetup.bottom + tubeSetup.top) * 0.5, tubeSetup.center.z]}
        renderOrder={2}
      />

      {/* Base vent fine bubble streams */}
      <points
        ref={bubblesVentRef}
        name="tube-bubbles-vents"
        geometry={ventBubbleGeo}
        material={ventBubbleMat}
        position={[tubeSetup.center.x, (tubeSetup.bottom + tubeSetup.top) * 0.5, tubeSetup.center.z]}
        renderOrder={2}
      />

      {/* Shattered glass shards bursting outward on containment breach */}
      <instancedMesh
        ref={glassShardsRef}
        visible={false}
        args={[shardGeo, glassShardMat, glassShardsSeeds.length]}
        frustumCulled={false}
      />

      {/* Blasted armor & visor fragments exploding off Mewtwo */}
      <instancedMesh
        ref={armorShardsRef}
        visible={false}
        args={[shardGeo, armorShardMat, armorShardsSeeds.length]}
        frustumCulled={false}
      />

      {/* Blazing purple-white eye glare halos appearing 3 seconds after glass break */}
      <group ref={eyeGlowGroupRef} visible={false}>
        <mesh position={[-0.068, 0, 0]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshBasicMaterial
            color="#f5dcff"
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.068, 0, 0]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshBasicMaterial
            color="#f5dcff"
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <pointLight color="#d280ff" intensity={6} distance={5} decay={2} />
      </group>

      {/* Growing crackling purple electric-psychic bubble around Mewtwo */}
      <mesh
        ref={psychicBubbleRef}
        visible={false}
        material={psychicBubbleMat}
        renderOrder={6}
      >
        <sphereGeometry args={[1, 40, 32]} />
      </mesh>
      <lineSegments
        ref={lightningLinesRef}
        visible={false}
        geometry={lightningGeo}
        material={lightningMat}
        renderOrder={7}
      />

      {/* Supernova room detonation blast sphere */}
      <mesh ref={supernovaRef} visible={false} renderOrder={8}>
        <sphereGeometry args={[1, 28, 22]} />
        <meshBasicMaterial
          color="#f4deff"
          transparent
          opacity={0.96}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Glowing disc inside bottom basin for Bloom */}
      <mesh
        position={[tubeSetup.center.x, tubeSetup.bottom - 0.04, tubeSetup.center.z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[tubeSetup.radius * 0.72, 36]} />
        <meshBasicMaterial
          ref={baseGlowMatRef}
          color="#56ecff"
          transparent
          opacity={0.85}
          toneMapped={false}
        />
      </mesh>

      {/* Glowing floor halo rings around the tube pedestal */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.29, 64]} />
        <meshBasicMaterial
          color={alarmActive ? '#ff3444' : '#46e6ff'}
          toneMapped={false}
          transparent
          opacity={0.92}
        />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.48, 1.54, 64]} />
        <meshBasicMaterial
          color={alarmActive ? '#ff3444' : '#25bce0'}
          toneMapped={false}
          transparent
          opacity={0.5}
        />
      </mesh>
      {/* Soft radial floor spill under pedestal */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.9, 48]} />
        <meshBasicMaterial
          color={alarmActive ? '#ff2233' : '#0b9ec4'}
          transparent
          opacity={0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Ceiling collar & hanging cables connecting tube to ceiling at y=5.5 */}
      <mesh position={[0, 5.25, 0]}>
        <cylinderGeometry args={[1.48, 1.18, 0.55, 24]} />
        <meshStandardMaterial color="#2a3f52" roughness={0.38} metalness={0.62} />
      </mesh>
      <mesh position={[0, 5.42, 0]}>
        <cylinderGeometry args={[1.85, 1.65, 0.22, 6]} />
        <meshStandardMaterial color="#3c5468" roughness={0.42} metalness={0.55} />
      </mesh>
      <mesh position={[0, 4.98, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.038, 12, 48]} />
        <meshBasicMaterial color={alarmActive ? '#ff3444' : '#46e6ff'} toneMapped={false} />
      </mesh>
      {cablePairs.map((pts, idx) => (
        <HangingCable key={idx} points={pts} />
      ))}

      {/* Internal tube cyan lighting (offset cleanly to avoid hot specular dot on torso) */}
      <pointLight
        ref={innerLightRef}
        position={[tubeSetup.center.x, mewtwoSetup.baseY + 0.45, tubeSetup.center.z + 0.72]}
        color="#46e6ff"
        intensity={tuning.innerLightIntensity}
        distance={8.5}
        decay={1.8}
      />
      <pointLight
        ref={rimLightRef}
        position={[tubeSetup.center.x, tubeSetup.top + 0.1, tubeSetup.center.z - 0.1]}
        color="#7eefff"
        intensity={2.8}
        distance={6}
        decay={2}
      />
      {/* Upward base glow onto Mewtwo */}
      <pointLight
        position={[tubeSetup.center.x, tubeSetup.bottom + 0.25, tubeSetup.center.z + 0.25]}
        color={alarmActive ? '#ff3444' : '#29d8f5'}
        intensity={3.6}
        distance={4.5}
        decay={2}
      />
    </group>
  );
}

useGLTF.preload('/models/tube.glb', '/draco/');
useGLTF.preload('/models/mewtwo.glb', '/draco/');
