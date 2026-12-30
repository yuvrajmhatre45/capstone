#!/bin/sh
# Backs up the database. Usage: DATABASE_URL='postgresql://...' ./scripts/backup.sh [folder]
# Uploaded files (storage bucket "documents") are NOT in this dump; see DEPLOY.md.
set -eu
: "${DATABASE_URL:?Set DATABASE_URL to the database connection string}"
umask 077   # backups hold patient data: readable by you only
dir="${1:-backups}"; mkdir -p "$dir"
out="$dir/mediassist-$(date +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --schema=public --schema=auth --schema=storage --file="$out.part" "$DATABASE_URL"
pg_restore --list "$out.part" >/dev/null   # fail if the archive is unreadable
mv "$out.part" "$out"
echo "Saved $out"
