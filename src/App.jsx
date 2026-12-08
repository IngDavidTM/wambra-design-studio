import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Instagram,
  Lock,
  Mail,
  Moon,
  Pause,
  Phone,
  Play,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  DEFAULT_CONTENT,
  SCROLL_ACTS,
  resolveAssetUrl,
} from './data/wambraData';
import {
  clearLocalDraft,
  fetchPublishedContent,
  getLocalDraft,
  mergeWithDefaults,
  saveLocalDraft,
} from './utils/contentStore';
import { getAdminSession, logoutAdmin } from './utils/adminAuth';
import { WambraStage3D } from './scene/WambraStage3D';
import { WambraCubeClusterSVG, WambraWord } from './components/WambraGlyphs';
import WambraLoader from './components/WambraLoader';
import WambraCursor from './components/WambraCursor';
import SpatialGallery from './components/SpatialGallery';
import ProjectModal from './components/ProjectModal';
import WambraMaqueta3D from './components/WambraMaqueta3D';
import AdminLoginModal from './components/AdminLoginModal';
import AdminPanel from './components/AdminPanel';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

function isAdminHashActive() {
  if (typeof window === 'undefined') return false;
  const h = window.location.hash.toLowerCase();
  const s = window.location.search.toLowerCase();
  return h === '#/admin' || h === '#admin' || s.includes('admin=1') || s === '?admin';
}

export default function App() {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const lenisRef = useRef(null);
  const heroLogoRef = useRef(null);
  const scrollVelocityRef = useRef(0);
  const galleryProgressRef = useRef(0);
  const lastClickedCardRef = useRef(null);

  // Deterministic SSR-safe initial state (hydrates local drafts, session & live content.json on mount)
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [hasLocalDraft, setHasLocalDraft] = useState(false);

  // Private Admin Session & Panel State
  const [adminSession, setAdminSession] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [theme, setTheme] = useState('day');
  const [paused, setPaused] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const [activeAct, setActiveAct] = useState(SCROLL_ACTS[0]);
  const [scrollPct, setScrollPct] = useState(0);
  const [speedMetric, setSpeedMetric] = useState(0);
  const [activeLabId, setActiveLabId] = useState(DEFAULT_CONTENT.labDisciplines[0].id);
  const [selectedProject, setSelectedProject] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const studio = content.studio;
  const categories = content.categories;
  const projects = content.projects;
  const labDisciplines = content.labDisciplines;
  const sections = useMemo(
    () => ({
      intro: true,
      nosotros: true,
      proyectos: true,
      laboratorio: true,
      contacto: true,
      faq: true,
      ...(content.sections || {}),
    }),
    [content.sections]
  );

  const visibleActs = useMemo(
    () => SCROLL_ACTS.filter((act) => act.id === 'hero' || sections[act.id] !== false),
    [sections]
  );
  const visibleActsRef = useRef(visibleActs);
  visibleActsRef.current = visibleActs;

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.published !== false),
    [projects]
  );

  const activeLab = useMemo(
    () => labDisciplines.find((d) => d.id === activeLabId) || labDisciplines[0],
    [labDisciplines, activeLabId]
  );

  // Hydrate any local admin session/draft and fetch globally published content.json on mount
  useEffect(() => {
    let active = true;
    const savedSession = getAdminSession();
    if (savedSession) {
      setAdminSession(savedSession);
    }

    const local = getLocalDraft();
    if (local) {
      setContent(mergeWithDefaults(local));
      setHasLocalDraft(true);
    }

    fetchPublishedContent().then((remote) => {
      if (!active) return;
      const latestLocal = getLocalDraft();
      if (!latestLocal) {
        setContent(remote);
        setHasLocalDraft(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Open Admin Gate automatically on #/admin URL hash
  useEffect(() => {
    const checkHash = () => {
      if (isAdminHashActive()) {
        if (getAdminSession()) {
          setShowAdminPanel(true);
          setShowLoginModal(false);
        } else {
          setShowLoginModal(true);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  // Ensure private Admin Gate/Panel never gets indexed if accessed directly via #/admin
  useEffect(() => {
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) return;
    if (showLoginModal || showAdminPanel) {
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else {
      robotsMeta.setAttribute(
        'content',
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      );
    }
  }, [showLoginModal, showAdminPanel]);

  // Respect prefers-reduced-motion on initial mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setPaused(true);
    }
  }, []);

  // Sync theme & motion state to document body and 3D stage
  useEffect(() => {
    document.body.dataset.theme = theme;
    stageRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.body.dataset.motion = paused ? 'paused' : 'active';
    stageRef.current?.setPaused(paused);
  }, [paused]);

  // Mount Three.js interactive 3D world
  useEffect(() => {
    if (!canvasRef.current) return;
    const stage = new WambraStage3D(canvasRef.current);
    stageRef.current = stage;
    stage.setTheme(theme);
    stage.setPaused(paused);
    return () => {
      stage.dispose();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Smooth inertia scroll (Lenis) synchronized with Three.js + architectural HUD telemetry
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = new Lenis({
      duration: prefersReduced ? 0.1 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !prefersReduced,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    let rafId;
    let lastHudUpdate = 0;

    lenis.on('scroll', (e) => {
      const limit = Math.max(1, e.limit || document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, e.scroll / limit));
      const velocity = e.velocity || 0;
      scrollVelocityRef.current = velocity;

      stageRef.current?.setScrollState({
        progress,
        velocity,
        galleryProgress: galleryProgressRef.current,
      });

      const now = performance.now();
      if (now - lastHudUpdate > 45) {
        lastHudUpdate = now;
        setScrollPct(Math.round(progress * 100));
        setSpeedMetric(Math.min(24.9, Math.abs(velocity) * 0.42));

        const activeList = visibleActsRef.current || SCROLL_ACTS;
        let currentAct = activeList[0] || SCROLL_ACTS[0];
        const triggerY = window.innerHeight * 0.42;
        for (let i = 0; i < activeList.length; i++) {
          const secEl = document.getElementById(activeList[i].id);
          if (secEl && secEl.getBoundingClientRect().top <= triggerY) {
            currentAct = activeList[i];
          }
        }
        setActiveAct((prev) => (prev.id === currentAct.id ? prev : currentAct));
      }

      ScrollTrigger.update();
    });

    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Lock page scroll while project modal, login modal, or admin workspace is open
  const anyOverlayOpen = Boolean(selectedProject || showLoginModal || showAdminPanel);
  useEffect(() => {
    if (anyOverlayOpen) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
  }, [anyOverlayOpen]);

  // Subtle 3D mouse tilt on hero sculptural WAMBRA logo
  useEffect(() => {
    const onMove = (e) => {
      if (paused || !heroLogoRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      heroLogoRef.current.style.transform = `perspective(900px) rotateY(${nx * 14}deg) rotateX(${-ny * 10}deg) translate3d(${nx * 12}px, ${ny * 8}px, 0)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [paused]);

  // Editorial scroll-entry reveals using GSAP (respecting reduced motion)
  useEffect(() => {
    if (!loaderDone) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.utils.toArray('.reveal-up').forEach((el) => {
        gsap.from(el, {
          y: 44,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    });

    return () => ctx.revert();
  }, [loaderDone]);

  const handleGalleryProgress = useCallback((gp) => {
    galleryProgressRef.current = gp;
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: 0, duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Native View Transitions API for morphing project thumbnail -> full-screen dossier
  const openProjectWithTransition = useCallback((project, imgElement = null) => {
    if (imgElement) {
      lastClickedCardRef.current = imgElement;
      imgElement.style.viewTransitionName = 'active-project-hero';
    }

    const doOpen = () => {
      if (imgElement) imgElement.style.viewTransitionName = '';
      setSelectedProject(project);
    };

    if (
      document.startViewTransition &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.startViewTransition(doOpen);
    } else {
      doOpen();
    }
  }, []);

  const closeProjectWithTransition = useCallback(() => {
    const doClose = () => {
      setSelectedProject(null);
      if (lastClickedCardRef.current) {
        lastClickedCardRef.current.style.viewTransitionName = 'active-project-hero';
      }
    };

    if (
      document.startViewTransition &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const vt = document.startViewTransition(doClose);
      vt.finished.finally(() => {
        if (lastClickedCardRef.current) {
          lastClickedCardRef.current.style.viewTransitionName = '';
        }
      });
    } else {
      setSelectedProject(null);
      if (lastClickedCardRef.current) {
        lastClickedCardRef.current.style.viewTransitionName = '';
      }
    }
  }, []);

  const handleSelectLab = (disc) => {
    setActiveLabId(disc.id);
    stageRef.current?.setLabFormation(disc.formation);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(studio.contact.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      window.location.href = `mailto:${studio.contact.email}`;
    }
  };

  const triggerManualPulse = () => {
    stageRef.current?.triggerShockwave(undefined, 1.15);
  };

  // Admin handlers
  const openAdminEntry = () => {
    if (adminSession) {
      setShowAdminPanel(true);
    } else {
      setShowLoginModal(true);
    }
  };

  const clearAdminHash = () => {
    if (isAdminHashActive()) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handleAdminLoginSuccess = (session) => {
    setAdminSession(session);
    setShowLoginModal(false);
    setShowAdminPanel(true);
  };

  const handleSaveAdminDraft = (nextContent) => {
    const saved = saveLocalDraft(nextContent);
    setContent(mergeWithDefaults(saved));
    setHasLocalDraft(true);
  };

  const handlePublishedContent = (publishedContent) => {
    setContent(mergeWithDefaults(publishedContent));
    setHasLocalDraft(false);
  };

  const handleResetAdminDraft = async () => {
    clearLocalDraft();
    const fresh = await fetchPublishedContent();
    setContent(fresh);
    setHasLocalDraft(false);
  };

  const handleAdminLogout = () => {
    logoutAdmin();
    setAdminSession(null);
    setShowAdminPanel(false);
    clearAdminHash();
  };

  const logoSrc = resolveAssetUrl(studio.logoCutout);

  return (
    <div className="wambra-app">
      {/* Persistent full-viewport interactive Three.js WebGL Stage */}
      <canvas ref={canvasRef} className="wambra-webgl-canvas" aria-hidden="true" />

      {/* Tactile handmade architectural paper grain overlay */}
      <div className="wambra-grain-overlay" aria-hidden="true" />

      {/* Modular Cube-Grid Curtain Preloader (skipped when entering directly to #/admin) */}
      {!showLoginModal && !showAdminPanel && (
        <WambraLoader onComplete={() => setLoaderDone(true)} />
      )}

      {/* Architectural D-Pill Magnetic Cursor (hidden inside admin workspace for crisp form UX) */}
      {!showAdminPanel && !showLoginModal && <WambraCursor paused={paused} />}

      {/* Floating Top Architectural Navigation */}
      <header className="wambra-header">
        <a
          href="#hero"
          className="header-brand"
          onClick={(e) => {
            e.preventDefault();
            scrollToSection('hero');
          }}
          data-cursor="INICIO"
        >
          <img
            src={logoSrc}
            alt={studio.shortName}
            className="header-brand-img"
            width="42"
            height="36"
          />
          <span className="header-brand-text">{studio.shortName}</span>
        </a>

        <nav className="header-nav" aria-label="Navegación principal">
          {visibleActs.map((act) => (
            <a
              key={act.id}
              href={`#${act.id}`}
              className={`header-nav-link ${activeAct.id === act.id ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                scrollToSection(act.id);
              }}
              aria-current={activeAct.id === act.id ? 'page' : undefined}
              data-cursor={act.label}
            >
              <span className="nav-roman">{act.code}</span>
              <span className="nav-label">{act.label}</span>
            </a>
          ))}
        </nav>

        <div className="header-controls">
          <button
            type="button"
            className="header-ctrl-pill"
            onClick={() => setTheme((t) => (t === 'day' ? 'night' : 'day'))}
            aria-label={theme === 'day' ? 'Cambiar a atmósfera noche' : 'Cambiar a atmósfera día'}
            data-cursor={theme === 'day' ? 'NOCHE' : 'DÍA'}
          >
            {theme === 'day' ? <Moon size={14} /> : <Sun size={14} />}
            <span>{theme === 'day' ? 'DÍA' : 'NOCHE'}</span>
          </button>

          <button
            type="button"
            className="header-ctrl-pill"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Reanudar animaciones 3D' : 'Pausar animaciones 3D'}
            data-cursor={paused ? 'ANIMAR' : 'PAUSAR'}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
            <span className="hide-sm">{paused ? 'ANIMAR' : 'PAUSAR'}</span>
          </button>

          <a
            href={sections.contacto !== false ? '#contacto' : studio.contact.whatsappUrl}
            target={sections.contacto !== false ? undefined : '_blank'}
            rel={sections.contacto !== false ? undefined : 'noreferrer'}
            className="header-cta-d"
            onClick={(e) => {
              if (sections.contacto !== false) {
                e.preventDefault();
                scrollToSection('contacto');
              }
            }}
            data-cursor="CONTACTO"
          >
            <span>HABLEMOS</span>
            <ArrowUpRight size={15} />
          </a>
        </div>
      </header>

      {/* Living Spatial Telemetry HUD (inspired by eightythree-design.de) */}
      <aside className="wambra-hud" aria-hidden="true">
        <div className="hud-left">
          <span className="hud-act-pill">
            {activeAct.code} · {activeAct.label}
          </span>
          <span className="hud-coords">
            {studio.location.toUpperCase()} · {studio.coordinates} · {studio.altitude}
          </span>
        </div>

        <div className="hud-right">
          <span className="hud-hint">MUEVE &amp; CLIC EN EL 3D</span>
          <span className="hud-speed">{speedMetric.toFixed(1)} M/S</span>
          <div className="hud-progress-bar">
            <div
              className="hud-progress-fill"
              style={{ transform: `scaleX(${Math.max(0.02, scrollPct / 100)})` }}
            />
          </div>
          <span className="hud-pct">{String(scrollPct).padStart(3, '0')}%</span>
        </div>
      </aside>

      {/* Floating Admin Mode Quick-Return Pill when logged in and previewing */}
      {adminSession && !showAdminPanel && (
        <button
          type="button"
          className="admin-floating-pill"
          onClick={() => setShowAdminPanel(true)}
          data-cursor="ADMIN"
        >
          <SlidersHorizontal size={14} />
          <span>PANEL ADMIN</span>
          {hasLocalDraft && <span className="admin-floating-badge">BORRADOR</span>}
        </button>
      )}

      {/* Main Spatial Journey */}
      <main className="wambra-main">
        {/* ================= ACTO I: PORTADA ESCULTÓRICA ================= */}
        <section id="hero" className="act-section act-hero" aria-label="Portada WAMBRA Design Studio">
          <div className="hero-inner">
            <div className="hero-eyebrow hero-stagger">
              <span className="wambra-d-badge">{studio.location.toUpperCase()}</span>
              <span className="hero-eyebrow-mono">{studio.heroEyebrow}</span>
            </div>

            {/* Interactive 3D-tilted sculptural WAMBRA logo */}
            <div className="hero-logo-stage hero-stagger" data-cursor="CLIC 3D">
              <div ref={heroLogoRef} className="hero-logo-tilt">
                <img
                  src={logoSrc}
                  alt={`${studio.name} — Estudio de Diseño Arquitectónico`}
                  className="hero-logo-main"
                  width="460"
                  height="392"
                  fetchPriority="high"
                />
              </div>
            </div>

            <h1 className="hero-title hero-stagger">
              <span className="sr-only">{studio.shortName} </span>
              <WambraWord text="DESIGN STUDIO" oStyle="cube" dArch />
            </h1>

            <p className="hero-tagline hero-stagger">
              <em>&ldquo;{studio.taglineEn}&rdquo;</em> — {studio.heroSubtitle}
            </p>

            <div className="hero-actions hero-stagger">
              {(sections.proyectos !== false || visibleActs.length > 1) && (
                <button
                  type="button"
                  className="wambra-btn-primary"
                  onClick={() =>
                    scrollToSection(
                      sections.proyectos !== false ? 'proyectos' : visibleActs[1]?.id || 'contacto'
                    )
                  }
                  data-cursor="EXPLORAR"
                >
                  <span>
                    {sections.proyectos !== false ? 'EXPLORAR PORTAFOLIO' : 'EXPLORAR ESTUDIO'}
                  </span>
                  <ArrowDown size={17} />
                </button>
              )}

              <button
                type="button"
                className="wambra-btn-ghost"
                onClick={triggerManualPulse}
                data-cursor="IMPULSO 3D"
              >
                <Sparkles size={16} />
                <span>AGITAR BLOQUES 3D</span>
              </button>
            </div>

            {visibleActs.length > 1 && (
              <button
                type="button"
                className="hero-scroll-cue hero-stagger"
                onClick={() => scrollToSection(visibleActs[1].id)}
                aria-label={`Bajar a ${visibleActs[1].label}`}
                data-cursor="SCROLL"
              >
                <span className="scroll-cue-line" />
                <span className="scroll-cue-text">RECORRER EL ESPACIO</span>
              </button>
            )}
          </div>
        </section>

        {/* ================= ACTO II: INTRODUCCIÓN / MANIFIESTO ================= */}
        {sections.intro !== false && (
          <section id="intro" className="act-section act-intro" aria-label="Introducción y filosofía">
            <div className="intro-container">
              <div className="intro-panel wambra-arch-panel reveal-up">
                <div className="intro-kicker-row">
                  <span className="section-kicker">II · FILOSOFÍA ESPACIAL</span>
                  <WambraCubeClusterSVG className="intro-mini-cubes" />
                </div>

                <h2 className="display-headline">
                  <WambraWord text="INTRODUCCIÓN" oStyle="cube" />
                </h2>

                <p className="manifesto-lead">{studio.introLead}</p>

                <p className="manifesto-body">{studio.introduction}</p>

                <div className="intro-pillars">
                  {(studio.introPillars || []).map((pil, idx) => (
                    <div key={idx} className="intro-pillar wambra-d-card">
                      <span className="pillar-num">{pil.num}</span>
                      <span className="pillar-label">{pil.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= ACTO III: NOSOTROS / EQUIPO FUNDADOR ================= */}
        {sections.nosotros !== false && (
          <section id="nosotros" className="act-section act-studio" aria-label="Nosotros — Equipo fundador">
            <div className="studio-grid">
              {/* Left: Concrete D-Arch monolith housing the authentic collage portraits */}
              <div className="studio-visual-col reveal-up">
                <div className="studio-concrete-d-frame wambra-concrete-surface">
                  <div className="studio-collage-wrap" data-cursor="FUNDADORES">
                    <img
                      src={resolveAssetUrl(studio.foundersDuoImage)}
                      alt={`${studio.name} — Equipo fundador`}
                      className="studio-collage-img"
                      loading="lazy"
                    />
                  </div>
                  <div className="studio-founders-captions">
                    {(studio.founders || []).map((f, idx) => (
                      <div key={f.id || idx} className="founder-caption-card">
                        <h3>{f.name}</h3>
                        <p className="founder-role">{f.role}</p>
                        <p className="founder-focus">{f.focus}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Nosotros narrative */}
              <div className="studio-text-col reveal-up">
                <span className="section-kicker">III · EL ESTUDIO</span>
                <h2 className="display-headline">
                  <WambraWord text="NOSOTROS" oStyle="cube" />
                </h2>

                <p className="studio-lead">{studio.aboutLead}</p>

                <p className="studio-body">{studio.about}</p>

                <div className="studio-values-grid">
                  {(studio.values || []).map((v, idx) => (
                    <div key={v.code || idx} className="studio-value-box">
                      <span className="val-code">{v.code}</span>
                      <h4>{v.title}</h4>
                      <p>{v.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= ACTO IV: GALERÍA ESPACIAL VIVA ================= */}
        {sections.proyectos !== false && (
          <SpatialGallery
            categories={categories}
            projects={projects}
            onOpenProject={openProjectWithTransition}
            onGalleryProgress={handleGalleryProgress}
            scrollVelocityRef={scrollVelocityRef}
            paused={paused}
          />
        )}

        {/* ================= ACTO V: LABORATORIO & MAQUETA 3D INTERACTIVA ================= */}
        {sections.laboratorio !== false && (
          <section
            id="laboratorio"
            className="act-section act-lab"
            aria-label="Laboratorio Creativo — Maqueta 3D Interactiva"
          >
            <div className="lab-layout">
              <div className="lab-controls-col reveal-up">
                <span className="section-kicker">V · LABORATORIO &amp; MAQUETA 3D</span>
                <h2 className="display-headline lab-headline">
                  <WambraWord text="EXPLORA" oStyle="cube" /> EN 3D
                </h2>
                <p className="lab-intro">{studio.labIntro}</p>

                <div className="lab-discipline-list" role="tablist" aria-label="Disciplinas WAMBRA">
                  {labDisciplines.map((disc) => {
                    const isSelected = activeLab?.id === disc.id;
                    return (
                      <button
                        key={disc.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        className={`lab-disc-item ${isSelected ? 'is-active' : ''}`}
                        onClick={() => handleSelectLab(disc)}
                        data-cursor="VER MAQUETA"
                      >
                        <div className="lab-disc-head">
                          <span className="lab-disc-num">{disc.number}</span>
                          <span className="lab-disc-title">{disc.title}</span>
                          <ArrowUpRight size={18} className="lab-disc-arrow" />
                        </div>
                        <p className="lab-disc-summary">{disc.summary}</p>
                        <div className="lab-disc-tags">
                          {(disc.deliverables || []).map((d) => (
                            <span key={d} className="wambra-d-chip-sm">
                              {d}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Dedicated Interactive 3D Architectural Scale Model */}
              <div className="lab-viewport-col reveal-up">
                {activeLab && <WambraMaqueta3D discipline={activeLab} paused={paused} />}
              </div>
            </div>
          </section>
        )}

        {/* ================= ACTO VI: CONTACTO, FAQ & PIE DE PÁGINA ================= */}
        <section
          id="contacto"
          className={`act-section act-contact ${
            sections.contacto === false && sections.faq === false ? 'act-footer-only' : ''
          }`}
          aria-label="Contacto WAMBRA"
        >
          <div className="contact-container reveal-up">
            {sections.contacto !== false && (
              <div className="contact-monolith wambra-arch-panel">
                <span className="section-kicker">VI · CONVERSEMOS</span>
                <h2 className="display-headline contact-headline">
                  <WambraWord text="CONTACTO" oStyle="circle" />
                </h2>

                <p className="contact-lead">{studio.contactLead}</p>

                <div className="contact-cards-grid">
                  <a
                    href={studio.contact.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="contact-action-card is-primary"
                    data-cursor="WHATSAPP"
                  >
                    <div className="contact-card-icon">
                      <Phone size={20} />
                    </div>
                    <div className="contact-card-body">
                      <span className="contact-card-label">WHATSAPP DIRECTO</span>
                      <span className="contact-card-value">{studio.contact.phone}</span>
                    </div>
                    <ArrowUpRight size={19} className="contact-card-arrow" />
                  </a>

                  <button
                    type="button"
                    className="contact-action-card"
                    onClick={handleCopyEmail}
                    data-cursor={copiedEmail ? 'COPIADO' : 'COPIAR'}
                  >
                    <div className="contact-card-icon">
                      {copiedEmail ? <Check size={20} /> : <Mail size={20} />}
                    </div>
                    <div className="contact-card-body">
                      <span className="contact-card-label">
                        {copiedEmail ? 'CORREO COPIADO AL PORTAPAPELES' : 'CORREO ELECTRÓNICO'}
                      </span>
                      <span className="contact-card-value">{studio.contact.email}</span>
                    </div>
                    <Copy size={17} className="contact-card-arrow" />
                  </button>

                  <a
                    href={studio.contact.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="contact-action-card"
                    data-cursor="INSTAGRAM"
                  >
                    <div className="contact-card-icon">
                      <Instagram size={20} />
                    </div>
                    <div className="contact-card-body">
                      <span className="contact-card-label">INSTAGRAM</span>
                      <span className="contact-card-value">{studio.contact.instagramHandle}</span>
                    </div>
                    <ArrowUpRight size={19} className="contact-card-arrow" />
                  </a>
                </div>

                <div className="contact-secondary-links">
                  <a
                    href={studio.contact.behancePortfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="wambra-d-link"
                    data-cursor="BEHANCE"
                  >
                    PORTAFOLIO BEHANCE <ArrowUpRight size={15} />
                  </a>
                  <a
                    href={studio.contact.linktreeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="wambra-d-link"
                    data-cursor="LINKTREE"
                  >
                    LINKTREE OFICIAL <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            )}

            {/* AEO / GEO Authoritative Q&A Block (Native semantic <details>, 1:1 with FAQPage JSON-LD) */}
            {sections.faq !== false && (studio.faqs || []).length > 0 && (
              <div
                id="preguntas-frecuentes"
                className="contact-faq-panel wambra-arch-panel"
                aria-labelledby="faq-heading"
              >
                <div className="faq-header">
                  <span className="section-kicker">GUÍA RÁPIDA · PREGUNTAS FRECUENTES</span>
                  <h3 id="faq-heading" className="faq-heading">
                    Respuestas directas sobre cómo trabajamos en Quito, Ecuador y el exterior
                  </h3>
                </div>
                <div className="faq-grid">
                  {studio.faqs.map((item, idx) => (
                    <details key={item.id || idx} className="faq-item">
                      <summary className="faq-question" data-cursor="VER RESPUESTA">
                        <span className="faq-num">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="faq-q-text">{item.question}</span>
                        <ChevronDown size={16} className="faq-chevron" aria-hidden="true" />
                      </summary>
                      <p className="faq-answer">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            <footer className="wambra-footer">
              <div className="footer-left">
                <img
                  src={logoSrc}
                  alt={studio.shortName}
                  width="36"
                  height="31"
                  loading="lazy"
                />
                <span>
                  {studio.name} · {studio.location}
                </span>
              </div>
              <div className="footer-right">
                <span>{studio.taglineEn}</span>
                <span suppressHydrationWarning>© {new Date().getFullYear()}</span>
                <button
                  type="button"
                  className="footer-admin-trigger"
                  onClick={openAdminEntry}
                  data-cursor="ESTUDIO"
                  title="Acceso privado del equipo WAMBRA"
                >
                  <Lock size={12} />
                  <span>{adminSession ? 'Panel Estudio' : 'Acceso Estudio'}</span>
                </button>
              </div>
            </footer>
          </div>
        </section>
      </main>

      {/* Immersive Full-Screen Architectural Project Dossier Modal */}
      <ProjectModal
        project={selectedProject}
        contact={studio.contact}
        allProjects={visibleProjects}
        onClose={closeProjectWithTransition}
        onSelectProject={(proj) => openProjectWithTransition(proj, null)}
      />

      {/* Private Admin Login Gate (No public signup) */}
      <AdminLoginModal
        open={showLoginModal}
        logoCutout={studio.logoCutout}
        onClose={() => {
          setShowLoginModal(false);
          clearAdminHash();
        }}
        onSuccess={handleAdminLoginSuccess}
      />

      {/* Full WAMBRA Studio CMS Dashboard */}
      <AdminPanel
        open={showAdminPanel}
        session={adminSession}
        content={content}
        hasLocalDraft={hasLocalDraft}
        onSaveDraft={handleSaveAdminDraft}
        onPublished={handlePublishedContent}
        onResetDefaults={handleResetAdminDraft}
        onClosePreview={() => {
          setShowAdminPanel(false);
          clearAdminHash();
        }}
        onLogout={handleAdminLogout}
      />
    </div>
  );
}
