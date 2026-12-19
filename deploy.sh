#!/bin/sh
# Met en ligne une nouvelle version : numéro de version unique sur tous les fichiers, pour écraser l'ancienne chez tout le monde.
set -e
V=$(date -u +%Y%m%d%H%M%S)
sed "s/VERSION/$V/g" index.src.html > index.html
printf '{"v":"%s"}\n' "$V" > version.json
git add -A
git -c user.name="Robin Meuter" -c user.email="meuterrobin@users.noreply.github.com" commit -qm "${1:-Mise à jour} (version $V)"
git -c push.negotiate=true push origin main
echo "Version $V en ligne"
