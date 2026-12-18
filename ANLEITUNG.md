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
