#!/usr/bin/env bash
# Synthetic disposable job only. Never connect to an existing DB or a public listener.
set -euo pipefail
umask 077
test "${A05_HOSTED_REHEARSAL:-}" = synthetic-ephemeral-only || { echo 'REFUSED: synthetic job opt-in missing' >&2; exit 64; }
for name in DATABASE_URL DATABASE_PRIVATE_URL PGHOST PGHOSTADDR PGPORT PGDATABASE PGUSER PGPASSWORD PGDATA_OVERRIDE RAILWAY_VOLUME_MOUNT_PATH RAILWAY_VOLUME_NAME RAILWAY_PUBLIC_DOMAIN PORT; do
  if [ -n "${!name:-}" ]; then echo "REFUSED: external database, volume or public port configuration ($name)" >&2; exit 64; fi
done
# Inherited PGDATA from postgres base image is never used.
unset PGDATA PGSERVICE PGSERVICEFILE PGOPTIONS PGSSLMODE PGSSLROOTCERT PGPASSFILE
work=$(mktemp -d)
pgdir="$work/cluster"
cleanup(){
  if [ -f "$pgdir/postmaster.pid" ]; then pg_ctl -D "$pgdir" -m immediate -w stop >/dev/null 2>&1 || true; fi
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export PGHOST=127.0.0.1 PGPORT=5432 PGUSER=ci PGDATABASE=a05_d270_ci
export A05_D270_SANDBOX_MODE=synthetic-ephemeral-ci A05_AUTH_MODE=synthetic-ci-only A05_CI_OFFLINE=1
PGPASSWORD=$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")
export PGPASSWORD
printf '%s\n' "$PGPASSWORD" > "$work/password"
initdb -D "$pgdir" --username=ci --auth-local=trust --auth-host=scram-sha-256 --pwfile="$work/password" >/dev/null
rm -f "$work/password"
pg_ctl -D "$pgdir" -l "$work/postgres.log" -o "-c listen_addresses=127.0.0.1 -c unix_socket_directories=$work -p 5432" -w start >/dev/null
createdb a05_d270_ci
test "$(psql -X -At -v ON_ERROR_STOP=1 -c 'SHOW listen_addresses')" = 127.0.0.1
test "$(psql -X -At -v ON_ERROR_STOP=1 -c 'SELECT current_database()')" = a05_d270_ci
echo 'PASS fresh internal temporary PostgreSQL; no external database configured'
cd /app
bash run.sh
echo 'PASS hosted one-shot rehearsal; temporary database will be destroyed'
