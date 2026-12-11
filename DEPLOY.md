# Deploying Orbit Training to a VPS (Ubuntu 22.04 / 24.04)

Plan: set everything up on the VPS **while the old WordPress site stays live**, test it privately,
and only switch the main domain (`@` / `www`) at the very end. Email is never touched.

| Service | Runs as | Port | Public address |
|---|---|---|---|
| Public site (Next.js) | PM2 `orbit-web` | 3010 | orbittraining.ae |
| API (Express) | PM2 `orbit-api` | 4010 | api.orbittraining.ae |
| Admin CMS (static) | Nginx | – | admin.orbittraining.ae |
| PostgreSQL 17 | system service | 5432 (local only) | – |

Replace `VPS_IP` everywhere with your server's IP address.

---

## 0. DNS before you start (safe — does not affect the live site or email)

In Hostinger hPanel → DNS records, **add** two new A records only:

| Type | Name | Points to |
|---|---|---|
| A | `api` | VPS_IP |
| A | `admin` | VPS_IP |

These are brand-new names, so nothing that exists today changes. They let the API and admin get real
HTTPS certificates right away. Do **not** touch `@`, `www`, MX, or any TXT records yet.

---

## 1. Prepare the server (run as root over SSH)

```bash
ssh root@VPS_IP

apt update && apt upgrade -y
apt install -y git nginx curl ufw ca-certificates

# Firewall: SSH + web only (Postgres stays private)
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable

# 2 GB swap so `next build` does not run out of memory on small VPS plans
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# Node.js 22 LTS + PM2
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
npm install -g pm2

# PostgreSQL 17 (same major version as your PC, so the backup restores cleanly)
install -d /usr/share/postgresql-common/pgdg
curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc
echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo $VERSION_CODENAME)-pgdg main" > /etc/apt/sources.list.d/pgdg.list
apt update && apt install -y postgresql-17
```

Create the database (pick your own strong password and keep it safe):

```bash
sudo -u postgres psql -c "CREATE USER orbit WITH PASSWORD 'CHOOSE_A_STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE orbit_training OWNER orbit;"
```

---

## 2. Get the code

```bash
mkdir -p /var/www && cd /var/www
git clone https://github.com/orbittrainingpoint-a11y/orbit_training_ae_PERN.git orbit
cd /var/www/orbit
```

(If the repo is private, GitHub will ask for a username + Personal Access Token as the password.)

---

## 3. Copy the database and media from your PC

**On your Windows PC (PowerShell)** — back up the local database (asks for your local DB password):

```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -Fc --no-owner --no-acl -h localhost -p 5433 -U postgres -d orbit_training -f "$HOME\Desktop\orbit.dump"
```

(Use the username from `packages/db/.env` if it is not `postgres`.)

Upload the backup and the uploaded images (≈18 MB) to the server:

```powershell
scp "$HOME\Desktop\orbit.dump" root@VPS_IP:/root/
scp -r "D:\ORBIT AE WEBISTE TO REACT\apps\api\uploads" root@VPS_IP:/var/www/orbit/apps/api/
```

**Back on the server** — restore it:

```bash
pg_restore --no-owner --no-acl -h localhost -U orbit -d orbit_training /root/orbit.dump
```

Fix image links. Your local database stores 383 media URLs (and some links inside 8 blog posts) as
`http://localhost:4010/...` — point them at the real API domain:

```bash
psql -h localhost -U orbit -d orbit_training <<'SQL'
UPDATE media      SET url        = regexp_replace(url,        'http://localhost:40[0-9]0', 'https://api.orbittraining.ae', 'g');
UPDATE blog_posts SET "bodyHtml" = regexp_replace("bodyHtml", 'http://localhost:40[0-9]0', 'https://api.orbittraining.ae', 'g');
SQL
```

---

## 4. Production environment files

Generate fresh secrets (run twice, use one for JWT and one for revalidate):

```bash
openssl rand -hex 32
```

**`/var/www/orbit/packages/db/.env`**
```
DATABASE_URL="postgresql://orbit:CHOOSE_A_STRONG_DB_PASSWORD@localhost:5432/orbit_training?schema=public"
```

**`/var/www/orbit/apps/api/.env`**
```
DATABASE_URL="postgresql://orbit:CHOOSE_A_STRONG_DB_PASSWORD@localhost:5432/orbit_training?schema=public"
PORT=4010
JWT_SECRET="<random hex #1>"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="https://orbittraining.ae,https://www.orbittraining.ae,https://admin.orbittraining.ae,http://orbittraining.ae,http://www.orbittraining.ae"
UPLOAD_DIR="./uploads"
PUBLIC_UPLOAD_BASE_URL="https://api.orbittraining.ae/uploads"
SITE_URL="https://orbittraining.ae"
WEB_URL="http://127.0.0.1:3010"
REVALIDATE_SECRET="<random hex #2>"
BING_INDEXNOW_KEY="<copy from your local apps/api/.env>"
FB_PIXEL_ID="<copy from local>"
FB_CAPI_ACCESS_TOKEN="<copy from local>"
```
(The `WP_DATABASE_URL` / `WP_UPLOADS_DIR` lines are only for the one-time WordPress import — leave them out.)

**`/var/www/orbit/apps/web/.env`**
```
API_URL="http://127.0.0.1:4010"
NEXT_PUBLIC_API_URL="https://api.orbittraining.ae"
NEXT_PUBLIC_SITE_URL="https://orbittraining.ae"
REVALIDATE_SECRET="<same random hex #2 as the API>"
NEXT_PUBLIC_FB_PIXEL_ID="<copy from local>"
NEXT_PUBLIC_GTM_ID="<copy from local>"
NEXT_PUBLIC_CLARITY_ID="<copy from local>"
NEXT_PUBLIC_GSC_VERIFICATION="<copy from local>"
NEXT_PUBLIC_BING_VERIFICATION="<copy from local>"
```

**`/var/www/orbit/apps/admin/.env`**
```
VITE_API_URL="https://api.orbittraining.ae"
```

Lock them down: `chmod 600 /var/www/orbit/apps/*/.env /var/www/orbit/packages/db/.env`

---

## 5. Install, build, start

```bash
cd /var/www/orbit
npm ci
npm run db:generate
cd packages/db && npx prisma migrate deploy && cd ../..     # should say "No pending migrations"

# API must be running before the web build (the build reads redirects from it)
pm2 start deploy/ecosystem.config.js --only orbit-api
curl -s localhost:4010/api/settings/public | head -c 200; echo

npm run build --workspace=apps/web
npm run build --workspace=apps/admin

pm2 start deploy/ecosystem.config.js --only orbit-web
pm2 save
pm2 startup systemd     # run the command it prints, so apps restart after a reboot
```

---

## 6. Nginx + HTTPS for api / admin

```bash
cp deploy/nginx-orbit.conf /etc/nginx/sites-available/orbit
ln -s /etc/nginx/sites-available/orbit /etc/nginx/sites-enabled/orbit
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

apt install -y certbot python3-certbot-nginx
certbot --nginx -d api.orbittraining.ae -d admin.orbittraining.ae --redirect -m YOUR_EMAIL --agree-tos -n
```

Check: https://api.orbittraining.ae/api/settings/public and https://admin.orbittraining.ae (log in).

---

## 7. Preview the main site before switching DNS

On **your PC only**, point the domain at the VPS. Open Notepad **as Administrator**, edit
`C:\Windows\System32\drivers\etc\hosts`, add:

```
VPS_IP  orbittraining.ae
VPS_IP  www.orbittraining.ae
```

Then open **http://orbittraining.ae** (http, not https — the certificate comes after the DNS switch).
Everyone else still sees the WordPress site. Test: home page, a few course pages, images, blog,
course search, the demo booking form (check the lead + demo date appear in the admin), WhatsApp button.

**Remove those two lines when you're done testing.**

---

## 8. Go live (DNS switch — later, when you're happy)

1. A day before: set the TTL of the `@` and `www` A records to 300.
2. In hPanel change **only** `@` → VPS_IP and `www` → VPS_IP (delete any AAAA records for `@`/`www`).
   Leave MX, SPF/DKIM/DMARC TXT, and mail-related records exactly as they are.
3. Once `ping orbittraining.ae` shows VPS_IP:
   ```bash
   certbot --nginx -d orbittraining.ae -d www.orbittraining.ae --redirect -m YOUR_EMAIL --agree-tos -n
   ```
4. Remove the two `http://` entries from `CORS_ORIGIN` in `apps/api/.env`, then `pm2 restart orbit-api`.
5. Send a test email to and from your domain mailbox to confirm mail is unaffected.
6. Meta Events Manager → Pixel → Settings → Traffic permissions: allow `orbittraining.ae`.
7. Search Console / Bing Webmaster: resubmit `https://orbittraining.ae/sitemap.xml`.

---

## Updating the site later

```bash
cd /var/www/orbit
git pull
npm ci
npm run db:generate
cd packages/db && npx prisma migrate deploy && cd ../..
pm2 restart orbit-api
npm run build --workspace=apps/web && pm2 restart orbit-web
npm run build --workspace=apps/admin
```

Content edits made in the admin go live instantly — no rebuild needed.

## Backups (recommended)

```bash
mkdir -p /root/backups
crontab -e
# add:
0 3 * * * pg_dump -Fc -h localhost -U orbit orbit_training > /root/backups/orbit-$(date +\%F).dump && find /root/backups -mtime +14 -delete
```
(For cron to run without a password prompt, create `/root/.pgpass` containing
`localhost:5432:orbit_training:orbit:CHOOSE_A_STRONG_DB_PASSWORD` and `chmod 600 /root/.pgpass`.)
Also copy `/var/www/orbit/apps/api/uploads` off the server now and then.

## Troubleshooting

- Logs: `pm2 logs orbit-api` / `pm2 logs orbit-web` / `tail -f /var/log/nginx/error.log`
- Status: `pm2 status`
- `next build` killed / "JavaScript heap out of memory" → make sure swap is on (`free -h`).
