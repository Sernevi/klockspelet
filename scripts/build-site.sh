#!/bin/sh
# Builds the deployable site into _site/ and appends ?v=<version> to every local file reference.
# GitHub Pages lets browsers cache files for about ten minutes, so without the version a visitor
# could get a new index.html together with an old cached script from the previous deploy.
set -eu

version="${1:?usage: scripts/build-site.sh <version>}"
out=_site

rm -rf "$out"
mkdir "$out"
cp -r index.html css js data "$out"/

stamp() {
  sed -E "$2" "$1" > "$1.tmp"
  mv "$1.tmp" "$1"
}

stamp "$out/index.html" "s#(css/style\.css|js/main\.js)\"#\1?v=$version\"#g"
for file in "$out"/js/*.js; do
  stamp "$file" "s#(from '\./[A-Za-z]+\.js)'#\1?v=$version'#g; s#'data/cats\.json'#'data/cats.json?v=$version'#g"
done
