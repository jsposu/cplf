const STATIC_USER_KEY = 'cplf_static_user_v1';
const STATIC_COMMENTS_KEY = 'cplf_static_comments_v1';
const STATIC_FORUM_KEY = 'cplf_static_forum_v1';

export function isStaticHost() {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h.endsWith('.github.io') || h.endsWith('.pages.dev') || h.endsWith('.netlify.app');
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

function defaultForumThreads() {
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 22 * 3600 * 1000).toISOString();
  const mod = { id: 'cplf-mod', username: 'cplf-mod', name: 'Equipo CPLF', avatarUrl: '' };

  return [
    {
      id: 'thread-homelab-stack',
      title: '¿Qué hardware y software usan en su homelab o trabajo?',
      body: 'Comparte tu stack (Ubiquiti, Cisco, MikroTik, Nginx, Apache, Linux, Windows Server...) para ver qué tecnologías vigilar más de cerca cuando salen parches críticos.',
      category: 'homelab',
      tags: ['Ubiquiti', 'Linux', 'Docker'],
      author: mod,
      createdAt: earlier,
      upvotes: [],
      replies: [
        {
          id: 'reply-seed-1',
          author: mod,
          text: 'Tip: agrega tu stack en Perfil → Mi Stack y la campanita te avisará directo cuando haya CVEs o alertas que te afecten.',
          createdAt: now,
        },
      ],
    },
    {
      id: 'thread-weekly-patches',
      title: 'Hilo semanal de parches críticos y mitigaciones',
      body: 'Si ya parcheaste Ubiquiti UniFi, Citrix NetScaler o Apache Syncope esta semana, deja notas rápidas sobre si te rompió algo o algún workaround útil pa los frenes.',
      category: 'alertas',
      tags: ['Ubiquiti', 'Citrix', 'Apache'],
      author: mod,
      createdAt: dayAgo,
      upvotes: [],
      replies: [],
    },
  ];
}

export async function apiGetDashboard({ refresh = false } = {}) {
  if (isStaticHost()) {
    const res = await fetch(`./data/dashboard.json${refresh ? `?t=${Date.now()}` : ''}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const res = await fetch(`/api/dashboard${refresh ? '?refresh=1' : ''}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export async function apiGetCve(rawId, kevRecent = []) {
  const cveId = String(rawId || '').trim().toUpperCase();
  if (!isStaticHost()) {
    const res = await fetch(`/api/cve/${encodeURIComponent(cveId)}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json;
  }

  // Direct browser lookup on GitHub Pages (NVD + FIRST EPSS + snapshot KEV)
  const [epssRes, nvdRes] = await Promise.allSettled([
    fetch(`https://api.first.org/data/v1/epss?cve=${encodeURIComponent(cveId)}`).then((r) => r.json()),
    fetch(`https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(cveId)}`).then((r) => r.json()),
  ]);

  let epss = null;
  let epssPercentile = null;
  if (epssRes.status === 'fulfilled' && epssRes.value?.data?.[0]) {
    epss = Number(epssRes.value.data[0].epss);
    epssPercentile = Number(epssRes.value.data[0].percentile);
  }

  let description = null;
  let cvssScore = null;
  let cvssSeverity = null;
  if (nvdRes.status === 'fulfilled' && nvdRes.value?.vulnerabilities?.[0]?.cve) {
    const cve = nvdRes.value.vulnerabilities[0].cve;
    const descs = cve.descriptions || [];
    description = (descs.find((d) => d.lang === 'es') || descs.find((d) => d.lang === 'en'))?.value || null;
    const metrics = cve.metrics || {};
    const m =
      metrics.cvssMetricV40?.[0]?.cvssData ||
      metrics.cvssMetricV31?.[0]?.cvssData ||
      metrics.cvssMetricV30?.[0]?.cvssData ||
      metrics.cvssMetricV2?.[0]?.cvssData ||
      null;
    if (m) {
      cvssScore = m.baseScore ?? null;
      cvssSeverity = m.baseSeverity || metrics.cvssMetricV2?.[0]?.baseSeverity || null;
    }
  }

  const kevMatch = (kevRecent || []).find((k) => String(k.cveId).toUpperCase() === cveId) || null;
  let verdict = 'monitor';
  if (kevMatch || (epss !== null && epss >= 0.5) || (cvssScore !== null && cvssScore >= 9)) {
    verdict = 'patch_now';
  } else if ((epss !== null && epss >= 0.1) || (cvssScore !== null && cvssScore >= 7)) {
    verdict = 'high';
  }

  return {
    cveId,
    verdict,
    inKev: Boolean(kevMatch),
    kev: kevMatch
      ? {
          vendor: kevMatch.vendor,
          product: kevMatch.product,
          dateAdded: kevMatch.dateAdded,
          dueDate: kevMatch.dueDate,
          requiredAction: kevMatch.requiredAction,
          ransomwareKnown: kevMatch.ransomwareKnown,
        }
      : null,
    affected: kevMatch ? [`${kevMatch.vendor} ${kevMatch.product}`.trim()] : [],
    solution:
      kevMatch?.requiredAction ||
      (verdict !== 'monitor' ? 'Verifica si usas el producto afectado y aplica el parche oficial.' : null),
    epss,
    epssPercentile,
    cvssScore,
    cvssSeverity,
    description: description || kevMatch?.description || null,
    nvdUrl: `https://nvd.nist.gov/vuln/detail/${cveId}`,
    ciacUrl: 'https://landing.ciac.lat/vulnerabilidades#consulta',
  };
}

export async function apiGetSession() {
  if (isStaticHost()) {
    return { user: readLocal(STATIC_USER_KEY, null), oauthConfigured: false };
  }
  const res = await fetch('/api/auth/me');
  if (!res.ok) return { user: null, oauthConfigured: false };
  return res.json();
}

export async function apiSignInGitHubHandle(rawHandle) {
  const handle = String(rawHandle || '').trim().replace(/^@/, '');
  if (!isStaticHost()) {
    const res = await fetch('/api/auth/github-handle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.user;
  }

  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(handle)) {
    throw new Error('Usuario de GitHub inválido.');
  }

  let profile = {
    login: handle,
    name: handle,
    avatar_url: `https://github.com/${encodeURIComponent(handle)}.png`,
    bio: '',
  };

  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`);
    if (res.status === 404) throw new Error(`No encontramos el usuario de GitHub "@${handle}".`);
    if (res.ok) profile = await res.json();
  } catch (err) {
    if (String(err.message).includes('No encontramos')) throw err;
  }

  const prev = readLocal(STATIC_USER_KEY, null);
  const user =
    prev && prev.githubLogin?.toLowerCase() === String(profile.login).toLowerCase()
      ? {
          ...prev,
          githubLogin: profile.login,
          githubName: profile.name || profile.login,
          githubAvatarUrl: profile.avatar_url || prev.githubAvatarUrl,
        }
      : {
          id: `gh_${profile.id || handle}`,
          githubLogin: profile.login,
          githubName: profile.name || profile.login,
          githubAvatarUrl: profile.avatar_url || '',
          username: profile.login,
          name: profile.name || profile.login,
          avatarUrl: profile.avatar_url || '',
          bio: profile.bio || '',
          interests: [],
          readAlertIds: [],
          createdAt: new Date().toISOString(),
        };
  writeLocal(STATIC_USER_KEY, user);
  return user;
}

export async function apiUpdateProfile(patch) {
  if (!isStaticHost()) {
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.user;
  }

  const current = readLocal(STATIC_USER_KEY, null);
  if (!current) throw new Error('Inicia sesión primero.');
  const updated = { ...current, ...patch };
  writeLocal(STATIC_USER_KEY, updated);
  return updated;
}

export async function apiLogout() {
  if (isStaticHost()) {
    localStorage.removeItem(STATIC_USER_KEY);
    return;
  }
  await fetch('/api/auth/logout', { method: 'POST' });
}

export async function apiGetComments(articleId) {
  if (isStaticHost()) {
    const map = readLocal(STATIC_COMMENTS_KEY, {});
    return map[articleId] || [];
  }
  const res = await fetch(`/api/comments/${encodeURIComponent(articleId)}`);
  if (!res.ok) return [];
  const json = await res.json();
  return Array.isArray(json.comments) ? json.comments : [];
}

export async function apiPostComment(articleId, text, currentUser) {
  if (!isStaticHost()) {
    const res = await fetch(`/api/comments/${encodeURIComponent(articleId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.comment;
  }
  const map = readLocal(STATIC_COMMENTS_KEY, {});
  const entry = {
    id: `c_${Date.now()}`,
    text: String(text || '').trim().slice(0, 1200),
    createdAt: new Date().toISOString(),
    author: {
      id: currentUser.id,
      username: currentUser.username,
      name: currentUser.name,
      avatarUrl: currentUser.avatarUrl || '',
    },
  };
  if (!map[articleId]) map[articleId] = [];
  map[articleId].push(entry);
  writeLocal(STATIC_COMMENTS_KEY, map);
  return entry;
}

export async function apiDeleteComment(articleId, commentId) {
  if (!isStaticHost()) {
    const res = await fetch(
      `/api/comments/${encodeURIComponent(articleId)}/${encodeURIComponent(commentId)}`,
      { method: 'DELETE' }
    );
    return res.ok;
  }
  const map = readLocal(STATIC_COMMENTS_KEY, {});
  map[articleId] = (map[articleId] || []).filter((c) => c.id !== commentId);
  writeLocal(STATIC_COMMENTS_KEY, map);
  return true;
}

export async function apiGetForum() {
  if (isStaticHost()) {
    return readLocal(STATIC_FORUM_KEY, defaultForumThreads());
  }
  const res = await fetch('/api/forum');
  if (!res.ok) return [];
  const json = await res.json();
  return Array.isArray(json.threads) ? json.threads : [];
}

export async function apiCreateThread({ title, body, category, tags }, currentUser) {
  if (!isStaticHost()) {
    const res = await fetch('/api/forum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, category, tags }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.thread;
  }
  const list = readLocal(STATIC_FORUM_KEY, defaultForumThreads());
  const thread = {
    id: `th_${Date.now()}`,
    title: String(title || '').trim(),
    body: String(body || '').trim(),
    category: category || 'general',
    tags: tags || [],
    author: {
      id: currentUser.id,
      username: currentUser.username,
      name: currentUser.name,
      avatarUrl: currentUser.avatarUrl || '',
    },
    createdAt: new Date().toISOString(),
    upvotes: [currentUser.id],
    replies: [],
  };
  list.unshift(thread);
  writeLocal(STATIC_FORUM_KEY, list);
  return thread;
}

export async function apiReplyThread(threadId, text, currentUser) {
  if (!isStaticHost()) {
    const res = await fetch(`/api/forum/${encodeURIComponent(threadId)}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json.thread;
  }
  const list = readLocal(STATIC_FORUM_KEY, defaultForumThreads());
  const idx = list.findIndex((th) => th.id === threadId);
  if (idx === -1) throw new Error('Tema no encontrado.');
  list[idx].replies.push({
    id: `rp_${Date.now()}`,
    text: String(text || '').trim(),
    createdAt: new Date().toISOString(),
    author: {
      id: currentUser.id,
      username: currentUser.username,
      name: currentUser.name,
      avatarUrl: currentUser.avatarUrl || '',
    },
  });
  writeLocal(STATIC_FORUM_KEY, list);
  return list[idx];
}

export async function apiUpvoteThread(threadId, currentUser) {
  if (!isStaticHost()) {
    const res = await fetch(`/api/forum/${encodeURIComponent(threadId)}/upvote`, {
      method: 'POST',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.upvotes;
  }
  const list = readLocal(STATIC_FORUM_KEY, defaultForumThreads());
  const th = list.find((item) => item.id === threadId);
  if (!th) return null;
  const uid = currentUser.id;
  th.upvotes = th.upvotes?.includes(uid)
    ? th.upvotes.filter((id) => id !== uid)
    : [...(th.upvotes || []), uid];
  writeLocal(STATIC_FORUM_KEY, list);
  return th.upvotes;
}
