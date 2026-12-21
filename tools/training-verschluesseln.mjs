// Verschlüsselt die Trainings- und Gesundheitsdaten für das TV-Dashboard.
// Nur der öffentliche Schlüssel liegt hier. Entschlüsseln kann nur der Fernseher,
// der den privaten Schlüssel aus Tinos Google-Skript bekommt.
//   node tools/training-verschluesseln.mjs eingabe.json ausgabe.json
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto as C } from "node:crypto";

const [, , inp, out] = process.argv;
if (!inp || !out) { console.error("Aufruf: node tools/training-verschluesseln.mjs eingabe.json ausgabe.json"); process.exit(1); }
const daten = JSON.parse(readFileSync(inp, "utf8"));          // muss gültiges JSON sein
// kurze Prüfung, damit der Fernseher nie kaputte Daten bekommt
const TAG = /^\d{4}-\d\d-\d\d$/;
if (!Array.isArray(daten.tage) || !daten.tage.length || !daten.tage.every(t => t && TAG.test(t.date))) throw new Error("tage fehlt oder ist falsch");
for (const k of ["notizen", "schichten"]) if (daten[k] != null && typeof daten[k] !== "object") throw new Error(k + " ist kein Objekt");
daten.erstellt = daten.erstellt || new Date().toISOString();
const jwk = JSON.parse(readFileSync(new URL("./training-public-key.json", import.meta.url), "utf8"));
const b64 = u => Buffer.from(u).toString("base64");

const pub = await C.subtle.importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
const aes = await C.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
const iv = C.getRandomValues(new Uint8Array(12));
const d = await C.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(JSON.stringify(daten)));
const k = await C.subtle.encrypt({ name: "RSA-OAEP" }, pub, await C.subtle.exportKey("raw", aes));
writeFileSync(out, JSON.stringify({ v: 1, stand: new Date().toISOString(), k: b64(k), iv: b64(iv), d: b64(d) }) + "\n");
console.log("verschlüsselt:", out);
