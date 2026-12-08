import { DEFAULT_CONTENT } from '../data/wambraData';

const DRAFT_KEY = 'wambra_cms_draft_v1';
const GH_CONFIG_KEY = 'wambra_cms_gh_config_v1';

export function slugify(text) {
  return (text || 'proyecto')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || `obra-${Date.now()}`;
}

export function cloneContent(data) {
  return JSON.parse(JSON.stringify(data));
}

export function getLocalDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalDraft(content) {
  const payload = {
    ...content,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
  return payload;
}

export function clearLocalDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

export const DEFAULT_SECTIONS = {
  intro: true,
  nosotros: true,
  proyectos: true,
  laboratorio: true,
  contacto: true,
  faq: true,
};

/**
 * Loads the live published content.json from GitHub Pages / static public folder,
 * merged gracefully with defaults and any saved local admin draft.
 */
export async function fetchPublishedContent() {
  try {
    const res = await fetch(`./data/content.json?v=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const remote = await res.json();
    return mergeWithDefaults(remote);
  } catch {
    return cloneContent(DEFAULT_CONTENT);
  }
}

export function mergeWithDefaults(candidate) {
  if (!candidate || typeof candidate !== 'object') {
    const fallback = cloneContent(DEFAULT_CONTENT);
    fallback.sections = { ...DEFAULT_SECTIONS, ...(fallback.sections || {}) };
    return fallback;
  }
  return {
    version: candidate.version || 1,
    updatedAt: candidate.updatedAt || DEFAULT_CONTENT.updatedAt,
    sections: {
      ...DEFAULT_SECTIONS,
      ...(DEFAULT_CONTENT.sections || {}),
      ...(candidate.sections || {}),
    },
    studio: {
      ...DEFAULT_CONTENT.studio,
      ...(candidate.studio || {}),
      contact: {
        ...DEFAULT_CONTENT.studio.contact,
        ...(candidate.studio?.contact || {}),
      },
      introPillars: Array.isArray(candidate.studio?.introPillars)
        ? candidate.studio.introPillars
        : DEFAULT_CONTENT.studio.introPillars,
      values: Array.isArray(candidate.studio?.values)
        ? candidate.studio.values
        : DEFAULT_CONTENT.studio.values,
      founders: Array.isArray(candidate.studio?.founders)
        ? candidate.studio.founders
        : DEFAULT_CONTENT.studio.founders,
      faqs: Array.isArray(candidate.studio?.faqs)
        ? candidate.studio.faqs
        : DEFAULT_CONTENT.studio.faqs,
    },
    categories: Array.isArray(candidate.categories)
      ? candidate.categories
      : DEFAULT_CONTENT.categories,
    projects: Array.isArray(candidate.projects)
      ? candidate.projects
      : DEFAULT_CONTENT.projects,
    labDisciplines: Array.isArray(candidate.labDisciplines)
      ? candidate.labDisciplines
      : DEFAULT_CONTENT.labDisciplines,
  };
}

/**
 * Optimizes uploaded images in the browser to crisp WebP/JPEG data URLs
 * so local drafts stay lightweight and GitHub uploads stay fast.
 */
export function compressImageFile(file, maxWidth = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido.'));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxWidth) {
          h = Math.round(h * (maxWidth / w));
          w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        // Prefer WebP when supported, fallback to JPEG
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ==========================================================================
   GITHUB LIVE PUBLISHER (Commits new images + public/data/content.json)
   ========================================================================== */

export function getGitHubConfig() {
  const defaults = {
    owner: 'IngDavidTM',
    repo: 'wambra-design-studio',
    branch: 'main',
    token: '',
  };
  try {
    const raw = localStorage.getItem(GH_CONFIG_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveGitHubConfig(cfg) {
  localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(cfg));
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function putGitHubFile({ owner, repo, branch, token, filePath, base64Content, message }) {
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
  const headers = {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };

  // Check if file already exists to obtain its SHA
  let sha;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  } else if (getRes.status !== 404) {
    const err = await getRes.json().catch(() => ({}));
    throw new Error(err.message || `Error GitHub (${getRes.status}) al leer ${filePath}`);
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message,
      content: base64Content,
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    const err = await putRes.json().catch(() => ({}));
    throw new Error(err.message || `Error GitHub (${putRes.status}) al subir ${filePath}`);
  }

  return putRes.json();
}

/**
 * Publishes all admin edits globally:
 * 1. Uploads any base64-uploaded images to public/media/uploads/... in the repository
 * 2. Replaces data URLs with clean relative media paths
 * 3. Commits public/data/content.json to main (automatically triggering GitHub Pages deploy)
 */
export async function publishContentToGitHub({
  content,
  owner,
  repo,
  branch = 'main',
  token,
  onProgress,
}) {
  if (!token?.trim()) {
    throw new Error('Ingresa un GitHub Personal Access Token con permisos de Contents (Read & Write).');
  }

  const next = cloneContent(content);
  const uploadQueue = [];

  const queueDataUrl = (dataUrl, prefix, assign) => {
    if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
      const ext = dataUrl.includes('image/webp') ? 'webp' : dataUrl.includes('image/png') ? 'png' : 'jpg';
      const base64 = dataUrl.split(',')[1];
      const fileName = `${prefix}-${Date.now()}-${uploadQueue.length + 1}.${ext}`;
      const repoPath = `public/media/uploads/${fileName}`;
      const publicPath = `media/uploads/${fileName}`;
      uploadQueue.push({ repoPath, publicPath, base64, assign });
    }
  };

  // Scan founders & duo collage
  queueDataUrl(next.studio.foundersDuoImage, 'team-collage', (p) => {
    next.studio.foundersDuoImage = p;
  });
  (next.studio.founders || []).forEach((f, i) => {
    queueDataUrl(f.image, `founder-${i + 1}`, (p) => {
      f.image = p;
    });
  });

  // Scan projects & gallery images
  const uploadedMap = new Map();
  (next.projects || []).forEach((proj) => {
    const slug = slugify(proj.id || proj.title);
    (proj.images || []).forEach((img, idx) => {
      if (typeof img.src === 'string' && img.src.startsWith('data:image/')) {
        const origData = img.src;
        queueDataUrl(origData, `${slug}-${idx + 1}`, (p) => {
          img.src = p;
          uploadedMap.set(origData, p);
        });
      }
    });
    if (typeof proj.cover === 'string' && proj.cover.startsWith('data:image/')) {
      const origCover = proj.cover;
      if (uploadedMap.has(origCover)) {
        proj.cover = uploadedMap.get(origCover);
      } else {
        queueDataUrl(origCover, `${slug}-cover`, (p) => {
          proj.cover = p;
        });
      }
    }
  });

  // 1. Upload every new image first
  for (let i = 0; i < uploadQueue.length; i++) {
    const item = uploadQueue[i];
    onProgress?.(`Subiendo imagen ${i + 1} de ${uploadQueue.length} al repositorio...`);
    await putGitHubFile({
      owner,
      repo,
      branch,
      token,
      filePath: item.repoPath,
      base64Content: item.base64,
      message: `cms: upload media ${item.publicPath}`,
    });
    item.assign(item.publicPath);
  }

  // Ensure cover matches uploaded image if cover was same data URL as one of project.images
  (next.projects || []).forEach((proj) => {
    if (typeof proj.cover === 'string' && uploadedMap.has(proj.cover)) {
      proj.cover = uploadedMap.get(proj.cover);
    }
  });

  next.updatedAt = new Date().toISOString();

  // 2. Commit public/data/content.json
  onProgress?.('Publicando content.json y activando despliegue en GitHub Pages...');
  const jsonText = JSON.stringify(next, null, 2) + '\n';
  await putGitHubFile({
    owner,
    repo,
    branch,
    token,
    filePath: 'public/data/content.json',
    base64Content: utf8ToBase64(jsonText),
    message: `cms: update WAMBRA studio content (${new Date().toISOString().slice(0, 16)})`,
  });

  clearLocalDraft();
  return next;
}
