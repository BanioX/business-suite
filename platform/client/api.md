# @onestrand/client (P-14)

Der typisierte Client der Schnittstelle: ein Aufruf je Operation, die Typen kommen aus dem Vertrag. Reines TypeScript ohne Browser und ohne Node; baut auf `@onestrand/contract`. Der Transport ist ein Port; hier gibt es nur «im Prozess» gegen die Use Cases einer Ausgabe.

```ts
import { createClient, inProcessTransport } from '@onestrand/client';
```

## Was das Paket exportiert

| Bereich | Exporte | Wozu |
| --- | --- | --- |
| Client | `createClient`, `Client`, `ClientCall`, `CallInput`, `CallOptions`, `BaseField`, `ClientOptions` | `client.customers.create(input, { commandId? })`, verschachtelt nach den Teilen des Namens |
| Aufruf nach Name | `createInvoker`, `Invoker` | derselbe Weg mit dem Namen als Text, für Code, der den Vertrag nicht als Typ kennt (der Assistent) |
| Transport | `Transport`, `OperationRequest`, `inProcessTransport`, `UseCaseMap` | der Port, und seine eine Umsetzung: die Use Cases desselben Prozesses |

## Regeln, die du kennen musst

1. **Gebunden an einen Betrieb:** `createClient(vertrag, transport, { businessId, ids? })`. Der Aufrufer gibt `businessId` und `commandId` nie in der Eingabe mit (`invalid`); der Client setzt sie. Gesendet wird, was das Schema angenommen hat: ein Schlüssel, den das Schema nicht kennt, geht nicht hinaus. Der `Invoker` trägt seinen `businessId` (`invoke.businessId`). Ein Befehl nimmt die `commandId` aus `options.commandId` oder aus `ids.next()`; fehlt beides, ist das ein `TypeError`. Dieselbe `commandId` zweimal ergibt das gespeicherte Ergebnis (Regel 6 des Vertrags).
2. **Eine Operation, die es nicht gibt, lässt sich nicht aufrufen:** nicht im Typ (die Eigenschaft fehlt) und nicht zur Laufzeit (die Eigenschaft fehlt; `createInvoker` wirft `CommandError('not_found')`). Der Client ist eingefroren.
3. **Prüfung auf beiden Seiten:** Die Eingabe wird vor dem Senden gegen das Schema der Operation geprüft (`CommandError('invalid')`, nichts wird gesendet), das Ergebnis danach gegen das Ausgabe-Schema.
4. **Die Rechte** prüft nicht der Client, sondern die Hülle `guardUseCases` aus `@onestrand/access` um die Use Cases, die der Transport aufruft. Wer `inProcessTransport` ungeschützte Use Cases gibt, hebt die Rechte auf.
5. **Namen:** `a.b` und `a.b.c` zugleich geben keinen Client (Aufruf und Namensraum in einem): `TypeError` beim Bauen. Der Schlüssel im Vertrag muss der Name der Operation sein.
6. **Transport:** `send({ operation, kind, input })` gibt das rohe Ergebnis. Ein Transport über ein Netz wäre eine zweite Umsetzung (Stufe 2, Schuld TD-174).
