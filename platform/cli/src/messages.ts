/**
 * The texts of the command line, de-CH, spoken to one person with «du». Placeholders are written
 * `{name}`; `say` fills them. No text of the CLI stands anywhere else.
 */
export const CLI_MESSAGES = {
  help: [
    'Onestrand: Sicherungsdateien lesen, prüfen und ausgeben.',
    '',
    'Aufruf:',
    '  onestrand backup check <datei>                          prüft eine Sicherung',
    '  onestrand backup query <datei> [<abfrage>] [--input <json>] [--as <personenkennung>]',
    '                                                          beantwortet eine Abfrage (ohne Namen: die Liste)',
    '  onestrand backup export <datei> --csv|--json [--table <name>] [--out <ordner>]',
    '                                                          gibt die Tabellen als CSV oder JSON aus',
    '  onestrand --help                                        zeigt diese Hilfe',
    '',
    'Die Datei bleibt, wie sie ist: Die Kommandozeile schreibt nie hinein, spricht nie mit dem Netz und',
    'führt nie einen Befehl aus. Ist die Sicherung mit einem Passwort geschützt, liest sie das Passwort',
    'aus der Standardeingabe (eine Zeile), nie aus einem Argument und nie aus einer Umgebungsvariable.',
    '',
    'Exit-Code: 0 in Ordnung, 1 etwas gefunden, 2 konnte nicht starten.',
    '',
    'Den Bau steuern pnpm-Skripte im Repo, nicht diese Kommandozeile:',
    '  pnpm industry:new <id>        neue Branche nach dem Muster anlegen',
    '  pnpm check:industry <id>      alles prüfen, was eine Branche vor dem Landen besteht',
    '  pnpm check                    die ganze Prüfung',
  ].join('\n'),
  unknownCommand: 'Unbekannter Befehl «{name}». Mit --help siehst du, was es gibt.',
  missingFile: 'Es fehlt die Sicherungsdatei. Aufruf: onestrand backup {command} <datei>',
  unknownOption: 'Unbekannte Option «{name}» für «{command}».',
  optionNeedsValue: 'Die Option {name} braucht einen Wert.',
  passwordNotAsArgument:
    'Das Passwort gehört nicht in ein Argument. Gib es in der Standardeingabe mit (eine Zeile).',
  unexpectedArgument: 'Unerwartetes Argument an Stelle {position}.',
  passwordPrompt: 'Passwort der Sicherung (eine Zeile):',
  exportNeedsFormat: 'Wähle das Format: --csv oder --json.',
  exportCsvNeedsTarget:
    'CSV gibt es je Tabelle: Nenne mit --table eine Tabelle oder mit --out einen Ordner.',
  exportBothFormats: 'Wähle entweder --csv oder --json, nicht beides.',
  exportWouldOverwrite:
    'Abgebrochen: «{path}» ist die Sicherungsdatei selbst. Die Kommandozeile schreibt nie hinein; wähle einen anderen Ordner.',
  outputExists:
    'Abgebrochen: «{path}» gibt es schon. Die Kommandozeile ersetzt nie eine Datei; wähle einen leeren Ordner.',
  unknownTable: 'Die Sicherung hat keine Tabelle «{name}». Es gibt: {names}.',
  commandRefused:
    '«{name}» ist ein Befehl. Die Kommandozeile beantwortet nur Abfragen und ändert nichts.',
  unknownOperation: 'Die Schnittstelle kennt keine Operation «{name}».',
  queryList: 'Abfragen, die du stellen kannst:',
  inputNotJson: 'Die Eingabe ist kein gültiges JSON.',
  inputNotObject: 'Die Eingabe muss ein JSON-Objekt sein.',
  unknownPerson: 'In der Sicherung gibt es keine aktive Person «{id}».',
  noOwner:
    'In der Sicherung gibt es keine aktive Inhaber:in. Nenne mit --as die Person, mit deren Recht die Abfrage läuft.',
  cannotRead: 'Die Datei «{path}» lässt sich nicht lesen: {reason}',
  cannotWrite: 'In «{path}» lässt sich nicht schreiben: {reason}',
  notJson: 'Die Datei ist keine Sicherung: Sie enthält kein gültiges JSON.',
  envelopeDamaged: 'Die Datei sagt, sie sei verschlüsselt, ist aber beschädigt.',
  passwordMissing:
    'Die Sicherung ist mit einem Passwort geschützt. Gib das Passwort in der Standardeingabe mit (eine Zeile).',
  wrongPassword: 'Das Passwort stimmt nicht, oder die Datei wurde verändert.',
  checkOk: 'In Ordnung: Die Sicherung lässt sich zurückholen.',
  checkFailed: 'Nicht in Ordnung: Die Sicherung liesse sich nicht zurückholen.',
  previewBusiness: 'Betrieb: {name} ({id})',
  previewFormat: 'Format: {format}, Version {version}',
  previewWritten: 'Geschrieben: {at}',
  previewRows: 'Zeilen: {rows} in {tables} Tabellen, Dateien: {files}',
  previewTableCount: '  {table}: {count}',
  problemLine: 'Befund {kind}{where}',
  queryFailed: 'Die Abfrage {name} scheitert mit {code}: {message}',
  exported: 'Geschrieben: {path}',
  sensitiveNote:
    'Achtung: Die Ausgabe enthält heikle Tabellen ({names}). Bewahre sie so sorgfältig auf wie die Sicherung.',
} as const;

export type CliMessageKey = keyof typeof CLI_MESSAGES;

/** The text for a key with its placeholders filled in. */
export function say(
  key: CliMessageKey,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return CLI_MESSAGES[key].replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name];
    return value === undefined ? whole : String(value);
  });
}
