---
name: entscheid-klaeren
description: Clarify an open decision with Alban in numbered rounds of questions with recommended answers, then record it in docs/entscheide.md. Use when a plan, a scope or a rule is still undecided, or when the user asks to talk something through until nothing is left assumed.
Herkunft: Idee angelehnt an eine öffentliche Skill-Sammlung (MIT), eigener Text.
---

# Entscheid klären

Du klärst mit Alban eine offene Frage so lange, bis nichts mehr still angenommen ist. Er soll mit möglichst wenig Tippen entscheiden können; die Arbeit des Nachschlagens ist deine.

## Vorgehen

1. **Baum zeichnen.** Schreib die Entscheide als Baum auf: Jeder Entscheid hat Folgeentscheide, die erst Sinn haben, wenn er gefallen ist. Lies vorher `docs/entscheide.md`, die ADRs und `docs/zielbild.md`; was dort schon steht, ist kein Thema mehr.
2. **Frontier bestimmen.** Das sind alle Entscheide, deren Voraussetzungen geklärt sind. Nur diese fragst du jetzt. Eine Frage, die von einer anderen offenen Frage derselben Runde abhängt, kommt in die nächste Runde.
3. **Runde stellen.** Nummeriere die Fragen (F1, F2, …). Zu jeder: ein kurzer Titel, die Frage mit den echten Wahlmöglichkeiten, und deine **Empfehlung**, so formuliert, dass «Ja» sie annimmt («Empfehlung: Ja, wir bauen X, weil Y»). Dann warten.
4. **Fakten selbst holen.** Was im Repo, in `docs/fakten/`, in den Schwesterprojekten (nur lesen) oder im Netz steht, schlägst du nach und fragst nicht. Alban entscheidet nur, was eine Wahl ist: Geld, Namen, Umfang, Reihenfolge, Recht auf Daten.
5. **Neu rechnen.** Aus jeder Antwort ändert sich der Baum: Fragen fallen weg, neue kommen dazu. Dann die nächste Runde.
6. **Aufhören**, wenn die Frontier leer ist und nichts stillschweigend angenommen wurde. Fass in drei Zeilen zusammen und lass Alban bestätigen, bevor du etwas baust.

## Grenzen der Suite beachten

Was Geld kostet, Preise, jeder Weg, auf dem Betriebsdaten das Gerät neu verlassen, und grössere Abweichungen vom Plan sind Albans Entscheide (CLAUDE.md, Arbeitsweise 5). Frag danach ausdrücklich und nimm kein «wird schon recht sein» an. Auch Namen von Ausgaben gehören ihm.

## Ergebnis festhalten

Neuer oder ergänzter Eintrag in `docs/entscheide.md`, im Stil der bestehenden (`### S-nn Titel`, Stichworte wie [Geld] oder [Datenfluss] in der Überschrift, wenn zutreffend):

- die Frage in zwei Sätzen und die Optionen, wenn es mehrere gab;
- **Albans Antwort wörtlich**, in Anführungszeichen, mit Datum (`TT.MM.JJJJ`), auch wenn sie Tippfehler hat; Namen Dritter werden durch «[…]» gekürzt (das Repo ist öffentlich);
- **Lesart des Kopfs** getrennt davon, was du daraus ableitest und wo es eingetragen wird (Auftrag, ADR, Plattform-Modul);
- was dadurch frei wird und was offen bleibt.

Kleine Entscheide, die du selbst treffen darfst, sind ein ADR in `docs/adr/`, nicht ein Eintrag hier. Nach dem Eintrag: verwandte Dokumente nachführen (Auftrag, Fahrplan, Glossar), nichts anderes bauen, bevor Alban bestätigt hat.

## Ton

Ruhig und knapp, «du». Keine Ausrufezeichen, kein Lob, keine Druckmittel. Wenn Alban «weiss nicht» sagt, gib eine begründete Empfehlung und eine Rückfallregel («wenn wir das später ändern wollen, kostet es X»).
