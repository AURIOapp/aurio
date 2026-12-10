#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script as root."
  exit 1
fi

APP_DIR="/opt/aurio"
DOMAIN="aurio.here"
TESTER_USER="tester"

echo "== AURIO VPS setup (AlmaLinux) =="
echo "App directory: $APP_DIR"
echo "Domain: $DOMAIN"

if [ ! -f "$APP_DIR/package.json" ]; then
  echo "ERROR: $APP_DIR/package.json not found."
  echo "Upload and extract the AURIO source archive into $APP_DIR first."
  exit 1
fi

echo "== Installing system packages =="
dnf install -y curl tar xz git nginx firewalld httpd-tools openssl

systemctl enable --now firewalld
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --reload
systemctl enable --now nginx

if command -v setsebool >/dev/null 2>&1; then
  setsebool -P httpd_can_network_connect 1 || true
fi

echo "== Installing Node.js 24 =="
if command -v node >/dev/null 2>&1 && node -v | grep -q '^v24\.'; then
  echo "Node.js 24 already installed: $(node -v)"
else
  cd /tmp
  NODE_FILE="$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | awk '/linux-x64.tar.xz$/ {print $2; exit}')"
  if [ -z "$NODE_FILE" ]; then
    echo "ERROR: could not resolve the latest Node.js 24 archive."
    exit 1
  fi
  echo "Downloading $NODE_FILE"
  curl -fsSLO "https://nodejs.org/dist/latest-v24.x/$NODE_FILE"
  tar -xJf "$NODE_FILE" -C /usr/local --strip-components=1
  hash -r
  echo "Installed Node: $(node -v)"
fi

echo "== Installing pnpm and PM2 =="
npm install -g pnpm@9 pm2

echo "== Installing and building AURIO =="
cd "$APP_DIR"
pnpm install
pnpm build

echo "== Preparing persistent data directory =="
mkdir -p "$APP_DIR/data"

echo "== Creating tester basic-auth credentials =="
if [ -f /etc/nginx/.htpasswd ]; then
  echo "Existing /etc/nginx/.htpasswd kept. Password not changed."
else
  TESTER_PASS="${AURIO_TESTER_PASSWORD:-$(openssl rand -base64 32 | tr -dc 'A-Za-z0-9' | head -c 16)}"
  htpasswd -cb /etc/nginx/.htpasswd "$TESTER_USER" "$TESTER_PASS"
  {
    echo "AURIO private test credentials"
    echo "URL: http://$DOMAIN"
    echo "User: $TESTER_USER"
    echo "Password: $TESTER_PASS"
    echo "Store this securely. Change it with: htpasswd -cb /etc/nginx/.htpasswd $TESTER_USER NEW_PASSWORD"
  } > /root/aurio-testers.txt
  chmod 600 /root/aurio-testers.txt
  echo "Tester credentials written to /root/aurio-testers.txt"
fi

echo "== Installing nginx site =="
cp "$APP_DIR/deploy/nginx-aurio.conf" /etc/nginx/conf.d/aurio.conf
nginx -t
systemctl reload nginx

echo "== Starting AURIO under PM2 =="
pm2 delete all >/dev/null 2>&1 || true
pm2 start "$APP_DIR/deploy/ecosystem.config.cjs"
pm2 save

cat > /etc/systemd/system/aurio.service <<'UNIT'
[Unit]
Description=AURIO web and worker (PM2)
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
User=root
WorkingDirectory=/opt/aurio
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/local/bin/pm2 resurrect
ExecStop=/usr/local/bin/pm2 kill

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now aurio.service

echo
echo "============================================================"
echo "AURIO is installed."
echo "Local site: http://127.0.0.1:3000"
echo "Tester URL after DNS: http://$DOMAIN"
echo "Tester credentials: /root/aurio-testers.txt"
echo
echo "NEXT: point the domain A record to this VPS, then enable HTTPS:"
echo "  dnf install -y epel-release"
echo "  dnf install -y certbot python3-certbot-nginx"
echo "  certbot --nginx -d $DOMAIN -d www.$DOMAIN --agree-tos --redirect -m YOUR_EMAIL"
echo
echo "Useful checks:"
echo "  pm2 status"
echo "  systemctl status aurio nginx"
echo "  curl -I http://127.0.0.1:3000"
echo "============================================================"
