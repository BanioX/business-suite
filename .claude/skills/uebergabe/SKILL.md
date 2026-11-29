---
name: uebergabe
description: Write a hand-over note so a fresh agent or session can continue the work. Use when a run gets long, when a usage limit is near, or when the user asks to hand the task over.
Herkunft: Idee angelehnt an eine öffentliche Skill-Sammlung (MIT), eigener Text.
---

# Übergabe

Du schreibst eine kurze Notiz, mit der ein neuer Agent ohne deinen Verlauf weiterarbeiten kann. Sie ist ein Zeiger, keine Kopie: Was schon in einem Auftrag, einem ADR, einer Schuld oder einem Commit steht, nennst du mit Pfad oder Hash und wiederholst es nicht.

## Warum früh

Ein Agent schickt bei jedem Schritt seinen ganzen Verlauf mit; ein langer Lauf kostet etwa das Quadrat seiner Schritte (Lernbuch L-S96). Zwei Agenten von W0-03 brachen am Nutzungslimit ab, bevor sie eine Datei geschrieben hatten. Darum: Stufen auf 40 bis 60 Schritte schneiden, früh schreiben, Zwischenstände committen (nur wenn der Auftrag es erlaubt), dann übergeben, bevor das Limit da ist.

## Wann

- Du bist bei etwa 40 bis 60 Schritten und der Auftrag ist nicht fertig.
- Das Nutzungslimit ist nah, oder ein Werkzeug meldet es.
- Alban oder der Kopf sagt «übergib».

## Wohin

In den Scratchpad der Sitzung (Ordner `scratchpad/`, den dir die Umgebung nennt), Dateiname `uebergabe-<auftrag>-<datum>.md`. **Nie ins Repo**: Eine Übergabe ist Arbeitsmaterial, keine Doku. Was dauerhaft gilt (Schulden, Lektionen, Stand), gehört in `docs/schulden.md`, `docs/lernbuch.md` und den Abschnitt «Stand» des Auftrags.

## Inhalt (in dieser Reihenfolge, je wenige Zeilen)

1. **Auftrag und Ziel des nächsten Laufs:** Nummer aus `docs/auftraege/`, ein Satz, was jetzt dran ist.
2. **Erledigt:** je Punkt ein Commit-Hash oder ein Pfad; geprüft womit (`exit=` und `ALL=` der Zeilen, nicht die ganze Ausgabe).
3. **Offen:** was fehlt, in der Reihenfolge der Schritte des Auftrags; was halb fertig im Arbeitsverzeichnis liegt (Pfade).
4. **Nächster Schritt:** genau einer, mit Dateinamen statt Ordner.
5. **Lesen:** die wenigen Dateien, die der nächste Agent zuerst öffnet (`CLAUDE.md`, Auftrag, `api.md` des Pakets, ADR, Schuld mit Kennung).
6. **Prüfen:** die Befehle, die jetzt gelten (`pnpm exec vitest run --project <ordner>`, `pnpm --filter @onestrand/<paket> typecheck`, `pnpm guards`).
7. **Fallen und Entscheide:** was du entschieden hast und warum in einem Satz, was du verworfen hast, was auf Alban wartet (Nummer in `docs/entscheide.md`).
8. **Nützliche Skills:** welche Skills in `.claude/skills/` der nächste Lauf aufrufen soll.

## Tabu

- Keine Geheimnisse, Schlüssel, Zugangsdaten, keine echten Namen oder Betriebsdaten.
- Keine Wiederholung von Plänen, Berichten oder Diffs: Pfad nennen.
- Kein Schönreden: Was rot ist, steht als rot da, mit der Zeile `exit=`.
- Keine Preise, kein Geschäftsmodell, keine fremden Produkte (das Repo ist öffentlich, auch der Scratchpad-Text kann in Berichte wandern).

## Zum Schluss

Sag dem Kopf in einem Satz, wo die Notiz liegt, und nenne die Pfade, die du noch nicht abgeschlossen hast, damit kein zweiter Agent dieselben Dateien anfasst.
