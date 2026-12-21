/**
 * TV-Dashboard – Datenquelle (Google Kalender, Strava, Spotify)
 * Läuft kostenlos in deinem Google-Konto. Deine Zugangsdaten bleiben hier und nie im Dashboard.
 *
 * EINRICHTEN
 * 1. https://script.google.com → "Neues Projekt" → diesen Code einfügen → speichern.
 * 2. SCHLUESSEL unten auf ein eigenes Passwort ändern.
 * 3. "Bereitstellen" → "Neue Bereitstellung" → Typ "Web-App",
 *    Ausführen als: Ich · Zugriff: Jeder → Bereitstellen → Zugriff erlauben.
 * 4. Web-App-URL + "?key=DEIN_SCHLUESSEL" im Dashboard bei kalenderUrl eintragen.
 *
 * STRAVA (optional)
 * a) https://www.strava.com/settings/api → App anlegen, "Authorization Callback Domain": localhost
 * b) Client-ID und Client-Secret unten eintragen, Funktion "stravaLink" ausführen,
 *    den Link aus dem Protokoll öffnen und erlauben.
 * c) Die Seite danach lädt nicht – das ist normal. Aus der Adresszeile den Teil nach "code="
 *    (bis zum "&") bei STRAVA_CODE eintragen und "stravaVerbinden" ausführen.
 *
 * SPOTIFY (optional)
 * a) https://developer.spotify.com/dashboard → "Create app",
 *    Redirect URI: http://127.0.0.1:8888/callback, "Web API" anhaken.
 * b) Client-ID und Client-Secret unten eintragen, "spotifyLink" ausführen, Link öffnen, erlauben.
 * c) Den Teil nach "code=" bei SPOTIFY_CODE eintragen und "spotifyVerbinden" ausführen.
 *
 * TRAINING (optional)
 *   Zweite Datei "Training" anlegen und dort TRAINING_SCHLUESSEL eintragen (bekommst du von Claude, nie ins Repo).
 *   Damit kann nur dein Fernseher die verschlüsselten Garmin- und Plandaten lesen.
 *
 * Nach jeder Code-Änderung: "Bereitstellen" → "Bereitstellungen verwalten" → Bearbeiten → "Neue Version".
 */
const SCHLUESSEL = 'hier-ein-eigenes-passwort';
const TAGE = 7;

const STRAVA_ID = '', STRAVA_SECRET = '', STRAVA_CODE = '';
const SPOTIFY_ID = '', SPOTIFY_SECRET = '', SPOTIFY_CODE = '';
const SPOTIFY_REDIRECT = 'http://127.0.0.1:8888/callback';

const P = PropertiesService.getScriptProperties();
const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/* ---------- Dashboard fragt Daten ab ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (zuOft()) return json({ fehler: 'zu viele Anfragen' });
  if (p.key !== SCHLUESSEL) return json({ fehler: 'falscher Schlüssel' });
  if (p.was === 'live') return json({ nowPlaying: sicher(spotifyJetzt) });
  return json({ events: termine(), strava: sicher(stravaTrainings), spotify: sicher(spotifyPlaylists), news: sicher(nachrichten),
    trainingKey: typeof TRAINING_SCHLUESSEL !== 'undefined' ? TRAINING_SCHLUESSEL : null });
}

/* ---------- Nachrichten (tagesschau), falls der TV sie nicht direkt laden kann ---------- */
function nachrichten() {
  const cache = CacheService.getScriptCache(), c = cache.get('news');
  if (c) return JSON.parse(c);
  const j = JSON.parse(UrlFetchApp.fetch('https://www.tagesschau.de/api2u/homepage/').getContentText());
  const l = (j.news || []).filter(n => n.title).slice(0, 8).map(n => ({ title: n.title, topline: n.topline || '', date: n.date }));
  cache.put('news', JSON.stringify(l), 900);
  return l;
}

// Anfragebremse: höchstens 60 Abrufe pro Minute (der Fernseher braucht etwa 4)
function zuOft() {
  const c = CacheService.getScriptCache(), k = 'n' + Math.floor(Date.now() / 6e4), n = +(c.get(k) || 0) + 1;
  c.put(k, String(n), 120);
  return n > 60;
}

function sicher(f) { try { return f(); } catch (x) { console.log(x); return null; } }

/* ---------- Kalender ---------- */
function termine() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const ende = new Date(start.getTime() + TAGE * 864e5);
  const liste = [];
  CalendarApp.getAllCalendars().filter(c => c.isSelected() && !c.isHidden())
    .forEach(c => c.getEvents(start, ende).forEach(ev => liste.push({
      title: ev.getTitle(), start: ev.getStartTime().toISOString(), end: ev.getEndTime().toISOString(), allDay: ev.isAllDayEvent(),
    })));
  return liste;
}

/* ---------- Strava ---------- */
function stravaLink() {
  console.log('https://www.strava.com/oauth/authorize?client_id=' + STRAVA_ID +
    '&response_type=code&redirect_uri=http://localhost&approval_prompt=force&scope=activity:read_all');
}
function stravaVerbinden() { stravaToken({ grant_type: 'authorization_code', code: STRAVA_CODE }); console.log('Strava verbunden ✔'); }
function stravaToken(extra) {
  const r = JSON.parse(UrlFetchApp.fetch('https://www.strava.com/oauth/token', {
    method: 'post', payload: Object.assign({ client_id: STRAVA_ID, client_secret: STRAVA_SECRET }, extra) }).getContentText());
  if (!r.access_token) throw new Error('Strava: ' + JSON.stringify(r));
  P.setProperty('strava_refresh', r.refresh_token);
  return r.access_token;
}
function stravaTrainings() {
  const rt = P.getProperty('strava_refresh'); if (!rt) return null;
  const cache = CacheService.getScriptCache(), c = cache.get('strava'); if (c) return JSON.parse(c);
  const token = stravaToken({ grant_type: 'refresh_token', refresh_token: rt });
  const acts = JSON.parse(UrlFetchApp.fetch('https://www.strava.com/api/v3/athlete/activities?per_page=15',
    { headers: { Authorization: 'Bearer ' + token } }).getContentText());
  const out = { activities: acts.map(a => ({ name: a.name, type: a.sport_type || a.type, start: a.start_date,
    distance: a.distance, moving_time: a.moving_time, elevation: a.total_elevation_gain })) };
  cache.put('strava', JSON.stringify(out), 900);
  return out;
}

/* ---------- Spotify ---------- */
function spotifyLink() {
  console.log('https://accounts.spotify.com/authorize?response_type=code&client_id=' + SPOTIFY_ID +
    '&redirect_uri=' + encodeURIComponent(SPOTIFY_REDIRECT) +
    '&scope=' + encodeURIComponent('playlist-read-private user-read-currently-playing user-read-playback-state'));
}
function spotifyVerbinden() { spotifyToken({ grant_type: 'authorization_code', code: SPOTIFY_CODE, redirect_uri: SPOTIFY_REDIRECT }); console.log('Spotify verbunden ✔'); }
function spotifyToken(extra) {
  const cache = CacheService.getScriptCache();
  if (!extra) { const t = cache.get('spotify_token'); if (t) return t; }
  const rt = P.getProperty('spotify_refresh');
  if (!extra && !rt) return null;
  const r = JSON.parse(UrlFetchApp.fetch('https://accounts.spotify.com/api/token', {
    method: 'post', payload: extra || { grant_type: 'refresh_token', refresh_token: rt },
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(SPOTIFY_ID + ':' + SPOTIFY_SECRET) } }).getContentText());
  if (!r.access_token) throw new Error('Spotify: ' + JSON.stringify(r));
  if (r.refresh_token) P.setProperty('spotify_refresh', r.refresh_token);
  cache.put('spotify_token', r.access_token, 3000);
  return r.access_token;
}
function spotifyApi(pfad) {
  const t = spotifyToken(); if (!t) return null;
  const r = UrlFetchApp.fetch('https://api.spotify.com/v1/' + pfad, { headers: { Authorization: 'Bearer ' + t }, muteHttpExceptions: true });
  return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
}
function spotifyPlaylists() {
  const cache = CacheService.getScriptCache(), c = cache.get('playlists'); if (c) return JSON.parse(c);
  const r = spotifyApi('me/playlists?limit=8'); if (!r) return null;
  const out = { playlists: r.items.filter(Boolean).map(p => ({ name: p.name, tracks: p.tracks ? p.tracks.total : null })) };
  cache.put('playlists', JSON.stringify(out), 1800);
  return out;
}
function spotifyJetzt() {
  const cache = CacheService.getScriptCache(), c = cache.get('jetzt'); if (c) return JSON.parse(c);
  const r = spotifyApi('me/player/currently-playing');
  const out = r && r.item ? { title: r.item.name, artist: (r.item.artists || []).map(a => a.name).join(', '),
    playing: r.is_playing, progress: r.progress_ms, duration: r.item.duration_ms } : { playing: false };
  cache.put('jetzt', JSON.stringify(out), 15);
  return out;
}
