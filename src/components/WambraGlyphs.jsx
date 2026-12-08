import React from 'react';

/**
 * Exact isometric notched L-block glyph from WAMBRA's Behance slides
 * (replaces the letter 'O' in DESIGN STUDIO, NOSOTROS, HOGAR, COMERCIAL, PORTAFOLIO).
 */
export function WambraLBlockGlyph({ className = '', size = '0.88em', ariaHidden = true }) {
  return (
    <svg
      className={`wambra-glyph-lblock ${className}`}
      width={size}
      height={size}
      viewBox="0 0 100 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={ariaHidden}
      style={{ display: 'inline-block', verticalAlign: '-0.08em' }}
    >
      {/* Top sunlit ochre diamond face */}
      <polygon points="50,6 92,28 50,50 8,28" fill="#F1CF74" />
      {/* Left warm ochre face */}
      <polygon points="8,28 50,50 50,100 8,78" fill="#E3B857" />
      {/* Right notched L-cantilever face (upper wing + right pillar) */}
      <polygon points="50,50 92,28 92,56 71,67 71,89 50,100" fill="#C78A38" />
      {/* Inner recessed underside shadow of the L-notch */}
      <polygon points="71,67 92,56 71,45" fill="#9E6526" opacity="0.55" />
    </svg>
  );
}

/**
 * Exact solid D-arch glyph from WAMBRA's "DESIGN STUDIO" and "BRANDING" typography
 * (flat straight left vertical edge + semicircular rounded right shoulder).
 */
export function WambraDArchGlyph({ className = '', color = 'var(--wambra-purple-glyph)', size = '0.72em' }) {
  return (
    <svg
      className={`wambra-glyph-darch ${className}`}
      width={size}
      height={size}
      viewBox="0 0 72 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: '-0.04em' }}
    >
      <path d="M4 6 H32 C54 6 68 20 68 40 C68 60 54 74 32 74 H4 Z" fill={color} />
    </svg>
  );
}

/**
 * Translucent lavender/purple disc replacing 'O' in PROYECTOS and CONTACTO.
 */
export function WambraCircleGlyph({ className = '', size = '0.82em' }) {
  return (
    <span
      className={`wambra-glyph-circle ${className}`}
      aria-hidden="true"
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        borderRadius: '9999px',
        verticalAlign: '-0.06em',
      }}
    />
  );
}

/**
 * Renders any WAMBRA headline automatically substituting O -> L-block (or circle) and optionally D -> D-arch.
 */
export function WambraWord({ text, oStyle = 'cube', dArch = false, className = '' }) {
  const chars = Array.from(text);
  return (
    <span className={`wambra-word ${className}`}>
      <span className="sr-only">{text}</span>
      <span className="wambra-word-visual" aria-hidden="true">
        {chars.map((ch, i) => {
          const upper = ch.toUpperCase();
          if (upper === 'O' || upper === 'Ó') {
            return (
              <span key={i} className="wambra-word-glyph">
                {oStyle === 'circle' ? <WambraCircleGlyph /> : <WambraLBlockGlyph />}
              </span>
            );
          }
          if (dArch && upper === 'D') {
            return (
              <span key={i} className="wambra-word-glyph">
                <WambraDArchGlyph />
              </span>
            );
          }
          return (
            <span
              key={i}
              className="wambra-word-char"
              data-char={ch === ' ' ? '\u00A0' : ch}
            />
          );
        })}
      </span>
    </span>
  );
}

/**
 * Miniature isometric cube stack icon used in HUD badges and dividers.
 */
export function WambraCubeClusterSVG({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Top cube */}
      <g transform="translate(36, 4)">
        <polygon points="24,0 48,13 24,26 0,13" fill="#F1CF74" />
        <polygon points="0,13 24,26 24,52 0,39" fill="#E1B555" />
        <polygon points="24,26 48,13 48,39 24,52" fill="#BE8333" />
      </g>
      {/* Bottom-left cube */}
      <g transform="translate(12, 43)">
        <polygon points="24,0 48,13 24,26 0,13" fill="#F1CF74" />
        <polygon points="0,13 24,26 24,52 0,39" fill="#E1B555" />
        <polygon points="24,26 48,13 48,39 24,52" fill="#BE8333" />
      </g>
      {/* Bottom-right cube */}
      <g transform="translate(60, 43)">
        <polygon points="24,0 48,13 24,26 0,13" fill="#F1CF74" />
        <polygon points="0,13 24,26 24,52 0,39" fill="#E1B555" />
        <polygon points="24,26 48,13 48,39 24,52" fill="#BE8333" />
      </g>
    </svg>
  );
}
