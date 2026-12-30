export function formatNumber(n, lang = 'es') {
  const num = Number(n);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString(lang === 'es' ? 'es-PA' : 'en-US');
}

export function timeAgo(iso, lang = 'es') {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return lang === 'es' ? 'hace unos seg' : 'just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return lang === 'es' ? `hace ${min} min` : `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return lang === 'es' ? `hace ${hr} h` : `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 30) return lang === 'es' ? `hace ${days} d` : `${days}d ago`;
  return date.toLocaleDateString(lang === 'es' ? 'es-PA' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(dateStr, lang = 'es') {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00Z` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(lang === 'es' ? 'es-PA' : 'en-US', {
    day: '2-digit',
    month: 'short',
  });
}

export function formatTimeStamp(iso, lang = 'es') {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(lang === 'es' ? 'es-PA' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
