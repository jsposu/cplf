import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Search, X } from 'lucide-react';

export function SearchModal({
  t,
  news,
  techNews,
  podcasts,
  vulnerabilities,
  onSelectArticle,
  onSelectCve,
  onClose,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const trimmed = query.trim();
  const cveMatch = trimmed.match(/^CVE-\d{4}-\d{4,7}$/i);

  const results = useMemo(() => {
    const q = trimmed.toLowerCase();
    if (!q) return { news: [], tech: [], podcasts: [], vulns: [] };

    const newsHits = (news || [])
      .filter((i) =>
        `${i.shortTitle} ${i.title} ${i.sourceName} ${(i.affected || []).join(' ')} ${(i.cves || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 4);

    const techHits = (techNews || [])
      .filter((i) => `${i.shortTitle} ${i.title} ${i.category} ${i.sourceName}`.toLowerCase().includes(q))
      .slice(0, 4);

    const podHits = (podcasts || [])
      .filter((p) =>
        `${p.showName} ${p.title} ${(p.highlights || []).join(' ')}`.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const vulnHits = (vulnerabilities?.kevRecent || [])
      .filter((v) => `${v.cveId} ${v.vendor} ${v.product} ${v.name}`.toLowerCase().includes(q))
      .slice(0, 4);

    return { news: newsHits, tech: techHits, podcasts: podHits, vulns: vulnHits };
  }, [trimmed, news, techNews, podcasts, vulnerabilities]);

  const totalHits =
    results.news.length +
    results.tech.length +
    results.podcasts.length +
    results.vulns.length +
    (cveMatch ? 1 : 0);

  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.actions.search}
    >
      <motion.div
        className="modal-panel"
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Search size={18} style={{ color: 'var(--muted)', flexShrink: 0 }} />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            style={{ flex: 1, background: 'transparent', border: 0, outline: 'none', fontSize: 16 }}
          />
          <button type="button" className="modal-close" onClick={onClose} aria-label={t.actions.close}>
            <X size={17} />
          </button>
        </div>

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!trimmed && <p style={{ color: 'var(--muted)', margin: 0, fontSize: 13.5 }}>{t.search.empty}</p>}

          {trimmed && cveMatch && (
            <button
              type="button"
              className="search-item"
              onClick={() => {
                onClose();
                onSelectCve(cveMatch[0].toUpperCase());
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong className="mono" style={{ color: 'var(--accent-text)' }}>
                  {t.search.cveJump(cveMatch[0].toUpperCase())}
                </strong>
                <ArrowUpRight size={15} />
              </div>
            </button>
          )}

          {results.news.length > 0 && (
            <div className="search-results-group">
              <div className="search-group-label">{t.search.groups.news}</div>
              {results.news.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="search-item"
                  onClick={() => {
                    onClose();
                    onSelectArticle(item);
                  }}
                >
                  <strong style={{ fontSize: 13.5 }}>{item.shortTitle || item.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>{item.shortDesc || item.sourceName}</span>
                </button>
              ))}
            </div>
          )}

          {results.tech.length > 0 && (
            <div className="search-results-group">
              <div className="search-group-label">{t.search.groups.tech}</div>
              {results.tech.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="search-item"
                  onClick={() => {
                    onClose();
                    onSelectArticle(item);
                  }}
                >
                  <strong style={{ fontSize: 13.5 }}>{item.shortTitle || item.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>{item.sourceName} · {item.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.podcasts.length > 0 && (
            <div className="search-results-group">
              <div className="search-group-label">{t.search.groups.podcasts}</div>
              {results.podcasts.map((p) => (
                <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="search-item">
                  <strong style={{ fontSize: 13.5 }}>{p.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--muted)' }}>{p.showName} · {p.duration || ''}</span>
                </a>
              ))}
            </div>
          )}

          {results.vulns.length > 0 && (
            <div className="search-results-group">
              <div className="search-group-label">{t.search.groups.vulns}</div>
              {results.vulns.map((v) => (
                <button
                  key={v.cveId}
                  type="button"
                  className="search-item"
                  onClick={() => {
                    onClose();
                    onSelectCve(v.cveId);
                  }}
                >
                  <strong className="mono" style={{ color: 'var(--accent-text)', fontSize: 13 }}>{v.cveId}</strong>
                  <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>{v.vendor} {v.product}</span>
                </button>
              ))}
            </div>
          )}

          {trimmed && totalHits === 0 && (
            <p style={{ color: 'var(--muted)', margin: 0, fontSize: 13.5 }}>{t.search.noResults}</p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
