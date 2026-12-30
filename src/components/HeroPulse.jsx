import React, { useMemo } from 'react';
import { ArrowDown } from 'lucide-react';
import { formatNumber } from '../utils/format.js';

function buildSparklinePath(monthly = []) {
  const width = 1000;
  const height = 70;
  const padTop = 10;
  if (!monthly.length) {
    return {
      areaPath: `M 0 ${height} L 0 46 Q 250 38 500 42 T 1000 32 L ${width} ${height} Z`,
      linePath: `M 0 46 Q 250 38 500 42 T 1000 32`,
      endX: width,
      endY: 32,
      peak: null,
    };
  }

  const values = monthly.map((m) => Number(m.count || 0));
  const maxVal = Math.max(1, ...values);
  const minVal = Math.min(...values);
  const span = Math.max(1, maxVal - minVal * 0.55);

  const pts = values.map((v, i) => {
    const x = values.length === 1 ? width : (i / (values.length - 1)) * width;
    const norm = (v - minVal * 0.55) / span;
    const y = height - 8 - norm * (height - padTop - 12);
    return { x, y, raw: monthly[i] };
  });

  // Smooth cubic Bezier path
  let line = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const cur = pts[i];
    const cx = (prev.x + cur.x) / 2;
    line += ` C ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
  }

  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const last = pts[pts.length - 1];
  const peak = monthly.reduce((best, cur) => (cur.count > best.count ? cur : best), monthly[0]);

  return {
    areaPath: area,
    linePath: line,
    endX: Math.min(width - 8, last.x),
    endY: Math.max(8, last.y),
    peak,
  };
}

function CplfHeroEmblem() {
  return (
    <svg
      viewBox="0 0 328 466"
      width="328"
      height="466"
      fill="none"
      aria-hidden="true"
      style={{ filter: 'drop-shadow(0 24px 36px rgba(0, 0, 0, 0.55))' }}
    >
      <defs>
        <linearGradient id="cplfShieldOuter" x1="40" y1="30" x2="290" y2="410" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#28d1d1" />
          <stop offset="52%" stopColor="#0e7c8c" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="cplfShieldCore" x1="60" y1="60" x2="270" y2="380" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1a2740" />
          <stop offset="100%" stopColor="#0c1220" />
        </linearGradient>
        <radialGradient id="cplfOrbGlow" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="rgba(40, 209, 209, 0.4)" />
          <stop offset="60%" stopColor="rgba(14, 124, 140, 0.14)" />
          <stop offset="100%" stopColor="rgba(14, 124, 140, 0)" />
        </radialGradient>
        <linearGradient id="cplfSweep" x1="164" y1="226" x2="274" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(40, 209, 209, 0.42)" />
          <stop offset="100%" stopColor="rgba(40, 209, 209, 0)" />
        </linearGradient>
      </defs>

      {/* Ambient glow */}
      <circle cx="164" cy="226" r="158" fill="url(#cplfOrbGlow)" />

      {/* Outer orbital radar rings */}
      <circle cx="164" cy="226" r="144" stroke="rgba(40, 209, 209, 0.28)" strokeWidth="1.2" strokeDasharray="6 6" />
      <circle cx="164" cy="226" r="126" stroke="rgba(255, 255, 255, 0.12)" strokeWidth="1" />
      <path
        d="M164 82 A144 144 0 0 1 294 166"
        stroke="#28d1d1"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M164 370 A144 144 0 0 1 40 302"
        stroke="#ff4765"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.72"
      />

      {/* Original hexagonal cyber shield crest */}
      <path
        d="M164 56 L278 106 V236 C278 320 226 378 164 406 C102 378 50 320 50 236 V106 Z"
        fill="url(#cplfShieldCore)"
        stroke="url(#cplfShieldOuter)"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M164 78 L258 119 V232 C258 302 214 352 164 378 C114 352 70 302 70 232 V119 Z"
        fill="none"
        stroke="rgba(255, 255, 255, 0.12)"
        strokeWidth="1.5"
      />

      {/* Radar sweep wedge */}
      <path d="M164 226 L164 114 A112 112 0 0 1 258 166 Z" fill="url(#cplfSweep)" />
      <line x1="164" y1="114" x2="164" y2="340" stroke="rgba(40,209,209,0.16)" strokeWidth="1" />
      <line x1="78" y1="226" x2="250" y2="226" stroke="rgba(40,209,209,0.16)" strokeWidth="1" />
      <circle cx="164" cy="226" r="88" stroke="rgba(40,209,209,0.22)" strokeWidth="1" />
      <circle cx="164" cy="226" r="56" stroke="rgba(40,209,209,0.18)" strokeWidth="1" />

      {/* Threat telemetry nodes */}
      <circle cx="218" cy="158" r="5" fill="#ff4765" />
      <circle cx="218" cy="158" r="11" stroke="#ff4765" strokeWidth="1.2" opacity="0.55" />
      <circle cx="116" cy="192" r="4" fill="#f59e0b" />
      <circle cx="196" cy="292" r="4" fill="#28d1d1" />

      {/* Bold CPLF crest badge */}
      <rect
        x="90"
        y="194"
        width="148"
        height="64"
        rx="12"
        fill="rgba(12, 18, 32, 0.9)"
        stroke="rgba(40, 209, 209, 0.6)"
        strokeWidth="1.8"
      />
      <text
        x="164"
        y="237"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Outfit, sans-serif"
        fontWeight="800"
        fontSize="38"
        letterSpacing="2"
      >
        CPLF
      </text>

      {/* Bottom tagline plate */}
      <text
        x="164"
        y="302"
        textAnchor="middle"
        fill="#5eead4"
        fontFamily="JetBrains Mono, monospace"
        fontWeight="600"
        fontSize="11"
        letterSpacing="2.2"
      >
        LATAM · LIVE
      </text>

      {/* Corner calibration ticks */}
      <path d="M36 96 L48 96 M42 90 L42 102" stroke="#28d1d1" strokeWidth="1.5" opacity="0.65" />
      <path d="M280 330 L292 330 M286 324 L286 336" stroke="#28d1d1" strokeWidth="1.5" opacity="0.65" />
    </svg>
  );
}

export function HeroPulse({ t, lang, summary, ransomware, onExplore }) {
  const latamKpi = ransomware?.latam?.kpi || {};
  const monthly = ransomware?.latam?.monthly || [];

  const spark = useMemo(() => buildSparklinePath(monthly), [monthly]);
  const counters = summary && ransomware ? t.hero.counters(summary, latamKpi) : null;

  return (
    <section id="inicio" className="landing-hero-wrap">
      <div className="landing-hero">
        <div className="landing-hero-bg" aria-hidden="true">
          <div className="hero-radar-grid" />
        </div>

        {/* Left protruding original cyber emblem (328px × 466px, top -17px, left 50px) */}
        <div className="landing-hero-emblem" aria-hidden="true">
          <CplfHeroEmblem />
        </div>

        {/* Top-right single-line live counters */}
        <div className="landing-hero-info tabular">
          {counters ? (
            <>
              <strong>{formatNumber(counters.cves, lang)}</strong> {counters.cvesLabel},{' '}
              <strong>{formatNumber(counters.kev, lang)}</strong> {counters.kevLabel},{' '}
              <strong>{formatNumber(counters.latam, lang)}</strong> {counters.latamLabel}
            </>
          ) : (
            '…'
          )}
        </div>

        {/* Right-aligned slogan & CTA stack */}
        <div className="landing-hero-messages">
          <h1 className="landing-hero-slogan-main">{t.hero.sloganMain}</h1>
          <h2 className="landing-hero-slogan-sub">{t.hero.sloganSub}</h2>
          <button type="button" className="btn-cplf-big" onClick={onExplore}>
            <span>{t.hero.cta}</span>
            <span className="btn-cplf-big-circle" aria-hidden="true">
              <ArrowDown size={20} strokeWidth={2.5} />
            </span>
          </button>
        </div>

        {/* Bottom activity sparkline strip (1000px × 70px) */}
        <div className="landing-hero-graph" aria-hidden="true">
          <svg viewBox="0 0 1000 70" preserveAspectRatio="none">
            <defs>
              <linearGradient id="cplfSparkFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0f766e" stopOpacity="0.78" />
              </linearGradient>
            </defs>
            <path d={spark.areaPath} fill="url(#cplfSparkFill)" />
            <path d={spark.linePath} fill="none" stroke="#5eead4" strokeWidth="2" opacity="0.85" />
            <circle
              cx={spark.endX}
              cy={spark.endY}
              r="4.5"
              fill="#0f766e"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </svg>
          {spark.peak && summary && (
            <span className="hero-graph-label tabular">
              {t.hero.peakLabel(
                formatNumber(spark.peak.count, lang),
                spark.peak.label,
                formatNumber(summary.totalNewsCount, lang)
              )}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
