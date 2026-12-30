import { matchItemToInterests } from './stackMatch.js';

export function isBrowserNotifSupported() {
  return typeof window !== 'undefined' && typeof Notification !== 'undefined';
}

export function getBrowserNotifPermission() {
  if (!isBrowserNotifSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotifPermission() {
  if (!isBrowserNotifSupported()) return 'unsupported';
  try {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendBrowserNotification({ title, body, tag, onClick }) {
  if (!isBrowserNotifSupported() || Notification.permission !== 'granted') return false;
  try {
    const n = new Notification(title, {
      body: body || '',
      tag: tag || undefined,
      icon: './favicon.svg',
      badge: './favicon.svg',
      silent: false,
    });
    if (typeof onClick === 'function') {
      n.onclick = () => {
        try {
          window.focus();
        } catch {
          // ignore
        }
        onClick();
        n.close();
      };
    }
    window.setTimeout(() => {
      try {
        n.close();
      } catch {
        // ignore
      }
    }, 9000);
    return true;
  } catch {
    return false;
  }
}

export function playAlertChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq, startOffset, duration, gainPeak) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    // Subtle crisp cobalt-SOC two-tone chime
    playTone(587.33, 0, 0.16, 0.05); // D5
    playTone(880.0, 0.11, 0.24, 0.04); // A5

    window.setTimeout(() => {
      ctx.close?.().catch(() => {});
    }, 650);
  } catch {
    // Audio blocked or unavailable
  }
}

/**
 * Compare previous and refreshed dashboard payloads and surface up to 3
 * genuinely new critical/high or stack-matching alerts.
 */
export function detectNewLiveItems(prevData, nextData, interests = []) {
  if (!prevData || !nextData) return [];

  const prevNewsIds = new Set((prevData.news || []).map((n) => n.id));
  const prevKevIds = new Set((prevData.vulnerabilities?.kevRecent || []).map((k) => k.cveId));

  const fresh = [];

  for (const item of nextData.news || []) {
    if (!item?.id || prevNewsIds.has(item.id)) continue;
    const matched = interests?.length ? matchItemToInterests(item, interests) : [];
    const sev = item.severity || 'info';
    if (matched.length > 0 || sev === 'critical' || sev === 'high') {
      fresh.push({
        id: `live-news-${item.id}`,
        kind: 'news',
        severity: sev,
        title: item.shortTitle || item.title,
        body: item.shortDesc || item.summary || item.sourceName || '',
        hasSolution: Boolean(item.hasSolution || item.solution),
        matchedInterests: matched,
        item,
        cveId: item.cves?.[0] || null,
        priority: matched.length > 0 ? 3 : sev === 'critical' ? 2 : 1,
      });
    }
  }

  for (const kev of nextData.vulnerabilities?.kevRecent || []) {
    if (!kev?.cveId || prevKevIds.has(kev.cveId)) continue;
    const probe = {
      title: `${kev.cveId} ${kev.vendor || ''} ${kev.product || ''} ${kev.vulnerabilityName || ''}`,
      affected: [kev.vendor, kev.product].filter(Boolean),
    };
    const matched = interests?.length ? matchItemToInterests(probe, interests) : [];
    fresh.push({
      id: `live-kev-${kev.cveId}`,
      kind: 'kev',
      severity: 'critical',
      title: `${kev.cveId} · ${kev.vendor || ''} ${kev.product || ''}`.trim(),
      body: kev.requiredAction || kev.shortDescription || kev.vulnerabilityName || '',
      hasSolution: Boolean(kev.requiredAction),
      matchedInterests: matched,
      cveId: kev.cveId,
      priority: matched.length > 0 ? 4 : 2,
    });
  }

  return fresh.sort((a, b) => b.priority - a.priority).slice(0, 3);
}
