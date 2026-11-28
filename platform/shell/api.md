# @onestrand/shell (P-09, Stufe 3a)

Der Rahmen der App: die fünf Punkte nach [S-26](../../docs/entscheide.md), Routen aus Steckplätzen, die Hooks (`useQuery`, `useCommand`, `useFeature`, `useRight`, `useDetailed`), `defineIndustryWeb` und der Start der Daten. Schicht «React» (`REACT_PACKAGES`, `PLATFORM_LAYERS`, `REACT_WEB_PARTS` in `eslint.config.js`): React, `react-router`, die Pakete der Daten, der Rechte, der Manifeste, das Kit und die React-Teile von `web-device` und `pdf`. Kein `react-dom` (die Ausgabe hängt die App ein), keine Branche. Stufe 3b (Seiten Betrieb, Funktionen, Team, Daten, Über, Lizenzen, Wechsel des Betriebs, «Heute», Gerätemodus) füllt die benannten leeren Routen.

```ts
import { EditionStart, EditionShell, defineIndustryWeb, useQuery, useCommand } from '@onestrand/shell';
```

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Start | `EditionStart`, `useEditionStart`, `StartState` | öffnet die Datenbank der Ausgabe (`openEditionData`); sagt «ein anderes Fenster hält die App offen» (`onBlocked`), «neue Version, neu laden» (`onVersionChange`, `downgrade`) und «Daten lassen sich nicht öffnen» mit einem Weg |
| App | `EditionShell`, `AppDataProvider`, `useAppData`, `ShellConfigProvider`, `useShellConfig`, `useShellTexts`, `shellMessages` | hängt Kit, Meldungen und Gerät einmal ein (`UiProvider`, `ToastProvider`, `DeviceProvider`), dann den Router; die Texte der Shell in de-CH |
| Hooks | `useQuery`, `useQueryResult`, `useCommand`, `useErrorText`, `isNotFound`, `useFeature`, `useRight`, `useCan`, `useDetailed`, `useDetailedSwitch`, `useToday` | Abfragen und Befehle durch die Schnittstelle; Rechte und Funktionen des Betriebs |
| Branche | `defineIndustryWeb`, `industryWebProblems`, `IndustryWebError`, `editionPartsOf`, `RouteEntry`, `NavigationEntry`, `CaptureEntry`, `TodayCardEntry`, `SectionEntry` | die Web-Hälfte einer Branche: Routen, Navigation, «＋ Erfassen», Karten, Abschnitte, Texte und Wörter |
| Navigation | `ROLES`, `PLACE_IDS`, `PLACES_OF`, `PLACE_PATHS`, `roleOf`, `fillablePlaces`, `navigationModel`, `useNavigation`, `PlaceBar`, `Frame` | die fünf Punkte je Rolle als Daten und als Leiste |
| Routen | `createShellRoutes`, `createShellRouter`, `SETTINGS_PATH`, `SETTINGS_PAGES`, `NotFoundPage`, `RouteError` | die Routen der Shell und ihr Router (Browser oder Speicher im Test) |
| Hell und dunkel | `applyScheme`, `readScheme`, `writeScheme`, `SCHEME_NAME` | `data-scheme` auf `<html>`; die Wahl liegt im Speicher des Geräts (SE-02) |
| Neue Version | `isStaleBuildError`, `mayReloadForUpdate`, `reloadForUpdate` | einmaliges Neuladen nach einem Update (SE-12) |

## Regeln, die du kennen musst

1. **Die Rolle entscheidet die fünf.** Büro: Heute · Aufträge · ＋ Erfassen · Kundschaft · Mehr. Mitarbeitende: Heute · Einsätze · ＋ Erfassen · Stunden · Ich. `roleOf(profile)`: Inhaber:in und wer in irgendeiner Funktion «verwalten» hat, ist Büro, alle anderen Mitarbeitende (vorläufig, TD-146; `EditionShell roleOf` überschreibt). Die Leiste hat immer genau fünf Einträge, «＋ Erfassen» in der Mitte; auf dem Handy unten, ab Tablet als Leiste an der Seite (schmal hochkant, breiter quer und im Web).
2. **Eine Branche fügt nie einen sechsten Punkt an.** Ein Eintrag von `navigation` nennt höchstens einen `place` (`orders`, `customers` im Büro; `assignments`, `hours` bei Mitarbeitenden). Nennt er keinen oder einen, den die Rolle nicht hat, liegt er unter «Mehr» (bei Mitarbeitenden auf der Seite «Ich»). `navigationModel` ist die Regel, rein und getestet.
3. **Ein Eintrag ist nur da, solange seine Funktion an ist und die Stufe reicht** (`availableSlotEntries`): Navigation, «＋ Erfassen» und jede Route. Die Route einer ausgeschalteten Funktion antwortet mit der Seite «Diese Seite gibt es nicht»; ein Ort der anderen Rolle (`/auftraege` für Mitarbeitende) ebenso.
4. **«＋ Erfassen» öffnet ein Blatt** mit den Einträgen von `capture`, die die Person nutzen darf; ohne Eintrag sagt es, warum nichts da ist. Einstellungen sind das Zahnrad oben rechts auf «Heute» und «Mehr»/«Ich» (`PageHeader corner`) und führen zu `/einstellungen` mit den sechs Seiten der Stufe 3b (leere Routen).
5. **Hooks gehen durch die Schnittstelle.** `useQuery(operation, eingabe)` und `useCommand()(operation, eingabe)` nehmen die Operation aus dem Fragment der Branche (Typen von Eingabe und Ergebnis folgen); die Shell setzt `businessId` und bei Befehlen eine frische `commandId`. Ein Befehl ohne Recht wirft einen `CommandError` mit Code `forbidden` (die Hülle von `@onestrand/access` prüft, nicht die Shell); `useErrorText()` macht daraus den Satz des Katalogs. Nach jedem Befehl lesen alle Abfragen neu und die Rechte werden neu gelesen (TD-147). `useFeature(id)` fragt die Funktion, `useRight(id)` das heikle Recht, `useCan(funktion, stufe)` beides wie eine Operation, `useDetailed()` die Ansicht «Erweitert» dieses Geräts (nichts gespeichert heisst «Erweitert»).
6. **`defineIndustryWeb` lebt in der Shell**, nicht in einem React-Teil von `manifest`: `manifest` bleibt reines TypeScript, das `web-data`, die Ausgabe und `check:industry` ohne React brauchen, und die Web-Hälfte braucht Router und Kit. Eintrag: `id` im Namensraum der Branche (`<branche>.<name>`), `feature`, `level`, dazu `path` (Routen ohne Schrägstrich vorn, Navigation und «＋ Erfassen» mit), der mit der Kennung der Branche beginnt und nie eine Adresse der Plattform nimmt. Die `label` ist eine Funktion der eigenen Texte (`(m) => m.nav.orders`). `editionPartsOf([web])` gibt `texts` und `terms` für `defineEdition`.
7. **Start.** `EditionStart` ruft `openEditionData(composed, { ledger, … })` und gibt der Kindfunktion die Daten; die Ausgabe wählt Betrieb und handelnde Person (`DEVICE_NAMES`), baut `startEdition` und hängt `EditionShell` ein. `createBrowserDevice()` einmal beim Start. `requestPersistentStorage` ruft die Ausgabe, nicht die Shell.
8. **Texte nur aus `shellMessages`** (de-CH, du, ss); eine andere Sprache über `ShellConfigProvider config={{ texts }}`.
9. **Grenzen.** Die Shell erreicht `window` und `document` und sonst keine Globalen; Speicher geht über `DeviceStore` aus `web-data`; `sessionStorage` nur über `window` im Merkzeichen für das Neuladen (SE-12).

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
