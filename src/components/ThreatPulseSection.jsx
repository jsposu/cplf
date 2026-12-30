import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Globe2, X } from 'lucide-react';
import { AttackGlobe } from './AttackGlobe.jsx';
import { formatNumber, formatShortDate } from '../utils/format.js';

const TIER_COLORS = {
  danger: 'var(--danger)',
  warn: 'var(--warn)',
  accent: 'var(--accent)',
  muted: 'var(--muted)',
};

export function ThreatPulseSection({
  t,
  lang,
  theme,
  ransomware,
  vulnerabilities,
  onSelectCve,
}) {
  // Global is the PRIMARY default; LATAM is secondary
  const [scope, setScope] = useState('global');
  const [selectedCountry, setSelectedCountry] = useState(null);

  const activeData = ransomware?.[scope] || ransomware?.global || {};
  const countries = activeData.countries || [];
  const topCountry = countries[0] || null;
  const maxCountry = Math.max(1, ...countries.map((c) => c.n30));

  const groups = (activeData.groups || []).slice(0, 7);
  const maxGroup = Math.max(1, ...groups.map((g) => g.n30));

  const epssTiers = vulnerabilities?.epssTiers || [];
  const epssTotal = epssTiers.reduce((acc, item) => acc + (item.count || 0), 0);
  const epssHigh = epssTiers
    .filter((item) => item.id === 'critical' || item.id === 'high')
    .reduce((acc, item) => acc + (item.count || 0), 0);

  const victims = useMemo(() => {
    const list = ransomware?.recentLatamVictims || [];
    if (!selectedCountry || !selectedCountry.isLatam) return list.slice(0, 10);
    return list.filter((v) => v.country?.code === selectedCountry.code).slice(0, 16);
  }, [ransomware, selectedCountry]);

  return (
    <section id="mapa" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h2 className="band-title">
              <Globe2 size={18} style={{ color: 'var(--accent-text)' }} />
              {t.intel.title}
            </h2>
            <p className="band-sub">{t.intel.sub}</p>
          </div>

          <div className="segmented" role="tablist" aria-label="Scope toggle">
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'global'}
              className={scope === 'global' ? 'active' : ''}
              onClick={() => {
                setScope('global');
                setSelectedCountry(null);
              }}
            >
              {t.intel.globalTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scope === 'latam'}
              className={scope === 'latam' ? 'active' : ''}
              onClick={() => {
                setScope('latam');
                setSelectedCountry(null);
              }}
            >
              {t.intel.latamTab}
            </button>
          </div>
        </div>

        <div className="globe-country-grid">
          <div className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">{t.globe.title}</h3>
                <p className="panel-sub">{t.globe.sub}</p>
              </div>
              {selectedCountry && (
                <button
                  type="button"
                  className="filter-pill active"
                  onClick={() => setSelectedCountry(null)}
                >
                  {selectedCountry.flag} {selectedCountry.name}
                  <X size={12} />
                </button>
              )}
            </div>

            <AttackGlobe
              t={t}
              lang={lang}
              theme={theme}
              scope={scope}
              globeCountries={ransomware?.globeCountries || []}
              activeCountries={countries}
              selectedCountry={selectedCountry}
              onSelectCountry={setSelectedCountry}
            />
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">{t.intel.byCountryTitle}</h3>
                <p className="panel-sub">{t.intel.byCountrySub}</p>
              </div>
            </div>

            {topCountry && (
              <div className="insight-callout">
                {t.intel.byCountryInsight(topCountry, topCountry.sharePct)}
              </div>
            )}

            <div className="rank-list">
              {countries.slice(0, 9).map((c) => {
                const isSelected = selectedCountry?.code === c.code;
                const deltaUp = typeof c.deltaPct === 'number' && c.deltaPct > 0;
                const deltaDown = typeof c.deltaPct === 'number' && c.deltaPct < 0;

                return (
                  <button
                    key={c.code}
                    type="button"
                    className={`rank-row clickable ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedCountry(isSelected ? null : c)}
                  >
                    <div className="rank-top">
                      <span className="rank-name">
                        <span>{c.flag}</span>
                        <span className="ellipsis">{c.name}</span>
                      </span>
                      <span className="rank-nums tabular">
                        <strong>{formatNumber(c.n30, lang)}</strong>
                        <span style={{ color: 'var(--muted)', fontSize: '11px' }}>
                          {c.sharePct}%
                        </span>
                        {typeof c.deltaPct === 'number' && (
                          <span
                            className={`delta-pill ${deltaUp ? 'up' : deltaDown ? 'down' : 'flat'}`}
                          >
                            {deltaUp ? (
                              <ArrowUpRight size={10} />
                            ) : deltaDown ? (
                              <ArrowDownRight size={10} />
                            ) : null}
                            {c.deltaPct > 0 ? `+${c.deltaPct}%` : `${c.deltaPct}%`}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="rank-bar-track">
                      <div
                        className="rank-bar-fill"
                        style={{
                          width: `${Math.max(4, Math.round((c.n30 / maxCountry) * 100))}%`,
                          background: isSelected
                            ? 'var(--accent)'
                            : 'linear-gradient(90deg, var(--cta-bg), var(--warn), var(--danger))',
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid-2">
          <div className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">{t.intel.groupsTitle}</h3>
                <p className="panel-sub">{t.intel.groupsSub}</p>
              </div>
            </div>

            <div className="rank-list">
              {groups.map((g, idx) => {
                const deltaUp = typeof g.deltaPct === 'number' && g.deltaPct > 0;
                const deltaDown = typeof g.deltaPct === 'number' && g.deltaPct < 0;
                return (
                  <div key={g.name} className="rank-row">
                    <div className="rank-top">
                      <span className="rank-name">
                        <span className="mono" style={{ color: 'var(--muted)', fontSize: '11px' }}>
                          #{idx + 1}
                        </span>
                        <span className="ellipsis">{g.name}</span>
                        {g.isNew && <span className="badge ok">NEW</span>}
                      </span>
                      <span className="rank-nums tabular">
                        <strong>{formatNumber(g.n30, lang)}</strong>
                        {typeof g.deltaPct === 'number' && (
                          <span
                            className={`delta-pill ${deltaUp ? 'up' : deltaDown ? 'down' : 'flat'}`}
                          >
                            {g.deltaPct > 0 ? `+${g.deltaPct}%` : `${g.deltaPct}%`}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="rank-bar-track">
                      <div
                        className="rank-bar-fill"
                        style={{
                          width: `${Math.max(4, Math.round((g.n30 / maxGroup) * 100))}%`,
                          background: idx === 0 ? 'var(--danger)' : 'var(--warn)',
                          opacity: idx === 0 ? 1 : Math.max(0.45, 0.9 - idx * 0.08),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <div>
                <h3 className="panel-title">{t.intel.epssTitle}</h3>
                <p className="panel-sub">{t.intel.epssSub}</p>
              </div>
            </div>

            <div className="insight-callout">{t.intel.epssInsight(epssHigh, epssTotal)}</div>

            <div className="epss-stack" aria-hidden="true">
              {epssTiers.map((tier) => (
                <div
                  key={tier.id}
                  style={{
                    width: `${Math.max(tier.count > 0 ? 1.5 : 0, tier.pct)}%`,
                    background: TIER_COLORS[tier.color] || 'var(--muted)',
                  }}
                />
              ))}
            </div>

            <div className="epss-tier-grid">
              {epssTiers.map((tier) => (
                <div key={tier.id} className="epss-tier-card">
                  <div className="epss-tier-top">
                    <span className="mono" style={{ fontWeight: 700, color: TIER_COLORS[tier.color] }}>
                      {tier.label}
                    </span>
                    <span className="tabular" style={{ color: 'var(--muted)' }}>
                      {tier.pct}%
                    </span>
                  </div>
                  <div className="epss-tier-count tabular">{formatNumber(tier.count, lang)}</div>
                  <div className="epss-tier-desc">
                    {lang === 'es' ? tier.nameEs : tier.nameEn}
                  </div>
                </div>
              ))}
            </div>

            {vulnerabilities?.epssTop?.length > 0 && (
              <div className="news-chips">
                {vulnerabilities.epssTop.slice(0, 3).map((e) => (
                  <button
                    key={e.cveId}
                    type="button"
                    className="cve-chip"
                    onClick={() => onSelectCve(e.cveId)}
                  >
                    {e.cveId} · {Math.round(e.epss * 100)}%
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3 className="panel-title">{t.intel.victimsTitle}</h3>
              <p className="panel-sub">{t.intel.victimsSub}</p>
            </div>
            {selectedCountry?.isLatam && (
              <button
                type="button"
                className="filter-pill active"
                onClick={() => setSelectedCountry(null)}
              >
                {t.intel.showingCountry(`${selectedCountry.flag} ${selectedCountry.name}`)}
                <X size={12} />
              </button>
            )}
          </div>

          {victims.length === 0 ? (
            <p style={{ color: 'var(--muted)', margin: '6px 0', fontSize: 12.5 }}>
              {t.intel.noVictims}
            </p>
          ) : (
            <div className="table-scroll">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>{t.intel.victimsCols.org}</th>
                    <th>{t.intel.victimsCols.country}</th>
                    <th>{t.intel.victimsCols.group}</th>
                    <th>{t.intel.victimsCols.sector}</th>
                    <th>{t.intel.victimsCols.date}</th>
                  </tr>
                </thead>
                <tbody>
                  {victims.map((v, idx) => (
                    <tr key={`${v.victim}-${v.date}-${idx}`}>
                      <td style={{ fontWeight: 600 }}>{v.victim}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {v.country?.flag} {v.country?.name}
                      </td>
                      <td>
                        <span className="badge alerta">{v.group}</span>
                      </td>
                      <td style={{ color: 'var(--text-soft)' }}>{v.sector}</td>
                      <td className="mono tabular" style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                        {formatShortDate(v.date, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
