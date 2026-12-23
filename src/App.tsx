import { Component, type ReactNode, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Leva } from 'leva';
import * as THREE from 'three';
import { LabScene } from './scene/LabScene';
import { HUD } from './components/HUD';
import { PanelOverlay } from './components/PanelOverlay';
import { LoaderScreen } from './components/LoaderScreen';
import { SimpleView } from './components/SimpleView';
import { HOME_CAMERA } from './sceneConfig';
import { isPanelId, useLabStore } from './store';
import { labAudio } from './utils/labAudio';

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

class CanvasErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function checkWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function App() {
  const simpleView = useLabStore((s) => s.simpleView);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const psychicPulse = useLabStore((s) => s.psychicPulse);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const isLowEnd = useLabStore((s) => s.isLowEnd);
  const setActivePanel = useLabStore((s) => s.setActivePanel);
  const setSimpleView = useLabStore((s) => s.setSimpleView);
  const setWebglError = useLabStore((s) => s.setWebglError);
  const toggleAlarm = useLabStore((s) => s.toggleAlarm);
  const setDebugOpen = useLabStore((s) => s.setDebugOpen);
  const debugOpen = useLabStore((s) => s.debugOpen);

  // Sync URL hash <-> activePanel on load & back/forward
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, '').toLowerCase();
      if (isPanelId(hash)) {
        setActivePanel(hash, false);
      } else {
        setActivePanel(null, false);
      }
    };
    applyHash();
    window.addEventListener('popstate', applyHash);
    window.addEventListener('hashchange', applyHash);
    return () => {
      window.removeEventListener('popstate', applyHash);
      window.removeEventListener('hashchange', applyHash);
    };
  }, [setActivePanel]);

  // WebGL support check
  useEffect(() => {
    if (!checkWebGL()) {
      setWebglError(true);
      setSimpleView(true);
    }
  }, [setWebglError, setSimpleView]);

  // Konami code easter egg & dev Leva shortcut ('L')
  useEffect(() => {
    let idx = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === KONAMI[idx]) {
        idx++;
        if (idx === KONAMI.length) {
          toggleAlarm();
          idx = 0;
        }
      } else {
        idx = key === KONAMI[0] ? 1 : 0;
      }
      if (import.meta.env.DEV && key === 'l') {
        setDebugOpen(!debugOpen);
      }
      if (key === 'Escape' && debugOpen) {
        setDebugOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleAlarm, setDebugOpen, debugOpen]);

  // Audio is always on; unlock Web Audio / bubble loop on first user gesture if autoplay was blocked
  useEffect(() => {
    if (audioEnabled) labAudio.start();
    else labAudio.stop();

    const unlock = () => {
      if (useLabStore.getState().audioEnabled) {
        labAudio.start();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, [audioEnabled]);

  useEffect(() => {
    if (psychicPulse > 0 && audioEnabled) {
      labAudio.playPsychicChime();
    }
  }, [psychicPulse, audioEnabled]);

  useEffect(() => {
    if (overloadActive && audioEnabled) {
      labAudio.playOverloadEffect();
    }
  }, [overloadActive, audioEnabled]);

  useEffect(() => {
    if (breachPhase === 'idle') {
      labAudio.stopBreachAudio();
      return;
    }
    if (!audioEnabled) return;
    if (breachPhase === 'cover_open') {
      labAudio.playCoverLift();
    } else if (breachPhase === 'sequence') {
      labAudio.playBreachSequence();
    }
  }, [breachPhase, audioEnabled]);

  // Expose lightweight store handle for automated Playwright verification
  useEffect(() => {
    (window as any).__labStore = useLabStore;
    return () => {
      delete (window as any).__labStore;
    };
  }, []);

  if (simpleView) {
    return <SimpleView />;
  }

  return (
    <div className={`scene-root ${alarmActive ? 'alarm-active' : ''}`}>
      <div className="canvas-container">
        <CanvasErrorBoundary
          onError={() => {
            setWebglError(true);
            setSimpleView(true);
          }}
        >
          <Canvas
            shadows={!isLowEnd}
            dpr={isLowEnd ? [1, 1.25] : [1, 1.75]}
            camera={{
              position: HOME_CAMERA.position,
              fov: HOME_CAMERA.fov,
              near: 0.1,
              far: 120,
            }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglError(true);
                setSimpleView(true);
              });
            }}
          >
            <LabScene />
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      <div
        className="leva-dock"
        style={{ display: debugOpen ? 'block' : 'none' }}
        aria-label="Tuning controls"
      >
        <Leva fill hidden={!debugOpen} titleBar={{ drag: false, title: 'Lab Tuning' }} />
      </div>
      <HUD />
      <PanelOverlay />
      <LoaderScreen />
    </div>
  );
}
