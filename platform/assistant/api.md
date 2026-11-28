# @onestrand/assistant (P-15)

Die Vorbereitung für einen Assistenten: Werkzeuge aus der Schnittstelle, gefiltert nach Recht und Heikelkeit, die Code-Schnittstelle als Text, Vorschläge, die eine Person bestätigt, und der Port für das Modell. Reines TypeScript ohne Browser und ohne Node, ohne Netz; baut auf `@onestrand/contract`, `@onestrand/access`, `@onestrand/storage` und `@onestrand/client`. **Einen Dienst hinter dem Port gibt es nicht** (Entscheid S-24).

```ts
import { createToolbox, createProposalDesk, ask, createFixedModel } from '@onestrand/assistant';
```

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Werkzeuge | `createToolbox`, `Toolbox`, `AssistantSetup`, `ToolDefinition`, `OfferedTool`, `WithheldTool`, `WithheldReason`, `ModelTool`, `ConfirmationKind`, `toolName`, `setupProblems`, `AssistantError`, `EXPLICIT_SENTENCE` | eine Definition je Operation; `offeredTo(person)`, `forModel(tools)`, `operationOf(name)`, `redact(operation, wert)` |
| Heikelkeit | `ExposurePolicy`, `ExposedTable`, `exposureOf`, `exposureProblems`, `ExposureWithheld`, `FeatureExposure` | was ein Modell sehen darf |
| Code-Schnittstelle | `describeCodeInterface`, `typeText` | die angebotenen Werkzeuge als TypeScript-Text |
| Vorschlag | `createProposalDesk`, `ProposalDesk`, `DeskOptions`, `Proposal`, `ProposalStep`, `DraftStep`, `ProposalStatus`, `ConfirmResult`, `ProposalError`, `ProposalErrorCode` | wartende Befehle, bestätigen, ablehnen |
| Modell | `AssistantModel`, `ModelRequest`, `ModelAnswer`, `createFixedModel`, `FixedModel`, `FixedAnswer`, `ask`, `AskOptions`, `AssistantReply` | der Port und seine Umsetzung für Tests |

## Regeln, die du kennen musst

1. **Eine Definition je Operation:** `toolbox.definitions` hat genau einen Eintrag je Operation des Vertrags. Der Name ist der Operationsname mit `_` statt `.` (`facility_keys_issue`). Eine Definition ist angeboten (`OfferedTool`: Beschreibung = `summary`, JSON Schema der Eingabe **ohne** `businessId` und `commandId`, Schema der Ausgabe, `access`, `confirmation`) oder zurückgehalten (`WithheldTool` mit Grund, ohne Schemas).
2. **Je Person:** `offeredTo({ profile, features })` nimmt nur, was `decideAccess` erlaubt (Funktion eingeschaltet, Stufe, heikle Rechte). Die Inhaber:in bekommt, was die Daten erlauben, nicht mehr.
3. **Heikelkeit** (`ExposurePolicy { tables, allowInternal? }`): Eine heikle Tabelle sperrt alle Operationen ihrer Funktion (`sensitive_table`). Eine interne Tabelle sperrt sie, ausser `allowInternal` nennt sie (`internal_table`); `table.field` gibt nur ein Feld frei. Ein heikles Feld (und ein internes ohne Freigabe) fehlt in jedem Schema, in jedem Ergebnis von `redact` und in der Code-Schnittstelle. Eine Operation, deren Eingabe ein solches Feld verlangt, hat kein Werkzeug (`required_input_hidden`). Heikles lässt sich nicht freigeben (`AssistantError`). Operationen nennen ihre Tabellen nicht: Die Verbindung ist die Funktion (Schuld TD-170).
4. **Ans Modell geht nur** `ModelRequest { text, tools }` mit `ModelTool { name, description, inputSchema }`: kein Recht, keine Ausgabe, kein Betrieb.
5. **Code-Schnittstelle:** `describeCodeInterface(offeredTo(person))` gibt den Text `declare const api: { … }`. Ein Befehl ist `(input): void` und nimmt nur einen Schritt in den Vorschlag auf; eine Abfrage gibt `Promise<Ergebnis>`. Der Test prüft den Text mit dem TypeScript-Übersetzer gegen `Client<typeof vertrag>`. **Ausgeführt wird kein Code** (Schuld TD-172).
6. **Vorschlag:** `desk.propose(entwurf, hinweis?)` prüft jeden Schritt (Werkzeug angeboten, ein Befehl, nur Felder, die das Modell kennt, Eingabe passt zum Vertrag) und schreibt nichts. Die `commandId` je Schritt steht ab hier fest. `desk.confirm(id, stepIds?)` führt die Schritte der Reihe nach über `invoke` aus (der `Invoker` des Clients über die vom Wächter geschützten Use Cases: dieselben Rechte und Ereignisse wie in der Oberfläche); ein bestätigter Schritt läuft nie ein zweites Mal. Scheitert ein Schritt, kommt er mit dem Fehler im Ergebnis (`failed`), die davor bleiben getan, und nochmals bestätigen versucht den Rest. `desk.reject(id)` ändert keine Daten.
7. **Ausdrückliche Bestätigung:** `AssistantSetup.explicitConfirmation` nennt die Befehle, nach denen etwas gesperrt ist oder Dritte etwas erhalten (Schuld TD-171). Ihr Schritt wird allein bestätigt: `confirm` mit mehr als einem offenen Schritt wirft `explicit_alone`, ausserhalb der Reihenfolge `out_of_order`. `desk.nextTap(id)` nennt, was ein Tipp bestätigt: die Reihe gewöhnlicher Schritte oder den einen ausdrücklichen.
8. **Modell:** `AssistantModel.answer` gibt einen Vorschlag (`kind: 'proposal'`) oder eine Rückfrage. `createFixedModel(regeln, rückfall?)` antwortet nach Regeln und führt Buch über jede Anfrage; es ist die einzige Umsetzung. `ask(optionen, text)` macht eine Runde bis zum wartenden Vorschlag.
9. **Vorschläge liegen im Arbeitsspeicher** (Schuld TD-173).
