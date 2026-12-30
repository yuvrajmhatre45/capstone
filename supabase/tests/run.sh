#!/bin/sh
# Usage: PGHOST=... PGUSER=postgres ./run.sh   (uses a THROWAWAY database called mediassist_test)
cd "$(dirname "$0")" || exit 1
psql -q -d postgres -c 'drop database if exists mediassist_test with (force)' -c 'create database mediassist_test' || exit 1
for f in shim.sql ../schema.sql ../0*.sql rls.sql; do psql -q -v ON_ERROR_STOP=1 -d mediassist_test -f "$f" || { echo "failed in $f"; exit 1; }; done
echo "All RLS tests passed."
