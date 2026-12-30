#!/usr/bin/env bash
# Build the site and publish pages/ to the gh-pages branch (served by GitHub Pages).
# Usage: bash tools/deploy_pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python tools/build_site.py
python tools/make_pdfs.py
WT=.deploy-gh-pages
git fetch -q origin gh-pages
rm -rf "$WT"; git worktree prune
git worktree add -q -B gh-pages "$WT" origin/gh-pages
find "$WT" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -r pages/. "$WT"/
git -C "$WT" add -A
if git -C "$WT" diff --cached --quiet; then
  echo "gh-pages already up to date"
else
  git -C "$WT" commit -q -m "Deploy site from $(git rev-parse --short HEAD)"
  git -C "$WT" push -q origin gh-pages
  echo "Deployed: https://gavriel200.github.io/war-of-the-ring/"
fi
git worktree remove --force "$WT"
