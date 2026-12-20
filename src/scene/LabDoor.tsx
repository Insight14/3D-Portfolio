import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ROOM } from '../sceneConfig';
import { useLabStore } from '../store';

const ORBITRON_URL = '/fonts/orbitron-700.woff';
const MONO_URL = '/fonts/share-tech-mono-400.woff';

function createDoorHazardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#18222c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e8a33d';
  for (let x = -64; x < canvas.width + 64; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 18, 64);
    ctx.lineTo(x + 42, 0);
    ctx.lineTo(x + 24, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function LabDoor() {
  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const doorAutoOpen = useLabStore((s) => s.doorAutoOpen);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const leftLeafRef = useRef<THREE.Group>(null);
  const rightLeafRef = useRef<THREE.Group>(null);
  const openAmtRef = useRef(0);

  const effectiveOpen = isOpen || doorAutoOpen;
  const hazardTex = useMemo(() => createDoorHazardTexture(), []);

  useFrame((_, delta) => {
    const target = effectiveOpen ? 1 : 0;
    const speed = reducedMotion ? 10 : 2.3;
    openAmtRef.current = THREE.MathUtils.lerp(
      openAmtRef.current,
      target,
      Math.min(1, delta * speed)
    );
    // Ease curve for weighty pneumatic slide
    const t = openAmtRef.current;
    const slide = (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) * 1.62;
    if (leftLeafRef.current) leftLeafRef.current.position.x = -0.84 - slide;
    if (rightLeafRef.current) rightLeafRef.current.position.x = 0.84 + slide;
  });

  const accent = alarmActive ? '#ff3444' : effectiveOpen ? '#5cffb0' : hovered ? '#8ef8ff' : '#46e6ff';

  const toggleDoor = (e: any) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    setIsOpen((prev) => !prev);
  };

  return (
    <group name="front-wall-airlock" position={[0, 0, ROOM.frontZ]} rotation={[0, Math.PI, 0]}>
      {/* === SOLID FRONT WALL WINGS (leaving central opening 3.4m wide x 3.65m tall) === */}
      <mesh position={[-5.6, ROOM.height / 2, 0]} receiveShadow>
        <boxGeometry args={[7.8, ROOM.height, 0.55]} />
        <meshStandardMaterial color="#2a4054" roughness={0.5} metalness={0.42} />
      </mesh>
      <mesh position={[5.6, ROOM.height / 2, 0]} receiveShadow>
        <boxGeometry args={[7.8, ROOM.height, 0.55]} />
        <meshStandardMaterial color="#2a4054" roughness={0.5} metalness={0.42} />
      </mesh>
      {/* Lighter horizontal wall bands matching side corridors */}
      {[-5.6, 5.6].map((wx) => (
        <mesh key={`band-${wx}`} position={[wx, 2.5, 0.29]}>
          <planeGeometry args={[7.2, 2.15]} />
          <meshStandardMaterial color="#3c5468" roughness={0.46} metalness={0.35} />
        </mesh>
      ))}
      {/* Header wall above doorway */}
      <mesh position={[0, 4.6, 0]}>
        <boxGeometry args={[3.6, 1.85, 0.55]} />
        <meshStandardMaterial color="#2f465a" roughness={0.48} metalness={0.44} />
      </mesh>

      {/* Architectural flanking pilasters & vertical cyan light slits */}
      {[-3.15, -5.2, 3.15, 5.2].map((px) => (
        <group key={`pil-${px}`} position={[px, 0, 0.34]}>
          <mesh position={[0, ROOM.height / 2, 0]}>
            <boxGeometry args={[0.52, ROOM.height, 0.38]} />
            <meshStandardMaterial color="#42596e" roughness={0.42} metalness={0.48} />
          </mesh>
          <mesh position={[0, 2.45, 0.2]}>
            <boxGeometry args={[0.06, 2.8, 0.03]} />
            <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.78} />
          </mesh>
        </group>
      ))}

      {/* Angled upper bulkhead trim across front wall */}
      <mesh position={[0, ROOM.height - 0.52, 0.65]} rotation={[0.48, 0, 0]}>
        <boxGeometry args={[ROOM.width, 0.32, 1.65]} />
        <meshStandardMaterial color="#2c4154" roughness={0.48} metalness={0.46} />
      </mesh>

      {/* Wall-mounted glowing diagnostic panels flanking door */}
      {[-4.2, 4.2].map((tx) => (
        <group key={`diag-${tx}`} position={[tx, 2.35, 0.34]}>
          <mesh>
            <boxGeometry args={[1.38, 0.92, 0.08]} />
            <meshStandardMaterial color="#182633" roughness={0.4} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.22, 0.76]} />
            <meshBasicMaterial
              color={alarmActive ? '#ff4454' : '#0f5c78'}
              toneMapped={false}
              transparent
              opacity={0.72}
            />
          </mesh>
          <mesh position={[0, 0.28, 0.05]}>
            <planeGeometry args={[1.1, 0.04]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
          <mesh position={[-0.22, -0.05, 0.05]}>
            <planeGeometry args={[0.55, 0.28]} />
            <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.35} />
          </mesh>
        </group>
      ))}

      {/* === HEAVY AIRLOCK DOOR FRAME === */}
      {/* Side frame pillars */}
      {[-1.88, 1.88].map((fx) => (
        <mesh key={`frame-${fx}`} position={[fx, 1.85, 0.34]} castShadow>
          <boxGeometry args={[0.42, 3.7, 0.56]} />
          <meshStandardMaterial color="#1e3040" roughness={0.4} metalness={0.65} />
        </mesh>
      ))}
      {/* Top lintel beam */}
      <mesh position={[0, 3.82, 0.36]}>
        <boxGeometry args={[4.2, 0.42, 0.62]} />
        <meshStandardMaterial color="#1e3040" roughness={0.4} metalness={0.65} />
      </mesh>
      {/* Overhead glowing status strip */}
      <mesh position={[0, 3.62, 0.68]}>
        <boxGeometry args={[3.55, 0.05, 0.04]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      {/* Doorway signage */}
      <Text
        position={[0, 4.18, 0.44]}
        font={ORBITRON_URL}
        fontSize={0.22}
        letterSpacing={0.14}
        anchorX="center"
        anchorY="middle"
        color="#eefaff"
      >
        SECTOR 01
        <meshBasicMaterial color="#eefaff" toneMapped={false} />
      </Text>
      <Text
        position={[0, 3.86, 0.68]}
        font={MONO_URL}
        fontSize={0.11}
        letterSpacing={0.18}
        anchorX="center"
        anchorY="middle"
        color={accent}
      >
        {effectiveOpen ? 'AIRLOCK OPEN // CLICK TO SEAL' : 'CONTAINMENT ENTRY // CLICK TO OPEN'}
        <meshBasicMaterial color={accent} toneMapped={false} />
      </Text>

      {/* Hazard stripe threshold plate */}
      <mesh position={[0, 0.015, 0.52]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.75, 0.58]} />
        <meshStandardMaterial map={hazardTex} roughness={0.58} metalness={0.2} />
      </mesh>

      {/* Seamless invisible click target across the closed door seam */}
      <mesh
        position={[0, 1.82, 0.28]}
        onClick={toggleDoor}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'grab';
        }}
      >
        <planeGeometry args={[3.4, 3.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Interactive biometric wall keypad on the right side of doorway */}
      <group
        position={[2.32, 1.42, 0.36]}
        onClick={toggleDoor}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'grab';
        }}
      >
        <mesh>
          <boxGeometry args={[0.28, 0.46, 0.08]} />
          <meshStandardMaterial color="#16222e" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.08, 0.045]}>
          <planeGeometry args={[0.18, 0.18]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.1, 0.045]}>
          <planeGeometry args={[0.16, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.5} />
        </mesh>
      </group>

      {/* === SLIDING INTERLOCKING BLAST DOOR LEAVES === */}
      {/* Left leaf */}
      <group
        ref={leftLeafRef}
        position={[-0.84, 1.82, 0.08]}
        onClick={toggleDoor}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'grab';
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.68, 3.62, 0.22]} />
          <meshStandardMaterial color="#364c60" roughness={0.42} metalness={0.55} />
        </mesh>
        {/* Armor bevel plate */}
        <mesh position={[-0.08, 0, 0.12]}>
          <boxGeometry args={[1.38, 3.22, 0.05]} />
          <meshStandardMaterial color="#465f75" roughness={0.38} metalness={0.46} />
        </mesh>
        {/* Vertical cyan edge indicator strip */}
        <mesh position={[0.78, 0, 0.14]}>
          <boxGeometry args={[0.04, 3.3, 0.03]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        {/* Narrow observation glass slit (cleanly in front of bevel at z=0.145) */}
        <mesh position={[0.25, 0.45, 0.158]}>
          <planeGeometry args={[0.44, 0.96]} />
          <meshBasicMaterial color={alarmActive ? '#4a141c' : '#082c3f'} transparent opacity={0.9} />
        </mesh>
        {/* Glass trim frame */}
        <mesh position={[0.25, 0.45, 0.152]}>
          <planeGeometry args={[0.5, 1.02]} />
          <meshStandardMaterial color="#1a2c3b" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Diagonal caution bar */}
        <mesh position={[-0.08, -1.25, 0.158]}>
          <planeGeometry args={[1.32, 0.14]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} />
        </mesh>
      </group>

      {/* Right leaf */}
      <group
        ref={rightLeafRef}
        position={[0.84, 1.82, 0.08]}
        onClick={toggleDoor}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'grab';
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.68, 3.62, 0.22]} />
          <meshStandardMaterial color="#364c60" roughness={0.42} metalness={0.55} />
        </mesh>
        <mesh position={[0.08, 0, 0.12]}>
          <boxGeometry args={[1.38, 3.22, 0.05]} />
          <meshStandardMaterial color="#465f75" roughness={0.38} metalness={0.46} />
        </mesh>
        <mesh position={[-0.78, 0, 0.14]}>
          <boxGeometry args={[0.04, 3.3, 0.03]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        <mesh position={[-0.25, 0.45, 0.158]}>
          <planeGeometry args={[0.44, 0.96]} />
          <meshBasicMaterial color={alarmActive ? '#4a141c' : '#082c3f'} transparent opacity={0.9} />
        </mesh>
        <mesh position={[-0.25, 0.45, 0.152]}>
          <planeGeometry args={[0.5, 1.02]} />
          <meshStandardMaterial color="#1a2c3b" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[0.08, -1.25, 0.158]}>
          <planeGeometry args={[1.32, 0.14]} />
          <meshStandardMaterial map={hazardTex} roughness={0.55} />
        </mesh>
      </group>

      {/* === OUTER RECESSED HALLWAY BEHIND AIRLOCK (visible when doors slide open!) === */}
      <group position={[0, 0, -3.2]}>
        {/* Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[4.4, 6.2]} />
          <meshStandardMaterial color="#1f3142" roughness={0.48} metalness={0.4} />
        </mesh>
        {/* Glowing floor guide strips inside hallway */}
        {[-0.95, 0.95].map((hx) => (
          <mesh key={`hstrip-${hx}`} position={[hx, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.06, 5.8]} />
            <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.75} />
          </mesh>
        ))}
        {/* Ceiling */}
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.9, 0]}>
          <planeGeometry args={[4.4, 6.2]} />
          <meshStandardMaterial color="#1a2c3d" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Overhead hallway light panels */}
        {[-1.5, 0.8].map((hz) => (
          <mesh key={`hlight-${hz}`} position={[0, 3.86, hz]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.8, 0.45]} />
            <meshBasicMaterial color={alarmActive ? '#ff6670' : '#a8f4ff'} toneMapped={false} />
          </mesh>
        ))}
        {/* Hallway side walls */}
        <mesh position={[-2.2, 1.95, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[6.2, 3.9]} />
          <meshStandardMaterial color="#2f475c" roughness={0.48} metalness={0.35} />
        </mesh>
        <mesh position={[2.2, 1.95, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[6.2, 3.9]} />
          <meshStandardMaterial color="#2f475c" roughness={0.48} metalness={0.35} />
        </mesh>
        {/* Distant hallway end bulkhead */}
        <mesh position={[0, 1.95, -3.05]}>
          <planeGeometry args={[4.4, 3.9]} />
          <meshStandardMaterial color="#223648" roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh position={[0, 2.0, -3.0]}>
          <planeGeometry args={[1.8, 2.6]} />
          <meshBasicMaterial color={alarmActive ? '#661a24' : '#0f3f54'} />
        </mesh>
        <pointLight
          position={[0, 3.1, 0]}
          intensity={isOpen ? 16 : 6}
          distance={9}
          decay={1.8}
          color={alarmActive ? '#ff3444' : '#80ecff'}
        />
      </group>

      {/* Soft illumination washing over the front wall so it never vanishes in fog */}
      <pointLight
        position={[0, 3.6, 3.2]}
        intensity={18}
        distance={16}
        decay={1.6}
        color={alarmActive ? '#ff4454' : '#6be6ff'}
      />
    </group>
  );
}
