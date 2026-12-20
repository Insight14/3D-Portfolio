import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ExternalLink, Mail, MapPin, Phone, Github, Linkedin, GraduationCap, Terminal } from 'lucide-react';
import {
  academicProfile,
  additionalProjects,
  contact,
  experience,
  featuredProjects,
  skillGroups,
  type ProjectItem,
} from '../content';
import { useLabStore, type PanelId } from '../store';
import { WORKSTATION_BY_ID } from '../sceneConfig';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function ProjectCard({ proj }: { proj: ProjectItem }) {
  return (
    <motion.article variants={itemVariants} className="holo-card project-card">
      <div className={`project-media ${proj.imageFit === 'contain' ? 'is-logo' : ''}`}>
        {proj.image ? (
          <img
            src={proj.image}
            alt={`${proj.name} preview`}
            loading="lazy"
            className={proj.imageFit === 'contain' ? 'img-contain' : 'img-cover'}
          />
        ) : (
          <div className="project-placeholder">
            <span>{proj.name.toUpperCase()}</span>
            <small>IMAGE COMING SOON</small>
          </div>
        )}
      </div>

      <div className="project-card-body">
        <div className="card-head">
          <h3 className="card-title">{proj.name}</h3>
          <span className={`chip ${proj.status === 'FEATURED' ? '' : 'chip-subtle'}`}>
            {proj.status}
          </span>
        </div>
        <p className="card-desc project-summary">{proj.summary}</p>
        {proj.stack.length > 0 && (
          <div className="chip-row">
            {proj.stack.map((tech) => (
              <span key={tech} className="chip">
                {tech}
              </span>
            ))}
          </div>
        )}
        <a href={proj.link} target="_blank" rel="noreferrer" className="ext-link">
          VIEW REPO <ExternalLink size={12} />
        </a>
      </div>
    </motion.article>
  );
}

function ProjectsContent() {
  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      <div className="grid-2">
        {featuredProjects.map((proj) => (
          <ProjectCard key={proj.name} proj={proj} />
        ))}
      </div>

      <motion.h4 variants={itemVariants} className="section-subhead">
        More Projects
      </motion.h4>
      <div className="grid-2">
        {additionalProjects.map((proj) => (
          <ProjectCard key={proj.name} proj={proj} />
        ))}
      </div>
    </motion.div>
  );
}

function ExperienceContent() {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      {experience.map((exp) => (
        <motion.article key={`${exp.org}-${exp.role}`} variants={itemVariants} className="holo-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">{exp.role}</h3>
              <div className="card-sub">
                {exp.location ? `${exp.org} · ${exp.location}` : exp.org}
              </div>
            </div>
            <span className="card-meta">{exp.dates}</span>
          </div>
          <ul className="card-bullets">
            {exp.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
          <div className="chip-row">
            {exp.tags.map((t) => (
              <span key={t} className="chip">
                {t}
              </span>
            ))}
          </div>
        </motion.article>
      ))}
    </motion.div>
  );
}

function SkillsContent() {
  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid-2">
      {skillGroups.map((grp) => (
        <motion.article key={grp.category} variants={itemVariants} className="holo-card">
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
  );
}

function HobbiesContent() {
  const { education, coursework, hobbiesTodo } = academicProfile;
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <motion.article variants={itemVariants} className="holo-card">
        <div className="card-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GraduationCap size={18} color="#46e6ff" />
            <div>
              <h3 className="card-title">{education.school}</h3>
              <div className="card-sub">{education.location}</div>
            </div>
          </div>
          <span className="card-meta">{education.dates}</span>
        </div>
        <ul className="card-bullets">
          <li>{education.degree}</li>
          <li>{education.minor}</li>
          <li>{education.certificate}</li>
        </ul>
      </motion.article>

      <motion.article variants={itemVariants} className="holo-card">
        <div className="card-head">
          <h3 className="card-title">SELECTED COURSEWORK</h3>
          <span className="card-meta">CORE SYSTEMS & AI</span>
        </div>
        <div className="chip-row">
          {coursework.map((c) => (
            <span key={c} className="chip">
              {c}
            </span>
          ))}
        </div>
      </motion.article>

      <motion.article variants={itemVariants} className="holo-card">
        <div className="card-head">
          <h3 className="card-title">PERSONAL HOBBIES</h3>
          <span className="chip chip-amber">TODO</span>
        </div>
        <p className="card-desc">
          {hobbiesTodo[0]} — not listed on the provided resume, left uninvented per build brief.
        </p>
      </motion.article>
    </motion.div>
  );
}

function ContactContent() {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <motion.p variants={itemVariants} className="card-desc" style={{ marginBottom: 4 }}>
        Open to Software Engineering, AI/ML, and Systems opportunities. Direct channels below:
      </motion.p>
      <motion.a variants={itemVariants} href={`mailto:${contact.email}`} className="contact-item">
        <div className="contact-left">
          <Mail size={18} color="#46e6ff" />
          <div>
            <div className="contact-label">EMAIL</div>
            <div className="contact-value">{contact.email}</div>
          </div>
        </div>
        <ExternalLink size={14} color="#46e6ff" />
      </motion.a>
      <motion.a variants={itemVariants} href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`} className="contact-item">
        <div className="contact-left">
          <Phone size={18} color="#46e6ff" />
          <div>
            <div className="contact-label">PHONE</div>
            <div className="contact-value">{contact.phone}</div>
          </div>
        </div>
        <ExternalLink size={14} color="#46e6ff" />
      </motion.a>
      <motion.a variants={itemVariants} href={contact.github} target="_blank" rel="noreferrer" className="contact-item">
        <div className="contact-left">
          <Github size={18} color="#46e6ff" />
          <div>
            <div className="contact-label">GITHUB</div>
            <div className="contact-value">{contact.githubHandle}</div>
          </div>
        </div>
        <ExternalLink size={14} color="#46e6ff" />
      </motion.a>
      <motion.a variants={itemVariants} href={contact.linkedin} target="_blank" rel="noreferrer" className="contact-item">
        <div className="contact-left">
          <Linkedin size={18} color="#46e6ff" />
          <div>
            <div className="contact-label">LINKEDIN</div>
            <div className="contact-value">{contact.linkedinHandle}</div>
          </div>
        </div>
        <ExternalLink size={14} color="#46e6ff" />
      </motion.a>
      <motion.div variants={itemVariants} className="contact-item" style={{ cursor: 'default' }}>
        <div className="contact-left">
          <MapPin size={18} color="#46e6ff" />
          <div>
            <div className="contact-label">LOCATION</div>
            <div className="contact-value">{contact.location}</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const SECTION_COMPONENTS: Record<PanelId, () => JSX.Element> = {
  projects: ProjectsContent,
  experience: ExperienceContent,
  skills: SkillsContent,
  hobbies: HobbiesContent,
  contact: ContactContent,
};

export function PanelOverlay() {
  const activePanel = useLabStore((s) => s.activePanel);
  const panelArrived = useLabStore((s) => s.panelArrived);
  const setActivePanel = useLabStore((s) => s.setActivePanel);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activePanel) {
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePanel, setActivePanel]);

  const show = Boolean(activePanel && panelArrived);
  const ws = activePanel ? WORKSTATION_BY_ID[activePanel] : null;
  const SectionBody = activePanel ? SECTION_COMPONENTS[activePanel] : null;

  return (
    <AnimatePresence>
      {show && ws && SectionBody && (
        <motion.div
          key={activePanel}
          className="holo-overlay-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setActivePanel(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`${ws.label} terminal`}
        >
          <motion.div
            className="holo-panel"
            initial={{ opacity: 0, scale: 0.92, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.95, filter: 'blur(6px)' }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="corner corner-tl" />
            <span className="corner corner-tr" />
            <span className="corner corner-bl" />
            <span className="corner corner-br" />

            <header className="holo-header">
              <div className="holo-header-left">
                <span className="holo-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Terminal size={11} /> {ws.code} // {ws.teaserLine}
                </span>
                <h2 className="holo-title">{ws.label}</h2>
              </div>
              <button
                type="button"
                className="hud-btn"
                onClick={() => setActivePanel(null)}
                aria-label="Back to lab"
              >
                <ArrowLeft size={14} /> <span>Back to lab</span>
              </button>
            </header>

            <div className="holo-body">
              <SectionBody />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
