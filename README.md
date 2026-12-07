# blog

<img width="1109" height="919" alt="Снимок экрана 2026-12-07 095939" src="https://github.com/user-attachments/assets/230267e0-8d64-40b1-8068-9e074ee2de3c" />

A simple blog built with HTML/CSS/JS + Node.js — no dependencies, no database. Posts, settings, and photos are stored as files alongside the site.

## Features

- create, edit, and delete posts;
- gallery: upload photos with optional in-browser compression (JPEG up to 1280px) or without compression (original up to 8 MB);
- the photo for a post is selected from the gallery;
- text formatting: **bold**, *italic*, underline, strikethrough, `code`, links;
- insert photos from the gallery between text paragraphs;
- a separate theme for each post: background color, text color, font (16 Google Fonts), background animation (`grid`, `dots`);
- a separate theme for the whole site: same colors, font, and animation;
- site settings: title, footer text, favicon, language;
- the post card on the home page is tinted with its theme, and the photo preview gets a shade of the background color;
- photos in a post open full-screen on click;
- English interface by default, Russian can be enabled in settings;
- secret admin address, scrypt password hash, brute-force protection, password recovery via a one-time code.
  
<img width="1157" height="1232" alt="Снимок экрана 2026-12-07 095951" src="https://github.com/user-attachments/assets/1018065b-6137-409f-9e09-ad8e95af1d6d" />

## Quick Start

Requires Node.js 18 or newer.

```bash
node server.js
# http://localhost:3000
```

You can change the port:

```bash
PORT=8080 node server.js
```

PowerShell:

```powershell
$env:PORT=8080; node server.js
```

On first run, `/setup` opens:

1. Come up with a **secret admin address** or click "generate".
2. Come up with a **password** (at least 8 characters) or click "generate".
3. Save the **recovery code** — it is shown only once.
4. Write down a link like `/admin/<address>` — it is not published anywhere.

<img width="1096" height="893" alt="Снимок экрана 2026-12-07 095714" src="https://github.com/user-attachments/assets/9f9a3d9c-88e1-4a44-877c-ec91fc5fbfcc" />

If the link is lost, the address is in `data/config.json` (the `slug` field). Do not delete `data/config.json` without a backup: losing it means losing access to the admin panel.

## Admin Panel

All actions are performed via the secret link `/admin/<address>`:

- **Posts** — create, edit, delete.
- **Post text** — a formatting toolbar above the field:
  - `B` — bold, `I` — italic, `U` — underline, `S` — strikethrough;
  - `</>` — code, `↗` — link, `▣` — insert a photo from the gallery.
- **Post image** — selected from the gallery; there is no separate upload in the post form.
- **Gallery** — upload and delete photos. The "compress image" checkbox:
  - on — JPEG up to 1280px;
  - off — the original is uploaded with its format preserved.
- **Settings** — site title, footer text, favicon, language, whole-site theme.
- **Password recovery** — generate a new one-time code.
- **Change password** — current + new password.

### Text Markup

| What to do | How to write it |
|---|---|
| Bold | `**text**` |
| Italic | `*text*` |
| Underline | `__text__` |
| Strikethrough | `~~text~~` |
| Code | `` `text` `` |
| Link | `[text](https://example.com)` |
| Photo between text | `![caption](/uploads/file.jpg)` |

The toolbar buttons insert the markup automatically. An empty line separates paragraphs. Gallery photos are inserted with the `▣` button.

## Password Recovery

### If you saved the recovery code

1. Open your `/admin/<address>` link.
2. Click **"forgot password?"**.
3. Enter the recovery code and a new password.
4. After the reset, the server will show a **new recovery code** — save it.
5. All old sessions are terminated.

The code is one-time: after a successful reset it is replaced. Code guessing is limited: 5 failed attempts from one IP → a 10-minute lockout.

### If the recovery code is lost

On the server, in the blog folder:

```bash
node reset-password.js "new-password-at-least-8-characters"
```

Or without a password — the script will generate a new password and recovery code:

```bash
node reset-password.js
```

The script will print the new password (if it generated one), the new recovery code, and ask you to restart the server. After the restart, old sessions stop working.

## Language

By default the site is in English. Russian is enabled in the admin panel: **Settings → site language**. The value is stored in `data/config.json` (the `lang` field). The entire interface is translated: home page, admin panel, setup, notifications, and dates.

## Files

| Path | Contents |
|---|---|
| `data/config.json` | admin address, password salt and scrypt hash, recovery code, site settings |
| `data/posts.json` | posts (text + theme + photo path) |
| `uploads/` | uploaded images and the site favicon (`/uploads/...`) |
| `reset-password.js` | emergency password reset from the server |

`data/*`, `server.js`, `admin.html`, and `reset-password.js` are not served over HTTP. The admin panel is accessible only via the secret address.

## Deploying to a Server

Below is an example for Linux (Ubuntu/Debian). On Windows the start commands are the same, except that instead of systemd/Nginx use Task Scheduler or NSSM, plus any reverse proxy.

### 1. Prepare the server

```bash
# Node.js 18+ (example via NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
```

Create a separate user for the site (do not run as root):

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin blog
```

### 2. Copy the files

```bash
sudo mkdir -p /var/www/blog
sudo rsync -a ./blog/ /var/www/blog/
sudo chown -R blog:blog /var/www/blog
```

Write permissions are needed only for `data/` and `uploads/`:

```bash
sudo chmod 700 /var/www/blog/data
sudo chmod 755 /var/www/blog/uploads
sudo chmod 600 /var/www/blog/data/config.json
```

Do not make `data/` accessible from the web server. The site should work only through the Node.js proxy.

### 3. Run manually and complete the setup

```bash
cd /var/www/blog
sudo -u blog PORT=3000 node server.js
```

Open `http://server-IP:3000`, complete `/setup`, and save the link, password, and recovery code. After verifying, stop the process (`Ctrl+C`).

### 4. systemd (autostart)

Create `/etc/systemd/system/blog.service`:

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

Enable and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now blog
sudo systemctl status blog
```

Logs:

```bash
journalctl -u blog -f
```

### 5. Nginx + HTTPS

Example `/etc/nginx/sites-available/blog`:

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

Important: `X-Forwarded-Proto https` enables `Secure` on the session cookie.

```bash
sudo ln -s /etc/nginx/sites-available/blog /etc/nginx/sites-enabled/blog
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d example.com -d www.example.com
```

If you don't have a certificate yet, set up the HTTP proxy first and obtain the certificate via Certbot.

### 6. Caddy (alternative to Nginx)

`/etc/caddy/Caddyfile`:

```caddy
example.com {
    reverse_proxy 127.0.0.1:3000
    request_body {
        max_size 12MB
    }
}
```

Caddy will obtain the HTTPS certificate itself and pass `X-Forwarded-Proto`.

### 7. Firewall

Open only 80 and 443. The Node.js port (3000) should listen on localhost or be blocked by the firewall:

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

If Node.js listens on `0.0.0.0:3000`, close 3000 to the outside and leave access only through the reverse proxy.

### 8. Updating the site

```bash
sudo systemctl stop blog
sudo cp -a /var/www/blog/data /var/backups/blog-data-$(date +%F)
sudo cp -a /var/www/blog/uploads /var/backups/blog-uploads-$(date +%F)
sudo rsync -a --exclude data --exclude uploads ./blog/ /var/www/blog/
sudo chown -R blog:blog /var/www/blog
sudo systemctl start blog
```

Do not overwrite `data/` and `uploads/` when updating the code.

### 9. Backups

It is enough to save `data/` and `uploads/`:

```bash
sudo tar czf /var/backups/blog-$(date +%F).tar.gz -C /var/www/blog data uploads
```

If `data/config.json` is lost, you cannot restore access without a backup: you'll have to go through `/setup` again (posts in `data/posts.json` will be preserved).

## Security

- the password is not stored in plain text: `scrypt` + a unique salt, compared via `timingSafeEqual`;
- the session is stored in an HttpOnly cookie (`SameSite=Strict`, `Secure` over HTTPS), 24 hours;
- 5 failed logins from one IP → a 10-minute lockout;
- the recovery code is stored only as a scrypt hash, one-time, with the same brute-force lockout;
- CSP, path traversal protection, size limits (photos up to 8 MB, requests up to 12 MB);
- `data/`, `server.js`, `admin.html`, and `reset-password.js` are not served over HTTP;
- sessions are kept in memory: after a server restart you need to log in again;
- there is no default password — it is set during setup.

## Structure

```
blog/
├── index.html          # post feed
├── setup.html          # first run
├── admin.html          # admin panel (only /admin/<slug>)
├── server.js           # static + API
├── reset-password.js   # emergency password reset
├── data/               # config.json, posts.json
├── uploads/            # photos and site favicon
├── css/style.css
└── js/
    ├── i18n.js         # English/Russian interface
    ├── storage.js      # API client, fonts, markup, utilities
    ├── app.js          # home page, modal, full-screen photo
    ├── admin.js        # admin panel
    └── setup.js        # setup
```
