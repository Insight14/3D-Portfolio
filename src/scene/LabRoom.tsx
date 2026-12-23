import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { DECOR_TUBE_POSITIONS, ROOM } from '../sceneConfig';
import { useLabStore } from '../store';
import { LabDoor } from './LabDoor';

function createHazardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#182028';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e8a33d';
  const step = 32;
  for (let x = -64; x < canvas.width + 64; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 14, 64);
    ctx.lineTo(x + 36, 0);
    ctx.lineTo(x + 22, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGrateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d1924';
  ctx.fillRect(0, 0, 512, 512);

  // Clean sci-fi panel seam grid
  ctx.strokeStyle = 'rgba(130, 175, 200, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 504);
  ctx.strokeRect(16, 16, 480, 480);

  // Recessed floor slots like reference corridor
  ctx.fillStyle = 'rgba(4, 10, 16, 0.72)';
  for (let y = 56; y < 460; y += 64) {
    for (let x = 60; x < 450; x += 68) {
      ctx.fillRect(x, y, 42, 14);
    }
  }

  // Subtle corner bolts
  ctx.fillStyle = 'rgba(155, 195, 220, 0.35)';
  [28, 484].forEach((cx) =>
    [28, 484].forEach((cy) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    })
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarfieldTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep teal/indigo space nebula backdrop
  const bg = ctx.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#020710');
  bg.addColorStop(0.45, '#06182c');
  bg.addColorStop(0.75, '#08273e');
  bg.addColorStop(1, '#030812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Nebula glow clouds
  const clouds = [
    { x: 280, y: 240, r: 240, c: 'rgba(20, 140, 190, 0.24)' },
    { x: 640, y: 190, r: 260, c: 'rgba(70, 220, 255, 0.16)' },
    { x: 520, y: 310, r: 220, c: 'rgba(90, 75, 190, 0.18)' },
  ];
  clouds.forEach((cl) => {
    const g = ctx.createRadialGradient(cl.x, cl.y, 10, cl.x, cl.y, cl.r);
    g.addColorStop(0, cl.c);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);
  });

  // Deterministic stars
  let s = 42;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * 1024;
    const y = rand() * 512;
    const r = rand() < 0.9 ? 0.6 + rand() * 1.1 : 1.8 + rand() * 1.5;
    const alpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = `rgba(${200 + Math.floor(rand() * 55)}, ${230 + Math.floor(rand() * 25)}, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function DecorSpecimenTube({
  position,
  hazardTex,
  alarmActive,
}: {
  position: [number, number, number];
  hazardTex: THREE.CanvasTexture;
  alarmActive: boolean;
}) {
  const glowColor = alarmActive ? '#ff3444' : '#35d8f5';
  return (
    <group position={position}>
      {/* Pedestal base */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.74, 0.84, 0.56, 20]} />
        <meshStandardMaterial color="#1f3142" roughness={0.45} metalness={0.62} />
      </mesh>
      {/* Hazard stripe collar */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.71, 0.74, 0.14, 24, 1, true]} />
        <meshStandardMaterial map={hazardTex} roughness={0.55} metalness={0.25} />
      </mesh>
      {/* Inner glow ring */}
      <mesh position={[0, 0.66, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.58, 24]} />
        <meshBasicMaterial color={glowColor} toneMapped={false} transparent opacity={0.48} />
      </mesh>
      {/* Outer glass */}
      <mesh position={[0, 2.38, 0]}>
        <cylinderGeometry args={[0.58, 0.58, 3.45, 22, 1, true]} />
        <meshPhysicalMaterial
          color="#6fe6ff"
          transparent
          opacity={0.11}
          roughness={0.08}
          metalness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Faint inner fluid column */}
      <mesh position={[0, 2.38, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 3.35, 18, 1, true]} />
        <meshBasicMaterial
          color={alarmActive ? '#aa2233' : '#087fa8'}
          transparent
          opacity={0.14}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Subtle dark silhouette core inside decor tube */}
      <mesh position={[0, 2.2, 0]}>
        <capsuleGeometry args={[0.14, 0.85, 6, 10]} />
        <meshStandardMaterial
          color="#0a2030"
          emissive={alarmActive ? '#ff2233' : '#1288a8'}
          emissiveIntensity={0.22}
          transparent
          opacity={0.35}
        />
      </mesh>
      {/* Top cap */}
      <mesh position={[0, 4.32, 0]}>
        <cylinderGeometry args={[0.78, 0.68, 0.52, 20]} />
        <meshStandardMaterial color="#1f3142" roughness={0.45} metalness={0.62} />
      </mesh>
      <mesh position={[0, 4.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.024, 8, 28]} />
        <meshBasicMaterial color={glowColor} toneMapped={false} />
      </mesh>
      {/* Connect pipe up to ceiling */}
      <mesh position={[0, 5.05, 0]}>
        <cylinderGeometry args={[0.26, 0.34, 1.0, 14]} />
        <meshStandardMaterial color="#15222e" roughness={0.5} metalness={0.72} />
      </mesh>
    </group>
  );
}

function DustParticles({ count = 160 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const alarmActive = useLabStore((s) => s.alarmActive);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r1 = Math.sin(i * 78.233) * 43758.5453;
      const r2 = Math.sin(i * 19.123) * 28473.1243;
      const r3 = Math.sin(i * 53.721) * 19283.7731;
      pos[i * 3] = ((r1 - Math.floor(r1)) - 0.5) * 15;
      pos[i * 3 + 1] = 0.4 + (r2 - Math.floor(r2)) * 4.8;
      pos[i * 3 + 2] = -12 + (r3 - Math.floor(r3)) * 22;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count]);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.04) * 0.06;
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.14) * 0.1;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        color={alarmActive ? '#ff8b94' : '#7ae8ff'}
        size={0.042}
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function LabRoom() {
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const highStress = overloadActive || breachPhase === 'sequence';
  const hoveredWindow = useLabStore((s) => s.hoveredWindow);
  const windowView = useLabStore((s) => s.windowView);
  const setHoveredWindow = useLabStore((s) => s.setHoveredWindow);
  const setWindowView = useLabStore((s) => s.setWindowView);
  const isLowEnd = useLabStore((s) => s.isLowEnd);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const hazardTex = useMemo(() => createHazardTexture(), []);
  const floorTex = useMemo(() => createFloorGrateTexture(), []);

  const warnLightsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ceilPanelMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const hexMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const backLightRef = useRef<THREE.PointLight>(null);

  useEffect(() => {
    return () => {
      hazardTex.dispose();
      floorTex.dispose();
    };
  }, [hazardTex, floorTex]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const erratic =
      highStress && !reducedMotion
        ? (Math.sin(t * 47.0) * Math.sin(t * 23.0) > -0.15 ? 1.0 : 0.14)
        : 1.0;

    const flick = reducedMotion
      ? 0.9
      : highStress
      ? erratic
      : alarmActive
      ? 0.45 + 0.55 * Math.abs(Math.sin(t * 5.2))
      : 0.72 + 0.28 * Math.sin(t * 2.4);

    warnLightsRef.current.forEach((m, idx) => {
      if (m) {
        const offset = idx * 0.7;
        m.opacity = highStress
          ? (Math.sin(t * 37.0 + offset * 3.0) > 0 ? 1.0 : 0.1)
          : alarmActive
          ? 0.35 + 0.65 * Math.abs(Math.sin(t * 4.5 + offset))
          : 0.55 + 0.4 * Math.sin(t * 1.9 + offset);
      }
    });
    ceilPanelMatsRef.current.forEach((m, idx) => {
      if (m) {
        const phase = Math.sin(t * 41.0 + idx * 2.3);
        m.opacity = highStress ? (phase > -0.2 ? 0.68 : 0.08) : 0.52;
        m.color.set(highStress ? '#c290ff' : alarmActive ? '#ff5560' : '#a8efff');
      }
    });
    if (hexMatRef.current) {
      hexMatRef.current.color.set(highStress ? '#b96eff' : alarmActive ? '#ff4454' : '#80f4ff');
      hexMatRef.current.opacity = flick * 0.95;
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = highStress ? (0.18 + erratic * 0.35) : alarmActive ? 0.32 : 0.45;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = highStress ? (0.45 + erratic * 1.35) : alarmActive ? 0.9 : 1.55;
    }
    if (backLightRef.current) {
      backLightRef.current.intensity = highStress ? (6 + erratic * 26) : alarmActive ? 14 : 22;
      backLightRef.current.color.set(highStress ? '#9e52ff' : alarmActive ? '#ff3444' : '#40d8ff');
    }
  });

  const ribZs = [-11.2, -7.8, -4.4, -1.0, 2.4, 5.8, 9.2];
  const accent = overloadActive ? '#a855ff' : alarmActive ? '#ff3444' : '#46e6ff';
  const warnColor = overloadActive ? '#c280ff' : alarmActive ? '#ff2a3c' : '#ff5544';

  return (
    <group name="scifi-lab-room">
      {/* === FLOOR === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM.width + 2, ROOM.length + 2]} />
        {isLowEnd ? (
          <meshStandardMaterial
            map={floorTex}
            color="#203242"
            roughness={0.35}
            metalness={0.55}
          />
        ) : (
          <MeshReflectorMaterial
            mirror={0.28}
            blur={[260, 100]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={0.62}
            roughness={0.38}
            metalness={0.45}
            color="#1e3142"
            map={floorTex}
            depthScale={0.2}
          />
        )}
      </mesh>

      {/* Center aisle raised walkway plates */}
      {[-10.5, -7.5, -4.5, 4.5, 7.5].map((zPos) => (
        <mesh key={zPos} position={[0, 0.008, zPos]} receiveShadow>
          <boxGeometry args={[2.6, 0.015, 2.3]} />
          <meshStandardMaterial color="#2a3e50" roughness={0.48} metalness={0.42} />
        </mesh>
      ))}

      {/* Glowing cyan floor aisle strips */}
      {[-2.15, 2.15].map((x) => (
        <mesh key={x} position={[x, 0.014, -1.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.075, 24]} />
          <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.78} />
        </mesh>
      ))}
      {[-2.65, 2.65].map((x) => (
        <mesh key={`outer-${x}`} position={[x, 0.012, -1.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.025, 24]} />
          <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.4} />
        </mesh>
      ))}

      {/* === CEILING === */}
      <mesh position={[0, ROOM.height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM.width + 2, ROOM.length + 2]} />
        <meshStandardMaterial color="#182736" roughness={0.62} metalness={0.45} />
      </mesh>

      {/* Hexagonal hero ceiling light right over Mewtwo tube */}
      <group position={[0, ROOM.height - 0.08, 0]}>
        <mesh rotation={[Math.PI / 2, 0, Math.PI / 6]}>
          <ringGeometry args={[2.25, 2.52, 6]} />
          <meshBasicMaterial
            ref={hexMatRef}
            color="#80f4ff"
            toneMapped={false}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, Math.PI / 6]} position={[0, -0.02, 0]}>
          <ringGeometry args={[3.15, 3.24, 6]} />
          <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.45} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[3.6, 3.9, 0.12, 6]} />
          <meshStandardMaterial color="#243748" roughness={0.48} metalness={0.55} />
        </mesh>
      </group>

      {/* Recessed ceiling light panels matching uploaded lab corridor */}
      {[-9.6, -5.8, 5.2, 8.8].map((z, zi) =>
        [-4.2, 4.2].map((x, xi) => (
          <group key={`ceil-${x}-${z}`} position={[x, ROOM.height - 0.06, z]}>
            <mesh>
              <boxGeometry args={[3.4, 0.08, 1.9]} />
              <meshStandardMaterial color="#2c4256" roughness={0.45} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[2.85, 1.38]} />
              <meshBasicMaterial
                ref={(el) => {
                  ceilPanelMatsRef.current[zi * 2 + xi] = el;
                }}
                color={alarmActive ? '#ff5560' : '#a8efff'}
                toneMapped={false}
                transparent
                opacity={0.52}
              />
            </mesh>
          </group>
        ))
      )}

      {/* === LEFT & RIGHT WALLS WITH ANGLED SCI-FI RIBS === */}
      {[-1, 1].map((side) => {
        const wallX = side * (ROOM.width / 2);
        return (
          <group key={side}>
            {/* Main vertical wall shell (cool slate-white-grey panels) */}
            <mesh position={[wallX, ROOM.height / 2, 0]} rotation={[0, -side * (Math.PI / 2), 0]}>
              <planeGeometry args={[ROOM.length, ROOM.height]} />
              <meshStandardMaterial color="#243849" roughness={0.56} metalness={0.38} />
            </mesh>
            {/* Lighter horizontal panel band */}
            <mesh position={[wallX - side * 0.04, 2.5, 0]} rotation={[0, -side * (Math.PI / 2), 0]}>
              <planeGeometry args={[ROOM.length, 2.3]} />
              <meshStandardMaterial color="#3c5266" roughness={0.48} metalness={0.32} />
            </mesh>
            {/* Upper angled ceiling chamfer (corridor silhouette from uploaded image) */}
            <mesh
              position={[wallX - side * 1.15, ROOM.height - 0.72, 0]}
              rotation={[0, 0, side * 0.62]}
            >
              <boxGeometry args={[2.7, 0.35, ROOM.length]} />
              <meshStandardMaterial color="#2b4052" roughness={0.48} metalness={0.45} />
            </mesh>
            {/* Lower angled baseboard chamfer */}
            <mesh position={[wallX - side * 0.55, 0.42, 0]} rotation={[0, 0, -side * 0.65]}>
              <boxGeometry args={[1.35, 0.35, ROOM.length]} />
              <meshStandardMaterial color="#1f3141" roughness={0.52} metalness={0.52} />
            </mesh>
            {/* Horizontal piping along walls */}
            {[4.05, 4.35, 0.95].map((py, i) => (
              <mesh
                key={i}
                position={[wallX - side * (i < 2 ? 0.85 : 0.48), py, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[i < 2 ? 0.09 : 0.075, i < 2 ? 0.09 : 0.075, ROOM.length - 1, 10]} />
                <meshStandardMaterial color="#182735" roughness={0.38} metalness={0.78} />
              </mesh>
            ))}
            {/* Repeating architectural corridor ribs + warning LEDs */}
            {ribZs.map((rz, idx) => (
              <group key={rz} position={[wallX - side * 0.25, 0, rz]}>
                <mesh position={[0, 2.75, 0]}>
                  <boxGeometry args={[0.55, ROOM.height, 0.62]} />
                  <meshStandardMaterial color="#42586c" roughness={0.42} metalness={0.48} />
                </mesh>
                {/* Thin vertical accent strip on each rib */}
                <mesh position={[-side * 0.29, 2.65, 0]}>
                  <boxGeometry args={[0.02, 2.8, 0.05]} />
                  <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.62} />
                </mesh>
                {/* Small red warning light */}
                <mesh position={[-side * 0.3, 4.28, 0]}>
                  <boxGeometry args={[0.04, 0.09, 0.16]} />
                  <meshBasicMaterial
                    ref={(el) => {
                      warnLightsRef.current[idx + (side > 0 ? 10 : 0)] = el;
                    }}
                    color={warnColor}
                    toneMapped={false}
                    transparent
                    opacity={0.85}
                  />
                </mesh>
                {/* Ceiling transverse beam across corridor */}
                {side === -1 && (
                  <mesh position={[ROOM.width / 2 - 0.25, ROOM.height - 0.22, 0]}>
                    <boxGeometry args={[ROOM.width, 0.42, 0.56]} />
                    <meshStandardMaterial color="#2c4154" roughness={0.48} metalness={0.5} />
                  </mesh>
                )}
              </group>
            ))}
          </group>
        );
      })}

      {/* === BACK WALL WITH PANORAMIC DOWNTOWN DALLAS VIEWPORT WINDOW === */}
      <group position={[0, 0, ROOM.backZ]}>
        {/* Left & right solid wall wings framing wide panoramic window (8.6m opening) */}
        <mesh position={[-6.85, ROOM.height / 2, 0]}>
          <boxGeometry args={[5.1, ROOM.height, 0.6]} />
          <meshStandardMaterial color="#2d4356" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[6.85, ROOM.height / 2, 0]}>
          <boxGeometry args={[5.1, ROOM.height, 0.6]} />
          <meshStandardMaterial color="#2d4356" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Top & bottom beams framing panoramic viewport */}
        <mesh position={[0, 4.98, 0]}>
          <boxGeometry args={[8.8, 1.15, 0.68]} />
          <meshStandardMaterial color="#3c5368" roughness={0.44} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[8.8, 1.4, 0.68]} />
          <meshStandardMaterial color="#3c5368" roughness={0.44} metalness={0.45} />
        </mesh>

        {/* Angled bulkhead trim around viewport */}
        {[-4.3, 4.3].map((wx) => (
          <mesh key={wx} position={[wx, 2.9, 0.25]}>
            <boxGeometry args={[0.36, 3.05, 0.5]} />
            <meshStandardMaterial color="#4b647a" roughness={0.38} metalness={0.52} />
          </mesh>
        ))}
        {/* Glowing window rim (brightens softly on hover) */}
        <mesh position={[0, 4.4, 0.36]}>
          <boxGeometry args={[8.65, 0.055, 0.04]} />
          <meshBasicMaterial
            color={hoveredWindow && !windowView ? '#9df8ff' : accent}
            toneMapped={false}
            transparent
            opacity={hoveredWindow ? 1 : 0.78}
          />
        </mesh>
        <mesh position={[0, 1.41, 0.36]}>
          <boxGeometry args={[8.65, 0.055, 0.04]} />
          <meshBasicMaterial
            color={hoveredWindow && !windowView ? '#9df8ff' : accent}
            toneMapped={false}
            transparent
            opacity={hoveredWindow ? 1 : 0.78}
          />
        </mesh>

        {/* Subtle glowing vertical telemetry slits flanking back window */}
        {[-5.15, -5.55, 5.15, 5.55].map((sx) => (
          <mesh key={sx} position={[sx, 2.75, 0.34]}>
            <boxGeometry args={[0.08, 1.95, 0.04]} />
            <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.52} />
          </mesh>
        ))}

        {/* Rear low console counter */}
        <mesh position={[0, 0.45, 1.05]}>
          <boxGeometry args={[4.8, 0.65, 0.8]} />
          <meshStandardMaterial color="#233749" roughness={0.45} metalness={0.55} />
        </mesh>

        {/* Interactive invisible click hitbox over the panoramic window */}
        {!windowView && (
          <mesh
            position={[0, 2.9, 0.25]}
            onClick={(e) => {
              e.stopPropagation();
              if (e.delta > 6) return;
              setWindowView(true);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredWindow(true);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHoveredWindow(false);
              document.body.style.cursor = 'grab';
            }}
          >
            <planeGeometry args={[8.3, 2.9]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* === FRONT WALL WITH SLIDING AIRLOCK LAB DOOR === */}
      <LabDoor />

      {/* === DECORATIVE EMPTY SPECIMEN TUBES WITH HAZARD STRIPES === */}
      {DECOR_TUBE_POSITIONS.map((pos, idx) => (
        <DecorSpecimenTube key={idx} position={pos} hazardTex={hazardTex} alarmActive={alarmActive} />
      ))}

      {/* === ATMOSPHERIC FLOATING DUST === */}
      <DustParticles count={isLowEnd ? 70 : 165} />

      {/* === BALANCED SCI-FI LAB LIGHTING === */}
      <ambientLight ref={ambientRef} intensity={alarmActive ? 0.32 : 0.45} color={overloadActive ? '#be94ff' : alarmActive ? '#ff8892' : '#96cbe2'} />
      <hemisphereLight
        args={[alarmActive ? '#ff707b' : '#b8e8ff', '#0b1826', alarmActive ? 0.55 : 0.85]}
      />
      {/* Key light from upper front-right for crisp tube armor shading */}
      <directionalLight
        ref={keyLightRef}
        position={[5.5, 6.2, 7.5]}
        intensity={alarmActive ? 0.9 : 1.55}
        color={overloadActive ? '#c9a6ff' : alarmActive ? '#ff7a84' : '#dff6ff'}
        castShadow={!isLowEnd}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-3}
      />
      {/* Cool rim light from back corridor */}
      <pointLight
        ref={backLightRef}
        position={[0, 4.3, -8.5]}
        intensity={alarmActive ? 14 : 22}
        distance={24}
        decay={1.8}
        color={alarmActive ? '#ff3444' : '#40d8ff'}
      />
      <pointLight
        position={[-6, 3.8, -3]}
        intensity={8}
        distance={14}
        decay={2}
        color={alarmActive ? '#ff3444' : '#52dcf5'}
      />
      <pointLight
        position={[6, 3.8, -3]}
        intensity={8}
        distance={14}
        decay={2}
        color={alarmActive ? '#ff3444' : '#52dcf5'}
      />
      <fogExp2 attach="fog" args={[alarmActive ? '#180508' : '#050b14', 0.024]} />
    </group>
  );
}
