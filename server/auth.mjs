import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { deleteSession, getUserBySessionToken } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '../.env');

const SESSION_COOKIE = 'cplf_session';
const OAUTH_STATE_COOKIE = 'cplf_oauth_state';

function loadDotEnv() {
  try {
    if (!fs.existsSync(ENV_PATH)) return;
    const raw = fs.readFileSync(ENV_PATH, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  } catch (err) {
    console.warn('Could not read .env:', err.message);
  }
}

loadDotEnv();

export function getAuthConfig() {
  const clientId = process.env.GITHUB_CLIENT_ID || '';
  const clientSecret = process.env.GITHUB_CLIENT_SECRET || '';
  const appUrl = (process.env.APP_URL || `http://localhost:${process.env.PORT || 8787}`).replace(/\/$/, '');
  return {
    clientId,
    clientSecret,
    appUrl,
    oauthConfigured: Boolean(clientId && clientSecret),
  };
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    cookies[k] = decodeURIComponent(v);
  }
  return cookies;
}

export function getRequestUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  return getUserBySessionToken(token);
}

export function buildSessionCookie(token) {
  const maxAge = 30 * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function buildClearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function buildStateCookie() {
  const state = crypto.randomBytes(16).toString('hex');
  return {
    state,
    cookie: `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
  };
}

export function readStateCookie(req) {
  return parseCookies(req)[OAUTH_STATE_COOKIE] || '';
}

export function buildClearStateCookie() {
  return `${OAUTH_STATE_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function clearRequestSession(req) {
  const cookies = parseCookies(req);
  deleteSession(cookies[SESSION_COOKIE]);
}

export function isValidAvatarUrl(raw) {
  if (raw === '' || raw === null || raw === undefined) return true;
  if (typeof raw !== 'string') return false;
  if (raw.length > 360_000) return false;
  if (/^https?:\/\//i.test(raw)) return true;
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) return true;
  return false;
}

export async function fetchGitHubPublicProfile(rawHandle) {
  const handle = String(rawHandle || '').trim().replace(/^@/, '');
  if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(handle)) {
    const err = new Error('Usuario de GitHub inválido.');
    err.statusCode = 400;
    throw err;
  }

  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`, {
      headers: {
        'User-Agent': 'CPLF-Dashboard/2.0',
        Accept: 'application/vnd.github+json',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (res.status === 404) {
      const err = new Error(`No encontramos el usuario de GitHub "@${handle}".`);
      err.statusCode = 404;
      throw err;
    }

    if (res.ok) {
      const profile = await res.json();
      return {
        githubId: profile.id,
        login: profile.login || handle,
        name: profile.name || profile.login || handle,
        avatarUrl: profile.avatar_url || `https://github.com/${handle}.png`,
        bio: profile.bio || '',
      };
    }
  } catch (err) {
    if (err.statusCode === 404 || err.statusCode === 400) throw err;
    // Rate-limit or network fallback to GitHub's public avatar URL
  }

  return {
    githubId: null,
    login: handle,
    name: handle,
    avatarUrl: `https://github.com/${encodeURIComponent(handle)}.png`,
    bio: '',
  };
}
