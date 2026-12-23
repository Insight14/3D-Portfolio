import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, Sparkles, Database, Network, Eye, RefreshCw } from 'lucide-react';
import {
  siReact,
  siNextdotjs,
  siNodedotjs,
  siVuedotjs,
  siAngular,
  siSwift,
  siDotnet,
  siJavascript,
  siHtml5,
  siCss,
  siFigma,
  siYolo,
  siPython,
  siOpenjdk,
  siCplusplus,
  siR,
  siPostgresql,
  siExpress,
  siMongodb,
  siFirebase,
  siFastapi,
  siPostman,
  siRedis,
  siGit,
  siDocker,
  siNpm,
  siLangchain,
  siLanggraph,
  siWireshark,
  siOpencv,
} from 'simple-icons';
import { skillGroups } from '../content';
import { useLabStore } from '../store';

interface SkillIconDef {
  name: string;
  category: string;
  color: string;
  featured?: boolean;
  svgPath?: string;
  custom?: 'java' | 'aws' | 'csharp' | 'sql' | 'rest' | 'bs4' | 'agile' | 'cv';
}

function normalizeHex(hex: string): string {
  // Ensure very dark brand logos (Next.js, Express, etc.) stay vivid on dark glass
  const dark = ['#000000', '#181717', '#222222', '#101010', '#0a0a0a'];
  if (dark.includes(hex.toLowerCase())) return '#e8f7ff';
  return `#${hex}`;
}

function renderCustomSvg(kind: NonNullable<SkillIconDef['custom']>, color: string, size: number) {
  switch (kind) {
    case 'java':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
          <path d="M9.5 17.5c2.2 1.2 6.8 1 7.6-.8M8 14.5c2.6.9 6.6.8 8.3-.2M7 11.2h8.2c0 2.7-1.7 4.4-4.1 4.4S7 13.9 7 11.2z" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.2 11.5h1.5a1.6 1.6 0 0 1 0 3.2h-1.7" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M10.2 8.4c-.4-1.2.9-1.9.6-3.4M13.2 8.4c-.4-1.2.9-1.9.6-3.4" stroke="#ff7a45" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'aws':
      return (
        <svg viewBox="0 0 24 24" width={size + 4} height={size + 4} fill="none">
          <text x="12" y="13.5" textAnchor="middle" fill="#eef6ff" fontSize="8.2" fontWeight="700" fontFamily="sans-serif" letterSpacing="-0.3">
            AWS
          </text>
          <path d="M4.5 16.4c4.5 3.1 10.6 3.1 14.8.2" stroke="#ff9900" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M17.2 15.8l2.5.5-.8 2.4" stroke="#ff9900" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'csharp':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
          <polygon points="12,2.2 20.5,7.1 20.5,16.9 12,21.8 3.5,16.9 3.5,7.1" stroke={color} strokeWidth="1.6" fill="rgba(155, 79, 150, 0.22)" />
          <text x="12" y="15" textAnchor="middle" fill="#f3e6ff" fontSize="9.2" fontWeight="700" fontFamily="sans-serif">
            C#
          </text>
        </svg>
      );
    case 'sql':
      return <Database size={Math.round(size * 0.92)} color={color} />;
    case 'rest':
      return <Network size={Math.round(size * 0.92)} color={color} />;
    case 'bs4':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
          <path d="M4.5 11.5h15a7.5 7.5 0 0 1-15 0z" stroke={color} strokeWidth="1.7" />
          <path d="M3 18h18" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M9 8.5c0-1.5 1-2.2 1-3.5M14 8.5c0-1.5 1-2.2 1-3.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'agile':
      return <RefreshCw size={Math.round(size * 0.92)} color={color} />;
    case 'cv':
      return <Eye size={Math.round(size * 0.92)} color={color} />;
  }
}

const TECH_LOGOS: SkillIconDef[] = [
  // Front End
  { name: 'React.js', category: 'Front End', color: normalizeHex(siReact.hex), featured: true, svgPath: siReact.path },
  { name: 'Next.js', category: 'Front End', color: '#e8f7ff', svgPath: siNextdotjs.path },
  { name: 'Node.js', category: 'Front End', color: normalizeHex(siNodedotjs.hex), svgPath: siNodedotjs.path },
  { name: 'Vue', category: 'Front End', color: normalizeHex(siVuedotjs.hex), svgPath: siVuedotjs.path },
  { name: 'Angular', category: 'Front End', color: '#ff4f6c', svgPath: siAngular.path },
  { name: 'Swift', category: 'Front End', color: normalizeHex(siSwift.hex), svgPath: siSwift.path },
  { name: 'C#', category: 'Front End', color: '#b56bff', custom: 'csharp' },
  { name: 'JavaScript', category: 'Front End', color: normalizeHex(siJavascript.hex), svgPath: siJavascript.path },
  { name: 'HTML/CSS', category: 'Front End', color: normalizeHex(siHtml5.hex), svgPath: siHtml5.path },
  { name: 'CSS3', category: 'Front End', color: '#38aaff', svgPath: siCss.path },
  { name: 'Figma', category: 'Front End', color: normalizeHex(siFigma.hex), svgPath: siFigma.path },
  { name: 'YOLOv8', category: 'Front End', color: '#46e6ff', svgPath: siYolo.path },

  // Back End
  { name: 'Python', category: 'Back End', color: '#58b4ff', featured: true, svgPath: siPython.path },
  { name: 'Java', category: 'Back End', color: '#5aa9e6', featured: true, custom: 'java' },
  { name: 'C++', category: 'Back End', color: '#589eff', svgPath: siCplusplus.path },
  { name: 'R', category: 'Back End', color: '#5898ff', svgPath: siR.path },
  { name: 'SQL', category: 'Back End', color: '#46e6ff', featured: true, custom: 'sql' },
  { name: 'Express.js', category: 'Back End', color: '#d8f2ff', svgPath: siExpress.path },
  { name: 'MongoDB', category: 'Back End', color: '#4dff88', svgPath: siMongodb.path },
  { name: 'Firebase', category: 'Back End', color: normalizeHex(siFirebase.hex), svgPath: siFirebase.path },
  { name: 'FastAPI', category: 'Back End', color: '#22e2b8', svgPath: siFastapi.path },
  { name: 'Postman', category: 'Back End', color: normalizeHex(siPostman.hex), svgPath: siPostman.path },
  { name: 'AWS', category: 'Back End', color: '#ff9900', featured: true, custom: 'aws' },
  { name: 'REST APIs', category: 'Back End', color: '#78e8ff', custom: 'rest' },
  { name: 'Redis', category: 'Back End', color: '#ff5247', svgPath: siRedis.path },
  { name: 'PostgreSQL', category: 'Back End', color: '#6ba8ff', svgPath: siPostgresql.path },

  // Developer Tools
  { name: 'Git', category: 'Developer Tools', color: normalizeHex(siGit.hex), featured: true, svgPath: siGit.path },
  { name: 'Docker', category: 'Developer Tools', color: '#38aaff', svgPath: siDocker.path },
  { name: 'npm', category: 'Developer Tools', color: '#ff4c4c', svgPath: siNpm.path },
  { name: 'BeautifulSoup', category: 'Developer Tools', color: '#6ce8d4', custom: 'bs4' },
  { name: 'LangChain', category: 'Developer Tools', color: '#4dffbe', featured: true, svgPath: siLangchain.path },
  { name: 'LangGraph', category: 'Developer Tools', color: '#7ceeff', svgPath: siLanggraph.path },
  { name: 'Agile/Scrum', category: 'Developer Tools', color: '#7ab8ff', custom: 'agile' },
  { name: 'Wireshark', category: 'Developer Tools', color: '#4da8ff', svgPath: siWireshark.path },
  { name: 'OpenCV / CV', category: 'Developer Tools', color: '#58ff9a', featured: true, svgPath: siOpencv.path },
];

// Keep bundle tree-shaken cleanly
void siDotnet;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const listItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const } },
};

export function SkillsSection() {
  const [viewMode, setViewMode] = useState<'float' | 'list'>('float');
  const [hovered, setHovered] = useState<SkillIconDef | null>(null);
  const reducedMotion = useLabStore((s) => s.reducedMotion);

  const arenaRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const hoveredIdxRef = useRef<number | null>(null);

  // Seed initial positions in a clean loose grid so logos never stack on load
  const initialParticles = useMemo<Particle[]>(() => {
    const cols = 7;
    const rows = Math.ceil(TECH_LOGOS.length / cols);
    return TECH_LOGOS.map((_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jitterX = (Math.sin(i * 12.9898) * 0.5) * 0.04;
      const jitterY = (Math.cos(i * 78.233) * 0.5) * 0.04;
      const speed = 0.018 + (i % 5) * 0.006;
      const angle = ((i * 137.5) * Math.PI) / 180;
      return {
        x: Math.min(0.92, Math.max(0.08, (col + 0.5) / cols + jitterX)),
        y: Math.min(0.88, Math.max(0.12, (row + 0.5) / rows + jitterY)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        phase: i * 0.7,
      };
    });
  }, []);

  const particlesRef = useRef<Particle[]>(initialParticles.map((p) => ({ ...p })));

  useEffect(() => {
    if (viewMode !== 'float') return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const arena = arenaRef.current;
      if (arena) {
        const w = arena.clientWidth || 760;
        const h = arena.clientHeight || 380;
        const t = now * 0.001;
        const isMobile = window.innerWidth <= 640;
        const particles = particlesRef.current;
        const radii = TECH_LOGOS.map((skill) =>
          skill.featured ? (isMobile ? 32 : 39) : (isMobile ? 20 : 24)
        );

        // Move particles in pixel space using normalized state (0..1)
        particles.forEach((p, idx) => {
          const isHov = hoveredIdxRef.current === idx;
          if (!reducedMotion && !isHov) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            const padX = (radii[idx] + 6) / w;
            const padY = (radii[idx] + 6) / h;

            if (p.x < padX || p.x > 1 - padX) {
              p.vx *= -1;
              p.x = Math.max(padX, Math.min(1 - padX, p.x));
            }
            if (p.y < padY || p.y > 1 - padY) {
              p.vy *= -1;
              p.y = Math.max(padY, Math.min(1 - padY, p.y));
            }
          }
        });

        // Gentle soft repulsion so featured larger orbs stay readable and don't swallow small ones
        if (!reducedMotion) {
          for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
              const pi = particles[i];
              const pj = particles[j];
              const dx = (pj.x - pi.x) * w;
              const dy = (pj.y - pi.y) * h;
              const distSq = dx * dx + dy * dy;
              const minDist = radii[i] + radii[j] + 6;
              if (distSq > 0.01 && distSq < minDist * minDist) {
                const dist = Math.sqrt(distSq);
                const push = ((minDist - dist) * 0.16) / minDist;
                const nx = dx / dist;
                const ny = dy / dist;
                const rx = (nx * push * 8) / w;
                const ry = (ny * push * 8) / h;
                if (hoveredIdxRef.current !== i) {
                  pi.x -= rx;
                  pi.y -= ry;
                }
                if (hoveredIdxRef.current !== j) {
                  pj.x += rx;
                  pj.y += ry;
                }
              }
            }
          }
        }

        particles.forEach((p, idx) => {
          const isHov = hoveredIdxRef.current === idx;
          const r = radii[idx];
          const bobX = reducedMotion || isHov ? 0 : Math.sin(t * 0.9 + p.phase) * 4;
          const bobY = reducedMotion || isHov ? 0 : Math.cos(t * 1.1 + p.phase) * 5;
          const px = p.x * w + bobX - r;
          const py = p.y * h + bobY - r;

          const el = nodeRefs.current[idx];
          if (el) {
            el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${isHov ? 1.24 : 1})`;
          }
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [viewMode, reducedMotion]);

  const coursework = skillGroups[3]?.items ?? [];

  return (
    <div>
      {/* View switch header */}
      <div className="skills-toolbar">
        <div className="skills-status">
          {viewMode === 'float' ? (
            hovered ? (
              <span style={{ color: hovered.color }}>
                <strong>{hovered.name}</strong> · {hovered.category.toUpperCase()}
              </span>
            ) : (
              <span>HOVER OR TAP ANY LOGO TO INSPECT</span>
            )
          ) : (
            <span>ORIGINAL CATEGORIZED LIST VIEW</span>
          )}
        </div>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            setHovered(null);
            hoveredIdxRef.current = null;
            setViewMode((m) => (m === 'float' ? 'list' : 'float'));
          }}
        >
          {viewMode === 'float' ? (
            <>
              <LayoutGrid size={13} /> <span>Original View</span>
            </>
          ) : (
            <>
              <Sparkles size={13} /> <span>Floating Logos</span>
            </>
          )}
        </button>
      </div>

      {viewMode === 'float' ? (
        <>
          <div ref={arenaRef} className="skills-float-arena" role="region" aria-label="Floating technology logos">
            {TECH_LOGOS.map((skill, idx) => {
              const isHov = hovered?.name === skill.name;
              const isFeatured = Boolean(skill.featured);
              const iconSize = isFeatured ? 36 : 21;
              return (
                <button
                  key={skill.name}
                  type="button"
                  ref={(el) => {
                    nodeRefs.current[idx] = el;
                  }}
                  className={`skill-orb ${isFeatured ? 'is-featured' : ''} ${isHov ? 'is-hovered' : ''}`}
                  style={{
                    borderColor: isHov
                      ? skill.color
                      : isFeatured
                        ? `${skill.color}88`
                        : 'rgba(70, 230, 255, 0.28)',
                    boxShadow: isHov
                      ? `0 0 28px ${skill.color}aa, inset 0 0 14px ${skill.color}55`
                      : isFeatured
                        ? `0 0 18px ${skill.color}44, inset 0 0 10px ${skill.color}22`
                        : `0 0 12px rgba(4, 106, 148, 0.28)`,
                  }}
                  aria-label={`${skill.name} (${skill.category})`}
                  onMouseEnter={() => {
                    hoveredIdxRef.current = idx;
                    setHovered(skill);
                  }}
                  onMouseLeave={() => {
                    hoveredIdxRef.current = null;
                    setHovered(null);
                  }}
                  onFocus={() => {
                    hoveredIdxRef.current = idx;
                    setHovered(skill);
                  }}
                  onBlur={() => {
                    hoveredIdxRef.current = null;
                    setHovered(null);
                  }}
                  onClick={() => setHovered(skill)}
                >
                  {skill.svgPath ? (
                    <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill={skill.color} aria-hidden="true">
                      <path d={skill.svgPath} />
                    </svg>
                  ) : skill.custom ? (
                    renderCustomSvg(skill.custom, skill.color, iconSize)
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="skills-coursework-bar">
            <span className="skills-cw-label">COURSEWORK</span>
            <div className="chip-row" style={{ margin: 0 }}>
              {coursework.map((c) => (
                <span key={c} className="chip chip-subtle">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <motion.div variants={listVariants} initial="hidden" animate="visible" className="grid-2">
          {skillGroups.map((grp) => (
            <motion.article key={grp.category} variants={listItemVariants} className="holo-card">
              <div className="card-head">
                <h3 className="card-title">{grp.category.toUpperCase()}</h3>
                <span className="card-meta">{grp.items.length} UNITS</span>
              </div>
              <div className="chip-row" style={{ marginTop: 6 }}>
                {grp.items.map((item) => (
                  <span key={item} className="chip">
                    {item}
                  </span>
                ))}
              </div>
            </motion.article>
          ))}
        </motion.div>
      )}
    </div>
  );
}
