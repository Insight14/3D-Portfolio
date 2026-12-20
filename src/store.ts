import { create } from 'zustand';

export type PanelId = 'projects' | 'experience' | 'skills' | 'hobbies' | 'contact';

export const PANEL_IDS: PanelId[] = ['projects', 'experience', 'skills', 'hobbies', 'contact'];

export function isPanelId(value: string): value is PanelId {
  return (PANEL_IDS as string[]).includes(value);
}

export type IntroState = 'loading' | 'reveal' | 'done';

interface LabStore {
  activePanel: PanelId | null;
  panelArrived: boolean;
  hoveredPanel: PanelId | null;
  hoveredWindow: boolean;
  windowView: boolean;
  introState: IntroState;
  simpleView: boolean;
  alarmActive: boolean;
  doorAutoOpen: boolean;
  psychicPulse: number;
  overloadActive: boolean;
  overloadStartedAt: number;
  audioEnabled: boolean;
  isLowEnd: boolean;
  reducedMotion: boolean;
  webglError: boolean;
  debugOpen: boolean;

  setActivePanel: (panel: PanelId | null, pushHash?: boolean) => void;
  setPanelArrived: (arrived: boolean) => void;
  setHoveredPanel: (panel: PanelId | null) => void;
  setHoveredWindow: (hovered: boolean) => void;
  setWindowView: (open: boolean) => void;
  setIntroState: (state: IntroState) => void;
  setSimpleView: (simple: boolean) => void;
  toggleAlarm: () => void;
  setAlarmActive: (active: boolean) => void;
  setDoorAutoOpen: (open: boolean) => void;
  triggerPsychicPulse: () => void;
  registerTubeClick: () => void;
  endOverload: () => void;
  toggleAudio: () => void;
  setWebglError: (err: boolean) => void;
  setDebugOpen: (open: boolean) => void;
}

const detectReducedMotion = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

const detectLowEnd = () => {
  if (typeof window === 'undefined') return false;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const smallScreen = window.innerWidth < 768;
  return mobile || smallScreen || lowCores;
};

let recentTubeClicks: number[] = [];
let overloadResetTimer: number | null = null;
export const OVERLOAD_DURATION_MS = 3000;

export const useLabStore = create<LabStore>((set, get) => ({
  activePanel: null,
  panelArrived: false,
  hoveredPanel: null,
  hoveredWindow: false,
  windowView: false,
  introState: 'loading',
  simpleView: false,
  alarmActive: false,
  doorAutoOpen: false,
  psychicPulse: 0,
  overloadActive: false,
  overloadStartedAt: 0,
  audioEnabled: false,
  isLowEnd: detectLowEnd(),
  reducedMotion: detectReducedMotion(),
  webglError: false,
  debugOpen: false,

  setActivePanel: (panel, pushHash = true) => {
    set({
      activePanel: panel,
      panelArrived: false,
      ...(panel ? { windowView: false, hoveredWindow: false } : {}),
    });
    if (pushHash && typeof window !== 'undefined') {
      const targetHash = panel ? `#${panel}` : '';
      if (window.location.hash !== targetHash) {
        if (targetHash) {
          window.history.pushState({ panel }, '', targetHash);
        } else {
          window.history.pushState({ panel: null }, '', window.location.pathname + window.location.search);
        }
      }
    }
  },
  setPanelArrived: (arrived) => set({ panelArrived: arrived }),
  setHoveredPanel: (panel) => set({ hoveredPanel: panel }),
  setHoveredWindow: (hoveredWindow) => set({ hoveredWindow }),
  setWindowView: (windowView) =>
    set({
      windowView,
      ...(windowView ? { activePanel: null, panelArrived: false, hoveredWindow: false } : {}),
    }),
  setIntroState: (introState) => set({ introState }),
  setSimpleView: (simpleView) => set({ simpleView }),
  toggleAlarm: () => set((s) => ({ alarmActive: !s.alarmActive })),
  setAlarmActive: (alarmActive) => set({ alarmActive }),
  setDoorAutoOpen: (doorAutoOpen) => set({ doorAutoOpen }),
  triggerPsychicPulse: () => set({ psychicPulse: performance.now() }),
  registerTubeClick: () => {
    const now = performance.now();
    // Always trigger the single psychic ripple click glow
    set({ psychicPulse: now });

    // Track rapid clicks within a 1.8 s rolling window
    recentTubeClicks = recentTubeClicks.filter((ts) => now - ts < 1800);
    recentTubeClicks.push(now);

    if (recentTubeClicks.length >= 4 && !get().overloadActive) {
      recentTubeClicks = [];
      set({ overloadActive: true, overloadStartedAt: now });
      if (overloadResetTimer !== null) {
        window.clearTimeout(overloadResetTimer);
      }
      overloadResetTimer = window.setTimeout(() => {
        set({ overloadActive: false, overloadStartedAt: 0 });
        overloadResetTimer = null;
      }, OVERLOAD_DURATION_MS);
    }
  },
  endOverload: () => {
    if (overloadResetTimer !== null) {
      window.clearTimeout(overloadResetTimer);
      overloadResetTimer = null;
    }
    set({ overloadActive: false, overloadStartedAt: 0 });
  },
  toggleAudio: () => set((s) => ({ audioEnabled: !s.audioEnabled })),
  setWebglError: (webglError) => set({ webglError }),
  setDebugOpen: (debugOpen) => set({ debugOpen }),
}));
