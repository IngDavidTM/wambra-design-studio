import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { resolveAssetUrl } from '../data/wambraData';
import { WambraWord, WambraLBlockGlyph } from './WambraGlyphs';

/**
 * Living Spatial Gallery (inspired by eightythree-design.de + duo-studio.co):
 * Vertical scrolling propels you horizontally through WAMBRA's architectural exhibition
 * with real-time velocity tilt, inner image parallax, and WAMBRA letter-derived D-arch & L-block frames.
 */
export default function SpatialGallery({
  categories = [],
  projects = [],
  onOpenProject,
  onGalleryProgress,
  scrollVelocityRef,
  paused,
}) {
  const [activeCategory, setActiveCategory] = useState('all');
  const [progress, setProgress] = useState(0);
  const [isDesktopHorizontal, setIsDesktopHorizontal] = useState(true);

  const wrapperRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const maxTranslateRef = useRef(0);
  const currentProgressRef = useRef(0);

  const filterCategories = useMemo(
    () => [
      { id: 'all', code: '00', label: 'TODOS', fullTitle: 'TODO EL ARCHIVO', accent: '#ECCA75' },
      ...categories,
    ],
    [categories]
  );

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.published !== false),
    [projects]
  );

  // Build exhibition items (category totems + project cards)
  const exhibitionItems = useMemo(() => {
    const filtered =
      activeCategory === 'all'
        ? visibleProjects
        : visibleProjects.filter((p) => p.category === activeCategory);

    const items = [];
    let lastCat = null;
    filtered.forEach((proj) => {
      if (proj.category !== lastCat) {
        const catMeta = categories.find((c) => c.id === proj.category) || {
          id: proj.category,
          code: '01',
          label: (proj.category || 'OBRAS').toUpperCase(),
          fullTitle: proj.categoryLabel || 'DISEÑO',
          subtitle: 'Arquitectura y diseño con alma wambra',
        };
        items.push({ type: 'chapter', id: `cat-${proj.category}-${items.length}`, category: catMeta });
        lastCat = proj.category;
      }
      items.push({ type: 'project', id: proj.id, project: proj });
    });
    return items;
  }, [activeCategory, visibleProjects, categories]);

  // Measure track width & adapt vertical scroll distance dynamically
  useEffect(() => {
    const updateMeasurements = () => {
      const desktop = window.innerWidth >= 900;
      setIsDesktopHorizontal(desktop);
      if (!desktop || !trackRef.current || !viewportRef.current || !wrapperRef.current) {
        if (wrapperRef.current) wrapperRef.current.style.height = 'auto';
        if (trackRef.current) trackRef.current.style.transform = 'none';
        return;
      }
      const trackWidth = trackRef.current.scrollWidth;
      const viewWidth = viewportRef.current.clientWidth;
      const travel = Math.max(0, trackWidth - viewWidth + 120);
      maxTranslateRef.current = travel;
      // Give generous, comfortable vertical scroll length proportional to horizontal distance
      wrapperRef.current.style.height = `${Math.max(window.innerHeight * 1.4, travel * 1.08 + window.innerHeight)}px`;
    };

    updateMeasurements();
    const ro = new ResizeObserver(updateMeasurements);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', updateMeasurements);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateMeasurements);
    };
  }, [exhibitionItems]);

  // Reset scroll to gallery start when switching category filter
  const handleCategorySwitch = (catId) => {
    setActiveCategory(catId);
    if (wrapperRef.current && window.innerWidth >= 900) {
      const top = wrapperRef.current.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top) {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
  };

  // Continuous 60fps scroll-driven horizontal glide + velocity skew + image parallax
  useEffect(() => {
    let raf;
    let smoothSkew = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!isDesktopHorizontal || !wrapperRef.current || !trackRef.current) return;

      const rect = wrapperRef.current.getBoundingClientRect();
      const scrollable = Math.max(1, wrapperRef.current.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / scrollable));

      currentProgressRef.current += (raw - currentProgressRef.current) * 0.14;
      const p = currentProgressRef.current;

      const tx = -p * maxTranslateRef.current;
      const vel = paused ? 0 : (scrollVelocityRef?.current || 0);
      const targetSkew = Math.max(-5.5, Math.min(5.5, vel * 0.095));
      smoothSkew += (targetSkew - smoothSkew) * 0.12;

      trackRef.current.style.transform = `translate3d(${tx}px, 0, 0)`;

      // Apply subtle kinetic velocity skew & internal photo parallax to visible cards
      const cards = trackRef.current.querySelectorAll('.gallery-project-card');
      const vw = window.innerWidth;
      cards.forEach((card) => {
        if (!paused) {
          card.style.transform = `perspective(1200px) rotateY(${-smoothSkew * 1.45}deg) skewX(${-smoothSkew * 0.4}deg)`;
        } else {
          card.style.transform = 'none';
        }
        const img = card.querySelector('.card-media-img');
        if (img && !paused) {
          const cr = card.getBoundingClientRect();
          const centerOffset = (cr.left + cr.width / 2 - vw / 2) / vw;
          const clamped = Math.max(-0.8, Math.min(0.8, centerOffset));
          img.style.transform = `scale(1.12) translate3d(${clamped * -36}px, 0, 0)`;
        }
      });

      if (Math.abs(p - progress) > 0.005) {
        setProgress(p);
      }
      onGalleryProgress?.(p);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isDesktopHorizontal, paused, onGalleryProgress, scrollVelocityRef, progress]);

  const nudgeGallery = (dir) => {
    if (!wrapperRef.current) return;
    if (isDesktopHorizontal) {
      window.scrollBy({ top: dir * 560, behavior: 'smooth' });
    } else if (viewportRef.current) {
      viewportRef.current.scrollBy({ left: dir * 320, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="proyectos"
      ref={wrapperRef}
      className="spatial-gallery-wrapper"
      aria-label="Galería espacial de proyectos WAMBRA"
    >
      <div className="spatial-gallery-sticky">
        {/* Top Exhibition Header & Category D-Pill Filter */}
        <div className="gallery-topbar">
          <div className="gallery-heading-group">
            <span className="section-kicker">IV · ARCHIVO ESPACIAL</span>
            <h2 className="gallery-title">
              <WambraWord text="PROYECTOS" oStyle="circle" />
            </h2>
          </div>

          <div className="gallery-filter-bar" role="tablist" aria-label="Filtrar por categoría">
            {filterCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`wambra-filter-pill ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => handleCategorySwitch(cat.id)}
                data-cursor={cat.label}
              >
                <span className="pill-code">{cat.code}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          <div className="gallery-nudge-group">
            <span className="gallery-scroll-hint">DESLIZA PARA RECORRER</span>
            <button
              type="button"
              className="gallery-nudge-btn"
              onClick={() => nudgeGallery(-1)}
              aria-label="Desplazar galería atrás"
              data-cursor="ATRÁS"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className="gallery-nudge-btn"
              onClick={() => nudgeGallery(1)}
              aria-label="Desplazar galería adelante"
              data-cursor="AVANZAR"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Horizontal Spatial Viewport */}
        <div ref={viewportRef} className="gallery-viewport">
          <div ref={trackRef} className="gallery-track">
            {exhibitionItems.map((item) => {
              if (item.type === 'chapter') {
                const cat = item.category;
                return (
                  <div key={item.id} className="gallery-chapter-totem">
                    {/* Living 3D-feel recreation of WAMBRA's concrete D-disc + yellow L-block divider (slides 07, 24, 35) */}
                    <div className="totem-concrete-d wambra-concrete-surface" aria-hidden="true" />
                    <div className="totem-lblock-card">
                      <span className="totem-index">CAPÍTULO {cat.code}</span>
                      <div className="totem-design-stamp">DISEÑO</div>
                      <h3 className="totem-category-name">
                        <WambraWord
                          text={cat.label}
                          oStyle={cat.id === 'branding' ? 'circle' : 'cube'}
                          dArch={cat.id === 'branding'}
                        />
                      </h3>
                      <p className="totem-subtitle">{cat.subtitle}</p>
                      <div className="totem-lblock-foot">
                        <WambraLBlockGlyph size="28px" />
                        <span>ARQUITECTURA CON ALMA</span>
                      </div>
                    </div>
                  </div>
                );
              }

              const project = item.project;
              const coverSrc = resolveAssetUrl(project.cover || project.images?.[0]?.src || '');
              return (
                <article
                  key={project.id}
                  className="gallery-project-card wambra-extruded-card"
                  onClick={(e) => {
                    const imgEl = e.currentTarget.querySelector('.card-media-img');
                    onOpenProject(project, imgEl);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      const imgEl = e.currentTarget.querySelector('.card-media-img');
                      onOpenProject(project, imgEl);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Abrir proyecto ${project.title}`}
                  data-cursor="VER OBRA"
                >
                  {/* Top metadata bar */}
                  <div className="card-top-meta">
                    <span className="card-index-cube">{project.index}</span>
                    <span className="card-cat-tag">{project.categoryLabel}</span>
                    <span className="card-views-count">
                      {String((project.images || []).length).padStart(2, '0')} LÁMINAS
                    </span>
                  </div>

                  {/* Arched WAMBRA media frame */}
                  <div className="card-media-frame">
                    <img
                      src={coverSrc}
                      alt={`${project.title} — ${project.categoryLabel || 'Proyecto arquitectónico'} en ${project.location || 'Quito, Ecuador'} por WAMBRA Design Studio`}
                      className="card-media-img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="card-media-overlay">
                      <span className="card-open-pill">
                        EXPLORAR OBRA <ArrowUpRight size={16} />
                      </span>
                    </div>
                  </div>

                  {/* Editorial architecture footer */}
                  <div className="card-content">
                    <div className="card-location-row">
                      <span>
                        <MapPin size={13} /> {project.location}
                      </span>
                      <span>{project.typology}</span>
                    </div>
                    <h3 className="card-title">{project.title}</h3>
                    <p className="card-excerpt">{project.description}</p>
                    <div className="card-materials-row">
                      {(project.materials || []).slice(0, 3).map((m) => (
                        <span key={m} className="wambra-d-chip-sm">
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Bottom Spatial Track Telemetry Rail (inspired by eightythree-design.de) */}
        <div className="gallery-progress-rail" aria-hidden="true">
          <div className="rail-label">RECORRIDO DE OBRA</div>
          <div className="rail-track">
            <div
              className="rail-fill"
              style={{ transform: `scaleX(${Math.max(0.03, progress)})` }}
            />
          </div>
          <div className="rail-metric">{Math.round(progress * 100)}%</div>
        </div>
      </div>
    </section>
  );
}
