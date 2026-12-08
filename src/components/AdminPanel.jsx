import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Building2,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  HelpCircle,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LogOut,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Share2,
  Star,
  Tags,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { resolveAssetUrl } from '../data/wambraData';
import {
  DEFAULT_SECTIONS,
  cloneContent,
  compressImageFile,
  getGitHubConfig,
  publishContentToGitHub,
  saveGitHubConfig,
  slugify,
} from '../utils/contentStore';
import { hashCredential, setLocalPasswordOverride } from '../utils/adminAuth';

const ADMIN_TABS = [
  { id: 'projects', label: 'Proyectos', icon: FolderKanban },
  { id: 'categories', label: 'Categorías', icon: Tags },
  { id: 'studio', label: 'Estudio & Equipo', icon: Building2 },
  { id: 'lab', label: 'Laboratorio 3D', icon: Box },
  { id: 'faqs', label: 'Preguntas (FAQ)', icon: HelpCircle },
  { id: 'sections', label: 'Secciones Web', icon: LayoutGrid },
  { id: 'contact', label: 'Contacto & Redes', icon: Share2 },
  { id: 'publish', label: 'Publicar & Acceso', icon: Rocket },
];

const SECTION_DEFINITIONS = [
  {
    key: 'intro',
    code: 'II',
    title: 'Manifiesto / Introducción',
    description: 'Bloque editorial de bienvenida, filosofía espacial del estudio y pilares numéricos.',
  },
  {
    key: 'nosotros',
    code: 'III',
    title: 'Nosotros & Equipo Fundador',
    description: 'Retrato de fundadores, biografías de Josue Villavicencio y Carol Cajas, y valores.',
  },
  {
    key: 'proyectos',
    code: 'IV',
    title: 'Galería de Proyectos',
    description: 'Exhibición espacial horizontal con filtros por categoría y fichas técnicas de obras.',
  },
  {
    key: 'laboratorio',
    code: 'V',
    title: 'Laboratorio & Maqueta 3D',
    description: 'Especialidades del estudio junto a la maqueta arquitectónica 3D interactiva 1:50.',
  },
  {
    key: 'contacto',
    code: 'VI',
    title: 'Contacto & Redes',
    description: 'Tarjetas de WhatsApp directo, correo electrónico, Instagram, Behance y Linktree.',
  },
  {
    key: 'faq',
    code: 'FAQ',
    title: 'Preguntas Frecuentes (AEO / GEO)',
    description: 'Acordeón inferior de respuestas rápidas para clientes, Google y buscadores con IA.',
  },
];

const MAQUETA_MODELS = [
  { id: 'interiorismo', label: '01 · Casa en Voladizo (Hogar)', formation: 'cantilever' },
  { id: 'comercial', label: '02 · Pabellón de Arcos (Comercial)', formation: 'arches' },
  { id: 'branding', label: '03 · Showroom & Tótem (Branding)', formation: 'prism' },
  { id: 'visualizacion', label: '04 · Pabellón Axonométrico (3D)', formation: 'axonometric' },
];

function reindexProjects(list) {
  return list.map((p, idx) => ({
    ...p,
    index: String(idx + 1).padStart(2, '0'),
  }));
}

export default function AdminPanel({
  open,
  session,
  content,
  hasLocalDraft,
  onSaveDraft,
  onPublished,
  onResetDefaults,
  onClosePreview,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('projects');
  const [draft, setDraft] = useState(() => cloneContent(content));
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState('');

  // Projects tab state
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [newMaterial, setNewMaterial] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);

  // Categories tab state
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatSubtitle, setNewCatSubtitle] = useState('');
  const [newCatAccent, setNewCatAccent] = useState('#ECCA75');

  // FAQ tab state
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');

  // Publish & GitHub state
  const [ghConfig, setGhConfig] = useState(() => getGitHubConfig());
  const [publishing, setPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState('');
  const [publishError, setPublishError] = useState('');

  // Security / credentials helper state
  const [newPassUser, setNewPassUser] = useState(session?.username || 'wambra');
  const [newPassValue, setNewPassValue] = useState('');
  const [generatedHash, setGeneratedHash] = useState('');

  const importInputRef = useRef(null);

  // Sync fresh content when modal opens
  React.useEffect(() => {
    if (open) {
      setDraft(cloneContent(content));
      setDirty(false);
      setPublishError('');
      setPublishStatus('');
    }
  }, [open, content]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3200);
  };

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = cloneContent(prev);
      updater(next);
      return next;
    });
    setDirty(true);
  };

  const handleSaveChanges = () => {
    const normalized = cloneContent(draft);
    normalized.projects = reindexProjects(normalized.projects);
    // Keep categoryLabel in sync with category definitions
    const catMap = new Map(normalized.categories.map((c) => [c.id, c]));
    normalized.projects = normalized.projects.map((p) => {
      const cat = catMap.get(p.category);
      return {
        ...p,
        categoryLabel: cat ? cat.fullTitle : p.categoryLabel || p.category.toUpperCase(),
      };
    });
    setDraft(normalized);
    onSaveDraft(normalized);
    setDirty(false);
    showToast('Cambios guardados y aplicados a la vista previa.');
  };

  const editingProject = useMemo(
    () => draft.projects.find((p) => p.id === editingProjectId) || null,
    [draft.projects, editingProjectId]
  );

  if (!open) return null;

  /* ---------------- PROJECT ACTIONS ---------------- */
  const handleCreateProject = () => {
    const firstCat = draft.categories[0] || { id: 'hogar', fullTitle: 'DISEÑO HOGAR' };
    const uid = `proyecto-${Date.now().toString(36)}`;
    const created = {
      id: uid,
      index: String(draft.projects.length + 1).padStart(2, '0'),
      title: 'Nuevo Proyecto Arquitectónico',
      category: firstCat.id,
      categoryLabel: firstCat.fullTitle,
      location: 'Quito, Ecuador',
      typology: 'Diseño Arquitectónico',
      published: true,
      materials: ['Madera Natural', 'Luz Cálida'],
      description: 'Describe el concepto espacial, la materialidad y el alma de esta obra.',
      cover: 'media/projects/cocina-contemporanea/02.webp',
      images: [
        {
          src: 'media/projects/cocina-contemporanea/02.webp',
          caption: 'Vista principal del proyecto',
        },
      ],
    };
    updateDraft((d) => {
      d.projects.push(created);
      d.projects = reindexProjects(d.projects);
    });
    setEditingProjectId(uid);
    showToast('Proyecto creado. Edita sus datos y sube tus láminas.');
  };

  const handleMoveProject = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.projects.length) return;
    updateDraft((d) => {
      const [item] = d.projects.splice(idx, 1);
      d.projects.splice(target, 0, item);
      d.projects = reindexProjects(d.projects);
    });
  };

  const handleDuplicateProject = (proj) => {
    const copy = cloneContent(proj);
    copy.id = `${slugify(proj.title)}-${Date.now().toString(36).slice(-4)}`;
    copy.title = `${proj.title} (Copia)`;
    updateDraft((d) => {
      d.projects.push(copy);
      d.projects = reindexProjects(d.projects);
    });
    setEditingProjectId(copy.id);
    showToast('Proyecto duplicado.');
  };

  const handleDeleteProject = (projId) => {
    if (!window.confirm('¿Eliminar este proyecto del portafolio?')) return;
    updateDraft((d) => {
      d.projects = reindexProjects(d.projects.filter((p) => p.id !== projId));
    });
    if (editingProjectId === projId) setEditingProjectId(null);
    showToast('Proyecto eliminado.');
  };

  const updateEditingProject = (mutator) => {
    if (!editingProjectId) return;
    updateDraft((d) => {
      const target = d.projects.find((p) => p.id === editingProjectId);
      if (target) mutator(target, d);
    });
  };

  const handleUploadProjectImages = async (fileList) => {
    if (!fileList || !fileList.length || !editingProjectId) return;
    setUploadingImg(true);
    try {
      const files = Array.from(fileList);
      const compressed = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file, 1400, 0.84);
        const cleanCaption = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
        compressed.push({ src: dataUrl, caption: cleanCaption || 'Nueva lámina' });
      }
      updateEditingProject((proj) => {
        proj.images = [...(proj.images || []), ...compressed];
        if (!proj.cover && compressed[0]) {
          proj.cover = compressed[0].src;
        }
      });
      showToast(`${compressed.length} imagen(es) optimizada(s) y añadida(s).`);
    } catch (err) {
      showToast(err.message || 'Error al procesar imagen.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleAddImageByUrl = () => {
    const url = newImageUrl.trim();
    if (!url || !editingProjectId) return;
    updateEditingProject((proj) => {
      proj.images = [...(proj.images || []), { src: url, caption: 'Nueva vista' }];
      if (!proj.cover) proj.cover = url;
    });
    setNewImageUrl('');
  };

  /* ---------------- CATEGORY ACTIONS ---------------- */
  const handleAddCategory = () => {
    const label = newCatLabel.trim().toUpperCase();
    if (!label) return;
    const id = slugify(label);
    if (draft.categories.some((c) => c.id === id)) {
      showToast('Ya existe una categoría con ese nombre.');
      return;
    }
    const code = String(draft.categories.length + 1).padStart(2, '0');
    updateDraft((d) => {
      d.categories.push({
        id,
        code,
        label,
        fullTitle: `DISEÑO ${label}`,
        subtitle: newCatSubtitle.trim() || 'Proyectos de arquitectura y diseño con alma wambra',
        accent: newCatAccent || '#ECCA75',
      });
    });
    setNewCatLabel('');
    setNewCatSubtitle('');
    showToast(`Categoría "${label}" agregada.`);
  };

  const handleDeleteCategory = (catId) => {
    if (draft.categories.length <= 1) {
      showToast('Debe existir al menos una categoría activa.');
      return;
    }
    const assigned = draft.projects.filter((p) => p.category === catId).length;
    const fallbackCat = draft.categories.find((c) => c.id !== catId);
    const msg =
      assigned > 0
        ? `Esta categoría tiene ${assigned} proyecto(s). Si la eliminas, se reasignarán a "${fallbackCat.label}". ¿Continuar?`
        : '¿Eliminar esta categoría?';
    if (!window.confirm(msg)) return;
    updateDraft((d) => {
      d.categories = d.categories
        .filter((c) => c.id !== catId)
        .map((c, idx) => ({ ...c, code: String(idx + 1).padStart(2, '0') }));
      d.projects = d.projects.map((p) =>
        p.category === catId
          ? { ...p, category: fallbackCat.id, categoryLabel: fallbackCat.fullTitle }
          : p
      );
    });
    showToast('Categoría eliminada.');
  };

  /* ---------------- STUDIO IMAGE UPLOAD ---------------- */
  const handleUploadCollage = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1100, 0.86);
      updateDraft((d) => {
        d.studio.foundersDuoImage = dataUrl;
      });
      showToast('Imagen del equipo actualizada.');
    } catch (err) {
      showToast(err.message);
    }
  };

  /* ---------------- JSON EXPORT / IMPORT ---------------- */
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'content.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Archivo content.json descargado.');
  };

  const handleImportJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed.studio || !Array.isArray(parsed.projects)) {
          throw new Error('El JSON no tiene la estructura válida de WAMBRA.');
        }
        setDraft(parsed);
        setDirty(true);
        showToast('Respaldo importado. Haz clic en "Guardar cambios" para aplicarlo.');
      } catch (err) {
        showToast(err.message || 'JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  /* ---------------- GITHUB LIVE PUBLISH ---------------- */
  const handlePublishLive = async () => {
    setPublishError('');
    setPublishStatus('');
    setPublishing(true);
    try {
      saveGitHubConfig(ghConfig);
      const normalized = cloneContent(draft);
      normalized.projects = reindexProjects(normalized.projects);
      const published = await publishContentToGitHub({
        content: normalized,
        owner: ghConfig.owner.trim(),
        repo: ghConfig.repo.trim(),
        branch: ghConfig.branch.trim() || 'main',
        token: ghConfig.token.trim(),
        onProgress: (msg) => setPublishStatus(msg),
      });
      setDraft(published);
      setDirty(false);
      onPublished(published);
      setPublishStatus(
        '¡Publicado con éxito en GitHub! GitHub Pages actualizará el sitio público en ~45 segundos.'
      );
      showToast('Publicado en vivo en GitHub Pages.');
    } catch (err) {
      setPublishError(err.message || 'No se pudo publicar en GitHub.');
    } finally {
      setPublishing(false);
    }
  };

  /* ---------------- FAQ (AEO) & SECTION VISIBILITY ---------------- */
  const draftSections = {
    ...DEFAULT_SECTIONS,
    ...(draft.sections || {}),
  };
  const draftFaqs = Array.isArray(draft.studio?.faqs) ? draft.studio.faqs : [];
  const activeSectionsCount = SECTION_DEFINITIONS.filter((s) => draftSections[s.key] !== false).length;

  const handleToggleSection = (key) => {
    updateDraft((d) => {
      d.sections = { ...DEFAULT_SECTIONS, ...(d.sections || {}) };
      d.sections[key] = d.sections[key] === false ? true : false;
    });
  };

  const handleEnableAllSections = () => {
    updateDraft((d) => {
      d.sections = { ...DEFAULT_SECTIONS };
    });
    showToast('Todas las secciones de la web han sido activadas.');
  };

  const handleAddFaq = () => {
    const q = newFaqQuestion.trim();
    const a = newFaqAnswer.trim();
    if (!q || !a) {
      showToast('Escribe tanto la pregunta como la respuesta.');
      return;
    }
    updateDraft((d) => {
      if (!Array.isArray(d.studio.faqs)) d.studio.faqs = [];
      d.studio.faqs.push({
        id: `${slugify(q).slice(0, 28)}-${Date.now().toString(36)}`,
        question: q,
        answer: a,
      });
    });
    setNewFaqQuestion('');
    setNewFaqAnswer('');
    showToast('Pregunta agregada a la sección FAQ.');
  };

  const handleMoveFaq = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= draftFaqs.length) return;
    updateDraft((d) => {
      const list = d.studio.faqs || [];
      [list[idx], list[target]] = [list[target], list[idx]];
    });
  };

  const handleDeleteFaq = (idx) => {
    if (!window.confirm('¿Eliminar esta pregunta frecuente?')) return;
    updateDraft((d) => {
      if (Array.isArray(d.studio.faqs)) {
        d.studio.faqs.splice(idx, 1);
      }
    });
    showToast('Pregunta eliminada.');
  };

  /* ---------------- CREDENTIALS HELPER ---------------- */
  const handleUpdatePassword = async () => {
    if (newPassValue.trim().length < 6) {
      showToast('Usa una contraseña de al menos 6 caracteres.');
      return;
    }
    const entry = await setLocalPasswordOverride(newPassUser, newPassValue.trim());
    setGeneratedHash(entry.hash);
    setNewPassValue('');
    showToast(`Contraseña actualizada en este dispositivo para "${entry.username}".`);
  };

  const handleGenerateHashOnly = async () => {
    if (!newPassValue.trim()) return;
    const h = await hashCredential(newPassUser, newPassValue.trim());
    setGeneratedHash(h);
  };

  return (
    <div className="admin-workspace-backdrop" role="dialog" aria-modal="true" aria-label="Administrador WAMBRA Design Studio">
      <div className="admin-workspace">
        {/* Top Studio CMS Bar */}
        <header className="admin-topbar">
          <div className="admin-topbar-brand">
            <img
              src={resolveAssetUrl(draft.studio.logoCutout)}
              alt="WAMBRA"
              width="38"
              height="32"
            />
            <div>
              <span className="admin-topbar-kicker">WAMBRA STUDIO CMS</span>
              <strong className="admin-topbar-user">
                Sesión: {session?.displayName || session?.username}
              </strong>
            </div>
            {(dirty || hasLocalDraft) && (
              <span className="admin-status-pill is-draft">
                {dirty ? 'SIN GUARDAR' : 'BORRADOR LOCAL ACTIVO'}
              </span>
            )}
          </div>

          <div className="admin-topbar-actions">
            <button
              type="button"
              className={`admin-btn-save ${dirty ? 'is-highlighted' : ''}`}
              onClick={handleSaveChanges}
            >
              <Save size={15} />
              <span>GUARDAR CAMBIOS</span>
            </button>

            <button
              type="button"
              className="admin-btn-ghost"
              onClick={() => {
                if (dirty) handleSaveChanges();
                onClosePreview();
              }}
            >
              <Eye size={15} />
              <span>VER WEB</span>
            </button>

            <button
              type="button"
              className="admin-btn-ghost is-danger"
              onClick={onLogout}
              title="Cerrar sesión"
            >
              <LogOut size={15} />
              <span className="hide-sm">SALIR</span>
            </button>
          </div>
        </header>

        {/* Main Split Layout: Sidebar Tabs + Content Body */}
        <div className="admin-shell-body">
          <nav className="admin-sidebar" aria-label="Secciones del administrador">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`admin-nav-tab ${activeTab === tab.id ? 'is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                  {tab.id === 'projects' && (
                    <span className="admin-tab-count">{draft.projects.length}</span>
                  )}
                  {tab.id === 'categories' && (
                    <span className="admin-tab-count">{draft.categories.length}</span>
                  )}
                  {tab.id === 'faqs' && (
                    <span className="admin-tab-count">{draftFaqs.length}</span>
                  )}
                  {tab.id === 'sections' && (
                    <span className="admin-tab-count">
                      {activeSectionsCount}/{SECTION_DEFINITIONS.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="admin-content-area">
            {toast && (
              <div className="admin-toast" role="status">
                <Check size={15} />
                <span>{toast}</span>
              </div>
            )}

            {/* ================= TAB 1: PROYECTOS ================= */}
            {activeTab === 'projects' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Gestión de Proyectos</h2>
                    <p className="admin-sub">
                      Agrega nuevas obras, edita textos, categoriza, sube láminas o reordena el portafolio.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="wambra-btn-primary admin-btn-sm"
                    onClick={handleCreateProject}
                  >
                    <Plus size={16} />
                    <span>NUEVO PROYECTO</span>
                  </button>
                </div>

                <div className="admin-projects-layout">
                  {/* Left: List of projects */}
                  <div className="admin-project-list">
                    {draft.projects.map((proj, idx) => {
                      const isEditing = proj.id === editingProjectId;
                      return (
                        <div
                          key={proj.id}
                          className={`admin-project-row ${isEditing ? 'is-selected' : ''} ${
                            proj.published === false ? 'is-hidden-item' : ''
                          }`}
                        >
                          <button
                            type="button"
                            className="admin-project-select"
                            onClick={() => setEditingProjectId(proj.id)}
                          >
                            <img
                              src={resolveAssetUrl(proj.cover || proj.images?.[0]?.src)}
                              alt={proj.title}
                              className="admin-row-thumb"
                            />
                            <div className="admin-row-meta">
                              <span className="admin-row-code">
                                {proj.index} · {proj.categoryLabel}
                                {proj.published === false && ' · OCULTO'}
                              </span>
                              <strong className="admin-row-title">{proj.title}</strong>
                              <span className="admin-row-sub">
                                {proj.location} · {(proj.images || []).length} láminas
                              </span>
                            </div>
                          </button>

                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => handleMoveProject(idx, -1)}
                              disabled={idx === 0}
                              title="Subir orden"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => handleMoveProject(idx, 1)}
                              disabled={idx === draft.projects.length - 1}
                              title="Bajar orden"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() =>
                                updateDraft((d) => {
                                  const t = d.projects.find((x) => x.id === proj.id);
                                  if (t) t.published = t.published === false ? true : false;
                                })
                              }
                              title={proj.published === false ? 'Mostrar en la web' : 'Ocultar de la web'}
                            >
                              {proj.published === false ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() => handleDuplicateProject(proj)}
                              title="Duplicar proyecto"
                            >
                              <Copy size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn is-danger"
                              onClick={() => handleDeleteProject(proj.id)}
                              title="Eliminar proyecto"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right: Selected Project Editor */}
                  <div className="admin-project-editor">
                    {!editingProject ? (
                      <div className="admin-empty-editor">
                        <FolderKanban size={34} />
                        <h3>Selecciona un proyecto para editar</h3>
                        <p>
                          Haz clic en cualquier obra de la lista o crea una nueva con el botón{' '}
                          <strong>+ Nuevo Proyecto</strong>.
                        </p>
                      </div>
                    ) : (
                      <div className="admin-form-stack">
                        <div className="admin-editor-head">
                          <span className="wambra-d-badge">
                            EDITANDO OBRA {editingProject.index}
                          </span>
                          <label className="admin-toggle-label">
                            <input
                              type="checkbox"
                              checked={editingProject.published !== false}
                              onChange={(e) =>
                                updateEditingProject((p) => {
                                  p.published = e.target.checked;
                                })
                              }
                            />
                            <span>Visible en la página pública</span>
                          </label>
                        </div>

                        <div className="admin-grid-2">
                          <label className="admin-field">
                            <span className="admin-field-label">TÍTULO DE LA OBRA</span>
                            <input
                              type="text"
                              className="admin-input"
                              value={editingProject.title}
                              onChange={(e) =>
                                updateEditingProject((p) => {
                                  p.title = e.target.value;
                                })
                              }
                            />
                          </label>

                          <label className="admin-field">
                            <span className="admin-field-label">CATEGORÍA</span>
                            <select
                              className="admin-input"
                              value={editingProject.category}
                              onChange={(e) => {
                                const cat = draft.categories.find((c) => c.id === e.target.value);
                                updateEditingProject((p) => {
                                  p.category = e.target.value;
                                  p.categoryLabel = cat ? cat.fullTitle : e.target.value.toUpperCase();
                                });
                              }}
                            >
                              {draft.categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.code} · {cat.label} ({cat.fullTitle})
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="admin-field">
                            <span className="admin-field-label">UBICACIÓN</span>
                            <input
                              type="text"
                              className="admin-input"
                              value={editingProject.location}
                              onChange={(e) =>
                                updateEditingProject((p) => {
                                  p.location = e.target.value;
                                })
                              }
                            />
                          </label>

                          <label className="admin-field">
                            <span className="admin-field-label">TIPOLOGÍA</span>
                            <input
                              type="text"
                              className="admin-input"
                              value={editingProject.typology}
                              onChange={(e) =>
                                updateEditingProject((p) => {
                                  p.typology = e.target.value;
                                })
                              }
                            />
                          </label>
                        </div>

                        <label className="admin-field">
                          <span className="admin-field-label">DESCRIPCIÓN EDITORIAL</span>
                          <textarea
                            rows={4}
                            className="admin-input admin-textarea"
                            value={editingProject.description}
                            onChange={(e) =>
                              updateEditingProject((p) => {
                                p.description = e.target.value;
                              })
                            }
                          />
                        </label>

                        {/* Materials / Tags editor */}
                        <div className="admin-field">
                          <span className="admin-field-label">MATERIALIDAD &amp; ETIQUETAS</span>
                          <div className="admin-chips-editor">
                            {(editingProject.materials || []).map((mat, mIdx) => (
                              <span key={`${mat}-${mIdx}`} className="wambra-d-chip admin-edit-chip">
                                {mat}
                                <button
                                  type="button"
                                  aria-label={`Quitar ${mat}`}
                                  onClick={() =>
                                    updateEditingProject((p) => {
                                      p.materials.splice(mIdx, 1);
                                    })
                                  }
                                >
                                  <X size={12} />
                                </button>
                              </span>
                            ))}
                          </div>
                          <div className="admin-inline-add">
                            <input
                              type="text"
                              className="admin-input"
                              placeholder="Agregar material (ej. Mármol Travertino)..."
                              value={newMaterial}
                              onChange={(e) => setNewMaterial(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (!newMaterial.trim()) return;
                                  updateEditingProject((p) => {
                                    p.materials = [...(p.materials || []), newMaterial.trim()];
                                  });
                                  setNewMaterial('');
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="admin-btn-ghost"
                              onClick={() => {
                                if (!newMaterial.trim()) return;
                                updateEditingProject((p) => {
                                  p.materials = [...(p.materials || []), newMaterial.trim()];
                                });
                                setNewMaterial('');
                              }}
                            >
                              <Plus size={15} /> AGREGAR
                            </button>
                          </div>
                        </div>

                        {/* Gallery images manager */}
                        <div className="admin-field">
                          <div className="admin-gallery-head">
                            <span className="admin-field-label">
                              LÁMINAS &amp; RENDERS ({(editingProject.images || []).length})
                            </span>
                            <label className="admin-upload-btn">
                              <ImagePlus size={15} />
                              <span>{uploadingImg ? 'OPTIMIZANDO...' : 'SUBIR FOTOS DEL PC'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                hidden
                                disabled={uploadingImg}
                                onChange={(e) => {
                                  handleUploadProjectImages(e.target.files);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          <div className="admin-inline-add">
                            <input
                              type="url"
                              className="admin-input"
                              placeholder="O pegar URL de imagen externa (https://...)..."
                              value={newImageUrl}
                              onChange={(e) => setNewImageUrl(e.target.value)}
                            />
                            <button
                              type="button"
                              className="admin-btn-ghost"
                              onClick={handleAddImageByUrl}
                            >
                              <Plus size={15} /> URL
                            </button>
                          </div>

                          <div className="admin-images-grid">
                            {(editingProject.images || []).map((img, imgIdx) => {
                              const isCover = editingProject.cover === img.src;
                              return (
                                <div key={`${imgIdx}-${img.src.slice(0, 32)}`} className="admin-img-card">
                                  <div className="admin-img-preview-wrap">
                                    <img
                                      src={resolveAssetUrl(img.src)}
                                      alt={img.caption || `Vista ${imgIdx + 1}`}
                                      className="admin-img-preview"
                                    />
                                    {isCover && <span className="admin-cover-pill">PORTADA</span>}
                                  </div>

                                  <input
                                    type="text"
                                    className="admin-input admin-caption-input"
                                    value={img.caption || ''}
                                    placeholder="Pie de foto..."
                                    onChange={(e) =>
                                      updateEditingProject((p) => {
                                        p.images[imgIdx].caption = e.target.value;
                                      })
                                    }
                                  />

                                  <div className="admin-img-actions">
                                    <button
                                      type="button"
                                      className={`admin-mini-action ${isCover ? 'is-active' : ''}`}
                                      onClick={() =>
                                        updateEditingProject((p) => {
                                          p.cover = img.src;
                                        })
                                      }
                                      title="Usar como portada"
                                    >
                                      <Star size={12} /> {isCover ? 'Portada' : 'Hacer portada'}
                                    </button>
                                    <button
                                      type="button"
                                      className="admin-icon-btn is-danger"
                                      onClick={() =>
                                        updateEditingProject((p) => {
                                          const removed = p.images.splice(imgIdx, 1)[0];
                                          if (p.cover === removed?.src) {
                                            p.cover = p.images[0]?.src || '';
                                          }
                                        })
                                      }
                                      title="Quitar imagen"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 2: CATEGORÍAS ================= */}
            {activeTab === 'categories' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Categorías del Portafolio</h2>
                    <p className="admin-sub">
                      Controla los filtros y los capítulos de la galería espacial (Hogar, Comercial, Branding o nuevas áreas).
                    </p>
                  </div>
                </div>

                <div className="admin-cat-grid">
                  {draft.categories.map((cat, idx) => {
                    const count = draft.projects.filter((p) => p.category === cat.id).length;
                    return (
                      <div key={cat.id} className="admin-card-box">
                        <div className="admin-card-box-head">
                          <span className="wambra-d-badge">
                            CAPÍTULO {cat.code} · {count} OBRA{count === 1 ? '' : 'S'}
                          </span>
                          <button
                            type="button"
                            className="admin-icon-btn is-danger"
                            onClick={() => handleDeleteCategory(cat.id)}
                            title="Eliminar categoría"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="admin-grid-2">
                          <label className="admin-field">
                            <span className="admin-field-label">ETIQUETA CORTA</span>
                            <input
                              type="text"
                              className="admin-input"
                              value={cat.label}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.categories[idx].label = e.target.value.toUpperCase();
                                })
                              }
                            />
                          </label>
                          <label className="admin-field">
                            <span className="admin-field-label">TÍTULO DE CAPÍTULO</span>
                            <input
                              type="text"
                              className="admin-input"
                              value={cat.fullTitle}
                              onChange={(e) =>
                                updateDraft((d) => {
                                  d.categories[idx].fullTitle = e.target.value.toUpperCase();
                                })
                              }
                            />
                          </label>
                        </div>

                        <label className="admin-field">
                          <span className="admin-field-label">SUBTÍTULO DESCRIPTIVO</span>
                          <input
                            type="text"
                            className="admin-input"
                            value={cat.subtitle || ''}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.categories[idx].subtitle = e.target.value;
                              })
                            }
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>

                {/* Add new category box */}
                <div className="admin-card-box admin-add-cat-box">
                  <h3>+ Agregar Nueva Categoría</h3>
                  <div className="admin-grid-3">
                    <label className="admin-field">
                      <span className="admin-field-label">NOMBRE (EJ. PAISAJISMO)</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={newCatLabel}
                        onChange={(e) => setNewCatLabel(e.target.value)}
                        placeholder="PAISAJISMO"
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">SUBTÍTULO</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={newCatSubtitle}
                        onChange={(e) => setNewCatSubtitle(e.target.value)}
                        placeholder="Jardines, patios y arquitectura exterior"
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">COLOR ACENTO</span>
                      <input
                        type="color"
                        className="admin-color-input"
                        value={newCatAccent}
                        onChange={(e) => setNewCatAccent(e.target.value)}
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    className="wambra-btn-primary admin-btn-sm"
                    onClick={handleAddCategory}
                  >
                    <Plus size={15} /> CREAR CATEGORÍA
                  </button>
                </div>
              </div>
            )}

            {/* ================= TAB 3: ESTUDIO & EQUIPO ================= */}
            {activeTab === 'studio' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Información del Estudio &amp; Equipo</h2>
                    <p className="admin-sub">
                      Edita los textos de Portada, Introducción, Manifiesto, Nosotros, valores y miembros del equipo.
                    </p>
                  </div>
                </div>

                <div className="admin-card-box">
                  <h3>Identidad y Portada (Acto I)</h3>
                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span className="admin-field-label">NOMBRE DEL ESTUDIO</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.name}
                        onChange={(e) => updateDraft((d) => { d.studio.name = e.target.value; })}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">UBICACIÓN</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.location}
                        onChange={(e) => updateDraft((d) => { d.studio.location = e.target.value; })}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">COORDENADAS HUD</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.coordinates}
                        onChange={(e) => updateDraft((d) => { d.studio.coordinates = e.target.value; })}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">ALTITUD HUD</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.altitude}
                        onChange={(e) => updateDraft((d) => { d.studio.altitude = e.target.value; })}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">ANTETÍTULO PORTADA</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.heroEyebrow}
                        onChange={(e) => updateDraft((d) => { d.studio.heroEyebrow = e.target.value; })}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">LEMA PRINCIPAL (INGLÉS / FIRMA)</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.taglineEn}
                        onChange={(e) => updateDraft((d) => { d.studio.taglineEn = e.target.value; })}
                      />
                    </label>
                  </div>
                  <label className="admin-field">
                    <span className="admin-field-label">FRASE DE PORTADA</span>
                    <input
                      type="text"
                      className="admin-input"
                      value={draft.studio.heroSubtitle}
                      onChange={(e) => updateDraft((d) => { d.studio.heroSubtitle = e.target.value; })}
                    />
                  </label>
                </div>

                <div className="admin-card-box">
                  <h3>Introducción &amp; Pilares (Acto II)</h3>
                  <label className="admin-field">
                    <span className="admin-field-label">FRASE DESTACADA (MANIFIESTO)</span>
                    <textarea
                      rows={2}
                      className="admin-input admin-textarea"
                      value={draft.studio.introLead}
                      onChange={(e) => updateDraft((d) => { d.studio.introLead = e.target.value; })}
                    />
                  </label>
                  <label className="admin-field">
                    <span className="admin-field-label">PÁRRAFO DE INTRODUCCIÓN</span>
                    <textarea
                      rows={3}
                      className="admin-input admin-textarea"
                      value={draft.studio.introduction}
                      onChange={(e) => updateDraft((d) => { d.studio.introduction = e.target.value; })}
                    />
                  </label>

                  <div className="admin-grid-3">
                    {(draft.studio.introPillars || []).map((pil, idx) => (
                      <div key={idx} className="admin-mini-subbox">
                        <label className="admin-field">
                          <span className="admin-field-label">DATO {idx + 1}</span>
                          <input
                            type="text"
                            className="admin-input"
                            value={pil.num}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.studio.introPillars[idx].num = e.target.value;
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span className="admin-field-label">ETIQUETA</span>
                          <input
                            type="text"
                            className="admin-input"
                            value={pil.label}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.studio.introPillars[idx].label = e.target.value;
                              })
                            }
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="admin-card-box">
                  <h3>Nosotros &amp; Equipo Fundador (Acto III)</h3>
                  <label className="admin-field">
                    <span className="admin-field-label">TITULAR NOSOTROS</span>
                    <textarea
                      rows={2}
                      className="admin-input admin-textarea"
                      value={draft.studio.aboutLead}
                      onChange={(e) => updateDraft((d) => { d.studio.aboutLead = e.target.value; })}
                    />
                  </label>
                  <label className="admin-field">
                    <span className="admin-field-label">TEXTO NOSOTROS</span>
                    <textarea
                      rows={3}
                      className="admin-input admin-textarea"
                      value={draft.studio.about}
                      onChange={(e) => updateDraft((d) => { d.studio.about = e.target.value; })}
                    />
                  </label>

                  {/* Collage image upload */}
                  <div className="admin-collage-row">
                    <img
                      src={resolveAssetUrl(draft.studio.foundersDuoImage)}
                      alt="Collage equipo"
                      className="admin-collage-preview"
                    />
                    <div>
                      <span className="admin-field-label">FOTO / COLLAGE DEL EQUIPO</span>
                      <p className="admin-hint-sm">Puedes subir una nueva fotografía grupal o collage.</p>
                      <label className="admin-upload-btn">
                        <Upload size={14} />
                        <span>CAMBIAR FOTO DE EQUIPO</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            handleUploadCollage(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Team members */}
                  <div className="admin-gallery-head" style={{ marginTop: '1.2rem' }}>
                    <span className="admin-field-label">INTEGRANTES DEL EQUIPO</span>
                    <button
                      type="button"
                      className="admin-btn-ghost"
                      onClick={() =>
                        updateDraft((d) => {
                          d.studio.founders.push({
                            id: `member-${Date.now().toString(36)}`,
                            name: 'Nuevo Integrante',
                            role: 'Arquitecto / Diseñador',
                            focus: 'Especialidad en el estudio',
                            image: '',
                          });
                        })
                      }
                    >
                      <Plus size={14} /> AGREGAR INTEGRANTE
                    </button>
                  </div>

                  <div className="admin-grid-2">
                    {(draft.studio.founders || []).map((f, idx) => (
                      <div key={f.id || idx} className="admin-mini-subbox">
                        <div className="admin-card-box-head">
                          <span className="admin-field-label">MIEMBRO 0{idx + 1}</span>
                          {draft.studio.founders.length > 1 && (
                            <button
                              type="button"
                              className="admin-icon-btn is-danger"
                              onClick={() =>
                                updateDraft((d) => {
                                  d.studio.founders.splice(idx, 1);
                                })
                              }
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Nombre completo"
                          value={f.name}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.studio.founders[idx].name = e.target.value;
                            })
                          }
                        />
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Cargo / Rol"
                          value={f.role}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.studio.founders[idx].role = e.target.value;
                            })
                          }
                        />
                        <input
                          type="text"
                          className="admin-input"
                          placeholder="Enfoque / Especialidad"
                          value={f.focus}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.studio.founders[idx].focus = e.target.value;
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 4: LABORATORIO 3D ================= */}
            {activeTab === 'lab' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Servicios &amp; Laboratorio 3D</h2>
                    <p className="admin-sub">
                      Personaliza los servicios que aparecen junto a la Maqueta 3D interactiva y elige qué maqueta muestra cada uno.
                    </p>
                  </div>
                </div>

                <div className="admin-card-box">
                  <label className="admin-field">
                    <span className="admin-field-label">TEXTO INTRODUCTORIO DEL LABORATORIO</span>
                    <textarea
                      rows={2}
                      className="admin-input admin-textarea"
                      value={draft.studio.labIntro}
                      onChange={(e) => updateDraft((d) => { d.studio.labIntro = e.target.value; })}
                    />
                  </label>
                </div>

                <div className="admin-cat-grid">
                  {draft.labDisciplines.map((disc, idx) => (
                    <div key={disc.id} className="admin-card-box">
                      <span className="wambra-d-badge">ESPECIALIDAD {disc.number}</span>
                      <div className="admin-grid-2">
                        <label className="admin-field">
                          <span className="admin-field-label">TÍTULO</span>
                          <input
                            type="text"
                            className="admin-input"
                            value={disc.title}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.labDisciplines[idx].title = e.target.value;
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span className="admin-field-label">MAQUETA 3D ASOCIADA</span>
                          <select
                            className="admin-input"
                            value={disc.maquetaModel || disc.id}
                            onChange={(e) => {
                              const picked = MAQUETA_MODELS.find((m) => m.id === e.target.value);
                              updateDraft((d) => {
                                d.labDisciplines[idx].maquetaModel = e.target.value;
                                if (picked) d.labDisciplines[idx].formation = picked.formation;
                              });
                            }}
                          >
                            {MAQUETA_MODELS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label className="admin-field">
                        <span className="admin-field-label">DESCRIPCIÓN</span>
                        <textarea
                          rows={2}
                          className="admin-input admin-textarea"
                          value={disc.summary}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.labDisciplines[idx].summary = e.target.value;
                            })
                          }
                        />
                      </label>
                      <label className="admin-field">
                        <span className="admin-field-label">ENTREGABLES (SEPARADOS POR COMA)</span>
                        <input
                          type="text"
                          className="admin-input"
                          value={(disc.deliverables || []).join(', ')}
                          onChange={(e) =>
                            updateDraft((d) => {
                              d.labDisciplines[idx].deliverables = e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);
                            })
                          }
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= TAB: PREGUNTAS FRECUENTES (FAQ / AEO) ================= */}
            {activeTab === 'faqs' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Preguntas Frecuentes (FAQ &amp; AEO)</h2>
                    <p className="admin-sub">
                      Edita, reordena o agrega preguntas en la parte inferior de la página. Al publicar, también se actualizan en Google (<code>FAQPage</code>) y buscadores con IA (<code>llms-full.txt</code>).
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`admin-section-switch ${draftSections.faq !== false ? 'is-on' : 'is-off'}`}
                    onClick={() => handleToggleSection('faq')}
                  >
                    {draftSections.faq !== false ? <Eye size={14} /> : <EyeOff size={14} />}
                    <span>{draftSections.faq !== false ? 'BLOQUE ACTIVO EN LA WEB' : 'BLOQUE OCULTO'}</span>
                  </button>
                </div>

                {/* Add New FAQ Card */}
                <div className="admin-card-box">
                  <h3 className="admin-card-title-sm">Agregar Nueva Pregunta</h3>
                  <div className="admin-stack-sm">
                    <label className="admin-field">
                      <span className="admin-field-label">PREGUNTA</span>
                      <input
                        type="text"
                        className="admin-input"
                        placeholder="Ej. ¿Cuánto tiempo toma diseñar una cocina o remodelación?"
                        value={newFaqQuestion}
                        onChange={(e) => setNewFaqQuestion(e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">RESPUESTA DIRECTA (IDEAL 35–65 PALABRAS)</span>
                      <textarea
                        rows={3}
                        className="admin-input admin-textarea"
                        placeholder="Respuesta clara y directa para tus clientes y motores de búsqueda..."
                        value={newFaqAnswer}
                        onChange={(e) => setNewFaqAnswer(e.target.value)}
                      />
                    </label>
                    <div>
                      <button
                        type="button"
                        className="wambra-btn-primary admin-btn-sm"
                        onClick={handleAddFaq}
                      >
                        <Plus size={15} />
                        <span>AGREGAR PREGUNTA</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Existing FAQs Editable List */}
                <div className="admin-stack">
                  {draftFaqs.length === 0 && (
                    <div className="admin-card-box">
                      <p className="admin-hint-sm">
                        Aún no hay preguntas frecuentes. Agrega la primera arriba.
                      </p>
                    </div>
                  )}
                  {draftFaqs.map((faq, idx) => (
                    <div key={faq.id || idx} className="admin-card-box">
                      <div className="admin-card-box-head">
                        <span className="wambra-d-badge">
                          PREGUNTA {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Subir pregunta"
                            disabled={idx === 0}
                            onClick={() => handleMoveFaq(idx, -1)}
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Bajar pregunta"
                            disabled={idx === draftFaqs.length - 1}
                            onClick={() => handleMoveFaq(idx, 1)}
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn is-danger"
                            title="Eliminar pregunta"
                            onClick={() => handleDeleteFaq(idx)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="admin-stack-sm">
                        <label className="admin-field">
                          <span className="admin-field-label">PREGUNTA</span>
                          <input
                            type="text"
                            className="admin-input"
                            value={faq.question}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.studio.faqs[idx].question = e.target.value;
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span className="admin-field-label">RESPUESTA</span>
                          <textarea
                            rows={3}
                            className="admin-input admin-textarea"
                            value={faq.answer}
                            onChange={(e) =>
                              updateDraft((d) => {
                                d.studio.faqs[idx].answer = e.target.value;
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= TAB: SECCIONES WEB (ACTIVAR / DESACTIVAR) ================= */}
            {activeTab === 'sections' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Visibilidad de Secciones</h2>
                    <p className="admin-sub">
                      Activa o desactiva cualquier sección de la web sin perder su contenido. El menú superior y la navegación se ajustan solos.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="admin-btn-ghost"
                    onClick={handleEnableAllSections}
                  >
                    <Eye size={15} />
                    <span>ACTIVAR TODAS</span>
                  </button>
                </div>

                <div className="admin-sections-grid">
                  {/* Fixed Hero card */}
                  <div className="admin-section-toggle-card is-fixed">
                    <div className="admin-section-toggle-meta">
                      <span className="wambra-d-badge">I · BASE</span>
                      <h3>Portada Escultórica &amp; Escena 3D</h3>
                      <p>
                        Inicio principal con logo 3D, bloques interactivos y pie de página con acceso al administrador (siempre visible).
                      </p>
                    </div>
                    <span className="admin-section-fixed-pill">SIEMPRE ACTIVA</span>
                  </div>

                  {SECTION_DEFINITIONS.map((sec) => {
                    const isEnabled = draftSections[sec.key] !== false;
                    return (
                      <div
                        key={sec.key}
                        className={`admin-section-toggle-card ${isEnabled ? 'is-enabled' : 'is-disabled'}`}
                      >
                        <div className="admin-section-toggle-meta">
                          <span className="wambra-d-badge">{sec.code}</span>
                          <h3>{sec.title}</h3>
                          <p>{sec.description}</p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEnabled}
                          className={`admin-section-switch ${isEnabled ? 'is-on' : 'is-off'}`}
                          onClick={() => handleToggleSection(sec.key)}
                        >
                          {isEnabled ? <Eye size={15} /> : <EyeOff size={15} />}
                          <span>{isEnabled ? 'ACTIVA' : 'DESACTIVADA'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ================= TAB: CONTACTO & REDES ================= */}
            {activeTab === 'contact' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Contacto &amp; Enlaces Oficiales</h2>
                    <p className="admin-sub">
                      Actualiza WhatsApp, correo electrónico, Instagram, Behance y Linktree en toda la web al instante.
                    </p>
                  </div>
                </div>

                <div className="admin-card-box">
                  <label className="admin-field">
                    <span className="admin-field-label">MENSAJE DE INVITACIÓN (ACTO VI)</span>
                    <textarea
                      rows={2}
                      className="admin-input admin-textarea"
                      value={draft.studio.contactLead}
                      onChange={(e) => updateDraft((d) => { d.studio.contactLead = e.target.value; })}
                    />
                  </label>

                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span className="admin-field-label">TELÉFONO VISIBLE</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.contact.phone}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.phone = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">ENLACE WHATSAPP</span>
                      <input
                        type="url"
                        className="admin-input"
                        value={draft.studio.contact.whatsappUrl}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.whatsappUrl = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">CORREO ELECTRÓNICO</span>
                      <input
                        type="email"
                        className="admin-input"
                        value={draft.studio.contact.email}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.email = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">USUARIO INSTAGRAM</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={draft.studio.contact.instagramHandle}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.instagramHandle = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">URL INSTAGRAM</span>
                      <input
                        type="url"
                        className="admin-input"
                        value={draft.studio.contact.instagramUrl}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.instagramUrl = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">URL PORTAFOLIO BEHANCE</span>
                      <input
                        type="url"
                        className="admin-input"
                        value={draft.studio.contact.behancePortfolioUrl}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.behancePortfolioUrl = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">URL LINKTREE</span>
                      <input
                        type="url"
                        className="admin-input"
                        value={draft.studio.contact.linktreeUrl}
                        onChange={(e) =>
                          updateDraft((d) => {
                            d.studio.contact.linktreeUrl = e.target.value;
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 6: PUBLICAR & ACCESO ================= */}
            {activeTab === 'publish' && (
              <div className="admin-section">
                <div className="admin-section-head">
                  <div>
                    <h2 className="admin-h2">Publicación Global &amp; Acceso</h2>
                    <p className="admin-sub">
                      Publica tus cambios para todos los visitantes en GitHub Pages o gestiona respaldos y contraseñas.
                    </p>
                  </div>
                </div>

                {/* Real GitHub Pages Live Publisher */}
                <div className="admin-card-box admin-publish-card">
                  <div className="admin-card-box-head">
                    <h3>
                      <Rocket size={18} style={{ verticalAlign: '-3px', marginRight: 8 }} />
                      Publicar en Vivo (GitHub Pages)
                    </h3>
                    <span className="wambra-d-badge">SIN SERVIDOR · GRATIS</span>
                  </div>
                  <p className="admin-hint-sm">
                    Al conectar un <strong>Fine-Grained Token de GitHub</strong> (permiso{' '}
                    <code>Contents: Read &amp; Write</code> solo para este repositorio), este botón sube
                    tus nuevas fotos y actualiza <code>public/data/content.json</code> automáticamente en
                    todo el mundo. El token se guarda únicamente en este navegador.
                  </p>

                  <div className="admin-grid-3">
                    <label className="admin-field">
                      <span className="admin-field-label">PROPIETARIO GITHUB</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={ghConfig.owner}
                        onChange={(e) => setGhConfig((c) => ({ ...c, owner: e.target.value }))}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">REPOSITORIO</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={ghConfig.repo}
                        onChange={(e) => setGhConfig((c) => ({ ...c, repo: e.target.value }))}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">RAMA</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={ghConfig.branch}
                        onChange={(e) => setGhConfig((c) => ({ ...c, branch: e.target.value }))}
                      />
                    </label>
                  </div>

                  <label className="admin-field">
                    <span className="admin-field-label">GITHUB FINE-GRAINED TOKEN</span>
                    <input
                      type="password"
                      className="admin-input"
                      placeholder="github_pat_..."
                      value={ghConfig.token}
                      onChange={(e) => setGhConfig((c) => ({ ...c, token: e.target.value }))}
                    />
                  </label>

                  {publishStatus && <div className="admin-success-banner">{publishStatus}</div>}
                  {publishError && <div className="admin-error-banner">{publishError}</div>}

                  <button
                    type="button"
                    disabled={publishing}
                    className="wambra-btn-primary admin-btn-sm"
                    onClick={handlePublishLive}
                  >
                    <Rocket size={16} />
                    <span>{publishing ? 'PUBLICANDO EN GITHUB...' : 'PUBLICAR CAMBIOS EN LA WEB OFICIAL'}</span>
                  </button>
                </div>

                {/* Backup / Export / Reset */}
                <div className="admin-card-box">
                  <h3>Respaldo Manual &amp; Restauración</h3>
                  <p className="admin-hint-sm">
                    También puedes descargar el archivo <code>content.json</code> para respaldo o
                    reemplazarlo directamente en <code>public/data/content.json</code> del repositorio.
                  </p>
                  <div className="admin-inline-actions">
                    <button type="button" className="admin-btn-ghost" onClick={handleExportJson}>
                      <Download size={15} /> DESCARGAR content.json
                    </button>
                    <button
                      type="button"
                      className="admin-btn-ghost"
                      onClick={() => importInputRef.current?.click()}
                    >
                      <Upload size={15} /> IMPORTAR JSON
                    </button>
                    <input
                      ref={importInputRef}
                      type="file"
                      accept="application/json"
                      hidden
                      onChange={(e) => {
                        handleImportJson(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      className="admin-btn-ghost is-danger"
                      onClick={() => {
                        if (window.confirm('¿Descartar borrador local y volver a los datos publicados?')) {
                          onResetDefaults();
                          showToast('Contenido restaurado a los datos publicados.');
                        }
                      }}
                    >
                      <RotateCcw size={15} /> DESCARTAR BORRADOR LOCAL
                    </button>
                  </div>
                </div>

                {/* Credentials Management */}
                <div className="admin-card-box">
                  <h3>
                    <KeyRound size={17} style={{ verticalAlign: '-3px', marginRight: 8 }} />
                    Credenciales de Acceso del Estudio
                  </h3>
                  <p className="admin-hint-sm">
                    Actualiza la contraseña en este dispositivo o genera un nuevo hash SHA-256 para
                    actualizar permanentemente <code>src/utils/adminAuth.js</code>.
                  </p>
                  <div className="admin-grid-2">
                    <label className="admin-field">
                      <span className="admin-field-label">USUARIO</span>
                      <input
                        type="text"
                        className="admin-input"
                        value={newPassUser}
                        onChange={(e) => setNewPassUser(e.target.value)}
                      />
                    </label>
                    <label className="admin-field">
                      <span className="admin-field-label">NUEVA CONTRASEÑA</span>
                      <input
                        type="password"
                        className="admin-input"
                        placeholder="Mínimo 6 caracteres"
                        value={newPassValue}
                        onChange={(e) => setNewPassValue(e.target.value)}
                      />
                    </label>
                  </div>
                  <div className="admin-inline-actions">
                    <button type="button" className="admin-btn-ghost" onClick={handleUpdatePassword}>
                      <KeyRound size={14} /> GUARDAR EN ESTE DISPOSITIVO
                    </button>
                    <button type="button" className="admin-btn-ghost" onClick={handleGenerateHashOnly}>
                      GENERAR HASH SHA-256
                    </button>
                  </div>
                  {generatedHash && (
                    <div className="admin-hash-box">
                      <span>Hash SHA-256 para &ldquo;{newPassUser}&rdquo;:</span>
                      <code>{generatedHash}</code>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
