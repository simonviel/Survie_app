#!/usr/bin/env bash
# Publie la version web (iPhone) dans la branche « web », servie par GitHub Pages. Usage : ./publier-web.sh "Ce qui change"
set -euo pipefail
cd "$(dirname "$0")"
notes=${1:?Dis ce qui change}
url=$(git remote get-url origin)
npx vite build --logLevel error
d=$(mktemp -d)
git -C "$d" init -qb web
if git -C "$d" fetch -q --depth 1 "$url" web 2>/dev/null; then git -C "$d" reset -q --soft FETCH_HEAD; fi
cp -r dist/. "$d/"
touch "$d/.nojekyll"
git -C "$d" add -A
git -C "$d" -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" commit -qm "Version web : $notes"
git -C "$d" push -q "$url" web
echo "Publiée."
