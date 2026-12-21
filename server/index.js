import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://ngovibol.github.io';
const API_BASE_URL = process.env.API_BASE_URL || '';
const DATA_DIR = process.env.DATA_DIR || './data';
const TOKEN_FILE = path.join(DATA_DIR, 'tokens.enc');
const KEY = process.env.TOKEN_ENCRYPTION_KEY;
const STATE_SECRET = process.env.STATE_SECRET;
const META_VERSION = process.env.META_GRAPH_VERSION || 'v23.0';

if (!KEY || !STATE_SECRET) {
  console.error('Missing TOKEN_ENCRYPTION_KEY or STATE_SECRET. Refusing to start.');
  process.exit(1);
}
if (Buffer.from(KEY, 'hex').length !== 32) {
  console.error('TOKEN_ENCRYPTION_KEY must be 64 hexadecimal characters (32 bytes).');
  process.exit(1);
}

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(KEY, 'hex'), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return JSON.stringify({ iv: iv.toString('hex'), tag: cipher.getAuthTag().toString('hex'), body: body.toString('hex') });
}
function decrypt(value) {
  const data = JSON.parse(value);
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(KEY, 'hex'), Buffer.from(data.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(data.tag, 'hex'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(data.body, 'hex')), decipher.final()]).toString('utf8'));
}
function readTokens() {
  try { return decrypt(fs.readFileSync(TOKEN_FILE, 'utf8')); } catch { return {}; }
}
function writeTokens(tokens) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temp = TOKEN_FILE + '.tmp';
  fs.writeFileSync(temp, encrypt(tokens), { mode: 0o600 });
  fs.renameSync(temp, TOKEN_FILE);
}
function signState(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', STATE_SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}
function verifyState(value) {
  const [data, sig] = String(value || '').split('.');
  if (!data || !sig) throw new Error('Invalid OAuth state');
  const expected = crypto.createHmac('sha256', STATE_SECRET).update(data).digest();
  const actual = Buffer.from(sig, 'base64url');
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) throw new Error('Invalid OAuth state');
  const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  if (payload.exp < Date.now()) throw new Error('OAuth state expired');
  return payload;
}
function redirectUri(provider) { return API_BASE_URL.replace(/\/$/, '') + '/api/oauth/' + provider + '/callback'; }
function required(name) { if (!process.env[name]) throw new Error('Server configuration missing: ' + name); return process.env[name]; }
function makeAuthUrl(provider, params) {
  const url = new URL(params.endpoint);
  for (const [k, v] of Object.entries(params.query)) if (v !== undefined && v !== '') url.searchParams.set(k, v);
  return url.toString();
}
async function postForm(url, values, headers = {}) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v !== undefined && v !== null) body.set(k, String(v));
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...headers }, body });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error_description || data.error?.message || data.error || 'OAuth request failed');
  return data;
}
async function ensureFresh(provider, tokens) {
  const saved = tokens[provider];
  if (!saved?.access_token) return null;
  if (!saved.expires_at || saved.expires_at > Date.now() + 5 * 60 * 1000) return saved.access_token;
  let refreshed;
  if (provider === 'tiktok' && saved.refresh_token) {
    refreshed = await postForm('https://open.tiktokapis.com/v2/oauth/token/', {
      client_key: required('TIKTOK_CLIENT_KEY'), client_secret: required('TIKTOK_CLIENT_SECRET'),
      grant_type: 'refresh_token', refresh_token: saved.refresh_token
    });
    refreshed = refreshed.data || refreshed;
  } else if (provider === 'youtube' && saved.refresh_token) {
    refreshed = await postForm('https://oauth2.googleapis.com/token', {
      client_id: required('GOOGLE_CLIENT_ID'), client_secret: required('GOOGLE_CLIENT_SECRET'),
      grant_type: 'refresh_token', refresh_token: saved.refresh_token
    });
  } else {
    throw new Error(provider + ' authorization expired. Please reconnect this account.');
  }
  tokens[provider] = { ...saved, ...refreshed, expires_at: refreshed.expires_in ? Date.now() + Number(refreshed.expires_in) * 1000 : saved.expires_at };
  writeTokens(tokens);
  return tokens[provider].access_token;
}
async function getJson(url, token) {
  const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
  const data = await response.json();
  if (!response.ok || data.error) throw new Error(data.error?.message || data.error_description || 'Platform API request failed');
  return data;
}

app.get('/health', (_req, res) => res.json({ ok: true, service: 'social-media-growth-booster-api' }));
app.get('/api/status', (_req, res) => {
  const saved = readTokens();
  res.json({
    providers: {
      tiktok: { configured: Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET), connected: Boolean(saved.tiktok?.access_token) },
      youtube: { configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), connected: Boolean(saved.youtube?.access_token) },
      facebook: { configured: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET), connected: Boolean(saved.facebook?.access_token) }
    }
  });
});

app.get('/api/oauth/:provider/start', (req, res) => {
  try {
    const provider = req.params.provider;
    const state = signState({ provider, exp: Date.now() + 10 * 60 * 1000 });
    let url;
    if (provider === 'tiktok') {
      url = makeAuthUrl(provider, { endpoint: 'https://www.tiktok.com/v2/auth/authorize/', query: {
        client_key: required('TIKTOK_CLIENT_KEY'), response_type: 'code', scope: 'user.info.basic,user.info.profile,user.info.stats,video.list',
        redirect_uri: redirectUri(provider), state
      }});
    } else if (provider === 'youtube') {
      url = makeAuthUrl(provider, { endpoint: 'https://accounts.google.com/o/oauth2/v2/auth', query: {
        client_id: required('GOOGLE_CLIENT_ID'), redirect_uri: redirectUri(provider), response_type: 'code',
        scope: 'https://www.googleapis.com/auth/youtube.readonly', access_type: 'offline', prompt: 'consent', state
      }});
    } else if (provider === 'facebook') {
      url = makeAuthUrl(provider, { endpoint: 'https://www.facebook.com/' + META_VERSION + '/dialog/oauth', query: {
        client_id: required('META_APP_ID'), redirect_uri: redirectUri(provider), response_type: 'code',
        scope: 'pages_show_list,pages_read_engagement,read_insights', state
      }});
    } else return res.status(404).json({ error: 'Unknown provider' });
    res.redirect(url);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

app.get('/api/oauth/:provider/callback', async (req, res) => {
  try {
    const provider = req.params.provider;
    const state = verifyState(req.query.state);
    if (state.provider !== provider) throw new Error('OAuth provider mismatch');
    if (req.query.error) throw new Error(String(req.query.error_description || req.query.error));
    const code = String(req.query.code || '');
    if (!code) throw new Error('Authorization code was not returned by the provider');
    let token;
    if (provider === 'tiktok') {
      token = await postForm('https://open.tiktokapis.com/v2/oauth/token/', {
        client_key: required('TIKTOK_CLIENT_KEY'), client_secret: required('TIKTOK_CLIENT_SECRET'),
        code, grant_type: 'authorization_code', redirect_uri: redirectUri(provider)
      });
      token = token.data || token;
    } else if (provider === 'youtube') {
      token = await postForm('https://oauth2.googleapis.com/token', {
        code, client_id: required('GOOGLE_CLIENT_ID'), client_secret: required('GOOGLE_CLIENT_SECRET'),
        redirect_uri: redirectUri(provider), grant_type: 'authorization_code'
      });
    } else if (provider === 'facebook') {
      const url = new URL('https://graph.facebook.com/' + META_VERSION + '/oauth/access_token');
      url.searchParams.set('client_id', required('META_APP_ID'));
      url.searchParams.set('client_secret', required('META_APP_SECRET'));
      url.searchParams.set('redirect_uri', redirectUri(provider));
      url.searchParams.set('code', code);
      const response = await fetch(url);
      token = await response.json();
      if (!response.ok || token.error) throw new Error(token.error?.message || 'Facebook token exchange failed');
      const longUrl = new URL('https://graph.facebook.com/' + META_VERSION + '/oauth/access_token');
      longUrl.searchParams.set('grant_type', 'fb_exchange_token');
      longUrl.searchParams.set('client_id', required('META_APP_ID'));
      longUrl.searchParams.set('client_secret', required('META_APP_SECRET'));
      longUrl.searchParams.set('fb_exchange_token', token.access_token);
      const longResponse = await fetch(longUrl);
      const longToken = await longResponse.json();
      if (longResponse.ok && longToken.access_token) token = longToken;
    }
    const allTokens = readTokens();
    allTokens[provider] = {
      access_token: token.access_token,
      refresh_token: token.refresh_token || allTokens[provider]?.refresh_token || null,
      expires_at: token.expires_in ? Date.now() + Number(token.expires_in) * 1000 : null,
      token_type: token.token_type || 'Bearer',
      connected_at: new Date().toISOString()
    };
    if (!allTokens[provider].access_token) throw new Error('Provider did not return an access token');
    writeTokens(allTokens);
    res.redirect(FRONTEND_URL + '/social-media-growth-booster/?connected=' + provider);
  } catch (error) {
    res.redirect(FRONTEND_URL + '/social-media-growth-booster/?oauth_error=' + encodeURIComponent(error.message));
  }
});

app.get('/api/metrics', async (_req, res) => {
  const tokens = readTokens();
  const result = {};
  try {
    if (tokens.youtube?.access_token) {
      const ytToken = await ensureFresh('youtube', tokens);
      const data = await getJson('https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&mine=true', ytToken);
      const channel = data.items?.[0];
      result.youtube = channel ? { channel: channel.snippet?.title, views: Number(channel.statistics?.viewCount || 0), followers: Number(channel.statistics?.subscriberCount || 0), videos: Number(channel.statistics?.videoCount || 0) } : null;
    }
    if (tokens.tiktok?.access_token) {
      const ttToken = await ensureFresh('tiktok', tokens);
      const data = await getJson('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,follower_count,likes_count,video_count', ttToken);
      const user = data.data?.user;
      result.tiktok = user ? { channel: user.display_name, followers: Number(user.follower_count || 0), likes: Number(user.likes_count || 0), videos: Number(user.video_count || 0) } : null;
    }
    if (tokens.facebook?.access_token) {
      const response = await fetch('https://graph.facebook.com/' + META_VERSION + '/me/accounts?fields=name,followers_count,fan_count&access_token=' + encodeURIComponent(tokens.facebook.access_token));
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error?.message || 'Facebook API request failed');
      result.facebook = (data.data || []).map(page => ({ page: page.name, followers: Number(page.followers_count || page.fan_count || 0), pageId: page.id, pageAccessToken: undefined }));
    }
  } catch (error) { return res.status(502).json({ error: error.message, partial: result }); }
  res.json({ metrics: result, note: 'Metrics are limited to fields and permissions approved by each platform.' });
});

app.listen(PORT, () => console.log('Social Media Growth Booster API listening on ' + PORT));
