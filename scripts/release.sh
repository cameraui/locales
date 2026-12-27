#!/bin/bash
set -euo pipefail

# Bump the version, commit, tag and push. The release workflow tests and publishes,
# the same tag is the version of the npm package and of the Go module.

cd "$(dirname "${BASH_SOURCE[0]}")/.."

SPEC="${1:-}"
if ! [[ "$SPEC" =~ ^(major|minor|patch|[0-9]+\.[0-9]+\.[0-9]+)$ ]]; then
  echo "Usage: scripts/release.sh <version|major|minor|patch>"
  exit 1
fi
if [ -n "$(git status --porcelain)" ] || [ "$(git rev-parse --abbrev-ref HEAD)" != main ]; then
  echo "Commit your changes and switch to main first."
  exit 1
fi
git fetch -q origin main
if [ -n "$(git rev-list HEAD..origin/main)" ]; then
  echo "Local main is behind origin/main, pull first."
  exit 1
fi

npm test
npm version "$SPEC" --no-git-tag-version --allow-same-version >/dev/null
git add package.json package-lock.json

TAG="v$(node -p "require('./package.json').version")"
git diff --cached --quiet || git commit -q -m "release: $TAG"
git tag "$TAG"
printf "Push main and %s and release? [y/N] " "$TAG"
read -r ans
if [[ ! "$ans" =~ ^(y|Y|yes)$ ]]; then
  echo "Not pushed. The commit and the tag $TAG are only on this machine."
  exit 0
fi
git push -q origin main "$TAG"
echo "Pushed, the release workflow runs on GitHub."
