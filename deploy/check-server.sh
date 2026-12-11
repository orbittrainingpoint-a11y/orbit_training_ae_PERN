#!/usr/bin/env bash
# READ-ONLY inventory of the VPS before deploying Orbit. Changes nothing.
# Run:  sudo bash check-server.sh > server-report.txt 2>&1   then share server-report.txt
# (It prints no passwords or .env contents.)

section() { echo; echo "==================== $1 ===================="; }

section "OS / resources"
cat /etc/os-release 2>/dev/null | grep -E '^(PRETTY_NAME|VERSION_CODENAME)='
uname -r
nproc; free -h; df -h / /var 2>/dev/null

section "Apache"
(apache2 -v || httpd -v) 2>/dev/null
echo "--- vhosts (which domains Apache serves, which config files) ---"
(apache2ctl -S || apachectl -S || httpd -S) 2>&1 | head -80
echo "--- enabled modules we need: proxy proxy_http proxy_wstunnel headers rewrite ssl expires ---"
(apache2ctl -M || apachectl -M || httpd -M) 2>/dev/null | grep -E 'proxy_module|proxy_http|proxy_wstunnel|headers|rewrite|ssl|expires' || echo "(could not list modules)"
echo "--- sites-enabled / conf.d ---"
ls -la /etc/apache2/sites-enabled/ 2>/dev/null || ls -la /etc/httpd/conf.d/ 2>/dev/null
echo "--- existing reverse proxies (ProxyPass lines, shows ports already used by apps) ---"
grep -RhoE 'ProxyPass(Reverse)?\s+\S+\s+\S+' /etc/apache2/sites-enabled/ /etc/httpd/conf.d/ 2>/dev/null | sort -u

section "Listening TCP ports (ports already taken)"
ss -tlnp 2>/dev/null | awk 'NR==1 || /LISTEN/' | sed -E 's/users:\(\("([^"]+)".*/\1/'

section "Candidate ports for Orbit (free = OK to use)"
for p in 3010 3011 3020 3030 4010 4011 4020 4030 5010 5020; do
  if ss -tln 2>/dev/null | awk '{print $4}' | grep -qE "[:.]$p\$"; then echo "$p  TAKEN"; else echo "$p  free"; fi
done

section "Node / npm / PM2"
node -v 2>/dev/null || echo "node: not installed"
npm -v 2>/dev/null || echo "npm: not installed"
command -v nvm >/dev/null 2>&1 && echo "nvm present"
ls -d /root/.nvm /home/*/.nvm 2>/dev/null
pm2 -v 2>/dev/null || echo "pm2: not installed (for this user)"
pm2 list 2>/dev/null
echo "--- other process managers ---"
systemctl list-units --type=service --state=running 2>/dev/null | grep -Ei 'node|pm2|docker|gunicorn|uwsgi|php' | head -20
command -v docker >/dev/null && docker ps --format '{{.Names}}  {{.Ports}}' 2>/dev/null

section "PostgreSQL / MySQL"
(psql --version) 2>/dev/null || echo "psql client: not installed"
systemctl is-active postgresql 2>/dev/null && pg_lsclusters 2>/dev/null
systemctl is-active mysql mariadb 2>/dev/null

section "SSL / certbot"
certbot --version 2>&1 | head -1 || echo "certbot: not installed"
certbot certificates 2>/dev/null | grep -E 'Certificate Name|Domains|Expiry' | head -30

section "Firewall"
ufw status 2>/dev/null | head -20 || firewall-cmd --list-all 2>/dev/null

section "Web roots in use"
ls -la /var/www/ 2>/dev/null

echo; echo "Done. Nothing was changed."
