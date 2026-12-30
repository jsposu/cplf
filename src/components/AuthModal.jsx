import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Github, X } from 'lucide-react';
import { TuxLogo } from './TuxLogo.jsx';
import { apiSignInGitHubHandle } from '../utils/api.js';

export function AuthModal({ t, oauthConfigured, onAuthenticated, onClose }) {
  const [handle, setHandle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleQuickLogin = async (e) => {
    e.preventDefault();
    const clean = handle.trim().replace(/^@/, '');
    if (!clean) {
      setError(t.auth.emptyHandle);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const user = await apiSignInGitHubHandle(clean);
      onAuthenticated(user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.auth.title}
    >
      <motion.div
        className="modal-panel"
        style={{ width: 'min(440px, 100%)' }}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TuxLogo size={30} />
              {t.auth.title}
            </h2>
            <p className="panel-sub" style={{ marginTop: 4 }}>{t.auth.sub}</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={18} />
          </button>
        </div>

        {oauthConfigured && (
          <a href="/api/auth/github" className="btn-pill primary" style={{ width: '100%' }}>
            <Github size={16} />
            {t.auth.oauthBtn}
          </a>
        )}

        <form onSubmit={handleQuickLogin} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-soft)' }}>
            {oauthConfigured ? t.auth.orHandle : t.auth.handleLabel}
          </label>
          <input
            type="text"
            className="field-input"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="ej. octocat"
            autoFocus={!oauthConfigured}
          />
          {!oauthConfigured && (
            <p style={{ margin: 0, fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.45 }}>
              {t.auth.handleNote}
            </p>
          )}
          {error && <div className="error-banner" style={{ margin: 0, fontSize: 12.5 }}>{error}</div>}
          <button type="submit" className="btn-pill primary" disabled={loading}>
            <Github size={15} />
            {loading ? t.auth.signingIn : t.auth.handleBtn}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
