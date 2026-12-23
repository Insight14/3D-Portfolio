import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FileText, SlidersHorizontal, X, ArrowLeft } from 'lucide-react';
import { BREACH_TIMINGS, useLabStore } from '../store';
import { WORKSTATION_BY_ID } from '../sceneConfig';

export function HUD() {
  const activePanel = useLabStore((s) => s.activePanel);
  const hoveredPanel = useLabStore((s) => s.hoveredPanel);
  const hoveredWindow = useLabStore((s) => s.hoveredWindow);
  const windowView = useLabStore((s) => s.windowView);
  const introState = useLabStore((s) => s.introState);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const breachStartedAt = useLabStore((s) => s.breachStartedAt);
  const hoveredEmergencyBtn = useLabStore((s) => s.hoveredEmergencyBtn);
  const setBreachPhase = useLabStore((s) => s.setBreachPhase);
  const resetBreach = useLabStore((s) => s.resetBreach);
  const debugOpen = useLabStore((s) => s.debugOpen);

  const [breachElapsed, setBreachElapsed] = useState(0);

  // Drive HUD status banner, supernova flash, fade-to-black & window.close() synced to breach clock
  useEffect(() => {
    if (breachPhase !== 'sequence' || breachStartedAt <= 0) {
      setBreachElapsed(0);
      return;
    }
    let rafId = 0;
    let closedTriggered = false;
    const tick = () => {
      const elapsed = (performance.now() - breachStartedAt) / 1000;
      setBreachElapsed(elapsed);
      if (elapsed >= BREACH_TIMINGS.CLOSE_AT && !closedTriggered) {
        closedTriggered = true;
        setBreachPhase('closed');
        try {
          window.close();
        } catch {
          // Browsers may block closing tabs not opened via script; terminated screen stays visible
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [breachPhase, breachStartedAt, setBreachPhase]);

  const inSequence = breachPhase === 'sequence';
  const hideChrome = inSequence || breachPhase === 'closed';

  // Supernova white-violet flash opacity peaking right at BLAST_AT (14.2s) -> EXTERIOR_AT (14.95s)
  let flashOpacity = 0;
  if (inSequence && breachElapsed >= BREACH_TIMINGS.BLAST_AT - 0.1) {
    if (breachElapsed < BREACH_TIMINGS.EXTERIOR_AT) {
      flashOpacity = Math.min(1, (breachElapsed - (BREACH_TIMINGS.BLAST_AT - 0.1)) / 0.55);
    } else if (breachElapsed < BREACH_TIMINGS.EXTERIOR_AT + 0.85) {
      flashOpacity = Math.max(0, 1 - (breachElapsed - BREACH_TIMINGS.EXTERIOR_AT) / 0.85);
    }
  }

  // Final blackout fade from FADE_OUT_AT (21.0s) -> CLOSE_AT (23.0s)
  const blackoutOpacity =
    breachPhase === 'closed'
      ? 1
      : inSequence && breachElapsed >= BREACH_TIMINGS.FADE_OUT_AT
      ? Math.min(1, (breachElapsed - BREACH_TIMINGS.FADE_OUT_AT) / 1.45)
      : 0;

  let breachBannerText = '';
  if (inSequence) {
    if (breachElapsed < BREACH_TIMINGS.SHATTER_AT) {
      const integrity = Math.max(0, Math.round((1 - breachElapsed / BREACH_TIMINGS.SHATTER_AT) * 100));
      breachBannerText = `⚠ CONTAINMENT INTEGRITY: ${String(integrity).padStart(2, '0')}% — CRITICAL FAILURE ⚠`;
    } else if (breachElapsed < BREACH_TIMINGS.EYES_GLOW_AT) {
      breachBannerText = '⚠ CONTAINMENT SHATTERED — SPECIMEN 001 UNBOUND ⚠';
    } else if (breachElapsed < BREACH_TIMINGS.BLAST_AT) {
      breachBannerText = '⚠ MASSIVE PSYCHIC SURGE DETECTED — EVACUATE ⚠';
    } else {
      breachBannerText = 'SPECIMEN 001 ESCAPING OVER DOWNTOWN DALLAS';
    }
  }

  const setActivePanel = useLabStore((s) => s.setActivePanel);
  const setWindowView = useLabStore((s) => s.setWindowView);
  const setSimpleView = useLabStore((s) => s.setSimpleView);
  const setDebugOpen = useLabStore((s) => s.setDebugOpen);

  const hoveredWs = hoveredPanel ? WORKSTATION_BY_ID[hoveredPanel] : null;

  return (
    <>
      {!hideChrome && (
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
      )}

      {/* Breach, Overload or Alarm banner */}
      <AnimatePresence>
        {(inSequence || overloadActive || alarmActive) && breachPhase !== 'closed' && (
          <motion.div
            className={`alarm-banner ${overloadActive || inSequence ? 'overload-banner' : ''}`}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            {inSequence
              ? breachBannerText
              : overloadActive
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

      {/* Hover label when pointing at a 3D hologram terminal, back window, or emergency button */}
      <AnimatePresence>
        {(hoveredWs || hoveredWindow || hoveredEmergencyBtn) &&
          !activePanel &&
          !windowView &&
          !alarmActive &&
          !overloadActive &&
          !hideChrome && (
            <motion.div
              className="hover-tooltip"
              style={
                hoveredEmergencyBtn
                  ? {
                      borderColor: '#ff4554',
                      color: breachPhase === 'cover_open' ? '#ffe066' : '#ff9ca4',
                      boxShadow: '0 0 22px rgba(255, 52, 68, 0.5)',
                    }
                  : undefined
              }
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {hoveredEmergencyBtn
                ? breachPhase === 'cover_open'
                  ? '⚠ ARMED — CLICK RED BUTTON TO RELEASE SPECIMEN 001'
                  : '[ EMERGENCY PURGE ] — CLICK TO LIFT GLASS COVER'
                : hoveredWs
                ? `${hoveredWs.tag} — CLICK TO OPEN`
                : '[ DALLAS SKYLINE ] — CLICK TO LOOK OUTSIDE'}
            </motion.div>
          )}
      </AnimatePresence>

      {/* Bottom instructions bar */}
      <AnimatePresence>
        {introState === 'done' && !activePanel && !hideChrome && (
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

      {/* Supernova explosion white-violet flash */}
      {flashOpacity > 0.005 && (
        <div
          className="breach-flash"
          style={{ opacity: flashOpacity }}
          aria-hidden="true"
        />
      )}

      {/* Closing blackout & final connection terminated state */}
      {blackoutOpacity > 0.005 && (
        <div
          className="breach-blackout"
          style={{ opacity: blackoutOpacity, pointerEvents: breachPhase === 'closed' ? 'auto' : 'none' }}
          role="dialog"
          aria-label="Facility connection terminated"
        >
          <div className="breach-closed-copy">
            <div className="breach-closed-title">
              {breachPhase === 'closed' ? 'CONNECTION TERMINATED' : 'SPECIMEN 001 // ESCAPED'}
            </div>
            <div className="breach-closed-sub">
              {breachPhase === 'closed'
                ? 'SR RESEARCH LABS FACILITY DESTROYED · SIGNAL LOST'
                : 'FACILITY OFFLINE · CLOSING CONNECTION...'}
            </div>
          </div>
          {breachPhase === 'closed' && (
            <button
              type="button"
              className="breach-reboot-btn"
              onClick={() => resetBreach()}
            >
              [ Reboot Simulation ]
            </button>
          )}
        </div>
      )}
    </>
  );
}
