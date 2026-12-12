#!/usr/bin/env bash
# Publish the latest code from GitHub (main branch) to the live site.
# Installed as /usr/local/bin/tsg-update. Run as root:  tsg-update
# Uploaded photos, CVs, enquiries and the database are not touched.
set -euo pipefail

APP_DIR=/var/www/tsg

/usr/local/bin/tsg-backup
runuser -u tsg -- bash -c "cd '$APP_DIR' && git pull --ff-only && npm ci --no-audit --no-fund && npm run build"
install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/bin/tsg-backup
install -m 755 "$APP_DIR/deploy/update.sh" /usr/local/bin/tsg-update
systemctl restart tsg
sleep 3
systemctl is-active --quiet tsg && echo "Live site updated." || { echo "The site did not start — see: journalctl -u tsg -n 50"; exit 1; }
