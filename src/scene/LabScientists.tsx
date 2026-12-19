import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../store';

type ScientistRole = 'tube-tablet' | 'tube-clipboard' | 'console-scan' | 'console-notes';

interface ScientistSpec {
  id: string;
  position: [number, number, number];
  /** Target world point the NPC naturally faces (body Y rotation computed automatically) */
  lookAt: [number, number, number];
  role: ScientistRole;
  skin: string;
  hair: string;
  shirt: string;
  badgeColor: string;
  glasses?: boolean;
  heightScale?: number;
  phaseOffset: number;
}

const SCIENTISTS: ScientistSpec[] = [
  {
    id: 'obs-front-left',
    position: [-3.35, 0, 1.95],
    lookAt: [0, 2.25, 0],
    role: 'tube-tablet',
    skin: '#d9a98b',
    hair: '#241c1a',
    shirt: '#1d364d',
    badgeColor: '#46e6ff',
    glasses: true,
    heightScale: 1.0,
    phaseOffset: 0.4,
  },
  {
    id: 'obs-mid-right',
    position: [3.2, 0, -2.65],
    lookAt: [0, 2.25, 0],
    role: 'tube-clipboard',
    skin: '#b88260',
    hair: '#171414',
    shirt: '#213a4a',
    badgeColor: '#5cffb0',
    glasses: false,
    heightScale: 1.03,
    phaseOffset: 2.1,
  },
  {
    id: 'obs-back-left',
    position: [-3.3, 0, -4.65],
    lookAt: [0, 2.25, 0],
    role: 'tube-tablet',
    skin: '#e2bda3',
    hair: '#4f3524',
    shirt: '#1c2d40',
    badgeColor: '#46e6ff',
    glasses: true,
    heightScale: 0.96,
    phaseOffset: 3.9,
  },
  {
    id: 'obs-airlock-right',
    position: [3.15, 0, 8.9],
    lookAt: [0, 2.25, 0],
    role: 'tube-clipboard',
    skin: '#c99672',
    hair: '#2c221d',
    shirt: '#243c52',
    badgeColor: '#e8a33d',
    glasses: true,
    heightScale: 1.01,
    phaseOffset: 5.0,
  },
  {
    id: 'analyst-exp',
    position: [-5.85, 0, -1.75],
    lookAt: [-7.05, 2.45, -2.5],
    role: 'console-scan',
    skin: '#d4a382',
    hair: '#1b1b1f',
    shirt: '#1b3446',
    badgeColor: '#46e6ff',
    glasses: false,
    heightScale: 0.98,
    phaseOffset: 1.3,
  },
  {
    id: 'analyst-about',
    position: [5.85, 0, -1.85],
    lookAt: [7.05, 2.65, -2.5],
    role: 'console-notes',
    skin: '#8f5e42',
    hair: '#141212',
    shirt: '#22384c',
    badgeColor: '#5cffb0',
    glasses: true,
    heightScale: 1.02,
    phaseOffset: 2.8,
  },
  {
    id: 'analyst-projects',
    position: [-4.65, 0, -7.05],
    lookAt: [-5.9, 2.15, -7.8],
    role: 'console-scan',
    skin: '#dfb699',
    hair: '#3a2c22',
    shirt: '#1e3247',
    badgeColor: '#46e6ff',
    glasses: false,
    heightScale: 0.97,
    phaseOffset: 4.4,
  },
];

function ScientistNPC({ spec }: { spec: ScientistSpec }) {
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);

  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const panicBlendRef = useRef(0);

  const dx = spec.lookAt[0] - spec.position[0];
  const dz = spec.lookAt[2] - spec.position[2];
  const facingYaw = Math.atan2(dx, dz);

  const isTablet = spec.role === 'tube-tablet';
  const isClipboard = spec.role === 'tube-clipboard' || spec.role === 'console-notes';
  const isTubeWatcher = spec.role === 'tube-tablet' || spec.role === 'tube-clipboard';
  const scale = spec.heightScale ?? 1;

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime + spec.phaseOffset;
    const speedMul = reducedMotion ? 0.12 : alarmActive ? 1.45 : 1.0;

    // Smooth blend into frantic panic pose during 3-second overload!
    panicBlendRef.current = THREE.MathUtils.lerp(
      panicBlendRef.current,
      overloadActive ? 1 : 0,
      Math.min(1, delta * (overloadActive ? 10 : 4.5))
    );
    const p = panicBlendRef.current;

    if (upperBodyRef.current) {
      const normalY = 0.96 + Math.sin(t * 1.15 * speedMul) * 0.008;
      const panicY = 0.91 + Math.abs(Math.sin(t * 16.0)) * 0.015;
      upperBodyRef.current.position.y = THREE.MathUtils.lerp(normalY, panicY, p);
      upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(
        Math.sin(t * 0.42 * speedMul) * 0.016,
        Math.sin(t * 22.0) * 0.045,
        p
      );
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        Math.sin(t * 0.5 * speedMul) * 0.012,
        0.18,
        p
      );
    }

    if (headRef.current) {
      let nx = 0, ny = 0, nz = 0;
      if (isTubeWatcher) {
        const gazeCycle = Math.sin(t * 0.55 * speedMul);
        nx = alarmActive ? -0.18 : THREE.MathUtils.clamp(gazeCycle * 0.6 + 0.15, -0.22, 0.42);
        ny = Math.sin(t * 0.37 * speedMul) * 0.18;
        nz = Math.sin(t * 0.48 * speedMul + 0.6) * 0.1;
      } else {
        nx = -0.14 + Math.sin(t * 0.62 * speedMul) * 0.08;
        ny = Math.sin(t * 0.52 * speedMul) * 0.24;
        nz = Math.sin(t * 0.41 * speedMul + 1.1) * 0.09;
      }
      // Panic: frantic head shaking & ducking slightly
      headRef.current.rotation.x = THREE.MathUtils.lerp(nx, 0.12 + Math.sin(t * 15) * 0.06, p);
      headRef.current.rotation.y = THREE.MathUtils.lerp(ny, Math.sin(t * 18.0) * 0.35, p);
      headRef.current.rotation.z = THREE.MathUtils.lerp(nz, Math.cos(t * 14.0) * 0.12, p);
    }

    if (rightArmRef.current) {
      const nx = isTubeWatcher ? -0.92 + Math.sin(t * 2.2 * speedMul) * 0.07 : -0.68 + Math.sin(t * 1.6 * speedMul) * 0.08;
      const ny = isTubeWatcher ? 0.26 + Math.cos(t * 1.4 * speedMul) * 0.06 : 0.12 + Math.sin(t * 0.9 * speedMul) * 0.08;
      // Panic: arm flung straight UP cradling the right side of the head!
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(nx, -2.65 + Math.sin(t * 20) * 0.08, p);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(ny, 0.0, p);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(0, 0.48, p);
    }

    if (leftArmRef.current) {
      const nx = isTablet || isClipboard ? -0.95 + Math.sin(t * 0.55 * speedMul) * 0.035 : -0.58 + Math.cos(t * 1.2 * speedMul) * 0.05;
      const ny = isTablet || isClipboard ? -0.22 : -0.1;
      // Panic: arm flung straight UP cradling the left side of the head!
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(nx, -2.65 + Math.cos(t * 21) * 0.08, p);
      leftArmRef.current.rotation.y = THREE.MathUtils.lerp(ny, 0.0, p);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.48, p);
    }
  });

  const screenColor = alarmActive ? '#ff4d5c' : '#46e6ff';

  return (
    <group
      name={`scientist-${spec.id}`}
      position={spec.position}
      rotation={[0, facingYaw, 0]}
      scale={scale}
    >
      {/* === LEGS & SHOES (grounded at y=0) === */}
      {[-0.1, 0.1].map((lx) => (
        <group key={lx} position={[lx, 0, 0]}>
          {/* Shoe */}
          <mesh position={[0, 0.045, 0.04]} castShadow>
            <boxGeometry args={[0.11, 0.09, 0.22]} />
            <meshStandardMaterial color="#18212b" roughness={0.62} />
          </mesh>
          {/* Trouser leg */}
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.058, 0.78, 10]} />
            <meshStandardMaterial color="#23303d" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Lower lab-coat skirt flare (blends smoothly into torso) */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.175, 0.23, 0.54, 16]} />
        <meshStandardMaterial color="#cfdce6" roughness={0.76} metalness={0.04} />
      </mesh>

      {/* === UPPER BODY (breathing group) === */}
      <group ref={upperBodyRef} position={[0, 0.96, 0]}>
        {/* Tapered smooth lab coat torso */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.205, 0.175, 0.5, 16]} />
          <meshStandardMaterial color="#d8e4ec" roughness={0.74} metalness={0.04} />
        </mesh>
        {/* Rounded shoulders cap */}
        <mesh position={[0, 0.46, 0]} scale={[1.15, 0.55, 0.78]} castShadow>
          <sphereGeometry args={[0.195, 14, 10]} />
          <meshStandardMaterial color="#dce8f0" roughness={0.74} metalness={0.04} />
        </mesh>
        {/* Inner dark shirt front (V-opening of lab coat) */}
        <mesh position={[0, 0.28, 0.168]}>
          <boxGeometry args={[0.1, 0.38, 0.03]} />
          <meshStandardMaterial color={spec.shirt} roughness={0.7} />
        </mesh>
        {/* Coat lapel trims */}
        {[-0.072, 0.072].map((lx) => (
          <mesh key={lx} position={[lx, 0.33, 0.178]} rotation={[0, 0, lx > 0 ? -0.18 : 0.18]}>
            <boxGeometry args={[0.045, 0.28, 0.018]} />
            <meshStandardMaterial color="#edf4f8" roughness={0.72} />
          </mesh>
        ))}
        {/* Glowing security ID badge clipped to coat */}
        <mesh position={[0.115, 0.33, 0.185]}>
          <boxGeometry args={[0.055, 0.074, 0.012]} />
          <meshStandardMaterial color="#182734" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0.115, 0.345, 0.193]}>
          <planeGeometry args={[0.04, 0.025]} />
          <meshBasicMaterial color={alarmActive ? '#ff4454' : spec.badgeColor} toneMapped={false} />
        </mesh>

        {/* === NECK & HEAD === */}
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.055, 0.062, 0.1, 10]} />
          <meshStandardMaterial color={spec.skin} roughness={0.65} />
        </mesh>
        <group ref={headRef} position={[0, 0.67, 0]}>
          {/* Head */}
          <mesh castShadow>
            <sphereGeometry args={[0.125, 16, 14]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>
          {/* Stylized hair cap */}
          <mesh position={[0, 0.04, -0.02]} castShadow>
            <sphereGeometry args={[0.131, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={spec.hair} roughness={0.82} />
          </mesh>
          {/* Subtle back hair volume */}
          <mesh position={[0, 0.01, -0.078]}>
            <boxGeometry args={[0.19, 0.12, 0.09]} />
            <meshStandardMaterial color={spec.hair} roughness={0.82} />
          </mesh>
          {/* Eyes / subtle glasses */}
          {spec.glasses ? (
            <group position={[0, 0.01, 0.12]}>
              <mesh position={[-0.046, 0, 0]}>
                <boxGeometry args={[0.06, 0.036, 0.016]} />
                <meshStandardMaterial color="#12212e" roughness={0.2} metalness={0.8} />
              </mesh>
              <mesh position={[0.046, 0, 0]}>
                <boxGeometry args={[0.06, 0.036, 0.016]} />
                <meshStandardMaterial color="#12212e" roughness={0.2} metalness={0.8} />
              </mesh>
              <mesh position={[0, 0, 0.009]}>
                <planeGeometry args={[0.145, 0.01]} />
                <meshBasicMaterial color={screenColor} transparent opacity={0.35} />
              </mesh>
            </group>
          ) : (
            <group position={[0, 0.015, 0.118]}>
              <mesh position={[-0.04, 0, 0]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshBasicMaterial color="#181c22" />
              </mesh>
              <mesh position={[0.04, 0, 0]}>
                <sphereGeometry args={[0.013, 8, 8]} />
                <meshBasicMaterial color="#181c22" />
              </mesh>
            </group>
          )}
        </group>

        {/* === LEFT ARM (holds tablet or clipboard) === */}
        <group ref={leftArmRef} position={[-0.24, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#dbe6ee" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>

          {/* Glowing sci-fi iPad / tablet gripped in hand */}
          {isTablet && (
            <group position={[0.16, -0.35, 0.04]} rotation={[-0.78, 0.28, 0.08]}>
              <mesh>
                <boxGeometry args={[0.24, 0.17, 0.016]} />
                <meshStandardMaterial color="#16222e" roughness={0.3} metalness={0.75} />
              </mesh>
              <mesh position={[0, 0, 0.01]}>
                <planeGeometry args={[0.21, 0.14]} />
                <meshBasicMaterial color={screenColor} toneMapped={false} transparent opacity={0.82} />
              </mesh>
              {/* Soft glow from tablet without blowing out white coat */}
              <pointLight
                position={[0, 0.05, 0.2]}
                color={screenColor}
                intensity={0.18}
                distance={1.35}
                decay={2}
              />
            </group>
          )}

          {/* Classic clipboard with note sheet */}
          {isClipboard && (
            <group position={[0.15, -0.35, 0.05]} rotation={[-0.82, 0.22, 0.06]}>
              <mesh>
                <boxGeometry args={[0.22, 0.28, 0.018]} />
                <meshStandardMaterial color="#3c2f27" roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.01, 0.011]}>
                <planeGeometry args={[0.185, 0.23]} />
                <meshStandardMaterial color="#e7f1f5" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.12, 0.016]}>
                <boxGeometry args={[0.09, 0.032, 0.015]} />
                <meshStandardMaterial color="#9ab0bd" roughness={0.35} metalness={0.75} />
              </mesh>
            </group>
          )}
        </group>

        {/* === RIGHT ARM (takes notes / taps tablet / operates terminal) === */}
        <group ref={rightArmRef} position={[0.24, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#dbe6ee" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>
          {/* Stylus / pen in hand for note-takers */}
          {isTubeWatcher && (
            <mesh position={[-0.02, -0.38, 0.05]} rotation={[0.9, 0, 0.3]}>
              <cylinderGeometry args={[0.008, 0.006, 0.12, 6]} />
              <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={0.6} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

export function LabScientists() {
  return (
    <group name="lab-scientist-npcs">
      {SCIENTISTS.map((spec) => (
        <ScientistNPC key={spec.id} spec={spec} />
      ))}
    </group>
  );
}
