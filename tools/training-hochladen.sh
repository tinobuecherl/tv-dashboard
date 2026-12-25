#!/usr/bin/env bash
# Verschlüsselt die Trainingsdaten und legt sie in den Zweig "daten" (nur diese eine Datei).
#   bash tools/training-hochladen.sh /tmp/training-roh.json [Nacht-Datum]
# Mit Nacht-Datum (JJJJ-MM-TT) steht in der Commit-Nachricht "Nacht JJJJ-MM-TT": daran erkennt der
# geplante Auftrag, dass die Garmin-Werte dieser Nacht schon oben sind (nur das Datum, keine Werte).
set -euo pipefail
roh="$(realpath "$1")"
cd "$(dirname "$0")/.."
# Nur hochladen, wenn sich inhaltlich etwas geändert hat (Zeitstempel "erstellt" zählt nicht).
# Der Vergleichswert liegt in den Projektdateien (nicht im öffentlichen Repo).
stand=/mnt/project-files/tv-dashboard/training-stand.txt
neu="$(node -e 'const o=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));delete o.erstellt;process.stdout.write(require("crypto").createHash("sha256").update(JSON.stringify(o)).digest("hex"))' "$roh")"
if [[ -f "$stand" && "$(cat "$stand")" == "$neu" && -z "${2:-}" ]]; then echo "keine Änderung"; exit 0; fi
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
msg="Trainingsdaten aktualisiert"; [[ "${2:-}" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] && msg="$msg (Nacht $2)"
git commit -q -m "$msg" || { echo "keine Änderung"; exit 0; }
for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/daten && { [[ -d "$(dirname "$stand")" ]] && echo "$neu" > "$stand"; echo "hochgeladen"; exit 0; }; sleep $((2**i)); done
echo "Hochladen fehlgeschlagen" >&2; exit 1
