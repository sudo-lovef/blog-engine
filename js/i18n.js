// Локализация: по умолчанию английский, русский включается в настройках.
let SITE_LANG = 'en';
let SITE = null;

const I18N = {
  en: {
    'title.index': 'blog', 'title.admin': 'admin', 'title.setup': 'blog setup',
    brand: 'blog', tagline: 'just a blog', footer: 'html · css · js · no database',
    'nav.home': '← home',
    'empty.title': 'no posts yet', 'empty.text': 'the first post will appear here',
    'post.open': 'Open post: {title}', 'post.more': 'read more →',
    'lightbox.close': 'Close',
    'login.title': 'sign in', 'login.hint': 'Enter the admin password.',
    'login.password': 'password', 'login.submit': 'sign in',
    'login.forgot': 'forgot password?',
    'login.recoveryTitle': 'password reset',
    'login.recoveryHint': 'Enter your saved recovery code and a new password. The code is replaced after use.',
    'login.recoveryCode': 'recovery code',
    'login.newPassword': 'new password (min. 8 characters)',
    'login.reset': 'reset password', 'login.back': 'back to sign in',
    'login.recoveryDone': 'Password changed. Save the new recovery code:',
    'login.continue': 'continue to admin',
    'admin.title': 'admin', 'admin.logout': 'log out',
    'admin.tabPosts': 'posts', 'admin.tabGallery': 'gallery', 'admin.tabSite': 'site',
    'admin.newPost': 'new post', 'admin.editPost': 'edit post',
    'admin.titleLabel': 'title *', 'admin.titlePh': 'Post title',
    'admin.contentLabel': 'post text *', 'admin.contentPh': 'Post text. Blank lines separate paragraphs.',
    'admin.mdHint': 'Select text, then use the buttons. Photos are inserted from the gallery.',
    'admin.mdBold': 'Bold', 'admin.mdItalic': 'Italic', 'admin.mdUnderline': 'Underline',
    'admin.mdStrike': 'Strikethrough', 'admin.mdCode': 'Code', 'admin.mdLink': 'Link',
    'admin.mdImage': 'Insert photo',
    'admin.linkPrompt': 'Link URL', 'admin.linkText': 'link text', 'admin.imageAlt': 'photo',
    'admin.image': 'image', 'admin.imageHint': 'Drop an image here or',
    'admin.fromGallery': 'choose from gallery',
    'admin.galleryHint': 'Upload photos in the gallery, then select one here.',
    'admin.compress': 'compress image (JPEG, max 1280px)',
    'admin.selectPhoto': 'Select photo',
    'admin.noPhotosPick': 'No photos in the gallery yet — upload one first.',
    'admin.chooseFile': 'choose a file', 'admin.removeImage': 'remove image',
    'admin.publish': 'publish', 'admin.save': 'save changes', 'admin.cancel': 'cancel',
    'admin.theme': 'post theme', 'admin.bg': 'background color', 'admin.text': 'text color',
    'admin.font': 'font', 'admin.anim': 'background animation',
    'admin.previewTitle': 'post preview', 'admin.previewText': 'Sample text in the selected font.',
    'admin.posts': 'posts', 'admin.noPosts': 'No posts yet — create the first one.',
    'admin.gallery': 'gallery', 'admin.noPhotos': 'No uploaded photos yet.',
    'admin.password': 'change password', 'admin.oldPassword': 'current password',
    'admin.newPassword': 'new password (min. 8 characters)', 'admin.repeatPassword': 'repeat new password',
    'admin.changePassword': 'change password',
    'admin.settings': 'settings', 'admin.language': 'site language',
    'admin.siteName': 'site name', 'admin.siteTagline': 'tagline', 'admin.siteFooter': 'footer text', 'admin.siteIcon': 'site icon',
    'admin.chooseIcon': 'choose icon', 'admin.removeIcon': 'remove icon', 'admin.noIcon': 'no icon',
    'admin.iconHint': 'Upload a small PNG or JPG image. It becomes the browser tab icon.',
    'admin.siteTheme': 'site theme', 'admin.sitePreview': 'site preview',
    'admin.recovery': 'password recovery', 'admin.genRecovery': 'generate recovery code',
    'admin.recoveryHint': 'A one-time code for password reset. Save it somewhere safe; it is shown only once.',
    'admin.recoveryCode': 'new recovery code:',
    'admin.saveSettings': 'save settings', 'admin.viewSite': 'view site',
    'lang.en': 'English', 'lang.ru': 'Русский',
    'anim.none': 'none', 'anim.grid': 'grid', 'anim.dots': 'dots',
    'anim.cursor': 'cursor ✦',
    'toast.uploaded': 'Photo uploaded ✓', 'toast.published': 'Post published ✓',
    'toast.updated': 'Post updated ✓', 'toast.deleted': 'Post deleted',
    'toast.photoDeleted': 'Photo deleted', 'toast.passwordChanged': 'Password changed ✓',
    'toast.settingsSaved': 'Settings saved ✓', 'toast.sessionExpired': 'Session expired, sign in again',
    'toast.recovery': 'Recovery code generated ✓',
    'confirm.deletePost': 'Delete post “{title}”?', 'confirm.deletePhoto': 'Delete this photo?',
    'error.mismatch': 'Passwords do not match',
    'setup.firstRun': 'first run',
    'setup.title': 'setup',
    'setup.hint': 'Choose a secret admin address and password. Save them: the address is required to sign in.',
    'setup.slug': 'admin address', 'setup.generate': 'generate', 'setup.link': 'link:',
    'setup.password': 'password (min. 8 characters)', 'setup.repeat': 'repeat password',
    'setup.create': 'create blog', 'setup.done': 'done',
    'setup.doneText': 'The admin panel is available at:', 'setup.doneHint': 'Save the link and password. The link is never published.',
    'setup.recovery': 'recovery code (save it):',
    'setup.recoveryHint': 'One-time code for password reset. It will not be shown again.',
    'setup.already': 'already configured', 'setup.alreadyText': 'The blog is already set up. Sign in with your saved link and password.',
  },
  ru: {
    'title.index': 'блог', 'title.admin': 'админка', 'title.setup': 'настройка блога',
    brand: 'блог', tagline: 'просто блог', footer: 'html · css · js · без базы данных',
    'nav.home': '← на главную',
    'empty.title': 'постов пока нет', 'empty.text': 'первый пост появится здесь',
    'post.open': 'Открыть пост: {title}', 'post.more': 'читать полностью →',
    'lightbox.close': 'Закрыть',
    'login.title': 'вход', 'login.hint': 'Введите пароль администратора.',
    'login.password': 'пароль', 'login.submit': 'войти',
    'login.forgot': 'забыли пароль?',
    'login.recoveryTitle': 'сброс пароля',
    'login.recoveryHint': 'Введите сохранённый код восстановления и новый пароль. После сброса код заменится.',
    'login.recoveryCode': 'код восстановления',
    'login.newPassword': 'новый пароль (мин. 8 символов)',
    'login.reset': 'сбросить пароль', 'login.back': 'назад ко входу',
    'login.recoveryDone': 'Пароль изменён. Сохраните новый код восстановления:',
    'login.continue': 'перейти в админку',
    'admin.title': 'админка', 'admin.logout': 'выйти',
    'admin.tabPosts': 'посты', 'admin.tabGallery': 'галерея', 'admin.tabSite': 'сайт',
    'admin.newPost': 'новый пост', 'admin.editPost': 'редактирование поста',
    'admin.titleLabel': 'заголовок *', 'admin.titlePh': 'Заголовок поста',
    'admin.contentLabel': 'текст поста *', 'admin.contentPh': 'Текст поста. Пустые строки разделяют абзацы.',
    'admin.mdHint': 'Выделите текст и нажмите кнопку. Фото вставляются из галереи.',
    'admin.mdBold': 'Жирный', 'admin.mdItalic': 'Курсив', 'admin.mdUnderline': 'Подчёркивание',
    'admin.mdStrike': 'Зачёркивание', 'admin.mdCode': 'Код', 'admin.mdLink': 'Ссылка',
    'admin.mdImage': 'Вставить фото',
    'admin.linkPrompt': 'Адрес ссылки', 'admin.linkText': 'текст ссылки', 'admin.imageAlt': 'фото',
    'admin.image': 'картинка', 'admin.imageHint': 'Перетащите картинку сюда или',
    'admin.fromGallery': 'выбрать из галереи',
    'admin.galleryHint': 'Загрузите фото в галерею, затем выберите его здесь.',
    'admin.compress': 'сжать изображение (JPEG, до 1280px)',
    'admin.selectPhoto': 'Выбрать фото',
    'admin.noPhotosPick': 'В галерее пока нет фото — сначала загрузите.',
    'admin.chooseFile': 'выберите файл', 'admin.removeImage': 'удалить картинку',
    'admin.publish': 'опубликовать', 'admin.save': 'сохранить изменения', 'admin.cancel': 'отменить',
    'admin.theme': 'тема поста', 'admin.bg': 'цвет фона', 'admin.text': 'цвет текста',
    'admin.font': 'шрифт', 'admin.anim': 'анимация фона',
    'admin.previewTitle': 'превью поста', 'admin.previewText': 'Пример текста выбранным шрифтом.',
    'admin.posts': 'посты', 'admin.noPosts': 'Постов пока нет — создайте первый!',
    'admin.gallery': 'галерея', 'admin.noPhotos': 'Загруженных фото пока нет.',
    'admin.password': 'смена пароля', 'admin.oldPassword': 'текущий пароль',
    'admin.newPassword': 'новый пароль (мин. 8 символов)', 'admin.repeatPassword': 'повторите новый пароль',
    'admin.changePassword': 'изменить пароль',
    'admin.settings': 'настройки', 'admin.language': 'язык сайта',
    'admin.siteName': 'название сайта', 'admin.siteTagline': 'слоган', 'admin.siteFooter': 'текст подвала', 'admin.siteIcon': 'значок сайта',
    'admin.chooseIcon': 'выбрать значок', 'admin.removeIcon': 'удалить значок', 'admin.noIcon': 'значка нет',
    'admin.iconHint': 'Загрузите небольшую картинку PNG или JPG. Она станет значком вкладки браузера.',
    'admin.siteTheme': 'тема сайта', 'admin.sitePreview': 'превью сайта',
    'admin.recovery': 'восстановление пароля', 'admin.genRecovery': 'сгенерировать код восстановления',
    'admin.recoveryHint': 'Одноразовый код для сброса пароля. Сохраните его в надёжном месте: он показывается только один раз.',
    'admin.recoveryCode': 'новый код восстановления:',
    'admin.saveSettings': 'сохранить настройки', 'admin.viewSite': 'открыть сайт',
    'lang.en': 'English', 'lang.ru': 'Русский',
    'anim.none': 'нет', 'anim.grid': 'сетка', 'anim.dots': 'точки',
    'anim.cursor': 'курсор ✦',
    'toast.uploaded': 'Фото загружено ✓', 'toast.published': 'Пост опубликован ✓',
    'toast.updated': 'Пост обновлён ✓', 'toast.deleted': 'Пост удалён',
    'toast.photoDeleted': 'Фото удалено', 'toast.passwordChanged': 'Пароль изменён ✓',
    'toast.settingsSaved': 'Настройки сохранены ✓', 'toast.sessionExpired': 'Сессия истекла, войдите снова',
    'toast.recovery': 'Код восстановления создан ✓',
    'confirm.deletePost': 'Удалить пост «{title}»?', 'confirm.deletePhoto': 'Удалить это фото?',
    'error.mismatch': 'Пароли не совпадают',
    'setup.firstRun': 'первый запуск',
    'setup.title': 'настройка',
    'setup.hint': 'Придумайте секретный адрес админки и пароль. Сохраните их: адрес понадобится для входа.',
    'setup.slug': 'адрес админки', 'setup.generate': 'сгенерировать', 'setup.link': 'ссылка:',
    'setup.password': 'пароль (мин. 8 символов)', 'setup.repeat': 'повторите пароль',
    'setup.create': 'создать блог', 'setup.done': 'готово',
    'setup.doneText': 'Админка доступна по адресу:', 'setup.doneHint': 'Сохраните ссылку и пароль. Ссылка нигде не публикуется.',
    'setup.recovery': 'код восстановления (сохраните его):',
    'setup.recoveryHint': 'Одноразовый код для сброса пароля. Больше он не будет показан.',
    'setup.already': 'уже настроено', 'setup.alreadyText': 'Блог уже создан. Вход — по сохранённой ссылке и паролю.',
  },
};

// Английские подписи для сообщений сервера (сервер отвечает по-русски).
const ERR_EN = {
  'Блог уже настроен': 'Blog is already configured',
  'Адрес: 6–32 символа (a-z, 0-9, дефис), не служебное слово': 'Address: 6–32 chars (a-z, 0-9, hyphen), not a reserved word',
  'Пароль должен быть не короче 8 символов': 'Password must be at least 8 characters',
  'Блог ещё не настроен': 'Blog is not configured yet',
  'Слишком много попыток. Попробуйте через 10 минут.': 'Too many attempts. Try again in 10 minutes.',
  'Неверный адрес или пароль': 'Invalid address or password',
  'Неверный код восстановления': 'Invalid recovery code',
  'Код восстановления не настроен. Используйте reset-password.js на сервере.':
    'Recovery code is not configured. Use reset-password.js on the server.',
  'Требуется вход': 'Sign-in required',
  'Текущий пароль неверный': 'Current password is incorrect',
  'Пароль слишком короткий (мин. 8 символов)': 'Password is too short (min. 8 characters)',
  'Заголовок и текст обязательны': 'Title and text are required',
  'Слишком длинный заголовок': 'Title is too long',
  'Пост не найден': 'Post not found',
  'Неподдерживаемый формат изображения': 'Unsupported image format',
  'Пустой файл': 'Empty file',
  'Файл больше 8 МБ': 'File is larger than 8 MB',
  'Слишком большой запрос': 'Request is too large',
  'Некорректный JSON': 'Invalid JSON',
  'Ошибка запроса': 'Request error',
  'Не найдено': 'Not found',
  'Метод не поддерживается': 'Method not supported',
  'Недопустимый язык': 'Unsupported language',
  'Ошибка сервера': 'Server error',
  'Это не изображение': 'This is not an image',
  'Не удалось прочитать изображение': 'Could not read the image',
  'Ошибка настройки': 'Setup error',
};

function t(key, vars) {
  const dict = I18N[SITE_LANG] || I18N.en;
  let s = dict[key] ?? I18N.en[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
}

function errText(msg) {
  return SITE_LANG === 'ru' ? msg : (ERR_EN[msg] || msg);
}

function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-title]').forEach(el => {
    el.title = t(el.dataset.i18nTitle);
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.title);
  });
}

async function loadLang() {
  try {
    SITE = await fetch('/api/site').then(r => r.json());
    SITE_LANG = SITE.lang === 'ru' ? 'ru' : 'en';
  } catch {}
  document.documentElement.lang = SITE_LANG;
  applyI18n();
  if (typeof applySite === 'function') applySite(SITE);
}
