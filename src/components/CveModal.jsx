import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert, Skull, X } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';
import { apiGetCve } from '../utils/api.js';

export function CveModal({ t, lang, cveId, kevRecent = [], onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!cveId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);
    apiGetCve(cveId, kevRecent)
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cveId]);

  if (!cveId) return null;

  const verdictMeta = data ? t.cveModal.verdicts[data.verdict] || t.cveModal.verdicts.monitor : null;
  const VerdictIcon =
    data?.verdict === 'patch_now'
      ? ShieldAlert
      : data?.verdict === 'high'
        ? AlertTriangle
        : CheckCircle2;

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={cveId}
    >
      <motion.div
        className="modal-panel"
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="badge ciac mono" style={{ marginBottom: 6 }}>CVE Inspector</span>
            <h2 className="modal-title mono">{cveId}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={18} />
          </button>
        </div>

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ color: 'var(--muted)', margin: 0 }}>{t.cveModal.loading}</p>
            <div className="skeleton" style={{ height: 60 }} />
            <div className="skeleton" style={{ height: 84 }} />
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        {data && (
          <>
            <div className={`verdict-box ${data.verdict}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <VerdictIcon
                  size={20}
                  style={{
                    color:
                      data.verdict === 'patch_now'
                        ? 'var(--danger)'
                        : data.verdict === 'high'
                          ? 'var(--warn)'
                          : 'var(--ok)',
                  }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{verdictMeta.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-soft)' }}>{verdictMeta.sub}</div>
                </div>
              </div>
              {data.kev?.ransomwareKnown && (
                <span className="badge alerta">
                  <Skull size={12} />
                  {t.vulns.ransomBadge}
                </span>
              )}
            </div>

            {data.solution && (
              <div className="solution-callout">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <CheckCircle2 size={15} style={{ color: 'var(--ok)' }} />
                  <strong>{t.cveModal.solution}</strong>
                </div>
                {data.solution}
              </div>
            )}

            {data.affected?.length > 0 && (
              <div className="news-chips">
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)' }}>
                  {t.cveModal.affected}:
                </span>
                {data.affected.map((prod) => (
                  <span key={prod} className="affected-pill">{prod}</span>
                ))}
              </div>
            )}

            <div className="score-duo">
              <div className="score-box">
                <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>{t.cveModal.cvss}</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <strong className="tabular" style={{ fontSize: 24 }}>
                    {data.cvssScore !== null ? Number(data.cvssScore).toFixed(1) : '—'}
                  </strong>
                  {data.cvssSeverity && <span className="badge neutral">{data.cvssSeverity}</span>}
                </div>
                <div className="rank-bar-track">
                  <div
                    className="rank-bar-fill"
                    style={{
                      width: `${data.cvssScore ? Math.min(100, Math.round((data.cvssScore / 10) * 100)) : 0}%`,
                      background: data.cvssScore >= 9 ? 'var(--danger)' : data.cvssScore >= 7 ? 'var(--warn)' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>

              <div className="score-box">
                <span style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600 }}>{t.cveModal.epss}</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <strong className="tabular" style={{ fontSize: 24 }}>
                    {data.epss !== null ? `${(data.epss * 100).toFixed(1)}%` : '—'}
                  </strong>
                  {data.epssPercentile !== null && (
                    <span className="mono" style={{ fontSize: 11, color: 'var(--muted)' }}>
                      P{Math.round(data.epssPercentile * 100)}
                    </span>
                  )}
                </div>
                <div className="rank-bar-track">
                  <div
                    className="rank-bar-fill"
                    style={{
                      width: `${data.epss !== null ? Math.min(100, Math.round(data.epss * 100)) : 0}%`,
                      background: 'linear-gradient(90deg, var(--warn), var(--danger))',
                    }}
                  />
                </div>
              </div>
            </div>

            {data.kev && (
              <div className="insight-callout">
                {data.kev.vendor} {data.kev.product} · {t.vulns.addedLabel}:{' '}
                {formatShortDate(data.kev.dateAdded, lang)} · {t.vulns.dueLabel}:{' '}
                {formatShortDate(data.kev.dueDate, lang)}
              </div>
            )}

            <div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--muted)', marginBottom: 4 }}>
                {t.cveModal.description}
              </div>
              <p className="modal-body-text" style={{ margin: 0 }}>{data.description || t.cveModal.noDesc}</p>
            </div>

            <div className="modal-actions">
              <a href={data.nvdUrl} target="_blank" rel="noopener noreferrer" className="btn-pill primary">
                <ExternalLink size={14} />
                {t.cveModal.openNvd}
              </a>
              <a href={data.ciacUrl} target="_blank" rel="noopener noreferrer" className="btn-pill">
                <ExternalLink size={14} />
                {t.cveModal.openCiac}
              </a>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
