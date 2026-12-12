#!/usr/bin/env bash
# Daily backup of the TSG website: the database plus all uploaded/private files.
# Installed as /usr/local/bin/tsg-backup and run by cron at 2:30 AM. Keeps 14 days.
# Copy the newest files off the server regularly (e.g. with WinSCP) — a backup on the
# same server does not protect against losing the server.
set -euo pipefail

APP_DIR=/var/www/tsg
BACKUP_DIR=/var/backups/tsg
KEEP_DAYS=14
STAMP="$(date +%Y-%m-%d_%H%M)"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

# Database (only if the site uses PostgreSQL)
if grep -qE '^DATABASE_URL=postgres' "$APP_DIR/.env" 2>/dev/null; then
  runuser -u postgres -- pg_dump -Fc tsg > "$BACKUP_DIR/db_$STAMP.dump"
fi

# Photos, videos, CVs, page data, enquiries, feedback
tar -czf "$BACKUP_DIR/files_$STAMP.tar.gz" -C "$APP_DIR" \
  server/uploads server/applications server/data server/enquiries server/feedback .env

chmod 600 "$BACKUP_DIR"/*_"$STAMP".*
find "$BACKUP_DIR" -type f -mtime +"$KEEP_DAYS" -delete
echo "$(date '+%F %T') backup ok: $(du -sh "$BACKUP_DIR" | cut -f1) in $BACKUP_DIR"
