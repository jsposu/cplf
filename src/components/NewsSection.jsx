import React, { useMemo, useState } from 'react';
import { BellRing, Bookmark, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';
import { matchItemToInterests } from '../utils/stackMatch.js';
import { handleSpotlightMove } from '../utils/spotlight.js';

function CardThumb({ src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    <div className="news-thumb">
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
      <div className="tech-thumb-scrim" />
    </div>
  );
}

export function NewsSection({
  t,
  lang,
  news,
  summary,
  loading,
  user,
  personalAlertsCount = 0,
  bookmarks,
  onToggleBookmark,
  onSelectArticle,
  onSelectCve,
  onOpenStack,
}) {
  const [sourceFilter, setSourceFilter] = useState('global');
  const [query, setQuery] = useState('');
  const [visibleRest, setVisibleRest] = useState(6);

  const interests = user?.interests || [];

  const matchedStackNames = useMemo(() => {
    if (!interests.length) return [];
    const found = new Set();
    for (const item of news || []) {
      matchItemToInterests(item, interests).forEach((m) => found.add(m));
    }
    return [...found];
  }, [news, interests]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (news || []).filter((item) => {
      if (sourceFilter === 'foryou' && matchItemToInterests(item, interests).length === 0) {
        return false;
      }
      if (sourceFilter === 'critical' && item.severity !== 'critical') return false;
      if (sourceFilter === 'latam' && item.region !== 'latam' && item.sourceGroup !== 'ciac') {
        return false;
      }
      if (sourceFilter === 'saved' && !bookmarks.includes(item.id)) return false;

      if (q) {
        const hay = `${item.shortTitle} ${item.title} ${item.shortDesc} ${item.sourceName} ${(item.cves || []).join(' ')} ${(item.affected || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [news, sourceFilter, query, bookmarks, interests]);

  const featuredItem = filtered[0] || null;
  const restItems = filtered.slice(1);
  const shownRest = restItems.slice(0, visibleRest);

  const tabs = [
    ...(user && interests.length > 0
      ? [{ id: 'foryou', label: `${t.news.sources.foryou} (${matchedStackNames.length ? personalAlertsCount : 0})`, secondary: false, isForYou: true }]
      : []),
    { id: 'global', label: t.news.sources.global, secondary: false },
    { id: 'critical', label: t.news.sources.critical, secondary: false },
    { id: 'latam', label: t.news.sources.latam, secondary: true },
    {
      id: 'saved',
      label: `${t.news.sources.saved}${bookmarks.length ? ` (${bookmarks.length})` : ''}`,
      secondary: true,
    },
  ];

  const renderCard = (item, featured = false) => {
    const isSaved = bookmarks.includes(item.id);
    const sev = item.severity || 'info';
    const sevLabel = t.news.severity[sev] || sev;
    const displayTitle = item.shortTitle || item.title;
    const displayDesc = item.shortDesc || item.summary;
    const stackHits = interests.length ? matchItemToInterests(item, interests) : [];

    return (
      <article
        key={item.id}
        className={`osu-news-card spotlight-card sev-${sev} ${stackHits.length ? 'stack-hit' : ''} ${featured ? 'featured' : ''}`}
        onMouseMove={handleSpotlightMove}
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
        {item.imageUrl && <CardThumb src={item.imageUrl} />}

        <div className="card-inner-min">
          <div className="card-top-row">
            <div className="card-top-pills">
              <span className="sev-inline">
                <i className="sev-dot" aria-hidden="true" />
                {sevLabel}
              </span>
              <span className="badge neutral">{item.sourceName}</span>
              {stackHits.length > 0 && (
                <span className="badge ok">
                  <BellRing size={10} />
                  {t.news.yourStack}: {stackHits[0]}
                </span>
              )}
              {item.countries?.[0] && (
                <span className="badge neutral">{item.countries[0].flag}</span>
              )}
            </div>
            <span className="date-chip">{formatShortDate(item.publishedAt, lang)}</span>
          </div>

          <h3 className="min-card-title">{displayTitle}</h3>
          {displayDesc && <p className="min-card-desc">{displayDesc}</p>}

          <div className="card-tags-row">
            {item.affected?.slice(0, 2).map((prod) => (
              <span key={prod} className="affected-pill">
                {prod}
              </span>
            ))}
            {item.hasSolution && (
              <span className="solution-pill">
                <CheckCircle2 size={11} />
                {t.news.patchAvailable}
              </span>
            )}
          </div>

          <div className="card-foot">
            <div className="card-foot-left">
              {item.cves?.[0] ? (
                <button
                  type="button"
                  className="osu-news-cve"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCve(item.cves[0]);
                  }}
                >
                  {item.cves[0]}
                </button>
              ) : (
                <span>{item.region === 'latam' ? 'LATAM' : 'Global'}</span>
              )}
            </div>

            <button
              type="button"
              className={`osu-bookmark-btn ${isSaved ? 'saved' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(item.id);
              }}
              aria-label={isSaved ? t.actions.saved : t.actions.save}
            >
              <Bookmark size={13} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section id="noticias" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h1 className="band-title" style={{ fontSize: 22 }}>
              <ShieldAlert size={20} style={{ color: 'var(--danger)' }} />
              {t.news.title}
            </h1>
            <p className="band-sub">{t.news.sub}</p>
            {summary && (
              <div className="live-strip tabular">
                <span className="live-dot" aria-hidden="true" />
                <span>{t.news.liveCounters(summary)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Personalized stack alert banner */}
        {user && matchedStackNames.length > 0 && (
          <div className="stack-alert-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
              <BellRing size={16} style={{ color: 'var(--ok)' }} />
              <span>
                <strong>{t.news.stackBannerTitle}:</strong>{' '}
                {matchedStackNames.slice(0, 5).join(', ')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="filter-pill active"
                onClick={() => setSourceFilter('foryou')}
              >
                {t.news.sources.foryou}
              </button>
              <button type="button" className="filter-pill" onClick={onOpenStack}>
                {t.notifs.editStack}
              </button>
            </div>
          </div>
        )}

        <div className="news-toolbar">
          <div className="pill-group" role="tablist" aria-label="Cybersecurity filters">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={sourceFilter === tab.id}
                className={`filter-pill ${tab.secondary ? 'latam-secondary' : ''} ${tab.isForYou ? 'foryou-pill' : ''} ${sourceFilter === tab.id ? 'active' : ''}`}
                onClick={() => {
                  setSourceFilter(tab.id);
                  setVisibleRest(6);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-search">
            <Search size={13} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.news.filterPlaceholder}
              aria-label={t.news.filterPlaceholder}
            />
          </div>
        </div>

        {loading && !news?.length ? (
          <>
            <div className="skeleton news-row-featured" style={{ height: 196 }} />
            <div className="news-grid-3">
              <div className="skeleton" style={{ height: 196 }} />
              <div className="skeleton" style={{ height: 196 }} />
              <div className="skeleton" style={{ height: 196 }} />
            </div>
          </>
        ) : filtered.length === 0 ? (
          <div className="empty-card">
            <p style={{ margin: '0 0 12px' }}>{t.news.empty}</p>
            <button
              type="button"
              className="btn-pill"
              onClick={() => {
                setSourceFilter('global');
                setQuery('');
              }}
            >
              {t.actions.clearFilter}
            </button>
          </div>
        ) : (
          <>
            {featuredItem && (
              <div className="news-row-featured">{renderCard(featuredItem, true)}</div>
            )}
            {shownRest.length > 0 && (
              <div className="news-grid-3">{shownRest.map((item) => renderCard(item, false))}</div>
            )}
            {restItems.length > visibleRest && (
              <div className="show-more-wrap">
                <button
                  type="button"
                  className="show-more-link"
                  onClick={() => setVisibleRest((v) => v + 6)}
                >
                  {t.actions.showMore} ({restItems.length - visibleRest})
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
