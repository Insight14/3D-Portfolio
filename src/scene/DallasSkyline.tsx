import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../store';

function createBuildingWindowTexture(
  palette: 'warm' | 'cool' | 'mixed',
  seedOffset = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark reflective skyscraper facade
  ctx.fillStyle = palette === 'cool' ? '#070f1d' : '#090e18';
  ctx.fillRect(0, 0, 256, 512);

  let s = seedOffset * 9173;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const cols = 12;
  const rows = 42;
  const cw = 256 / cols;
  const rh = 512 / rows;

  for (let r = 1; r < rows - 1; r++) {
    // Occasional lit office band floor
    const floorLitProb = rand() < 0.2 ? 0.72 : 0.26;
    for (let c = 0; c < cols; c++) {
      if (rand() < floorLitProb) {
        const pick = rand();
        let col = '#ffd899';
        if (palette === 'cool') {
          col = pick < 0.65 ? '#bfe6ff' : pick < 0.88 ? '#ffffff' : '#64c8ff';
        } else if (palette === 'mixed') {
          col = pick < 0.48 ? '#ffd38c' : pick < 0.82 ? '#cfe8ff' : '#7ae2ff';
        } else {
          col = pick < 0.65 ? '#ffcb7a' : pick < 0.88 ? '#fff0cf' : '#9ad8ff';
        }
        ctx.globalAlpha = 0.45 + rand() * 0.55;
        ctx.fillStyle = col;
        ctx.fillRect(c * cw + 3, r * rh + 2, cw - 6, rh - 5);
      }
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich Dallas night sky with subtle dusk horizon warmth echoing user's reference photos
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#020612');
  grad.addColorStop(0.38, '#07142b');
  grad.addColorStop(0.68, '#102442');
  grad.addColorStop(0.84, '#242b4d');
  grad.addColorStop(0.94, '#473049');
  grad.addColorStop(1.0, '#181420');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle city ambient glow dome rising from horizon center
  const glow = ctx.createRadialGradient(512, 460, 20, 512, 460, 420);
  glow.addColorStop(0, 'rgba(90, 130, 210, 0.24)');
  glow.addColorStop(0.5, 'rgba(130, 90, 175, 0.12)');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);

  // Crisp subtle high stars
  let s = 2026;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 240; i++) {
    const x = rand() * 1024;
    const y = rand() * 290;
    const r = rand() < 0.88 ? 0.7 : 1.5;
    ctx.fillStyle = `rgba(215, 235, 255, ${0.25 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft slender crescent/full moon high right
  const moon = ctx.createRadialGradient(820, 92, 4, 820, 92, 36);
  moon.addColorStop(0, 'rgba(240, 248, 255, 0.95)');
  moon.addColorStop(0.32, 'rgba(190, 215, 255, 0.35)');
  moon.addColorStop(1, 'transparent');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(820, 92, 36, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2e060b';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ff444f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff2233';
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.fill();
  // Clock hands
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64, 30);
  ctx.moveTo(64, 64);
  ctx.lineTo(88, 72);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCityGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  // Dark concrete city blocks base
  ctx.fillStyle = '#080e18';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle paved block lots between major roads
  ctx.fillStyle = '#0c1422';
  const roadXs = [128, 320, 512, 704, 896];
  const roadYs = [96, 256, 416];
  for (let x = 0; x < 1024; x += 64) {
    for (let y = 0; y < 512; y += 64) {
      ctx.fillRect(x + 4, y + 4, 56, 56);
    }
  }

  // Painted multi-lane urban asphalt roads & intersections
  const roadW = 34;
  ctx.fillStyle = '#141c29';
  roadXs.forEach((rx) => ctx.fillRect(rx - roadW / 2, 0, roadW, 512));
  roadYs.forEach((ry) => ctx.fillRect(0, ry - roadW / 2, 1024, roadW));

  // Double yellow center lines
  ctx.strokeStyle = 'rgba(245, 198, 72, 0.72)';
  ctx.lineWidth = 1.6;
  roadXs.forEach((rx) => {
    ctx.beginPath();
    ctx.moveTo(rx - 2, 0);
    ctx.lineTo(rx - 2, 512);
    ctx.moveTo(rx + 2, 0);
    ctx.lineTo(rx + 2, 512);
    ctx.stroke();
  });
  roadYs.forEach((ry) => {
    ctx.beginPath();
    ctx.moveTo(0, ry - 2);
    ctx.lineTo(1024, ry - 2);
    ctx.moveTo(0, ry + 2);
    ctx.lineTo(1024, ry + 2);
    ctx.stroke();
  });

  // White dashed outer lane stripes
  ctx.strokeStyle = 'rgba(220, 235, 250, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([8, 10]);
  roadXs.forEach((rx) => {
    ctx.beginPath();
    ctx.moveTo(rx - 10, 0);
    ctx.lineTo(rx - 10, 512);
    ctx.moveTo(rx + 10, 0);
    ctx.lineTo(rx + 10, 512);
    ctx.stroke();
  });
  roadYs.forEach((ry) => {
    ctx.beginPath();
    ctx.moveTo(0, ry - 10);
    ctx.lineTo(1024, ry - 10);
    ctx.moveTo(0, ry + 10);
    ctx.lineTo(1024, ry + 10);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Crisp crosswalk bars at every intersection
  ctx.fillStyle = 'rgba(235, 245, 255, 0.58)';
  roadXs.forEach((rx) => {
    roadYs.forEach((ry) => {
      for (let k = -12; k <= 12; k += 6) {
        ctx.fillRect(rx + k - 1.5, ry - roadW / 2 - 4, 3, 5);
        ctx.fillRect(rx + k - 1.5, ry + roadW / 2 - 1, 3, 5);
        ctx.fillRect(rx - roadW / 2 - 4, ry + k - 1.5, 5, 3);
        ctx.fillRect(rx + roadW / 2 - 1, ry + k - 1.5, 5, 3);
      }
      // Subtle intersection glow pool
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, 26);
      g.addColorStop(0, 'rgba(255, 210, 128, 0.28)');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(rx - 26, ry - 26, 52, 52);
      ctx.fillStyle = 'rgba(235, 245, 255, 0.58)';
    });
  });

  // Streetlamp amber glow dots lining roads
  ctx.fillStyle = 'rgba(255, 204, 118, 0.72)';
  roadXs.forEach((rx) => {
    for (let y = 16; y < 512; y += 32) {
      ctx.fillRect(rx - roadW / 2 - 3, y, 2.5, 2.5);
      ctx.fillRect(rx + roadW / 2 + 1, y, 2.5, 2.5);
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Reunion Tower — iconic geodesic glowing ball atop concrete tri-shaft */
function ReunionTower({ position }: { position: [number, number, number] }) {
  const ballRef = useRef<THREE.Group>(null);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const ledPoints = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1.76, 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const red = new THREE.Color('#ff3352');
    const blue = new THREE.Color('#2ca8ff');
    const white = new THREE.Color('#eef7ff');

    for (let i = 0; i < pos.count; i++) {
      const m = i % 3;
      const col = m === 0 ? red : m === 1 ? blue : white;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  useEffect(() => () => ledPoints.dispose(), [ledPoints]);

  useFrame(({ clock }) => {
    if (ballRef.current && !reducedMotion) {
      ballRef.current.rotation.y = clock.elapsedTime * 0.14;
    }
  });

  return (
    <group position={position}>
      {/* Central elevator core + 3 iconic concrete shafts */}
      <mesh position={[0, 4.4, 0]}>
        <cylinderGeometry args={[0.36, 0.42, 8.8, 12]} />
        <meshBasicMaterial color="#1a2230" fog={false} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const a = (i * Math.PI * 2) / 3 + 0.4;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.56, 4.4, Math.sin(a) * 0.56]}>
            <cylinderGeometry args={[0.21, 0.24, 8.8, 10]} />
            <meshBasicMaterial color="#2a3342" fog={false} />
          </mesh>
        );
      })}
      {/* Vertical glowing cyan-white elevator strip */}
      <mesh position={[0, 4.4, 0.39]}>
        <planeGeometry args={[0.1, 8.2]} />
        <meshBasicMaterial color="#ffdf9e" toneMapped={false} fog={false} transparent opacity={0.65} />
      </mesh>

      {/* Observation deck collar */}
      <mesh position={[0, 8.15, 0]}>
        <cylinderGeometry args={[1.05, 0.72, 0.75, 16]} />
        <meshBasicMaterial color="#1c2738" fog={false} />
      </mesh>

      {/* Iconic illuminated geodesic sphere */}
      <group ref={ballRef} position={[0, 9.65, 0]}>
        {/* Dark glass inner dome */}
        <mesh>
          <icosahedronGeometry args={[1.66, 2]} />
          <meshBasicMaterial color="#0b1b33" fog={false} />
        </mesh>
        {/* Glowing lattice wireframe */}
        <mesh>
          <icosahedronGeometry args={[1.73, 2]} />
          <meshBasicMaterial color="#8cd8ff" wireframe fog={false} transparent opacity={0.75} />
        </mesh>
        {/* Sparkling red, white & blue LED nodes */}
        <points geometry={ledPoints}>
          <pointsMaterial
            vertexColors
            size={0.22}
            sizeAttenuation
            toneMapped={false}
            fog={false}
          />
        </points>
        {/* Subtle halo glow */}
        <pointLight color="#6ab8ff" intensity={10} distance={9} decay={2} />
      </group>
    </group>
  );
}

/** Bank of America Plaza — tallest Dallas skyscraper with signature neon green outline */
function BankOfAmericaPlaza({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  const neon = '#1dff6a';
  const w = 2.65;
  const d = 1.95;
  const h = 15.2;

  const edgePositions: Array<[number, number, number]> = [
    [-w / 2, h / 2, d / 2],
    [w / 2, h / 2, d / 2],
    [-w / 2, h / 2, -d / 2],
    [w / 2, h / 2, -d / 2],
  ];

  return (
    <group position={position}>
      {/* Main monolith */}
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshBasicMaterial map={winTex} fog={false} />
      </mesh>
      {/* Stepped top tiers */}
      <mesh position={[0, h + 0.45, 0]}>
        <boxGeometry args={[w * 0.84, 0.9, d * 0.84]} />
        <meshBasicMaterial color="#0b1826" fog={false} />
      </mesh>
      <mesh position={[0, h + 1.05, 0]}>
        <boxGeometry args={[w * 0.62, 0.45, d * 0.62]} />
        <meshBasicMaterial color="#0b1826" fog={false} />
      </mesh>

      {/* Iconic vertical green neon LED corner tubes */}
      {edgePositions.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <boxGeometry args={[0.09, h + 0.08, 0.09]} />
          <meshBasicMaterial color={neon} toneMapped={false} fog={false} />
        </mesh>
      ))}
      {/* Horizontal green crown outlines */}
      {[h, h + 0.88, h + 1.28].map((hy, i) => {
        const s = i === 0 ? 1 : i === 1 ? 0.84 : 0.62;
        return (
          <group key={hy} position={[0, hy, 0]}>
            <mesh position={[0, 0, (d * s) / 2]}>
              <boxGeometry args={[w * s + 0.08, 0.09, 0.09]} />
              <meshBasicMaterial color={neon} toneMapped={false} fog={false} />
            </mesh>
            <mesh position={[0, 0, -(d * s) / 2]}>
              <boxGeometry args={[w * s + 0.08, 0.09, 0.09]} />
              <meshBasicMaterial color={neon} toneMapped={false} fog={false} />
            </mesh>
          </group>
        );
      })}
      {/* Vertical center green trim on front face */}
      <mesh position={[0, h / 2, d / 2 + 0.04]}>
        <boxGeometry args={[0.06, h, 0.04]} />
        <meshBasicMaterial color={neon} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** Renaissance Tower — dark skyscraper with signature glowing twin roof spires */
function RenaissanceTower({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 6.4, 0]}>
        <boxGeometry args={[2.5, 12.8, 2.0]} />
        <meshBasicMaterial map={winTex} fog={false} />
      </mesh>
      {/* Glowing double-X / horizontal crown strips */}
      {[12.78, 12.2].map((y) => (
        <mesh key={y} position={[0, y, 1.03]}>
          <boxGeometry args={[2.52, 0.08, 0.05]} />
          <meshBasicMaterial color="#e6f7ff" toneMapped={false} fog={false} />
        </mesh>
      ))}
      {/* Signature glowing rooftop twin spires */}
      {[-0.48, 0.48].map((sx) => (
        <group key={sx} position={[sx, 12.8, 0]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[0.36, 1.1, 0.36]} />
            <meshBasicMaterial color="#182538" fog={false} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.03, 0.14, 0.9, 6]} />
            <meshBasicMaterial color="#f0fbff" toneMapped={false} fog={false} />
          </mesh>
        </group>
      ))}
      {/* Center tallest mast */}
      <mesh position={[0, 14.3, 0]}>
        <cylinderGeometry args={[0.03, 0.08, 3.0, 6]} />
        <meshBasicMaterial color="#e8f8ff" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** Fountain Place — iconic emerald diagonal-sliced prism glass tower */
function FountainPlace({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position} rotation={[0, 0.45, 0]}>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[1.38, 1.45, 10.4, 4]} />
        <meshBasicMaterial map={winTex} color="#7fe6d2" fog={false} />
      </mesh>
      {/* Dramatic beveled diagonal emerald glass peak */}
      <mesh position={[0, 11.4, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.38, 2.2, 4]} />
        <meshBasicMaterial color="#163c48" fog={false} />
      </mesh>
      {/* Subtle glowing emerald edge accent */}
      <mesh position={[0, 11.4, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.41, 2.22, 4]} />
        <meshBasicMaterial color="#38ffc2" wireframe fog={false} transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/** Mercantile National Bank — Art-Deco limestone tower with glowing red clock & green spire */
function MercantileTower({
  position,
  winTex,
  clockTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
  clockTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      {/* Main Art-Deco shaft */}
      <mesh position={[0, 4.1, 0]}>
        <boxGeometry args={[1.85, 8.2, 1.65]} />
        <meshBasicMaterial map={winTex} color="#e8cfa8" fog={false} />
      </mesh>
      {/* Stepped clock pedestal */}
      <mesh position={[0, 8.95, 0]}>
        <boxGeometry args={[1.25, 1.5, 1.25]} />
        <meshBasicMaterial color="#423b38" fog={false} />
      </mesh>
      {/* Iconic glowing red clock faces on front & sides */}
      <mesh position={[0, 9.0, 0.64]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshBasicMaterial map={clockTex} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0.64, 9.0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshBasicMaterial map={clockTex} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[-0.64, 9.0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshBasicMaterial map={clockTex} toneMapped={false} fog={false} />
      </mesh>
      {/* Classic green-lit spire needle */}
      <mesh position={[0, 10.65, 0]}>
        <cylinderGeometry args={[0.04, 0.24, 1.9, 8]} />
        <meshBasicMaterial color="#34ff92" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 11.95, 0]}>
        <cylinderGeometry args={[0.02, 0.05, 0.9, 6]} />
        <meshBasicMaterial color="#eefcff" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** Comerica Bank Tower — tall dark tower with glowing blue-white arched crown */
function ComericaTower({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[2.35, 12.4, 1.9]} />
        <meshBasicMaterial map={winTex} fog={false} />
      </mesh>
      {/* Stepped blue-lit crown */}
      <mesh position={[0, 12.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 1.88, 18, 1, false, 0, Math.PI]} />
        <meshBasicMaterial color="#102845" fog={false} />
      </mesh>
      <mesh position={[0, 12.45, 0.96]}>
        <torusGeometry args={[1.02, 0.08, 8, 28, Math.PI]} />
        <meshBasicMaterial color="#58b8ff" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 12.42, 0.97]}>
        <boxGeometry args={[2.35, 0.08, 0.06]} />
        <meshBasicMaterial color="#6dc4ff" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** Energy Plaza — stepped tower with bright blue glowing pyramid top */
function EnergyPlaza({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 5.1, 0]}>
        <cylinderGeometry args={[1.38, 1.48, 10.2, 8]} />
        <meshBasicMaterial map={winTex} fog={false} />
      </mesh>
      {/* Signature glowing blue pyramid cap */}
      <mesh position={[0, 10.85, 0]} rotation={[0, Math.PI / 8, 0]}>
        <coneGeometry args={[1.32, 1.35, 8]} />
        <meshBasicMaterial color="#2a86ff" toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

/** AT&T Whitacre Tower + glowing Discovery District LED screen */
function AttTower({
  position,
  winTex,
}: {
  position: [number, number, number];
  winTex: THREE.CanvasTexture;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 5.4, 0]}>
        <boxGeometry args={[2.1, 10.8, 1.8]} />
        <meshBasicMaterial map={winTex} fog={false} />
      </mesh>
      {/* Vertical glowing purple-blue spine */}
      <mesh position={[-0.95, 5.4, 0.93]}>
        <boxGeometry args={[0.1, 10.6, 0.06]} />
        <meshBasicMaterial color="#5898ff" toneMapped={false} fog={false} />
      </mesh>
      {/* Bright AT&T blue globe emblem */}
      <mesh position={[0, 9.2, 0.94]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#22a8ff" toneMapped={false} fog={false} />
      </mesh>
      {/* Discovery District glowing blue LED media wall near base */}
      <mesh position={[-0.35, 2.2, 1.45]}>
        <planeGeometry args={[1.3, 2.4]} />
        <meshBasicMaterial color="#4da8ff" toneMapped={false} fog={false} transparent opacity={0.78} />
      </mesh>
    </group>
  );
}

function createRibbonDeckGeo(curve: THREE.CatmullRomCurve3, width = 1.65, segments = 56): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    curve.getTangentAt(u, tangent);
    side.crossVectors(tangent, up).normalize();
    const lx = p.x - side.x * (width / 2);
    const lz = p.z - side.z * (width / 2);
    const rx = p.x + side.x * (width / 2);
    const rz = p.z + side.z * (width / 2);
    positions.push(lx, p.y, lz, rx, p.y, rz);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Three elevated highway flyovers/merges + surface-road traffic cars
 * (with realistic headlights, red taillights, and slower congested lanes!)
 */
function HighwaySystem() {
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const carGroupRefs = useRef<Array<THREE.Group | null>>([]);

  // 3 graceful elevated highway curves merging & flying over one another
  const highways = useMemo(() => {
    const mainDeck = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-42, -3.55, -18.5),
      new THREE.Vector3(-18, -3.2, -20.0),
      new THREE.Vector3(0, -3.15, -20.5),
      new THREE.Vector3(18, -3.25, -19.8),
      new THREE.Vector3(42, -3.55, -17.5),
    ]);
    // Elevated merge/flyover arching cleanly OVER the main deck
    const flyoverNorth = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-34, -3.45, -22.5),
      new THREE.Vector3(-14, -1.9, -20.6),
      new THREE.Vector3(-1, -1.35, -19.4),
      new THREE.Vector3(12, -2.25, -21.2),
      new THREE.Vector3(34, -3.45, -24.5),
    ]);
    // Sweeping ramp merge joining main deck from the left-side avenue
    const mergeRamp = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-20, -3.95, -28.5),
      new THREE.Vector3(-13.5, -2.85, -24.0),
      new THREE.Vector3(-7, -2.35, -20.8),
      new THREE.Vector3(3, -3.12, -20.5),
    ]);
    // Surface road east-west avenue cars
    const surfaceAve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-44, -4.08, -26.2),
      new THREE.Vector3(0, -4.08, -26.2),
      new THREE.Vector3(44, -4.08, -26.2),
    ]);
    // Surface road north-south avenue crossing intersections
    const surfaceAveNS = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.5, -4.08, -12),
      new THREE.Vector3(1.5, -4.08, -38),
    ]);
    return [
      { curve: mainDeck, cars: 20, speed: 0.022, congested: true, isElevated: true, width: 1.7 },
      { curve: flyoverNorth, cars: 10, speed: 0.052, congested: false, isElevated: true, width: 1.4 },
      { curve: mergeRamp, cars: 6, speed: 0.044, congested: false, isElevated: true, width: 1.1 },
      { curve: surfaceAve1, cars: 14, speed: 0.028, congested: true, isElevated: false, width: 0 },
      { curve: surfaceAveNS, cars: 8, speed: 0.036, congested: false, isElevated: false, width: 0 },
    ];
  }, []);

  // Flat exact-coordinate highway ribbon decks (ZERO scale distortion!)
  const deckGeos = useMemo(
    () =>
      highways
        .filter((h) => h.isElevated)
        .map((h) => createRibbonDeckGeo(h.curve, h.width, 56)),
    [highways]
  );

  // Exact guardrail center dashed stripe along each elevated flyover
  const stripeGeos = useMemo(
    () =>
      highways
        .filter((h) => h.isElevated)
        .map((h) => createRibbonDeckGeo(h.curve, 0.09, 56)),
    [highways]
  );

  // Support pillars anchored directly under each elevated curve point
  const pillars = useMemo(() => {
    const res: Array<{ pos: [number, number, number]; h: number }> = [];
    highways
      .filter((h) => h.isElevated)
      .forEach((h) => {
        [0.16, 0.34, 0.52, 0.7, 0.86].forEach((u) => {
          const p = h.curve.getPointAt(u);
          const colH = Math.max(0.25, p.y - -4.2);
          res.push({ pos: [p.x, -4.2 + colH / 2, p.z], h: colH });
        });
      });
    return res;
  }, [highways]);

  useEffect(() => {
    return () => {
      deckGeos.forEach((g) => g.dispose());
      stripeGeos.forEach((g) => g.dispose());
    };
  }, [deckGeos, stripeGeos]);

  // Move cars smoothly along their curves (glued directly on top of exact deck!)
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.elapsedTime;
    const tangent = new THREE.Vector3();
    highways.forEach((hw, hi) => {
      const grp = carGroupRefs.current[hi];
      if (!grp) return;
      grp.children.forEach((car, ci) => {
        const lane = ci % 2 === 0 ? 1 : -1;
        const speedMul = hw.congested ? 0.55 + (lane > 0 ? 0.1 : 0.25) : 1.0;
        const spacing = hw.congested ? ci / hw.cars : (ci * 1.13) / hw.cars;
        let u = (spacing + t * hw.speed * speedMul * lane) % 1;
        if (u < 0) u += 1;
        const pt = hw.curve.getPointAt(u);
        hw.curve.getTangentAt(u, tangent);
        const sideOffset = lane * (hw.isElevated ? 0.32 : 0.36);
        const nx = -tangent.z * sideOffset;
        const nz = tangent.x * sideOffset;
        car.position.set(pt.x + nx, pt.y + 0.09, pt.z + nz);
        car.rotation.y = Math.atan2(tangent.x * lane, tangent.z * lane);
      });
    });
  });

  const carColors = ['#d8e2ee', '#2b394a', '#a8b8cc', '#5a222b', '#1c405c', '#e6c280'];

  return (
    <group name="dallas-highways-and-traffic">
      {/* Exact flat elevated asphalt highway ribbons */}
      {deckGeos.map((geo, idx) => (
        <mesh key={`deck-${idx}`} geometry={geo}>
          <meshBasicMaterial color={idx === 1 ? '#232e40' : '#1b2433'} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {/* Glowing amber median divider strips on elevated flyovers */}
      {stripeGeos.map((geo, idx) => (
        <mesh key={`stripe-${idx}`} geometry={geo} position={[0, 0.025, 0]}>
          <meshBasicMaterial color="#f0b848" side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {/* Concrete support pillars anchored straight beneath decks */}
      {pillars.map((pl, idx) => (
        <mesh key={`pil-${idx}`} position={pl.pos}>
          <boxGeometry args={[0.3, pl.h, 0.3]} />
          <meshBasicMaterial color="#1d2736" fog={false} />
        </mesh>
      ))}

      {/* Animated glowing cars with warm headlights (+Z) & red taillights (-Z) */}
      {highways.map((hw, hi) => (
        <group
          key={`cars-${hi}`}
          ref={(el) => {
            carGroupRefs.current[hi] = el;
          }}
        >
          {Array.from({ length: hw.cars }).map((_, ci) => (
            <group key={ci}>
              <mesh>
                <boxGeometry args={[0.26, 0.13, 0.56]} />
                <meshBasicMaterial color={carColors[(ci + hi) % carColors.length]} fog={false} />
              </mesh>
              {/* Headlights (front +Z) */}
              <mesh position={[0, 0.0, 0.29]}>
                <boxGeometry args={[0.22, 0.07, 0.04]} />
                <meshBasicMaterial color="#fff1c4" toneMapped={false} fog={false} />
              </mesh>
              {/* Taillights (rear -Z) */}
              <mesh position={[0, 0.0, -0.29]}>
                <boxGeometry args={[0.22, 0.07, 0.04]} />
                <meshBasicMaterial color="#ff2a3c" toneMapped={false} fog={false} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

interface CityBlock {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  tex: number;
  accent?: string;
}

export function DallasSkyline() {
  const warmTex = useMemo(() => createBuildingWindowTexture('warm', 3), []);
  const coolTex = useMemo(() => createBuildingWindowTexture('cool', 7), []);
  const mixedTex = useMemo(() => createBuildingWindowTexture('mixed', 11), []);
  const skyTex = useMemo(() => createSkyTexture(), []);
  const clockTex = useMemo(() => createClockTexture(), []);
  const groundTex = useMemo(() => createCityGroundTexture(), []);

  const beaconRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  useEffect(() => {
    return () => {
      warmTex.dispose();
      coolTex.dispose();
      mixedTex.dispose();
      skyTex.dispose();
      clockTex.dispose();
      groundTex.dispose();
    };
  }, [warmTex, coolTex, mixedTex, skyTex, clockTex, groundTex]);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const on = Math.sin(clock.elapsedTime * 3.1) > 0.25 ? 1 : 0.18;
    beaconRefs.current.forEach((m, idx) => {
      if (m) m.opacity = idx % 2 === 0 ? on : Math.sin(clock.elapsedTime * 2.6 + 1.5) > 0.25 ? 1 : 0.18;
    });
  });

  // Procedural supporting downtown buildings wrapping full 360° (including flanking & behind SR tower!)
  const fillerBuildings = useMemo<CityBlock[]>(() => {
    const blocks: CityBlock[] = [];
    let s = 31415;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const accents = ['#ff4d5c', '#46b6ff', '#4dffb5', '#b86cff'];
    // Main Downtown Dallas horizon blocks (-Z)
    for (let i = 0; i < 62; i++) {
      const x = -34 + rand() * 68;
      const z = -22 - rand() * 26;
      if (Math.abs(z + 20.2) < 2.2) continue;
      if (Math.abs(z + 26.2) < 1.9) continue;
      if (Math.abs(x - 1.5) < 1.9) continue;
      if (Math.hypot(x + 12.8, z + 26.5) < 3.4) continue;
      if (Math.hypot(x + 3.8, z + 31) < 3.2) continue;
      const w = 1.3 + rand() * 2.2;
      const d = 1.3 + rand() * 2.0;
      const centerFactor = 1 - Math.min(1, Math.abs(x) / 36);
      const depthFactor = z < -28 ? 1.0 : 0.55;
      const h = (2.2 + rand() * 7.8) * (0.55 + centerFactor * 0.7) * depthFactor;
      blocks.push({
        x,
        z,
        w,
        h,
        d,
        tex: i % 3,
        accent: rand() < 0.22 ? accents[Math.floor(rand() * accents.length)] : undefined,
      });
    }
    // Flanking & rear city blocks around the SR Skyscraper so 360° feels completely grounded
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (16 + rand() * 26);
      const z = -15 + rand() * 44;
      if (Math.abs(z + 20.2) < 2.2) continue;
      const w = 2.0 + rand() * 2.8;
      const d = 2.0 + rand() * 2.8;
      const h = 2.8 + rand() * 8.4;
      blocks.push({
        x,
        z,
        w,
        h,
        d,
        tex: i % 3,
        accent: rand() < 0.25 ? accents[Math.floor(rand() * accents.length)] : undefined,
      });
    }
    return blocks;
  }, []);

  const textures = [warmTex, coolTex, mixedTex];
  const baseY = -4.2;

  return (
    <group name="downtown-dallas-skyline">
      {/* Full seamless wrap-around curved night sky dome (zero edge seams when panning!) */}
      <mesh position={[0, 11.5, -18]}>
        <cylinderGeometry args={[56, 56, 48, 48, 1, true]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Full 360° city ground plane extending continuously beneath SR Tower AND Dallas! */}
      <mesh position={[0, baseY, -8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshBasicMaterial map={groundTex} fog={false} />
      </mesh>
      {/* Distant dark horizon skirt so zero void edge shows anywhere */}
      <mesh position={[0, baseY - 0.08, -8]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[76, 48]} />
        <meshBasicMaterial color="#070c16" fog={false} />
      </mesh>

      {/* Elevated highway flyovers, merges, surface roads & animated traffic cars */}
      <HighwaySystem />

      {/* === ICONIC DOWNTOWN DALLAS LANDMARKS === */}
      <group position={[0, baseY, 0]}>
        {/* Reunion Tower ("The Ball") on left */}
        <ReunionTower position={[-11.6, 0, -25.8]} />
        {/* Fountain Place emerald glass prism */}
        <FountainPlace position={[-7.6, 0, -32.5]} winTex={coolTex} />
        {/* Bank of America Plaza (tallest green neon outline!) */}
        <BankOfAmericaPlaza position={[-3.3, 0, -30.5]} winTex={mixedTex} />
        {/* Renaissance Tower (twin spires!) */}
        <RenaissanceTower position={[0.4, 0, -34.2]} winTex={coolTex} />
        {/* Energy Plaza (glowing blue pyramid top!) */}
        <EnergyPlaza position={[4.1, 0, -33.2]} winTex={warmTex} />
        {/* Mercantile National Bank (iconic red clock & green needle spire!) */}
        <MercantileTower position={[6.5, 0, -27.2]} winTex={warmTex} clockTex={clockTex} />
        {/* Comerica Bank Tower (glowing blue arched crown!) */}
        <ComericaTower position={[10.8, 0, -31.8]} winTex={mixedTex} />
        {/* AT&T Whitacre Tower + Discovery District */}
        <AttTower position={[14.2, 0, -27.2]} winTex={coolTex} />

        {/* Surrounding downtown towers */}
        {fillerBuildings.map((b, idx) => (
          <group key={idx} position={[b.x, b.h / 2, b.z]}>
            <mesh>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshBasicMaterial map={textures[b.tex]} fog={false} />
            </mesh>
            {b.accent && (
              <mesh position={[0, b.h / 2 + 0.05, b.d / 2]}>
                <boxGeometry args={[b.w + 0.05, 0.08, 0.08]} />
                <meshBasicMaterial color={b.accent} toneMapped={false} fog={false} />
              </mesh>
            )}
          </group>
        ))}

        {/* Blinking red aviation beacons on top of tallest landmarks */}
        {[
          [-3.3, 16.55, -30.5],
          [0.4, 15.85, -34.2],
          [6.5, 12.45, -27.2],
          [10.8, 13.7, -31.8],
        ].map((pos, i) => (
          <mesh key={i} position={pos as [number, number, number]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial
              ref={(el) => {
                beaconRefs.current[i] = el;
              }}
              color="#ff2e3d"
              toneMapped={false}
              fog={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
