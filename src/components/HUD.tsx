import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX, FileText, SlidersHorizontal, X } from 'lucide-react';
import { useLabStore } from '../store';
import { WORKSTATION_BY_ID } from '../sceneConfig';

export function HUD() {
  const activePanel = useLabStore((s) => s.activePanel);
  const hoveredPanel = useLabStore((s) => s.hoveredPanel);
  const introState = useLabStore((s) => s.introState);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const debugOpen = useLabStore((s) => s.debugOpen);

  const setActivePanel = useLabStore((s) => s.setActivePanel);
  const setSimpleView = useLabStore((s) => s.setSimpleView);
  const toggleAudio = useLabStore((s) => s.toggleAudio);
  const setDebugOpen = useLabStore((s) => s.setDebugOpen);

  const hoveredWs = hoveredPanel ? WORKSTATION_BY_ID[hoveredPanel] : null;

  return (
    <>
      <div className="hud-top">
        <button
          type="button"
          className="hud-brand"
          onClick={() => setActivePanel(null)}
          aria-label="Return to lab home view"
        >
          <span className="hud-status-dot" aria-hidden="true" />
          <span>SPECIMEN 001 // SOURISH REDDY</span>
        </button>

        <div className="hud-actions">
          <button
            type="button"
            className={`hud-btn ${audioEnabled ? 'active' : ''}`}
            onClick={toggleAudio}
            aria-label={audioEnabled ? 'Mute lab ambient audio' : 'Enable lab ambient audio'}
            title={audioEnabled ? 'Mute lab audio' : 'Ambient lab audio'}
          >
            {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span className="btn-label">{audioEnabled ? 'Audio On' : 'Audio'}</span>
          </button>

          {import.meta.env.DEV && (
            <button
              type="button"
              className={`hud-btn ${debugOpen ? 'active' : ''}`}
              onClick={() => setDebugOpen(!debugOpen)}
              aria-label={debugOpen ? 'Close tuning controls' : 'Open tuning controls'}
              title="Tuning sliders (L or Esc to close)"
            >
              {debugOpen ? <X size={14} /> : <SlidersHorizontal size={14} />}
              <span className="btn-label">{debugOpen ? 'Close Tune' : 'Tune'}</span>
            </button>
          )}

          <button
            type="button"
            className="hud-btn"
            onClick={() => setSimpleView(true)}
            aria-label="Skip to simple HTML view"
          >
            <FileText size={14} />
            <span className="btn-label">Simple view</span>
          </button>
        </div>
      </div>

      {/* Overload or Alarm banner */}
      <AnimatePresence>
        {(overloadActive || alarmActive) && (
          <motion.div
            className={`alarm-banner ${overloadActive ? 'overload-banner' : ''}`}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            {overloadActive
              ? '⚠ PSYCHIC OVERLOAD — CONTAINMENT GLASS FRACTURING ⚠'
              : '⚠ CONTAINMENT ALERT — SPECIMEN 001 PSYCHIC SPIKE ⚠'}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hover label when pointing at a 3D hologram terminal */}
      <AnimatePresence>
        {hoveredWs && !activePanel && !alarmActive && !overloadActive && (
          <motion.div
            className="hover-tooltip"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {hoveredWs.tag} — CLICK TO OPEN
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom instructions bar */}
      <AnimatePresence>
        {introState === 'done' && !activePanel && (
          <motion.div
            className="hud-dock"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hud-hint">
              [ DRAG TO LOOK AROUND · SCROLL TO ZOOM · CLICK A TERMINAL · R TO RESET ]
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
