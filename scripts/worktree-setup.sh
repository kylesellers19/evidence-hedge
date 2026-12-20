#!/bin/sh
# Set up a new worktree under .claude/worktrees/<name> so `npm run check` runs
# there as in the main checkout. Run from inside the new worktree:
#
#   sh scripts/worktree-setup.sh
#
# node_modules and checks/data are linked: both are large and read-only to the
# checks. fixtures/cache is COPIED, never linked: check:corpus asks git whether
# fixtures/cache/ is ignored, and git will not answer through a symbolic link
# ("pathspec is beyond a symbolic link"), so a linked cache fails that check.
set -e
MAIN="$(git worktree list --porcelain | sed -n 's/^worktree //p' | head -1)"
HERE="$(git rev-parse --show-toplevel)"
[ "$MAIN" = "$HERE" ] && { echo "run this inside a worktree, not the main checkout"; exit 1; }
[ -e node_modules ] || ln -s "$MAIN/node_modules" node_modules
[ -e checks/data ] || ln -s "$MAIN/checks/data" checks/data
if [ -L fixtures/cache ]; then rm fixtures/cache; fi
if [ ! -d fixtures/cache ]; then
  SRC=""
  for d in "$MAIN/fixtures/cache" "$MAIN"/.claude/worktrees/*/fixtures/cache; do
    if [ -d "$d" ] && [ ! -L "$d" ] && [ -n "$(ls -A "$d" 2>/dev/null)" ]; then SRC="$d"; break; fi
  done
  if [ -n "$SRC" ]; then cp -R "$SRC" fixtures/cache; echo "copied fixtures/cache from $SRC"
  else echo "no fixtures/cache found to copy: the checks that need it will SKIP"; fi
fi
