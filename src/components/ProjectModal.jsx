import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Layers, X } from 'lucide-react';
import { STUDIO_INFO, resolveAssetUrl } from '../data/wambraData';

export default function ProjectModal({ project, contact, onClose, onSelectProject, allProjects }) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const headingRef = useRef(null);

  useEffect(() => {
    setActiveImageIdx(0);
  }, [project?.id]);

  // Focus routing & keyboard accessibility (modern-web-guidance compliant)
  useEffect(() => {
    if (!project) return;
    const timer = setTimeout(() => {
      headingRef.current?.focus();
    }, 60);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && project.images?.length) {
        setActiveImageIdx((i) => (i + 1) % project.images.length);
      } else if (e.key === 'ArrowLeft' && project.images?.length) {
        setActiveImageIdx((i) => (i - 1 + project.images.length) % project.images.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const images = project.images?.length
    ? project.images
    : [{ src: project.cover || '', caption: project.title }];
  const currentImg = images[activeImageIdx] || images[0];
  const currentProjectIdx = allProjects.findIndex((p) => p.id === project.id);
  const nextProject = allProjects[(currentProjectIdx + 1) % Math.max(1, allProjects.length)];
  const activeContact = contact || STUDIO_INFO.contact;

  const whatsappText = encodeURIComponent(
    `Hola WAMBRA Design Studio! Me encantó su proyecto "${project.title}" y quisiera conversar sobre un proyecto.`
  );

  return (
    <div
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="project-modal wambra-extruded-panel">
        {/* Top bar */}
        <header className="project-modal-header">
          <div className="project-modal-meta">
            <span className="modal-badge-d">{project.index} · {project.categoryLabel}</span>
            <span className="modal-location">
              <MapPin size={14} /> {project.location}
            </span>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Cerrar proyecto"
            data-cursor="CERRAR"
          >
            <span>CERRAR</span>
            <X size={18} />
          </button>
        </header>

        <div className="project-modal-body">
          {/* Left architectural stage viewer */}
          <div className="project-modal-stage">
            <figure className="modal-hero-frame">
              <img
                src={resolveAssetUrl(currentImg.src)}
                alt={`${project.title} — ${currentImg.caption}`}
                className="modal-hero-image"
                style={{ viewTransitionName: 'active-project-hero' }}
              />
              <figcaption className="modal-hero-caption">
                <span>
                  LÁMINA {String(activeImageIdx + 1).padStart(2, '0')} /{' '}
                  {String(images.length).padStart(2, '0')}
                </span>
                <span>{currentImg.caption}</span>
              </figcaption>
            </figure>

            {/* Prev / Next Controls + Thumbnail strip */}
            <div className="modal-gallery-controls">
              <div className="modal-thumbs" role="tablist" aria-label="Vistas del proyecto">
                {images.map((img, idx) => (
                  <button
                    key={`${idx}-${img.src.slice(0, 32)}`}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeImageIdx}
                    className={`modal-thumb ${idx === activeImageIdx ? 'is-active' : ''}`}
                    onClick={() => setActiveImageIdx(idx)}
                    data-cursor={`VISTA 0${idx + 1}`}
                  >
                    <img src={resolveAssetUrl(img.src)} alt={`Vista ${idx + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
              <div className="modal-arrow-group">
                <button
                  type="button"
                  className="modal-nav-arrow"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + images.length) % images.length)
                  }
                  aria-label="Imagen anterior"
                  data-cursor="ANT"
                >
                  <ArrowLeft size={18} />
                </button>
                <button
                  type="button"
                  className="modal-nav-arrow"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                  aria-label="Siguiente imagen"
                  data-cursor="SIG"
                >
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>

          {/* Right editorial architecture dossier */}
          <aside className="project-modal-info">
            <p className="modal-typology">{project.typology}</p>
            <h2
              id="project-modal-title"
              ref={headingRef}
              tabIndex={-1}
              className="modal-title"
            >
              {project.title}
            </h2>
            <p className="modal-description">{project.description}</p>

            <div className="modal-materials">
              <div className="modal-materials-label">
                <Layers size={14} /> MATERIALIDAD &amp; LENGUAJE
              </div>
              <div className="modal-materials-list">
                {(project.materials || []).map((mat) => (
                  <span key={mat} className="wambra-d-chip">
                    {mat}
                  </span>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <a
                href={`${activeContact.whatsappUrl}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="wambra-btn-primary"
                data-cursor="WHATSAPP"
              >
                <span>CREAR UN ESPACIO ASÍ</span>
                <ArrowUpRight size={17} />
              </a>

              <button
                type="button"
                className="modal-next-project"
                onClick={() => onSelectProject(nextProject)}
                data-cursor="SIGUIENTE"
              >
                <span className="next-label">SIGUIENTE OBRA</span>
                <span className="next-title">
                  {nextProject.index} · {nextProject.title} <ArrowRight size={15} />
                </span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
