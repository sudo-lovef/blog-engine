// Админка: вход, посты, темы, галерея, настройки, пароль.
const $ = id => document.getElementById(id);
const loginScreen = $('login-screen'), adminArea = $('admin-area');
const loginMain = $('login-main'), recoveryPanel = $('recovery-panel'), recoveryDone = $('recovery-done');
const loginForm = $('login-form'), loginPassword = $('login-password'), loginError = $('login-error');
const forgotBtn = $('forgot-btn'), recoveryForm = $('recovery-form');
const recoveryCodeInput = $('recovery-code'), recoveryPassword = $('recovery-password');
const recoveryPassword2 = $('recovery-password2'), recoveryError = $('recovery-error');
const newRecoveryCode = $('new-recovery-code'), recoveryContinue = $('recovery-continue'), recoveryBack = $('recovery-back');
const logoutBtn = $('logout-btn');
const postForm = $('post-form'), formTitle = $('form-title');
const titleInput = $('post-title'), contentInput = $('post-content');
const mdToolbar = $('md-toolbar'), insertPickerEl = $('insert-picker');
const pickImageBtn = $('pick-image-btn'), pickerEl = $('gallery-picker');
const previewBox = $('image-preview'), previewImg = $('preview-img'), removeImageBtn = $('remove-image-btn');
const galleryFile = $('gallery-file'), galleryChoose = $('gallery-choose');
const galleryDrop = $('gallery-drop'), galleryCompress = $('gallery-compress');
const themeBg = $('post-bg'), themeText = $('post-text'), themeFont = $('post-font'), themeAnim = $('post-anim');
const fontListEl = $('font-list'), animListEl = $('anim-list');
const themePreview = $('theme-preview'), themePreviewBg = $('theme-preview-bg'), themePreviewContent = $('theme-preview-content');
const adminSlug = (location.pathname.match(/^\/admin\/([a-z0-9-]+)$/) || [])[1] || '';
const saveBtn = $('save-btn'), cancelEditBtn = $('cancel-edit-btn');
const postsListEl = $('admin-posts'), postsCountEl = $('posts-count'), adminEmptyEl = $('admin-empty');
const passwordForm = $('password-form'), oldPassword = $('old-password');
const newPassword = $('new-password'), newPassword2 = $('new-password2'), passwordMsg = $('password-msg');
const galleryEl = $('gallery'), galleryEmptyEl = $('gallery-empty');
const settingsForm = $('settings-form'), settingsLang = $('settings-lang'), settingsMsg = $('settings-msg');
const settingsName = $('settings-name'), settingsTagline = $('settings-tagline'), settingsFooter = $('settings-footer'), settingsBaseUrl = $('settings-baseurl');
const iconPreview = $('settings-icon-preview'), iconEmpty = $('settings-icon-empty');
const iconChoose = $('icon-choose'), iconRemove = $('icon-remove'), iconFile = $('icon-file');
const siteThemeBg = $('site-theme-bg'), siteThemeText = $('site-theme-text');
const siteThemeFont = $('site-theme-font'), siteThemeAnim = $('site-theme-anim');
const siteFontListEl = $('site-font-list'), siteAnimListEl = $('site-anim-list');
const siteThemePreview = $('site-theme-preview'), siteThemePreviewBg = $('site-theme-preview-bg');
const siteThemePreviewContent = $('site-theme-preview-content');
const genRecoveryBtn = $('gen-recovery-btn'), recoveryOutput = $('recovery-output'), recoveryCodeValue = $('recovery-code-value');
const toast = $('toast');

/* ---------- Вкладки админки ---------- */

const tabButtons = Array.from(document.querySelectorAll('.admin-tab'));
const tabPanels = { posts: $('panel-posts'), gallery: $('panel-gallery'), site: $('panel-site') };

function showTab(name) {
  if (!tabPanels[name]) name = 'posts';
  tabButtons.forEach(btn => btn.setAttribute('aria-selected', String(btn.dataset.tab === name)));
  Object.entries(tabPanels).forEach(([key, el]) => { el.hidden = key !== name; });
  try { history.replaceState(null, '', '#' + name); } catch { /* file:// — не страшно */ }
}

tabButtons.forEach(btn => btn.addEventListener('click', () => showTab(btn.dataset.tab)));
window.addEventListener('hashchange', () => showTab((location.hash || '').slice(1)));

function startTab() {
  showTab((location.hash || '').slice(1) || 'posts');
}

let editingId = null;
let currentImage = '';
let currentIcon = '';
let posts = [];
let gallery = [];
let postSearch = '';
let formDirty = false;

function showAdmin() {
  loginScreen.hidden = true;
  adminArea.hidden = false;
  syncSettingsForm();
  refresh();
  refreshGallery();
}

function showLoginPanels() {
  loginMain.hidden = false;
  recoveryPanel.hidden = true;
  recoveryDone.hidden = true;
  recoveryError.hidden = true;
  recoveryPassword.value = '';
  recoveryPassword2.value = '';
}

function showLogin() {
  loginScreen.hidden = false;
  adminArea.hidden = true;
  loginPassword.value = '';
  loginError.hidden = true;
  showLoginPanels();
}

async function refresh() {
  try {
    const data = await BlogAPI.posts();
    posts = data.posts || data || [];
  } catch {
    posts = [];
  }
  renderAdminPosts();
}

function setImage(url) {
  currentImage = url || '';
  if (currentImage) {
    previewImg.src = currentImage;
    previewBox.hidden = false;
  } else {
    previewImg.removeAttribute('src');
    previewBox.hidden = true;
  }
}

/* ---------- Тема поста ---------- */

function readTheme() {
  return {
    bg: themeBg.value,
    text: themeText.value,
    font: themeFont.value,
    animation: themeAnim.value,
  };
}

function updateThemeUI() {
  const theme = readTheme();
  const font = FONTS[theme.font] || FONTS[DEFAULT_THEME.font];
  fontListEl.querySelectorAll('.font-choice').forEach(btn =>
    btn.setAttribute('aria-pressed', String(btn.dataset.font === theme.font)));
  animListEl.querySelectorAll('.anim-tile').forEach(btn =>
    btn.setAttribute('aria-pressed', String(btn.dataset.anim === theme.animation)));
  themePreview.style.background = theme.bg;
  themePreview.style.color = theme.text;
  themePreview.style.setProperty('--anim', hexToRgba(theme.text, .14));
  themePreviewContent.style.fontFamily = font.family;
  themePreviewBg.className = 'post-bg ' + theme.animation;
  animListEl.style.setProperty('--anim', hexToRgba(theme.text, .45));
  animListEl.style.setProperty('--soft', hexToRgba(theme.text, .06));
  animListEl.style.setProperty('--bg', theme.bg);
}

function applyTheme(theme = DEFAULT_THEME) {
  themeBg.value = theme.bg || DEFAULT_THEME.bg;
  themeText.value = theme.text || DEFAULT_THEME.text;
  themeFont.value = FONTS[theme.font] ? theme.font : DEFAULT_THEME.font;
  themeAnim.value = ANIMS.includes(theme.animation) ? theme.animation : DEFAULT_THEME.animation;
  loadFonts([themeFont.value]);
  updateThemeUI();
}

/* ---------- Тема всего сайта ---------- */

function readSiteTheme() {
  return {
    bg: siteThemeBg.value,
    text: siteThemeText.value,
    font: siteThemeFont.value,
    animation: siteThemeAnim.value,
  };
}

function updateSiteThemeUI() {
  const theme = readSiteTheme();
  const font = FONTS[theme.font] || FONTS[DEFAULT_THEME.font];
  siteFontListEl.querySelectorAll('.font-choice').forEach(btn =>
    btn.setAttribute('aria-pressed', String(btn.dataset.font === theme.font)));
  siteAnimListEl.querySelectorAll('.anim-tile').forEach(btn =>
    btn.setAttribute('aria-pressed', String(btn.dataset.anim === theme.animation)));
  siteThemePreview.style.background = theme.bg;
  siteThemePreview.style.color = theme.text;
  siteThemePreview.style.setProperty('--anim', hexToRgba(theme.text, .14));
  siteThemePreviewContent.style.fontFamily = font.family;
  siteThemePreviewBg.className = 'post-bg ' + theme.animation;
  siteAnimListEl.style.setProperty('--anim', hexToRgba(theme.text, .45));
  siteAnimListEl.style.setProperty('--soft', hexToRgba(theme.text, .06));
  siteAnimListEl.style.setProperty('--bg', theme.bg);
}

function applySiteTheme(theme = DEFAULT_THEME) {
  siteThemeBg.value = theme.bg || DEFAULT_THEME.bg;
  siteThemeText.value = theme.text || DEFAULT_THEME.text;
  siteThemeFont.value = FONTS[theme.font] ? theme.font : DEFAULT_THEME.font;
  siteThemeAnim.value = ANIMS.includes(theme.animation) ? theme.animation : DEFAULT_THEME.animation;
  loadFonts([siteThemeFont.value]);
  updateSiteThemeUI();
}

function renderIcon() {
  if (currentIcon) {
    iconPreview.src = currentIcon;
    iconPreview.hidden = false;
    iconEmpty.hidden = true;
  } else {
    iconPreview.removeAttribute('src');
    iconPreview.hidden = true;
    iconEmpty.hidden = false;
  }
}

function syncSettingsForm() {
  const site = SITE || {};
  settingsLang.value = site.lang === 'ru' ? 'ru' : 'en';
  settingsName.value = site.name || '';
  settingsTagline.value = site.tagline || '';
  settingsFooter.value = site.footer || '';
  settingsBaseUrl.value = site.baseUrl || '';
  currentIcon = site.icon || '';
  renderIcon();
  applySiteTheme(site.theme || DEFAULT_THEME);
  recoveryOutput.hidden = true;
  recoveryCodeValue.textContent = '';
}

function renderFonts() {
  const html = Object.entries(FONTS).map(([key, f]) => `
    <button type="button" class="font-choice" data-font="${key}"
      style="font-family:${escapeHtml(f.family)}" aria-pressed="false">${escapeHtml(f.label)}</button>
  `).join('');
  fontListEl.innerHTML = html;
  siteFontListEl.innerHTML = html;
}

function renderAnims() {
  const html = ANIMS.map(key => `
    <button type="button" class="anim-tile" data-anim="${key}" aria-pressed="false">
      <span class="anim-tile__bg post-bg ${key}"></span>
      <span>${escapeHtml(t('anim.' + key))}</span>
    </button>
  `).join('');
  animListEl.innerHTML = html;
  siteAnimListEl.innerHTML = html;
}

fontListEl.addEventListener('click', e => {
  const btn = e.target.closest('.font-choice');
  if (!btn) return;
  themeFont.value = btn.dataset.font;
  loadFonts([btn.dataset.font]);
  updateThemeUI();
});

animListEl.addEventListener('click', e => {
  const btn = e.target.closest('.anim-tile');
  if (!btn) return;
  themeAnim.value = btn.dataset.anim;
  updateThemeUI();
});

themeBg.addEventListener('input', updateThemeUI);
themeText.addEventListener('input', updateThemeUI);

siteFontListEl.addEventListener('click', e => {
  const btn = e.target.closest('.font-choice');
  if (!btn) return;
  siteThemeFont.value = btn.dataset.font;
  loadFonts([btn.dataset.font]);
  updateSiteThemeUI();
});

siteAnimListEl.addEventListener('click', e => {
  const btn = e.target.closest('.anim-tile');
  if (!btn) return;
  siteThemeAnim.value = btn.dataset.anim;
  updateSiteThemeUI();
});

siteThemeBg.addEventListener('input', updateSiteThemeUI);
siteThemeText.addEventListener('input', updateSiteThemeUI);

/* ---------- Форматирование текста поста ---------- */

function wrapSelection(before, after, placeholder) {
  const start = contentInput.selectionStart ?? contentInput.value.length;
  const end = contentInput.selectionEnd ?? start;
  const selected = contentInput.value.slice(start, end) || placeholder;
  contentInput.setRangeText(before + selected + after, start, end, 'end');
  contentInput.focus();
  contentInput.setSelectionRange(start + before.length, start + before.length + selected.length);
}

function insertAtCursor(text) {
  const start = contentInput.selectionStart ?? contentInput.value.length;
  const end = contentInput.selectionEnd ?? start;
  contentInput.setRangeText(text, start, end, 'end');
  contentInput.focus();
  const pos = start + text.length;
  contentInput.setSelectionRange(pos, pos);
}

mdToolbar.addEventListener('mousedown', e => {
  if (e.target.closest('.md-btn')) e.preventDefault();
});

mdToolbar.addEventListener('click', e => {
  const btn = e.target.closest('.md-btn');
  if (!btn) return;
  switch (btn.dataset.md) {
    case 'bold': wrapSelection('**', '**', t('admin.mdBold')); break;
    case 'italic': wrapSelection('*', '*', t('admin.mdItalic')); break;
    case 'underline': wrapSelection('__', '__', t('admin.mdUnderline')); break;
    case 'strike': wrapSelection('~~', '~~', t('admin.mdStrike')); break;
    case 'code': wrapSelection('`', '`', t('admin.mdCode')); break;
    case 'link': {
      const url = prompt(t('admin.linkPrompt'), 'https://');
      if (!url) break;
      const start = contentInput.selectionStart ?? contentInput.value.length;
      const end = contentInput.selectionEnd ?? start;
      const selected = contentInput.value.slice(start, end);
      const label = selected || prompt(t('admin.linkText'), t('admin.mdLink')) || t('admin.mdLink');
      contentInput.setRangeText(`[${label}](${url})`, start, end, 'end');
      contentInput.focus();
      break;
    }
    case 'image':
      insertPickerEl.hidden = !insertPickerEl.hidden;
      if (!insertPickerEl.hidden) {
        renderInsertPicker();
        insertPickerEl.scrollIntoView({ block: 'nearest' });
      }
      break;
  }
});

insertPickerEl.addEventListener('click', e => {
  const btn = e.target.closest('.gallery-pick');
  if (!btn) return;
  insertAtCursor(`\n\n![${t('admin.imageAlt')}](${btn.dataset.url})\n\n`);
  insertPickerEl.hidden = true;
});

function updateFormChrome() {
  formTitle.textContent = t(editingId ? 'admin.editPost' : 'admin.newPost');
  saveBtn.textContent = t(editingId ? 'admin.save' : 'admin.publish');
}

/* ---------- Загрузка фото ---------- */

async function handleGalleryFile(file) {
  if (!file) return;
  try {
    const dataUrl = galleryCompress.checked
      ? await processImage(file)
      : await readImageFile(file);
    await BlogAPI.upload(dataUrl);
    refreshGallery();
    showToast(t('toast.uploaded'));
  } catch (err) {
    if (err.status === 401) showLogin();
    showToast(errText(err.message) || t('toast.uploaded'), true);
  }
}

/* ---------- Вход / выход ---------- */

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await BlogAPI.login(adminSlug, loginPassword.value);
    showAdmin();
  } catch (err) {
    loginError.textContent = errText(err.message);
    loginError.hidden = false;
    loginPassword.select();
  }
});

forgotBtn.addEventListener('click', () => {
  loginMain.hidden = true;
  recoveryPanel.hidden = false;
  recoveryDone.hidden = true;
  recoveryError.hidden = true;
  recoveryCodeInput.focus();
});

recoveryBack.addEventListener('click', showLoginPanels);

recoveryForm.addEventListener('submit', async e => {
  e.preventDefault();
  recoveryError.hidden = true;
  if (recoveryPassword.value !== recoveryPassword2.value) {
    recoveryError.textContent = t('error.mismatch');
    recoveryError.hidden = false;
    return;
  }
  try {
    const r = await BlogAPI.recover(adminSlug, recoveryCodeInput.value, recoveryPassword.value);
    newRecoveryCode.textContent = r.recoveryCode;
    recoveryPanel.hidden = true;
    recoveryDone.hidden = false;
  } catch (err) {
    recoveryError.textContent = errText(err.message);
    recoveryError.hidden = false;
  }
});

recoveryContinue.addEventListener('click', () => showAdmin());

logoutBtn.addEventListener('click', async () => {
  await BlogAPI.logout().catch(() => {});
  resetForm();
  showLogin();
});

/* ---------- Форма поста ---------- */

/* ---------- Выбор фото из галереи ---------- */

pickImageBtn.addEventListener('click', () => {
  pickerEl.hidden = !pickerEl.hidden;
  if (!pickerEl.hidden) renderPicker();
});
pickerEl.addEventListener('click', e => {
  const btn = e.target.closest('.gallery-pick');
  if (!btn) return;
  setImage(btn.dataset.url);
  pickerEl.hidden = true;
});
removeImageBtn.addEventListener('click', () => setImage(''));

galleryChoose.addEventListener('click', () => galleryFile.click());
galleryDrop.addEventListener('click', e => {
  if (!e.target.closest('button')) galleryFile.click();
});
galleryFile.addEventListener('change', () => {
  handleGalleryFile(galleryFile.files[0]);
  galleryFile.value = '';
});
['dragover', 'dragenter'].forEach(evt =>
  galleryDrop.addEventListener(evt, e => {
    e.preventDefault();
    galleryDrop.classList.add('dragover');
  })
);
['dragleave', 'drop'].forEach(evt =>
  galleryDrop.addEventListener(evt, e => {
    e.preventDefault();
    galleryDrop.classList.remove('dragover');
  })
);
galleryDrop.addEventListener('drop', e => handleGalleryFile(e.dataTransfer.files[0]));

/* ---------- Значок сайта ---------- */

iconChoose.addEventListener('click', () => iconFile.click());
iconRemove.addEventListener('click', () => {
  currentIcon = '';
  renderIcon();
});
iconFile.addEventListener('change', async () => {
  const file = iconFile.files[0];
  iconFile.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast(errText('Это не изображение'), true);
    return;
  }
  try {
    const item = await BlogAPI.upload(await readImageFile(file));
    currentIcon = item.url;
    renderIcon();
    refreshGallery();
    showToast(t('toast.uploaded'));
  } catch (err) {
    if (err.status === 401) showLogin();
    showToast(errText(err.message), true);
  }
});

postForm.addEventListener('submit', async e => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  if (!title || !content) return;
  try {
    if (editingId) {
      await BlogAPI.update(editingId, { title, content, image: currentImage, theme: readTheme() });
      showToast(t('toast.updated'));
    } else {
      await BlogAPI.create({ title, content, image: currentImage, theme: readTheme() });
      showToast(t('toast.published'));
    }
    resetForm();
    refresh();
  } catch (err) {
    if (err.status === 401) {
      showToast(t('toast.sessionExpired'), true);
      showLogin();
    } else {
      showToast(errText(err.message), true);
    }
  }
});

cancelEditBtn.addEventListener('click', resetForm);

function resetForm() {
  editingId = null;
  formDirty = false;
  postForm.reset();
  setImage('');
  pickerEl.hidden = true;
  insertPickerEl.hidden = true;
  applyTheme(DEFAULT_THEME);
  updateFormChrome();
  cancelEditBtn.hidden = true;
}

function startEdit(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  editingId = id;
  titleInput.value = post.title;
  contentInput.value = post.content;
  setImage(post.image);
  pickerEl.hidden = true;
  insertPickerEl.hidden = true;
  applyTheme(post.theme);
  updateFormChrome();
  cancelEditBtn.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  titleInput.focus();
  formDirty = false;
}

titleInput.addEventListener('input', () => { formDirty = true; });
contentInput.addEventListener('input', () => { formDirty = true; });

window.addEventListener('beforeunload', e => {
  if (formDirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

async function handleDelete(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;
  if (!confirm(t('confirm.deletePost', { title: post.title }))) return;
  try {
    await BlogAPI.remove(id);
    if (editingId === id) resetForm();
    showToast(t('toast.deleted'));
    refresh();
  } catch (err) {
    if (err.status === 401) showLogin();
    showToast(errText(err.message), true);
  }
}

/* ---------- Список постов ---------- */

function renderAdminPosts() {
  const filtered = posts.filter(p =>
    p.title.toLowerCase().includes(postSearch.toLowerCase())
  );
  postsCountEl.textContent = filtered.length;
  adminEmptyEl.hidden = filtered.length > 0;

  postsListEl.innerHTML = filtered.map(post => `
    <li class="admin-post">
      ${post.image
        ? `<img class="admin-post__thumb" src="${escapeHtml(post.image)}" alt="">`
        : `<div class="admin-post__thumb admin-post__thumb--empty">▚</div>`}
      <div class="admin-post__info">
        <strong>${escapeHtml(post.title)}</strong>
        <span class="muted">${formatDate(post.createdAt)}</span>
      </div>
      <div class="admin-post__actions">
        <button class="btn btn-outline btn-small" data-action="edit" data-id="${escapeHtml(post.id)}">✏</button>
        <button class="btn btn-danger btn-small" data-action="delete" data-id="${escapeHtml(post.id)}">✕</button>
      </div>
    </li>
  `).join('');
}

postsListEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  if (btn.dataset.action === 'edit') startEdit(btn.dataset.id);
  else if (btn.dataset.action === 'delete') handleDelete(btn.dataset.id);
});

const adminPostSearch = $('admin-post-search');
adminPostSearch.addEventListener('input', e => {
  postSearch = e.target.value;
  renderAdminPosts();
});

/* ---------- Галерея ---------- */

async function refreshGallery() {
  try {
    gallery = await BlogAPI.gallery();
  } catch {
    gallery = [];
  }
  renderGallery();
}

function renderGallery() {
  galleryEmptyEl.hidden = gallery.length > 0;
  galleryEl.innerHTML = gallery.map(item => `
    <figure class="gallery-item">
      <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">
        <img src="${escapeHtml(item.url)}" alt="" loading="lazy">
      </a>
      <button class="gallery-del" data-file="${escapeHtml(item.file)}" title="✕">✕</button>
    </figure>
  `).join('');
  renderPicker();
}

function pickerHtml() {
  return gallery.length
    ? gallery.map(item => `
      <button type="button" class="gallery-pick" data-url="${escapeHtml(item.url)}" title="${escapeHtml(t('admin.selectPhoto'))}">
        <img src="${escapeHtml(item.url)}" alt="" loading="lazy">
      </button>
    `).join('')
    : `<p class="muted">${escapeHtml(t('admin.noPhotosPick'))}</p>`;
}

function renderPicker() {
  pickerEl.innerHTML = pickerHtml();
  insertPickerEl.innerHTML = pickerHtml();
}

function renderInsertPicker() {
  insertPickerEl.innerHTML = pickerHtml();
}

galleryEl.addEventListener('click', async e => {
  const btn = e.target.closest('.gallery-del');
  if (!btn) return;
  if (!confirm(t('confirm.deletePhoto'))) return;
  const item = gallery.find(g => g.file === btn.dataset.file);
  if (item && item.url === currentImage) setImage('');
  if (item && item.url === currentIcon) {
    currentIcon = '';
    renderIcon();
  }
  try {
    await BlogAPI.removeImage(btn.dataset.file);
    showToast(t('toast.photoDeleted'));
    refreshGallery();
  } catch (err) {
    if (err.status === 401) showLogin();
    showToast(errText(err.message), true);
  }
});

/* ---------- Настройки ---------- */

settingsForm.addEventListener('submit', async e => {
  e.preventDefault();
  settingsMsg.hidden = true;
  try {
    const site = await BlogAPI.setSettings({
      lang: settingsLang.value,
      name: settingsName.value,
      tagline: settingsTagline.value,
      footer: settingsFooter.value,
      baseUrl: settingsBaseUrl.value,
      icon: currentIcon,
      theme: readSiteTheme(),
    });
    SITE = site;
    SITE_LANG = site.lang === 'ru' ? 'ru' : 'en';
    document.documentElement.lang = SITE_LANG;
    applyI18n();
    applySite(SITE);
    renderFonts();
    renderAnims();
    updateThemeUI();
    updateSiteThemeUI();
    updateFormChrome();
    renderAdminPosts();
    renderGallery();
    showToast(t('toast.settingsSaved'));
  } catch (err) {
    if (err.status === 401) {
      showLogin();
      showToast(t('toast.sessionExpired'), true);
      return;
    }
    settingsMsg.textContent = errText(err.message);
    settingsMsg.hidden = false;
  }
});

/* ---------- Код восстановления ---------- */

genRecoveryBtn.addEventListener('click', async () => {
  try {
    const r = await BlogAPI.newRecovery();
    recoveryCodeValue.textContent = r.recoveryCode;
    recoveryOutput.hidden = false;
    showToast(t('toast.recovery'));
  } catch (err) {
    if (err.status === 401) {
      showLogin();
      showToast(t('toast.sessionExpired'), true);
      return;
    }
    showToast(errText(err.message), true);
  }
});

/* ---------- Смена пароля ---------- */

passwordForm.addEventListener('submit', async e => {
  e.preventDefault();
  passwordMsg.hidden = true;
  if (newPassword.value !== newPassword2.value) {
    passwordMsg.textContent = t('error.mismatch');
    passwordMsg.hidden = false;
    return;
  }
  try {
    await BlogAPI.password(oldPassword.value, newPassword.value);
    passwordForm.reset();
    showToast(t('toast.passwordChanged'));
  } catch (err) {
    if (err.status === 401) {
      showLogin();
      showToast(t('toast.sessionExpired'), true);
      return;
    }
    passwordMsg.textContent = errText(err.message);
    passwordMsg.hidden = false;
  }
});

/* ---------- Уведомления ---------- */

let toastTimer = null;
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle('toast--error', isError);
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

/* ---------- Старт ---------- */

(async () => {
  await loadLang();
  startTab();
  loadFonts([DEFAULT_THEME.font]);
  renderFonts();
  renderAnims();
  applyTheme(DEFAULT_THEME);
  applySiteTheme((SITE && SITE.theme) || DEFAULT_THEME);
  updateFormChrome();
  try {
    const me = await BlogAPI.me();
    me.auth ? showAdmin() : showLogin();
  } catch {
    showLogin();
  }
})();
