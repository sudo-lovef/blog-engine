// Клиент API блога + утилиты отображения.
let CSRF_TOKEN = '';

async function req(method, url, body) {
  const headers = body ? { 'Content-Type': 'application/json' } : {};
  if (method !== 'GET' && CSRF_TOKEN) headers['X-CSRF-Token'] = CSRF_TOKEN;
  const r = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const ct = r.headers.get('X-CSRF-Token');
  if (ct) CSRF_TOKEN = ct;
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.error || 'Ошибка сервера');
    err.status = r.status;
    throw err;
  }
  return data;
}

const BlogAPI = {
  posts: (limit = 20, offset = 0) => req('GET', `/api/posts?limit=${limit}&offset=${offset}`),
  create: d => req('POST', '/api/posts', d),
  update: (id, d) => req('PUT', `/api/posts/${id}`, d),
  remove: id => req('DELETE', `/api/posts/${id}`),
  me: () => req('GET', '/api/me'),
  login: (slug, password) => req('POST', '/api/login', { slug, password }),
  logout: () => req('POST', '/api/logout'),
  password: (oldPassword, newPassword) => req('POST', '/api/password', { oldPassword, newPassword }),
  upload: data => req('POST', '/api/upload', { data }),
  gallery: () => req('GET', '/api/gallery'),
  removeImage: file => req('DELETE', `/api/gallery/${encodeURIComponent(file)}`),
  settings: () => req('GET', '/api/settings'),
  setSettings: d => req('POST', '/api/settings', d),
  recover: (slug, code, newPassword) => req('POST', '/api/recover', { slug, code, newPassword }),
  newRecovery: () => req('POST', '/api/recovery'),
};

const DEFAULT_THEME = { bg: '#ffffff', text: '#111111', font: 'ibm-plex-mono', animation: 'none' };

const FONTS = {
  'ibm-plex-mono': { label: 'IBM Plex Mono', css: 'IBM+Plex+Mono:wght@400;700', family: '"IBM Plex Mono", monospace' },
  'inter': { label: 'Inter', css: 'Inter:wght@400;700', family: 'Inter, sans-serif' },
  'roboto': { label: 'Roboto', css: 'Roboto:wght@400;700', family: 'Roboto, sans-serif' },
  'montserrat': { label: 'Montserrat', css: 'Montserrat:wght@400;700', family: 'Montserrat, sans-serif' },
  'playfair': { label: 'Playfair Display', css: 'Playfair+Display:wght@400;700', family: '"Playfair Display", serif' },
  'space-grotesk': { label: 'Space Grotesk', css: 'Space+Grotesk:wght@400;700', family: '"Space Grotesk", sans-serif' },
  'lora': { label: 'Lora', css: 'Lora:wght@400;700', family: 'Lora, serif' },
  'oswald': { label: 'Oswald', css: 'Oswald:wght@400;700', family: 'Oswald, sans-serif' },
  'merriweather': { label: 'Merriweather', css: 'Merriweather:wght@400;700', family: 'Merriweather, serif' },
  'source-serif-4': { label: 'Source Serif 4', css: 'Source+Serif+4:wght@400;700', family: '"Source Serif 4", serif' },
  'dm-mono': { label: 'DM Mono', css: 'DM+Mono:wght@400;500', family: '"DM Mono", monospace' },
  'courier-prime': { label: 'Courier Prime', css: 'Courier+Prime:wght@400;700', family: '"Courier Prime", monospace' },
  'archivo': { label: 'Archivo', css: 'Archivo:wght@400;700', family: 'Archivo, sans-serif' },
  'bebas-neue': { label: 'Bebas Neue', css: 'Bebas+Neue', family: '"Bebas Neue", sans-serif' },
  'cormorant-garamond': { label: 'Cormorant Garamond', css: 'Cormorant+Garamond:wght@400;700', family: '"Cormorant Garamond", serif' },
  'jetbrains-mono': { label: 'JetBrains Mono', css: 'JetBrains+Mono:wght@400;700', family: '"JetBrains Mono", monospace' },
};

const ANIMS = ['none', 'grid', 'dots', 'cursor'];

const loadedFonts = new Set();
function loadFonts(keys) {
  const todo = [...new Set(keys)].filter(k => FONTS[k] && !loadedFonts.has(k));
  if (!todo.length) return;
  todo.forEach(k => loadedFonts.add(k));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?' +
    todo.map(k => 'family=' + FONTS[k].css).join('&') + '&display=swap';
  document.head.appendChild(link);
}

function hexToRgba(hex, alpha) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return `rgba(17,17,17,${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const DEFAULT_ICON = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>▚</text></svg>";

function applySite(site) {
  if (!site) return;
  const theme = { bg: '#ffffff', text: '#111111', font: 'ibm-plex-mono', animation: 'none', ...(site.theme || {}) };
  if (!FONTS[theme.font]) theme.font = 'ibm-plex-mono';
  if (!ANIMS.includes(theme.animation)) theme.animation = 'none';

  const name = site.name || t('brand');
  document.querySelectorAll('.logo').forEach(el => { el.textContent = name; });
  if (location.pathname === '/') document.title = name;
  document.querySelectorAll('[data-site-tagline]').forEach(el => {
    el.textContent = site.tagline || t('tagline');
  });
  document.querySelectorAll('[data-site-footer]').forEach(el => {
    el.textContent = site.footer || t('footer');
  });

  let icon = document.querySelector('link[rel="icon"]');
  if (!icon) {
    icon = document.createElement('link');
    icon.rel = 'icon';
    document.head.appendChild(icon);
  }
  icon.href = site.icon || DEFAULT_ICON;

  const b = document.body;
  b.style.background = theme.bg;
  b.style.color = theme.text;
  b.style.fontFamily = FONTS[theme.font].family;
  b.style.setProperty('--bg', theme.bg);
  b.style.setProperty('--fg', theme.text);
  b.style.setProperty('--line', theme.text);
  b.style.setProperty('--muted', hexToRgba(theme.text, .62));
  b.style.setProperty('--soft', hexToRgba(theme.text, .07));
  b.style.setProperty('--anim', hexToRgba(theme.text, .12));

  let bg = document.getElementById('site-bg');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'site-bg';
    b.prepend(bg);
  }
  bg.className = 'post-bg site-bg ' + theme.animation;
}

function renderRich(text) {
  const esc = escapeHtml(text);
  const inline = s => s
    .replace(/!\[([^\]]*)\]\((\/uploads\/[\w.-]+\.(?:jpe?g|png|webp|gif))\)/gi,
      '<img class="post-inline-image" src="$2" alt="$1" loading="lazy">')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<u>$1</u>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  return esc.split(/\n{2,}/).map(p => `<p>${inline(p).replace(/\n/g, '<br>')}</p>`).join('');
}

function stripRich(text) {
  return String(text)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function processImage(file, maxWidth = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Это не изображение'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Не удалось прочитать изображение'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function formatDate(iso) {
  const locale = typeof SITE_LANG !== 'undefined' && SITE_LANG === 'ru' ? 'ru-RU' : 'en-US';
  return new Date(iso).toLocaleString(locale, {
    day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[s]));
}

function excerpt(text, max = 160) {
  const t = stripRich(text);
  return t.length > max ? t.slice(0, max) + '…' : t;
}

/* Interactive background: track the pointer for the "cursor" animation.
   Coordinates are stored as percentages on <html> so every .post-bg.cursor
   element (site background, post cards, modal, previews) follows the mouse.
   The position is smoothed (lerp) so the spotlight glides instead of jumping. */
(() => {
  const root = document.documentElement;
  let tx = 50, ty = 50;   // target (pointer)
  let x = 50, y = 50;     // current (rendered)
  let raf = null;

  const tick = () => {
    x += (tx - x) * 0.16;
    y += (ty - y) * 0.16;
    root.style.setProperty('--mx', x.toFixed(2) + '%');
    root.style.setProperty('--my', y.toFixed(2) + '%');
    if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = null;
    }
  };

  const onMove = e => {
    const t = (e.touches && e.touches[0]) || e;
    tx = (t.clientX / window.innerWidth) * 100;
    ty = (t.clientY / window.innerHeight) * 100;
    if (!raf) raf = requestAnimationFrame(tick);
  };

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('touchmove', onMove, { passive: true });
})();
