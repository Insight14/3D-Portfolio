import { useEffect } from 'react';
import { ArrowLeft, ExternalLink, Github, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import {
  academicProfile,
  additionalProjects,
  contact,
  experience,
  featuredProjects,
  profile,
} from '../content';
import { SkillsSection } from './SkillsSection';
import { useLabStore } from '../store';

export function SimpleView() {
  const setSimpleView = useLabStore((s) => s.setSimpleView);
  const webglError = useLabStore((s) => s.webglError);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !webglError) setSimpleView(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSimpleView, webglError]);

  return (
    <div className="simple-view" role="main" aria-label="Portfolio simple HTML view">
      {/* Sticky always-visible return bar */}
      <div className="simple-sticky-bar">
        <span className="holo-kicker" style={{ letterSpacing: '0.18em' }}>
          SPECIMEN {profile.specimenId} // SIMPLE VIEW
        </span>
        <button
          type="button"
          className="hud-btn active"
          onClick={() => {
            useLabStore.getState().setWebglError(false);
            setSimpleView(false);
          }}
          aria-label="Back to 3D Lab"
        >
          <ArrowLeft size={14} /> <span>Back to 3D Lab</span>
        </button>
      </div>

      <div className="simple-container">
        <header className="simple-hero">
          <div>
            <div className="holo-kicker">SPECIMEN {profile.specimenId} · STATUS: {profile.status}</div>
            <h1 className="simple-name">{profile.fullName}</h1>
            <p className="card-sub" style={{ marginTop: 6 }}>
              {profile.taglines.join(' · ')}
            </p>
            <p className="card-desc" style={{ marginTop: 6 }}>
              {profile.education.degree}, {profile.education.minor}, {profile.education.certificate} —{' '}
              {profile.education.school} ({profile.education.dates})
            </p>
          </div>
        </header>

        <section id="simple-experience">
          <h2 className="simple-section-title">[ EXPERIENCE ]</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {experience.map((exp) => (
              <article key={`${exp.org}-${exp.role}`} className="holo-card">
                <div className="card-head">
                  <div className="exp-head-left">
                    <div
                      className={`exp-logo-wrap ${exp.logoFit === 'contain' ? 'is-contain' : ''}`}
                      style={exp.logoBg ? { background: exp.logoBg } : undefined}
                    >
                      <img
                        src={exp.logo}
                        alt={`${exp.org} logo`}
                        className={exp.logoFit === 'contain' ? 'img-contain' : 'img-cover'}
                      />
                    </div>
                    <div>
                      <h3 className="card-title">{exp.role}</h3>
                      <div className="card-sub">
                        {exp.location ? `${exp.org} · ${exp.location}` : exp.org}
                      </div>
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
                    <span key={t} className="chip">{t}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="simple-projects">
          <h2 className="simple-section-title">[ PROJECTS ]</h2>
          <div className="grid-2">
            {[...featuredProjects, ...additionalProjects].map((proj) => (
              <article key={proj.name} className="holo-card project-card">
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
                        <span key={tech} className="chip">{tech}</span>
                      ))}
                    </div>
                  )}
                  <a href={proj.link} target="_blank" rel="noreferrer" className="ext-link">
                    VIEW REPO <ExternalLink size={12} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="simple-skills">
          <h2 className="simple-section-title">[ TECHNICAL SKILLS ]</h2>
          <SkillsSection />
        </section>

        <section id="simple-about">
          <h2 className="simple-section-title">[ ABOUT & HOBBIES ]</h2>
          <article className="holo-card">
            <h3 className="card-title">{academicProfile.education.school}</h3>
            <p className="card-desc">
              {academicProfile.education.degree} · {academicProfile.education.minor} ·{' '}
              {academicProfile.education.certificate} ({academicProfile.education.dates})
            </p>
            <p className="card-desc" style={{ color: '#e8a33d' }}>
              {academicProfile.hobbiesTodo[0]}
            </p>
          </article>
        </section>

        <section id="simple-contact">
          <h2 className="simple-section-title">[ CONTACT ]</h2>
          <div className="grid-2">
            <a href={`mailto:${contact.email}`} className="contact-item">
              <span className="contact-left"><Mail size={16} color="#46e6ff" /> {contact.email}</span>
              <ExternalLink size={13} />
            </a>
            <a href={`tel:${contact.phone.replace(/[^0-9+]/g, '')}`} className="contact-item">
              <span className="contact-left"><Phone size={16} color="#46e6ff" /> {contact.phone}</span>
              <ExternalLink size={13} />
            </a>
            <a href={contact.github} target="_blank" rel="noreferrer" className="contact-item">
              <span className="contact-left"><Github size={16} color="#46e6ff" /> {contact.githubHandle}</span>
              <ExternalLink size={13} />
            </a>
            <a href={contact.linkedin} target="_blank" rel="noreferrer" className="contact-item">
              <span className="contact-left"><Linkedin size={16} color="#46e6ff" /> {contact.linkedinHandle}</span>
              <ExternalLink size={13} />
            </a>
            <div className="contact-item" style={{ cursor: 'default' }}>
              <span className="contact-left"><MapPin size={16} color="#46e6ff" /> {contact.location}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
