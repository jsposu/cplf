import React, { useMemo, useState } from 'react';
import { Cpu, ExternalLink } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';

const CAT_KEYS = ['all', 'linux', 'hardware', 'os', 'markets', 'general'];

function TechThumb({ src, category, label }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <div className="tech-thumb">
      <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      <div className="tech-thumb-scrim" />
      <span className={`cat-pill ${category}`}>{label}</span>
    </div>
  );
}

export function TechNewsSection({ t, lang, techNews = [], onSelectArticle }) {
  const [cat, setCat] = useState('all');
  const [visible, setVisible] = useState(6);

  const filtered = useMemo(() => {
    if (cat === 'all') return techNews;
    return techNews.filter((item) => item.category === cat);
  }, [techNews, cat]);

  const shown = filtered.slice(0, visible);

  return (
    <section id="tech" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h2 className="band-title">
              <Cpu size={18} style={{ color: 'var(--accent-text)' }} />
              {t.tech.title}
            </h2>
            <p className="band-sub">{t.tech.sub}</p>
          </div>
        </div>

        <div className="news-toolbar">
          <div className="pill-group" role="tablist" aria-label="Tech categories">
            {CAT_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={cat === key}
                className={`filter-pill ${cat === key ? 'active' : ''}`}
                onClick={() => {
                  setCat(key);
                  setVisible(6);
                }}
              >
                {t.tech.cats[key]}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="empty-card">{t.tech.empty}</div>
        ) : (
          <>
            <div className="news-grid-3">
              {shown.map((item) => {
                const catLabel = t.tech.cats[item.category] || item.category;
                return (
                  <article
                    key={item.id}
                    className="osu-news-card"
                    onClick={() => onSelectArticle(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectArticle(item);
                      }
                    }}
                  >
                    {item.imageUrl && (
                      <TechThumb src={item.imageUrl} category={item.category} label={catLabel} />
                    )}

                    <div className="card-inner-min">
                      {!item.imageUrl && (
                        <div className="card-top-row">
                          <span className="badge ciac">{catLabel}</span>
                          <span className="date-chip">{formatShortDate(item.publishedAt, lang)}</span>
                        </div>
                      )}

                      <h3 className="min-card-title" style={{ fontSize: 15 }}>
                        {item.shortTitle || item.title}
                      </h3>
                      {item.shortDesc && <p className="min-card-desc">{item.shortDesc}</p>}

                      <div className="card-foot">
                        <span>{item.sourceName}</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {item.imageUrl ? formatShortDate(item.publishedAt, lang) : ''}
                          <ExternalLink size={11} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {filtered.length > visible && (
              <div className="show-more-wrap">
                <button
                  type="button"
                  className="show-more-link"
                  onClick={() => setVisible((v) => v + 6)}
                >
                  {t.actions.showMore} ({filtered.length - visible})
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
