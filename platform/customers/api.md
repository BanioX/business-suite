# @onestrand/customers (P-22)

Die Kundschaft eines Betriebs: Privatpersonen, Firmen, Verwaltungen und öffentliche Stellen, mit Kontakten, Notizen und einem nächsten Schritt mit Datum (S-29, Punkt 2). Reines TypeScript ohne Browser; baut auf `@onestrand/core`, `@onestrand/contract`, `@onestrand/storage`, `@onestrand/features` und `@onestrand/access`.

**Stand: Vertrag «alpha»** (Auftrag W1-00). Hier stehen Namen, Schemas, Tabellen, Operationen mit Recht und Ereignisse. Die Use Cases, das Einlesen einer CSV-Datei und die Seiten folgen mit W1-02; die Ausgabe «Onestrand CRM» ([A-01](../../docs/auftraege/a-01-onestrand-crm.md)) und die Branchen bauen schon jetzt dagegen. Bis «beta» kann sich der Vertrag noch ändern; Namen von Tabellen, Operationen und Ereignissen stehen im Namensregister und bleiben.

```ts
import { customersContract, customersTables, customersFeatureEntries } from '@onestrand/customers';
```

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Register | `CUSTOMERS_FEATURE`, `CUSTOMERS_MODULE`, `customersFeatureEntries` | die Funktion `customers` im Modul `customers`, ausschaltbar; kein eigenes heikles Recht |
| Modell | `CustomerSchema`, `CustomerDraftSchema`, `ContactSchema`, `ContactDraftSchema`, `NoteSchema`, `NextStepSchema`, `PostalAddressSchema`, `CUSTOMER_KINDS`, `DOCUMENT_LANGUAGES`, `NOTE_KINDS` mit ihren Typen | was eine Zeile ist und was eine Person eingibt |
| Tabellen | `customersTable` (`customers`), `contactsTable` (`customer_contacts`), `notesTable` (`customer_notes`), `customersTables` | Anmeldung beim Speicher |
| Vertrag | `customersContract`, `CUSTOMERS_EVENT_TYPES`, `CUSTOMERS_ERROR_CODES`, `ImportRowSchema`, `DueStepSchema`, `IMPORT_MAX_ROWS` | Operationen, Ereignisse, Fehler |

## Regeln, die du kennen musst

1. **Arten:** `private`, `company`, `management` (Verwaltung, bestellt für die Eigentümer), `public` (Gemeinde, Schule, Kanton). `name` ist der Firmenname oder bei einer Privatperson der Nachname; `givenName` gibt es nur bei `private`, das Schema weist ihn sonst ab.
2. **Sprache der Dokumente** (`documentLanguage`: `de`, `fr`, `it`, `en`) steht ab dem ersten Tag in jeder Zeile. Welche Sprachen Texte bekommen, ist offen ([S-07](../../docs/entscheide.md)).
3. **Nächster Schritt:** höchstens einer je Kundschaft, mit Titel und Kalendertag (`YYYY-MM-DD`, Europe/Zurich), nie mit Uhrzeit. `customers.setNextStep` setzt oder löscht ihn (`null`); was vorher stand, bleibt im Ereignis `customer.next_step_set`. `customers.dueSteps` liefert, was bis zu einem Tag fällig ist, für die Karte in «Heute».
4. **Notizen werden nur angefügt** (`customer_notes`, Abgleich `ledger`): Eine Notiz ändert sich nie; eine Korrektur ist eine neue Notiz. `at` ist der Zeitpunkt des Gesprächs oder Besuchs, nicht der des Schreibens.
5. **Verlauf aus den Ereignissen:** Was mit einer Kundschaft geschah (angelegt, Notiz, später Offerte, Rapport, Rechnung, Zahlung), liest die Oberfläche aus den Ereignissen der Pakete; nichts wird doppelt erfasst.
6. **Archivieren statt löschen:** `customers.archive` nimmt eine Kundschaft aus den Listen; Zeile, Kontakte, Notizen und Verlauf bleiben. Eine archivierte Kundschaft lässt sich erst nach `customers.reactivate` ändern (Fehler `customers.archived`).
7. **Kontakte:** Höchstens einer ist `primary` (Fehler `customers.second_primary`). Entfernen ist weich (`deletedAt`), damit der Verlauf seine Kennung behält.
8. **Einlesen:** `customers.import` nimmt geprüfte Zeilen (`ImportRowSchema`: Kundschaft, Kontakte, Texte für Notizen, nächster Schritt), höchstens `IMPORT_MAX_ROWS` (2000) je Befehl, alle oder keine in einer Transaktion. Die Datei liest der Use Case (W1-02) nach der Vorlage in A-01; der Vertrag nimmt keine Bytes ([contract](../contract/api.md), Regel 12).
9. **Rechte:** Lesen braucht `view`; Kundschaft, Kontakte, Notizen und nächsten Schritt schreiben braucht `operate`, weil Mitarbeitende nach einem Besuch eine Notiz schreiben; Archivieren, Zurückholen und Einlesen brauchen `manage`.
10. **Heikelkeit:** Alle drei Tabellen sind `internal`: Die Leute des Betriebs sehen sie, Dritte nicht. Zugangshinweise und Codes gehören nicht hierher, sondern als heikle Daten zu den Objekten (P-23).
11. **Keine Anbindung:** Neue Kundschaft entsteht von Hand, aus einem Kontakt, den die Person auf dem Handy selbst wählt, oder aus einer Datei. Kein Zugriff auf fremde Adressbücher oder Dienste (CLAUDE.md, harte Regeln).

## Steckplätze für später

- **Objekte** (P-23) verweisen mit `customerId` auf eine Kundschaft, Aufträge (P-25) ebenso; die Kundschaft kennt sie nicht.
- **Nummern der Kundschaft** vergibt die App erst mit den Rechnungen (Welle 2, ein Schreiber je Nummernkreis, ADR-0005 Punkt 4); bis dahin tippt der Betrieb seine eigene Nummer in `reference`.
- **Kontakt aus dem Handy wählen** kommt als Port über `@onestrand/web-device` mit W1-02.
