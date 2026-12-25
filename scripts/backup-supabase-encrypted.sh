#!/usr/bin/env bash
# ==============================================================================
# Encrypted Daily PostgreSQL Backup for Supabase Free (ADR 005 Stage 2 — T2.5)
#
# Required environment variables (NEVER hardcode or commit credentials):
#   SUPABASE_DB_URL              - Supabase Session Pooler connection string (IPv4)
#                                  Example format:
#                                  postgresql://postgres.<ref>:<pass>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
#   BACKUP_ENCRYPTION_PASSPHRASE - Strong random passphrase (>= 24 chars)
#
# IMPORTANT — Anti-IPv6 Trap for GitHub Actions & IPv4-only CI runners:
#   - Use the Supabase **Session Pooler** (IPv4, host `*.pooler.supabase.com`, port `5432`).
#   - DO NOT use the direct DB host `db.<project-ref>.supabase.co` (IPv6-only on Free Tier;
#     fails with "Network is unreachable" on GitHub Actions runners).
#   - DO NOT use the Transaction Pooler port `6543` (`pg_dump` requires session-level features).
#
# Decrypt locally:
#   sha256sum -c <file>.dump.enc.sha256
#   openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in <file>.dump.enc -out restore.dump
#   pg_restore --no-owner --no-privileges -d "$TARGET_DB_URL" restore.dump
# ==============================================================================
set -euo pipefail

OUT_DIR="${1:-./backups}"
TIMESTAMP="$(date -u +'%Y%m%dT%H%M%SZ')"
RAW_DUMP="${OUT_DIR}/skincluv-public-${TIMESTAMP}.dump"
ENC_DUMP="${RAW_DUMP}.enc"
SHA_FILE="${ENC_DUMP}.sha256"

if [ -z "${SUPABASE_DB_URL:-}" ]; then
  echo "ERROR: SUPABASE_DB_URL is not set." >&2
  exit 1
fi

if [ -z "${BACKUP_ENCRYPTION_PASSPHRASE:-}" ] || [ "${#BACKUP_ENCRYPTION_PASSPHRASE}" -lt 16 ]; then
  echo "ERROR: BACKUP_ENCRYPTION_PASSPHRASE must be set (minimum 16 characters, recommended >= 24)." >&2
  exit 1
fi

# Extract host:port safely without printing credentials
URL_NO_SCHEME="${SUPABASE_DB_URL#*://}"
HOST_PORT_PATH="${URL_NO_SCHEME#*@}"
HOST_PORT="${HOST_PORT_PATH%%/*}"
HOST_PORT="${HOST_PORT%%\?*}"
DB_HOST="${HOST_PORT%%:*}"
DB_PORT="5432"
if [[ "$HOST_PORT" == *:* ]]; then
  DB_PORT="${HOST_PORT##*:}"
fi

# Anti-IPv6 Trap validation
if [[ "$DB_HOST" =~ ^db\..*\.supabase\.co$ ]]; then
  echo "ERROR: Direct host '${DB_HOST}' is IPv6-only on Supabase Free and fails with 'Network is unreachable' in GitHub Actions." >&2
  echo "       Use the IPv4 Session Pooler URL (*.pooler.supabase.com on port 5432) instead." >&2
  exit 1
fi

if [[ "$DB_HOST" == *supabase* ]] && [[ "$DB_HOST" != *.pooler.supabase.com ]]; then
  echo "ERROR: Supabase host '${DB_HOST}' must use the Session Pooler domain (*.pooler.supabase.com) for IPv4 compatibility." >&2
  exit 1
fi

if [ "$DB_PORT" = "6543" ]; then
  echo "ERROR: Port 6543 is the Transaction Pooler, which is incompatible with pg_dump." >&2
  echo "       Switch to the Session Pooler on port 5432." >&2
  exit 1
fi

if [ "$DB_PORT" != "5432" ]; then
  echo "ERROR: Expected Session Pooler port 5432, got '${DB_PORT}'." >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
umask 077

# Guarantee plaintext dump is removed even if encryption or checksum fails
cleanup() {
  rm -f "$RAW_DUMP"
}
trap cleanup EXIT

echo "Starting pg_dump (schema=public, host=${DB_HOST}, port=${DB_PORT})..."
pg_dump \
  "$SUPABASE_DB_URL" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --schema=public \
  --file="$RAW_DUMP"

echo "Encrypting dump with AES-256-CBC (PBKDF2, 600000 iterations)..."
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt \
  -in "$RAW_DUMP" \
  -out "$ENC_DUMP" \
  -pass env:BACKUP_ENCRYPTION_PASSPHRASE

rm -f "$RAW_DUMP"

(
  cd "$OUT_DIR"
  sha256sum "$(basename "$ENC_DUMP")" > "$(basename "$SHA_FILE")"
)

echo "Encrypted backup created successfully:"
echo "  - ${ENC_DUMP}"
echo "  - ${SHA_FILE}"
