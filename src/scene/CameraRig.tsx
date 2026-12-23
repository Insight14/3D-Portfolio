import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';
import { HOME_CAMERA, INTRO_CAMERA, ROOM, WORKSTATION_BY_ID } from '../sceneConfig';
import { BREACH_TIMINGS, useLabStore } from '../store';

// Numeric ACTION constants from camera-controls
const ACTION_NONE = 0;
const ACTION_ROTATE = 1;
const ACTION_DOLLY = 16;
const ACTION_TOUCH_ROTATE = 64;
const ACTION_TOUCH_DOLLY_ROTATE = 32768;

const ROOM_HALF_X = ROOM.width / 2 - 1.35; // keep safely inside side walls
const ROOM_HALF_Z = ROOM.length / 2 - 2.35; // keep safely inside front/back walls

export function CameraRig() {
  const controlsRef = useRef<CameraControls>(null);
  const { camera, gl } = useThree();

  const activePanel = useLabStore((s) => s.activePanel);
  const panelArrived = useLabStore((s) => s.panelArrived);
  const windowView = useLabStore((s) => s.windowView);
  const setWindowView = useLabStore((s) => s.setWindowView);
  const introState = useLabStore((s) => s.introState);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const setPanelArrived = useLabStore((s) => s.setPanelArrived);
  const setIntroState = useLabStore((s) => s.setIntroState);

  const arriveTimerRef = useRef<number | null>(null);
  const settledFramesRef = useRef(0);
  const tempTargetRef = useRef(new THREE.Vector3());
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTargetRef = useRef(new THREE.Vector3());
  const targetFovRef = useRef(HOME_CAMERA.fov);
  const debugOverrideRef = useRef(false);
  const breachBeatRef = useRef(-1);

  const inBreachSeq = breachPhase === 'sequence' || breachPhase === 'closed';
  const canOrbit = introState === 'done' && activePanel === null && !windowView && !inBreachSeq;
  const canPanWindow = introState === 'done' && windowView && !inBreachSeq;

  // Place camera at intro close-up immediately on mount
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (reducedMotion || activePanel || introState === 'done') {
      ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, false);
    } else {
      ctrl.setLookAt(...INTRO_CAMERA.position, ...INTRO_CAMERA.target, false);
    }
  }, []);

  // Grab / grabbing cursor while orbiting the lab
  useEffect(() => {
    const dom = gl.domElement;
    if (!canOrbit) {
      dom.style.cursor = 'auto';
      return;
    }
    const onDown = () => {
      if (dom.style.cursor !== 'pointer') dom.style.cursor = 'grabbing';
    };
    const onUp = () => {
      if (dom.style.cursor === 'grabbing') dom.style.cursor = 'grab';
    };
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      dom.style.cursor = 'auto';
    };
  }, [gl.domElement, canOrbit]);

  // Press 'R' to reset POV smoothly back to home framing, 'Esc' exits windowView
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && windowView) {
        setWindowView(false);
        return;
      }
      if (e.key.toLowerCase() === 'r' && introState === 'done' && !activePanel) {
        if (windowView) {
          setWindowView(false);
          return;
        }
        const ctrl = controlsRef.current;
        if (!ctrl) return;
        debugOverrideRef.current = false;
        ctrl.smoothTime = reducedMotion ? 0.01 : 0.75;
        ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, !reducedMotion);
        targetFovRef.current = HOME_CAMERA.fov;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [introState, activePanel, windowView, reducedMotion, setWindowView]);

  // Handle intro pull-back transition when introState becomes 'reveal'
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    if (introState === 'reveal') {
      if (reducedMotion || activePanel) {
        if (!activePanel) {
          ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, false);
        }
        setIntroState('done');
        return;
      }
      ctrl.setLookAt(...INTRO_CAMERA.position, ...INTRO_CAMERA.target, false);
      const timeout = window.setTimeout(() => {
        ctrl.smoothTime = 1.25;
        ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, true);
        targetFovRef.current = HOME_CAMERA.fov;
      }, 650);
      const doneTimeout = window.setTimeout(() => {
        setIntroState('done');
      }, 3600);
      return () => {
        window.clearTimeout(timeout);
        window.clearTimeout(doneTimeout);
      };
    }
  }, [introState, reducedMotion, activePanel, setIntroState]);

  // Handle panel focus transitions
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (arriveTimerRef.current !== null) {
      window.clearTimeout(arriveTimerRef.current);
      arriveTimerRef.current = null;
    }

    if (windowView) {
      settledFramesRef.current = 0;
      // First-person 360° panoramic lookout point OUTSIDE the penthouse!
      // Looking -Z: entire Downtown Dallas skyline + flyovers + traffic
      // Spinning 180° (+Z): giant cyber-tech "SR" Skyscraper with the glowing lab window on top!
      ctrl.minDistance = 0.28;
      ctrl.maxDistance = 0.32;
      ctrl.smoothTime = reducedMotion ? 0.01 : 0.85;
      ctrl.setLookAt(0, 4.4, -14.2, 0, 4.45, -14.5, !reducedMotion);
      targetFovRef.current = 72;
    } else if (activePanel) {
      const ws = WORKSTATION_BY_ID[activePanel];
      if (!ws) return;
      settledFramesRef.current = 0;
      desiredPosRef.current.set(...ws.cameraPos);
      desiredTargetRef.current.set(...ws.cameraTarget);
      // Allow close focus distance during terminal zoom
      ctrl.minDistance = 1.5;
      ctrl.maxDistance = 14;
      ctrl.smoothTime = reducedMotion ? 0.01 : 0.72;
      ctrl.setLookAt(...ws.cameraPos, ...ws.cameraTarget, !reducedMotion);
      targetFovRef.current = 38;

      if (reducedMotion) {
        setPanelArrived(true);
      } else {
        // Safety fallback only in case tab is heavily throttled
        arriveTimerRef.current = window.setTimeout(() => setPanelArrived(true), 3200);
      }
    } else if (introState === 'done') {
      settledFramesRef.current = 0;
      ctrl.minDistance = 3.35;
      ctrl.smoothTime = reducedMotion ? 0.01 : 0.85;
      ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, !reducedMotion);
      targetFovRef.current = HOME_CAMERA.fov;
    }

    return () => {
      if (arriveTimerRef.current !== null) {
        window.clearTimeout(arriveTimerRef.current);
      }
    };
  }, [activePanel, windowView, introState, reducedMotion, setPanelArrived]);

  // Smooth FOV lens push + dynamic room-wall boundary clamp during 360° orbit
  useFrame((_, delta) => {
    const pCam = camera as THREE.PerspectiveCamera;
    if (pCam.isPerspectiveCamera) {
      pCam.fov = THREE.MathUtils.lerp(pCam.fov, targetFovRef.current, Math.min(1, delta * 3.5));
      pCam.updateProjectionMatrix();
    }

    const ctrl = controlsRef.current;

    // Choreographed camera shots during the emergency red-button containment breach finale!
    if (ctrl && breachPhase === 'sequence' && breachStartedAt > 0) {
      const bt = (performance.now() - breachStartedAt) / 1000;
      const beat =
        bt < BREACH_TIMINGS.SHATTER_AT
          ? 0
          : bt < BREACH_TIMINGS.EYES_GLOW_AT
          ? 1
          : bt < BREACH_TIMINGS.EXTERIOR_AT
          ? 2
          : bt < BREACH_TIMINGS.ESCAPE_START_AT
          ? 3
          : 4;

      if (breachBeatRef.current !== beat) {
        breachBeatRef.current = beat;
        ctrl.minDistance = 0.5;
        ctrl.maxDistance = 40;
        if (beat === 0) {
          // Dramatic heroic framing on containment tube while room shakes & cracks build
          ctrl.smoothTime = 0.9;
          ctrl.setLookAt(0, 2.02, 9.25, 0, 2.25, 0, true);
          targetFovRef.current = 50;
        } else if (beat === 1) {
          // Tight close-up push on unarmored Mewtwo floating forward clear of tube cap
          ctrl.smoothTime = 0.72;
          ctrl.setLookAt(0, 2.38, 6.45, 0, 2.45, 2.05, true);
          targetFovRef.current = 42;
        } else if (beat === 2) {
          // Pull back wide as purple electric-psychic bubble forms completely unobstructed in open lab
          ctrl.smoothTime = 0.95;
          ctrl.setLookAt(0, 2.15, 11.4, 0, 2.35, 2.05, true);
          targetFovRef.current = 54;
        } else if (beat === 3) {
          // Instant exterior cut right behind explosion flash: SR Tower upper floor blowing up!
          ctrl.smoothTime = 0.01;
          ctrl.setLookAt(12.2, 12.2, -13.8, 0, 10.4, -3.9, false);
          targetFovRef.current = 58;
        } else if (beat === 4) {
          // Smooth pan sweeping from smoking SR Tower to track Mewtwo soaring into Downtown Dallas!
          ctrl.smoothTime = 1.65;
          ctrl.setLookAt(4.8, 12.6, -10.5, 0, 13.5, -62.0, true);
          targetFovRef.current = 64;
        }
      }
      return;
    } else if (ctrl && breachPhase === 'idle' && breachBeatRef.current !== -1) {
      breachBeatRef.current = -1;
      ctrl.minDistance = 3.35;
      ctrl.smoothTime = reducedMotion ? 0.01 : 0.75;
      ctrl.setLookAt(...HOME_CAMERA.position, ...HOME_CAMERA.target, !reducedMotion);
      targetFovRef.current = HOME_CAMERA.fov;
    }

    // Open terminal overlay ONLY after camera actually stops right in front of the panel!
    if (ctrl && activePanel && !panelArrived && !reducedMotion) {
      ctrl.getTarget(tempTargetRef.current);
      const posDist = camera.position.distanceTo(desiredPosRef.current);
      const tgtDist = tempTargetRef.current.distanceTo(desiredTargetRef.current);
      if (posDist < 0.08 && tgtDist < 0.08) {
        settledFramesRef.current += 1;
        if (settledFramesRef.current >= 4) {
          if (arriveTimerRef.current !== null) {
            window.clearTimeout(arriveTimerRef.current);
            arriveTimerRef.current = null;
          }
          setPanelArrived(true);
        }
      } else {
        settledFramesRef.current = 0;
      }
    }

    if (ctrl && canOrbit && !debugOverrideRef.current) {
      const az = ctrl.azimuthAngle;
      const sinA = Math.abs(Math.sin(az));
      const cosA = Math.abs(Math.cos(az));
      const maxX = sinA > 0.001 ? ROOM_HALF_X / sinA : ROOM_HALF_Z;
      const maxZ = cosA > 0.001 ? ROOM_HALF_Z / cosA : ROOM_HALF_X;
      const safeMax = Math.max(3.6, Math.min(11.4, maxX, maxZ));
      ctrl.maxDistance = safeMax;
      if (ctrl.distance > safeMax) {
        ctrl.dollyTo(safeMax, false);
      }
    }
  });

  // Expose debug helpers on window for Playwright/CDP verification
  useEffect(() => {
    (window as any).__labSetCamera = (
      pos: [number, number, number] | null,
      target?: [number, number, number]
    ) => {
      if (!pos) {
        debugOverrideRef.current = false;
        return;
      }
      debugOverrideRef.current = true;
      controlsRef.current?.setLookAt(...pos, ...(target ?? [0, 2.18, 0]), false);
    };
    (window as any).__labControls = () => controlsRef.current;
    return () => {
      delete (window as any).__labSetCamera;
      delete (window as any).__labControls;
    };
  }, []);

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      enabled={introState === 'done'}
      mouseButtons={{
        left: canOrbit || canPanWindow ? ACTION_ROTATE : ACTION_NONE,
        middle: ACTION_NONE,
        right: ACTION_NONE,
        wheel: canOrbit ? ACTION_DOLLY : ACTION_NONE,
      }}
      touches={{
        one: canOrbit || canPanWindow ? ACTION_TOUCH_ROTATE : ACTION_NONE,
        two: canOrbit ? ACTION_TOUCH_DOLLY_ROTATE : ACTION_NONE,
        three: ACTION_NONE,
      }}
      minDistance={canPanWindow ? 0.28 : canOrbit ? 3.35 : 1.5}
      maxDistance={canPanWindow ? 0.32 : 11.4}
      minAzimuthAngle={-Infinity}
      maxAzimuthAngle={Infinity}
      minPolarAngle={canPanWindow ? Math.PI * 0.22 : Math.PI * 0.28}
      maxPolarAngle={canPanWindow ? Math.PI * 0.72 : Math.PI * 0.56}
      azimuthRotateSpeed={canPanWindow ? -0.4 : 0.62}
      polarRotateSpeed={canPanWindow ? -0.35 : 0.5}
      dollySpeed={0.65}
      draggingSmoothTime={0.14}
      smoothTime={0.65}
    />
  );
}
