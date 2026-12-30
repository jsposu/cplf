import { isSupabaseConfigured, supabase } from './supabase.js';

export function isStaticHost() {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h.endsWith('.github.io') || h.endsWith('.pages.dev') || h.endsWith('.netlify.app');
}

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    githubLogin: row.github_login || '',
    githubName: row.github_name || '',
    githubAvatarUrl: row.github_avatar_url || '',
    username: row.username,
    name: row.name,
    avatarUrl: row.avatar_url || '',
    bio: row.bio || '',
    interests: Array.isArray(row.interests) ? row.interests : [],
    readAlertIds: Array.isArray(row.read_alert_ids) ? row.read_alert_ids : [],
    createdAt: row.created_at,
  };
}

function mapPublicAuthor(profile, fallbackId = '') {
  if (!profile) {
    return { id: fallbackId, username: 'usuario', name: 'Usuario CPLF', avatarUrl: '' };
  }
  return {
    id: profile.id,
    username: profile.username,
    name: profile.name,
    avatarUrl: profile.avatar_url || '',
  };
}

// ---------- Feeds & Dashboard ----------
function getLiveFeedsUrl() {
  const base = (import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
  return base ? `${base}/functions/v1/cplf-feeds` : '';
}

async function fetchLiveEdgeDashboard({ refresh = false, timeoutMs = 12000 } = {}) {
  const baseUrl = getLiveFeedsUrl();
  if (!baseUrl) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const sep = refresh ? `?refresh=1&t=${Date.now()}` : '';
    const res = await fetch(`${baseUrl}${sep}`, {
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!Array.isArray(json?.news) || json.news.length === 0) return null;
    return json;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function apiGetDashboard({ refresh = false } = {}) {
  if (isStaticHost()) {
    const live = await fetchLiveEdgeDashboard({ refresh });
    if (live) return live;
    const res = await fetch(`./data/dashboard.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const res = await fetch(`/api/dashboard${refresh ? '?refresh=1' : ''}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export async function apiRefreshLiveTelemetry(currentData) {
  if (!isStaticHost()) {
    return apiGetDashboard({ refresh: true });
  }

  // On GitHub Pages, hit the real-time Supabase Edge Function first
  const live = await fetchLiveEdgeDashboard({ refresh: true });
  if (live) return live;

  // Fallback: refresh both the snapshot and CORS-friendly live JSON endpoints
  const [snapRes, vulnRes, ransomRes, kevRes] = await Promise.allSettled([
    fetch(`./data/dashboard.json?t=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    fetch('https://landing.ciac.lat/data/vulnerabilidades-resumen.json').then((r) =>
      r.ok ? r.json() : null
    ),
    fetch('https://landing.ciac.lat/data/ransomware-resumen.json').then((r) =>
      r.ok ? r.json() : null
    ),
    fetch(
      'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json'
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  const base = (snapRes.status === 'fulfilled' && snapRes.value) || currentData || {};
  const next = {
    ...base,
    generatedAt: new Date().toISOString(),
    summary: { ...(base.summary || {}) },
    vulnerabilities: { ...(base.vulnerabilities || {}) },
    ransomware: {
      ...(base.ransomware || {}),
      global: { ...(base.ransomware?.global || {}), kpi: { ...(base.ransomware?.global?.kpi || {}) } },
      latam: { ...(base.ransomware?.latam || {}), kpi: { ...(base.ransomware?.latam?.kpi || {}) } },
    },
  };

  if (vulnRes.status === 'fulfilled' && vulnRes.value) {
    const v = vulnRes.value;
    if (v.diario?.publicadas !== undefined) next.summary.cves24h = Number(v.diario.publicadas);
    if (v.diario?.criticas !== undefined) next.summary.critical24h = Number(v.diario.criticas);
    if (v.semanal?.nuevasKev !== undefined) next.summary.newKev7d = Number(v.semanal.nuevasKev);
    if (v.generado) next.summary.intelUpdatedAt = v.generado;
  }

  if (ransomRes.status === 'fulfilled' && ransomRes.value) {
    const r = ransomRes.value;
    if (r.diario?.total !== undefined) next.ransomware.global.kpi.last24h = Number(r.diario.total);
    if (r.semanal?.total !== undefined) next.ransomware.global.kpi.last7d = Number(r.semanal.total);
    if (r.diario?.latam !== undefined) next.ransomware.latam.kpi.last24h = Number(r.diario.latam);
    if (r.semanal?.latam !== undefined) next.ransomware.latam.kpi.last7d = Number(r.semanal.latam);
  }

  if (kevRes.status === 'fulfilled' && Array.isArray(kevRes.value?.vulnerabilities)) {
    const vulns = kevRes.value.vulnerabilities;
    next.summary.kevTotal = vulns.length;
    next.vulnerabilities.kevRecent = [...vulns]
      .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')))
      .slice(0, 30)
      .map((v) => ({
        cveId: v.cveID,
        vendor: v.vendorProject,
        product: v.product,
        name: v.vulnerabilityName,
        description: v.shortDescription,
        requiredAction: v.requiredAction,
        dateAdded: v.dateAdded,
        dueDate: v.dueDate,
        ransomwareKnown: String(v.knownRansomwareCampaignUse).toLowerCase() === 'known',
      }));
  }

  return next;
}

export async function apiGetCve(rawId, kevRecent = []) {
  const cveId = String(rawId || '').trim().toUpperCase();
  if (!isStaticHost()) {
    const res = await fetch(`/api/cve/${encodeURIComponent(cveId)}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
    return json;
  }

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

// ---------- Real GitHub OAuth 2.0 (PKCE via Supabase Auth) ----------
async function fetchOrCreateProfile(authUser) {
  if (!supabase || !authUser) return null;

  const { data: existing, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error) {
    console.warn('Profile read error:', error.message);
    return null;
  }
  if (existing) return mapProfileRow(existing);

  const meta = authUser.user_metadata || {};
  const ghLogin = String(meta.user_name || meta.preferred_username || 'user').trim();
  const ghName = String(meta.full_name || meta.name || ghLogin || 'Usuario CPLF').trim().slice(0, 60);
  const ghAvatar = String(meta.avatar_url || '');
  const cleanBase = ghLogin.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 22) || `cplf_${authUser.id.slice(0, 6)}`;
  const fallbackUsername = `${cleanBase.slice(0, 17)}_${authUser.id.slice(0, 4)}`;

  let insertRes = await supabase
    .from('profiles')
    .insert({
      id: authUser.id,
      github_login: ghLogin,
      github_name: ghName,
      github_avatar_url: ghAvatar,
      username: cleanBase,
      name: ghName,
      avatar_url: ghAvatar,
    })
    .select('*')
    .single();

  if (insertRes.error && insertRes.error.code === '23505') {
    insertRes = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        github_login: ghLogin,
        github_name: ghName,
        github_avatar_url: ghAvatar,
        username: fallbackUsername,
        name: ghName,
        avatar_url: ghAvatar,
      })
      .select('*')
      .single();
  }

  if (insertRes.error) {
    console.warn('Profile insert error:', insertRes.error.message);
    return null;
  }
  return mapProfileRow(insertRes.data);
}

export async function apiGetSession() {
  if (!supabase) return { user: null, oauthConfigured: false };
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return { user: null, oauthConfigured: isSupabaseConfigured };
  const profile = await fetchOrCreateProfile(data.user);
  return { user: profile, oauthConfigured: isSupabaseConfigured };
}

export function apiOnAuthStateChange(onChange) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_OUT' || !session?.user) {
      onChange(null, event);
      return;
    }
    const profile = await fetchOrCreateProfile(session.user);
    onChange(profile, event);
  });
  return () => data.subscription.unsubscribe();
}

export async function apiSignInWithGitHub() {
  if (!supabase) {
    throw new Error('Supabase Auth no está configurado.');
  }
  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo },
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function apiUpdateProfile(patch) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;
  if (!userId) throw new Error('Inicia sesión con GitHub primero.');

  const dbPatch = { updated_at: new Date().toISOString() };
  if (typeof patch.name === 'string') {
    const clean = patch.name.trim().slice(0, 60);
    if (!clean) throw new Error('El nombre no puede estar vacío.');
    dbPatch.name = clean;
  }
  if (typeof patch.username === 'string') {
    const clean = patch.username.trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_-]{2,28}$/.test(clean)) {
      throw new Error('El usuario debe tener 2–28 caracteres (letras, números, _ o -).');
    }
    dbPatch.username = clean;
  }
  if (patch.avatarUrl !== undefined) {
    const raw = String(patch.avatarUrl || '');
    if (
      raw !== '' &&
      !/^https?:\/\//i.test(raw) &&
      !/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(raw)
    ) {
      throw new Error('La foto debe ser una URL válida (https://) o PNG/JPG/WebP.');
    }
    if (raw.length > 360_000) {
      throw new Error('La imagen es demasiado grande (máximo 350 KB).');
    }
    dbPatch.avatar_url = raw;
  }
  if (typeof patch.bio === 'string') {
    dbPatch.bio = patch.bio.trim().slice(0, 220);
  }
  if (Array.isArray(patch.interests)) {
    dbPatch.interests = [...new Set(patch.interests.map((x) => String(x || '').trim().slice(0, 32)).filter(Boolean))].slice(0, 30);
  }
  if (Array.isArray(patch.readAlertIds)) {
    dbPatch.read_alert_ids = [...new Set(patch.readAlertIds.map((x) => String(x).slice(0, 80)))].slice(-250);
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(dbPatch)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('Ese nombre de usuario ya está en uso.');
    throw new Error(error.message);
  }
  return mapProfileRow(data);
}

export async function apiLogout() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

// ---------- Shared Postgres Comments ----------
export async function apiGetComments(articleId) {
  if (!supabase || !articleId) return [];
  const { data, error } = await supabase
    .from('article_comments')
    .select('id, body, created_at, user_id, profiles(id, username, name, avatar_url)')
    .eq('article_id', articleId)
    .order('created_at', { ascending: true });

  if (error) return [];
  return (data || []).map((row) => ({
    id: row.id,
    text: row.body,
    createdAt: row.created_at,
    author: mapPublicAuthor(row.profiles, row.user_id),
  }));
}

export async function apiPostComment(articleId, text) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;
  if (!userId) throw new Error('Inicia sesión con GitHub para comentar.');

  const { data, error } = await supabase
    .from('article_comments')
    .insert({
      article_id: articleId,
      user_id: userId,
      body: String(text || '').trim().slice(0, 1200),
    })
    .select('id, body, created_at, user_id, profiles(id, username, name, avatar_url)')
    .single();

  if (error) throw new Error(error.message);
  return {
    id: data.id,
    text: data.body,
    createdAt: data.created_at,
    author: mapPublicAuthor(data.profiles, data.user_id),
  };
}

export async function apiDeleteComment(_articleId, commentId) {
  if (!supabase) return false;
  const { error } = await supabase.from('article_comments').delete().eq('id', commentId);
  return !error;
}

// ---------- Shared Postgres Community Forum ----------
function mapThreadRow(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    author: mapPublicAuthor(row.profiles, row.author_id),
    createdAt: row.created_at,
    upvotes: (row.forum_upvotes || []).map((u) => u.user_id),
    replies: [...(row.forum_replies || [])]
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map((r) => ({
        id: r.id,
        text: r.body,
        createdAt: r.created_at,
        author: mapPublicAuthor(r.profiles, r.user_id),
      })),
  };
}

const THREAD_SELECT =
  'id, title, body, category, tags, author_id, created_at, profiles!forum_threads_author_id_fkey(id, username, name, avatar_url), forum_upvotes(user_id), forum_replies(id, body, created_at, user_id, profiles!forum_replies_user_id_fkey(id, username, name, avatar_url))';

export async function apiGetForum() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('forum_threads')
    .select(THREAD_SELECT)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data || []).map(mapThreadRow);
}

export async function apiCreateThread({ title, body, category, tags }) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;
  if (!userId) throw new Error('Inicia sesión con GitHub para crear un tema.');

  const { data: inserted, error } = await supabase
    .from('forum_threads')
    .insert({
      title: String(title || '').trim().slice(0, 120),
      body: String(body || '').trim().slice(0, 3000),
      category: category || 'general',
      tags: Array.isArray(tags) ? tags.slice(0, 5) : [],
      author_id: userId,
    })
    .select(THREAD_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return mapThreadRow(inserted);
}

export async function apiReplyThread(threadId, text) {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;
  if (!userId) throw new Error('Inicia sesión con GitHub para responder.');

  const { error: repErr } = await supabase.from('forum_replies').insert({
    thread_id: threadId,
    user_id: userId,
    body: String(text || '').trim().slice(0, 1500),
  });
  if (repErr) throw new Error(repErr.message);

  const { data: refreshed, error } = await supabase
    .from('forum_threads')
    .select(THREAD_SELECT)
    .eq('id', threadId)
    .single();
  if (error) throw new Error(error.message);
  return mapThreadRow(refreshed);
}

export async function apiUpvoteThread(threadId, currentUser) {
  if (!supabase || !currentUser?.id) return null;
  const userId = currentUser.id;
  const { data: existing } = await supabase
    .from('forum_upvotes')
    .select('thread_id')
    .eq('thread_id', threadId)
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('forum_upvotes')
      .delete()
      .eq('thread_id', threadId)
      .eq('user_id', userId);
  } else {
    await supabase.from('forum_upvotes').insert({ thread_id: threadId, user_id: userId });
  }

  const { data: all } = await supabase
    .from('forum_upvotes')
    .select('user_id')
    .eq('thread_id', threadId);
  return (all || []).map((r) => r.user_id);
}
