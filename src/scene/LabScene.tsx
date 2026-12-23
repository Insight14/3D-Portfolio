import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, useProgress } from '@react-three/drei';
import { useControls } from 'leva';
import * as THREE from 'three';
import { HeroTube } from './HeroTube';
import { LabRoom } from './LabRoom';
import { LabScientists } from './LabScientists';
import { EmergencyButton } from './EmergencyButton';
import { BreachEffects } from './BreachEffects';
import { TubeLabels } from './TubeLabels';
import { Workstation } from './Workstation';
import { CameraRig } from './CameraRig';
import { PostFX } from './PostFX';
import { DallasSkyline } from './DallasSkyline';
import { CyberTower } from './CyberTower';
import { WORKSTATIONS } from '../sceneConfig';
import { BREACH_TIMINGS, useLabStore } from '../store';

function ProgressWatcher() {
  const { active, progress } = useProgress();
  const introState = useLabStore((s) => s.introState);
  const setIntroState = useLabStore((s) => s.setIntroState);

  useEffect(() => {
    if (introState === 'loading' && !active && progress >= 99) {
      const id = window.setTimeout(() => setIntroState('reveal'), 260);
      return () => window.clearTimeout(id);
    }
  }, [active, progress, introState, setIntroState]);

  return null;
}

export function LabScene() {
  const debugOpen = useLabStore((s) => s.debugOpen);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const windowView = useLabStore((s) => s.windowView);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const shakeGroupRef = useRef<THREE.Group>(null);
  const cyberGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const inBreach = breachPhase === 'sequence' && breachStartedAt > 0;
    const breachT = inBreach ? (performance.now() - breachStartedAt) / 1000 : -1;
    const showExterior = windowView || (inBreach && breachT >= BREACH_TIMINGS.EXTERIOR_AT - 0.08);

    if (cyberGroupRef.current) {
      cyberGroupRef.current.visible = showExterior;
    }

    if (!shakeGroupRef.current) return;
    shakeGroupRef.current.visible = !showExterior;

    if (reducedMotion) {
      shakeGroupRef.current.position.set(0, 0, 0);
      shakeGroupRef.current.rotation.z = 0;
      return;
    }

    let amp = 0;
    let rotAmp = 0;
    if (inBreach && !showExterior) {
      if (breachT < BREACH_TIMINGS.SHATTER_AT) {
        // Escalate noticeably EVERY SECOND: slow rumble -> violent quake right before shatter!
        const secStep = Math.floor(Math.min(5, breachT));
        amp = 0.018 + secStep * 0.052 + (breachT / BREACH_TIMINGS.SHATTER_AT) * 0.08;
        rotAmp = 0.002 + secStep * 0.0042;
      } else if (breachT < BREACH_TIMINGS.SHATTER_AT + 0.55) {
        // Huge glass/armor shatter jolt
        amp = 0.42 * (1 - (breachT - BREACH_TIMINGS.SHATTER_AT) / 0.55);
        rotAmp = 0.025;
      } else if (breachT >= BREACH_TIMINGS.BUBBLE_START_AT && breachT < BREACH_TIMINGS.BLAST_AT) {
        // Deep building-power rumble rising into explosion
        const p = (breachT - BREACH_TIMINGS.BUBBLE_START_AT) / (BREACH_TIMINGS.BLAST_AT - BREACH_TIMINGS.BUBBLE_START_AT);
        amp = 0.02 + Math.pow(p, 1.8) * 0.28;
        rotAmp = 0.002 + p * 0.014;
      } else if (breachT >= BREACH_TIMINGS.BLAST_AT) {
        amp = 0.52;
        rotAmp = 0.03;
      }
    } else if (overloadActive) {
      amp = 0.085;
      rotAmp = 0.008;
    }

    if (amp > 0.001) {
      shakeGroupRef.current.position.set(
        Math.sin(t * 53.0) * amp + Math.cos(t * 37.0) * amp * 0.4,
        Math.cos(t * 47.0) * amp * 0.72,
        Math.sin(t * 41.0) * amp * 0.5
      );
      shakeGroupRef.current.rotation.z = Math.sin(t * 31.0) * rotAmp;
    } else {
      shakeGroupRef.current.position.set(0, 0, 0);
      shakeGroupRef.current.rotation.z = 0;
    }
  });

  const tuning = useControls('Lab Tuning', {
    waterAlpha: { value: 0.11, min: 0.04, max: 0.5, step: 0.01 },
    bubbleCount: { value: 250, min: 40, max: 400, step: 10 },
    bubbleSpeed: { value: 1.0, min: 0.2, max: 3.0, step: 0.05 },
    glassOpacity: { value: 0.11, min: 0.04, max: 0.4, step: 0.01 },
    bobAmplitude: { value: 0.085, min: 0, max: 0.2, step: 0.005 },
    innerLightIntensity: { value: 4.5, min: 1, max: 14, step: 0.2 },
    emissiveTint: { value: 0.14, min: 0, max: 0.5, step: 0.01 },
    bloomIntensity: { value: 0.78, min: 0, max: 2.0, step: 0.05 },
  });

  return (
    <>
      <color attach="background" args={[alarmActive ? '#140407' : '#050b14']} />

      {/* Procedural sci-fi studio reflections (zero external HDR download needed!) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.68}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color={alarmActive ? '#ff5560' : '#a8efff'}
          position={[0, 6, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 10, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color={alarmActive ? '#ff3444' : '#46e6ff'}
          position={[-8, 3, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[12, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color={alarmActive ? '#ff3444' : '#46e6ff'}
          position={[8, 3, 2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[12, 4, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.0}
          color="#d8f6ff"
          position={[0, 2, 9]}
          scale={5}
        />
      </Environment>

      <Suspense fallback={null}>
        {/* Exterior Downtown Dallas skyline always visible (from inside window AND outside 360°!) */}
        <DallasSkyline />

        {/* Giant Cyber "SR" Skyscraper visible in outside window view & exterior breach escape shot */}
        <group ref={cyberGroupRef} visible={windowView}>
          <CyberTower />
        </group>

        {/* Exterior SR Tower blast & Mewtwo flying away into Downtown Dallas */}
        <BreachEffects />

        {/* Lab interior hides cleanly while outside viewing 360° Dallas + SR Skyscraper */}
        <group ref={shakeGroupRef} name="room-shake-root" visible={!windowView}>
          <LabRoom />
          <EmergencyButton />
          <LabScientists />
          <HeroTube tuning={tuning} />
          <TubeLabels />
          {WORKSTATIONS.map((ws) => (
            <Workstation key={ws.id} config={ws} />
          ))}
        </group>
        <ProgressWatcher />
      </Suspense>

      <CameraRig />
      <PostFX bloomIntensity={tuning.bloomIntensity} />
    </>
  );
}
