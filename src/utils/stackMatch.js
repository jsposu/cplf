import { ALIAS_MAP } from '../data/stackPresets.js';

function textMatchesInterest(hay, interest) {
  const clean = String(interest || '').trim().toLowerCase();
  if (!clean) return false;
  const aliases = ALIAS_MAP.get(clean);
  if (aliases) {
    return aliases.some((a) => hay.includes(a));
  }
  return hay.includes(clean);
}

export function matchTextToInterests(text, interests = []) {
  if (!interests?.length || !text) return [];
  const hay = ` ${String(text).toLowerCase()} `;
  const hits = [];
  for (const interest of interests) {
    if (textMatchesInterest(hay, interest)) {
      hits.push(interest);
    }
  }
  return hits;
}

export function matchItemToInterests(item, interests = []) {
  if (!item || !interests?.length) return [];
  const text = `${item.shortTitle || ''} ${item.title || ''} ${item.shortDesc || ''} ${(item.affected || []).join(' ')} ${(item.hashtags || []).join(' ')}`;
  return matchTextToInterests(text, interests);
}

const SEV_ORDER = { critical: 0, high: 1, medium: 2, info: 3 };

export function computePersonalAlerts({ news = [], vulnerabilities = {}, interests = [] }) {
  if (!interests?.length) return [];
  const alerts = [];
  const seenCves = new Set();

  // Match cybersecurity news items first
  for (const item of news) {
    const matched = matchItemToInterests(item, interests);
    if (!matched.length) continue;
    (item.cves || []).forEach((c) => seenCves.add(c.toUpperCase()));
    alerts.push({
      id: `al-news-${item.id}`,
      type: 'news',
      title: item.shortTitle || item.title,
      subtitle: item.shortDesc || item.sourceName,
      severity: item.severity || 'medium',
      matchedInterests: matched,
      hasSolution: Boolean(item.hasSolution),
      solution: item.solution || null,
      item,
      cveId: item.cves?.[0] || null,
      date: item.publishedAt,
    });
  }

  // Match CISA KEV vulnerabilities not already covered by a news alert
  for (const kev of vulnerabilities.kevRecent || []) {
    const id = String(kev.cveId || '').toUpperCase();
    if (!id || seenCves.has(id)) continue;
    const text = `${kev.vendor || ''} ${kev.product || ''} ${kev.name || ''} ${kev.description || ''}`;
    const matched = matchTextToInterests(text, interests);
    if (!matched.length) continue;
    seenCves.add(id);
    alerts.push({
      id: `al-kev-${id}`,
      type: 'cve',
      title: `${kev.vendor || ''} ${kev.product || id}`.trim(),
      subtitle: kev.name || id,
      severity: 'critical',
      matchedInterests: matched,
      hasSolution: Boolean(kev.requiredAction),
      solution: kev.requiredAction || null,
      item: null,
      cveId: id,
      date: kev.dateAdded,
    });
  }

  // Match critical 24h CVEs
  for (const crit of vulnerabilities.critical24h || []) {
    const id = String(crit.cveId || '').toUpperCase();
    if (!id || seenCves.has(id)) continue;
    const matched = matchTextToInterests(crit.product || '', interests);
    if (!matched.length) continue;
    seenCves.add(id);
    alerts.push({
      id: `al-crit-${id}`,
      type: 'cve',
      title: `${id} (${matched[0]})`,
      subtitle: crit.product || '',
      severity: Number(crit.cvss || 0) >= 9 ? 'critical' : 'high',
      matchedInterests: matched,
      hasSolution: Boolean(crit.requiredAction),
      solution: crit.requiredAction || null,
      item: null,
      cveId: id,
      date: vulnerabilities.updatedAt || new Date().toISOString(),
    });
  }

  return alerts
    .sort((a, b) => {
      const sDiff = (SEV_ORDER[a.severity] ?? 9) - (SEV_ORDER[b.severity] ?? 9);
      if (sDiff !== 0) return sDiff;
      return new Date(b.date || 0) - new Date(a.date || 0);
    })
    .slice(0, 25);
}
