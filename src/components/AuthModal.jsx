import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Github, X } from 'lucide-react';
import { TuxLogo } from './TuxLogo.jsx';
import { apiSignInWithGitHub } from '../utils/api.js';

export function AuthModal({ t, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleOAuthLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await apiSignInWithGitHub();
    } catch (err) {
      setError(err.message || 'No se pudo iniciar GitHub OAuth.');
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
        style={{ width: 'min(430px, 100%)' }}
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <TuxLogo size={30} />
              {t.auth.title}
            </h2>
            <p className="panel-sub" style={{ marginTop: 6 }}>{t.auth.sub}</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-soft)', lineHeight: 1.5 }}>
          {t.auth.realNote}
        </p>

        {error && (
          <div className="error-banner" style={{ margin: 0, fontSize: 12.5 }}>
            {error}
          </div>
        )}

        <button
          type="button"
          className="btn-pill primary"
          style={{ width: '100%', padding: '12px 18px', fontSize: 14 }}
          onClick={handleOAuthLogin}
          disabled={loading}
        >
          <Github size={17} />
          {loading ? t.auth.signingIn : t.auth.oauthBtn}
        </button>
      </motion.div>
    </motion.div>
  );
}
