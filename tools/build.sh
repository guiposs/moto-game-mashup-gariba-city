#!/bin/sh
# Versão para publicar, em dist/: um só arquivo de código, sem o que ninguém usa (tree shaking) e minificado.
# Uso: sh tools/build.sh   (precisa de Node; o esbuild é baixado pelo npx na primeira vez)
set -eu
cd "$(dirname "$0")/.."
rm -rf dist; mkdir -p dist/data
npx --yes esbuild@0.28.2 src/main.js --bundle --minify --format=esm --target=es2022 --alias:three=./vendor/three.module.js --legal-comments=eof --outfile=dist/game.js
cp -R assets dist/; cp data/map.json dist/data/; cp moto_scrambler.glb moto_scrambler_leve.glb dist/; cp vendor/LICENSE dist/three_LICENSE
sed -e '/type="importmap"/d' -e 's#\./src/main\.js#./game.js#' index.html > dist/index.html
grep -q 'game\.js' dist/index.html && ! grep -q 'importmap' dist/index.html # o index.html mudou? ajuste o sed acima
find dist -name .DS_Store -delete
echo "código:   $(cat dist/game.js | wc -c) bytes, $(gzip -9c dist/game.js | wc -c) com gzip"
