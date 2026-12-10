// Главная страница: лента постов в их темах, полный пост и полноэкранное фото.
const listEl = document.getElementById('post-list');
const emptyEl = document.getElementById('empty-state');
const modal = document.getElementById('post-modal');
const modalContent = modal.querySelector('.modal-content');
const postBg = document.getElementById('post-bg');
const modalArticle = document.getElementById('modal-article');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');

let posts = [];
let currentPostId = null;

// Extract post ID from URL path (/post/:id)
function getPostIdFromUrl() {
  const match = location.pathname.match(/^\/post\/([\w-]+)$/);
  return match ? match[1] : null;
}

// Update URL without page reload
function updateUrl(postId) {
  const url = postId ? `/post/${postId}` : '/';
  history.replaceState({ postId }, '', url);
}

// Handle browser back/forward
window.addEventListener('popstate', e => {
  const postId = e.state?.postId ?? getPostIdFromUrl();
  if (postId) {
    openPost(postId, false); // false = don't update URL again
  } else {
    closeModal();
  }
});

function themeOf(post) {
  const theme = { ...DEFAULT_THEME, ...(post.theme || {}) };
  if (!ANIMS.includes(theme.animation)) theme.animation = 'none';
  const font = FONTS[theme.font] || FONTS[DEFAULT_THEME.font];
  return { theme, font };
}

function cardStyle(theme, font) {
  return [
    `--bg:${theme.bg}`, `--fg:${theme.text}`, `--line:${theme.text}`,
    `--muted:${hexToRgba(theme.text, .65)}`, `--soft:${hexToRgba(theme.text, .08)}`,
    `--anim:${hexToRgba(theme.text, .12)}`, `font-family:${font.family}`,
  ].join(';');
}

function render() {
  emptyEl.hidden = posts.length > 0;
  listEl.innerHTML = posts.map(post => {
    const { theme, font } = themeOf(post);
    return `
    <article class="post-card" data-id="${escapeHtml(post.id)}" tabindex="0" role="button"
      aria-label="${escapeHtml(t('post.open', { title: post.title }))}" style="${escapeHtml(cardStyle(theme, font))}">
      <div class="post-card__bg post-bg ${theme.animation}"></div>
      ${post.image
        ? `<div class="post-card__image"><img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)}" loading="lazy"></div>`
        : `<div class="post-card__image post-card__image--empty">▚</div>`}
      <div class="post-card__body">
        <h2 class="post-card__title">${escapeHtml(post.title)}</h2>
        <time class="post-card__date">${formatDate(post.createdAt)}</time>
        <p class="post-card__excerpt">${escapeHtml(excerpt(post.content))}</p>
        <span class="post-card__more">${escapeHtml(t('post.more'))}</span>
      </div>
    </article>`;
  }).join('');
}

function openPost(id, updateUrlFlag = true) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  const { theme, font } = themeOf(post);
  loadFonts([theme.font]);
  modalContent.style.background = theme.bg;
  modalContent.style.color = theme.text;
  modalContent.style.setProperty('--anim', hexToRgba(theme.text, 0.13));
  modalArticle.style.fontFamily = font.family;
  postBg.className = 'post-bg ' + theme.animation;

  modalArticle.innerHTML = `
    ${post.image ? `<img class="post-full__image" src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)}">` : ''}
    <h1>${escapeHtml(post.title)}</h1>
    <time class="post-full__date">${formatDate(post.createdAt)}</time>
    <div class="post-full__text">${renderRich(post.content)}</div>
  `;
  modal.hidden = false;
  document.body.classList.add('no-scroll');
  modal.querySelector('.modal-close').focus();

  currentPostId = id;
  if (updateUrlFlag) {
    updateUrl(id);
    // Push state for back button support
    history.pushState({ postId: id }, '', `/post/${id}`);
  }
}

function closeModal() {
  closeLightbox();
  modal.hidden = true;
  document.body.classList.remove('no-scroll');
  currentPostId = null;
  updateUrl(null);
}

function openLightbox(src, alt) {
  lightboxImg.src = src;
  lightboxImg.alt = alt || '';
  lightbox.hidden = false;
  lightbox.querySelector('.lightbox-close').focus();
}

function closeLightbox() {
  lightbox.hidden = true;
  lightboxImg.removeAttribute('src');
}

listEl.addEventListener('click', e => {
  const card = e.target.closest('.post-card');
  if (card) openPost(card.dataset.id);
});

listEl.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const card = e.target.closest('.post-card');
  if (card) { e.preventDefault(); openPost(card.dataset.id); }
});

modal.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) closeModal();
});

modalArticle.addEventListener('click', e => {
  const img = e.target.closest('.post-full__image, .post-inline-image');
  if (img) openLightbox(img.getAttribute('src'), img.getAttribute('alt'));
});

lightbox.addEventListener('click', e => {
  if (e.target === lightbox || e.target === lightboxImg || e.target.closest('[data-lightbox-close]')) closeLightbox();
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!lightbox.hidden) closeLightbox();
  else if (!modal.hidden) closeModal();
});

(async () => {
  await loadLang();
  try {
    const data = await BlogAPI.posts();
    posts = data.posts || data || [];
  } catch {
    posts = [];
  }
  loadFonts(posts.map(p => p.theme && p.theme.font).filter(Boolean));
  render();

  // Handle deep linking: if URL is /post/:id, open that post
  const initialPostId = getPostIdFromUrl();
  if (initialPostId) {
    openPost(initialPostId, false); // false = don't push state again
  }
})();