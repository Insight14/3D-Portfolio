import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX, FileText, SlidersHorizontal, X, ArrowLeft } from 'lucide-react';
import { useLabStore } from '../store';
import { WORKSTATION_BY_ID } from '../sceneConfig';

export function HUD() {
  const activePanel = useLabStore((s) => s.activePanel);
  const hoveredPanel = useLabStore((s) => s.hoveredPanel);
  const hoveredWindow = useLabStore((s) => s.hoveredWindow);
  const windowView = useLabStore((s) => s.windowView);
  const introState = useLabStore((s) => s.introState);
  const audioEnabled = useLabStore((s) => s.audioEnabled);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const debugOpen = useLabStore((s) => s.debugOpen);

  const setActivePanel = useLabStore((s) => s.setActivePanel);
  const setWindowView = useLabStore((s) => s.setWindowView);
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
          onClick={() => {
            setWindowView(false);
            setActivePanel(null);
          }}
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

      {/* Window lookout bar when viewing Downtown Dallas skyline */}
      <AnimatePresence>
        {windowView && (
          <motion.div
            className="hover-tooltip"
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '7px 14px',
            }}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            <span>DOWNTOWN DALLAS, TX · NIGHT SKYLINE</span>
            <button
              type="button"
              className="hud-btn"
              onClick={() => setWindowView(false)}
              style={{ padding: '4px 10px', fontSize: 10 }}
            >
              <ArrowLeft size={12} /> <span>Back to lab</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hover label when pointing at a 3D hologram terminal or back window */}
      <AnimatePresence>
        {(hoveredWs || hoveredWindow) && !activePanel && !windowView && !alarmActive && !overloadActive && (
          <motion.div
            className="hover-tooltip"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {hoveredWs
              ? `${hoveredWs.tag} — CLICK TO OPEN`
              : '[ DALLAS SKYLINE ] — CLICK TO LOOK OUTSIDE'}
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
              {windowView
                ? '[ DRAG 360°: DALLAS SKYLINE & SR LAB TOWER BEHIND YOU · ESC OR R TO RETURN ]'
                : '[ DRAG TO LOOK AROUND · SCROLL TO ZOOM · CLICK WINDOW OR TERMINAL · R TO RESET ]'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
