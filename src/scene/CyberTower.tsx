import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore } from '../store';

const ORBITRON_URL = '/fonts/orbitron-700.woff';

const energyVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vY;
  void main() {
    vUv = uv;
    vY = position.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const energyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;
  varying float vY;

  void main() {
    // Multiple upward-sweeping power conduits drawing energy from ground up to the spire!
    float flow1 = smoothstep(0.65, 1.0, sin(vUv.y * 18.0 - uTime * 3.4) * 0.5 + 0.5);
    float flow2 = smoothstep(0.75, 1.0, sin(vUv.y * 31.0 - uTime * 5.2 + vUv.x * 6.28318) * 0.5 + 0.5);
    float pulseWave = exp(-pow(fract(vUv.y * 0.85 - uTime * 0.42) - 0.5, 2.0) * 90.0);

    // Subtle horizontal cyber-circuit ribs
    float ribs = smoothstep(0.92, 1.0, sin(vUv.y * 90.0) * 0.5 + 0.5) * 0.25;

    float intensity = 0.22 + flow1 * 0.65 + flow2 * 0.5 + pulseWave * 1.45 + ribs;
    vec3 col = mix(uColorA, uColorB, clamp(vUv.y * 0.85 + pulseWave * 0.5, 0.0, 1.0)) * intensity;
    float alpha = clamp(0.18 + flow1 * 0.35 + pulseWave * 0.65 + ribs, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createTowerFacadeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#07101c';
  ctx.fillRect(0, 0, 256, 512);

  let s = 888;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Sleek cyber glass floor bands
  for (let y = 8; y < 508; y += 10) {
    const litBand = rand() < 0.26;
    ctx.fillStyle = litBand ? 'rgba(70, 220, 255, 0.28)' : 'rgba(18, 42, 68, 0.35)';
    ctx.fillRect(6, y, 244, 5);
    for (let x = 10; x < 246; x += 14) {
      if (rand() < (litBand ? 0.68 : 0.22)) {
        ctx.fillStyle = rand() < 0.7 ? '#7ceeff' : '#b78cff';
        ctx.globalAlpha = 0.35 + rand() * 0.55;
        ctx.fillRect(x, y, 9, 4);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Subtle vertical structural mullions
  ctx.fillStyle = 'rgba(4, 10, 18, 0.85)';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 3, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Giant cyber-techy skyscraper visible when the user looks BEHIND them
 * during the outside Downtown Dallas skyview mode!
 * Houses the glowing lab viewport window near its upper floors, bears
 * Sourish's glowing "SR" monogram in cyber font, and pulses energy upward
 * from the street base to the rooftop spire.
 */
export function CyberTower() {
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const breachPhase = useLabStore((s) => s.breachPhase);
  const isDamaged = breachPhase === 'sequence' || breachPhase === 'closed';

  const facadeTex = useMemo(() => createTowerFacadeTexture(), []);
  const energyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: energyVertexShader,
        fragmentShader: energyFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#22d8ff') },
          uColorB: { value: new THREE.Color('#8e52ff') },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  const ringRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    return () => {
      facadeTex.dispose();
      energyMat.dispose();
    };
  }, [facadeTex, energyMat]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    energyMat.uniforms.uTime.value = reducedMotion ? 0 : t;
    if (isDamaged) {
      const flicker = Math.sin(t * 28.0) > -0.2 ? 1.0 : 0.3;
      energyMat.uniforms.uColorA.value.set(flicker > 0.5 ? '#c868ff' : '#331244');
      energyMat.uniforms.uColorB.value.set('#ff6a38');
    } else if (overloadActive) {
      energyMat.uniforms.uColorA.value.set('#38aaff');
      energyMat.uniforms.uColorB.value.set('#c46eff');
    } else if (alarmActive) {
      energyMat.uniforms.uColorA.value.set('#ff3444');
      energyMat.uniforms.uColorB.value.set('#ff8855');
    } else {
      energyMat.uniforms.uColorA.value.set('#22d8ff');
      energyMat.uniforms.uColorB.value.set('#8e52ff');
    }
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z = t * 0.4;
    }
  });

  // Base sits at y = -4.2 (city ground), facade faces -Z directly toward outside viewer!
  const baseY = -4.2;
  const height = 22.0;
  const w = 13.5;
  const d = 10.5;
  const accent = isDamaged ? '#c066ff' : overloadActive ? '#b86eff' : alarmActive ? '#ff3444' : '#46e6ff';

  return (
    <group name="cyber-sr-skyscraper" position={[0, baseY, 1.5]}>
      {/* === MAIN STEPPED SKYSCRAPER MASSING === */}
      {/* Wide lower podium / power intake base grounded straight onto city plaza */}
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[w + 3.2, 6.4, d + 2.8]} />
        <meshBasicMaterial map={facadeTex} fog={false} />
      </mesh>
      {/* Illuminated concrete plaza deck tying SR Tower straight into surrounding roads */}
      <mesh position={[0, 0.06, -1.5]}>
        <boxGeometry args={[24.0, 0.14, 22.0]} />
        <meshBasicMaterial color="#121d2d" fog={false} />
      </mesh>
      {/* Glowing plaza perimeter border */}
      {[-12.0, 12.0].map((px) => (
        <mesh key={`pcurb-${px}`} position={[px, 0.14, -1.5]}>
          <boxGeometry args={[0.18, 0.08, 22.0]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.14, -12.5]}>
        <boxGeometry args={[24.2, 0.08, 0.18]} />
        <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
      </mesh>
      {/* Connecting boulevard running straight from SR Tower entrance to the Dallas highway grid */}
      <mesh position={[0, 0.04, -16.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 9.5]} />
        <meshBasicMaterial color="#162030" fog={false} />
      </mesh>
      {[-0.12, 0.12].map((lx) => (
        <mesh key={`lane-${lx}`} position={[lx, 0.055, -16.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, 9.2]} />
          <meshBasicMaterial color="#f0b848" fog={false} />
        </mesh>
      ))}
      {/* Glowing power-intake base ring wrapping all sides */}
      <mesh position={[0, 0.45, -(d + 2.8) / 2 - 0.1]}>
        <boxGeometry args={[w + 3.6, 0.65, 0.25]} />
        <meshBasicMaterial color="#36e8ff" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[-(w + 3.2) / 2 - 0.1, 0.45, 0]}>
        <boxGeometry args={[0.25, 0.65, d + 3.2]} />
        <meshBasicMaterial color="#36e8ff" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[(w + 3.2) / 2 + 0.1, 0.45, 0]}>
        <boxGeometry args={[0.25, 0.65, d + 3.2]} />
        <meshBasicMaterial color="#36e8ff" toneMapped={false} fog={false} />
      </mesh>

      {/* Primary central tower shaft */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[w, height, d]} />
        <meshBasicMaterial map={facadeTex} fog={false} />
      </mesh>

      {/* Upper crown setback housing the lab's penthouse */}
      <mesh position={[0, height + 1.8, 0]}>
        <boxGeometry args={[w * 0.72, 3.6, d * 0.72]} />
        <meshBasicMaterial color="#0b1726" fog={false} />
      </mesh>

      {/* Tall illuminated cyber spire & holographic halo ring */}
      <mesh position={[0, height + 6.2, 0]}>
        <cylinderGeometry args={[0.14, 0.42, 5.4, 8]} />
        <meshBasicMaterial color="#9ef4ff" toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={ringRef} position={[0, height + 4.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.8, 0.08, 8, 40]} />
        <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
      </mesh>

      {/* === DYNAMIC RISING POWER / ENERGY CONDUITS (bottom → top!) === */}
      {[-w * 0.46, -w * 0.26, w * 0.26, w * 0.46].map((cx, idx) => (
        <mesh key={idx} position={[cx, height / 2, -d / 2 - 0.14]} material={energyMat}>
          <planeGeometry args={[idx === 0 || idx === 3 ? 0.55 : 0.34, height + 0.6]} />
        </mesh>
      ))}
      {/* Broad subtle central energy wash drawing power up to the lab & SR crown */}
      <mesh position={[0, height / 2, -d / 2 - 0.08]} material={energyMat}>
        <planeGeometry args={[w * 0.96, height]} />
      </mesh>
      {/* Side energy conduits for 3/4 depth */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (w / 2 + 0.12), height / 2, 0]}
          rotation={[0, side * (Math.PI / 2), 0]}
          material={energyMat}
        >
          <planeGeometry args={[d * 0.85, height]} />
        </mesh>
      ))}

      {/* === EXTERIOR GLOWING LAB VIEWPORT WINDOW (high upper floor!) === */}
      <group position={[0, 14.5, -d / 2 - 0.18]} rotation={[0, Math.PI, 0]}>
        {/* Outer illuminated window bezel */}
        <mesh>
          <boxGeometry args={[7.4, 3.05, 0.24]} />
          <meshBasicMaterial color="#182a3d" fog={false} />
        </mesh>
        {/* Glowing interior lab silhouette visible from outside (or blown-out purple/amber after blast!) */}
        <mesh position={[0, 0, 0.14]}>
          <planeGeometry args={[6.8, 2.48]} />
          <meshBasicMaterial color={isDamaged ? '#2b093d' : '#0b3b52'} toneMapped={false} fog={false} />
        </mesh>
        {/* Faint glowing Mewtwo containment tube inside the penthouse lab window (gone after blast!) */}
        {!isDamaged && (
          <mesh position={[0, -0.05, 0.16]}>
            <planeGeometry args={[0.92, 2.1]} />
            <meshBasicMaterial color={accent} toneMapped={false} fog={false} transparent opacity={0.85} />
          </mesh>
        )}
        {/* Horizontal lab ceiling light reflection lines */}
        <mesh position={[0, 1.05, 0.16]}>
          <planeGeometry args={[6.5, 0.12]} />
          <meshBasicMaterial color="#a6f4ff" toneMapped={false} fog={false} />
        </mesh>
        {/* Neon window frame rim */}
        <mesh position={[0, 1.38, 0.18]}>
          <boxGeometry args={[7.15, 0.1, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
        <mesh position={[0, -1.38, 0.18]}>
          <boxGeometry args={[7.15, 0.1, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* === GIANT CYBER-FONT "SR" MONOGRAM CROWN === */}
      <group position={[0, 19.3, -d / 2 - 0.24]} rotation={[0, Math.PI, 0]}>
        {/* Dark illuminated mounting frame behind SR */}
        <mesh position={[0, 0, -0.08]}>
          <boxGeometry args={[6.6, 3.35, 0.18]} />
          <meshBasicMaterial color="#07121f" fog={false} />
        </mesh>
        <mesh position={[0, 1.68, 0.02]}>
          <boxGeometry args={[6.75, 0.11, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
        <mesh position={[0, -1.68, 0.02]}>
          <boxGeometry args={[6.75, 0.11, 0.08]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
        <Text
          position={[0, 0.14, 0.06]}
          font={ORBITRON_URL}
          fontSize={2.35}
          letterSpacing={0.14}
          anchorX="center"
          anchorY="middle"
          color="#eefcff"
        >
          SR
          <meshBasicMaterial color="#8ef6ff" toneMapped={false} fog={false} />
        </Text>
        <Text
          position={[0, -1.16, 0.06]}
          font={ORBITRON_URL}
          fontSize={0.34}
          letterSpacing={0.28}
          anchorX="center"
          anchorY="middle"
          color="#9e6eff"
        >
          RESEARCH LABS
          <meshBasicMaterial color="#b48cff" toneMapped={false} fog={false} />
        </Text>
      </group>

      {/* Vertical corner structural neon spines */}
      {[
        [-w / 2, height / 2, -d / 2],
        [w / 2, height / 2, -d / 2],
        [-w / 2, height / 2, d / 2],
        [w / 2, height / 2, d / 2],
      ].map((pos, i) => (
        <mesh key={`spine-${i}`} position={pos as [number, number, number]}>
          <boxGeometry args={[0.24, height + 0.2, 0.24]} />
          <meshBasicMaterial color={accent} toneMapped={false} fog={false} />
        </mesh>
      ))}
    </group>
  );
}
