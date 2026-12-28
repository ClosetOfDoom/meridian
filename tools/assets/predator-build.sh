#!/bin/sh
# Drapieżnik Nemei od zera (skrót): sh tools/assets/predator-build.sh [katalog roboczy] [--reuse]. Całość robi creature-build.sh.
exec sh "$(dirname "$0")/creature-build.sh" predator_nemea "$@"
