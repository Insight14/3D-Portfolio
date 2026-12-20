import type { PanelId } from './store';

export const PALETTE = {
  bg: '#050b14',
  panelDark: '#101d29',
  panelMid: '#1b2b38',
  panelLight: '#27435a',
  wallLight: '#6e8091',
  cyan: '#46e6ff',
  cyanSoft: '#7ef0ff',
  deepWater: '#046a94',
  shallowWater: '#5ff0ff',
  amber: '#e8a33d',
  alarmRed: '#ff3444',
  psychicPurple: '#b87cff',
  textBright: '#eefaff',
  textMuted: '#8eb6c9',
};

export const HOME_CAMERA = {
  position: [0, 2.12, 9.75] as [number, number, number],
  target: [0, 2.18, 0] as [number, number, number],
  fov: 48,
};

export const INTRO_CAMERA = {
  position: [0, 2.38, 3.35] as [number, number, number],
  target: [0, 2.32, 0] as [number, number, number],
  fov: 42,
};

export const ROOM = {
  width: 18,
  length: 28, // z from -14 to +14
  height: 5.5,
  backZ: -13.5,
  frontZ: 13.5,
};

export interface WorkstationConfig {
  id: PanelId;
  label: string;
  tag: string;
  code: string;
  /** World position of the workstation desk base on floor y=0 */
  position: [number, number, number];
  /** Y rotation of workstation + hologram panel facing inward toward viewer */
  rotationY: number;
  /** Height of hologram center above floor */
  panelHeight: number;
  /** Panel dimensions */
  panelSize: [number, number];
  /** Camera look-at target (usually hologram center) */
  cameraTarget: [number, number, number];
  /** Camera position ~3m in front of the hologram */
  cameraPos: [number, number, number];
  /** Subtitle line shown on the 3D hologram teaser texture */
  teaserLine: string;
  /** Accent hex override (defaults to cyan) */
  accent?: string;
}

function makePanelConfig(
  cfg: Omit<WorkstationConfig, 'cameraTarget' | 'cameraPos'> & { focusDist?: number }
): WorkstationConfig {
  const { position, rotationY, panelHeight, focusDist = 3.05 } = cfg;
  const target: [number, number, number] = [position[0], panelHeight, position[2]];
  // Forward normal of panel rotated by rotationY around Y (local +Z points toward viewer)
  const nx = Math.sin(rotationY);
  const nz = Math.cos(rotationY);
  const camPos: [number, number, number] = [
    target[0] + nx * focusDist,
    target[1] + 0.04,
    target[2] + nz * focusDist,
  ];
  return {
    ...cfg,
    cameraTarget: target,
    cameraPos: camPos,
  };
}

export const WORKSTATIONS: WorkstationConfig[] = [
  makePanelConfig({
    id: 'projects',
    label: 'PROJECTS',
    tag: '[ PROJECTS ]',
    code: 'TERM-01',
    position: [-5.9, 0, -7.8],
    rotationY: 0.34,
    panelHeight: 2.15,
    panelSize: [2.2, 1.34],
    teaserLine: '10 PROJECTS · REPOS & DEMOS',
    focusDist: 3.1,
  }),
  makePanelConfig({
    id: 'skills',
    label: 'SKILLS',
    tag: '[ SKILLS ]',
    code: 'TERM-02',
    position: [5.9, 0, -7.8],
    rotationY: -0.34,
    panelHeight: 2.15,
    panelSize: [2.2, 1.34],
    teaserLine: 'FULL-STACK · AI · EMBEDDED',
    focusDist: 3.1,
  }),
  makePanelConfig({
    id: 'experience',
    label: 'EXPERIENCE',
    tag: '[ EXPERIENCE ]',
    code: 'TERM-03',
    position: [-7.05, 0, -2.5],
    rotationY: 0.78,
    panelHeight: 2.48,
    panelSize: [2.15, 1.32],
    teaserLine: 'IBM · UTD · HANDSHAKE · ICODE',
    focusDist: 3.0,
  }),
  makePanelConfig({
    id: 'hobbies',
    label: 'ABOUT & LAB',
    tag: '[ ABOUT / HOBBIES ]',
    code: 'TERM-04',
    position: [7.05, 0, -2.5],
    rotationY: -0.78,
    panelHeight: 2.75,
    panelSize: [2.15, 1.32],
    teaserLine: 'CS · STATS · LEGAL RESEARCH',
    focusDist: 3.0,
  }),
  makePanelConfig({
    id: 'contact',
    label: 'CONTACT',
    tag: '[ CONTACT ]',
    code: 'KIOSK-05',
    position: [4.75, 0, 2.35],
    rotationY: -0.58,
    panelHeight: 1.44,
    panelSize: [1.5, 0.92],
    teaserLine: 'DIRECT COMMS OPEN',
    focusDist: 2.55,
  }),
];

export const WORKSTATION_BY_ID: Record<PanelId, WorkstationConfig> = WORKSTATIONS.reduce(
  (acc, ws) => {
    acc[ws.id] = ws;
    return acc;
  },
  {} as Record<PanelId, WorkstationConfig>
);

export const DECOR_TUBE_POSITIONS: Array<[number, number, number]> = [
  [-4.35, 0, -10.0],
  [4.35, 0, -10.0],
  [-7.2, 0, -4.1],
  [7.2, 0, -4.1],
];
