import initialContent from '../../public/data/content.json';

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:')
  ) {
    return path;
  }
  const base = import.meta.env.BASE_URL || './';
  const clean = path.replace(/^\.?\//, '');
  return `${base}${clean}`;
}

export const DEFAULT_CONTENT = initialContent;

export const STUDIO_INFO = initialContent.studio;
export const CATEGORIES = [
  {
    id: 'all',
    code: '00',
    label: 'TODOS',
    fullTitle: 'TODO EL ARCHIVO',
    accent: '#ECCA75',
  },
  ...initialContent.categories,
];
export const PROJECTS = initialContent.projects;
export const LAB_DISCIPLINES = initialContent.labDisciplines;

export const SCROLL_ACTS = [
  { id: 'hero', code: 'I', label: 'PORTADA', range: [0, 0.14] },
  { id: 'intro', code: 'II', label: 'MANIFIESTO', range: [0.14, 0.27] },
  { id: 'nosotros', code: 'III', label: 'NOSOTROS', range: [0.27, 0.41] },
  { id: 'proyectos', code: 'IV', label: 'PROYECTOS', range: [0.41, 0.78] },
  { id: 'laboratorio', code: 'V', label: 'LABORATORIO', range: [0.78, 0.9] },
  { id: 'contacto', code: 'VI', label: 'CONTACTO', range: [0.9, 1.01] },
];
