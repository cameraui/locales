#!/bin/bash
set -euo pipefail

# Bump the version, commit, tag and push. The release workflow tests and publishes,
# the same tag is the version of the npm package and of the Go module.

cd "$(dirname "${BASH_SOURCE[0]}")/.."

usage() {
  cat <<USAGE
Usage: scripts/release.sh <version|major|minor|patch> [--yes] [--skip-checks]

  --yes, -y       Push without the confirmation prompt.
  --skip-checks   Skip the local lint and tests, the workflow still runs them.
USAGE
  exit 1
}

SPEC="${1:-}"
YES=false
SKIP_CHECKS=false
[[ "$SPEC" =~ ^(major|minor|patch|[0-9]+\.[0-9]+\.[0-9]+)$ ]] || usage
for arg in "${@:2}"; do
  case "$arg" in
    --yes | -y) YES=true ;;
    --skip-checks) SKIP_CHECKS=true ;;
    *) usage ;;
  esac
done

if [ -n "$(git status --porcelain)" ] || [ "$(git rev-parse --abbrev-ref HEAD)" != main ]; then
  echo "Commit your changes and switch to main first."
  exit 1
fi
git fetch -q --tags origin main
if [ -n "$(git rev-list HEAD..origin/main)" ]; then
  echo "Local main is behind origin/main, pull first."
  exit 1
fi

CURRENT="$(node -p "require('./package.json').version")"
IFS=. read -r MAJOR MINOR PATCH <<<"$CURRENT"
case "$SPEC" in
  major) NEXT="$((MAJOR + 1)).0.0" ;;
  minor) NEXT="$MAJOR.$((MINOR + 1)).0" ;;
  patch) NEXT="$MAJOR.$MINOR.$((PATCH + 1))" ;;
  *) NEXT="$SPEC" ;;
esac
TAG="v$NEXT"
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
  echo "Tag $TAG already exists."
  exit 1
fi
echo "@camera.ui/locales: $CURRENT -> $NEXT (tag $TAG)"

if [ "$SKIP_CHECKS" = false ]; then
  npm run lint
  npm test
fi

npm version "$NEXT" --no-git-tag-version >/dev/null
git add package.json package-lock.json
git commit -q -m "release: $TAG"
git tag "$TAG"

if [ "$YES" = false ]; then
  read -r -p "Push main and $TAG and release? [y/N] " ans
  if [[ ! "$ans" =~ ^[yY] ]]; then
    git tag -d "$TAG" >/dev/null
    git reset -q --hard HEAD~1
    echo "Aborted, the version commit and the tag are undone."
    exit 0
  fi
fi

git push -q origin main "$TAG"
echo "Pushed, the release workflow runs on GitHub."
