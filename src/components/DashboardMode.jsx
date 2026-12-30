import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { TuxLogo } from './TuxLogo.jsx';
import { AttackGlobe } from './AttackGlobe.jsx';
import { formatNumber, formatShortDate } from '../utils/format.js';
import { matchItemToInterests } from '../utils/stackMatch.js';
import { handleSpotlightMove } from '../utils/spotlight.js';

const PREFS_KEY = 'cplf_dash_prefs_v1';

const DEFAULT_WIDGETS = [
  { id: 'kpis', visible: true, span: 3 },
  { id: 'globe', visible: true, span: 1 },
  { id: 'news', visible: true, span: 2 },
  { id: 'countries', visible: true, span: 1 },
  { id: 'vulns', visible: true, span: 1 },
  { id: 'tech', visible: true, span: 1 },
];

const PRESETS = {
  soc: {
    columns: 3,
    scale: 'normal',
    showTicker: true,
    widgets: [
      { id: 'kpis', visible: true, span: 3 },
      { id: 'globe', visible: true, span: 1 },
      { id: 'news', visible: true, span: 2 },
      { id: 'countries', visible: true, span: 1 },
      { id: 'vulns', visible: true, span: 1 },
      { id: 'tech', visible: true, span: 1 },
    ],
  },
  globe: {
    columns: 3,
    scale: 'normal',
    showTicker: true,
    widgets: [
      { id: 'globe', visible: true, span: 2 },
      { id: 'countries', visible: true, span: 1 },
      { id: 'kpis', visible: true, span: 3 },
      { id: 'news', visible: true, span: 2 },
      { id: 'vulns', visible: true, span: 1 },
      { id: 'tech', visible: false, span: 1 },
    ],
  },
  news: {
    columns: 2,
    scale: 'normal',
    showTicker: true,
    widgets: [
      { id: 'kpis', visible: true, span: 2 },
      { id: 'news', visible: true, span: 2 },
      { id: 'vulns', visible: true, span: 1 },
      { id: 'tech', visible: true, span: 1 },
      { id: 'globe', visible: false, span: 1 },
      { id: 'countries', visible: false, span: 1 },
    ],
  },
  tv: {
    columns: 3,
    scale: 'tv',
    showTicker: true,
    widgets: [
      { id: 'kpis', visible: true, span: 3 },
      { id: 'globe', visible: true, span: 1 },
      { id: 'news', visible: true, span: 2 },
      { id: 'countries', visible: false, span: 1 },
      { id: 'vulns', visible: false, span: 1 },
      { id: 'tech', visible: false, span: 1 },
    ],
  },
};

function defaultPrefs() {
  return {
    preset: 'soc',
    columns: 3,
    scale: 'normal',
    refreshSec: 60,
    newsFilter: 'global',
    globeScope: 'global',
    showTicker: true,
    widgets: DEFAULT_WIDGETS.map((w) => ({ ...w })),
  };
}

function loadPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (!raw || !Array.isArray(raw.widgets)) return defaultPrefs();
    return { ...defaultPrefs(), ...raw };
  } catch {
    return defaultPrefs();
  }
}

export function DashboardMode({
  t,
  lang,
  theme,
  data,
  user,
  refreshing,
  onLiveRefresh,
  browserNotifsEnabled = false,
  notifPermission = 'default',
  soundEnabled = false,
  onToggleBrowserNotifs,
  onToggleSound,
  onTestNotification,
  onSelectArticle,
  onSelectCve,
  onExit,
}) {
  const [prefs, setPrefs] = useState(loadPrefs);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [countdown, setCountdown] = useState(prefs.refreshSec || 60);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const interests = user?.interests || [];

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setCountdown(prefs.refreshSec || 0);
  }, [prefs.refreshSec]);

  useEffect(() => {
    if (!prefs.refreshSec || prefs.refreshSec <= 0) return undefined;
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          onLiveRefresh();
          return prefs.refreshSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [prefs.refreshSec, onLiveRefresh]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  const applyPreset = (key) => {
    const p = PRESETS[key];
    if (!p) return;
    setPrefs((prev) => ({
      ...prev,
      preset: key,
      columns: p.columns,
      scale: p.scale,
      showTicker: p.showTicker,
      widgets: p.widgets.map((w) => ({ ...w })),
    }));
  };

  const toggleWidgetVisible = (id) => {
    setPrefs((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    }));
  };

  const moveWidget = (index, delta) => {
    setPrefs((prev) => {
      const next = [...prev.widgets];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, widgets: next };
    });
  };

  const cycleSpan = (id) => {
    setPrefs((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => {
        if (w.id !== id) return w;
        const max = prev.columns;
        const nextSpan = w.span >= max ? 1 : w.span + 1;
        return { ...w, span: nextSpan };
      }),
    }));
  };

  const filteredNews = useMemo(() => {
    const list = data?.news || [];
    return list
      .filter((item) => {
        if (prefs.newsFilter === 'critical') return item.severity === 'critical';
        if (prefs.newsFilter === 'latam') return item.region === 'latam' || item.sourceGroup === 'ciac';
        if (prefs.newsFilter === 'foryou') return matchItemToInterests(item, interests).length > 0;
        return true;
      })
      .slice(0, 18);
  }, [data?.news, prefs.newsFilter, interests]);

  const tickerItems = useMemo(() => {
    const list = data?.news || [];
    const critical = list.filter((n) => n.severity === 'critical' || n.severity === 'high');
    return (critical.length >= 6 ? critical : list).slice(0, 14);
  }, [data?.news]);

  const summary = data?.summary || {};
  const activeRansom = data?.ransomware?.[prefs.globeScope] || data?.ransomware?.global || {};
  const countries = activeRansom.countries || [];
  const maxCountry = Math.max(1, ...countries.map((c) => c.n30 || 0));
  const groups = (activeRansom.groups || []).slice(0, 5);
  const kevList = (data?.vulnerabilities?.kevRecent || []).slice(0, 10);
  const techList = (data?.techNews || []).slice(0, 10);

  const renderWidget = (w) => {
    const spanClamped = Math.min(w.span || 1, prefs.columns);
    const gridStyle = { gridColumn: `span ${spanClamped}` };

    if (w.id === 'kpis') {
      const kpiCards = [
        {
          label: t.dash.kpis.cves24h,
          value: formatNumber(summary.cves24h || 0, lang),
          sub: `${formatNumber(summary.critical24h || 0, lang)} ${t.dash.kpis.critical}`,
          accent: 'var(--blue)',
        },
        {
          label: t.dash.kpis.newKev,
          value: formatNumber(summary.newKev7d || 0, lang),
          sub: `${formatNumber(summary.kevTotal || 0, lang)} ${t.dash.kpis.catalog}`,
          accent: 'var(--danger)',
        },
        {
          label: `${t.dash.kpis.ransom30d} (${prefs.globeScope.toUpperCase()})`,
          value: formatNumber(activeRansom.kpi?.last30d || 0, lang),
          sub:
            typeof activeRansom.kpi?.delta30dPct === 'number'
              ? `${activeRansom.kpi.delta30dPct > 0 ? '+' : ''}${activeRansom.kpi.delta30dPct}% vs 30d`
              : `${activeRansom.kpi?.groups30d || 0} grupos`,
          accent: 'var(--warn)',
        },
        {
          label: t.dash.kpis.criticalFeed,
          value: formatNumber(summary.criticalNewsCount || 0, lang),
          sub: `${formatNumber(summary.totalNewsCount || 0, lang)} ${t.dash.kpis.stories}`,
          accent: 'var(--accent)',
        },
      ];
      return (
        <div key="kpis" className="dash-kpi-strip" style={gridStyle}>
          {kpiCards.map((k) => (
            <div key={k.label} className="dash-kpi-tile" style={{ borderTopColor: k.accent }}>
              <span className="dash-kpi-label">{k.label}</span>
              <strong className="dash-kpi-val tabular">{k.value}</strong>
              <span className="dash-kpi-sub">{k.sub}</span>
            </div>
          ))}
        </div>
      );
    }

    if (w.id === 'globe') {
      return (
        <section key="globe" className="panel dash-widget" style={gridStyle}>
          <div className="panel-head">
            <h3 className="panel-title">{t.dash.widgets.globe}</h3>
            <div className="segmented">
              <button
                type="button"
                className={prefs.globeScope === 'global' ? 'active' : ''}
                onClick={() => {
                  setPrefs((p) => ({ ...p, globeScope: 'global' }));
                  setSelectedCountry(null);
                }}
              >
                Global
              </button>
              <button
                type="button"
                className={prefs.globeScope === 'latam' ? 'active' : ''}
                onClick={() => {
                  setPrefs((p) => ({ ...p, globeScope: 'latam' }));
                  setSelectedCountry(null);
                }}
              >
                LATAM
              </button>
            </div>
          </div>
          <div className="dash-globe-fit">
            <AttackGlobe
              t={t}
              lang={lang}
              theme={theme}
              scope={prefs.globeScope}
              globeCountries={data?.ransomware?.globeCountries || []}
              activeCountries={countries}
              selectedCountry={selectedCountry}
              onSelectCountry={setSelectedCountry}
            />
          </div>
        </section>
      );
    }

    if (w.id === 'news') {
      return (
        <section key="news" className="panel dash-widget" style={gridStyle}>
          <div className="panel-head">
            <h3 className="panel-title">
              {t.dash.widgets.news} ({t.news.sources[prefs.newsFilter] || prefs.newsFilter})
            </h3>
            <span className="badge neutral tabular">{filteredNews.length}</span>
          </div>
          <div className="dash-scroll-list">
            {filteredNews.map((item) => {
              const sev = item.severity || 'info';
              const hits = interests.length ? matchItemToInterests(item, interests) : [];
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`dash-news-row spotlight-card sev-${sev}`}
                  onMouseMove={handleSpotlightMove}
                  onClick={() => onSelectArticle(item)}
                >
                  <div className="dash-row-top">
                    <span className="sev-inline">
                      <i className="sev-dot" aria-hidden="true" />
                      {t.news.severity[sev] || sev}
                    </span>
                    <span className="badge neutral" style={{ fontSize: 10 }}>{item.sourceName}</span>
                    {hits.length > 0 && (
                      <span className="badge ok" style={{ fontSize: 10 }}>
                        <BellRing size={9} /> {hits[0]}
                      </span>
                    )}
                    {item.hasSolution && (
                      <span className="solution-pill" style={{ fontSize: 10 }}>
                        <CheckCircle2 size={10} /> {t.news.patchAvailable}
                      </span>
                    )}
                    <span className="date-chip" style={{ marginLeft: 'auto', fontSize: 10 }}>
                      {formatShortDate(item.publishedAt, lang)}
                    </span>
                  </div>
                  <strong className="dash-row-title">{item.shortTitle || item.title}</strong>
                  {item.shortDesc && <span className="dash-row-desc">{item.shortDesc}</span>}
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (w.id === 'countries') {
      return (
        <section key="countries" className="panel dash-widget" style={gridStyle}>
          <div className="panel-head">
            <h3 className="panel-title">{t.dash.widgets.countries}</h3>
            <span className="badge neutral">{prefs.globeScope.toUpperCase()}</span>
          </div>
          <div className="dash-scroll-list">
            <div className="rank-list">
              {countries.slice(0, 7).map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`rank-row clickable ${selectedCountry?.code === c.code ? 'selected' : ''}`}
                  onClick={() => setSelectedCountry((prev) => (prev?.code === c.code ? null : c))}
                >
                  <div className="rank-top">
                    <span className="rank-name">
                      <span>{c.flag}</span>
                      <span className="ellipsis">{c.name}</span>
                    </span>
                    <span className="rank-nums tabular">
                      <strong>{formatNumber(c.n30, lang)}</strong>
                      <span style={{ color: 'var(--muted)', fontSize: 10.5 }}>{c.sharePct}%</span>
                    </span>
                  </div>
                  <div className="rank-bar-track">
                    <div
                      className="rank-bar-fill"
                      style={{
                        width: `${Math.max(4, Math.round((c.n30 / maxCountry) * 100))}%`,
                        background: 'linear-gradient(90deg, var(--cta-bg), var(--warn), var(--danger))',
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
            {groups.length > 0 && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                <div className="search-group-label" style={{ marginBottom: 6 }}>
                  {t.intel.groupsTitle}
                </div>
                <div className="news-chips">
                  {groups.map((g) => (
                    <span key={g.name} className="badge alerta tabular">
                      {g.name} · {g.n30}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      );
    }

    if (w.id === 'vulns') {
      return (
        <section key="vulns" className="panel dash-widget" style={gridStyle}>
          <div className="panel-head">
            <h3 className="panel-title">{t.dash.widgets.vulns}</h3>
            <span className="badge alerta">KEV</span>
          </div>
          <div className="dash-scroll-list">
            {kevList.map((k) => (
              <button
                key={k.cveId}
                type="button"
                className="dash-news-row spotlight-card sev-critical"
                onMouseMove={handleSpotlightMove}
                onClick={() => onSelectCve(k.cveId)}
              >
                <div className="dash-row-top">
                  <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-text)' }}>
                    {k.cveId}
                  </span>
                  {k.ransomwareKnown && <span className="badge alerta" style={{ fontSize: 10 }}>Ransomware</span>}
                  <span className="date-chip" style={{ marginLeft: 'auto', fontSize: 10 }}>
                    {formatShortDate(k.dateAdded, lang)}
                  </span>
                </div>
                <strong className="dash-row-title">{k.vendor} {k.product}</strong>
                {k.requiredAction && (
                  <span className="dash-row-desc" style={{ color: 'var(--ok)' }}>
                    {k.requiredAction}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (w.id === 'tech') {
      return (
        <section key="tech" className="panel dash-widget" style={gridStyle}>
          <div className="panel-head">
            <h3 className="panel-title">{t.dash.widgets.tech}</h3>
            <span className="badge ciac">Tech</span>
          </div>
          <div className="dash-scroll-list">
            {techList.map((item) => (
              <button
                key={item.id}
                type="button"
                className="dash-news-row spotlight-card sev-info"
                onMouseMove={handleSpotlightMove}
                onClick={() => onSelectArticle(item)}
              >
                <div className="dash-row-top">
                  <span className="badge ciac" style={{ fontSize: 10 }}>
                    {t.tech.cats[item.category] || item.category}
                  </span>
                  <span className="date-chip" style={{ marginLeft: 'auto', fontSize: 10 }}>
                    {formatShortDate(item.publishedAt, lang)}
                  </span>
                </div>
                <strong className="dash-row-title">{item.shortTitle || item.title}</strong>
                <span className="dash-row-desc">{item.sourceName}</span>
              </button>
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className={`dash-shell dash-scale-${prefs.scale} ${prefs.showTicker ? 'with-ticker' : ''}`}>
      {/* Minimal Live Topbar */}
      <header className="dash-topbar">
        <div className="dash-topbar-left">
          <TuxLogo size={26} />
          <strong className="dash-brand-label">CPLF · DASHBOARD</strong>
          <span className="dash-live-pill">
            <span className="live-dot" aria-hidden="true" />
            LIVE
          </span>
          <span className="dash-clock mono tabular">
            {clock.toLocaleTimeString(lang === 'es' ? 'es-PA' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </span>
          {prefs.refreshSec > 0 && (
            <span className="dash-countdown mono tabular">
              {t.dash.nextRefresh}: {countdown}s
            </span>
          )}
        </div>

        <div className="dash-topbar-right">
          <button type="button" className="filter-pill" onClick={() => setDrawerOpen(true)}>
            <SlidersHorizontal size={13} />
            {t.dash.customize}
          </button>
          <button
            type="button"
            className="globe-ctrl-btn"
            style={{ width: 32, height: 32 }}
            onClick={() => {
              onLiveRefresh();
              setCountdown(prefs.refreshSec || 0);
            }}
            title={t.actions.refresh}
            aria-label={t.actions.refresh}
          >
            <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
          </button>
          <button
            type="button"
            className="globe-ctrl-btn"
            style={{ width: 32, height: 32 }}
            onClick={toggleFullscreen}
            title={t.dash.fullscreen}
            aria-label={t.dash.fullscreen}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button type="button" className="filter-pill" onClick={onExit}>
            <X size={13} />
            {t.dash.exit}
          </button>
        </div>
      </header>

      {/* Customizable Grid */}
      <main
        className="dash-grid"
        style={{ gridTemplateColumns: `repeat(${prefs.columns}, minmax(0, 1fr))` }}
      >
        {prefs.widgets.filter((w) => w.visible).map(renderWidget)}
      </main>

      {/* Bottom Live Ticker */}
      {prefs.showTicker && tickerItems.length > 0 && (
        <div className="dash-ticker" aria-label="Live breaking alerts ticker">
          <span className="dash-ticker-badge">LIVE</span>
          <div className="dash-ticker-track">
            <div className="dash-ticker-move">
              {[...tickerItems, ...tickerItems].map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  className="dash-ticker-item"
                  onClick={() => onSelectArticle(item)}
                >
                  <span className={`sev-pill ${item.severity || 'info'}`} style={{ fontSize: 9.5 }}>
                    {t.news.severity[item.severity] || 'INFO'}
                  </span>
                  <strong>{item.shortTitle || item.title}</strong>
                  {item.cves?.[0] && (
                    <span className="mono" style={{ color: 'var(--accent-text)', fontSize: 11 }}>
                      {item.cves[0]}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Customizer Slide-Over Drawer */}
      {drawerOpen && (
        <div className="dash-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="dash-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="modal-title" style={{ fontSize: 17 }}>{t.dash.drawerTitle}</h2>
                <p className="panel-sub">{t.dash.drawerSub}</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setDrawerOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <div className="search-group-label" style={{ marginBottom: 6 }}>{t.dash.presetsLabel}</div>
              <div className="pill-group">
                {Object.keys(PRESETS).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill ${prefs.preset === key ? 'active' : ''}`}
                    onClick={() => applyPreset(key)}
                  >
                    {t.dash.presets[key]}
                  </button>
                ))}
              </div>
            </div>

            <div className="score-duo">
              <label className="field-group">
                <span>{t.dash.refreshLabel}</span>
                <select
                  className="field-input"
                  value={prefs.refreshSec}
                  onChange={(e) => setPrefs((p) => ({ ...p, refreshSec: Number(e.target.value) }))}
                >
                  <option value={30}>30s</option>
                  <option value={60}>1 min</option>
                  <option value={120}>2 min</option>
                  <option value={300}>5 min</option>
                  <option value={0}>Manual</option>
                </select>
              </label>
              <label className="field-group">
                <span>{t.dash.scaleLabel}</span>
                <select
                  className="field-input"
                  value={prefs.scale}
                  onChange={(e) => setPrefs((p) => ({ ...p, scale: e.target.value }))}
                >
                  <option value="compact">{t.dash.scales.compact}</option>
                  <option value="normal">{t.dash.scales.normal}</option>
                  <option value="tv">{t.dash.scales.tv}</option>
                </select>
              </label>
            </div>

            <div className="score-duo">
              <label className="field-group">
                <span>{t.dash.colsLabel}</span>
                <select
                  className="field-input"
                  value={prefs.columns}
                  onChange={(e) => setPrefs((p) => ({ ...p, columns: Number(e.target.value) }))}
                >
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </select>
              </label>
              <label className="field-group">
                <span>{t.dash.newsFilterLabel}</span>
                <select
                  className="field-input"
                  value={prefs.newsFilter}
                  onChange={(e) => setPrefs((p) => ({ ...p, newsFilter: e.target.value }))}
                >
                  <option value="global">Global</option>
                  <option value="critical">{t.news.sources.critical}</option>
                  <option value="latam">LATAM (CIAC)</option>
                  {user && <option value="foryou">{t.news.sources.foryou}</option>}
                </select>
              </label>
            </div>

            <label className="dash-toggle-row">
              <span>{t.dash.tickerLabel}</span>
              <input
                type="checkbox"
                checked={prefs.showTicker}
                onChange={(e) => setPrefs((p) => ({ ...p, showTicker: e.target.checked }))}
              />
            </label>

            <div>
              <div className="search-group-label" style={{ marginBottom: 6 }}>{t.liveNotif.title}</div>
              <div className="notif-controls">
                <label className="notif-ctrl-row">
                  <span>{t.liveNotif.browserToggle}</span>
                  <input
                    type="checkbox"
                    checked={browserNotifsEnabled && notifPermission === 'granted'}
                    disabled={notifPermission === 'unsupported'}
                    onChange={onToggleBrowserNotifs}
                  />
                </label>
                {notifPermission === 'denied' && (
                  <span className="notif-ctrl-hint">{t.liveNotif.deniedHint}</span>
                )}
                {notifPermission === 'unsupported' && (
                  <span className="notif-ctrl-hint">{t.liveNotif.unsupportedHint}</span>
                )}
                <label className="notif-ctrl-row">
                  <span>{t.liveNotif.soundToggle}</span>
                  <input
                    type="checkbox"
                    checked={soundEnabled}
                    onChange={onToggleSound}
                  />
                </label>
                <button
                  type="button"
                  className="btn-pill primary"
                  style={{ width: '100%', padding: '8px 12px', fontSize: 12.5, marginTop: 2 }}
                  onClick={onTestNotification}
                >
                  <BellRing size={13} />
                  {t.liveNotif.testBtn}
                </button>
              </div>
            </div>

            <div>
              <div className="search-group-label" style={{ marginBottom: 6 }}>{t.dash.widgetsLabel}</div>
              <div className="dash-widget-mgr">
                {prefs.widgets.map((w, idx) => (
                  <div key={w.id} className="dash-widget-item">
                    <span style={{ fontWeight: 600, fontSize: 13 }}>
                      {t.dash.widgets[w.id]}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="globe-ctrl-btn"
                        onClick={() => cycleSpan(w.id)}
                        title="Width"
                        style={{ width: 'auto', padding: '0 7px', borderRadius: 6, fontSize: 11 }}
                      >
                        {Math.min(w.span, prefs.columns)}×
                      </button>
                      <button
                        type="button"
                        className="globe-ctrl-btn"
                        disabled={idx === 0}
                        onClick={() => moveWidget(idx, -1)}
                        aria-label="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="globe-ctrl-btn"
                        disabled={idx === prefs.widgets.length - 1}
                        onClick={() => moveWidget(idx, 1)}
                        aria-label="Move down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className={`globe-ctrl-btn ${w.visible ? 'active-eye' : ''}`}
                        onClick={() => toggleWidgetVisible(w.id)}
                        aria-label="Toggle visibility"
                      >
                        {w.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-pill"
              style={{ marginTop: 'auto' }}
              onClick={() => setPrefs(defaultPrefs())}
            >
              <RotateCcw size={14} />
              {t.dash.reset}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
