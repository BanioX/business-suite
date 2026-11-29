# W0-03: Oberfläche und erste Ausgabe

- **Rolle:** Plattform-Agent
- **Voraussetzung:** W0-02
- **Welle:** W0

## Ziel

UI-Kit, Rahmen, Gerät und PDF der Plattform stehen neutral und mit Marke als Thema; die Ausgabe «Vor Ort» (`editions/field`) läuft als leerer Rahmen mit der Referenz-Branche und einem Demo-Betrieb, nur als Vorschau. Danach kann eine Branche Seiten, Navigation, «Heute» und Dokumente beitragen.

## Lesestoff

1. `CLAUDE.md`, `AGENTS.md`, [`../architektur.md`](../architektur.md) Abschnitte 2.4, 3, 4, 7; [`../entscheide.md`](../entscheide.md), S-26 (Bedienmuster) und S-27 (Farben); der Klickentwurf, den Alban dazu angeschaut hat, als Bild der Abläufe
2. [`../plattform.md`](../plattform.md), P-08 bis P-11, P-32; ADR [0008](../adr/0008-herkunft-namen-und-adressen.md)
3. In `BanioX/Randen` (nur lesen): `apps/web/src/ui/`, `apps/web/src/app/`, `apps/web/src/index.css`, `apps/web/src/ui/pdf/`, `ui/print.ts`, `ui/share-file.ts`, `apps/web/vite.config.ts`, `apps/web/public/_headers`, `apps/web/e2e/`, `scripts/` (Vorschaubilder, Kontrast), `docs/design.md`, `docs/regeln.md`, `docs/ui-kit.md`
4. In `BanioX/Rettich` (nur lesen): Scanner und Kamera (`features/scan/`), App-Sperre (`app/lock/`), Zahl am Symbol, Dokument-Ansicht mit pdf.js (`features/reports/`)

## Pfade

- **Schreiben:** `platform/ui/`, `platform/shell/`, `platform/web-device/`, `platform/pdf/`, `platform/today/`, `industries/muster/web/`, `editions/field/`, `tools/` (Vorschaubilder, Kontrast), Doku
- **Tabu:** Randen, Rettich; jede Adresse ausser einer Vorschau unter `workers.dev`; Name und Symbol einer Ausgabe festlegen (Albans Entscheid S-05)

## Schritte

1. **`@onestrand/ui`** (P-08): Kit aus Randen mit neutralen Farb-Tokens (`accent`, `accent-strong`, `surface` statt `wine`, `grape`, `cork`), Marke als Thema der Ausgabe, Kontrastprüfung je Thema, hell und dunkel; Gastro-Bausteine (Allergene, Temperatur, Artikel-Auswahl) bleiben draussen; Kit-Texte de-CH im Katalog.
2. **`@onestrand/shell`** (P-09): Rahmen für iPhone, iPad hochkant, iPad quer und Web nach Randen-ADR-0013; Navigation und Routen aus Steckplätzen; **Arbeitsplatz je Rolle** (Tab-Leiste und Startseite aus den Rechten); **Bedienmuster nach [S-26](../entscheide.md):** auf dem iPhone eine Leiste unten mit genau fünf Punkten und «＋ Erfassen» in der Mitte, Einstellungen oben rechts, auf iPad und Web dieselben fünf Ziele als Leiste an der Seite; eine Branche füllt Steckplätze und fügt nie einen sechsten Punkt an; Hooks `useQuery`, `useCommand`, `useFeature`, `useRight`, `useDetailed`; Gerätemodus-Rahmen; Seiten Betrieb, Funktionen, Team (Grundgerüst), Daten (Sichern, Zurückholen, Export, Löschen), Über (mit «von Onestrand»), Lizenzen von Drittanbietern; Wechsel zwischen Betrieben.
3. **`@onestrand/web-device`** (P-10): Teilen und Drucken aus Randen (iOS-Weg über PDF), Kamera nur nach Tipp mit Datei-Fallback, Fotos verkleinern, QR lesen (aus Rettich), **Unterschrift auf dem Gerät**, WebCrypto, Wake Lock, Zahl am Symbol.
4. **`@onestrand/pdf`** (P-11): PDF-Kit mit Thema, Stile Übersicht, Streifen, Formular; Briefkopf mit Logo; Dokument-Ansicht vor dem Drucken; Dokument-Sprache.
5. **`@onestrand/today`** (P-32): «Heute» aus Steckplätzen.
6. **`industries/muster/web`:** eine Seite, ein Navigationseintrag, eine Karte in «Heute», ein Abschnitt auf einer Plattform-Seite, ein Dokument.
7. **`editions/field`:** `edition.ts` mit Datenbank `field`, Präfix `field:`, Format `field-backup` (nie umbenennen), Arbeitstitel «Vor Ort», Thema nach [S-27](../entscheide.md) (der helle Ton von Onestrand: Weiss und Silber, das Blau von Onestrand eine Stufe heller; dunkel wie Onestrand selbst), geprüft mit der Kontrastprüfung hell und dunkel; `_headers` mit CSP `'self'` und `noindex`; Manifest; `wrangler.jsonc` für eine Vorschau; E2E mit Playwright und axe in vier Ansichten, hell und dunkel; Vorschaubilder (`pnpm preview:shots`).

## Abnahme

- [ ] Die Ausgabe startet, richtet einen Demo-Betrieb ein, zeigt «Heute» mit der Karte von `muster`, sichert und holt zurück.
- [ ] Eine Rolle ohne Recht sieht den Eintrag von `muster` nicht, weder in der Navigation noch in «Heute».
- [ ] Auf dem iPhone hat die Leiste unten in jeder Rolle genau fünf Punkte mit «＋ Erfassen» in der Mitte; die Einstellungen sind oben rechts erreichbar; ein sechster Eintrag einer Branche landet unter «Mehr» (Test).
- [ ] Jede Seite der Shell ist gegen die Prüfliste aus [S-26](../entscheide.md), Punkt 5, durchgesehen; Abweichungen stehen im Bericht.
- [ ] E2E mit axe grün in iPhone 390 px, iPad 820 px, iPad 1180 px, Web 1440 px, hell und dunkel; kein seitliches Scrollen, kein Feld unter 16 px.
- [ ] Ein PDF mit Briefkopf geht in der installierten App über das Teilen-Menü.
- [ ] Kein `wine`, `grape`, `cork` und kein «Randen» unter `platform/` (Test).
- [ ] Vorschaubilder für Alban liegen bei.

## Testweg

`pnpm check`, `pnpm e2e`, `pnpm preview:shots`, auf einem echten iPhone die Vorschau-Adresse öffnen.

## Stopp-Regeln

Wie W0-01; dazu: Name, Symbol oder Adresse einer Ausgabe festlegen (Albans Entscheid).

## Bericht

Bilder, was gebaut ist, was für die Branchen bereitsteht (Steckplätze), Schulden.

## Stand

Stufe 3b1 (Seiten der Einstellungen: Betrieb, Funktionen, Team, Daten, Über, Lizenzen) gebaut, 28.11.2026: `platform/shell/src/settings/`, `tools/licences-list.mjs`; offen daraus TD-154 bis TD-159 (Logo, Export nach Funktion, Ereignis beim Zurückholen, Listen-Optionen, Lizenzen je Ausgabe, Team-Vorlagen). Ausgaben geben `data`, `rights` und `appVersion` an `EditionShell`.

Schritt 1 (`@onestrand/ui`, P-08) gebaut, 28.11.2026; Schritt 3 (`@onestrand/web-device`, P-10) gebaut, 28.11.2026; Schritt 4 (`@onestrand/pdf`, P-11) gebaut, 28.11.2026; Schritt 2 (`@onestrand/shell`) zur Hälfte gebaut (Stufe 3a), 28.11.2026; Schritte 5 bis 7 und Stufe 3b offen. Geerntet aus `BanioX/Randen` @ `e0f0907` (`apps/web/src/ui`, `index.css`, `test-setup.ts`, `scripts/check-contrast.mjs`), jede Datei mit Herkunftsvermerk ([`../herkunft.md`](../herkunft.md)).

**Schritt 1, `@onestrand/ui`:** Werkzeuge für React-Pakete (React 19, jsdom, Testing Library, Regeln der Hooks; Tailwind 4 im Kit, Vite nur für die Galerie), das Kit mit neutralen Tokens, Thema als Parameter der Ausgabe, Kontrastprüfung je Thema, Kit-Texte in de-CH, Galerie mit Vorschaubildern. Beschreibung: [`platform/ui/api.md`](../../platform/ui/api.md).

Entscheide (klein, selbst getroffen):

1. **Schicht «React»:** Das ganze `src/` eines React-Pakets ist React (`REACT_PACKAGES` in `eslint.config.js`). Es gilt alles, was für ein reines Paket gilt, mit drei Unterschieden: `react` und `lucide-react` sind erlaubt, die Globalen `window` und `document` (Fokus, Zeitgeber, modaler Dialog) und keine weiteren, und die Regeln der Hooks. `react-dom` bleibt zu: Die App einhängen tut die Ausgabe. Ein reines Paket importiert weiterhin kein React (neu auch `lucide-react` nicht). Belegt in `tools/test/lint-boundaries.test.ts`.
2. **Schichten des Kits:** `ui` importiert nur `core` (Geld, Datum, Zahlen) und `i18n` (der eigene Katalog in anderen Sprachen über `resolveCatalogue`). Kein Speicher, keine Rechte, kein Register, kein Gerät: Was eine Seite davon braucht, kommt über die Hooks der Shell. Heute, die Währung, die Sprache und der Link des Routers kommen über `UiProvider`; das Kit liest nie die Uhr und kennt keinen Router.
3. **Tailwind wie in der Quelle**, aber ohne Palette: `kit.css` schaltet die Farben von Tailwind aus und bildet die 21 Tokens auf Variablen ab (`@theme inline`). Eine Klasse mit fester Farbe zeichnet nichts, und ein Test findet sie. Kein Plugin für React: Vite übersetzt JSX selbst (L-S86).
4. **Tokens** nach Rollen, nicht nach Farben: `ground`, `app`, `surface`, `surface-muted`, `calm-start`, `calm-end`, `fg`, `muted`, `line`, `line-strong`, `accent`, `on-accent`, `accent-strong`, `accent-edge`, `accent-soft`, `ok`, `warn`, `bad` mit `-soft`. `accent-edge` ist neu gegenüber S-27: Der helle Akzent hebt sich als angehakter Kasten, gewähltes Segment oder eingeschalteter Schalter nur mit 1.9 zu 1 von der Karte ab; ein Rand in `accent-edge` gibt die 3 zu 1 von WCAG 1.4.11 (L-S88).
5. **Kontrastprüfung als Wächter**, kein eigener Schritt von `pnpm check`: `tools/guards/contrast.guard.test.ts` läuft in `pnpm guards` und allein mit `pnpm contrast`. Die Paare nennt das Kit (`CONTRAST_PAIRS`), die Messung macht `tools/src/contrast.ts` (WCAG 2.2, auf zwei Stellen abgerundet). Gemessen werden `neutralTheme` und das Thema jeder Ausgabe in `editions/<id>/theme.ts` (TD-127).
6. **Keine feste Farbe, kein Text, keine Nebenwirkung in einer Komponente**, je mit einem Test im Paket (`test/rules.test.tsx`), der an einem falschen Beispiel rot wird; dazu ein Wächter für die Farbwörter einer Marke unter `platform/` (`tools/src/words/brand-tones.ts`).
7. **Ausgelassen:** die Bausteine der Gastronomie, alles mit Speicher oder Register, und vorerst Suchfeld, Tabelle, Diagramme, Auswahl mit Suche, Foto (TD-125). `ConfirmDialog` zeigt die gefährliche Tat als Umriss (TD-132).

Prüfung: siehe den Bericht von Schritt 1; Schulden TD-125 bis TD-133, Lektionen L-S86 bis L-S91.

**Befunde der unabhängigen Prüfung von Schritt 1, behoben (28.11.2026):** Der Kontrast misst die Bedeutungsfarben als Schrift auf jedem Grund (auch auf der ruhigen Fläche der Kennzahlen) und ruhige Schrift auf jeder hellen Fläche eines Hinweises; beide Themen bestehen, keine Farbe geändert. Meldungen stehen in einer Reihe und gehen nicht verloren, eine Meldung über Falsches steht ihre ganze Zeit, und ein offenes Blatt zeigt die Meldung in sich (in Chromium gemessen, L-S90). `NumberField` liest «1.000» nicht als 1. Neu `QuantityField` (Tausendstel als ganze Zahl) und `TimeField` (`HH:MM`). Das Datumsfeld schaltet Schnellwahlen ausserhalb von `min` und `max` aus, behält ein ISO-Datum von der Tastatur und nimmt einen Monat ohne Tag nicht als Monatsende. `Sheet` trägt `aria-modal="true"`, und der Weg über `cancel` hat eigene Tests.

Was die folgenden Schritte wissen müssen:

- **Shell (Schritt 2):** `UiProvider` einmal oben einhängen (`today` aus der Uhr der App, `currency` des Betriebs, `link` des Routers, `translation` der Sprache der Person), dazu `ToastProvider`. Das Zahnrad oben rechts ist `PageHeader corner={<IconButton icon={Settings} label=… />}`. Die Wahl hell oder dunkel setzt die Shell als `data-scheme` auf `<html>` (`SCHEME_ATTRIBUTE`). Braucht die Shell `react-dom` (Portal) oder weitere Globale, ist das eine Zeile in `REACT_PACKAGES` und im Test der Grenzen, mit Begründung. Die Shell als React-Paket bekommt ihre Zeile in `PLATFORM_LAYERS` und `REACT_PACKAGES`.
- **Ausgabe (Schritt 7):** Thema in `editions/field/theme.ts` mit `defineTheme` (die Werte des Beispiels in `platform/ui/test/example-theme.ts` und `api.md`); beim Bauen `themeCss(theme)` in eine CSS-Datei schreiben (TD-128), dann `@import '@onestrand/ui/kit.css'` und `@source` für Shell und Branchen. Playwright mit axe und `pnpm preview:shots` kommen dort dazu (TD-126); das Skript der Vorschaubilder von Schritt 1 misst schon seitliches Scrollen, Felder ab 16 px und Ziele ab 44 px. `pnpm --filter @onestrand/ui gallery` zeigt das Kit.
- **Branchen (`industries/<id>/web`):** Seiten nehmen das Kit über `@onestrand/ui` und schreiben nur Tokens (`bg-surface`, `text-muted`), nie eine Farbe; ihre Texte stehen in ihrem Katalog.

**Schritt 3, `@onestrand/web-device` (28.11.2026):** Teilen und Drucken (iOS-Weg über das PDF, Herunterladen als letzter Weg), Kamera nur nach einem Tipp mit jedem Zustand der Erlaubnis und der Datei als Ausweg, Fotos auf dem Gerät verkleinern (längste Seite, Qualität und Grösse als Parameter, aufrecht nach EXIF, ohne Metadaten und ohne Ort), QR lesen (Leser des Browsers, sonst `jsqr` im Bündel, immer ein getippter Weg), Unterschrift auf dem Gerät (Finger oder Stift, «Löschen», «Übernehmen», getippter Name als Ausweg; wer, wann, was, PNG mit SHA-256 und die Striche), Wachhalten während einer Aufgabe, Zahl am Symbol und Zwischenablage. Geerntet aus `BanioX/Randen` @ `e0f0907` (`ui/print.ts`, `ui/share-file.ts`, `ui/PrintButton.tsx`, `ui/PhotoField.tsx`, `ui/PhotoViewer.tsx`, `ui/photo.ts`, Texte) und `BanioX/Rettich` @ `0ac1fd2` (`features/scan/camera.ts`, `features/scan/BarcodeScanner.tsx`). Beschreibung: [`platform/web-device/api.md`](../../platform/web-device/api.md). Nebenwirkungen SE-04 bis SE-11.

**Schritt 4, `@onestrand/pdf` (28.11.2026):** PDF-Kit mit Thema (helle Farben des Themas, Papier ist immer hell), drei Stile: «Übersicht» (Kennzahlen und Listen), «Streifen» (ein Streifen je Zeile) und «Formular» (Dokument an Dritte mit Positionen, berechnetem Total, Bemerkungen und Unterschriften), Seitenzahlen «Seite 1 von 3», Kopf der Tabelle auf jeder Seite, Briefkopf mit Logo (PNG oder JPEG, in einen Rahmen eingepasst, nie gestreckt), Dokument-Sprache als Parameter des Dokuments (Katalog über `@onestrand/i18n`), Anrede «du» oder «Sie» als Pflichtparameter des Formulars ohne Vorgabe (S-07 bleibt offen), Unterschrift (gezeichnet als PNG oder getippt mit «getippt», Name, Zeit in Europe/Zurich, Prüfsumme). Ansicht vor dem Drucken (`@onestrand/pdf/web`, `DocumentView`) mit pdf.js, selbst gehostet und erst beim Öffnen geladen, mit Drucken, Teilen und Schliessen aus `@onestrand/web-device/web`; in echtem Chromium mit der Galerie geprüft, ohne Fehler in der Konsole. Geerntet aus `BanioX/Randen` @ `e0f0907` (`ui/pdf/kit.ts`, `create.ts`, `kit.test.ts`, `test-helpers.ts`) und `BanioX/Rettich` @ `0ac1fd2` (`features/reports/render-pdf.ts`, `ReportViewPage.tsx`). Beschreibung: [`platform/pdf/api.md`](../../platform/pdf/api.md). Keine neue Nebenwirkung. Schulden TD-142 bis TD-145.

Entscheide (klein, selbst getroffen):

1. **Ein Paket, zwei Schichten:** `src/` ist ein Paket der Schicht «Browser» (`BROWSER_PACKAGES`: `window`, `document`, `navigator`, `crypto`; Schichten `core` und `storage`), `src/web/` sein React-Teil (neu `REACT_PARTS` in `eslint.config.js`: React, `ui`, `i18n`, `core`, `storage`, die Logik über relative Pfade; nur `window` und `document`), veröffentlicht als `@onestrand/web-device/web`. Die Logik importiert nichts aus `src/web/` (eigene Regel), also läuft sie ohne React. Belegt in `tools/test/lint-boundaries.test.ts`.
2. **Ein Port für das ganze Gerät** (`Device`), gebaut an einer Stelle (`createBrowserDevice` in `src/browser.ts`); die Attrappe liegt im Testordner des Pakets, weil noch kein zweites Paket sie braucht.
3. **QR mit `jsqr`** (Apache-2.0, reines JavaScript), weil der Leser für alle Formate (ZXing als WebAssembly) `'wasm-unsafe-eval'` in der CSP bräuchte; Strichcodes darum nur mit dem Leser des Browsers (TD-135). `"sideEffects": false`, damit eine Ausgabe ohne QR den Decoder nicht trägt.
4. **Fotos als Bytes**, nicht als Text wie in der Quelle: Der Dateispeicher hält Bytes. Die Metadaten entfernt das Paket selbst aus dem JPEG, auch wenn eine Leinwand keine schreibt.
5. **Ansicht eines Fotos als `<dialog>`** mit `showModal()` statt eines Portals: kein `react-dom` im Paket, die Seite dahinter ist träge.
6. **Zwei neue Arten im Wächter** (`wakeLock`, `setAppBadge`) über `SUITE_SIDE_EFFECT_KINDS` in `tools/src/side-effects.ts`, weil `@onestrand/testing` nicht zu W0-03 gehört (TD-134).

Prüfung: siehe den Bericht von Schritt 3; Schulden TD-134 bis TD-141, Lektionen L-S92 bis L-S95. Vorschaubilder der Galerie (`pnpm --filter @onestrand/web-device gallery`) in 390 px, 820 px, 1180 px und 1440 px, hell und dunkel, gemessen: kein seitliches Scrollen, Ziele ab 44 px, Felder ab 16 px, keine Fehler.

Was die folgenden Schritte wissen müssen:

- **Shell (Schritt 2):** `createBrowserDevice()` einmal beim Start, `DeviceProvider` unter `UiProvider` und `ToastProvider`. `useActionCount(n)` mit der Zahl dessen, was in «Heute» die Person verlangt (S-26). Für Seiten, die die Shell als React-Paket importiert, braucht sie `@onestrand/web-device/web`: Ein React-Paket weist heute jedes `@onestrand/*/web` ab (Regel des reinen Teils); das öffnet die Shell in `platformBoundaries` mit ihrer Zeile. **App-Sperre** (nicht gebaut): Sie braucht einen Port wie `DeviceUnlock` (verfügbar, anmelden, prüfen) über WebAuthn mit dem Authentifikator des Geräts, ohne Server; die Einstellung (sperren nach jetzt, 1 oder 5 Minuten) im Speicher des Geräts unter dem Präfix der Ausgabe (`DeviceStore` von `@onestrand/web-data`, eigene Zeile in SE-02 und im Namensregister), nie in der Sicherung; Sperren, wenn die Seite länger verborgen war; in der Ausgabe `Permissions-Policy` mit `publickey-credentials-get=(self)` und `publickey-credentials-create=(self)`.
- **PDF (Schritt 4):** `PrintButton` nimmt `{ buildPdf, fileName, title }`; `buildPdf` stabil halten (`useCallback`). Eine getippte Unterschrift (`method: 'typed'`) hat kein Bild: Das PDF schreibt den Namen mit «getippt». Die Prüfsumme des Dokuments für eine Unterschrift kommt aus `checksumOf(device, bytes)`.
- **Ausgabe (Schritt 7):** CSP bleibt `'self'` (kein WebAssembly); `img-src 'self' blob: data:` für die Vorschau der Fotos; `Permissions-Policy: camera=(self), geolocation=()`. E2E soll ein gedrehtes JPEG, eine falsche Kamera und das Feld der Unterschrift in Chromium prüfen (TD-138).


**Schritt 2, Stufe 3a, `@onestrand/shell` (28.11.2026):** Rahmen, Navigation nach S-26, Hooks, `defineIndustryWeb` und Start der Daten. Beschreibung: [`platform/shell/api.md`](../../platform/shell/api.md). Geerntet aus `BanioX/Randen` @ `e0f0907`: `new-version.ts` (angepasst: Schlüssel und Speicher als Parameter); Muster von `AppShell.tsx`, `hooks.ts`, `routes.tsx`, `RouteError.tsx`, `NotFoundPage.tsx` (neu geschrieben für Rollen, Steckplätze und den Vertrag der Suite).

Entscheide (klein, selbst getroffen):

1. **Schicht:** `shell` ist ein React-Paket (`REACT_PACKAGES`: `window`, `document`) mit Zeile in `PLATFORM_LAYERS` (Daten, Manifeste, Rechte, Kit, Gerät) und `REACT_WEB_PARTS` (`@onestrand/web-device/web` und `@onestrand/pdf/web` mit Namen; kein anderer `/web`). Belegt in `tools/test/lint-boundaries.test.ts`.
2. **`defineIndustryWeb` lebt in der Shell**, nicht in einem React-Teil von `manifest`: `manifest` bleibt rein (`web-data`, Ausgabe und `check:industry` brauchen es ohne React), die Web-Hälfte braucht Router und Kit. Eintrag mit `feature` und `level`, Namensraum und Adresse geprüft; `label` als Funktion der eigenen Texte. `muster/web` (Stufe 4) nimmt es von dort.
3. **Rolle aus den Rechten, vorläufig:** Inhaber:in oder «verwalten» irgendwo heisst Büro, sonst Mitarbeitende (TD-146). Fünf Punkte je Rolle, Eintrag ohne passenden Platz unter «Mehr» (Mitarbeitende: «Ich»).
4. **Hooks nehmen die Operation**, nicht ihren Namen (L-S100); Abfragen lesen nach jedem Befehl dieses Fensters neu (TD-147).
5. **Start:** `EditionStart` mit den Zuständen «öffnet», «ein anderes Fenster hält die App offen», «neue Version» (auch `downgrade`) und «öffnet nicht», je mit einem Weg; Einrichten des Betriebs und Wechsel folgen in Stufe 3b.
6. **Ansicht «Erweitert» und hell/dunkel** im Speicher des Geräts (`view.detailed`, `view.scheme`, Zeile SE-02); neue Zeile SE-12 für das Merkzeichen des Neuladens.

Geprüft: 53 Tests in `platform/shell/test/` (fünf Punkte je Rolle, sechster Eintrag unter «Mehr», Befehl ohne Recht abgewiesen, Hooks gegen das Test-Kit, Start, Fehlerseiten), Abdeckung 97 % der Zeilen; rot gesehen: ein sechster Punkt in der Leiste, ein Eintrag ohne Platz in der Leiste, ein Profil mit zu viel Recht, die Stufenprüfung von `useCan`. Vorschaubilder der Galerie in `shell-*.png` (Büro, Büro unter «Mehr», Mitarbeitende; 390, 820, 1180, 1440 px, hell und dunkel; gemessen: kein seitliches Scrollen, genau fünf Punkte, Ziele ab 44 px, Felder ab 16 px). Schulden TD-146 bis TD-152, Lektionen L-S100 bis L-S102.

Was Stufe 3b wissen muss: Die Routen `/einstellungen/betrieb|funktionen|team|daten|ueber|lizenzen` und `TodayPage` (`/`) sind benannt und leer (`PendingPage`, `TodayPage` in `pages.tsx`); sie nur füllen. `Frame` und `useNavigation` ändern nichts. Der Gerätemodus und der Wechsel des Betriebs gehören neben `EditionStart` (Betrieb und `actor` aus `DEVICE_NAMES`). Stufe 4: `defineIndustryWeb` aus `@onestrand/shell` (die Web-Schicht der Branchen bekommt ihre Zeile in `eslint.config.js`).

**Stufe 3b2 (29.11.2026): `@onestrand/today` (Schritt 5), Einrichten, Wechsel mit «Wer bist du?» und Rahmen des Gerätemodus (Schritt 2) gebaut.** `platform/today/`, in der Shell `today.tsx`, `device/`, `settings/DevicePage.tsx`; Beschreibung in [`platform/today/api.md`](../../platform/today/api.md) und [`platform/shell/api.md`](../../platform/shell/api.md). Geprüft: 13 Tests in `today`, 20 neue in `shell` (190 zusammen grün); rot gesehen: eine Karte einer ausgeschalteten Funktion, eine sechste Zahl, das Verlassen des Modus ohne PIN. Vorschaubilder `today-*.png`, `setup-*.png` (390 und 1180 px, hell und dunkel): kein seitliches Scrollen, keine Felder unter 16 px, ein Ziel unter 44 px nicht geklärt (TD-169). Schulden TD-163 bis TD-169, Lektionen L-S126, L-S127, L-S104 und L-S105, Zeilen SE-17 und SE-18. Offen für Stufe 4 und 7: Karte, Zahl und Modus in `muster`; `directory` und `DeviceEntry` in `editions/field` einhängen; E2E mit axe.

**Stufe 4a (29.11.2026): `industries/muster/web` (Schritt 6) und `editions/field` (Schritt 7, ohne E2E und Vorschaubilder) gebaut.** Beschreibung: [`industries/muster/web/api.md`](../../industries/muster/web/api.md), [`editions/field/README.md`](../../editions/field/README.md). Die Web-Hälfte der Referenz-Branche hat eine Liste mit Seite zu einem Eintrag über einen Parameter der Adresse, ein Formular unter «＋ Erfassen», einen Eintrag in der Leiste (an «Aufträge», bei Mitarbeitenden unter «Ich»), eine Karte und einen Abschnitt in «Heute» und ein Dokument im Stil «Formular»; ihr Katalog liegt in `industries/muster/web/messages.ts` (schliesst TD-111). Die Ausgabe «Vor Ort» (`@onestrand-edition/field`) setzt Plattform und `muster` zusammen, nimmt das Thema nach S-27, schreibt es beim Bauen in eine CSS-Datei, ist mit `vite-plugin-pwa` installierbar und offline (23 Einträge im Vorspeicher, der Worker von pdf.js dabei), hat `_headers` mit CSP nur `'self'` und `noindex`, ein Manifest und `wrangler.jsonc` (Projekt `field`, nicht veröffentlicht).

Entscheide (klein, selbst getroffen):

1. **Die Shell legt Abschnitte und gibt Dokumenten ihre Grundlage:** `PageSections` (Abschnitte einer Seite, gefiltert wie Navigation und Karten, heute nur auf «Heute», TD-307) und `useDocumentBase` (Thema der Ausgabe, Tag, Briefkopf aus dem Betrieb), dazu die Eigenschaft `theme` an `EditionShell`. Eine Branche liest den Betrieb nie selbst.
2. **Regeln der Web-Hälfte einer Branche** in `eslint.config.js` (`industryWebBoundaries`, ein Block je Branche mit Ordner `web`): Shell, Kit, PDF, `today`, Gerät, Kern, `i18n` und die eigene reine Hälfte über den Paketnamen; keine andere Branche, keine Ausgabe, kein `react-dom`, keine Globale; die Tests dürfen mehr, aber auch dort keine andere Branche. Dazu eine einzige Ausnahme für die Tests der reinen Hälfte: Sie lesen `web/messages`.
3. **Namensregister um die eingefrorenen Namen einer Ausgabe erweitert** (`edition`, `database`, `storage_prefix`, `backup_format`, `envelope_format`, Eigentümer `edition:<id>`, Paket `@onestrand-edition/<id>`), gelesen aus `editions/<id>/edition.ts` (`tools/src/editions.ts`). Der Umschlag der Sicherung mit Passwort ist eine fünfte Kennung (TD-313).
4. **`pnpm check:industry <id>`** typprüft und testet jetzt auch `industries/<id>/web` (Format und Lint taten es schon); die Steckplätze selbst prüft es noch nicht (TD-314).
5. **Das PDF lädt die Branche nach** (`import('./document')`), nicht die Ausgabe; die Ausgabe ersetzt die drei ungenutzten Teile von jsPDF.
6. **Demo-Betrieb über `?demo`** (SE-21), nur auf einem Gerät ohne Betrieb.

Geprüft: 14 Tests in `muster-web` (eine Person ohne die Funktion sieht den Eintrag weder in der Leiste noch in «Heute» noch auf der getippten Adresse), 13 in `field` (Richtlinie, eingefrorene Namen, Ausgabe ohne Befund, Schema-Ledger auf Stand, die App mit Demo-Betrieb auf `fake-indexeddb`), 10 neue Fälle der Grenzen, 3 neue Tests der Shell; Abdeckung `muster/web` 92 %. Rot gesehen: die Seite von `muster` für eine Person ohne Recht, die CSP von `_headers`, ein umbenannter eingefrorener Name. Schulden TD-305 bis TD-317, Lektionen L-S106 bis L-S112, Nebenwirkungen SE-19 bis SE-21. **Stufe 4b (29.11.2026):** `?demo` startet in Chromium ohne Fehler (der frühere Halt war ein Fehler der Messung, TD-311 erledigt); E2E mit Playwright 1.63 und axe unter `editions/field/e2e` in vier Ansichten (390, 820, 1180, 1440 px), hell und dunkel, plus ein Test ohne Netz nach dem ersten Laden; `pnpm preview:shots` schreibt 20 Bilder und `sheet.png`. Schulden TD-319 bis TD-321, Lektion L-S128. **Offen:** Sichern und Zurückholen im Browser, Vorschau auf einem echten iPhone, E2E in der CI (TD-319, TD-320).
