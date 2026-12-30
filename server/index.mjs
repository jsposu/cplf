import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchCveDetails, getDashboardData, getHealthInfo } from './feeds.mjs';
import {
  createSession,
  getStore,
  sanitizePublicUser,
  sanitizeSelfUser,
  saveStore,
  upsertGitHubUser,
} from './store.mjs';
import {
  buildClearSessionCookie,
  buildClearStateCookie,
  buildSessionCookie,
  buildStateCookie,
  clearRequestSession,
  fetchGitHubPublicProfile,
  getAuthConfig,
  getRequestUser,
  isValidAvatarUrl,
  readStateCookie,
} from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 8787);
const MAX_BODY_BYTES = 512 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

function redirect(res, location, cookies = []) {
  const headers = { Location: location };
  if (cookies.length) headers['Set-Cookie'] = cookies;
  res.writeHead(302, headers);
  res.end();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        const err = new Error('Payload demasiado grande.');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        const err = new Error('JSON inválido.');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function enrichThread(thread, store) {
  const author = sanitizePublicUser(store.users[thread.authorId]) || {
    id: thread.authorId,
    username: 'anon',
    name: 'Usuario CPLF',
    avatarUrl: '',
  };
  return {
    id: thread.id,
    title: thread.title,
    body: thread.body,
    category: thread.category || 'general',
    tags: Array.isArray(thread.tags) ? thread.tags : [],
    author,
    createdAt: thread.createdAt,
    upvotes: Array.isArray(thread.upvotes) ? thread.upvotes : [],
    replies: (thread.replies || []).map((r) => ({
      id: r.id,
      text: r.text,
      createdAt: r.createdAt,
      author: sanitizePublicUser(store.users[r.userId]) || {
        id: r.userId,
        username: 'anon',
        name: 'Usuario CPLF',
        avatarUrl: '',
      },
    })),
  };
}

async function serveStatic(res, pathname) {
  let safePath = path.normalize(decodeURIComponent(pathname)).replace(/^(\.\.(\/|\\|$))+/, '');
  if (safePath === '/' || safePath === '') safePath = '/index.html';
  let filePath = path.join(DIST_DIR, safePath);

  if (!filePath.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(content);
  } catch {
    try {
      const indexHtml = await fs.readFile(path.join(DIST_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
    } catch {
      sendJson(res, 404, { error: 'Not built yet. Run npm run build first.' });
    }
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const { pathname, searchParams } = url;
  const method = req.method || 'GET';

  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  try {
    // ---------- Health & Dashboard ----------
    if (pathname === '/api/health' && method === 'GET') {
      sendJson(res, 200, getHealthInfo());
      return;
    }

    if (pathname === '/api/dashboard' && method === 'GET') {
      const refresh = searchParams.get('refresh') === '1';
      sendJson(res, 200, await getDashboardData({ refresh }));
      return;
    }

    if (pathname === '/api/news' && method === 'GET') {
      const data = await getDashboardData({ refresh: searchParams.get('refresh') === '1' });
      sendJson(res, 200, { generatedAt: data.generatedAt, news: data.news });
      return;
    }

    if (pathname === '/api/tech' && method === 'GET') {
      const data = await getDashboardData({ refresh: searchParams.get('refresh') === '1' });
      sendJson(res, 200, { generatedAt: data.generatedAt, techNews: data.techNews });
      return;
    }

    if (pathname === '/api/podcasts' && method === 'GET') {
      const data = await getDashboardData({ refresh: searchParams.get('refresh') === '1' });
      sendJson(res, 200, { generatedAt: data.generatedAt, podcasts: data.podcasts });
      return;
    }

    if (pathname === '/api/intel' && method === 'GET') {
      const data = await getDashboardData({ refresh: searchParams.get('refresh') === '1' });
      sendJson(res, 200, {
        generatedAt: data.generatedAt,
        summary: data.summary,
        vulnerabilities: data.vulnerabilities,
        ransomware: data.ransomware,
      });
      return;
    }

    if (pathname.startsWith('/api/cve/') && method === 'GET') {
      sendJson(res, 200, await fetchCveDetails(pathname.slice('/api/cve/'.length)));
      return;
    }

    // ---------- Auth & GitHub SSO ----------
    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getRequestUser(req);
      const { oauthConfigured } = getAuthConfig();
      sendJson(res, 200, { user: sanitizeSelfUser(user), oauthConfigured });
      return;
    }

    if (pathname === '/api/auth/github' && method === 'GET') {
      const cfg = getAuthConfig();
      if (!cfg.oauthConfigured) {
        sendJson(res, 501, {
          error:
            'GitHub OAuth no está configurado en .env. Agrega GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET.',
        });
        return;
      }
      const { state, cookie } = buildStateCookie();
      const authUrl = new URL('https://github.com/login/oauth/authorize');
      authUrl.searchParams.set('client_id', cfg.clientId);
      authUrl.searchParams.set('redirect_uri', `${cfg.appUrl}/api/auth/callback/github`);
      authUrl.searchParams.set('scope', 'read:user');
      authUrl.searchParams.set('state', state);
      redirect(res, authUrl.toString(), [cookie]);
      return;
    }

    if (pathname === '/api/auth/callback/github' && method === 'GET') {
      const cfg = getAuthConfig();
      const code = searchParams.get('code') || '';
      const state = searchParams.get('state') || '';
      const expectedState = readStateCookie(req);

      if (!cfg.oauthConfigured || !code || !state || state !== expectedState) {
        redirect(res, '/?auth_error=oauth_state', [buildClearStateCookie()]);
        return;
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          code,
          redirect_uri: `${cfg.appUrl}/api/auth/callback/github`,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const tokenJson = await tokenRes.json();
      if (!tokenJson.access_token) {
        redirect(res, '/?auth_error=oauth_token', [buildClearStateCookie()]);
        return;
      }

      const profileRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'CPLF-Dashboard/2.0',
        },
        signal: AbortSignal.timeout(10_000),
      });
      const profile = await profileRes.json();
      if (!profile?.login) {
        redirect(res, '/?auth_error=oauth_profile', [buildClearStateCookie()]);
        return;
      }

      const user = upsertGitHubUser({
        githubId: profile.id,
        login: profile.login,
        name: profile.name || profile.login,
        avatarUrl: profile.avatar_url || '',
        bio: profile.bio || '',
      });
      const sessToken = createSession(user.id);
      redirect(res, '/', [buildClearStateCookie(), buildSessionCookie(sessToken)]);
      return;
    }

    if (pathname === '/api/auth/github-handle' && method === 'POST') {
      const body = await readJsonBody(req);
      const profile = await fetchGitHubPublicProfile(body.handle);
      const user = upsertGitHubUser(profile);
      const sessToken = createSession(user.id);
      sendJson(
        res,
        200,
        { user: sanitizeSelfUser(user) },
        { 'Set-Cookie': buildSessionCookie(sessToken) }
      );
      return;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      clearRequestSession(req);
      sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearSessionCookie() });
      return;
    }

    if (pathname === '/api/profile' && method === 'PATCH') {
      const user = getRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: 'Inicia sesión primero.' });
        return;
      }
      const body = await readJsonBody(req);
      const store = getStore();

      if (typeof body.name === 'string') {
        const cleanName = body.name.trim().slice(0, 60);
        if (!cleanName) {
          sendJson(res, 400, { error: 'El nombre no puede estar vacío.' });
          return;
        }
        user.name = cleanName;
      }

      if (typeof body.username === 'string') {
        const cleanUser = body.username.trim().replace(/^@/, '');
        if (!/^[a-zA-Z0-9_-]{2,28}$/.test(cleanUser)) {
          sendJson(res, 400, {
            error: 'El usuario debe tener 2–28 caracteres (letras, números, _ o -).',
          });
          return;
        }
        const conflict = Object.values(store.users).find(
          (u) => u.id !== user.id && String(u.username || '').toLowerCase() === cleanUser.toLowerCase()
        );
        if (conflict) {
          sendJson(res, 409, { error: 'Ese nombre de usuario ya está en uso.' });
          return;
        }
        user.username = cleanUser;
      }

      if (body.avatarUrl !== undefined) {
        if (!isValidAvatarUrl(body.avatarUrl)) {
          sendJson(res, 400, {
            error: 'La foto debe ser una URL válida (https://) o una imagen PNG/JPG/WebP menor a 350 KB.',
          });
          return;
        }
        user.avatarUrl = body.avatarUrl || '';
      }

      if (typeof body.bio === 'string') {
        user.bio = body.bio.trim().slice(0, 220);
      }

      if (Array.isArray(body.interests)) {
        const unique = [];
        const seen = new Set();
        for (const item of body.interests) {
          const clean = String(item || '').trim().slice(0, 32);
          if (!clean) continue;
          const low = clean.toLowerCase();
          if (!seen.has(low)) {
            seen.add(low);
            unique.push(clean);
          }
          if (unique.length >= 30) break;
        }
        user.interests = unique;
      }

      if (Array.isArray(body.readAlertIds)) {
        user.readAlertIds = [...new Set(body.readAlertIds.map((id) => String(id).slice(0, 80)))].slice(-250);
      }

      user.updatedAt = new Date().toISOString();
      saveStore();
      sendJson(res, 200, { user: sanitizeSelfUser(user) });
      return;
    }

    // ---------- Article Comments ----------
    const commentDeleteMatch = pathname.match(/^\/api\/comments\/([^/]+)\/([^/]+)$/);
    if (commentDeleteMatch && method === 'DELETE') {
      const user = getRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: 'Inicia sesión primero.' });
        return;
      }
      const articleId = decodeURIComponent(commentDeleteMatch[1]);
      const commentId = decodeURIComponent(commentDeleteMatch[2]);
      const store = getStore();
      const list = store.articleComments[articleId] || [];
      const target = list.find((c) => c.id === commentId);
      if (!target) {
        sendJson(res, 404, { error: 'Comentario no encontrado.' });
        return;
      }
      if (target.userId !== user.id) {
        sendJson(res, 403, { error: 'Solo puedes borrar tus propios comentarios.' });
        return;
      }
      store.articleComments[articleId] = list.filter((c) => c.id !== commentId);
      saveStore();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname.startsWith('/api/comments/')) {
      const articleId = decodeURIComponent(pathname.slice('/api/comments/'.length));
      const store = getStore();
      if (method === 'GET') {
        const raw = store.articleComments[articleId] || [];
        const comments = raw.map((c) => ({
          id: c.id,
          text: c.text,
          createdAt: c.createdAt,
          author: sanitizePublicUser(store.users[c.userId]) || {
            id: c.userId,
            username: 'anon',
            name: 'Usuario CPLF',
            avatarUrl: '',
          },
        }));
        sendJson(res, 200, { comments });
        return;
      }
      if (method === 'POST') {
        const user = getRequestUser(req);
        if (!user) {
          sendJson(res, 401, { error: 'Inicia sesión con GitHub para comentar.' });
          return;
        }
        const body = await readJsonBody(req);
        const text = String(body.text || '').trim().slice(0, 1200);
        if (!text) {
          sendJson(res, 400, { error: 'Escribe un comentario.' });
          return;
        }
        const entry = {
          id: `c_${crypto.randomBytes(6).toString('hex')}`,
          userId: user.id,
          text,
          createdAt: new Date().toISOString(),
        };
        if (!store.articleComments[articleId]) store.articleComments[articleId] = [];
        store.articleComments[articleId].push(entry);
        saveStore();
        sendJson(res, 201, {
          comment: {
            ...entry,
            author: sanitizePublicUser(user),
          },
        });
        return;
      }
    }

    // ---------- Community Forum ----------
    if (pathname === '/api/forum' && method === 'GET') {
      const store = getStore();
      const threads = [...store.forumThreads]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map((th) => enrichThread(th, store));
      sendJson(res, 200, { threads });
      return;
    }

    if (pathname === '/api/forum' && method === 'POST') {
      const user = getRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: 'Inicia sesión con GitHub para crear un tema.' });
        return;
      }
      const body = await readJsonBody(req);
      const title = String(body.title || '').trim().slice(0, 120);
      const content = String(body.body || '').trim().slice(0, 3000);
      const category = ['alertas', 'hardware', 'linux', 'homelab', 'general'].includes(body.category)
        ? body.category
        : 'general';
      const tags = Array.isArray(body.tags)
        ? body.tags.map((x) => String(x || '').trim().slice(0, 24)).filter(Boolean).slice(0, 5)
        : [];
      if (title.length < 4 || content.length < 6) {
        sendJson(res, 400, { error: 'Agrega un título y contenido más descriptivo.' });
        return;
      }
      const store = getStore();
      const thread = {
        id: `th_${crypto.randomBytes(6).toString('hex')}`,
        title,
        body: content,
        category,
        tags,
        authorId: user.id,
        createdAt: new Date().toISOString(),
        upvotes: [user.id],
        replies: [],
      };
      store.forumThreads.unshift(thread);
      saveStore();
      sendJson(res, 201, { thread: enrichThread(thread, store) });
      return;
    }

    const forumReplyMatch = pathname.match(/^\/api\/forum\/([^/]+)\/reply$/);
    if (forumReplyMatch && method === 'POST') {
      const user = getRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: 'Inicia sesión con GitHub para responder.' });
        return;
      }
      const threadId = decodeURIComponent(forumReplyMatch[1]);
      const body = await readJsonBody(req);
      const text = String(body.text || '').trim().slice(0, 1500);
      if (!text) {
        sendJson(res, 400, { error: 'Escribe una respuesta.' });
        return;
      }
      const store = getStore();
      const thread = store.forumThreads.find((th) => th.id === threadId);
      if (!thread) {
        sendJson(res, 404, { error: 'Tema no encontrado.' });
        return;
      }
      const reply = {
        id: `rp_${crypto.randomBytes(6).toString('hex')}`,
        userId: user.id,
        text,
        createdAt: new Date().toISOString(),
      };
      thread.replies.push(reply);
      saveStore();
      sendJson(res, 201, { thread: enrichThread(thread, store) });
      return;
    }

    const forumUpvoteMatch = pathname.match(/^\/api\/forum\/([^/]+)\/upvote$/);
    if (forumUpvoteMatch && method === 'POST') {
      const user = getRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: 'Inicia sesión con GitHub para votar.' });
        return;
      }
      const threadId = decodeURIComponent(forumUpvoteMatch[1]);
      const store = getStore();
      const thread = store.forumThreads.find((th) => th.id === threadId);
      if (!thread) {
        sendJson(res, 404, { error: 'Tema no encontrado.' });
        return;
      }
      if (!Array.isArray(thread.upvotes)) thread.upvotes = [];
      if (thread.upvotes.includes(user.id)) {
        thread.upvotes = thread.upvotes.filter((id) => id !== user.id);
      } else {
        thread.upvotes.push(user.id);
      }
      saveStore();
      sendJson(res, 200, { upvotes: thread.upvotes });
      return;
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'API route not found' });
      return;
    }

    await serveStatic(res, pathname);
  } catch (err) {
    const code = Number(err.statusCode) || 500;
    sendJson(res, code, { error: err.message || 'Internal server error' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`CPLF server running at http://localhost:${PORT}`);
  getDashboardData().catch((err) => console.warn('Initial warm failed:', err.message));
});
