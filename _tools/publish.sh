#!/bin/bash
# Publish zoeytian.com: save all changes and push them to GitHub (site rebuilds in ~2-3 min).
# Terminal shortcut: type  zoeytian   (alias in ~/.zshrc)
cd "$(dirname "$0")/.." || exit 1
echo "Publishing zoeytian.com ..."
git add -A
git commit -q -m "Site update $(date '+%Y-%m-%d %H:%M')" && echo "Saved changes." || echo "No new changes to save."
if git push -q; then
  echo "✅ Published! zoeytian.com will update in about 2-3 minutes."
else
  echo "❌ Push failed. Send a screenshot of this to Claude."; exit 1
fi
