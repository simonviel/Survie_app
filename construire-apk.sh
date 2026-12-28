#!/usr/bin/env bash
# Fabrique l'app installable. Demande Node 24, JDK 21, ANDROID_HOME, SURVIE_CLE (chemin .jks) et SURVIE_CLE_MDP.
set -euo pipefail
cd "$(dirname "$0")"
npx vite build
# Lecteur PDF des livres Kiwix (pdf.js de Mozilla, licence Apache 2.0).
pdf=android/app/src/main/assets/lecteur-pdf/pdfjs src=node_modules/pdfjs-dist
rm -rf "$pdf" && mkdir -p "$pdf"
cp "$src"/legacy/build/pdf.min.mjs "$src"/legacy/build/pdf.worker.min.mjs "$src"/LICENSE "$pdf"/
cp -r "$src"/wasm "$src"/standard_fonts "$src"/cmaps "$pdf"/
npx cap sync android
cd android && ./gradlew :app:assembleRelease "$@"
