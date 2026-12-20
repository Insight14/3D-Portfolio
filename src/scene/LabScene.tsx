import { Suspense, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, useProgress } from '@react-three/drei';
import { useControls } from 'leva';
import * as THREE from 'three';
import { HeroTube } from './HeroTube';
import { LabRoom } from './LabRoom';
import { LabScientists } from './LabScientists';
import { TubeLabels } from './TubeLabels';
import { Workstation } from './Workstation';
import { CameraRig } from './CameraRig';
import { PostFX } from './PostFX';
import { DallasSkyline } from './DallasSkyline';
import { CyberTower } from './CyberTower';
import { WORKSTATIONS } from '../sceneConfig';
import { useLabStore } from '../store';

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
  const windowView = useLabStore((s) => s.windowView);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const shakeGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!shakeGroupRef.current) return;
    if (overloadActive && !reducedMotion) {
      const t = clock.elapsedTime;
      const amp = 0.085;
      shakeGroupRef.current.position.set(
        Math.sin(t * 53.0) * amp + Math.cos(t * 37.0) * amp * 0.4,
        Math.cos(t * 47.0) * amp * 0.7,
        Math.sin(t * 41.0) * amp * 0.5
      );
      shakeGroupRef.current.rotation.z = Math.sin(t * 31.0) * 0.008;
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

        {/* Giant Cyber "SR" Skyscraper visible when looking behind you in outside window view */}
        {windowView && <CyberTower />}

        {/* Lab interior hides cleanly while outside viewing 360° Dallas + SR Skyscraper */}
        <group ref={shakeGroupRef} name="room-shake-root" visible={!windowView}>
          <LabRoom />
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
