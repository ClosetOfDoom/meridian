#!/bin/sh
# Deploy MERIDIAN: jedyna lista plików i logika jest w deploy.mjs (z budowaniem i kontrolą paczki). Uruchamiać tylko na polecenie właściciela.
cd "$(dirname "$0")" || exit 1
exec node deploy.mjs "$@"
