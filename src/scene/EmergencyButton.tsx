import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore } from '../store';

const ORBITRON_URL = '/fonts/orbitron-700.woff';
const MONO_URL = '/fonts/share-tech-mono-400.woff';

function createHazardStripeTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#141a20';
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = '#f0a828';
  for (let x = -48; x < 300; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x + 14, 48);
    ctx.lineTo(x + 30, 0);
    ctx.lineTo(x + 16, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Wall-mounted emergency containment purge button encased behind a hinged clear glass cover.
 * Mounted cleanly on the left corridor wall between the architectural ribs at z = -1.0 and z = 2.4.
 * Click 1: lifts hinged glass safety cover.
 * Click 2: presses the armed red dome button and launches the full containment breach finale!
 */
export function EmergencyButton() {
  const breachPhase = useLabStore((s) => s.breachPhase);
  const hoveredEmergencyBtn = useLabStore((s) => s.hoveredEmergencyBtn);
  const setHoveredEmergencyBtn = useLabStore((s) => s.setHoveredEmergencyBtn);
  const clickEmergencyButton = useLabStore((s) => s.clickEmergencyButton);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const coverPivotRef = useRef<THREE.Group>(null);
  const buttonRef = useRef<THREE.Mesh>(null);
  const buttonMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ledMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);

  const coverAngleRef = useRef(0);
  const pressDepthRef = useRef(0);

  const hazardTex = useMemo(() => createHazardStripeTex(), []);
  useEffect(() => () => hazardTex.dispose(), [hazardTex]);

  const isArmed = breachPhase === 'cover_open';
  const isSequence = breachPhase === 'sequence' || breachPhase === 'closed';

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const targetAngle = isArmed || isSequence ? -1.96 : 0; // swings cleanly upward ~112°
    coverAngleRef.current = THREE.MathUtils.lerp(
      coverAngleRef.current,
      targetAngle,
      Math.min(1, delta * (reducedMotion ? 16 : 6.5))
    );
    if (coverPivotRef.current) {
      coverPivotRef.current.rotation.x = coverAngleRef.current;
    }

    const targetDepth = isSequence ? -0.048 : 0;
    pressDepthRef.current = THREE.MathUtils.lerp(
      pressDepthRef.current,
      targetDepth,
      Math.min(1, delta * 14)
    );
    if (buttonRef.current) {
      buttonRef.current.position.z = 0.088 + pressDepthRef.current;
    }

    const pulse = isArmed
      ? 1.55 + Math.sin(t * 7.5) * 0.55
      : isSequence
      ? 2.8 + Math.sin(t * 22) * 0.8
      : hoveredEmergencyBtn
      ? 1.25
      : 0.72 + Math.sin(t * 2.1) * 0.16;

    if (buttonMatRef.current) {
      buttonMatRef.current.emissiveIntensity = pulse;
    }
    if (ledMatRef.current) {
      ledMatRef.current.color.set(
        isArmed || isSequence ? '#ff2436' : hoveredEmergencyBtn ? '#ff6470' : '#ff3a48'
      );
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = isArmed
        ? 4.2 + Math.sin(t * 7.5) * 1.4
        : isSequence
        ? 7.5
        : hoveredEmergencyBtn
        ? 2.8
        : 1.85;
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    if (breachPhase === 'idle' || breachPhase === 'cover_open') {
      clickEmergencyButton();
    }
  };

  return (
    <group
      name="emergency-purge-button"
      position={[-8.9, 1.66, 0.7]}
      rotation={[0, Math.PI / 2, 0]}
    >
      {/* Heavy gunmetal wall backing plate */}
      <mesh position={[0, 0, 0.025]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 0.92, 0.06]} />
        <meshStandardMaterial color="#18222d" roughness={0.44} metalness={0.72} />
      </mesh>
      {/* Inner recessed housing frame */}
      <mesh position={[0, -0.05, 0.055]} castShadow>
        <boxGeometry args={[0.56, 0.56, 0.08]} />
        <meshStandardMaterial color="#273442" roughness={0.38} metalness={0.62} />
      </mesh>

      {/* Corner mounting bolts */}
      {[
        [-0.29, 0.41],
        [0.29, 0.41],
        [-0.29, -0.41],
        [0.29, -0.41],
      ].map(([bx, by], i) => (
        <mesh key={i} position={[bx, by, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.018, 6]} />
          <meshStandardMaterial color="#7a90a2" roughness={0.35} metalness={0.85} />
        </mesh>
      ))}

      {/* Hazard stripe trim bars */}
      <mesh position={[0, 0.42, 0.058]}>
        <planeGeometry args={[0.62, 0.065]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.42, 0.058]}>
        <planeGeometry args={[0.62, 0.065]} />
        <meshStandardMaterial map={hazardTex} roughness={0.5} />
      </mesh>

      {/* Top warning signage */}
      <mesh position={[0, 0.305, 0.06]}>
        <planeGeometry args={[0.58, 0.13]} />
        <meshStandardMaterial color="#2b0c12" roughness={0.45} />
      </mesh>
      <Text
        position={[0, 0.328, 0.065]}
        font={ORBITRON_URL}
        fontSize={0.056}
        letterSpacing={0.1}
        anchorX="center"
        anchorY="middle"
        color="#ff5a66"
      >
        EMERGENCY
        <meshBasicMaterial color="#ff5a66" toneMapped={false} />
      </Text>
      <Text
        position={[0, 0.278, 0.065]}
        font={MONO_URL}
        fontSize={0.03}
        letterSpacing={0.14}
        anchorX="center"
        anchorY="middle"
        color="#ffd2a6"
      >
        {isArmed ? 'ARMED // PRESS AGAIN' : 'CONTAINMENT PURGE'}
        <meshBasicMaterial color={isArmed ? '#fff06a' : '#ffd2a6'} toneMapped={false} />
      </Text>

      {/* Glowing red status beacon LED bar right above button */}
      <mesh position={[0, 0.215, 0.095]}>
        <boxGeometry args={[0.14, 0.025, 0.02]} />
        <meshBasicMaterial ref={ledMatRef} color="#ff3a48" toneMapped={false} />
      </mesh>

      {/* Industrial yellow/dark collar surrounding the red button */}
      <mesh position={[0, -0.05, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.19, 0.21, 0.05, 28]} />
        <meshStandardMaterial color="#1a2128" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, -0.05, 0.105]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.175, 0.012, 10, 28]} />
        <meshStandardMaterial color="#f0a828" roughness={0.4} metalness={0.45} />
      </mesh>

      {/* Large chunky translucent glowing RED dome push-button */}
      <mesh
        ref={buttonRef}
        position={[0, -0.05, 0.088]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[0.15, 0.158, 0.095, 28]} />
        <meshStandardMaterial
          ref={buttonMatRef}
          color="#d90d1f"
          emissive="#ff1428"
          emissiveIntensity={0.8}
          roughness={0.18}
          metalness={0.12}
          toneMapped={false}
        />
      </mesh>

      {/* Subtle rounded glowing top cap on button */}
      <mesh position={[0, -0.05, 0.132]} scale={[1, 1, 0.26]}>
        <sphereGeometry args={[0.146, 20, 12]} />
        <meshBasicMaterial
          color={isArmed || isSequence ? '#ff4252' : '#e6182c'}
          toneMapped={false}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Bottom hinge bracket label (positioned cleanly below the button housing frame) */}
      <Text
        position={[0, -0.358, 0.066]}
        font={MONO_URL}
        fontSize={0.028}
        letterSpacing={0.12}
        anchorX="center"
        anchorY="middle"
        color="#d8e9f2"
      >
        {isArmed ? 'CLICK RED BUTTON' : 'LIFT GLASS COVER'}
        <meshBasicMaterial color="#d8e9f2" toneMapped={false} />
      </Text>

      {/* === HINGED CLEAR GLASS SAFETY COVER (pivots from top edge y = 0.21) === */}
      <group ref={coverPivotRef} position={[0, 0.20, 0.115]}>
        {/* Top metal hinge pin */}
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.44, 10]} />
          <meshStandardMaterial color="#8fa5b8" roughness={0.28} metalness={0.88} />
        </mesh>

        {/* Clear acrylic/glass front panel covering the button */}
        <mesh position={[0, -0.245, 0.085]}>
          <boxGeometry args={[0.48, 0.49, 0.02]} />
          <meshPhysicalMaterial
            color="#d8f4ff"
            transparent
            opacity={0.26}
            roughness={0.06}
            metalness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.6}
            depthWrite={false}
          />
        </mesh>
        {/* Left & right side glass guards */}
        {[-0.23, 0.23].map((gx) => (
          <mesh key={gx} position={[gx, -0.245, 0.04]}>
            <boxGeometry args={[0.02, 0.49, 0.095]} />
            <meshPhysicalMaterial
              color="#c8eeff"
              transparent
              opacity={0.32}
              roughness={0.08}
              metalness={0.1}
              depthWrite={false}
            />
          </mesh>
        ))}
        {/* Bottom glass lip & lift handle tab */}
        <mesh position={[0, -0.485, 0.048]}>
          <boxGeometry args={[0.48, 0.025, 0.095]} />
          <meshStandardMaterial color="#7e94a8" roughness={0.32} metalness={0.8} />
        </mesh>
        {/* Diagonal red/white frame trim on glass cover edge */}
        <mesh position={[0, -0.47, 0.098]}>
          <boxGeometry args={[0.46, 0.032, 0.015]} />
          <meshBasicMaterial color="#ff5560" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.015, 0.098]}>
          <boxGeometry args={[0.46, 0.022, 0.015]} />
          <meshBasicMaterial color="#b4e8ff" toneMapped={false} transparent opacity={0.65} />
        </mesh>
      </group>

      {/* Ambient red beacon glint washing onto the wall and floor */}
      <pointLight
        ref={glowLightRef}
        position={[0, 0.05, 0.55]}
        color="#ff2838"
        intensity={1.85}
        distance={5.8}
        decay={1.8}
      />

      {/* Generous invisible click hitbox spanning the entire button box */}
      {!isSequence && (
        <mesh
          position={[0, 0, 0.14]}
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredEmergencyBtn(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredEmergencyBtn(false);
            document.body.style.cursor = 'grab';
          }}
        >
          <boxGeometry args={[0.78, 1.02, 0.34]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
