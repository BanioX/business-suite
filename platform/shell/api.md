# @onestrand/shell (P-09, Stufe 3a)

Der Rahmen der App: die fünf Punkte nach [S-26](../../docs/entscheide.md), Routen aus Steckplätzen, die Hooks (`useQuery`, `useCommand`, `useFeature`, `useRight`, `useDetailed`), `defineIndustryWeb` und der Start der Daten. Schicht «React» (`REACT_PACKAGES`, `PLATFORM_LAYERS`, `REACT_WEB_PARTS` in `eslint.config.js`): React, `react-router`, die Pakete der Daten, der Rechte, der Manifeste, das Kit und die React-Teile von `web-device` und `pdf`. Kein `react-dom` (die Ausgabe hängt die App ein), keine Branche. Stufe 3b1 hat die Seiten der Einstellungen gefüllt (Betrieb, Funktionen, Team, Daten, Über, Lizenzen); Wechsel des Betriebs, «Heute» und Gerätemodus folgen.

```ts
import { EditionStart, EditionShell, defineIndustryWeb, useQuery, useCommand } from '@onestrand/shell';
```

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Start | `EditionStart`, `useEditionStart`, `StartState` | öffnet die Datenbank der Ausgabe (`openEditionData`); sagt «ein anderes Fenster hält die App offen» (`onBlocked`), «neue Version, neu laden» (`onVersionChange`, `downgrade`) und «Daten lassen sich nicht öffnen» mit einem Weg |
| App | `EditionShell`, `AppDataProvider`, `useAppData`, `ShellConfigProvider`, `useShellConfig`, `useShellTexts`, `shellMessages` | hängt Kit, Meldungen und Gerät einmal ein (`UiProvider`, `ToastProvider`, `DeviceProvider`), dann den Router; die Texte der Shell in de-CH; `appName` (Prop von `EditionShell`) ist der Name im Titel des Tabs «Seite – Name». Lassen sich die Rechte nicht lesen (beim Start oder nach einem Befehl), zeigt `AppDataProvider` die Seite «Hier ist etwas schiefgegangen» mit «Neu laden», nie die alten Rechte |
| Hooks | `useQuery`, `useQueryResult`, `useCommand`, `useErrorText`, `isNotFound`, `useFeature`, `useRight`, `useCan`, `useDetailed`, `useDetailedSwitch`, `useToday` | Abfragen und Befehle durch die Schnittstelle; Rechte und Funktionen des Betriebs |
| Branche | `defineIndustryWeb`, `industryWebProblems`, `IndustryWebError`, `PLATFORM_FEATURES`, `editionPartsOf`, `RouteEntry`, `NavigationEntry`, `CaptureEntry`, `TodayCardEntry`, `SectionEntry` | die Web-Hälfte einer Branche: Routen, Navigation, «＋ Erfassen», Karten, Abschnitte, Texte und Wörter |
| Navigation | `ROLES`, `PLACE_IDS`, `PLACES_OF`, `PLACE_PATHS`, `roleOf`, `fillablePlaces`, `navigationModel`, `useNavigation`, `PlaceBar`, `Frame` | die fünf Punkte je Rolle als Daten und als Leiste |
| Routen | `createShellRoutes`, `createShellRouter`, `SETTINGS_PATH`, `SETTINGS_PAGES`, `NotFoundPage`, `RouteError` | die Routen der Shell und ihr Router (Browser oder Speicher im Test) |
| Hell und dunkel | `applyScheme`, `readScheme`, `writeScheme`, `SCHEME_NAME` | `data-scheme` auf `<html>`; die Wahl liegt im Speicher des Geräts (SE-02) |
| Neue Version | `isStaleBuildError`, `mayReloadForUpdate`, `reloadForUpdate` | einmaliges Neuladen nach einem Update (SE-12) |

## Regeln, die du kennen musst

1. **Die Rolle entscheidet die fünf.** Büro: Heute · Aufträge · ＋ Erfassen · Kundschaft · Mehr. Mitarbeitende: Heute · Einsätze · ＋ Erfassen · Stunden · Ich. `roleOf(profile)`: Inhaber:in und wer in irgendeiner Funktion «verwalten» hat, ist Büro, alle anderen Mitarbeitende (vorläufig, TD-146; `EditionShell roleOf` überschreibt). Die Leiste hat immer genau fünf Einträge, «＋ Erfassen» in der Mitte; auf dem Handy unten, ab Tablet als Leiste an der Seite (schmal hochkant, breiter quer und im Web).
2. **Eine Branche fügt nie einen sechsten Punkt an.** Ein Eintrag von `navigation` nennt höchstens einen `place` (`orders`, `customers` im Büro; `assignments`, `hours` bei Mitarbeitenden). Nennt er keinen oder einen, den die Rolle nicht hat, liegt er unter «Mehr» (bei Mitarbeitenden auf der Seite «Ich»). `navigationModel` ist die Regel, rein und getestet.
3. **Ein Eintrag ist nur da, solange seine Funktion an ist und die Stufe reicht** (`availableSlotEntries`): Navigation, «＋ Erfassen» und jede Route. Die Route einer ausgeschalteten Funktion, einer Stufe, die die Person nicht erreicht (`level` der Route), und ein Ort der anderen Rolle (`/auftraege` und `/ich` für Büro, `/mehr` und `/stunden` für Mitarbeitende) antworten mit der Seite «Diese Seite gibt es nicht».
4. **«＋ Erfassen» öffnet ein Blatt** mit den Einträgen von `capture`, die die Person nutzen darf; ohne Eintrag sagt es, warum nichts da ist (nichts eingeschaltet oder kein Recht). Wählt die Person eine Aktion, schliesst das Blatt, auch wenn sie schon auf dieser Adresse ist. Einstellungen sind das Zahnrad oben rechts auf «Heute» und «Mehr»/«Ich» (`PageHeader corner`) und führen zu `/einstellungen` mit den sechs Seiten der Stufe 3b (leere Routen). Jede Seite nennt ihr Recht in `SETTINGS_PAGES`: Betrieb, Funktionen, Team und Daten brauchen «verwalten» der Funktion `business`, Über und Lizenzen sind für alle offen; Route und Zeile folgen derselben Regel (`settingsPageAllowed`), eine Seite ohne Recht antwortet mit «Diese Seite gibt es nicht».
   Nach jedem Wechsel der Adresse setzt die Shell den Titel des Tabs («Seite – Name») und den Fokus auf die `h1` der Seite (`tabIndex={-1}`), damit Vorlesen und Tastatur an der neuen Seite beginnen.
5. **Hooks gehen durch die Schnittstelle.** `useQuery(operation, eingabe)` und `useCommand()(operation, eingabe)` nehmen die Operation aus dem Fragment der Branche (Typen von Eingabe und Ergebnis folgen); die Shell setzt `businessId` und bei Befehlen eine frische `commandId`. Ein Befehl ohne Recht wirft einen `CommandError` mit Code `forbidden` (die Hülle von `@onestrand/access` prüft, nicht die Shell); `useErrorText()` macht daraus den Satz des Katalogs. Nach jedem Befehl lesen alle Abfragen neu und die Rechte werden neu gelesen (TD-147). `useFeature(id)` fragt die Funktion, `useRight(id)` das heikle Recht, `useCan(funktion, stufe)` beides wie eine Operation, `useDetailed()` die Ansicht «Erweitert» dieses Geräts (nichts gespeichert heisst «Erweitert»).
6. **`defineIndustryWeb` lebt in der Shell**, nicht in einem React-Teil von `manifest`: `manifest` bleibt reines TypeScript, das `web-data`, die Ausgabe und `check:industry` ohne React brauchen, und die Web-Hälfte braucht Router und Kit. Eintrag: `id` im Namensraum der Branche (`<branche>.<name>`), `feature`, `level`, dazu `path` (Routen ohne Schrägstrich vorn, Navigation und «＋ Erfassen» mit), der mit der Kennung der Branche beginnt und nie eine Adresse der Plattform nimmt. Eine Route darf nach dem ersten Segment Parameter tragen (`muster/notizen/:noteId`, `:[a-z][a-zA-Z0-9]*`, gelesen mit `useParams`); `a/:x` und `a/:y` gelten als dieselbe Adresse (`duplicate_path`). Navigation und «＋ Erfassen» haben nie Parameter. `feature` liegt im Namensraum der Branche (`<branche>.<name>`) oder in `PLATFORM_FEATURES` (heute nur `business`); sonst `invalid_feature`. Dass die Funktion im Katalog der Ausgabe existiert, prüfen `defineEdition` und `check:industry` noch nicht (TD-153). Die `label` ist eine Funktion der eigenen Texte (`(m) => m.nav.orders`). `editionPartsOf([web])` gibt `texts` und `terms` für `defineEdition`.
7. **Start.** `EditionStart` ruft `openEditionData(composed, { ledger, … })` und gibt der Kindfunktion die Daten; die Ausgabe wählt Betrieb und handelnde Person (`DEVICE_NAMES`), baut `startEdition` und hängt `EditionShell` ein. `createBrowserDevice()` einmal beim Start. `requestPersistentStorage` ruft die Ausgabe, nicht die Shell.
8. **Texte nur aus `shellMessages`** (de-CH, du, ss); eine andere Sprache über `ShellConfigProvider config={{ texts }}`.
9. **Grenzen.** Die Shell erreicht `window` und `document` und sonst keine Globalen; Speicher geht über `DeviceStore` aus `web-data`; `sessionStorage` nur über `window` im Merkzeichen für das Neuladen (SE-12).

## Die Seiten der Einstellungen (Stufe 3b1)

`EditionShell` nimmt dazu `data` (`DataTools`: `storage`, `backups`, `cipher`, `tables`, `clock`, `fileName`, optional `reload`), `rights` (das Register der heiklen Rechte) und `appVersion`; ohne `data` sagt «Daten», dass dieses Gerät nichts sichern kann. Jede Seite folgt `SETTINGS_PAGES` (Route und Zeile gleich), und wer ein Recht nicht hat, sieht nie einen Knopf, der Daten ändert.

1. **Betrieb:** Name, Adresse, Kontakt, Kanton, MWST-Art, IBAN (Prüfziffer vor dem Senden) und die Optionen der eingeschalteten Funktionen, alles über `business.update` und `business.features.setOption`. Zahlen (`number`, `minutes`, `rappen`) und Uhrzeiten (`time`) werden als Entwurf getippt und beim Verlassen des Feldes gespeichert, wenn der Wert gültig ist und vom gespeicherten abweicht (ein Ereignis je Änderung). Ohne das Recht `settings` ist die Seite schreibgeschützt (`<fieldset disabled>`), ohne Knopf. Das Logo fehlt (TD-154).
2. **Funktionen:** das Register nach Modulen, «braucht …» je Funktion; ein Schalter, der andere mitnimmt, fragt und nennt sie (`switchFeature` rechnet vorher). Kern ist nicht schaltbar.
3. **Team:** Name und Rolle (Inhaber:in fest, eigene Profile mit Stufe je Funktion und besonderen Rechten), Person hinzufügen, aus dem Dienst nehmen; ohne `people_roles` nur lesen. Die letzte Inhaber:in schützt der Befehl (`business.last_owner`).
4. **Daten:** Sichern (mit oder ohne Passwort, `buildBackupFile` prüft die Datei mit dem Kit und öffnet eine verschlüsselte Datei einmal wieder, bevor sie zählt; auf iPhone und iPad erst bereitstellen, dann teilen; der Tag und die Tage bis zur Erinnerung im Speicher des Geräts, je Betrieb: `backup.last:<businessId>`, `backup.reminder:<businessId>`, beim Löschen des Betriebs entfernt; die Erinnerung zeigt sich auch, wenn noch nie gesichert wurde), Zurückholen (Vorschau, Passwort, ausdrückliche Bestätigung; ohne sie ändert sich nichts; gehört die Datei zu einem anderen Betrieb als dem geöffneten, sagen Vorschau und Frage das, der Betrieb wird neben dem geöffneten angelegt, danach öffnet das Gerät ihn und fragt neu, wer du bist; bei gleicher Kennung steht «ersetzt»), Export (CSV oder JSON einer Tabelle ohne `sensitive`, ohne weich gelöschte Zeilen, ohne heikle Felder; CSV trennt mit Strichpunkt, wie es Schweizer Tabellenkalkulationen erwarten), Löschen («Diesen Betrieb auf diesem Gerät löschen»: Name tippen, dann `purge`, das Gerät vergisst den Betrieb und seine Merkzettel), Speicher des Geräts als Zahl. **Recht:** Sichern, Zurückholen und Löschen verlangen das Recht `settings` (die Inhaber:in hat es); wer es nicht hat, sieht den Grund statt der Knöpfe. Hält die Ausgabe eine Tabelle oder ein Feld mit `sensitive`, kann nur die Inhaber:in sichern, weil die Datei sie enthält (eine Tabelle nennt ihr heikles Recht nicht, TD-155). Tabellen zeigen den Namen aus dem Katalog der Ausgabe (`tables.<tabelle>`), sonst die Kennung (TD-160).
5. **Über** und **Lizenzen:** Name und Version der Ausgabe, «von Onestrand», Daten bleiben auf dem Gerät; die Liste kommt aus `settings/licences.generated.json`, geschrieben von `node tools/licences-list.mjs` aus dem Lockfile (Test gegen das Lockfile in `tools/test/licences-list.test.ts`).

## Beispiel

```tsx
const web = defineIndustryWeb({
  id: 'muster',
  messages,
  routes: [{ id: 'muster.notes.page', feature: 'muster.notes', path: 'muster/notizen', Page: NotesPage }],
  navigation: [{ id: 'muster.notes.nav', feature: 'muster.notes', path: '/muster/notizen', label: (m) => m.nav.notes, place: 'orders' }],
  capture: [{ id: 'muster.notes.add', feature: 'muster.notes', level: 'operate', path: '/muster/notizen', label: (m) => m.capture.note }],
});

<EditionStart composed={composed} options={{ ledger }}>
  {(data) => <EditionShell {...} industries={[web]} />}
</EditionStart>
```

## Galerie

`pnpm --filter @onestrand/shell gallery` zeigt den Rahmen mit einer erfundenen Branche (`?who=owner|staff|viewer`, `?path=/mehr`, `?scheme=dark`); nur zur Entwicklung.
