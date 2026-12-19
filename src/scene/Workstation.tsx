import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorkstationConfig } from '../sceneConfig';
import { useLabStore } from '../store';

function createHologramTexture(ws: WorkstationConfig, alarm: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  const primary = alarm ? '#ff4d5c' : '#46e6ff';
  const soft = alarm ? 'rgba(255, 77, 92, 0.22)' : 'rgba(70, 230, 255, 0.22)';
  const bg = alarm ? 'rgba(42, 8, 14, 0.84)' : 'rgba(5, 22, 38, 0.84)';

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Panel glass fill
  ctx.fillStyle = bg;
  ctx.fillRect(10, 10, 748, 460);

  // Subtle inner grid
  ctx.strokeStyle = alarm ? 'rgba(255, 80, 96, 0.09)' : 'rgba(70, 230, 255, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 10; x <= 758; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, 470);
    ctx.stroke();
  }
  for (let y = 10; y <= 470; y += 38) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(758, y);
    ctx.stroke();
  }

  // Outer glowing border
  ctx.strokeStyle = primary;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 744, 456);

  // Corner brackets
  const b = 34;
  ctx.lineWidth = 8;
  [
    [12, 12, 1, 1],
    [756, 12, -1, 1],
    [12, 468, 1, -1],
    [756, 468, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * b);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * b, cy);
    ctx.stroke();
  });

  // Top header bar
  ctx.fillStyle = soft;
  ctx.fillRect(16, 16, 736, 56);
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(46, 44, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 22px monospace';
  ctx.fillStyle = primary;
  ctx.fillText(ws.code, 68, 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(220, 248, 255, 0.85)';
  ctx.fillText('ONLINE // CLICK TO FOCUS', 728, 52);
  ctx.textAlign = 'left';

  // Main section tag
  ctx.font = 'bold 62px "Orbitron", sans-serif';
  ctx.fillStyle = '#f2fcff';
  ctx.shadowColor = primary;
  ctx.shadowBlur = 18;
  ctx.textAlign = 'center';
  ctx.fillText(ws.tag, 384, 212);
  ctx.shadowBlur = 0;

  // Subtitle
  ctx.font = '26px monospace';
  ctx.fillStyle = primary;
  ctx.fillText(ws.teaserLine, 384, 266);

  // Mini sci-fi telemetry bar chart at bottom
  const bars = 26;
  const barW = 18;
  const gap = 8;
  const startX = (768 - bars * (barW + gap)) / 2;
  for (let i = 0; i < bars; i++) {
    const seed = Math.abs(Math.sin(i * 1.3 + ws.position[0] + ws.position[2]));
    const h = 18 + seed * 72;
    ctx.fillStyle = i % 3 === 0 ? primary : soft;
    ctx.fillRect(startX + i * (barW + gap), 418 - h, barW, h);
  }

  // Horizontal scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 14; y < 466; y += 6) {
    ctx.fillRect(14, y, 740, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDeskScreenTexture(alarm: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const col = alarm ? '#ff4d5c' : '#46e6ff';
  ctx.fillStyle = '#061522';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 152);
  // Waveform
  ctx.beginPath();
  for (let x = 16; x < 240; x += 4) {
    const y = 80 + Math.sin(x * 0.08) * 28 + Math.cos(x * 0.19) * 14;
    if (x === 16) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(18, 128, 22 + ((i * 31) % 120), 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Workstation({ config }: { config: WorkstationConfig }) {
  const activePanel = useLabStore((s) => s.activePanel);
  const hoveredPanel = useLabStore((s) => s.hoveredPanel);
  const alarmActive = useLabStore((s) => s.alarmActive);
  const overloadActive = useLabStore((s) => s.overloadActive);
  const reducedMotion = useLabStore((s) => s.reducedMotion);
  const setActivePanel = useLabStore((s) => s.setActivePanel);
  const setHoveredPanel = useLabStore((s) => s.setHoveredPanel);

  const isHovered = hoveredPanel === config.id;
  const isActive = activePanel === config.id;

  const panelGroupRef = useRef<THREE.Group>(null);
  const screenMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const frameMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const holoTex = useMemo(() => createHologramTexture(config, alarmActive), [config, alarmActive]);
  const deskTex = useMemo(() => createDeskScreenTexture(alarmActive), [alarmActive]);

  useEffect(() => {
    return () => {
      holoTex.dispose();
      deskTex.dispose();
    };
  }, [holoTex, deskTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const pulse = reducedMotion ? 1 : 0.88 + Math.sin(t * 2.1 + config.position[0]) * 0.12;
    if (panelGroupRef.current) {
      const targetY =
        config.panelHeight +
        (isHovered ? 0.08 : 0) +
        (reducedMotion ? 0 : Math.sin(t * 1.15 + config.position[2]) * 0.032);
      panelGroupRef.current.position.y = THREE.MathUtils.lerp(
        panelGroupRef.current.position.y,
        targetY,
        Math.min(1, delta * 6)
      );
      const targetScale = isActive ? 1.07 : isHovered ? 1.05 : 1.0;
      const nextScale = THREE.MathUtils.lerp(panelGroupRef.current.scale.x, targetScale, Math.min(1, delta * 7));
      panelGroupRef.current.scale.setScalar(nextScale);
    }
    const erraticFlicker =
      overloadActive && !reducedMotion
        ? (Math.sin(t * 49.0 + config.position[0] * 3.1) > -0.22 ? 1.0 : 0.14)
        : 1.0;

    if (screenMatRef.current) {
      const targetOp = (isActive ? 0.96 : isHovered ? 0.98 : 0.82 * pulse) * erraticFlicker;
      screenMatRef.current.opacity = overloadActive
        ? targetOp
        : THREE.MathUtils.lerp(screenMatRef.current.opacity, targetOp, Math.min(1, delta * 8));
    }
    if (frameMatRef.current) {
      frameMatRef.current.opacity = (isHovered || isActive ? 1.0 : 0.58 * pulse) * erraticFlicker;
    }
  });

  const accent = overloadActive ? '#a855ff' : alarmActive ? '#ff4454' : '#46e6ff';
  const [pw, ph] = config.panelSize;
  const isKiosk = config.id === 'contact';

  return (
    <group
      name={`workstation-${config.id}`}
      position={config.position}
      rotation={[0, config.rotationY, 0]}
    >
      {/* === PROCEDURAL SCI-FI WORKSTATION CONSOLE === */}
      {/* Floor base plate */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[isKiosk ? 1.25 : 1.95, 0.1, 1.05]} />
        <meshStandardMaterial color="#182735" roughness={0.48} metalness={0.62} />
      </mesh>
      {/* Glowing perimeter base strip */}
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[isKiosk ? 1.38 : 2.12, 1.2]} />
        <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={isHovered ? 0.55 : 0.2} />
      </mesh>

      {/* Main pedestal column */}
      <mesh position={[0, 0.54, -0.05]} castShadow receiveShadow>
        <boxGeometry args={[isKiosk ? 0.65 : 1.32, 0.92, 0.52]} />
        <meshStandardMaterial color="#2c4154" roughness={0.42} metalness={0.48} />
      </mesh>

      {/* Angled console desk top */}
      <mesh position={[0, 1.02, 0.08]} rotation={[0.24, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[isKiosk ? 1.1 : 1.82, 0.12, 0.72]} />
        <meshStandardMaterial color="#3c5266" roughness={0.38} metalness={0.44} />
      </mesh>

      {/* Glowing keyboard / control deck */}
      <mesh position={[0, 1.09, 0.14]} rotation={[0.24 - Math.PI / 2, 0, 0]}>
        <planeGeometry args={[isKiosk ? 0.72 : 1.15, 0.34]} />
        <meshBasicMaterial color={accent} toneMapped={false} transparent opacity={0.22} />
      </mesh>

      {/* Small desk monitor backing */}
      <mesh position={[0, 1.26, -0.18]} rotation={[-0.22, 0, 0]} castShadow>
        <boxGeometry args={[isKiosk ? 0.75 : 1.18, 0.42, 0.06]} />
        <meshStandardMaterial color="#1a2936" roughness={0.42} metalness={0.68} />
      </mesh>
      {/* Live desk telemetry screen */}
      <mesh position={[0, 1.26, -0.145]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[isKiosk ? 0.67 : 1.08, 0.35]} />
        <meshBasicMaterial map={deskTex} toneMapped={false} />
      </mesh>

      {/* Emitter beam from console up to hologram */}
      <mesh position={[0, (1.28 + config.panelHeight - ph / 2) * 0.5, -0.02]}>
        <cylinderGeometry args={[pw * 0.36, 0.22, Math.max(0.2, config.panelHeight - ph / 2 - 1.15), 16, 1, true]} />
        <meshBasicMaterial
          color={accent}
          transparent
          opacity={isHovered ? 0.16 : 0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* === INTERACTIVE FLOATING HOLOGRAM PANEL === */}
      <group ref={panelGroupRef} position={[0, config.panelHeight, 0]}>
        {/* Main clickable hologram display */}
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            if (e.delta > 6) return;
            setActivePanel(config.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredPanel(config.id);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHoveredPanel(null);
            document.body.style.cursor = 'auto';
          }}
        >
          <planeGeometry args={[pw, ph]} />
          <meshBasicMaterial
            ref={screenMatRef}
            map={holoTex}
            transparent
            opacity={0.86}
            toneMapped={false}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>

        {/* Outer halo glow rim */}
        <mesh position={[0, 0, -0.015]}>
          <planeGeometry args={[pw + 0.09, ph + 0.09]} />
          <meshBasicMaterial
            ref={frameMatRef}
            color={accent}
            transparent
            opacity={0.42}
            toneMapped={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
