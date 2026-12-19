import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore } from '../store';
import { profile } from '../content';

const ORBITRON_URL = '/fonts/orbitron-700.woff';
const MONO_URL = '/fonts/share-tech-mono-400.woff';

const holoBackFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float scan = sin(vUv.y * 110.0 - uTime * 2.5) * 0.5 + 0.5;
    float edgeX = smoothstep(0.0, 0.035, vUv.x) * smoothstep(1.0, 0.965, vUv.x);
    float edgeY = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
    float border = (1.0 - edgeX * edgeY);
    vec3 darkBg = vec3(0.012, 0.048, 0.088);
    vec3 col = mix(darkBg, uColor, border * 0.85 + scan * 0.04);
    float alpha = (0.86 + border * 0.14) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

const holoBackVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

interface LabelCardProps {
  position: [number, number, number];
  rotation: [number, number, number];
  align: 'left' | 'right';
  kicker: string;
  headline: string;
  subline1: string;
  subline2: string;
  isRight?: boolean;
}

function HoloLabelCard({
  position,
  rotation,
  align,
  kicker,
  headline,
  subline1,
  subline2,
  isRight = false,
}: LabelCardProps) {
  const activePanel = useLabStore((s) => s.activePanel);
  const introState = useLabStore((s) => s.introState);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const groupRef = useRef<THREE.Group>(null);
  const opacityRef = useRef(0);
  const revealStartRef = useRef<number | null>(null);

  const backMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: holoBackVertex,
        fragmentShader: holoBackFragment,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color('#46e6ff') },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  );

  const textRefs = useRef<Array<any>>([]);
  const barMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const lineMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock, camera }, delta) => {
    const t = clock.elapsedTime;
    // Fade side cards away smoothly when orbiting away from the front view so they don't block the tube
    const camAngle = Math.abs(Math.atan2(camera.position.x, Math.max(0.001, camera.position.z)));
    const inFrontArc = camera.position.z > 0.5 && camAngle < 0.72;
    const angleFade = inFrontArc ? THREE.MathUtils.smoothstep(0.72 - camAngle, 0, 0.25) : 0;
    const shouldShow = activePanel === null && introState !== 'loading' && inFrontArc;

    if (shouldShow && revealStartRef.current === null) {
      revealStartRef.current = t;
    }

    const targetOp = shouldShow ? angleFade : 0;
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, targetOp, Math.min(1, delta * 5.0));

    // Brief subtle flicker on reveal
    let flicker = 1;
    if (!reducedMotion && overloadActive) {
      flicker = Math.sin(t * 51.0 + (isRight ? 1.7 : 0)) > -0.2 ? 1.0 : 0.12;
    } else if (!reducedMotion && revealStartRef.current !== null) {
      const elapsed = t - revealStartRef.current;
      if (elapsed < 0.7) {
        flicker = elapsed < 0.15 ? 0.3 : elapsed < 0.25 ? 0.95 : elapsed < 0.34 ? 0.45 : 1.0;
      }
    }

    const op = opacityRef.current * flicker;
    const accent = overloadActive ? '#a855ff' : alarmActive ? '#ff4554' : '#46e6ff';
    backMat.uniforms.uTime.value = t;
    backMat.uniforms.uOpacity.value = op;
    backMat.uniforms.uColor.value.set(accent);

    textRefs.current.forEach((tr) => {
      if (tr && tr.material) {
        tr.material.opacity = op;
        tr.material.transparent = true;
      }
    });

    if (barMatRef.current) barMatRef.current.opacity = op * 0.95;
    if (lineMatRef.current) lineMatRef.current.opacity = op * 0.65;

    if (groupRef.current) {
      groupRef.current.visible = op > 0.01;
      const bob = reducedMotion ? 0 : Math.sin(t * 0.8 + (isRight ? 1.5 : 0)) * 0.025;
      groupRef.current.position.y = position[1] + bob;
    }
  });

  const anchorX = align === 'right' ? 'right' : 'left';
  const textX = align === 'right' ? 1.02 : -1.02;
  const accentColor = alarmActive ? '#ff4d5c' : '#46e6ff';

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {/* Crisp translucent dark teal backing plane */}
      <mesh material={backMat}>
        <planeGeometry args={[2.28, 0.92]} />
      </mesh>

      {/* Crisp thin accent bar */}
      <mesh position={[align === 'right' ? 1.11 : -1.11, 0, 0.008]}>
        <planeGeometry args={[0.028, 0.78]} />
        <meshBasicMaterial
          ref={barMatRef}
          color={accentColor}
          toneMapped={false}
          transparent
          opacity={0.95}
        />
      </mesh>

      {/* Connecting pointer line toward the tube */}
      <mesh position={[align === 'right' ? 1.35 : -1.35, -0.18, -0.01]}>
        <planeGeometry args={[0.46, 0.012]} />
        <meshBasicMaterial
          ref={lineMatRef}
          color={accentColor}
          toneMapped={false}
          transparent
          opacity={0.65}
        />
      </mesh>

      <Text
        ref={(el) => { textRefs.current[0] = el; }}
        position={[textX, 0.26, 0.02]}
        font={MONO_URL}
        fontSize={0.088}
        letterSpacing={0.18}
        anchorX={anchorX}
        anchorY="middle"
        color={accentColor}
      >
        {kicker}
        <meshBasicMaterial color={accentColor} toneMapped={false} transparent opacity={1} />
      </Text>

      <Text
        ref={(el) => { textRefs.current[1] = el; }}
        position={[textX, 0.055, 0.02]}
        font={ORBITRON_URL}
        fontSize={isRight ? 0.14 : 0.165}
        letterSpacing={0.06}
        anchorX={anchorX}
        anchorY="middle"
        color="#f2fcff"
      >
        {headline}
        <meshBasicMaterial color="#e8fbff" toneMapped={false} transparent opacity={1} />
      </Text>

      <Text
        ref={(el) => { textRefs.current[2] = el; }}
        position={[textX, -0.15, 0.02]}
        font={MONO_URL}
        fontSize={0.085}
        letterSpacing={0.1}
        anchorX={anchorX}
        anchorY="middle"
        color="#b8e9f7"
      >
        {subline1}
        <meshBasicMaterial color="#b8e9f7" toneMapped={false} transparent opacity={1} />
      </Text>

      <Text
        ref={(el) => { textRefs.current[3] = el; }}
        position={[textX, -0.3, 0.02]}
        font={MONO_URL}
        fontSize={0.08}
        letterSpacing={0.12}
        anchorX={anchorX}
        anchorY="middle"
        color={accentColor}
      >
        {subline2}
        <meshBasicMaterial color={accentColor} toneMapped={false} transparent opacity={0.95} />
      </Text>
    </group>
  );
}

export function TubeLabels() {
  return (
    <group name="tube-side-labels">
      <HoloLabelCard
        position={[-2.36, 3.16, 0.42]}
        rotation={[0, 0.18, 0]}
        align="right"
        kicker="SPECIMEN"
        headline={profile.displayName}
        subline1={`ID ${profile.specimenId} · STATUS: ${profile.status}`}
        subline2="PLANO, TX · B.S. CS"
      />
      <HoloLabelCard
        position={[2.36, 3.16, 0.42]}
        rotation={[0, -0.18, 0]}
        align="left"
        kicker="CLASSIFICATION"
        headline="UT DALLAS"
        subline1="SOFTWARE DEVELOPER"
        subline2="AI ENGINEER · STATS MINOR"
        isRight
      />
    </group>
  );
}
