# Simple Blog Engine

A lightweight blog built with plain HTML, CSS, JavaScript, and Node.js. No database, no dependencies, no build steps. Everything is stored as simple files.

![Blog screenshot](https://github.com/user-attachments/assets/578b713d-2b5e-4f5d-bbb8-5b793b8583dd)

---

## What You Get

- **Posts**: Create, edit, delete with rich text (bold, italic, underline, strikethrough, code, links)
- **Per-post themes**: Each post can have its own colors, font (16 Google Fonts), and background animation
- **Site-wide theme**: Set colors, font, and animation for the whole blog
- **Photo gallery**: Upload images (auto-compressed to 1280px JPEG or original up to 8MB)
- **Secure admin**: Secret URL + password, brute-force protection, one-time recovery codes
- **RSS feed**: Automatic RSS 2.0 at `/rss.xml`
- **Unique post URLs**: Each post gets a permanent link like `/post/abc-123`
- **Two languages**: English (default) and Russian
- **Zero dependencies**: Single `server.js` file runs everything

---

## Quick Start (Local)

**Requires Node.js 18+**

```bash
# Clone or download the project
cd blog-engine-repo

# Start the server
node server.js
# Opens at http://localhost:3000
```

**Change port if needed:**
```bash
# Linux/macOS
PORT=8080 node server.js

# Windows PowerShell
$env:PORT=8080; node server.js
```

### First Run Setup

1. Open `http://localhost:3000` → redirects to `/setup`
2. Choose a **secret admin address** (or click "generate")
3. Set a **password** (min 8 chars, or click "generate")
4. **SAVE THE RECOVERY CODE** — shown only once!
5. **SAVE THE ADMIN LINK** — looks like `/admin/your-secret-address` (never published)

> ⚠️ **Important**: If you lose the admin link, check `data/config.json` for the `slug` field. Never delete `data/config.json` without a backup — you'll lose admin access.

---

## Admin Panel

Visit your secret `/admin/<address>` link to manage everything:

| Tab | What You Can Do |
|-----|-----------------|
| **Posts** | Create, edit, delete posts |
| **Gallery** | Upload/delete photos (used in posts) |
| **Settings** | Site name, tagline, footer, favicon, language, site theme |
| **Password** | Change password, generate new recovery code |

### Writing Posts

- Use the toolbar above the editor for formatting
- **Text markup** (buttons insert these automatically):

| Style | Markup |
|-------|--------|
| Bold | `**text**` |
| Italic | `*text*` |
| Underline | `__text__` |
| Strikethrough | `~~text~~` |
| Code | `` `text` `` |
| Link | `[text](https://example.com)` |
| Photo | `![caption](/uploads/file.jpg)` |

- Blank line = new paragraph
- Click `▣` button to insert photos from gallery
- Each post gets its own theme (colors, font, animation)

---

## Password Recovery

### If You Have the Recovery Code
1. Go to your admin link
2. Click **"forgot password?"**
3. Enter recovery code + new password
4. **Save the NEW recovery code** shown after reset

### If You Lost the Recovery Code
Run on the server (in the blog folder):
```bash
# With your new password (min 8 chars)
node reset-password.js "your-new-password"

# Or let it generate a random password + recovery code
node reset-password.js
```
Restart the server after running this. Old sessions will be invalidated.

---

## Deploying to a Server (Linux)

This guide uses **Ubuntu/Debian** with **systemd** + **Nginx** (or Caddy). For Windows, use Task Scheduler or NSSM instead of systemd.

### 1. Install Node.js 18+

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v  # Should show v18+
```

### 2. Create a Dedicated User (Security)

```bash
sudo useradd --system --create-home --shell /usr/sbin/nologin blog
```

### 3. Copy Files

```bash
sudo mkdir -p /var/www/blog
sudo rsync -a ./blog/ /var/www/blog/   # Copy your project files here
sudo chown -R blog:blog /var/www/blog

# Permissions: only data/ and uploads/ need write access
sudo chmod 700 /var/www/blog/data
sudo chmod 755 /var/www/blog/uploads
sudo chmod 600 /var/www/blog/data/config.json
```

> ⚠️ Never expose `data/` directly to the web. All traffic must go through Node.js.

### 4. Test & Complete Setup

```bash
cd /var/www/blog
sudo -u blog PORT=3000 node server.js
```

- Open `http://your-server-ip:3000`
- Complete `/setup` and **save the admin link, password, and recovery code**
- Press `Ctrl+C` to stop

### 5. Run Automatically with systemd

Create `/etc/systemd/system/blog.service`:

```ini
[Unit]
Description=Simple Blog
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

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now blog
sudo systemctl status blog
```

View logs:
```bash
journalctl -u blog -f
```

### 6. Set Up HTTPS with Nginx

Install Nginx + Certbot:
```bash
sudo apt install -y nginx certbot python3-certbot-nginx
```

Create `/etc/nginx/sites-available/blog`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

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

> `X-Forwarded-Proto https` is required for secure cookies to work.

Enable and get certificate:
```bash
sudo ln -s /etc/nginx/sites-available/blog /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

**Alternative: Caddy** (auto HTTPS)
```bash
# /etc/caddy/Caddyfile
yourdomain.com {
    reverse_proxy 127.0.0.1:3000
    request_body { max_size 12MB }
}
```

### 7. Firewall

Only open ports 80 and 443. Block direct access to port 3000:
```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## Updating the Blog

```bash
sudo systemctl stop blog

# Backup data first!
sudo cp -a /var/www/blog/data /var/backups/blog-data-$(date +%F)
sudo cp -a /var/www/blog/uploads /var/backups/blog-uploads-$(date +%F)

# Update code (keep data/ and uploads/)
sudo rsync -a --exclude data --exclude uploads ./blog/ /var/www/blog/
sudo chown -R blog:blog /var/www/blog

sudo systemctl start blog
```

---

## Backups

Only `data/` and `uploads/` need backup:
```bash
sudo tar czf /var/backups/blog-$(date +%F).tar.gz -C /var/www/blog data uploads
```

> If `data/config.json` is lost without backup, you must run `/setup` again. Posts in `posts.json` will survive.

---

## File Structure

```
blog/
├── index.html          # Home page (post feed)
├── setup.html          # First-run setup page
├── admin.html          # Admin panel (only at /admin/<secret>)
├── server.js           # Main server (static + API)
├── reset-password.js   # Emergency password reset
├── data/
│   ├── config.json     # Admin address, password hash, settings
│   └── posts.json      # All posts (text + theme + image)
├── uploads/            # Uploaded images + favicon
├── css/style.css
└── js/
    ├── i18n.js         # Translations (EN/RU)
    ├── storage.js      # API client, utilities, markup parser
    ├── app.js          # Home page logic
    ├── admin.js        # Admin panel logic
    └── setup.js        # Setup page logic
```

---

## Security Features

- Passwords: **scrypt** + unique salt, constant-time comparison
- Sessions: HttpOnly cookies, `SameSite=Strict`, `Secure` over HTTPS, 24-hour expiry
- CSRF protection: Token in cookie + header, rotated per request
- Brute-force: 5 failed attempts = 10-minute IP lockout
- Recovery codes: scrypt-hashed, one-time use, same lockout
- Upload validation: Magic bytes check (PNG/JPEG/WebP/GIF only)
- Size limits: 8MB per image, 12MB request body, 500 images / 500MB gallery
- CSP headers, path traversal protection
- Private files (`data/`, `server.js`, `admin.html`, `reset-password.js`) never served
- In-memory sessions (logout on server restart)
- No default password — set during first setup

---

## API (For Developers)

```
GET  /api/posts?limit=20&offset=0   # Paginated posts
POST /api/posts                     # Create post (needs CSRF)
PUT  /api/posts/:id                 # Update post (needs CSRF)
DELETE /api/posts/:id               # Delete post (needs CSRF)
GET  /api/rss or /rss.xml           # RSS 2.0 feed
POST /api/settings                  # Update settings (needs CSRF)
POST /api/upload                    # Upload image (needs CSRF)
GET  /api/gallery                   # List gallery images
DELETE /api/gallery/:file           # Delete image (needs CSRF)
POST /api/login                     # Login
POST /api/logout                    # Logout
POST /api/password                  # Change password (needs CSRF)
POST /api/recover                   # Password recovery
POST /api/recovery                  # Generate new recovery code (needs CSRF)
```

All state-changing endpoints require `X-CSRF-Token` header (issued on login).

---

## License

MIT — free to use, modify, and distribute.