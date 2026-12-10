// Мини-сервер блога: статика + JSON API, без зависимостей.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const UPLOADS = path.join(ROOT, 'uploads');
const POSTS_FILE = path.join(DATA, 'posts.json');
const CONFIG_FILE = path.join(DATA, 'config.json');
const PORT = process.env.PORT || 3000;
const MAX_BODY = 12 * 1024 * 1024;
const SESSION_TTL = 24 * 60 * 60 * 1000;
const MAX_GALLERY_FILES = 500;
const MAX_GALLERY_BYTES = 500 * 1024 * 1024;

// Get base URL from config or default
function getBaseUrl(cfg) {
  if (cfg && cfg.baseUrl) return cfg.baseUrl.replace(/\/$/, '');
  return `http://localhost:${PORT}`;
}
const FONTS = ['ibm-plex-mono', 'inter', 'roboto', 'montserrat', 'playfair', 'space-grotesk', 'lora', 'oswald', 'merriweather', 'source-serif-4', 'dm-mono', 'courier-prime', 'archivo', 'bebas-neue', 'cormorant-garamond', 'jetbrains-mono'];
const ANIMS = ['none', 'grid', 'dots', 'cursor'];

fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });
if (!fs.existsSync(POSTS_FILE)) fs.writeFileSync(POSTS_FILE, '[]');

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, d) => {
  const tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, f);
};
const getConfig = () => readJSON(CONFIG_FILE, null);
const getLang = () => { const c = getConfig(); return c && c.lang === 'ru' ? 'ru' : 'en'; };
const hashPassword = (pw, salt, slug) => crypto.scryptSync(pw, salt + ':' + slug, 64).toString('hex');
const verifyPassword = (pw, cfg) =>
  crypto.timingSafeEqual(crypto.scryptSync(pw, cfg.salt + ':' + cfg.slug, 64), Buffer.from(cfg.hash, 'hex'));

const sessions = new Map();
const loginFails = new Map();
const recoverFails = new Map();
const RECOVERY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const UPLOAD_URL_RE = /^\/uploads\/[\w.-]+\.(?:jpe?g|png|webp|gif)$/i;
const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const CSRF_TTL = 10 * 60 * 1000;
const csrfTokens = new Map();
const makeCsrf = () => crypto.randomBytes(16).toString('hex');
function csrfToken(sid) {
  const token = makeCsrf();
  csrfTokens.set(sid, { token, until: Date.now() + CSRF_TTL });
  return token;
}
function verifyCsrf(sid, token) {
  if (!sid || !token) return false;
  const rec = csrfTokens.get(sid);
  if (!rec || rec.until < Date.now()) { csrfTokens.delete(sid); return false; }
  return rec.token === token;
}
function checkCsrf(req, res) {
  const sid = cookies(req).sid;
  const token = req.headers['x-csrf-token'] || cookies(req).csrf;
  if (!verifyCsrf(sid, token)) {
    send(res, 403, { error: 'CSRF token mismatch' });
    return false;
  }
  return true;
}
function gcCsrf() {
  const now = Date.now();
  for (const [sid, rec] of csrfTokens) if (rec.until < now) csrfTokens.delete(sid);
}
setInterval(gcCsrf, CSRF_TTL);
const makeRecovery = () => {
  const b = crypto.randomBytes(16);
  let s = '';
  for (const n of b) s += RECOVERY_CHARS[n % RECOVERY_CHARS.length];
  return s.match(/.{4}/g).join('-');
};
const hashRecovery = (code, salt, slug) => crypto.scryptSync(normCode(code), salt + ':' + slug, 64).toString('hex');

function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1));
  });
  return out;
}
function isAuthed(req) {
  const sid = cookies(req).sid;
  if (!sid) return false;
  const exp = sessions.get(sid);
  if (!exp || exp < Date.now()) { sessions.delete(sid); return false; }
  return true;
}
function startSession(req, res, send) {
  const sid = crypto.randomBytes(32).toString('hex');
  sessions.set(sid, Date.now() + SESSION_TTL);
  const token = csrfToken(sid);
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `sid=${sid}; HttpOnly; Path=/api; SameSite=Strict; Max-Age=86400${secure}`,
    `csrf=${token}; HttpOnly; Path=/api; SameSite=Strict; Max-Age=600${secure}`,
  ]);
  res.setHeader('X-CSRF-Token', token);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', c => {
      body += c;
      if (body.length > MAX_BODY) { reject(new Error('Слишком большой запрос')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch { reject(new Error('Некорректный JSON')); }
    });
    req.on('error', reject);
  });
}
function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
const clean = s => typeof s === 'string' ? s.trim() : '';
const HEX = /^#[0-9a-f]{6}$/i;

function escapeXml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[s]));
}

function stripHtml(str) {
  return String(str)
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function cleanTheme(t = {}) {
  t = t || {};
  return {
    bg: HEX.test(t.bg) ? t.bg : '#ffffff',
    text: HEX.test(t.text) ? t.text : '#111111',
    font: FONTS.includes(t.font) ? t.font : 'ibm-plex-mono',
    animation: ANIMS.includes(t.animation) ? t.animation : 'none',
  };
}
function siteData(cfg) {
  return {
    name: cfg ? clean(cfg.name).slice(0, 60) : '',
    tagline: cfg ? clean(cfg.tagline).slice(0, 160) : '',
    footer: cfg ? clean(cfg.footer).slice(0, 160) : '',
    icon: cfg && UPLOAD_URL_RE.test(String(cfg.icon || '')) ? cfg.icon : '',
    theme: cleanTheme(cfg && cfg.theme),
    lang: cfg && cfg.lang === 'ru' ? 'ru' : 'en',
    baseUrl: cfg && cfg.baseUrl ? cfg.baseUrl : '',
  };
}
const IMAGE_MAGIC = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
  webp: [0x52, 0x49, 0x46, 0x46],
  gif: [0x47, 0x49, 0x46],
};
function isValidImage(buf, ext) {
  const magic = IMAGE_MAGIC[ext];
  if (!magic) return false;
  if (buf.length < magic.length) return false;
  for (let i = 0; i < magic.length; i++) if (buf[i] !== magic[i]) return false;
  if (ext === 'webp' && buf.length >= 12) {
    return buf.toString('ascii', 8, 12) === 'WEBP';
  }
  return true;
}

async function api(req, res, method, pathname) {
  if (method === 'GET' && pathname === '/api/status')
    return send(res, 200, { setup: !!getConfig(), lang: getLang() });

  if (method === 'GET' && (pathname === '/api/site' || pathname === '/api/settings'))
    return send(res, 200, siteData(getConfig()));

  if (method === 'POST' && pathname === '/api/setup') {
    if (getConfig()) return send(res, 403, { error: 'Блог уже настроен' });
    const body = await readBody(req);
    const slug = String(body.slug || '').toLowerCase();
    const password = String(body.password || '');
    if (!/^[a-z0-9][a-z0-9-]{5,31}$/.test(slug) || ['api', 'admin', 'setup', 'index'].includes(slug))
      return send(res, 400, { error: 'Адрес: 6–32 символа (a-z, 0-9, дефис), не служебное слово' });
    if (password.length < 8)
      return send(res, 400, { error: 'Пароль должен быть не короче 8 символов' });
    const salt = crypto.randomBytes(16).toString('hex');
    const recoveryCode = makeRecovery();
    const recoverySalt = crypto.randomBytes(16).toString('hex');
    writeJSON(CONFIG_FILE, {
      slug, salt,
      hash: hashPassword(password, salt, slug),
      recoverySalt,
      recoveryHash: hashRecovery(recoveryCode, recoverySalt, slug),
      lang: 'en',
      createdAt: new Date().toISOString(),
    });
    try { fs.unlinkSync(path.join(DATA, 'admin.json')); } catch {}
    startSession(req, res, send);
    return send(res, 201, { ok: true, adminUrl: '/admin/' + slug, recoveryCode });
  }

  if (method === 'GET' && pathname === '/api/posts') {
    const qs = (req.url || '').split('?')[1] || '';
    const params = new URLSearchParams(qs);
    const limit = Math.min(Math.max(parseInt(params.get('limit') || '20', 10), 1), 100);
    const offset = Math.max(parseInt(params.get('offset') || '0', 10), 0);
    const all = readJSON(POSTS_FILE, []);
    const page = all.slice(offset, offset + limit);
    return send(res, 200, { posts: page, total: all.length, limit, offset });
  }

  if (method === 'GET' && pathname === '/api/me')
    return send(res, 200, { auth: isAuthed(req) });

  if (method === 'POST' && pathname === '/api/login') {
    const cfg = getConfig();
    if (!cfg) return send(res, 403, { error: 'Блог ещё не настроен' });
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?').split(',')[0].trim();
    const f = loginFails.get(ip);
    if (f && f.count >= 5 && f.until > Date.now())
      return send(res, 429, { error: 'Слишком много попыток. Попробуйте через 10 минут.' });
    const body = await readBody(req);
    const slugOk = String(body.slug || '').toLowerCase() === cfg.slug;
    const pwOk = slugOk && verifyPassword(String(body.password || ''), cfg);
    if (!slugOk || !pwOk) {
      const rec = f && f.until > Date.now() ? f : { count: 0, until: 0 };
      loginFails.set(ip, { count: rec.count + 1, until: Date.now() + 10 * 60 * 1000 });
      return send(res, 401, { error: 'Неверный адрес или пароль' });
    }
    loginFails.delete(ip);
    startSession(req, res, send);
    return send(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/recover') {
    const cfg = getConfig();
    if (!cfg) return send(res, 403, { error: 'Блог ещё не настроен' });
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '?').split(',')[0].trim();
    const f = recoverFails.get(ip);
    if (f && f.count >= 5 && f.until > Date.now())
      return send(res, 429, { error: 'Слишком много попыток. Попробуйте через 10 минут.' });
    const body = await readBody(req);
    const slugOk = String(body.slug || '').toLowerCase() === cfg.slug;
    let codeOk = false;
    try {
      codeOk = slugOk && !!cfg.recoveryHash && !!cfg.recoverySalt &&
        crypto.timingSafeEqual(
          Buffer.from(hashRecovery(body.code, cfg.recoverySalt, cfg.slug), 'hex'),
          Buffer.from(cfg.recoveryHash, 'hex'));
    } catch {}
    if (!codeOk) {
      const rec = f && f.until > Date.now() ? f : { count: 0, until: 0 };
      recoverFails.set(ip, { count: rec.count + 1, until: Date.now() + 10 * 60 * 1000 });
      return send(res, 401, {
        error: cfg.recoveryHash
          ? 'Неверный код восстановления'
          : 'Код восстановления не настроен. Используйте reset-password.js на сервере.',
      });
    }
    const next = String(body.newPassword || '');
    if (next.length < 8) return send(res, 400, { error: 'Пароль слишком короткий (мин. 8 символов)' });
    cfg.salt = crypto.randomBytes(16).toString('hex');
    cfg.hash = hashPassword(next, cfg.salt, cfg.slug);
    const recoveryCode = makeRecovery();
    cfg.recoverySalt = crypto.randomBytes(16).toString('hex');
    cfg.recoveryHash = hashRecovery(recoveryCode, cfg.recoverySalt, cfg.slug);
    writeJSON(CONFIG_FILE, cfg);
    sessions.clear();
    recoverFails.delete(ip);
    startSession(req, res, send);
    return send(res, 200, { ok: true, recoveryCode });
  }

  if (method === 'POST' && pathname === '/api/logout') {
    const sid = cookies(req).sid;
    if (sid) sessions.delete(sid);
    res.setHeader('Set-Cookie', 'sid=; HttpOnly; Path=/api; SameSite=Strict; Max-Age=0');
    return send(res, 200, { ok: true });
  }

  if (!isAuthed(req)) return send(res, 401, { error: 'Требуется вход' });

  if (method !== 'GET' && !checkCsrf(req, res)) return;

  if (method === 'POST' && pathname === '/api/settings') {
    const body = await readBody(req);
    const cfg = getConfig();
    if (!cfg) return send(res, 403, { error: 'Блог ещё не настроен' });
    if (body.lang !== undefined && !['en', 'ru'].includes(body.lang))
      return send(res, 400, { error: 'Недопустимый язык' });
    if (body.lang) cfg.lang = body.lang;
    if (body.name !== undefined) cfg.name = clean(body.name).slice(0, 60);
    if (body.tagline !== undefined) cfg.tagline = clean(body.tagline).slice(0, 160);
    if (body.footer !== undefined) cfg.footer = clean(body.footer).slice(0, 160);
    if (body.icon !== undefined) cfg.icon = UPLOAD_URL_RE.test(String(body.icon || '')) ? body.icon : '';
    if (body.baseUrl !== undefined) {
      const url = clean(body.baseUrl).replace(/\/$/, '').slice(0, 255);
      try { new URL(url); cfg.baseUrl = url; } catch { }
    }
    if (body.theme) cfg.theme = cleanTheme(body.theme);
    writeJSON(CONFIG_FILE, cfg);
    return send(res, 200, siteData(cfg));
  }

  if (method === 'POST' && pathname === '/api/recovery') {
    const cfg = getConfig();
    if (!cfg) return send(res, 403, { error: 'Блог ещё не настроен' });
    const recoveryCode = makeRecovery();
    cfg.recoverySalt = crypto.randomBytes(16).toString('hex');
    cfg.recoveryHash = hashRecovery(recoveryCode, cfg.recoverySalt, cfg.slug);
    writeJSON(CONFIG_FILE, cfg);
    return send(res, 200, { recoveryCode });
  }

  if (method === 'POST' && pathname === '/api/upload') {
    const body = await readBody(req);
    const m = String(body.data || '').match(/^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return send(res, 400, { error: 'Неподдерживаемый формат изображения' });
    const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
    const buf = Buffer.from(m[2], 'base64');
    if (!buf.length) return send(res, 400, { error: 'Пустой файл' });
    if (buf.length > 8 * 1024 * 1024) return send(res, 413, { error: 'Файл больше 8 МБ' });
    if (!isValidImage(buf, ext)) return send(res, 400, { error: 'Это не изображение' });
    const existing = fs.readdirSync(UPLOADS).filter(f => /\.(jpe?g|png|webp|gif)$/i.test(f));
    let totalBytes = 0;
    for (const f of existing) {
      try { totalBytes += fs.statSync(path.join(UPLOADS, f)).size; } catch {}
    }
    if (existing.length >= MAX_GALLERY_FILES)
      return send(res, 413, { error: 'Галерея переполнена (лимит файлов)' });
    if (totalBytes + buf.length > MAX_GALLERY_BYTES)
      return send(res, 413, { error: 'Галерея переполнена (лимит размера)' });
    const name = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS, name), buf);
    return send(res, 201, {
      file: name, url: `/uploads/${name}`,
      size: buf.length, createdAt: new Date().toISOString(),
    });
  }

  if (method === 'GET' && pathname === '/api/gallery') {
    const items = fs.readdirSync(UPLOADS)
      .filter(f => /\.(jpe?g|png|webp|gif)$/i.test(f))
      .map(f => {
        const st = fs.statSync(path.join(UPLOADS, f));
        return { file: f, url: `/uploads/${f}`, size: st.size, createdAt: st.mtime.toISOString() };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return send(res, 200, items);
  }

  const gm = pathname.match(/^\/api\/gallery\/([\w-]+\.(?:jpe?g|png|webp|gif))$/i);
  if (method === 'DELETE' && gm) {
    const fileName = gm[1];
    const fileUrl = `/uploads/${fileName}`;
    const cfg = getConfig();
    const posts = readJSON(POSTS_FILE, []);
    const usedInPost = posts.some(p => p.image === fileUrl);
    const usedAsIcon = cfg && cfg.icon === fileUrl;
    if (usedInPost || usedAsIcon) {
      return send(res, 400, { error: 'Нельзя удалить фото: оно используется в посте или как значок сайта' });
    }
    try { fs.unlinkSync(path.join(UPLOADS, fileName)); } catch {}
    return send(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/password') {
    const body = await readBody(req);
    const cfg = getConfig();
    if (!verifyPassword(String(body.oldPassword || ''), cfg))
      return send(res, 400, { error: 'Текущий пароль неверный' });
    const next = String(body.newPassword || '');
    if (next.length < 8) return send(res, 400, { error: 'Пароль слишком короткий (мин. 8 символов)' });
    cfg.salt = crypto.randomBytes(16).toString('hex');
    cfg.hash = hashPassword(next, cfg.salt, cfg.slug);
    writeJSON(CONFIG_FILE, cfg);
    return send(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/posts') {
    const body = await readBody(req);
    const title = clean(body.title), content = clean(body.content);
    if (!title || !content) return send(res, 400, { error: 'Заголовок и текст обязательны' });
    if (title.length > 200) return send(res, 400, { error: 'Слишком длинный заголовок' });
    const now = new Date().toISOString();
    const posts = readJSON(POSTS_FILE, []);
    const post = {
      id: crypto.randomUUID(), title, content,
      image: typeof body.image === 'string' ? body.image : '',
      theme: cleanTheme(body.theme),
      createdAt: now, updatedAt: now,
    };
    posts.unshift(post);
    writeJSON(POSTS_FILE, posts);
    return send(res, 201, post);
  }

  const m = pathname.match(/^\/api\/posts\/([\w-]+)$/);
  if (m) {
    const id = m[1];
    const posts = readJSON(POSTS_FILE, []);
    const idx = posts.findIndex(p => p.id === id);
    if (idx < 0) return send(res, 404, { error: 'Пост не найден' });

    if (method === 'PUT') {
      const body = await readBody(req);
      const title = clean(body.title), content = clean(body.content);
      if (!title || !content) return send(res, 400, { error: 'Заголовок и текст обязательны' });
      posts[idx] = {
        ...posts[idx], title, content,
        image: typeof body.image === 'string' ? body.image : posts[idx].image,
        theme: cleanTheme(body.theme || posts[idx].theme),
        updatedAt: new Date().toISOString(),
      };
      writeJSON(POSTS_FILE, posts);
      return send(res, 200, posts[idx]);
    }
    if (method === 'DELETE') {
      posts.splice(idx, 1);
      writeJSON(POSTS_FILE, posts);
      return send(res, 200, { ok: true });
    }
  }

  send(res, 404, { error: 'Не найдено' });
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.gif': 'image/gif',
};

function cacheControl(file) {
  const ext = path.extname(file).toLowerCase();
  return ['.html', '.js', '.css'].includes(ext) ? 'no-cache' : 'public, max-age=86400';
}

function serveFile(res, rel) {
  const file = path.join(ROOT, rel);
  const data = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': cacheControl(file),
  });
  res.end(data);
}

function logReq(req, status, ms) {
  const ip = req.socket.remoteAddress || '-';
  console.log(`${new Date().toISOString()} ${ip} ${req.method} ${req.url} ${status} ${ms}ms`);
}

const server = http.createServer(async (req, res) => {
  req.setTimeout(30000, () => req.destroy());
  const start = Date.now();
  const method = req.method;
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  const originalEnd = res.end.bind(res);
  res.end = function (chunk, encoding) {
    const ms = Date.now() - start;
    const status = res.statusCode || 200;
    logReq(req, status, ms);
    originalEnd(chunk, encoding);
  };

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.headers['x-forwarded-proto'] === 'https')
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'");

  try {
    if (pathname.startsWith('/api/')) return await api(req, res, method, pathname);
    if (method !== 'GET' && method !== 'HEAD') return send(res, 405, { error: 'Метод не поддерживается' });

    const cfg = getConfig();
    if (!cfg && (pathname === '/' || pathname === '/index.html')) {
      res.writeHead(302, { Location: '/setup' });
      return res.end();
    }
    if (pathname === '/setup') return serveFile(res, 'setup.html');

    const am = pathname.match(/^\/admin\/([a-z0-9-]+)$/);
    if (am) {
      if (!cfg || am[1] !== cfg.slug) { res.writeHead(404); return res.end('Not found'); }
      return serveFile(res, 'admin.html');
    }

    // Handle /post/:id - serve index.html for client-side routing
    if (pathname.match(/^\/post\/[\w-]+$/)) {
      return serveFile(res, 'index.html');
    }

    // Handle /rss.xml - serve RSS feed
    if (pathname === '/rss.xml' || pathname === '/api/rss') {
      const cfg = getConfig();
      if (!cfg) { res.writeHead(404); return res.end('Not found'); }
      const posts = readJSON(POSTS_FILE, []);
      const baseUrl = getBaseUrl(cfg);
      const siteName = cfg.name || 'Blog';
      const siteTagline = cfg.tagline || '';
      const lang = cfg.lang || 'en';

      const rssItems = posts.map(post => {
        const postUrl = `${baseUrl}/post/${post.id}`;
        const pubDate = new Date(post.createdAt).toUTCString();
        const description = stripHtml(post.content).slice(0, 500);
        return `    <item>
      <title><![CDATA[${escapeXml(post.title)}]]></title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[${description}]]></description>
    </item>`;
      }).join('\n');

      const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title><![CDATA[${escapeXml(siteName)}]]></title>
    <link>${escapeXml(baseUrl)}</link>
    <description><![CDATA[${escapeXml(siteTagline)}]]></description>
    <language>${lang}</language>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`;

      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      });
      return res.end(rss);
    }

    let rel = pathname === '/' ? '/index.html' : pathname;
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }

    const relNorm = path.relative(ROOT, file);
    const top = relNorm.split(path.sep)[0];
    if (top === 'data' || relNorm === 'server.js' || relNorm === 'admin.html' || relNorm === 'reset-password.js' || top.startsWith('.')) {
      res.writeHead(403); return res.end('Forbidden');
    }

    const data = fs.readFileSync(file);
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': cacheControl(file),
    });
    res.end(method === 'HEAD' ? undefined : data);
  } catch {
    if (pathname.startsWith('/api/')) return send(res, 400, { error: 'Ошибка запроса' });
    res.writeHead(404); res.end('Not found');
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`Blog running on http://localhost:${PORT}`);
});

function shutdown() {
  console.log('Shutting down...');
  server.close(() => {
    sessions.clear();
    loginFails.clear();
    recoverFails.clear();
    csrfTokens.clear();
    console.log('Server stopped.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
