import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, Skull } from 'lucide-react';
import { formatShortDate } from '../utils/format.js';
import { handleSpotlightMove } from '../utils/spotlight.js';

export function VulnerabilitiesSection({ t, lang, vulnerabilities, onSelectCve }) {
  const [tab, setTab] = useState('kev');

  const kevList = (vulnerabilities?.kevRecent || []).slice(0, 9);
  const critList = (vulnerabilities?.critical24h || []).slice(0, 9);
  const epssList = (vulnerabilities?.epssTop || []).slice(0, 9);

  return (
    <section id="vulnerabilidades" className="section-band">
      <div className="osu-container">
        <div className="band-header">
          <div>
            <h2 className="band-title">
              <ShieldAlert size={18} style={{ color: 'var(--danger)' }} />
              {t.vulns.title}
            </h2>
            <p className="band-sub">{t.vulns.sub}</p>
          </div>

          <div className="segmented" role="tablist" aria-label="Vulnerability tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'kev'}
              className={tab === 'kev' ? 'active' : ''}
              onClick={() => setTab('kev')}
            >
              {t.vulns.tabs.kev}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'crit'}
              className={tab === 'crit' ? 'active' : ''}
              onClick={() => setTab('crit')}
            >
              {t.vulns.tabs.crit}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'epss'}
              className={tab === 'epss' ? 'active' : ''}
              onClick={() => setTab('epss')}
            >
              {t.vulns.tabs.epss}
            </button>
          </div>
        </div>

        <div className="vuln-grid">
          {tab === 'kev' &&
            kevList.map((item) => (
              <article
                key={item.cveId}
                className="vuln-card spotlight-card sev-critical"
                onMouseMove={handleSpotlightMove}
                onClick={() => onSelectCve(item.cveId)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCve(item.cveId);
                  }
                }}
              >
                <div className="vuln-top">
                  <span className="vuln-id">{item.cveId}</span>
                  {item.ransomwareKnown ? (
                    <span className="badge alerta">
                      <Skull size={10} />
                      {t.vulns.ransomBadge}
                    </span>
                  ) : (
                    <span className="badge ciac">{t.vulns.kevBadge}</span>
                  )}
                </div>
                <h3 className="vuln-name">{item.vendor} {item.product}</h3>
                <p className="vuln-desc">{item.name}</p>
                {item.requiredAction && (
                  <div className="vuln-fix-preview">
                    <CheckCircle2 size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
                    {item.requiredAction}
                  </div>
                )}
                <div className="vuln-meter">
                  <div className="vuln-meter-row mono tabular">
                    <span>{t.vulns.addedLabel}: {formatShortDate(item.dateAdded, lang)}</span>
                    <span style={{ color: 'var(--warn)' }}>{t.vulns.dueLabel}: {formatShortDate(item.dueDate, lang)}</span>
                  </div>
                </div>
              </article>
            ))}

          {tab === 'crit' &&
            critList.map((item) => {
              const score = Number(item.cvss || 0);
              const sevClass = score >= 9 ? 'sev-critical' : score >= 7 ? 'sev-high' : 'sev-medium';
              return (
                <article
                  key={item.cveId}
                  className={`vuln-card spotlight-card ${sevClass}`}
                  onMouseMove={handleSpotlightMove}
                  onClick={() => onSelectCve(item.cveId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCve(item.cveId);
                    }
                  }}
                >
                  <div className="vuln-top">
                    <span className="vuln-id">{item.cveId}</span>
                    <span className="sev-inline tabular">
                      <i className="sev-dot" aria-hidden="true" />
                      CVSS {score.toFixed(1)}
                    </span>
                  </div>
                  <p className="vuln-desc" style={{ WebkitLineClamp: 3 }}>{item.product}</p>
                  {item.requiredAction && (
                    <div className="vuln-fix-preview">{item.requiredAction}</div>
                  )}
                  <div className="vuln-meter">
                    <div className="rank-bar-track">
                      <div
                        className="rank-bar-fill"
                        style={{
                          width: `${Math.min(100, Math.round((score / 10) * 100))}%`,
                          background: score >= 9 ? 'var(--danger)' : 'var(--high)',
                        }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}

          {tab === 'epss' &&
            epssList.map((item) => {
              const epssPct = Math.round(item.epss * 1000) / 10;
              return (
                <article
                  key={item.cveId}
                  className={`vuln-card spotlight-card ${item.inKev ? 'sev-critical' : 'sev-high'}`}
                  onMouseMove={handleSpotlightMove}
                  onClick={() => onSelectCve(item.cveId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCve(item.cveId);
                    }
                  }}
                >
                  <div className="vuln-top">
                    <span className="vuln-id">{item.cveId}</span>
                    {item.inKev && <span className="badge alerta">{t.vulns.kevBadge}</span>}
                  </div>
                  <h3 className="vuln-name">{item.product || item.cveId}</h3>
                  {item.requiredAction && (
                    <div className="vuln-fix-preview">{item.requiredAction}</div>
                  )}
                  <div className="vuln-meter">
                    <div className="vuln-meter-row">
                      <span>{t.vulns.epssLabel}</span>
                      <strong className="tabular" style={{ color: 'var(--danger)' }}>{epssPct}%</strong>
                    </div>
                    <div className="rank-bar-track">
                      <div
                        className="rank-bar-fill"
                        style={{
                          width: `${Math.min(100, Math.round(item.epss * 100))}%`,
                          background: 'linear-gradient(90deg, var(--warn), var(--danger))',
                        }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      </div>
    </section>
  );
}
