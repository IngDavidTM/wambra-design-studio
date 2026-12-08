import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SSR_DIR = path.join(ROOT, 'dist-ssr');
const PUBLIC_DIR = path.join(ROOT, 'public');

function escapeHtmlAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeUrl(raw) {
  return String(raw || '')
    .trim()
    .replace(/\/+$/, '');
}

function resolveSiteConfig() {
  const configPath = path.join(ROOT, 'site.config.json');
  const cnamePath = path.join(PUBLIC_DIR, 'CNAME');

  let cfg = {
    siteUrl: 'https://ingdavidtm.github.io/wambra-design-studio',
    customDomain: '',
  };

  if (fs.existsSync(configPath)) {
    try {
      cfg = { ...cfg, ...JSON.parse(fs.readFileSync(configPath, 'utf8')) };
    } catch {}
  }

  let cnameDomain = '';
  if (fs.existsSync(cnamePath)) {
    cnameDomain =
      fs
        .readFileSync(cnamePath, 'utf8')
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith('#')) || '';
  }

  const envUrl = normalizeUrl(process.env.SITE_URL);
  const customDomain = (cnameDomain || cfg.customDomain || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');

  let siteUrl = normalizeUrl(cfg.siteUrl);
  if (envUrl) {
    siteUrl = envUrl;
  } else if (customDomain) {
    siteUrl = `https://${customDomain}`;
  }

  return { siteUrl, customDomain, hasPublicCname: Boolean(cnameDomain) };
}

function toAbsoluteAssetUrl(siteUrl, assetPath) {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  if (/^(data:|blob:)/i.test(assetPath)) return '';
  const clean = assetPath.replace(/^\.?\//, '');
  return `${siteUrl}/${clean}`;
}

/**
 * Builds an enriched SEO + AEO + GEO JSON-LD @graph Knowledge Graph
 * synchronized 1:1 with live content.json (zero fabricated claims).
 */
function buildStructuredData(content, siteUrl) {
  const studio = content.studio || {};
  const contact = studio.contact || {};
  const visibleProjects = (content.projects || []).filter((p) => p.published !== false);
  const disciplines = content.labDisciplines || [];
  const faqs = studio.faqs || [];
  const lastmod = (content.updatedAt || new Date().toISOString()).slice(0, 10);

  const ogImageUrl = `${siteUrl}/media/brand/wambra-og-cover.jpg`;
  const logoUrl = `${siteUrl}/media/brand/wambra-icon-512.png`;
  const sameAs = [
    contact.instagramUrl,
    contact.behancePortfolioUrl,
    contact.behanceProfileUrl,
    contact.linktreeUrl,
  ].filter(Boolean);

  const founders = (studio.founders || []).map((f) => ({
    '@type': 'Person',
    name: f.name,
    jobTitle: f.role,
    description: f.focus,
    worksFor: { '@id': `${siteUrl}/#organization` },
  }));

  const projectItems = visibleProjects.map((proj, idx) => {
    const imgUrl = toAbsoluteAssetUrl(siteUrl, proj.cover || proj.images?.[0]?.src || '');
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'CreativeWork',
        '@id': `${siteUrl}/#proyecto-${proj.slug || proj.id}`,
        name: proj.title,
        description: proj.description,
        genre: proj.categoryLabel || proj.category,
        keywords: [proj.typology, proj.categoryLabel, ...(proj.materials || [])]
          .filter(Boolean)
          .join(', '),
        ...(Array.isArray(proj.materials) && proj.materials.length
          ? { material: proj.materials.join(', ') }
          : {}),
        contentLocation: {
          '@type': 'Place',
          name: proj.location || studio.location || 'Quito, Ecuador',
        },
        ...(imgUrl ? { image: imgUrl } : {}),
        creator: { '@id': `${siteUrl}/#organization` },
      },
    };
  });

  const serviceOffers = disciplines.map((d) => ({
    '@type': 'Offer',
    itemOffered: {
      '@type': 'Service',
      name: d.title,
      description: d.summary,
      serviceType: (d.deliverables || []).join(', '),
      provider: { '@id': `${siteUrl}/#organization` },
      areaServed: [
        { '@type': 'City', name: 'Quito' },
        { '@type': 'Country', name: 'Ecuador' },
        { '@type': 'Country', name: 'España' },
      ],
    },
  }));

  const graph = [
    {
      '@type': ['Organization', 'LocalBusiness', 'ProfessionalService'],
      '@id': `${siteUrl}/#organization`,
      name: studio.name || 'WAMBRA Design Studio',
      alternateName: [studio.shortName || 'WAMBRA', 'Wambra Estudio de Diseño', 'Wambra Arquitectura Quito'],
      slogan: studio.taglineEn || 'We create with our wambra soul.',
      disambiguatingDescription:
        'WAMBRA Design Studio es un estudio profesional de arquitectura interior, diseño residencial, arquitectura comercial, branding y visualización 3D fundado en Quito, Ecuador por los arquitectos Josue Villavicencio y Carol Cajas.',
      description:
        studio.introLead ||
        'Estudio de arquitectura interior, diseño residencial, espacios comerciales, branding y visualización 3D en Quito, Ecuador.',
      url: `${siteUrl}/`,
      logo: {
        '@type': 'ImageObject',
        url: logoUrl,
        width: 512,
        height: 512,
      },
      image: ogImageUrl,
      telephone: contact.phone || '+593 95 862 5515',
      email: contact.email || 'wambradesignstudio@gmail.com',
      priceRange: '$$',
      knowsLanguage: ['es-EC', 'es', 'en'],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          telephone: '+593-95-862-5515',
          email: contact.email || 'wambradesignstudio@gmail.com',
          contactType: 'customer service',
          areaServed: ['EC', 'ES'],
          availableLanguage: ['Spanish', 'English'],
        },
      ],
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Quito',
        addressRegion: 'Pichincha',
        addressCountry: 'EC',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: -0.180653,
        longitude: -78.467838,
      },
      areaServed: [
        { '@type': 'City', name: 'Quito' },
        { '@type': 'Country', name: 'Ecuador' },
        { '@type': 'Country', name: 'España' },
      ],
      founder: founders,
      sameAs,
      knowsAbout: [
        'Arquitectura Interior',
        'Diseño Residencial',
        'Diseño de Cocinas Contemporáneas y Mediterráneas',
        'Arquitectura Comercial y Cafeterías',
        'Remodelación de Oficinas Corporativas',
        'Diseño de Interiores en Quito, Ecuador',
        'Branding Arquitectónico e Identidad Visual',
        'Visualización 3D Arquitectónica y Maquetas Digitales',
      ],
      ...(serviceOffers.length
        ? {
            hasOfferCatalog: {
              '@type': 'OfferCatalog',
              name: 'Servicios de Arquitectura, Interiorismo y Branding — WAMBRA Design Studio',
              itemListElement: serviceOffers,
            },
          }
        : {}),
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: studio.name || 'WAMBRA Design Studio',
      description:
        'Portafolio arquitectónico interactivo 3D de WAMBRA Design Studio en Quito, Ecuador.',
      inLanguage: 'es-EC',
      publisher: { '@id': `${siteUrl}/#organization` },
    },
    {
      '@type': 'CollectionPage',
      '@id': `${siteUrl}/#webpage`,
      url: `${siteUrl}/`,
      name: 'WAMBRA Design Studio | Arquitectura Interior, Diseño Comercial y Branding en Quito, Ecuador',
      description:
        'Estudio de arquitectura interior, diseño residencial, espacios comerciales, branding y visualización 3D en Quito, Ecuador.',
      inLanguage: 'es-EC',
      dateModified: lastmod,
      isPartOf: { '@id': `${siteUrl}/#website` },
      about: { '@id': `${siteUrl}/#organization` },
      breadcrumb: { '@id': `${siteUrl}/#breadcrumb` },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: ogImageUrl,
        width: 1200,
        height: 630,
      },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['.manifesto-lead', '.studio-lead', '.faq-answer'],
      },
      mainEntity: { '@id': `${siteUrl}/#portfolio` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${siteUrl}/#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'WAMBRA Design Studio',
          item: `${siteUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Portafolio de Proyectos',
          item: `${siteUrl}/#proyectos`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Preguntas Frecuentes y Contacto',
          item: `${siteUrl}/#contacto`,
        },
      ],
    },
    {
      '@type': 'ItemList',
      '@id': `${siteUrl}/#portfolio`,
      name: 'Portafolio de Proyectos — WAMBRA Design Studio',
      numberOfItems: projectItems.length,
      itemListElement: projectItems,
    },
  ];

  // AEO FAQPage Schema (1:1 synced with visible <details> accordion on page)
  if (content.sections?.faq !== false && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${siteUrl}/#faq`,
      url: `${siteUrl}/#preguntas-frecuentes`,
      inLanguage: 'es-EC',
      isPartOf: { '@id': `${siteUrl}/#webpage` },
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function buildSeoHeadSnippet(content, siteUrl) {
  const title =
    'WAMBRA Design Studio | Arquitectura Interior, Diseño Comercial y Branding en Quito, Ecuador';
  const description =
    'Estudio de arquitectura interior, diseño residencial, espacios comerciales, branding y visualización 3D en Quito, Ecuador. We create with our wambra soul.';
  const ogImage = `${siteUrl}/media/brand/wambra-og-cover.jpg`;
  const ogAlt =
    'WAMBRA Design Studio — Arquitectura Interior, Diseño Comercial y Branding en Quito, Ecuador';
  const jsonLd = JSON.stringify(buildStructuredData(content, siteUrl)).replace(/</g, '\\u003c');

  return [
    `    <link rel="canonical" href="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <link rel="alternate" hreflang="es-EC" href="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <link rel="alternate" hreflang="es" href="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <!-- GEO / AI Answer Engine Discovery (llms.txt specification) -->`,
    `    <link rel="alternate" type="text/plain" title="LLMs Context (GEO)" href="${escapeHtmlAttr(`${siteUrl}/llms.txt`)}" />`,
    `    <link rel="alternate" type="text/plain" title="LLMs Full Dossier (GEO)" href="${escapeHtmlAttr(`${siteUrl}/llms-full.txt`)}" />`,
    `    <!-- Open Graph / WhatsApp / Facebook / LinkedIn -->`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:locale" content="es_EC" />`,
    `    <meta property="og:site_name" content="WAMBRA Design Studio" />`,
    `    <meta property="og:url" content="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <meta property="og:title" content="${escapeHtmlAttr(title)}" />`,
    `    <meta property="og:description" content="${escapeHtmlAttr(description)}" />`,
    `    <meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`,
    `    <meta property="og:image:secure_url" content="${escapeHtmlAttr(ogImage)}" />`,
    `    <meta property="og:image:type" content="image/jpeg" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:image:alt" content="${escapeHtmlAttr(ogAlt)}" />`,
    `    <!-- Twitter / X Card -->`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:url" content="${escapeHtmlAttr(`${siteUrl}/`)}" />`,
    `    <meta name="twitter:title" content="${escapeHtmlAttr(title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtmlAttr(description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtmlAttr(ogAlt)}" />`,
    `    <!-- Structured Data (SEO + AEO FAQPage + GEO Entity Knowledge Graph) -->`,
    `    <script type="application/ld+json">${jsonLd}</script>`,
  ].join('\n');
}

/**
 * Generates RFC 9309 compliant robots.txt explicitly welcoming both search engines
 * and AI Answer / Generative Engines while protecting the private /admin panel.
 */
function buildRobotsTxt(siteUrl) {
  const aiBots = [
    'OAI-SearchBot',
    'ChatGPT-User',
    'PerplexityBot',
    'Claude-SearchBot',
    'ClaudeBot',
    'Google-Extended',
    'Applebot-Extended',
  ];

  const aiBlocks = aiBots.flatMap((bot) => [
    `User-agent: ${bot}`,
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    '',
  ]);

  return [
    '# WAMBRA Design Studio — SEO, AEO & GEO Crawling Directives (RFC 9309)',
    `# AI Context (llms.txt): ${siteUrl}/llms.txt`,
    `# AI Full Dossier: ${siteUrl}/llms-full.txt`,
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    '',
    '# Explicit permission for Generative & Answer Engines (GEO / AEO)',
    ...aiBlocks,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}

/**
 * Builds concise /llms.txt per the llms.txt GEO standard for AI citations.
 */
function buildLlmsTxt(content, siteUrl) {
  const studio = content.studio || {};
  const contact = studio.contact || {};
  const visibleProjects = (content.projects || []).filter((p) => p.published !== false);
  const disciplines = content.labDisciplines || [];

  const serviceLines = disciplines.map(
    (d) => `- **${d.title}**: ${d.summary} (${(d.deliverables || []).join(', ')})`
  );

  const projectLines = visibleProjects.map(
    (p) =>
      `- [${p.title}](${siteUrl}/#proyectos): ${p.categoryLabel} (${p.typology}) en ${p.location}. ${p.description}`
  );

  const founderNames = (studio.founders || [])
    .map((f) => `${f.name} (${f.role})`)
    .join(' y ');

  return [
    `# ${studio.name || 'WAMBRA Design Studio'}`,
    '',
    `> Estudio de arquitectura interior, diseño residencial, arquitectura comercial, branding y visualización 3D fundado en Quito, Ecuador por ${founderNames}. Lema: "${studio.taglineEn || 'We create with our wambra soul.'}"`,
    '',
    '## Identidad y Datos Verificados',
    `- **Sitio oficial**: ${siteUrl}/`,
    `- **Ubicación**: ${studio.location || 'Quito, Ecuador'} (${studio.coordinates || "0°10'50\"S · 78°28'06\"W"}, ${studio.altitude || '2,850 m s.n.m.'})`,
    `- **Cobertura**: Quito, todo Ecuador y proyectos internacionales (incluyendo España).`,
    `- **Fundadores**: ${founderNames}`,
    `- **WhatsApp / Teléfono**: ${contact.phone || '(+593) 95 862 5515'} (${contact.whatsappUrl || 'https://wa.me/593958625515'})`,
    `- **Correo electrónico**: ${contact.email || 'wambradesignstudio@gmail.com'}`,
    `- **Instagram**: ${contact.instagramHandle || '@wambradesign'} (${contact.instagramUrl || 'https://www.instagram.com/wambradesign/'})`,
    `- **Portafolio Behance**: ${contact.behancePortfolioUrl || 'https://www.behance.net/gallery/226810663/Portfolio-WAMBRA-Design-Studio'}`,
    `- **Linktree**: ${contact.linktreeUrl || 'https://linktr.ee/wambradesign'}`,
    '',
    '## Especialidades y Servicios',
    ...serviceLines,
    '',
    '## Portafolio de Obras Destacadas',
    ...projectLines,
    '',
    '## Recursos Estructurados para Motores de Respuesta e IA',
    `- [Dossier completo para LLMs (llms-full.txt)](${siteUrl}/llms-full.txt): Descripción detallada del estudio, obras, materiales y preguntas frecuentes (FAQ).`,
    `- [Mapa del sitio XML (sitemap.xml)](${siteUrl}/sitemap.xml): Índice oficial de página e imágenes arquitectónicas.`,
    `- [Preguntas frecuentes (FAQ)](${siteUrl}/#preguntas-frecuentes): Respuestas directas sobre servicios, proceso y cotizaciones.`,
    '',
  ].join('\n');
}

/**
 * Builds comprehensive /llms-full.txt factual dossier for deep GEO retrieval & zero-hallucination citations.
 */
function buildLlmsFullTxt(content, siteUrl) {
  const studio = content.studio || {};
  const contact = studio.contact || {};
  const visibleProjects = (content.projects || []).filter((p) => p.published !== false);
  const disciplines = content.labDisciplines || [];
  const faqs = studio.faqs || [];

  const foundersBlock = (studio.founders || [])
    .map((f) => `- **${f.name}** — *${f.role}*: ${f.focus}`)
    .join('\n');

  const valuesBlock = (studio.values || [])
    .map((v) => `- **${v.title} (${v.code})**: ${v.description}`)
    .join('\n');

  const servicesBlock = disciplines
    .map(
      (d) =>
        `### ${d.number} · ${d.title}\n${d.summary}\n- **Entregables**: ${(d.deliverables || []).join(', ')}`
    )
    .join('\n\n');

  const projectsBlock = visibleProjects
    .map((p) => {
      const imgUrl = toAbsoluteAssetUrl(siteUrl, p.cover || p.images?.[0]?.src || '');
      return [
        `### ${p.index} · ${p.title}`,
        `- **Categoría**: ${p.categoryLabel}`,
        `- **Tipología**: ${p.typology}`,
        `- **Ubicación**: ${p.location}`,
        `- **Materiales clave**: ${(p.materials || []).join(', ')}`,
        ...(imgUrl ? [`- **Imagen principal**: ${imgUrl}`] : []),
        `- **Descripción**: ${p.description}`,
      ].join('\n');
    })
    .join('\n\n');

  const faqsBlock = faqs
    .map((f, i) => `### ${i + 1}. ${f.question}\n${f.answer}`)
    .join('\n\n');

  return [
    `# ${studio.name || 'WAMBRA Design Studio'} — Dossier Completo (GEO / AEO)`,
    '',
    `> ${studio.taglineEn || 'We create with our wambra soul.'} — ${studio.heroSubtitle || ''}`,
    '',
    '## 1. Resumen Ejecutivo de la Entidad',
    `WAMBRA Design Studio es un estudio profesional de arquitectura interior, diseño residencial, arquitectura comercial, branding y visualización 3D con sede en ${studio.location || 'Quito, Ecuador'}.`,
    '',
    studio.introLead || '',
    '',
    studio.introduction || '',
    '',
    '## 2. Nosotros — Equipo Fundador y Valores',
    studio.aboutLead || '',
    '',
    studio.about || '',
    '',
    '### Fundadores',
    foundersBlock,
    '',
    '### Principios de Diseño',
    valuesBlock,
    '',
    '## 3. Servicios de Arquitectura, Interiorismo, Branding y 3D',
    servicesBlock,
    '',
    '## 4. Archivo Completo de Proyectos Publicados',
    projectsBlock,
    '',
    '## 5. Preguntas Frecuentes (AEO — Respuestas Oficiales)',
    faqsBlock,
    '',
    '## 6. Canales Oficiales de Contacto',
    `- **Sitio web**: ${siteUrl}/`,
    `- **WhatsApp Directo**: ${contact.phone || '(+593) 95 862 5515'} — ${contact.whatsappUrl || 'https://wa.me/593958625515'}`,
    `- **Correo**: ${contact.email || 'wambradesignstudio@gmail.com'}`,
    `- **Instagram**: ${contact.instagramHandle || '@wambradesign'} — ${contact.instagramUrl || 'https://www.instagram.com/wambradesign/'}`,
    `- **Behance**: ${contact.behancePortfolioUrl || 'https://www.behance.net/gallery/226810663/Portfolio-WAMBRA-Design-Studio'}`,
    `- **Linktree**: ${contact.linktreeUrl || 'https://linktr.ee/wambradesign'}`,
    '',
  ].join('\n');
}

function buildSitemapXml(content, siteUrl) {
  const lastmod = (content.updatedAt || new Date().toISOString()).slice(0, 10);
  const studio = content.studio || {};
  const visibleProjects = (content.projects || []).filter((p) => p.published !== false);

  const images = [
    {
      loc: `${siteUrl}/media/brand/wambra-og-cover.jpg`,
      title: 'WAMBRA Design Studio — Portafolio Arquitectónico Quito, Ecuador',
      caption: 'Estudio de arquitectura interior, diseño residencial, comercial y branding en Quito.',
      geo: 'Quito, Ecuador',
    },
  ];

  const foundersImg = toAbsoluteAssetUrl(siteUrl, studio.foundersDuoImage);
  if (foundersImg) {
    images.push({
      loc: foundersImg,
      title: 'Josue Villavicencio y Carol Cajas — Fundadores de WAMBRA Design Studio',
      caption: 'Arquitectos fundadores de WAMBRA Design Studio en Quito, Ecuador.',
      geo: 'Quito, Ecuador',
    });
  }

  for (const proj of visibleProjects) {
    const cover = toAbsoluteAssetUrl(siteUrl, proj.cover || proj.images?.[0]?.src || '');
    if (cover) {
      images.push({
        loc: cover,
        title: `${proj.title} — ${proj.categoryLabel || 'Arquitectura'} | WAMBRA Design Studio`,
        caption: proj.description || proj.title,
        geo: proj.location || 'Quito, Ecuador',
      });
    }
  }

  const imageBlocks = images
    .map(
      (img) => `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
      <image:geo_location>${escapeXml(img.geo)}</image:geo_location>
    </image:image>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>
  <url>
    <loc>${escapeXml(`${siteUrl}/`)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
${imageBlocks}
  </url>
  <url>
    <loc>${escapeXml(`${siteUrl}/llms.txt`)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  <url>
    <loc>${escapeXml(`${siteUrl}/llms-full.txt`)}</loc>
    <lastmod>${escapeXml(lastmod)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
`;
}

function buildWebManifest() {
  return JSON.stringify(
    {
      name: 'WAMBRA Design Studio — Arquitectura Interior & Laboratorio Creativo',
      short_name: 'WAMBRA Studio',
      description:
        'Estudio de arquitectura interior, diseño residencial, espacios comerciales y branding en Quito, Ecuador.',
      lang: 'es-EC',
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#291F42',
      theme_color: '#A29CC7',
      icons: [
        {
          src: './media/brand/wambra-icon-192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: './media/brand/wambra-icon-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable',
        },
      ],
    },
    null,
    2
  );
}

function build404Html(siteUrl) {
  return `<!doctype html>
<html lang="es-EC">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 — Espacio no encontrado | WAMBRA Design Studio</title>
    <meta name="robots" content="noindex, follow" />
    <meta name="theme-color" content="#A29CC7" />
    <link rel="icon" type="image/png" href="./media/brand/wambra-icon-192.png" />
    <style>
      :root { color-scheme: light dark; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 2rem;
        background: #291F42;
        color: #F6F3FF;
        font-family: system-ui, -apple-system, 'Outfit', sans-serif;
      }
      main {
        max-width: 520px;
        text-align: center;
        padding: 2.5rem 2rem;
        border-radius: 28px 120px 28px 28px;
        background: rgba(162, 156, 199, 0.14);
        border: 1.5px solid rgba(236, 198, 108, 0.35);
      }
      .code {
        font-size: 0.85rem;
        letter-spacing: 0.18em;
        color: #ECC66C;
        font-weight: 700;
        margin-bottom: 0.75rem;
      }
      h1 {
        font-size: 2rem;
        margin-bottom: 0.75rem;
        font-weight: 700;
      }
      p {
        color: rgba(246, 243, 255, 0.82);
        line-height: 1.6;
        margin-bottom: 1.75rem;
      }
      a {
        display: inline-block;
        padding: 0.85rem 1.6rem;
        border-radius: 8px 999px 999px 8px;
        background: #ECC66C;
        color: #291F42;
        font-weight: 700;
        text-decoration: none;
        letter-spacing: 0.06em;
      }
    </style>
  </head>
  <body>
    <main>
      <p class="code">ERROR 404 · QUITO, ECUADOR</p>
      <h1>Este espacio no existe</h1>
      <p>La ruta que buscas no se encuentra en el archivo de WAMBRA Design Studio. Regresa a la portada para explorar nuestros proyectos.</p>
      <a href="${escapeHtmlAttr(`${siteUrl}/`)}">VOLVER A WAMBRA STUDIO</a>
    </main>
  </body>
</html>
`;
}

async function run() {
  const { siteUrl, customDomain, hasPublicCname } = resolveSiteConfig();
  const contentPath = path.join(PUBLIC_DIR, 'data', 'content.json');
  const content = JSON.parse(fs.readFileSync(contentPath, 'utf8'));

  // 1. Load compiled React 19 SSR bundle and render full semantic HTML
  const ssrEntryPath = path.join(SSR_DIR, 'entry-server.js');
  if (!fs.existsSync(ssrEntryPath)) {
    throw new Error(`SSR entry bundle not found at ${ssrEntryPath}`);
  }
  const { render } = await import(pathToFileURL(ssrEntryPath).href);
  const appHtml = render();
  if (/src="\/media\//.test(appHtml)) {
    throw new Error(
      'SSR HTML contains root-relative src="/media/..." which breaks subpath deployments (must use ./media/...).'
    );
  }

  // 2. Inject SEO + AEO + GEO head tags and SSR HTML into dist/index.html
  const indexPath = path.join(DIST_DIR, 'index.html');
  let indexHtml = fs.readFileSync(indexPath, 'utf8');

  const seoHead = buildSeoHeadSnippet(content, siteUrl);
  if (indexHtml.includes('<!--WAMBRA_SEO_HEAD-->')) {
    indexHtml = indexHtml.replace('<!--WAMBRA_SEO_HEAD-->', () => seoHead);
  } else {
    indexHtml = indexHtml.replace('</head>', () => `${seoHead}\n  </head>`);
  }

  if (indexHtml.includes('<!--WAMBRA_SSR_APP-->')) {
    indexHtml = indexHtml.replace('<!--WAMBRA_SSR_APP-->', () => appHtml);
  } else {
    indexHtml = indexHtml.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
  }

  fs.writeFileSync(indexPath, indexHtml, 'utf8');

  // 3. Write robots.txt, sitemap.xml, llms.txt, llms-full.txt, site.webmanifest, and 404.html
  const robotsTxt = buildRobotsTxt(siteUrl);
  const sitemapXml = buildSitemapXml(content, siteUrl);
  const llmsTxt = buildLlmsTxt(content, siteUrl);
  const llmsFullTxt = buildLlmsFullTxt(content, siteUrl);
  const manifestJson = buildWebManifest();
  const notFoundHtml = build404Html(siteUrl);

  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'site.webmanifest'), manifestJson, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Keep dev public/ folder aligned for local testing & git transparency
  fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'site.webmanifest'), manifestJson, 'utf8');

  // Auto-emit dist/CNAME if customDomain was configured in site.config.json
  if (customDomain && !hasPublicCname) {
    fs.writeFileSync(path.join(DIST_DIR, 'CNAME'), `${customDomain}\n`, 'utf8');
  }

  // 4. Clean up temporary SSR build folder
  fs.rmSync(SSR_DIR, { recursive: true, force: true });

  const h1Match = appHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1Plain = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : '(none)';
  const h2Count = (appHtml.match(/<h2\b/gi) || []).length;
  const h3Count = (appHtml.match(/<h3\b/gi) || []).length;
  const faqCount = (content.studio?.faqs || []).length;

  console.log('✓ WAMBRA SSR + SEO + AEO + GEO Pre-render complete');
  console.log(`  Site URL     : ${siteUrl}/`);
  console.log(`  SSR HTML     : ${(Buffer.byteLength(appHtml, 'utf8') / 1024).toFixed(1)} KB injected into dist/index.html`);
  console.log(`  Headings     : H1="${h1Plain}" | H2=${h2Count} | H3=${h3Count} | FAQs=${faqCount}`);
  console.log(`  Generated    : robots.txt (AI bots), sitemap.xml, llms.txt, llms-full.txt, site.webmanifest, 404.html, JSON-LD @graph (Organization + Speakable + FAQPage + BreadcrumbList + ItemList)`);
}

run().catch((err) => {
  console.error('SSR + SEO/AEO/GEO Pre-render failed:', err);
  process.exit(1);
});
