import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing, CheckCircle2, Radio, X } from 'lucide-react';

function LiveToastCard({ toast, t, onOpen, onDismiss }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const sev = toast.severity || 'info';
  const hasStackHit = (toast.matchedInterests || []).length > 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 42, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 42, scale: 0.95 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={`live-toast sev-${sev}`}
      role="status"
      aria-live="polite"
      onClick={() => onOpen(toast)}
    >
      <div className="live-toast-top">
        <div className="live-toast-badges">
          {toast.isTest ? (
            <span className="live-toast-badge live">
              <Radio size={10} />
              {t.liveNotif.testBadge}
            </span>
          ) : hasStackHit ? (
            <span className="live-toast-badge stack">
              <BellRing size={10} />
              {t.liveNotif.stackBadge}
            </span>
          ) : (
            <span className="live-toast-badge live">
              <Radio size={10} />
              {t.liveNotif.liveBadge}
            </span>
          )}
          <span className={`sev-pill ${sev}`} style={{ fontSize: 9.5 }}>
            {t.news.severity[sev] || sev}
          </span>
          {toast.hasSolution && (
            <span className="solution-pill" style={{ fontSize: 9.5 }}>
              <CheckCircle2 size={10} />
              {t.news.patchAvailable}
            </span>
          )}
        </div>
        <button
          type="button"
          className="live-toast-close"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(toast.id);
          }}
          aria-label={t.actions.close}
        >
          <X size={13} />
        </button>
      </div>

      <strong className="live-toast-title">{toast.title}</strong>
      {toast.body && <p className="live-toast-body">{toast.body}</p>}
      {hasStackHit && (
        <div className="live-toast-chips">
          {toast.matchedInterests.slice(0, 3).map((m) => (
            <span key={m} className="affected-pill" style={{ fontSize: 10 }}>
              {m}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export function LiveToastStack({ toasts = [], t, onOpen, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="live-toast-stack" aria-label={t.liveNotif.liveBadge}>
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <LiveToastCard
            key={toast.id}
            toast={toast}
            t={t}
            onOpen={onOpen}
            onDismiss={onDismiss}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
