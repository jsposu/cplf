import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { Pause, Play, RotateCcw } from 'lucide-react';
import worldAtlas from 'world-atlas/countries-110m.json';
import { FALLBACK_CENTROIDS, ISO2_TO_NUM, padIsoNum } from '../utils/isoCountries.js';
import { formatNumber } from '../utils/format.js';

const WIDTH = 460;
const HEIGHT = 400;
const CENTER = [WIDTH / 2, HEIGHT / 2];

const WORLD_FEATURES = feature(worldAtlas, worldAtlas.objects.countries).features;
const GRATICULE = geoGraticule10();

const CENTROID_BY_NUM = new Map();
for (const f of WORLD_FEATURES) {
  const numId = padIsoNum(f.id);
  if (numId) CENTROID_BY_NUM.set(numId, geoCentroid(f));
}

function getDensityLevel(n30, maxN30, scope) {
  if (!n30 || n30 <= 0) return { key: 'none', ratio: 0 };
  const safeMax = Math.max(1, maxN30);
  const ratio =
    scope === 'latam'
      ? Math.pow(n30 / safeMax, 0.58)
      : Math.log1p(n30) / Math.log1p(safeMax);

  if (ratio >= 0.76) return { key: 'critical', ratio };
  if (ratio >= 0.52) return { key: 'high', ratio };
  if (ratio >= 0.28) return { key: 'medium', ratio };
  return { key: 'low', ratio };
}

function densityFill(key, theme) {
  const dark = theme !== 'light';
  switch (key) {
    case 'critical':
      return '#ff2e55';
    case 'high':
      return '#ea580c';
    case 'medium':
      return '#d97706';
    case 'low':
      return '#0e7490';
    default:
      return dark ? '#232938' : '#dde3ee';
  }
}

function scopeDefaultView(scope) {
  return scope === 'latam'
    ? { lon: 68, lat: 8, scale: 225 }
    : { lon: 36, lat: -18, scale: 170 };
}

export function AttackGlobe({
  t,
  lang,
  theme,
  scope,
  globeCountries = [],
  activeCountries = [],
  selectedCountry,
  onSelectCountry,
}) {
  const defaults = scopeDefaultView(scope);
  const [rotation, setRotation] = useState([defaults.lon, defaults.lat]);
  const [scale, setScale] = useState(defaults.scale);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredCode, setHoveredCode] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({ active: false, x: 0, y: 0, lon: 0, lat: 0, moved: false });
  const targetRef = useRef(null);
  const rotRef = useRef(rotation);
  const scaleRef = useRef(scale);

  rotRef.current = rotation;
  scaleRef.current = scale;

  // Map country data by padded ISO numeric ID
  const { byNum, byCode, maxN30, hotspotList } = useMemo(() => {
    const source = scope === 'latam' ? activeCountries : globeCountries;
    const pool = source.length ? source : globeCountries;
    const numMap = new Map();
    const codeMap = new Map();
    let maxVal = 1;

    for (const c of globeCountries) {
      codeMap.set(c.code, c);
      const numId = ISO2_TO_NUM[c.code];
      if (numId) numMap.set(numId, c);
    }

    for (const c of pool) {
      if ((c.n30 || 0) > maxVal) maxVal = c.n30;
    }

    const spots = pool
      .filter((c) => (c.n30 || 0) > 0)
      .map((c) => {
        const numId = ISO2_TO_NUM[c.code];
        const coords = FALLBACK_CENTROIDS[c.code] || (numId ? CENTROID_BY_NUM.get(numId) : null);
        return coords ? { ...c, coords } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.n30 - a.n30)
      .slice(0, scope === 'latam' ? 14 : 20);

    return { byNum: numMap, byCode: codeMap, maxN30: maxVal, hotspotList: spots };
  }, [globeCountries, activeCountries, scope]);

  // Smooth fly-to when switching LATAM/Global
  useEffect(() => {
    const next = scopeDefaultView(scope);
    targetRef.current = { lon: next.lon, lat: next.lat, scale: next.scale };
  }, [scope]);

  // Smooth fly-to when selecting a country from list or globe
  useEffect(() => {
    if (!selectedCountry) return;
    const numId = ISO2_TO_NUM[selectedCountry.code];
    const coords =
      FALLBACK_CENTROIDS[selectedCountry.code] || (numId ? CENTROID_BY_NUM.get(numId) : null);
    if (!coords) return;
    const targetScale = scope === 'latam' ? 245 : 210;
    targetRef.current = {
      lon: -coords[0],
      lat: Math.max(-52, Math.min(52, -coords[1])),
      scale: targetScale,
    };
  }, [selectedCountry?.code, scope]);

  // Animation loop: handles smooth fly-to transitions and gentle auto-rotation
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      const dt = Math.min(60, now - lastTs);
      lastTs = now;

      if (targetRef.current && !dragRef.current.active) {
        const [curLon, curLat] = rotRef.current;
        const curScale = scaleRef.current;
        const { lon, lat, scale: tScale } = targetRef.current;

        // Shortest-angle longitude delta
        let dLon = ((lon - curLon + 540) % 360) - 180;
        const dLat = lat - curLat;
        const dScale = tScale - curScale;
        const ease = 1 - Math.pow(0.001, dt / 1000);

        if (Math.abs(dLon) < 0.15 && Math.abs(dLat) < 0.15 && Math.abs(dScale) < 0.4) {
          setRotation([lon, lat]);
          setScale(tScale);
          targetRef.current = null;
        } else {
          setRotation([curLon + dLon * ease, curLat + dLat * ease]);
          setScale(curScale + dScale * ease);
        }
      } else if (
        autoRotate &&
        !dragRef.current.active &&
        !hoveredCode &&
        !selectedCountry
      ) {
        const speed = scope === 'latam' ? 0.006 : 0.011;
        setRotation(([lon, lat]) => [lon + dt * speed, lat]);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoRotate, hoveredCode, selectedCountry, scope]);

  const projection = useMemo(
    () =>
      geoOrthographic()
        .scale(scale)
        .translate(CENTER)
        .clipAngle(90)
        .rotate([rotation[0], rotation[1], 0]),
    [rotation, scale]
  );

  const pathGen = useMemo(() => geoPath(projection), [projection]);
  const centerGeo = useMemo(() => [-rotation[0], -rotation[1]], [rotation]);

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    targetRef.current = null;
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      lon: rotRef.current[0],
      lat: rotRef.current[1],
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true;
    const sens = 0.28 * (175 / Math.max(120, scale));
    const nextLon = dragRef.current.lon + dx * sens;
    const nextLat = Math.max(-55, Math.min(55, dragRef.current.lat - dy * sens));
    setRotation([nextLon, nextLat]);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const activeInfo = hoveredCode
    ? byCode.get(hoveredCode)
    : selectedCountry
      ? byCode.get(selectedCountry.code) || selectedCountry
      : null;

  const activeDensity = activeInfo
    ? getDensityLevel(activeInfo.n30, maxN30, scope)
    : null;

  const legend = [
    { key: 'none', label: '0' },
    { key: 'low', label: t.globe.levels.low },
    { key: 'medium', label: t.globe.levels.medium },
    { key: 'high', label: t.globe.levels.high },
    { key: 'critical', label: t.globe.levels.critical },
  ];

  const oceanStart = theme === 'light' ? '#eef3fb' : '#1b263b';
  const oceanMid = theme === 'light' ? '#cfdced' : '#101829';
  const oceanEnd = theme === 'light' ? '#b5c8e2' : '#090e19';

  return (
    <div className="globe-wrap">
      <div className="globe-toolbar">
        <span className="globe-hint">{t.globe.dragHint}</span>
        <div className="globe-controls">
          <button
            type="button"
            className="globe-ctrl-btn"
            onClick={() => setAutoRotate((v) => !v)}
            title={autoRotate ? t.globe.pause : t.globe.play}
            aria-label={autoRotate ? t.globe.pause : t.globe.play}
          >
            {autoRotate ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button
            type="button"
            className="globe-ctrl-btn"
            onClick={() => {
              const next = scopeDefaultView(scope);
              targetRef.current = { lon: next.lon, lat: next.lat, scale: next.scale };
              onSelectCountry?.(null);
            }}
            title={t.globe.reset}
            aria-label={t.globe.reset}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="globe-stage">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className={`globe-svg ${isDragging ? 'dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label={t.globe.ariaLabel}
        >
          <defs>
            <radialGradient id="cplfOceanGrad" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor={oceanStart} />
              <stop offset="65%" stopColor={oceanMid} />
              <stop offset="100%" stopColor={oceanEnd} />
            </radialGradient>
            <radialGradient id="cplfAtmoGlow" cx="50%" cy="50%" r="50%">
              <stop offset="82%" stopColor="rgba(40, 209, 209, 0)" />
              <stop offset="94%" stopColor="rgba(40, 209, 209, 0.22)" />
              <stop offset="100%" stopColor="rgba(40, 209, 209, 0)" />
            </radialGradient>
            <radialGradient id="cplfSpotHot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255, 46, 85, 0.85)" />
              <stop offset="100%" stopColor="rgba(255, 46, 85, 0)" />
            </radialGradient>
            <radialGradient id="cplfSpotMed" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(245, 158, 11, 0.82)" />
              <stop offset="100%" stopColor="rgba(245, 158, 11, 0)" />
            </radialGradient>
          </defs>

          {/* Atmosphere rim halo */}
          <circle cx={CENTER[0]} cy={CENTER[1]} r={scale + 18} fill="url(#cplfAtmoGlow)" />

          {/* Sphere ocean */}
          <circle
            cx={CENTER[0]}
            cy={CENTER[1]}
            r={scale}
            fill="url(#cplfOceanGrad)"
            stroke={theme === 'light' ? 'rgba(14,116,144,0.28)' : 'rgba(40,209,209,0.28)'}
            strokeWidth="1.2"
          />

          {/* Graticule grid */}
          <path
            d={pathGen(GRATICULE) || ''}
            fill="none"
            stroke={theme === 'light' ? 'rgba(15,23,42,0.08)' : 'rgba(148,163,184,0.12)'}
            strokeWidth="0.6"
          />

          {/* Country polygons */}
          <g>
            {WORLD_FEATURES.map((feat, idx) => {
              const numId = padIsoNum(feat.id);
              const c = byNum.get(numId);
              const count30 =
                c && (scope === 'global' || c.isLatam) ? c.n30 || 0 : 0;
              const { key } = getDensityLevel(count30, maxN30, scope);
              const isSelected = c && selectedCountry?.code === c.code;
              const isHovered = c && hoveredCode === c.code;
              const d = pathGen(feat);
              if (!d) return null;

              return (
                <path
                  key={numId || idx}
                  d={d}
                  fill={densityFill(key, theme)}
                  fillOpacity={count30 > 0 ? 0.92 : 0.86}
                  stroke={
                    isSelected
                      ? '#ffffff'
                      : isHovered
                        ? '#4fe2e2'
                        : theme === 'light'
                          ? 'rgba(255,255,255,0.72)'
                          : 'rgba(10,14,24,0.7)'
                  }
                  strokeWidth={isSelected ? 1.7 : isHovered ? 1.3 : 0.55}
                  style={{ cursor: c ? 'pointer' : 'grab', transition: 'fill 260ms ease' }}
                  onMouseEnter={() => {
                    if (c) setHoveredCode(c.code);
                  }}
                  onMouseLeave={() => {
                    if (c) setHoveredCode((prev) => (prev === c.code ? null : prev));
                  }}
                  onClick={() => {
                    if (dragRef.current.moved || !c) return;
                    if (scope === 'latam' && !c.isLatam) return;
                    onSelectCountry?.(isSelected ? null : c);
                  }}
                />
              );
            })}
          </g>

          {/* Pulsing density hotspots */}
          <g pointerEvents="none">
            {hotspotList.map((spot, idx) => {
              if (geoDistance(spot.coords, centerGeo) > Math.PI / 2 - 0.04) return null;
              const pt = projection(spot.coords);
              if (!pt) return null;
              const { key, ratio } = getDensityLevel(spot.n30, maxN30, scope);
              const r = 3.2 + ratio * 7.5;
              const isTop = idx < 4;
              const spotColor = key === 'critical' ? '#ff3b5c' : key === 'high' ? '#ff7849' : '#f59e0b';

              return (
                <g key={spot.code} transform={`translate(${pt[0]}, ${pt[1]})`}>
                  <circle
                    r={r * 2.1}
                    fill={key === 'critical' || key === 'high' ? 'url(#cplfSpotHot)' : 'url(#cplfSpotMed)'}
                    opacity={0.65}
                  />
                  {isTop && (
                    <circle
                      r={r}
                      fill="none"
                      stroke={spotColor}
                      strokeWidth="1.4"
                      className="globe-pulse-ring"
                    />
                  )}
                  <circle r={Math.max(2.2, r * 0.48)} fill="#ffffff" stroke={spotColor} strokeWidth="1.6" />
                </g>
              );
            })}
          </g>
        </svg>

        {activeInfo && (
          <div className="globe-hud">
            <div className="globe-hud-top">
              <strong>
                {activeInfo.flag} {activeInfo.name}
              </strong>
              <span className={`density-pill ${activeDensity?.key || 'none'}`}>
                {t.globe.levels[activeDensity?.key || 'none']}
              </span>
            </div>
            <div className="globe-hud-nums tabular">
              <span>
                <b>{formatNumber(activeInfo.n30, lang)}</b> {t.globe.victims30d}
              </span>
              {typeof activeInfo.deltaPct === 'number' && (
                <span style={{ color: activeInfo.deltaPct > 0 ? 'var(--danger)' : 'var(--ok)' }}>
                  {activeInfo.deltaPct > 0 ? `+${activeInfo.deltaPct}%` : `${activeInfo.deltaPct}%`}
                </span>
              )}
              <span>
                <b>{formatNumber(activeInfo.n12m, lang)}</b> 12m
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="globe-legend">
        <span className="globe-legend-title">{t.globe.densityLabel}</span>
        <div className="globe-legend-items">
          {legend.map((item) => (
            <span key={item.key} className="globe-legend-chip">
              <i style={{ background: densityFill(item.key, theme) }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
