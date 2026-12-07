import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
import { resolveAssetUrl } from '../data/wambraData';
import { verifyAdminLogin } from '../utils/adminAuth';

export default function AdminLoginModal({ open, logoCutout, onClose, onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const userInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setPassword('');
    const t = setTimeout(() => userInputRef.current?.focus(), 60);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await verifyAdminLogin(username, password);
      if (res.ok) {
        onSuccess(res.session);
      } else {
        setError(res.error || 'No se pudo iniciar sesión.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="admin-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-login-card wambra-arch-panel">
        <button
          type="button"
          className="admin-login-close"
          onClick={onClose}
          aria-label="Volver al sitio"
          data-cursor="CERRAR"
        >
          <X size={18} />
        </button>

        <div className="admin-login-brand">
          <img
            src={resolveAssetUrl(logoCutout)}
            alt="WAMBRA"
            width="92"
            height="78"
            className="admin-login-logo"
          />
          <span className="wambra-d-badge">
            <ShieldCheck size={13} style={{ marginRight: 6 }} />
            ACCESO PRIVADO · ESTUDIO
          </span>
        </div>

        <h2 id="admin-login-title" className="admin-login-title">
          Panel Administrador
        </h2>
        <p className="admin-login-desc">
          Ingresa con las credenciales asignadas a <strong>WAMBRA Design Studio</strong> para
          gestionar proyectos, categorías e información de la página.
        </p>

        <form className="admin-login-form" onSubmit={handleSubmit} noValidate>
          <label className="admin-field">
            <span className="admin-field-label">USUARIO</span>
            <input
              ref={userInputRef}
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ej. wambra"
              required
              className="admin-input"
            />
          </label>

          <label className="admin-field">
            <span className="admin-field-label">CONTRASEÑA</span>
            <div className="admin-pass-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="admin-input"
              />
              <button
                type="button"
                className="admin-pass-toggle"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <div className="admin-error-banner" role="alert">
              <Lock size={14} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="wambra-btn-primary admin-login-submit"
            data-cursor="ENTRAR"
          >
            <LogIn size={17} />
            <span>{submitting ? 'VERIFICANDO...' : 'INGRESAR AL PANEL'}</span>
          </button>
        </form>

        <p className="admin-login-footnote">
          Sin registro público. Si olvidaste tus credenciales, solicítalas al administrador técnico.
        </p>
      </div>
    </div>
  );
}
