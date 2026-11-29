# @onestrand/today (P-32)

«Heute»: die Regeln und die Rahmen der Startseite. Schicht «React» (`REACT_PACKAGES` ohne Globale, `PLATFORM_LAYERS`: nur `i18n` und `ui`). Das Paket kennt weder Daten noch Rechte noch Router: Die Shell (`TodayPage`) filtert die Karten der Branchen nach Funktion und Stufe (`availableSlotEntries`) und gibt sie fertig herein.

```ts
import { TodayView, CardFrame, FigureTile, orderCards, limitFigures } from '@onestrand/today';
```

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Regeln | `orderCards`, `limitFigures`, `limitRows`, `openSteps`, `BANDS`, `MAX_ROWS` (5), `MAX_FIGURES` (5), `MAX_STEPS` (3), `Band`, `TodayItem`, `FirstStep` | rein und getestet: Reihenfolge des Tages, die Grenzen nach S-26 |
| Ansicht | `TodayView`, `CardFrame`, `FigureTile`, `FirstSteps`, `CardBody` | zeichnen |
| Texte | `todayMessages`, `TodayMessages` | de-CH; `texts` an jeder Ansicht für eine andere Sprache |

1. **Reihenfolge:** überfällig, dann heute fällig, dann der Rest des Tages (`band` am Eintrag, Vorgabe `later`), je Band in der Reihenfolge der Ausgabe.
2. **Grenzen, nach S-26:** eine Karte (`CardFrame`) zeigt höchstens fünf Zeilen und dann «Alle anzeigen» zur Liste; «Wie steht es» zeigt höchstens fünf Zahlen, nie eine sechste; höchstens drei offene erste Schritte, nichts mehr, wenn alle erledigt sind. Kein Zähler, kein Lob, keine Fortschrittsanzeige.
3. **Fehlt ein Wert,** sagt `FigureTile` «Fehlt noch» und warum, nie eine Null.
4. **Eintrag einer Branche:** `defineIndustryWeb({ today: [{ id, feature, level?, band?, kind?: 'card' | 'figure', Card }] })`. `kind: 'figure'` macht den Eintrag zu einer Zahl; `Card` zeichnet sich selbst, mit `CardFrame` und `FigureTile` sieht sie aus wie die anderen.
