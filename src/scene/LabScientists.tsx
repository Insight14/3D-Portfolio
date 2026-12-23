import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BREACH_TIMINGS, useLabStore } from '../store';

type ScientistRole = 'tube-tablet' | 'tube-clipboard' | 'console-scan' | 'console-notes';
type FallPose = 'knees' | 'butt' | 'flat-back' | 'flat-front';

interface Waypoint {
  pos: [number, number, number];
  lookAt: [number, number, number];
  dwell: number; // seconds spent there
  mode: 'observe' | 'chat' | 'tube-touch' | 'phone-exit' | 'phone-away' | 'phone-enter';
}

interface ScientistSpec {
  id: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  role: ScientistRole;
  skin: string;
  hair: string;
  shirt: string;
  badgeColor: string;
  glasses?: boolean;
  heightScale?: number;
  phaseOffset: number;
  /** Optional calm patrol/chat loop (leaves tube & home sightline clean) */
  route?: Waypoint[];
  /** Starts the loop after this initial delay (seconds) */
  initialWait?: number;
  /** Is this the NPC who walks out through the door on a phone call ~1/min? */
  phoneWalker?: boolean;
  /** Dramatic collapse pose triggered when the containment glass shatters */
  fallPose: FallPose;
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
    fallPose: 'knees',
    initialWait: 14,
    route: [
      { pos: [-3.35, 0, 1.95], lookAt: [0, 2.25, 0], dwell: 16, mode: 'observe' },
      { pos: [-0.28, 0, 1.66], lookAt: [0, 1.5, 0], dwell: 4.2, mode: 'tube-touch' },
      { pos: [-3.35, 0, 1.95], lookAt: [0, 2.25, 0], dwell: 18, mode: 'observe' },
      { pos: [-4.85, 0, -1.25], lookAt: [-5.85, 1.65, -1.75], dwell: 9, mode: 'chat' },
    ],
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
    fallPose: 'butt',
    initialWait: 20,
    route: [
      { pos: [3.2, 0, -2.65], lookAt: [0, 2.25, 0], dwell: 18, mode: 'observe' },
      { pos: [4.85, 0, -1.85], lookAt: [5.85, 1.65, -1.85], dwell: 10, mode: 'chat' },
      { pos: [3.2, 0, -2.65], lookAt: [0, 2.25, 0], dwell: 16, mode: 'observe' },
      { pos: [3.65, 0, -5.2], lookAt: [5.9, 2.15, -7.8], dwell: 8, mode: 'observe' },
    ],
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
    fallPose: 'flat-back',
    initialWait: 28,
    route: [
      { pos: [-3.3, 0, -4.65], lookAt: [0, 2.25, 0], dwell: 20, mode: 'observe' },
      { pos: [-3.95, 0, -6.55], lookAt: [-4.65, 1.65, -7.05], dwell: 9, mode: 'chat' },
    ],
  },
  {
    // Calmly stands near airlock door; ~once per minute takes a phone call walking out through SECTOR 01!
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
    fallPose: 'knees',
    phoneWalker: true,
    initialWait: 46,
    route: [
      { pos: [3.15, 0, 8.9], lookAt: [0, 2.25, 0], dwell: 54, mode: 'observe' },
      { pos: [0.0, 0, 11.4], lookAt: [0, 1.6, 15.0], dwell: 0.8, mode: 'phone-exit' },
      { pos: [0.0, 0, 15.8], lookAt: [0, 1.6, 17.5], dwell: 5.5, mode: 'phone-away' },
      { pos: [0.0, 0, 11.4], lookAt: [0, 2.25, 0], dwell: 0.6, mode: 'phone-enter' },
    ],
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
    fallPose: 'flat-front',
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
    fallPose: 'butt',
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
    fallPose: 'flat-back',
  },
];

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

function ScientistNPC({ spec }: { spec: ScientistSpec }) {
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const setDoorAutoOpen = useLabStore((s) => s.setDoorAutoOpen);
  const triggerPsychicPulse = useLabStore((s) => s.triggerPsychicPulse);
  const isPanicking = overloadActive || breachPhase === 'sequence';

  const rootRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const phoneRef = useRef<THREE.Mesh>(null);
  const panicBlendRef = useRef(0);

  // Walking & state machine refs (zero React re-renders per frame!)
  const posRef = useRef(new THREE.Vector3(...spec.position));
  const yawRef = useRef(
    Math.atan2(spec.lookAt[0] - spec.position[0], spec.lookAt[2] - spec.position[2])
  );
  const routeIdxRef = useRef(0);
  const dwellTimerRef = useRef(spec.initialWait ?? 10);
  const isMovingRef = useRef(false);
  const doorOpenedByMeRef = useRef(false);
  // Tracks random 1/2/3 tube button presses on each tube-touch visit
  const touchPulsesLeftRef = useRef(0);
  const touchCooldownRef = useRef(0);
  const touchInitializedRef = useRef(false);

  const isTablet = spec.role === 'tube-tablet';
  const isClipboard = spec.role === 'tube-clipboard' || spec.role === 'console-notes';
  const isTubeWatcher = spec.role === 'tube-tablet' || spec.role === 'tube-clipboard';
  const scale = spec.heightScale ?? 1;

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime + spec.phaseOffset;
    const speedMul = reducedMotion ? 0.12 : alarmActive ? 1.45 : 1.0;

    // Panic override during psychic overload OR emergency containment breach!
    panicBlendRef.current = THREE.MathUtils.lerp(
      panicBlendRef.current,
      isPanicking ? 1 : 0,
      Math.min(1, delta * (isPanicking ? 10 : 4.5))
    );
    const p = panicBlendRef.current;

    let currentMode: Waypoint['mode'] = 'observe';
    let walking = false;

    // Advance calm waypoint patrol/chat/phone-call route
    if (spec.route && spec.route.length > 0 && !reducedMotion && !isPanicking) {
      const wp = spec.route[routeIdxRef.current];
      currentMode = wp.mode;
      const targetPos = new THREE.Vector3(...wp.pos);
      const toTarget = targetPos.clone().sub(posRef.current);
      toTarget.y = 0;
      const dist = toTarget.length();

      if (dist > 0.08) {
        walking = true;
        const walkSpeed = wp.mode.startsWith('phone') ? 1.38 : 1.05;
        const step = Math.min(dist, walkSpeed * delta);
        toTarget.normalize();
        posRef.current.addScaledVector(toTarget, step);
        const moveYaw = Math.atan2(toTarget.x, toTarget.z);
        yawRef.current = lerpAngle(yawRef.current, moveYaw, Math.min(1, delta * 5.0));

        // Open SECTOR 01 door automatically when phone-caller nears doorway
        if (spec.phoneWalker && posRef.current.z > 10.6 && posRef.current.z < 15.2) {
          if (!doorOpenedByMeRef.current) {
            doorOpenedByMeRef.current = true;
            setDoorAutoOpen(true);
          }
        }
      } else {
        // Arrived: face waypoint lookAt smoothly
        const lookYaw = Math.atan2(
          wp.lookAt[0] - posRef.current.x,
          wp.lookAt[2] - posRef.current.z
        );
        yawRef.current = lerpAngle(yawRef.current, lookYaw, Math.min(1, delta * 3.8));

        // Close door behind phone-caller once outside or back inside
        if (spec.phoneWalker) {
          if (wp.mode === 'phone-exit' && !doorOpenedByMeRef.current) {
            doorOpenedByMeRef.current = true;
            setDoorAutoOpen(true);
          }
          if ((wp.mode === 'phone-away' || wp.mode === 'observe') && doorOpenedByMeRef.current) {
            doorOpenedByMeRef.current = false;
            setDoorAutoOpen(false);
          }
        }

        // Occasional tube button press / glass touch triggering 1, 2, or 3 random glow pulses!
        if (wp.mode === 'tube-touch') {
          if (!touchInitializedRef.current) {
            touchInitializedRef.current = true;
            touchPulsesLeftRef.current = 1 + Math.floor(Math.random() * 3); // 1, 2, or 3!
            touchCooldownRef.current = 0.35;
          }
          if (touchPulsesLeftRef.current > 0) {
            touchCooldownRef.current -= delta;
            if (touchCooldownRef.current <= 0) {
              triggerPsychicPulse();
              touchPulsesLeftRef.current -= 1;
              touchCooldownRef.current = 0.95 + Math.random() * 0.25;
            }
          }
        }

        dwellTimerRef.current -= delta;
        if (dwellTimerRef.current <= 0) {
          touchInitializedRef.current = false;
          routeIdxRef.current = (routeIdxRef.current + 1) % spec.route.length;
          dwellTimerRef.current = spec.route[routeIdxRef.current].dwell;
        }
      }
    }

    isMovingRef.current = walking;
    const onPhone =
      currentMode === 'phone-exit' || currentMode === 'phone-away' || currentMode === 'phone-enter';
    const touchingTube = currentMode === 'tube-touch' && !walking;
    const chatting = currentMode === 'chat' && !walking;

    if (phoneRef.current) {
      phoneRef.current.visible = onPhone && !isPanicking;
    }

    if (rootRef.current) {
      rootRef.current.position.copy(posRef.current);
      rootRef.current.rotation.y = yawRef.current;
      rootRef.current.rotation.x = 0;
      rootRef.current.rotation.z = 0;
    }

    // === KNOCKDOWN / COLLAPSE POSES when containment glass shatters at SHATTER_AT (6.0s)! ===
    const breachT =
      breachPhase === 'sequence' && breachStartedAt > 0
        ? (performance.now() - breachStartedAt) / 1000
        : -1;
    const isKnockedDown = breachT >= BREACH_TIMINGS.SHATTER_AT;

    if (isKnockedDown && rootRef.current && upperBodyRef.current && headRef.current && leftLegRef.current && rightLegRef.current && leftArmRef.current && rightArmRef.current) {
      const fRaw = THREE.MathUtils.clamp((breachT - BREACH_TIMINGS.SHATTER_AT) / 0.52, 0, 1);
      const f = 1 - Math.pow(1 - fRaw, 3); // snappy ease-out collapse

      // Subtle shockwave knockback away from the shattered tube center [0, 0]
      const awayX = posRef.current.x;
      const awayZ = posRef.current.z;
      const awayLen = Math.max(0.01, Math.hypot(awayX, awayZ));
      const knock = f * 0.42;
      rootRef.current.position.x = posRef.current.x + (awayX / awayLen) * knock;
      rootRef.current.position.z = posRef.current.z + (awayZ / awayLen) * knock;

      if (spec.fallPose === 'knees') {
        rootRef.current.position.y = THREE.MathUtils.lerp(0, -0.58, f);
        rootRef.current.rotation.x = THREE.MathUtils.lerp(0, 0.14, f);
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(0, 1.48, f);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(0, 1.48, f);
        upperBodyRef.current.position.y = 0.96;
        upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(0, 0.25, f);
        upperBodyRef.current.rotation.z = Math.sin(t * 14) * 0.03 * f;
        headRef.current.rotation.set(0.32 * f, Math.sin(t * 10) * 0.14 * f, 0);
        // Hands shielding head while crouching on knees
        leftArmRef.current.rotation.set(-2.5 * f, 0, -0.45 * f);
        rightArmRef.current.rotation.set(-2.5 * f, 0, 0.45 * f);
      } else if (spec.fallPose === 'butt') {
        rootRef.current.position.y = THREE.MathUtils.lerp(0, -0.68, f);
        rootRef.current.rotation.x = THREE.MathUtils.lerp(0, -0.26, f);
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(0, -1.32, f);
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(0, -1.24, f);
        leftLegRef.current.rotation.z = THREE.MathUtils.lerp(0, -0.14, f);
        rightLegRef.current.rotation.z = THREE.MathUtils.lerp(0, 0.14, f);
        upperBodyRef.current.position.y = 0.96;
        upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(0, -0.16, f);
        upperBodyRef.current.rotation.z = Math.sin(t * 8) * 0.025 * f;
        headRef.current.rotation.set(-0.22 * f, Math.sin(t * 9) * 0.1 * f, 0);
        // Arms braced behind/outward on floor
        leftArmRef.current.rotation.set(0.55 * f, 0, -0.35 * f);
        rightArmRef.current.rotation.set(0.55 * f, 0, 0.35 * f);
      } else if (spec.fallPose === 'flat-back') {
        rootRef.current.position.y = THREE.MathUtils.lerp(0, 0.18, f);
        rootRef.current.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, f);
        leftLegRef.current.rotation.set(0, 0, -0.14 * f);
        rightLegRef.current.rotation.set(0, 0, 0.16 * f);
        upperBodyRef.current.position.y = 0.96;
        upperBodyRef.current.rotation.set(0, 0, 0);
        headRef.current.rotation.set(0, 0.25 * f, 0.12 * f);
        leftArmRef.current.rotation.set(-0.25 * f, 0, -0.95 * f);
        rightArmRef.current.rotation.set(-0.25 * f, 0, 0.95 * f);
      } else {
        // 'flat-front' prone face-down
        rootRef.current.position.y = THREE.MathUtils.lerp(0, 0.18, f);
        rootRef.current.rotation.x = THREE.MathUtils.lerp(0, Math.PI / 2, f);
        leftLegRef.current.rotation.set(0, 0, -0.1 * f);
        rightLegRef.current.rotation.set(0, 0, 0.1 * f);
        upperBodyRef.current.position.y = 0.96;
        upperBodyRef.current.rotation.set(0, 0, 0);
        headRef.current.rotation.set(-0.25 * f, -0.35 * f, 0);
        leftArmRef.current.rotation.set(-2.3 * f, 0, -0.42 * f);
        rightArmRef.current.rotation.set(-2.2 * f, 0, 0.42 * f);
      }
      return;
    }

    // Leg swing stride when walking
    const stride = walking && !isPanicking ? Math.sin(t * 6.5) * 0.42 : 0;
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
        leftLegRef.current.rotation.x,
        stride,
        Math.min(1, delta * 10)
      );
      leftLegRef.current.rotation.z = 0;
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
        rightLegRef.current.rotation.x,
        -stride,
        Math.min(1, delta * 10)
      );
      rightLegRef.current.rotation.z = 0;
    }

    if (upperBodyRef.current) {
      const strideBob = walking ? Math.abs(Math.sin(t * 6.5)) * 0.025 : 0;
      const normalY = 0.96 + Math.sin(t * 1.15 * speedMul) * 0.008 + strideBob;
      const panicY = 0.91 + Math.abs(Math.sin(t * 16.0)) * 0.015;
      upperBodyRef.current.position.y = THREE.MathUtils.lerp(normalY, panicY, p);
      upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(
        Math.sin(t * 0.42 * speedMul) * 0.016,
        Math.sin(t * 22.0) * 0.045,
        p
      );
      upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(
        walking ? 0.04 : Math.sin(t * 0.5 * speedMul) * 0.012,
        0.18,
        p
      );
    }

    if (headRef.current) {
      let nx = 0, ny = 0, nz = 0;
      if (onPhone) {
        nx = Math.sin(t * 1.2) * 0.07;
        ny = Math.sin(t * 0.85) * 0.16;
        nz = 0.08 + Math.sin(t * 1.1) * 0.05;
      } else if (chatting) {
        // Conversational nodding & subtle tilts
        nx = Math.sin(t * 2.1) * 0.1;
        ny = Math.sin(t * 0.9) * 0.14;
        nz = Math.sin(t * 1.3) * 0.08;
      } else if (walking) {
        nx = -0.05;
        ny = Math.sin(t * 1.1) * 0.08;
        nz = 0;
      } else if (isTubeWatcher) {
        const gazeCycle = Math.sin(t * 0.55 * speedMul);
        nx = alarmActive ? -0.18 : THREE.MathUtils.clamp(gazeCycle * 0.6 + 0.15, -0.22, 0.42);
        ny = Math.sin(t * 0.37 * speedMul) * 0.18;
        nz = Math.sin(t * 0.48 * speedMul + 0.6) * 0.1;
      } else {
        nx = -0.14 + Math.sin(t * 0.62 * speedMul) * 0.08;
        ny = Math.sin(t * 0.52 * speedMul) * 0.24;
        nz = Math.sin(t * 0.41 * speedMul + 1.1) * 0.09;
      }
      headRef.current.rotation.x = THREE.MathUtils.lerp(nx, 0.12 + Math.sin(t * 15) * 0.06, p);
      headRef.current.rotation.y = THREE.MathUtils.lerp(ny, Math.sin(t * 18.0) * 0.35, p);
      headRef.current.rotation.z = THREE.MathUtils.lerp(nz, Math.cos(t * 14.0) * 0.12, p);
    }

    if (rightArmRef.current) {
      let rx = -0.68, ry = 0.12, rz = 0;
      if (onPhone) {
        // Hold phone up right beside ear!
        rx = -2.15;
        ry = -0.25;
        rz = 0.36;
      } else if (touchingTube) {
        // Reach right arm forward to tap the front button / glass tube!
        const tap = touchPulsesLeftRef.current > 0 ? Math.sin(t * 7.0) * 0.12 : 0;
        rx = -1.55 + tap;
        ry = 0.08;
        rz = 0;
      } else if (chatting) {
        // Expressive conversational hand gesturing
        rx = -1.05 + Math.sin(t * 3.1) * 0.22;
        ry = 0.2 + Math.cos(t * 2.2) * 0.18;
      } else if (walking) {
        rx = stride * 0.65;
        ry = 0;
      } else if (isTubeWatcher) {
        rx = -0.92 + Math.sin(t * 2.2 * speedMul) * 0.07;
        ry = 0.26 + Math.cos(t * 1.4 * speedMul) * 0.06;
      } else {
        rx = -0.68 + Math.sin(t * 1.6 * speedMul) * 0.08;
        ry = 0.12 + Math.sin(t * 0.9 * speedMul) * 0.08;
      }
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rx, -2.65 + Math.sin(t * 20) * 0.08, p);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(ry, 0.0, p);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rz, 0.48, p);
    }

    if (leftArmRef.current) {
      let lx = -0.58, ly = -0.1, lz = 0;
      if (walking && !onPhone) {
        lx = -stride * 0.6;
        ly = 0;
      } else if (isTablet || isClipboard) {
        lx = -0.95 + Math.sin(t * 0.55 * speedMul) * 0.035;
        ly = -0.22;
      } else {
        lx = -0.58 + Math.cos(t * 1.2 * speedMul) * 0.05;
        ly = -0.1;
      }
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(lx, -2.65 + Math.cos(t * 21) * 0.08, p);
      leftArmRef.current.rotation.y = THREE.MathUtils.lerp(ly, 0.0, p);
      leftArmRef.current.rotation.z = THREE.MathUtils.lerp(lz, -0.48, p);
    }
  });

  const screenColor = overloadActive ? '#b86eff' : alarmActive ? '#ff4d5c' : '#46e6ff';

  return (
    <group ref={rootRef} name={`scientist-${spec.id}`} position={spec.position} scale={scale}>
      {/* === ARTICULATED LEGS & SHOES (pivot at hip y=0.82) === */}
      <group ref={leftLegRef} position={[-0.1, 0.82, 0]}>
        <mesh position={[0, -0.37, 0]} castShadow>
          <cylinderGeometry args={[0.072, 0.058, 0.78, 10]} />
          <meshStandardMaterial color="#23303d" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.775, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.22]} />
          <meshStandardMaterial color="#18212b" roughness={0.62} />
        </mesh>
      </group>
      <group ref={rightLegRef} position={[0.1, 0.82, 0]}>
        <mesh position={[0, -0.37, 0]} castShadow>
          <cylinderGeometry args={[0.072, 0.058, 0.78, 10]} />
          <meshStandardMaterial color="#23303d" roughness={0.78} />
        </mesh>
        <mesh position={[0, -0.775, 0.04]} castShadow>
          <boxGeometry args={[0.11, 0.09, 0.22]} />
          <meshStandardMaterial color="#18212b" roughness={0.62} />
        </mesh>
      </group>

      {/* Lower lab-coat skirt flare */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.175, 0.23, 0.54, 16]} />
        <meshStandardMaterial color="#cfdce6" roughness={0.76} metalness={0.04} />
      </mesh>

      {/* === UPPER BODY === */}
      <group ref={upperBodyRef} position={[0, 0.96, 0]}>
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.205, 0.175, 0.5, 16]} />
          <meshStandardMaterial color="#d8e4ec" roughness={0.74} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.46, 0]} scale={[1.15, 0.55, 0.78]} castShadow>
          <sphereGeometry args={[0.195, 14, 10]} />
          <meshStandardMaterial color="#dce8f0" roughness={0.74} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.28, 0.168]}>
          <boxGeometry args={[0.1, 0.38, 0.03]} />
          <meshStandardMaterial color={spec.shirt} roughness={0.7} />
        </mesh>
        {[-0.072, 0.072].map((lx) => (
          <mesh key={lx} position={[lx, 0.33, 0.178]} rotation={[0, 0, lx > 0 ? -0.18 : 0.18]}>
            <boxGeometry args={[0.045, 0.28, 0.018]} />
            <meshStandardMaterial color="#edf4f8" roughness={0.72} />
          </mesh>
        ))}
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
          <mesh castShadow>
            <sphereGeometry args={[0.125, 16, 14]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.04, -0.02]} castShadow>
            <sphereGeometry args={[0.131, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={spec.hair} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.01, -0.078]}>
            <boxGeometry args={[0.19, 0.12, 0.09]} />
            <meshStandardMaterial color={spec.hair} roughness={0.82} />
          </mesh>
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

        {/* === LEFT ARM === */}
        <group ref={leftArmRef} position={[-0.24, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#dbe6ee" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>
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
              <pointLight position={[0, 0.05, 0.2]} color={screenColor} intensity={0.18} distance={1.35} decay={2} />
            </group>
          )}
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

        {/* === RIGHT ARM (stylus or glowing phone!) === */}
        <group ref={rightArmRef} position={[0.24, 0.44, 0]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <cylinderGeometry args={[0.056, 0.048, 0.34, 10]} />
            <meshStandardMaterial color="#dbe6ee" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color={spec.skin} roughness={0.62} />
          </mesh>
          {isTubeWatcher && (
            <mesh position={[-0.02, -0.38, 0.05]} rotation={[0.9, 0, 0.3]}>
              <cylinderGeometry args={[0.008, 0.006, 0.12, 6]} />
              <meshStandardMaterial color={screenColor} emissive={screenColor} emissiveIntensity={0.6} />
            </mesh>
          )}
          {/* Glowing smartphone shown only during the ~1/min phone-call exit! */}
          <mesh ref={phoneRef} visible={false} position={[-0.04, -0.37, 0.03]} rotation={[0.2, 0.4, 0]}>
            <boxGeometry args={[0.07, 0.13, 0.016]} />
            <meshBasicMaterial color="#70ecff" toneMapped={false} />
          </mesh>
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
