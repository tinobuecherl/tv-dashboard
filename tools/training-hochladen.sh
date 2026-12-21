#!/usr/bin/env bash
# Verschlüsselt die Trainingsdaten und legt sie in den Zweig "daten" (nur diese eine Datei).
#   bash tools/training-hochladen.sh /tmp/training-roh.json
set -euo pipefail
roh="$(realpath "$1")"
cd "$(dirname "$0")/.."
node tools/training-verschluesseln.mjs "$roh" /tmp/training.json
wt=/tmp/daten-wt
git worktree remove --force "$wt" 2>/dev/null || rm -rf "$wt"
if git fetch -q origin daten 2>/dev/null; then
  git worktree add -q --detach "$wt" FETCH_HEAD
else   # Zweig gibt es noch nicht: leer anlegen
  git worktree add -q --detach "$wt"
  (cd "$wt" && git checkout -q --orphan daten-neu && git rm -rq --cached . && find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +)
fi
cp /tmp/training.json "$wt/training.json"
cd "$wt"
git add training.json
git commit -q -m "Trainingsdaten aktualisiert" || { echo "keine Änderung"; exit 0; }
for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/daten && { echo "hochgeladen"; exit 0; }; sleep $((2**i)); done
echo "Hochladen fehlgeschlagen" >&2; exit 1
