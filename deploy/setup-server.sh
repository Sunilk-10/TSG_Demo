#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# One-time setup of a fresh Ubuntu 22.04 / 24.04 VPS for the TSG website.
# Installs Node.js, PostgreSQL, nginx, HTTPS tools, firewall, the app service
# and daily backups — everything on this one server.
#
# Run as root on the VPS:
#   bash setup-server.sh git@github.com:YOUR_ORG/YOUR_REPO.git tsggurukul.com
#
# Safe to run again: steps that are already done are skipped.
# ---------------------------------------------------------------------------
set -euo pipefail

REPO_URL="${1:?Usage: bash setup-server.sh <git repo URL> [domain, default tsggurukul.com]}"
DOMAIN="${2:-tsggurukul.com}"
DOMAIN="${DOMAIN#www.}"

APP_USER=tsg
APP_DIR=/var/www/tsg
DB_NAME=tsg
DB_USER=tsg_app
BACKUP_DIR=/var/backups/tsg
NODE_MAJOR=22

say() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m!!  %s\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { echo "Please run as root (sudo -i first)."; exit 1; }
export DEBIAN_FRONTEND=noninteractive

say "Updating the system and installing packages"
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg git openssl nginx certbot python3-certbot-nginx \
  postgresql postgresql-contrib ufw unattended-upgrades
timedatectl set-timezone Asia/Kolkata || true

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt "$NODE_MAJOR" ]; then
  say "Installing Node.js $NODE_MAJOR"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
  apt-get install -y nodejs
fi
node -v

say "Firewall: allow only SSH, HTTP and HTTPS"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

say "Creating the app user '$APP_USER' (the website runs as this user, not root)"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --home-dir "/home/$APP_USER" --shell /bin/bash "$APP_USER"

# ---- GitHub access (read-only deploy key) ----
if [[ "$REPO_URL" == git@* ]]; then
  KEY="/home/$APP_USER/.ssh/id_ed25519"
  if [ ! -f "$KEY" ]; then
    say "Creating a read-only GitHub deploy key"
    runuser -u "$APP_USER" -- mkdir -p "/home/$APP_USER/.ssh"
    runuser -u "$APP_USER" -- ssh-keygen -t ed25519 -N "" -C "tsg-vps-deploy" -f "$KEY" >/dev/null
    runuser -u "$APP_USER" -- bash -c "ssh-keyscan github.com >> ~/.ssh/known_hosts 2>/dev/null"
  fi
  echo
  echo "Add this key in GitHub → your repo → Settings → Deploy keys → Add deploy key"
  echo "(title: TSG VPS, leave 'Allow write access' OFF):"
  echo
  cat "$KEY.pub"
  echo
  read -rp "Press Enter after adding the key on GitHub... " _
fi

# ---- Code ----
if [ ! -d "$APP_DIR/.git" ]; then
  say "Downloading the code"
  mkdir -p "$APP_DIR"
  chown "$APP_USER:$APP_USER" "$APP_DIR"
  runuser -u "$APP_USER" -- git clone "$REPO_URL" "$APP_DIR"
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
for d in server/uploads server/applications server/enquiries server/feedback server/data/backups; do
  runuser -u "$APP_USER" -- mkdir -p "$APP_DIR/$d"
done
chmod 750 "$APP_DIR/server/applications" "$APP_DIR/server/enquiries" "$APP_DIR/server/feedback"

# ---- Database (local only — PostgreSQL listens on localhost, not the internet) ----
say "Setting up PostgreSQL"
systemctl enable --now postgresql
NEW_DB_URL=""
if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
  DB_PASS="$(openssl rand -hex 24)"
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "CREATE ROLE $DB_USER LOGIN PASSWORD '$DB_PASS';"
  NEW_DB_URL="postgres://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"
fi
if ! runuser -u postgres -- psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" | grep -q 1; then
  runuser -u postgres -- psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
fi

# ---- Settings file (.env) — the only place secrets live on the server ----
ENV_FILE="$APP_DIR/.env"
if [ ! -f "$ENV_FILE" ]; then
  say "Creating the settings file $ENV_FILE"
  cp "$APP_DIR/deploy/env.production.template" "$ENV_FILE"
  sed -i "s#__DOMAIN__#$DOMAIN#g" "$ENV_FILE"
  sed -i "s#^ADMIN_SECRET=.*#ADMIN_SECRET=$(openssl rand -hex 32)#" "$ENV_FILE"
  if [ -n "$NEW_DB_URL" ]; then
    sed -i "s#^DATABASE_URL=.*#DATABASE_URL=$NEW_DB_URL#" "$ENV_FILE"
  else
    warn "The database user already existed, so its password is not known to this script."
    warn "Put the existing DATABASE_URL into $ENV_FILE yourself."
  fi
  while :; do
    read -rsp "Choose the admin panel password (min 10 characters): " P1; echo
    read -rsp "Type it again: " P2; echo
    [ "$P1" = "$P2" ] && [ ${#P1} -ge 10 ] && break
    echo "Passwords did not match or were too short — try again."
  done
  ESCAPED="$(printf '%s' "$P1" | sed 's/[&#\\]/\\&/g')"
  sed -i "s#^ADMIN_PASSWORD=.*#ADMIN_PASSWORD=$ESCAPED#" "$ENV_FILE"
  unset P1 P2 ESCAPED
fi
chown "$APP_USER:$APP_USER" "$ENV_FILE"
chmod 600 "$ENV_FILE"

# ---- Build ----
say "Installing packages and building the website (takes a minute)"
runuser -u "$APP_USER" -- bash -c "cd '$APP_DIR' && npm ci --no-audit --no-fund && npm run build"

# ---- Service ----
say "Installing the website as a system service (starts on boot, restarts if it crashes)"
cp "$APP_DIR/deploy/tsg.service" /etc/systemd/system/tsg.service
systemctl daemon-reload
systemctl enable tsg
systemctl restart tsg
sleep 3
systemctl --no-pager --lines=15 status tsg || true

# ---- nginx ----
say "Configuring nginx for $DOMAIN and www.$DOMAIN"
sed "s#__DOMAIN__#$DOMAIN#g" "$APP_DIR/deploy/nginx-tsg.conf" > /etc/nginx/sites-available/tsg
ln -sf /etc/nginx/sites-available/tsg /etc/nginx/sites-enabled/tsg
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

# ---- Backups ----
say "Scheduling daily backups at 2:30 AM (kept 14 days in $BACKUP_DIR)"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/bin/tsg-backup
install -m 755 "$APP_DIR/deploy/update.sh" /usr/local/bin/tsg-update
echo "30 2 * * * root /usr/local/bin/tsg-backup >> /var/log/tsg-backup.log 2>&1" > /etc/cron.d/tsg-backup

# ---- HTTPS ----
SERVER_IP="$(curl -4 -fsS https://api.ipify.org || hostname -I | awk '{print $1}')"
DNS_IP="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
if [ -n "$DNS_IP" ] && [ "$DNS_IP" = "$SERVER_IP" ]; then
  say "DNS points here — getting the free HTTPS certificate"
  certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --redirect || warn "certbot failed — run it again later (command below)."
else
  warn "$DOMAIN does not point to this server yet (DNS shows '${DNS_IP:-nothing}', server is $SERVER_IP)."
  warn "Set the GoDaddy A record to $SERVER_IP, wait until it updates, then run:"
  echo "    certbot --nginx -d $DOMAIN -d www.$DOMAIN --redirect"
fi

say "Done."
cat <<EOF

  Website:        http://$DOMAIN   (https:// once the certificate is issued)
  Admin panel:    https://$DOMAIN/admin
  Settings file:  $ENV_FILE   (edit with: nano $ENV_FILE, then: systemctl restart tsg)
  Logs:           journalctl -u tsg -f
  Update site:    tsg-update
  Backup now:     tsg-backup

  Next: add the Gmail App Passwords (SMTP_..._PASS) to $ENV_FILE,
        restart with 'systemctl restart tsg', then press "Send test email" in the admin panel.
EOF
