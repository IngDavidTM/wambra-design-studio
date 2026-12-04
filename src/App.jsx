import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Copy,
  Instagram,
  Mail,
  Moon,
  Pause,
  Phone,
  Play,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  LAB_DISCIPLINES,
  PROJECTS,
  SCROLL_ACTS,
  STUDIO_INFO,
} from './data/wambraData';
import { WambraStage3D } from './scene/WambraStage3D';
import { WambraCubeClusterSVG, WambraWord } from './components/WambraGlyphs';
import WambraLoader from './components/WambraLoader';
import WambraCursor from './components/WambraCursor';
import SpatialGallery from './components/SpatialGallery';
import ProjectModal from './components/ProjectModal';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const lenisRef = useRef(null);
  const heroLogoRef = useRef(null);
  const scrollVelocityRef = useRef(0);
  const galleryProgressRef = useRef(0);
  const lastClickedCardRef = useRef(null);

  const [theme, setTheme] = useState('day');
  const [paused, setPaused] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);
  const [activeAct, setActiveAct] = useState(SCROLL_ACTS[0]);
  const [scrollPct, setScrollPct] = useState(0);
  const [speedMetric, setSpeedMetric] = useState(0);
  const [activeLab, setActiveLab] = useState(LAB_DISCIPLINES[0]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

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

        let currentAct = SCROLL_ACTS[0];
        const triggerY = window.innerHeight * 0.42;
        for (let i = 0; i < SCROLL_ACTS.length; i++) {
          const secEl = document.getElementById(SCROLL_ACTS[i].id);
          if (secEl && secEl.getBoundingClientRect().top <= triggerY) {
            currentAct = SCROLL_ACTS[i];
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

  // Lock page scroll while project dossier modal is open
  useEffect(() => {
    if (selectedProject) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenisRef.current?.start();
      document.body.style.overflow = '';
    }
  }, [selectedProject]);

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
    setActiveLab(disc);
    stageRef.current?.setLabFormation(disc.formation);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_INFO.contact.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      window.location.href = `mailto:${STUDIO_INFO.contact.email}`;
    }
  };

  const triggerManualPulse = () => {
    stageRef.current?.triggerShockwave(undefined, 1.15);
  };

  return (
    <div className="wambra-app">
      {/* Persistent full-viewport interactive Three.js WebGL Stage */}
      <canvas ref={canvasRef} className="wambra-webgl-canvas" aria-hidden="true" />

      {/* Tactile handmade architectural paper grain overlay */}
      <div className="wambra-grain-overlay" aria-hidden="true" />

      {/* Modular Cube-Grid Curtain Preloader */}
      <WambraLoader onComplete={() => setLoaderDone(true)} />

      {/* Architectural D-Pill Magnetic Cursor */}
      <WambraCursor paused={paused} />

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
            src={STUDIO_INFO.logoCutout}
            alt="WAMBRA"
            className="header-brand-img"
            width="42"
            height="36"
          />
          <span className="header-brand-text">WAMBRA</span>
        </a>

        <nav className="header-nav" aria-label="Navegación principal">
          {SCROLL_ACTS.map((act) => (
            <button
              key={act.id}
              type="button"
              className={`header-nav-link ${activeAct.id === act.id ? 'is-active' : ''}`}
              onClick={() => scrollToSection(act.id)}
              data-cursor={act.label}
            >
              <span className="nav-roman">{act.code}</span>
              <span className="nav-label">{act.label}</span>
            </button>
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
            href="#contacto"
            className="header-cta-d"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('contacto');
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
            QUITO · {STUDIO_INFO.coordinates} · {STUDIO_INFO.altitude}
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

      {/* Main Spatial Journey */}
      <main className="wambra-main">
        {/* ================= ACTO I: PORTADA ESCULTÓRICA ================= */}
        <section id="hero" className="act-section act-hero" aria-label="Portada WAMBRA Design Studio">
          <div className="hero-inner">
            <div className="hero-eyebrow hero-stagger">
              <span className="wambra-d-badge">QUITO · ECUADOR</span>
              <span className="hero-eyebrow-mono">ARQUITECTURA INTERIOR &amp; LABORATORIO CREATIVO</span>
            </div>

            {/* Interactive 3D-tilted sculptural WAMBRA logo */}
            <div className="hero-logo-stage hero-stagger" data-cursor="CLIC 3D">
              <div ref={heroLogoRef} className="hero-logo-tilt">
                <img
                  src={STUDIO_INFO.logoCutout}
                  alt="WAMBRA — Estudio de Diseño Arquitectónico"
                  className="hero-logo-main"
                  width="460"
                  height="392"
                  fetchPriority="high"
                />
              </div>
            </div>

            <h1 className="hero-title hero-stagger">
              <WambraWord text="DESIGN STUDIO" oStyle="cube" dArch />
            </h1>

            <p className="hero-tagline hero-stagger">
              <em>&ldquo;{STUDIO_INFO.taglineEn}&rdquo;</em> — Transformamos lo cotidiano en arquitectura
              viva, cercana y auténtica.
            </p>

            <div className="hero-actions hero-stagger">
              <button
                type="button"
                className="wambra-btn-primary"
                onClick={() => scrollToSection('proyectos')}
                data-cursor="EXPLORAR"
              >
                <span>EXPLORAR PORTAFOLIO</span>
                <ArrowDown size={17} />
              </button>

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

            <button
              type="button"
              className="hero-scroll-cue hero-stagger"
              onClick={() => scrollToSection('intro')}
              aria-label="Bajar a Introducción"
              data-cursor="SCROLL"
            >
              <span className="scroll-cue-line" />
              <span className="scroll-cue-text">RECORRER EL ESPACIO</span>
            </button>
          </div>
        </section>

        {/* ================= ACTO II: INTRODUCCIÓN / MANIFIESTO ================= */}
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

              <p className="manifesto-lead">
                Cada proyecto que diseñamos en <strong>WAMBRA Design Studio</strong> es una{' '}
                <span className="text-ochre-highlight">exploración única</span> de ideas, espacios y
                emociones.
              </p>

              <p className="manifesto-body">
                Aquí encontrarás una selección de nuestros trabajos, donde el diseño se convierte en una
                herramienta para transformar lo cotidiano en algo especial. Desde lo conceptual hasta los
                últimos detalles, cada espacio refleja nuestra forma de ver y vivir el diseño.
              </p>

              <div className="intro-pillars">
                <div className="intro-pillar wambra-d-card">
                  <span className="pillar-num">07</span>
                  <span className="pillar-label">OBRAS EN PORTAFOLIO</span>
                </div>
                <div className="intro-pillar wambra-d-card">
                  <span className="pillar-num">03</span>
                  <span className="pillar-label">HOGAR · COMERCIAL · BRANDING</span>
                </div>
                <div className="intro-pillar wambra-d-card">
                  <span className="pillar-num">EC / ES</span>
                  <span className="pillar-label">QUITO &amp; BUÑOL</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ACTO III: NOSOTROS / EQUIPO FUNDADOR ================= */}
        <section id="nosotros" className="act-section act-studio" aria-label="Nosotros — Equipo fundador">
          <div className="studio-grid">
            {/* Left: Concrete D-Arch monolith housing the authentic collage portraits */}
            <div className="studio-visual-col reveal-up">
              <div className="studio-concrete-d-frame wambra-concrete-surface">
                <div className="studio-collage-wrap" data-cursor="FUNDADORES">
                  <img
                    src={STUDIO_INFO.foundersDuoImage}
                    alt="Josue Villavicencio y Carol Cajas — Fundadores de WAMBRA Design Studio"
                    className="studio-collage-img"
                    loading="lazy"
                  />
                </div>
                <div className="studio-founders-captions">
                  {STUDIO_INFO.founders.map((f) => (
                    <div key={f.name} className="founder-caption-card">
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

              <p className="studio-lead">
                Somos dos arquitectos quiteños que decidimos convertir nuestras ideas en un estudio: así
                nació <span className="text-ochre-highlight">WAMBRA Design Studio</span>.
              </p>

              <p className="studio-body">
                Nos mueve el diseño con alma, ese que transforma espacios en lugares que se sienten vivos,
                cercanos y auténticos. Creemos en los detalles, en lo cotidiano y en crear con el corazón.
              </p>

              <div className="studio-values-grid">
                <div className="studio-value-box">
                  <span className="val-code">A1</span>
                  <h4>ALMA WAMBRA</h4>
                  <p>Frescura joven, rigor arquitectónico y raíces sensibles en Quito.</p>
                </div>
                <div className="studio-value-box">
                  <span className="val-code">A2</span>
                  <h4>TEXTURA &amp; LUZ</h4>
                  <p>Madera, piedra vista, mosaicos y luz natural como materia prima emocional.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ACTO IV: GALERÍA ESPACIAL VIVA ================= */}
        <SpatialGallery
          onOpenProject={openProjectWithTransition}
          onGalleryProgress={handleGalleryProgress}
          scrollVelocityRef={scrollVelocityRef}
          paused={paused}
        />

        {/* ================= ACTO V: LABORATORIO INTERACTIVO 3D ================= */}
        <section
          id="laboratorio"
          className="act-section act-lab"
          aria-label="Laboratorio Creativo Interactivo"
        >
          <div className="lab-layout">
            <div className="lab-controls-col reveal-up">
              <span className="section-kicker">V · LABORATORIO CREATIVO</span>
              <h2 className="display-headline lab-headline">
                <WambraWord text="FORMAS" oStyle="cube" /> QUE RESPONDEN
              </h2>
              <p className="lab-intro">
                Selecciona una disciplina para reconfigurar la escultura arquitectónica 3D en tiempo
                real y explorar cómo abordamos cada escala del diseño.
              </p>

              <div className="lab-discipline-list" role="tablist" aria-label="Disciplinas WAMBRA">
                {LAB_DISCIPLINES.map((disc) => {
                  const isSelected = activeLab.id === disc.id;
                  return (
                    <button
                      key={disc.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      className={`lab-disc-item ${isSelected ? 'is-active' : ''}`}
                      onClick={() => handleSelectLab(disc)}
                      onMouseEnter={() => handleSelectLab(disc)}
                      data-cursor="MORFEO 3D"
                    >
                      <div className="lab-disc-head">
                        <span className="lab-disc-num">{disc.number}</span>
                        <span className="lab-disc-title">{disc.title}</span>
                        <ArrowUpRight size={18} className="lab-disc-arrow" />
                      </div>
                      <p className="lab-disc-summary">{disc.summary}</p>
                      <div className="lab-disc-tags">
                        {disc.deliverables.map((d) => (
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

            {/* Right open framing window letting the live 3D sculpture shine */}
            <div className="lab-viewport-col reveal-up">
              <div
                className="lab-sculpture-frame"
                onClick={triggerManualPulse}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerManualPulse();
                  }
                }}
                aria-label="Agitar formación arquitectónica 3D"
                data-cursor="CLIC · ONDA 3D"
              >
                <div className="lab-frame-corner tl" />
                <div className="lab-frame-corner tr" />
                <div className="lab-frame-corner bl" />
                <div className="lab-frame-corner br" />

                <div className="lab-frame-header">
                  <span className="lab-live-dot" />
                  <span>MAQUETA 3D ACTIVA · {activeLab.number}</span>
                </div>

                <div className="lab-frame-footer">
                  <div>
                    <div className="lab-formation-label">FORMACIÓN ESCULTÓRICA</div>
                    <div className="lab-formation-name">{activeLab.title}</div>
                  </div>
                  <span className="lab-pulse-hint">CLIC PARA ONDA EXPANSIVA</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ACTO VI: CONTACTO ================= */}
        <section id="contacto" className="act-section act-contact" aria-label="Contacto WAMBRA">
          <div className="contact-container reveal-up">
            <div className="contact-monolith wambra-arch-panel">
              <span className="section-kicker">VI · CONVERSEMOS</span>
              <h2 className="display-headline contact-headline">
                <WambraWord text="CONTACTO" oStyle="circle" />
              </h2>

              <p className="contact-lead">
                ¿Tienes un hogar, un local comercial o una marca esperando cobrar vida? Diseñemos juntos
                un espacio con alma wambra.
              </p>

              <div className="contact-cards-grid">
                <a
                  href={STUDIO_INFO.contact.whatsappUrl}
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
                    <span className="contact-card-value">{STUDIO_INFO.contact.phone}</span>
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
                    <span className="contact-card-value">{STUDIO_INFO.contact.email}</span>
                  </div>
                  <Copy size={17} className="contact-card-arrow" />
                </button>

                <a
                  href={STUDIO_INFO.contact.instagramUrl}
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
                    <span className="contact-card-value">{STUDIO_INFO.contact.instagramHandle}</span>
                  </div>
                  <ArrowUpRight size={19} className="contact-card-arrow" />
                </a>
              </div>

              <div className="contact-secondary-links">
                <a
                  href={STUDIO_INFO.contact.behancePortfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="wambra-d-link"
                  data-cursor="BEHANCE"
                >
                  PORTAFOLIO BEHANCE <ArrowUpRight size={15} />
                </a>
                <a
                  href={STUDIO_INFO.contact.linktreeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="wambra-d-link"
                  data-cursor="LINKTREE"
                >
                  LINKTREE OFICIAL <ArrowUpRight size={15} />
                </a>
              </div>
            </div>

            <footer className="wambra-footer">
              <div className="footer-left">
                <img
                  src={STUDIO_INFO.logoCutout}
                  alt="WAMBRA"
                  width="36"
                  height="31"
                  loading="lazy"
                />
                <span>WAMBRA Design Studio · Quito, Ecuador</span>
              </div>
              <div className="footer-right">
                <span>We create with our wambra soul.</span>
                <span>© {new Date().getFullYear()}</span>
              </div>
            </footer>
          </div>
        </section>
      </main>

      {/* Immersive Full-Screen Architectural Project Dossier Modal */}
      <ProjectModal
        project={selectedProject}
        allProjects={PROJECTS}
        onClose={closeProjectWithTransition}
        onSelectProject={(proj) => openProjectWithTransition(proj, null)}
      />
    </div>
  );
}
