import { EffectComposer, Bloom, Vignette, Noise, ChromaticAberration, SMAA } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { useMemo } from 'react';
import { useLabStore } from '../store';

export function PostFX({ bloomIntensity = 0.85 }: { bloomIntensity?: number }) {
  const isLowEnd = useLabStore((s) => s.isLowEnd);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const offset = useMemo(() => new THREE.Vector2(0.00055, 0.00035), []);

  if (isLowEnd) {
    return (
      <EffectComposer multisampling={0}>
        <Bloom intensity={bloomIntensity * 0.8} luminanceThreshold={0.72} mipmapBlur />
        <Vignette eskil={false} offset={0.28} darkness={0.45} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom intensity={bloomIntensity} luminanceThreshold={0.68} mipmapBlur />
      <ChromaticAberration
        offset={reducedMotion ? new THREE.Vector2(0, 0) : offset}
        radialModulation={true}
        modulationOffset={0.35}
      />
      <Noise opacity={0.03} blendFunction={BlendFunction.OVERLAY} />
      <Vignette eskil={false} offset={0.24} darkness={0.48} />
      <SMAA />
    </EffectComposer>
  );
}
