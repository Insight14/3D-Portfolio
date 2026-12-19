import { useProgress } from '@react-three/drei';
import { AnimatePresence, motion } from 'motion/react';
import { useLabStore } from '../store';

export function LoaderScreen() {
  const { progress } = useProgress();
  const introState = useLabStore((s) => s.introState);
  const setSimpleView = useLabStore((s) => s.setSimpleView);

  const pct = Math.min(100, Math.round(progress));

  return (
    <AnimatePresence>
      {introState === 'loading' && (
        <motion.div
          className="loader-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="loader-ring" aria-hidden="true" />
          <div className="loader-title">
            INITIALIZING SPECIMEN 001… {pct}%
          </div>
          <div className="loader-bar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="loader-bar-fill" style={{ width: `${Math.max(4, pct)}%` }} />
          </div>
          <button
            type="button"
            className="loader-skip"
            onClick={() => setSimpleView(true)}
          >
            Skip to simple view
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
