import React, { useEffect, useRef, useState } from 'react';
import { resolveAssetUrl } from '../data/wambraData';
import { WambraWord } from './WambraGlyphs';

const GRID_TILES = Array.from({ length: 24 }, (_, i) => i);

export default function WambraLoader({ onComplete }) {
  const [percent, setPercent] = useState(0);
  const [lifting, setLifting] = useState(false);
  const [gone, setGone] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setPercent(100);
      setGone(true);
      onCompleteRef.current?.();
      return;
    }

    let raf;
    let liftTimer;
    let doneTimer;
    const start = performance.now();
    const duration = 1150;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setPercent(Math.round(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        liftTimer = setTimeout(() => {
          setLifting(true);
          onCompleteRef.current?.();
        }, 140);
        doneTimer = setTimeout(() => {
          setGone(true);
        }, 980);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(liftTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (gone) return null;

  return (
    <div
      className={`wambra-loader ${lifting ? 'is-lifting' : ''}`}
      aria-hidden={lifting}
      role="status"
      aria-label="Cargando WAMBRA Design Studio"
    >
      {/* Modular architectural curtain grid inspired by slsh.studio */}
      <div className="loader-grid">
        {GRID_TILES.map((idx) => {
          const col = idx % 6;
          const row = Math.floor(idx / 6);
          const delay = (col * 45 + row * 55) + 'ms';
          return (
            <div
              key={idx}
              className="loader-tile"
              style={{ '--tile-delay': delay }}
            />
          );
        })}
      </div>

      {/* Center brand emblem + architectural counter */}
      <div className={`loader-center ${lifting ? 'is-hidden' : ''}`}>
        <div className="loader-logo-wrap">
          <img
            src={resolveAssetUrl('media/brand/wambra-logo-cutout.png')}
            alt="WAMBRA Design Studio"
            className="loader-logo-img"
            width="180"
            height="154"
          />
        </div>
        <div className="loader-subtitle">
          <WambraWord text="DESIGN STUDIO" oStyle="cube" dArch />
        </div>
        <div className="loader-meter">
          <span className="loader-coords">QUITO · 0°10&apos;S 78°28&apos;W</span>
          <div className="loader-bar-track">
            <div className="loader-bar-fill" style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          <span className="loader-pct">{String(percent).padStart(3, '0')}%</span>
        </div>
      </div>
    </div>
  );
}
