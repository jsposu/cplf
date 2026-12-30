import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const SYSTEM_USER_ID = 'cplf-mod';

function defaultStore() {
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 22 * 3600 * 1000).toISOString();

  return {
    users: {
      [SYSTEM_USER_ID]: {
        id: SYSTEM_USER_ID,
        githubId: null,
        githubLogin: 'cplf-community',
        username: 'cplf-mod',
        name: 'Equipo CPLF',
        avatarUrl: '',
        githubName: 'Equipo CPLF',
        githubAvatarUrl: '',
        bio: 'Moderación comunitaria de CPLF — Ciber pa los frenes.',
        interests: ['Ubiquiti', 'Apache', 'Linux', 'Cisco'],
        readAlertIds: [],
        createdAt: dayAgo,
        updatedAt: dayAgo,
      },
    },
    sessions: {},
    articleComments: {},
    forumThreads: [
      {
        id: 'thread-homelab-stack',
        title: '¿Qué hardware y software usan en su homelab o trabajo?',
        body: 'Comparte tu stack (Ubiquiti, Cisco, MikroTik, Nginx, Apache, Linux, Windows Server...) para ver qué tecnologías vigilar más de cerca cuando salen parches críticos.',
        category: 'homelab',
        tags: ['Ubiquiti', 'Linux', 'Docker'],
        authorId: SYSTEM_USER_ID,
        createdAt: earlier,
        upvotes: [],
        replies: [
          {
            id: 'reply-seed-1',
            userId: SYSTEM_USER_ID,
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
        authorId: SYSTEM_USER_ID,
        createdAt: dayAgo,
        upvotes: [],
        replies: [],
      },
    ],
  };
}

let state = null;

function ensureLoaded() {
  if (state) return state;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      state = {
        ...defaultStore(),
        ...raw,
        users: { ...defaultStore().users, ...(raw.users || {}) },
        sessions: raw.sessions || {},
        articleComments: raw.articleComments || {},
        forumThreads:
          Array.isArray(raw.forumThreads) && raw.forumThreads.length > 0
            ? raw.forumThreads
            : defaultStore().forumThreads,
      };
    } else {
      state = defaultStore();
      saveStore();
    }
  } catch (err) {
    console.warn('Failed to load store, starting fresh:', err.message);
    state = defaultStore();
  }
  return state;
}

export function saveStore() {
  const current = ensureLoaded();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(current, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getStore() {
  return ensureLoaded();
}

export function sanitizePublicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    avatarUrl: user.avatarUrl || '',
    isSystem: user.id === SYSTEM_USER_ID,
  };
}

export function sanitizeSelfUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    githubLogin: user.githubLogin || '',
    githubName: user.githubName || '',
    githubAvatarUrl: user.githubAvatarUrl || '',
    username: user.username,
    name: user.name,
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    interests: Array.isArray(user.interests) ? user.interests : [],
    readAlertIds: Array.isArray(user.readAlertIds) ? user.readAlertIds : [],
    createdAt: user.createdAt,
  };
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function createSession(userId) {
  const store = ensureLoaded();
  const token = crypto.randomBytes(32).toString('base64url');
  store.sessions[hashToken(token)] = {
    userId,
    createdAt: new Date().toISOString(),
  };
  saveStore();
  return token;
}

export function getUserBySessionToken(token) {
  if (!token) return null;
  const store = ensureLoaded();
  const sess = store.sessions[hashToken(token)];
  if (!sess) return null;
  return store.users[sess.userId] || null;
}

export function deleteSession(token) {
  if (!token) return;
  const store = ensureLoaded();
  const key = hashToken(token);
  if (store.sessions[key]) {
    delete store.sessions[key];
    saveStore();
  }
}

export function upsertGitHubUser({ githubId, login, name, avatarUrl, bio }) {
  const store = ensureLoaded();
  const normalizedLogin = String(login || '').trim().toLowerCase();
  let existing = Object.values(store.users).find(
    (u) =>
      (githubId && u.githubId && String(u.githubId) === String(githubId)) ||
      (normalizedLogin && String(u.githubLogin || '').toLowerCase() === normalizedLogin)
  );

  const now = new Date().toISOString();
  if (existing) {
    // Keep user's customized name/username/avatar/interests, update GitHub reference fields
    existing.githubId = githubId || existing.githubId;
    existing.githubLogin = login || existing.githubLogin;
    existing.githubName = name || existing.githubName || login;
    existing.githubAvatarUrl = avatarUrl || existing.githubAvatarUrl || '';
    if (!existing.avatarUrl && avatarUrl) existing.avatarUrl = avatarUrl;
    if (!existing.name && name) existing.name = name;
    existing.updatedAt = now;
    saveStore();
    return existing;
  }

  let candidateUsername = String(login || 'user')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24) || 'user';
  const taken = new Set(Object.values(store.users).map((u) => String(u.username || '').toLowerCase()));
  let suffix = 1;
  while (taken.has(candidateUsername.toLowerCase())) {
    candidateUsername = `${login.slice(0, 20)}${suffix}`;
    suffix += 1;
  }

  const user = {
    id: `u_${crypto.randomBytes(8).toString('hex')}`,
    githubId: githubId || null,
    githubLogin: login || candidateUsername,
    githubName: name || login || candidateUsername,
    githubAvatarUrl: avatarUrl || '',
    username: candidateUsername,
    name: name || login || candidateUsername,
    avatarUrl: avatarUrl || '',
    bio: typeof bio === 'string' ? bio.slice(0, 220) : '',
    interests: [],
    readAlertIds: [],
    createdAt: now,
    updatedAt: now,
  };
  store.users[user.id] = user;
  saveStore();
  return user;
}
