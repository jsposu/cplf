import React, { useMemo, useState } from 'react';
import { ExternalLink, Headphones, Pause, Play } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';

const POD_CATS = ['all', 'wan', 'tech', 'linux', 'cyber'];

export function PodcastsSection({ t, lang, podcasts = [] }) {
  const [filter, setFilter] = useState('all');
  const [playingId, setPlayingId] = useState(null);
  const [visible, setVisible] = useState(6);

  const filtered = useMemo(() => {
    if (filter === 'all') return podcasts;
    if (filter === 'wan') return podcasts.filter((p) => p.showId === 'wan');
    return podcasts.filter((p) => p.category === filter);
  }, [podcasts, filter]);

  const shown = filtered.slice(0, visible);

  return (
    <section id="podcasts" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h2 className="band-title">
              <Headphones size={18} style={{ color: 'var(--warn)' }} />
              {t.podcasts.title}
            </h2>
            <p className="band-sub">{t.podcasts.sub}</p>
          </div>
        </div>

        <div className="news-toolbar">
          <div className="pill-group" role="tablist" aria-label="Podcast filters">
            {POD_CATS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`filter-pill ${filter === key ? 'active' : ''}`}
                onClick={() => {
                  setFilter(key);
                  setVisible(6);
                }}
              >
                {t.podcasts.cats[key]}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="empty-card">{t.podcasts.empty}</div>
        ) : (
          <>
            <div className="podcast-grid">
              {shown.map((ep) => {
                const isPlaying = playingId === ep.id;
                return (
                  <article key={ep.id} className="podcast-card">
                    <div className="podcast-head">
                      {ep.artworkUrl ? (
                        <img
                          src={ep.artworkUrl}
                          alt={ep.showName}
                          className="podcast-art"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div
                          className="podcast-art"
                          style={{ display: 'grid', placeItems: 'center', color: 'var(--accent-text)' }}
                        >
                          <Headphones size={22} />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="podcast-show">{ep.showName}</div>
                        <h3 className="podcast-title" title={ep.fullTitle}>
                          {ep.title}
                        </h3>
                      </div>
                    </div>

                    {ep.highlights?.length > 0 ? (
                      <ul className="podcast-highlights">
                        {ep.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    ) : (
                      ep.summary && <p className="min-card-desc">{ep.summary}</p>
                    )}

                    {isPlaying && ep.audioUrl && (
                      <audio
                        className="podcast-audio"
                        controls
                        autoPlay
                        preload="none"
                        src={ep.audioUrl}
                      />
                    )}

                    <div className="podcast-foot">
                      <span className="tabular">
                        {formatShortDate(ep.publishedAt, lang)}
                        {ep.duration ? ` · ${ep.duration}` : ''}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {ep.audioUrl && (
                          <button
                            type="button"
                            className="podcast-play-btn"
                            onClick={() => setPlayingId(isPlaying ? null : ep.id)}
                          >
                            {isPlaying ? <Pause size={11} /> : <Play size={11} />}
                            {isPlaying ? t.actions.pause : t.actions.listen}
                          </button>
                        )}
                        <a
                          href={ep.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="osu-bookmark-btn"
                          title={t.actions.openEpisode}
                          aria-label={t.actions.openEpisode}
                        >
                          <ExternalLink size={13} />
                        </a>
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
