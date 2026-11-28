# @onestrand/cli (P-16)

Die Kommandozeile für Sicherungsdateien: prüfen, abfragen, ausgeben. Ein Node-Paket (Schicht «Node» in `eslint.config.js`): Dateien und Standardströme ja, Netz und fremde Programme nein. Baut auf `@onestrand/core`, `contract`, `storage`, `business`, `manifest` und `client`. Sie arbeitet auf einer Sicherungsdatei, die die Person selbst geladen hat, und kennt eine Ausgabe nur über das, was diese übergibt.

```ts
import { runCli, nodeIo } from '@onestrand/cli';
const code = await runCli(process.argv.slice(2), nodeIo(), { edition: composeEdition(edition) });
```

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `onestrand backup check <datei>` | liest die Datei, öffnet den Umschlag mit dem Passwort aus der Standardeingabe, lässt das Kit der Ausgabe prüfen und zeigt Betrieb, Format, Version, Zeilen je Tabelle und Befunde |
| `onestrand backup query <datei> [<abfrage>] [--input <json>] [--as <person>]` | holt die Sicherung in einen Speicher im Arbeitsspeicher und beantwortet **eine Abfrage** über den Client, mit dem Recht der Person (Vorgabe: die erste aktive Inhaber:in); ohne Namen die Liste der Abfragen |
| `onestrand backup export <datei> --csv\|--json [--table <name>] [--out <ordner>]` | CSV je Tabelle oder JSON; ohne `--out` auf die Standardausgabe (CSV nur mit `--table`) |
| `onestrand --help` | die Hilfe; sie nennt auch `pnpm industry:new`, `pnpm check:industry` und `pnpm check`, die Bau-Befehle, die `pnpm`-Skripte bleiben |

Exit-Code: 0 in Ordnung, 1 etwas gefunden (die Sicherung liesse sich nicht zurückholen, falsches Passwort, Abfrage scheitert), 2 konnte nicht starten (falsche Eingabe, Datei nicht lesbar, ein Befehl statt einer Abfrage, kein Passwort).

## Exporte

| Bereich | Exporte |
| --- | --- |
| Ablauf | `runCli(argv, io, { edition, envelopeFormat? })`, `EXIT` |
| Port | `CliIo` (Dateien, Ordner, Passwortzeile, zwei Ausgaben), `nodeIo(stdin?)` |
| Hilfen | `toCsv`, `CLI_MESSAGES`, `say` |

## Regeln, die du kennen musst

1. **Die Datei bleibt, wie sie ist.** Die Kommandozeile öffnet sie nur zum Lesen. Eine Ausgabe, deren Pfad die gelesene Datei wäre, wird vor dem ersten Schreiben abgewiesen (Exit 2), auch wenn sie über einen Link, einen Link auf den Ordner oder einen Link auf die Sicherung dorthin führt (Vergleich der `realpath`). Ein Test mit echten Dateien prüft die Datei Byte für Byte nach jedem Befehl.
2. **Der Export ersetzt nie eine Datei.** Jede Ausgabe wird mit `wx` angelegt (nur neu, ein Link wird nie verfolgt); gibt es den Pfad schon, auch als Link, bricht der Export vor dem ersten Schreiben ab: «gibt es schon», Exit 2. Wähle einen leeren Ordner.
3. **Nur Abfragen.** Ein Befehl wird abgewiesen, bevor die Datei gelesen wird (Exit 2); dazu lässt der Transport, den der Client bekommt, nur `kind: 'query'` durch. Die Abfrage läuft auf einer Kopie im Arbeitsspeicher.
4. **Das Passwort kommt nur aus der Standardeingabe** (eine Zeile). Jede Option, die ein Passwort trägt (`--password`, `--passwort`, `--pw`, `--key`, `--secret`), ist ein Fehler; Umgebungsvariablen und `process.argv` liest das Paket nicht (ein Test prüft den Quelltext).
5. **Kein Netz, nur eine Liste von Node-Modulen:** erlaubt sind `fs`, `fs/promises`, `path`, `crypto`, `readline`, `stream`, `url`, `process` (mit und ohne `node:`); jedes andere Modul von Node ist zu (auch `module`, `vm`, `inspector`, `worker_threads`, `os`). Zu sind ausserdem `fetch`, `WebSocket`, `EventSource` und das globale Objekt (`globalThis`, `global`, `self`). Lint-Schicht und Test des Quelltexts, der auch `bin/onestrand.mjs` liest.
6. **Die Ausgabe muss das Kit stellen:** Format, Version und Tabellen kommen aus der zusammengesetzten Ausgabe; eine Sicherung einer anderen Ausgabe oder neueren Version wird abgewiesen (Exit 1).
7. **Heikle Tabellen:** Der Export schreibt, was die Person selbst gesichert hat, und nennt auf der Fehlerausgabe, welche Tabellen heikel sind.
8. **Texte** stehen im Katalog `CLI_MESSAGES` (de-CH, «du»). Ausnahme: Die eine Aufruf-Zeile von `bin/onestrand.mjs` (fehlendes `--edition`) ist Englisch und für Entwickler:innen, die das Bündel verdrahten; ein Test hält den Starter frei von deutschem Text.
9. **Ein Passwort wird nie wiederholt.** Ein unerwartetes Argument wird nur mit seiner Stelle genannt («an Stelle 4»), nie mit seinem Wortlaut, denn es könnte ein Passwort sein. Ist die Standardeingabe ein Terminal, steht vor dem Lesen eine Aufforderung auf der Fehlerausgabe; bei einer Pipe nicht.
10. **CSV und Formeln.** In CSV bekommt ein Text, der mit `=`, `+`, `-`, `@`, Tabulator oder Wagenrücklauf beginnt, ein Hochkomma davor, damit eine Tabellenkalkulation ihn nicht rechnet. Zahlen bleiben Zahlen (`-5` bleibt `-5`). JSON bleibt, wie es ist. Wer die Rohwerte braucht, nimmt JSON. Rest der Schuld: TD-178.

Schulden: TD-175 bis TD-181.
