// Сброс пароля администратора с сервера (если код восстановления потерян).
// Использование:
//   node reset-password.js "новый-пароль-минимум-8-символов"
//   node reset-password.js            (сгенерирует пароль и код восстановления)
// После сброса перезапустите server.js: старые сессии хранятся в памяти процесса.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, 'data', 'config.json');
const RECOVERY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PW_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_+=?';

const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const randomString = (chars, len) => {
  let out = '';
  const bytes = crypto.randomBytes(len);
  for (const n of bytes) out += chars[n % chars.length];
  return out;
};
const makeRecovery = () => randomString(RECOVERY_CHARS, 16).match(/.{4}/g).join('-');
const hashPassword = (pw, salt, slug) => crypto.scryptSync(pw, salt + ':' + slug, 64).toString('hex');
const hashRecovery = (code, salt, slug) => crypto.scryptSync(normCode(code), salt + ':' + slug, 64).toString('hex');

function main() {
  if (!fs.existsSync(FILE)) {
    console.error('Не найден data/config.json. Сначала запустите блог и пройдите /setup.');
    process.exit(1);
  }

  let cfg;
  try {
    cfg = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    console.error('Не удалось прочитать data/config.json.');
    process.exit(1);
  }

  if (!cfg.slug) {
    console.error('В data/config.json нет адреса админки (slug).');
    process.exit(1);
  }

  let password = process.argv[2];
  let generated = false;
  if (!password) {
    password = randomString(PW_CHARS, 20);
    generated = true;
  }
  if (password.length < 8) {
    console.error('Пароль должен быть не короче 8 символов.');
    process.exit(1);
  }

  const recoveryCode = makeRecovery();
  cfg.salt = crypto.randomBytes(16).toString('hex');
  cfg.hash = hashPassword(password, cfg.salt, cfg.slug);
  cfg.recoverySalt = crypto.randomBytes(16).toString('hex');
  cfg.recoveryHash = hashRecovery(recoveryCode, cfg.recoverySalt, cfg.slug);

  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2));
  fs.renameSync(tmp, FILE);

  console.log('');
  if (generated) console.log('Новый пароль:', password);
  else console.log('Пароль обновлён.');
  console.log('Новый код восстановления:', recoveryCode);
  console.log('');
  console.log('Сохраните пароль и код. Перезапустите server.js, чтобы завершить старые сессии.');
}

main();
