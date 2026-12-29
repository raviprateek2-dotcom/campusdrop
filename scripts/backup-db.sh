#!/usr/bin/env bash
set -euo pipefail

# CampusDrop PostgreSQL Backup Script
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "$BACKUP_DIR"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL must be set for pg_dump" >&2
  exit 1
fi

OUT_FILE="$BACKUP_DIR/campusdrop_${TIMESTAMP}.sql.gz"
pg_dump "$DATABASE_URL" | gzip > "$OUT_FILE"
echo "Backup written to $OUT_FILE"
