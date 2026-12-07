// Первый запуск: генерация адреса и пароля, создание конфигурации.
const $ = id => document.getElementById(id);
const card = $('setup-card');
const doneCard = $('done-card');
const slugInput = $('slug');
const pwInput = $('password');
const pw2Input = $('password2');
const preview = $('slug-preview');
const errEl = $('setup-error');
const recoveryBox = $('recovery-box'), recoveryValue = $('setup-recovery');

const SLUG_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const PW_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_+=?';

function randomString(chars, len) {
  const h = [];
  crypto.getRandomValues(new Uint32Array(len)).forEach(n => h.push(chars[n % chars.length]));
  return h.join('');
}

function updatePreview() {
  preview.textContent = '/admin/' + (slugInput.value || '…');
  card.hidden = false;
}

doneCard.hidden = true;
card.hidden = true;

(async () => {
  await loadLang();
  try {
    const r = await fetch('/api/status');
    const s = await r.json();
    if (s.setup) {
      doneCard.hidden = false;
      $('done-title').textContent = t('setup.already');
      $('done-text').textContent = t('setup.alreadyText');
      $('admin-link').hidden = true;
      $('done-hint').hidden = true;
      recoveryBox.hidden = true;
      return;
    }
  } catch {}
  card.hidden = false;
})();

$('gen-slug').addEventListener('click', () => {
  slugInput.value = randomString(SLUG_CHARS, 16);
  updatePreview();
});

$('gen-pass').addEventListener('click', () => {
  const pw = randomString(PW_CHARS, 16);
  pwInput.value = pw;
  pw2Input.value = pw;
  pwInput.type = 'text';
  pw2Input.type = 'text';
});

slugInput.addEventListener('input', updatePreview);

$('setup-form').addEventListener('submit', async e => {
  e.preventDefault();
  errEl.hidden = true;
  if (pwInput.value !== pw2Input.value) {
    errEl.textContent = t('error.mismatch');
    errEl.hidden = false;
    return;
  }
  try {
    const r = await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: slugInput.value.trim(), password: pwInput.value }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(errText(data.error || 'Ошибка настройки'));
    card.hidden = true;
    doneCard.hidden = false;
    $('admin-link').href = data.adminUrl;
    $('admin-link').textContent = data.adminUrl;
    if (data.recoveryCode) {
      recoveryValue.textContent = data.recoveryCode;
      recoveryBox.hidden = false;
    }
  } catch (err) {
    errEl.textContent = err.message;
    errEl.hidden = false;
  }
});
