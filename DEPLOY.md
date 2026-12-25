# Deploying Orbit Training to the existing Apache VPS

The VPS already runs Apache and other applications. This guide adds Orbit **alongside** them:

- Orbit gets its **own** Apache config file (`orbit.conf`); no existing site config is edited.
- Orbit's two Node processes run on **free ports** bound to `127.0.0.1` only; Apache proxies to them.
- Orbit gets its **own** PostgreSQL database and user; other databases are untouched.
- The old WordPress site stays live until you switch the main domain's DNS at the very end. Email is never touched.

| Piece | Runs as | Port | Public address |
|---|---|---|---|
| Public site (Next.js) | PM2 `orbit-web` | WEB_PORT (default 3010) | orbittraining.ae |
| API (Express) | PM2 `orbit-api` | API_PORT (default 4010) | api.orbittraining.ae |
| Admin CMS | static files served by Apache | – | admin.orbittraining.ae |
| Database | PostgreSQL (existing or new) | 5432, local only | – |

Replace `VPS_IP`, `WEB_PORT` and `API_PORT` with the real values everywhere below.

---

## Step 1. Inventory the server (read-only, changes nothing)

```bash
ssh root@VPS_IP
curl -fsSLo /root/check-server.sh https://raw.githubusercontent.com/orbittrainingpoint-a11y/orbit_training_ae_PERN/main/deploy/check-server.sh
#   (private repo? copy deploy/check-server.sh over with scp instead)
bash /root/check-server.sh > /root/server-report.txt 2>&1
cat /root/server-report.txt
```

From the report, decide:

- **WEB_PORT / API_PORT**: take two ports marked `free` (e.g. 3010 and 4010 if free).
- **Node**: need version 20.9 or newer. If an older Node is used by other apps, **do not upgrade it globally**. Install Node 22 for Orbit with `nvm` (Step 2b).
- **PostgreSQL**: if it already runs, reuse it (just add a new database). If not, install it (Step 2c).
- **PM2**: if other apps already use PM2, that's fine. Orbit's process names are unique (`orbit-api`, `orbit-web`).
- **Apache modules**: `proxy`, `proxy_http`, `headers`, `rewrite`, `expires` and `ssl` must be enabled (Step 5).
- **Domains**: make sure no existing vhost already uses `orbittraining.ae`, `api.orbittraining.ae` or `admin.orbittraining.ae`.

---

## Step 2. Install only what's missing

**2a. Swap** (only if `free -h` shows less than 2 GB free RAM and no swap; `next build` needs memory):
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

**2b. Node.js** (only if missing or older than 20.9):
- *No Node on the server at all:*
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs
  ```
- *Older Node used by other apps:* install Node 22 side by side with nvm, so other apps are not affected:
  ```bash
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
  source ~/.bashrc && nvm install 22
  ```
  (Then always run `nvm use 22` before working in `/var/www/orbit`.)

PM2 (only if `pm2: not installed`): `npm install -g pm2`

**2c. PostgreSQL** (only if not installed). Use version 17 to match your PC:
```bash
install -d /usr/share/postgresql-common/pgdg
curl -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc --fail https://www.postgresql.org/media/keys/ACCC4CF8.asc
echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt $(. /etc/os-release && echo $VERSION_CODENAME)-pgdg main" > /etc/apt/sources.list.d/pgdg.list
apt update && apt install -y postgresql-17
```
*If PostgreSQL already exists but is older than 17,* restoring the backup may complain. In that case, make the backup on your PC with the plain-SQL option (Step 4 explains how).

**Orbit's own database** (in every case):
```bash
sudo -u postgres psql -c "CREATE USER orbit WITH PASSWORD 'CHOOSE_A_STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE orbit_training OWNER orbit;"
```

**Certbot for Apache** (only if missing): `apt install -y certbot python3-certbot-apache`

---

## Step 3. DNS: add two new records (safe)

In Hostinger hPanel → DNS records, **add**:

| Type | Name | Points to |
|---|---|---|
| A | `api` | VPS_IP |
| A | `admin` | VPS_IP |

These are new names, so nothing existing changes. Don't touch `@`, `www`, MX or TXT yet.

---

## Step 4. Code, database and media

```bash
cd /var/www
git clone https://github.com/orbittrainingpoint-a11y/orbit_training_ae_PERN.git orbit
```

**On your Windows PC (PowerShell)**, back up the local database (it asks for your local DB password):
```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -Fc --no-owner --no-acl -h localhost -p 5433 -U postgres -d orbit_training -f "$HOME\Desktop\orbit.dump"
scp "$HOME\Desktop\orbit.dump" root@VPS_IP:/root/
scp -r "D:\ORBIT AE WEBISTE TO REACT\apps\api\uploads" root@VPS_IP:/var/www/orbit/apps/api/
```
(If the server's PostgreSQL is older than 17, use `-Fp -f "$HOME\Desktop\orbit.sql"` in place of `-Fc -f ...orbit.dump`, then restore it on the server with `psql -h localhost -U orbit -d orbit_training -f /root/orbit.sql`.)

**On the server**, restore it, then point image links at the real API domain. Your local DB stores 383 media URLs and links in 8 blog posts as `http://localhost:4010/...`:
```bash
pg_restore --no-owner --no-acl -h localhost -U orbit -d orbit_training /root/orbit.dump

psql -h localhost -U orbit -d orbit_training <<'SQL'
UPDATE media      SET url        = regexp_replace(url,        'http://localhost:40[0-9]0', 'https://api.orbittraining.ae', 'g');
UPDATE blog_posts SET "bodyHtml" = regexp_replace("bodyHtml", 'http://localhost:40[0-9]0', 'https://api.orbittraining.ae', 'g');
SQL
```

Apache must be able to read the uploads and the admin build:
```bash
chown -R root:www-data /var/www/orbit/apps/api/uploads && chmod -R g+rwX /var/www/orbit/apps/api/uploads
```

---

## Step 5. Production `.env` files

Generate two secrets: `openssl rand -hex 32` (run it twice).

**`/var/www/orbit/packages/db/.env`**
```
DATABASE_URL="postgresql://orbit:CHOOSE_A_STRONG_DB_PASSWORD@localhost:5432/orbit_training?schema=public"
```
(Use the server's real Postgres port from the report if it isn't 5432.)

**`/var/www/orbit/apps/api/.env`**
```
DATABASE_URL="postgresql://orbit:CHOOSE_A_STRONG_DB_PASSWORD@localhost:5432/orbit_training?schema=public"
PORT=API_PORT
JWT_SECRET="<secret #1>"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="https://orbittraining.ae,https://www.orbittraining.ae,https://admin.orbittraining.ae,http://orbittraining.ae,http://www.orbittraining.ae"
UPLOAD_DIR="./uploads"
PUBLIC_UPLOAD_BASE_URL="https://api.orbittraining.ae/uploads"
SITE_URL="https://orbittraining.ae"
WEB_URL="http://127.0.0.1:WEB_PORT"
REVALIDATE_SECRET="<secret #2>"
BING_INDEXNOW_KEY="<copy from your local apps/api/.env>"
FB_PIXEL_ID="<copy from local>"
FB_CAPI_ACCESS_TOKEN="<copy from local>"
```

**`/var/www/orbit/apps/web/.env`**
```
API_URL="http://127.0.0.1:API_PORT"
NEXT_PUBLIC_API_URL="https://api.orbittraining.ae"
NEXT_PUBLIC_SITE_URL="https://orbittraining.ae"
REVALIDATE_SECRET="<same secret #2>"
NEXT_PUBLIC_FB_PIXEL_ID="<copy from local>"
NEXT_PUBLIC_GA4_ID="<copy from local>"
NEXT_PUBLIC_GTM_ID="<copy from local>"
NEXT_PUBLIC_CLARITY_ID="<copy from local>"
NEXT_PUBLIC_GSC_VERIFICATION="<copy from local>"
NEXT_PUBLIC_BING_VERIFICATION="<copy from local>"
# Optional advertising tags — leave unset until the account exists. See apps/web/TRACKING.md.
# NEXT_PUBLIC_GOOGLE_ADS_ID="AW-..."
# NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL=""
# NEXT_PUBLIC_TIKTOK_PIXEL_ID=""
# NEXT_PUBLIC_LINKEDIN_PARTNER_ID=""
# NEXT_PUBLIC_SNAPCHAT_PIXEL_ID=""
```

**`/var/www/orbit/apps/admin/.env`**
```
VITE_API_URL="https://api.orbittraining.ae"
```

`chmod 600 /var/www/orbit/apps/*/.env /var/www/orbit/packages/db/.env`

---

## Step 6. Install, build, start

```bash
cd /var/www/orbit            # (nvm use 22  — if you installed Node via nvm)
export ORBIT_WEB_PORT=WEB_PORT ORBIT_API_PORT=API_PORT

npm ci
npm run db:generate
(cd packages/db && npx prisma migrate deploy)        # expect "No pending migrations"

pm2 start deploy/ecosystem.config.js --only orbit-api
curl -s 127.0.0.1:$ORBIT_API_PORT/api/settings/public | head -c 200; echo   # should print JSON

npm run build --workspace=apps/web                  # needs the API running (reads redirects)
npm run build --workspace=apps/admin

pm2 start deploy/ecosystem.config.js --only orbit-web
curl -sI 127.0.0.1:$ORBIT_WEB_PORT | head -1         # HTTP/1.1 200 OK
pm2 save
```
If PM2 wasn't already set to start on boot: `pm2 startup systemd`, then run the command it prints.

---

## Step 7. Apache

```bash
cd /var/www/orbit
sed -e "s/WEB_PORT/$ORBIT_WEB_PORT/g" -e "s/API_PORT/$ORBIT_API_PORT/g" deploy/apache-orbit.conf > /etc/apache2/sites-available/orbit.conf
a2enmod proxy proxy_http proxy_wstunnel headers rewrite expires ssl
a2ensite orbit
apache2ctl configtest          # must say "Syntax OK". If not, STOP and don't reload.
systemctl reload apache2       # reload, not restart: other sites keep serving

certbot --apache -d api.orbittraining.ae -d admin.orbittraining.ae
```

Check: https://api.orbittraining.ae/api/settings/public and https://admin.orbittraining.ae (log in).
Also open one or two of your **other** sites to confirm they're still fine.

To roll Orbit back out of Apache at any time: `a2dissite orbit && systemctl reload apache2`.

---

## Step 8. Preview the main site before switching DNS

On **your PC only**, open Notepad as Administrator, edit `C:\Windows\System32\drivers\etc\hosts`, add:
```
VPS_IP  orbittraining.ae
VPS_IP  www.orbittraining.ae
```
Open **http://orbittraining.ae** (http, since the certificate comes after the DNS switch). Everyone else still sees WordPress.
Test the home page, course pages, images, blog, search, the demo form (check that the lead and its demo date appear in the admin) and WhatsApp.
**Remove those two lines when done.**

---

## Step 9. Go live (later)

1. A day before: set the TTL of the `@` and `www` A records to 300.
2. In hPanel change **only** `@` and `www` to VPS_IP (delete any AAAA records for them). Leave MX, SPF/DKIM/DMARC and other mail records alone.
3. When `ping orbittraining.ae` shows VPS_IP:
   `certbot --apache -d orbittraining.ae -d www.orbittraining.ae`
4. Remove the two `http://` entries from `CORS_ORIGIN` in `apps/api/.env`, then `pm2 restart orbit-api`.
5. Send and receive a test email on your domain mailbox.
6. Meta Events Manager → Pixel → Traffic permissions: allow `orbittraining.ae`.
7. Resubmit `https://orbittraining.ae/sitemap.xml` in Search Console and Bing Webmaster.

---

## Updating later

```bash
cd /var/www/orbit && export ORBIT_WEB_PORT=WEB_PORT ORBIT_API_PORT=API_PORT
git pull && npm ci && npm run db:generate
(cd packages/db && npx prisma migrate deploy)
pm2 restart orbit-api
npm run build --workspace=apps/web && pm2 restart orbit-web
npm run build --workspace=apps/admin
```
Content edits in the admin go live instantly, so no rebuild is needed for those.

## Backups

`/root/.pgpass` → `localhost:5432:orbit_training:orbit:CHOOSE_A_STRONG_DB_PASSWORD` (then `chmod 600 /root/.pgpass`), then `crontab -e`:
```
0 3 * * * pg_dump -Fc -h localhost -U orbit orbit_training > /root/backups/orbit-$(date +\%F).dump && find /root/backups -name 'orbit-*' -mtime +14 -delete
```
(`mkdir -p /root/backups` first.) Copy `/var/www/orbit/apps/api/uploads` off the server now and then.

## Troubleshooting

- `pm2 logs orbit-api` / `pm2 logs orbit-web`
- `tail -f /var/log/apache2/orbit-*-error.log`
- 503 from Apache usually means the Node process is down or the port in `orbit.conf` doesn't match → `pm2 status`
- Build killed / out of memory → add swap (Step 2a)
