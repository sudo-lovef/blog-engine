# блог

Простой блог на HTML/CSS/JS + Node.js без зависимостей и без базы данных. Посты, настройки и фото хранятся файлами рядом с сайтом.

## Возможности

- создание, редактирование и удаление постов;
- галерея: загрузка фото с необязательным сжатием в браузере (JPEG до 1280px) или без сжатия (оригинал до 8 МБ);
- фото для поста выбирается из галереи;
- форматирование текста: **жирный**, *курсив*, подчёркивание, зачёркивание, `код`, ссылки;
- вставка фотографий из галереи между абзацами текста;
- отдельная тема каждого поста: цвет фона, цвет текста, шрифт (16 шрифтов Google Fonts), анимация фона (`grid`, `dots`);
- отдельная тема всего сайта: те же цвета, шрифт и анимация;
- настройки сайта: название, текст подвала, значок (favicon), язык;
- карточка поста на главной окрашена в его тему, превью фото получает оттенок фона;
- фото в посте открывается на весь экран по клику;
- английский интерфейс по умолчанию, русский включается в настройках;
- секретный адрес админки, scrypt-хеш пароля, защита от подбора, восстановление пароля по одноразовому коду.

## Быстрый запуск

Нужен Node.js 18 или новее.

```bash
node server.js
# http://localhost:3000
```

Порт можно изменить:

```bash
PORT=8080 node server.js
```

PowerShell:

```powershell
$env:PORT=8080; node server.js
```

При первом запуске откроется `/setup`:

1. Придумайте **секретный адрес админки** или нажмите «сгенерировать».
2. Придумайте **пароль** (минимум 8 символов) или нажмите «сгенерировать».
3. Сохраните **код восстановления** — он показывается один раз.
4. Запишите ссылку вида `/admin/<адрес>` — она нигде не публикуется.

Если ссылка потеряна, адрес есть в `data/config.json` (поле `slug`). Не удаляйте `data/config.json` без резервной копии: вместе с ним пропадёт доступ к админке.

## Админка

Все действия выполняются по секретной ссылке `/admin/<адрес>`:

- **Посты** — создание, редактирование, удаление.
- **Текст поста** — панель форматирования над полем:
  - `B` — жирный, `I` — курсив, `U` — подчёркивание, `S` — зачёркивание;
  - `</>` — код, `↗` — ссылка, `▣` — вставить фото из галереи.
- **Картинка поста** — выбирается из галереи, отдельной загрузки в форме поста нет.
- **Галерея** — загрузка фото и удаление. Галочка «сжать изображение»:
  - включена — JPEG до 1280px;
  - выключена — загружается оригинал с сохранением формата.
- **Настройки** — название сайта, текст подвала, значок, язык, тема всего сайта.
- **Восстановление пароля** — генерация нового одноразового кода.
- **Смена пароля** — текущий + новый пароль.

### Разметка текста

| Что сделать | Как записать |
|---|---|
| Жирный | `**текст**` |
| Курсив | `*текст*` |
| Подчёркивание | `__текст__` |
| Зачёркивание | `~~текст~~` |
| Код | `` `текст` `` |
| Ссылка | `[текст](https://example.com)` |
| Фото между текстом | `![описание](/uploads/файл.jpg)` |

Кнопки панели вставляют разметку автоматически. Пустая строка разделяет абзацы. Фото из галереи вставляется кнопкой `▣`.

## Восстановление пароля

### Если код восстановления сохранён

1. Откройте свою ссылку `/admin/<адрес>`.
2. Нажмите **«забыли пароль?»**.
3. Введите код восстановления и новый пароль.
4. После сброса сервер покажет **новый код восстановления** — сохраните его.
5. Все старые сессии завершаются.

Код одноразовый: после успешного сброса он заменяется. Подбор кода ограничен: 5 ошибок с одного IP → блокировка на 10 минут.

### Если код восстановления потерян

На сервере, в папке блога:

```bash
node reset-password.js "новый-пароль-минимум-8-символов"
```

Или без пароля — скрипт сгенерирует новый пароль и код восстановления:

```bash
node reset-password.js
```

Скрипт выведет новый пароль (если сгенерировал), новый код восстановления и попросит перезапустить сервер. После перезапуска старые сессии перестанут действовать.

## Язык

По умолчанию сайт на английском. Русский включается в админке: **Настройки → язык сайта**. Значение хранится в `data/config.json` (поле `lang`). Переводится весь интерфейс: главная, админка, настройка, уведомления и даты.

## Файлы

| Путь | Содержимое |
|---|---|
| `data/config.json` | адрес админки, соль и scrypt-хеш пароля, код восстановления, настройки сайта |
| `data/posts.json` | посты (текст + тема + путь к фото) |
| `uploads/` | загруженные изображения и значок сайта (`/uploads/...`) |
| `reset-password.js` | аварийный сброс пароля с сервера |

`data/*`, `server.js`, `admin.html` и `reset-password.js` не отдаются по HTTP. Админка доступна только по секретному адресу.

## Развёртывание на сервере

Ниже — пример для Linux (Ubuntu/Debian). Для Windows команды запуска те же, только вместо systemd/Nginx используйте Планировщик задач или NSSM и любой reverse proxy.

### 1. Подготовьте сервер

```bash
# Node.js 18+ (пример через NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
```

Создайте отдельного пользователя для сайта (не запускайте от root):

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin blog
```

### 2. Скопируйте файлы

```bash
sudo mkdir -p /var/www/blog
sudo rsync -a ./blog/ /var/www/blog/
sudo chown -R blog:blog /var/www/blog
```

Права на запись нужны только для `data/` и `uploads/`:

```bash
sudo chmod 700 /var/www/blog/data
sudo chmod 755 /var/www/blog/uploads
sudo chmod 600 /var/www/blog/data/config.json
```

Не делайте `data/` доступной из веб-сервера. Сайт должен работать только через прокси на Node.js.

### 3. Запустите вручную и пройдите настройку

```bash
cd /var/www/blog
sudo -u blog PORT=3000 node server.js
```

Откройте `http://IP-сервера:3000`, пройдите `/setup`, сохраните ссылку, пароль и код восстановления. После проверки остановите процесс (`Ctrl+C`).

### 4. systemd (автозапуск)

Создайте `/etc/systemd/system/blog.service`:

```ini
[Unit]
Description=Blog
After=network.target

[Service]
Type=simple
User=blog
Group=blog
WorkingDirectory=/var/www/blog
Environment=PORT=3000
ExecStart=/usr/bin/node /var/www/blog/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ReadWritePaths=/var/www/blog/data /var/www/blog/uploads

[Install]
WantedBy=multi-user.target
```

Включите и запустите:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now blog
sudo systemctl status blog
```

Логи:

```bash
journalctl -u blog -f
```

### 5. Nginx + HTTPS

Пример `/etc/nginx/sites-available/blog`:

```nginx
server {
    listen 80;
    server_name example.com www.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name example.com www.example.com;

    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    client_max_body_size 12m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

Важно: `X-Forwarded-Proto https` включает `Secure` у cookie сессии.

```bash
sudo ln -s /etc/nginx/sites-available/blog /etc/nginx/sites-enabled/blog
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d example.com -d www.example.com
```

Если сертификата ещё нет, сначала настройте HTTP-прокси и получите сертификат через Certbot.

### 6. Caddy (альтернатива Nginx)

`/etc/caddy/Caddyfile`:

```caddy
example.com {
    reverse_proxy 127.0.0.1:3000
    request_body {
        max_size 12MB
    }
}
```

Caddy сам получит HTTPS-сертификат и передаст `X-Forwarded-Proto`.

### 7. Firewall

Откройте только 80 и 443. Порт Node.js (3000) должен слушать localhost или быть закрыт файрволом:

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Если Node.js слушает `0.0.0.0:3000`, закройте 3000 снаружи и оставьте доступ только через reverse proxy.

### 8. Обновление сайта

```bash
sudo systemctl stop blog
sudo cp -a /var/www/blog/data /var/backups/blog-data-$(date +%F)
sudo cp -a /var/www/blog/uploads /var/backups/blog-uploads-$(date +%F)
sudo rsync -a --exclude data --exclude uploads ./blog/ /var/www/blog/
sudo chown -R blog:blog /var/www/blog
sudo systemctl start blog
```

Не перезаписывайте `data/` и `uploads/` при обновлении кода.

### 9. Резервные копии

Достаточно сохранять `data/` и `uploads/`:

```bash
sudo tar czf /var/backups/blog-$(date +%F).tar.gz -C /var/www/blog data uploads
```

Если потерян `data/config.json`, восстановить вход без резервной копии нельзя: придётся пройти `/setup` заново (посты в `data/posts.json` при этом сохранятся).

## Безопасность

- пароль не хранится открыто: `scrypt` + индивидуальная соль, сравнение через `timingSafeEqual`;
- сессия в HttpOnly-cookie (`SameSite=Strict`, `Secure` за HTTPS), 24 часа;
- 5 ошибок входа с одного IP → блокировка на 10 минут;
- код восстановления хранится только как scrypt-хеш, одноразовый, с такой же блокировкой подбора;
- CSP, защита от path traversal, лимиты размера (фото до 8 МБ, запрос до 12 МБ);
- `data/`, `server.js`, `admin.html` и `reset-password.js` не отдаются по HTTP;
- сессии хранятся в памяти: после перезапуска сервера нужно войти снова;
- пароля по умолчанию нет — он задаётся при настройке.

## Структура

```
blog/
├── index.html          # лента постов
├── setup.html          # первый запуск
├── admin.html          # админка (только /admin/<slug>)
├── server.js           # статика + API
├── reset-password.js   # аварийный сброс пароля
├── data/               # config.json, posts.json
├── uploads/            # фото и значок сайта
├── css/style.css
└── js/
    ├── i18n.js         # английский/русский интерфейс
    ├── storage.js      # API-клиент, шрифты, разметка, утилиты
    ├── app.js          # главная, модальное окно, полноэкранное фото
    ├── admin.js        # админка
    └── setup.js        # настройка
```
