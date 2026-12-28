#!/usr/bin/env bash
# Publie l'APK déjà fabriqué dans la branche « apk », d'où l'app se met à jour. Usage : ./publier.sh "Ce qui change"
# La branche ne garde que la dernière version, pour que le dépôt ne grossisse pas de 50 Mo chaque fois.
set -euo pipefail
cd "$(dirname "$0")"
apk=android/app/build/outputs/apk/release/app-release.apk url=$(git remote get-url origin)
infos=$("$(ls -d "$ANDROID_HOME"/build-tools/* | tail -1)/aapt2" dump badging "$apk" | sed -n 1p)
code=$(sed -E "s/.*versionCode='([0-9]+)'.*/\1/" <<<"$infos") version=$(sed -E "s/.*versionName='([^']+)'.*/\1/" <<<"$infos")
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
cp "$apk" "$d/survie-$version.apk"
node -e 'const [c,n,t,f]=process.argv.slice(1),b=require("fs").readFileSync(f);console.log(JSON.stringify({code:+c,nom:n,notes:t,mo:Math.round(b.length/1048576),octets:b.length,fichier:`survie-${n}.apk`,sha256:require("crypto").createHash("sha256").update(b).digest("hex")}))' "$code" "$version" "${1:?Dis ce qui change}" "$d/survie-$version.apk" > "$d/version.json"
# Même fichier sous un nom fixe, pour le lien de partage. Git ne le garde qu'une fois.
cp "$apk" "$d/survie.apk"
git -C "$d" init -qb apk
git -C "$d" add .
git -C "$d" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" commit -qm "Survie $version"
git -C "$d" push -f "$url" apk
cat "$d/version.json"
