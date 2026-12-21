# TV-Dashboard – Einrichtung

## 1. Datenquelle in Google anlegen (Kalender, Strava, Spotify)
Datei `dashboard-apps-script.gs` öffnen. Oben im Kommentar stehen alle Schritte:
Projekt auf script.google.com anlegen, Passwort setzen, als Web-App bereitstellen.
Strava und Spotify sind optional und werden dort ebenfalls einmalig verbunden.

## 2. Dashboard online stellen
`index.html` muss unter einer festen Adresse erreichbar sein (z. B. GitHub Pages).
Der Link zum Google-Skript kommt **nicht** in die Datei, sondern einmalig an die Adresse:

    https://DEINE-SEITE/?kalender=WEB-APP-URL%3Fkey%3DDEIN_PASSWORT

(`?` als `%3F` und `=` als `%3D` schreiben.) Der Fernseher merkt sich den Link danach.

## 3. Samsung-Fernseher (GU43AU7199)
1. Smart Hub → App **Internet** öffnen, die Adresse aus Schritt 2 eingeben, als Lesezeichen speichern.
2. Einstellungen → Allgemein → Smart-Funktionen → **Autom. Ausführung der letzten App** einschalten.
   Wenn das Dashboard als Letztes offen war, startet es beim Einschalten wieder.
3. Einstellungen → Allgemein → Systemmanager → **Autom. Schutzzeit** auf „Aus“ oder lange Zeit stellen,
   sonst springt nach einer Weile der Bildschirmschoner an.
4. Im Browser den Vollbildmodus nutzen (Menü des Internet-Browsers).

## Einstellungen in index.html
Ganz oben im Skript (`CONFIG`): Ort, Koordinaten, Bundesland, Nachtdimmung.
Testansicht mit Beispieldaten: `index.html?demo`.


## Training und Gesundheit (seit 21.12.2026)
- Plan „Training heute“ wird direkt im Dashboard aus dem Trailplan berechnet.
- Erholung (Readiness, HRV, Ruhepuls, Schlaf), Verletzt/Krank-Notizen und Schichten holt ein geplanter Claude-Auftrag 4× täglich aus athletedata (Garmin) und der Trailplan-App, verschlüsselt sie (`tools/training-verschluesseln.mjs`) und legt sie in den Zweig `daten`.
- Entschlüsseln kann nur der Fernseher: Er bekommt den Schlüssel `TRAINING_SCHLUESSEL` aus deinem Google-Skript (zweite Datei „Training“, nie ins Repo).
- Ruckelt der Fernseher, Glas-Effekt mit `?glas=aus` abschalten (`?glas=an` schaltet ihn wieder ein). Tag/Nacht erzwingen: `?modus=tag` oder `?modus=nacht`.
