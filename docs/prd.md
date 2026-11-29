# Product Requirements Document (PRD)

Onestrand Business Suite. Stand 29.11.2026. Product Owner: Alban Hyseni.

Dieses Dokument sagt neuen Leser:innen (Personen, Agenten, künftigen Partnern) an einer Stelle, was die Suite ist, für wen sie gebaut wird, was sie leisten muss und woran wir erkennen, dass sie wirkt. Es wiederholt die Einzeldokumente nicht, sondern verweist auf sie (Abschnitt 12). Jede Aussage über Entschiedenes nennt die S-Nummer in [`entscheide.md`](entscheide.md) oder das ADR; jede Aussage über Gebautes nennt den Auftrag in [`auftraege/`](auftraege/README.md). Preise, Geschäftsmodell und Strategie stehen nicht hier, weil das Repo öffentlich ist (`CLAUDE.md`, Arbeitsweise 6).

## 1. Kurz

1. Die Onestrand Business Suite ist eine Plattform, aus der installierbare Apps (Ausgaben) für Schweizer Kleinbetriebe entstehen, jede für eine Gruppe von Branchen ([S-01](entscheide.md)).
2. Sie richtet sich an Betriebe mit 1 bis 20 Personen, die bei der Digitalisierung zurückliegen: Reinigung, Hauswartung, Maler, Dach, Umzug, Haustechnik, Garten, Coiffeur, Fitness, kleine Hotels, Gastronomie und weitere ([Zielbild](zielbild.md)).
3. Sie entsteht jetzt, weil Offerte, Stunden, Rapport und Rechnung dort noch auf Papier, am Telefon und im Kopf liegen und das Geld darum zu spät hereinkommt, und weil sich Fachwissen und Bau heute so teilen lassen, dass eine Branche in Tagen statt Monaten andockt ([Zielbild](zielbild.md), Anspruch 2).
4. Im Prinzip anders ist die Bauart: **local-first** (die Daten liegen auf dem Gerät des Betriebs), **kein Konto, kein Server in Stufe 1**, keine Analytics, und **alles auf dem Handy bedienbar**, auch das Büro ([S-29](entscheide.md)).
5. Die Suite nimmt Arbeit ab statt Funktionen zu häufen: Sie ist das Vorsystem, das aus Einsatz, Rapport und Beleg Rechnung, Buchungssatz und Monatspaket für die Treuhand macht, und sie bleibt auch ohne Netz benutzbar.

## 2. Problem

Aus Sicht eines Betriebs mit 1 bis 20 Personen, in dem die Chefin oder der Chef selbst mitarbeitet ([Zielbild](zielbild.md), «Für wen»):

- **Papier, Telefon und Gedächtnis sind das System.** Offerten entstehen abends am Küchentisch, Rapporte liegen im Lieferwagen, Stunden stehen auf Zetteln oder in Gruppenchats, Schlüssel und Termine im Kopf.
- **Geld geht verloren.** Regiearbeiten werden vergessen, Rechnungen gehen Wochen nach der Arbeit hinaus, offene Posten sind nicht sichtbar, Mahnungen unterbleiben, weil sie lästig sind. Am Monatsende wird zusammengesucht, was die Treuhand braucht.
- **Pflichten laufen nebenher mit.** Arbeitszeit, Aufbewahrung, Sicherheit und Hygiene sind Pflicht, aber niemand hat Zeit, sie sauber zu führen.
- **Das Team spricht mehrere Sprachen,** die Büro-Software spricht eine und setzt Büroleute voraus ([S-07](entscheide.md)).
- **Angst vor komplizierter Software.** Software gilt als teuer, auf Deutsch für Büroleute geschrieben und abhängig von einem Konto im Netz. Wer einmal gescheitert ist, probiert es nicht noch einmal.
- **Die Arbeit findet ohne Netz statt:** im Keller, im Estrich, auf dem Dach, mit Handschuhen, im Sonnenlicht, mit einer Hand ([Zielbild](zielbild.md), Prüfstein 5).

Ziel Albans, 24.11.2026: «Für den kleinen Mann Betrieb digital stemmbar, weil es Onestrand gibt.»

## 3. Lösung

Aus Sicht des Betriebs:

- **Eine installierbare App je Ausgabe.** Der Betrieb installiert eine App auf iPhone, iPad oder im Web, richtet sie in fünf Minuten ein und wählt seine Branchen und Funktionen; ein gemischter Betrieb (Hauswartung mit Reinigung und Garten) lebt in einer App ([S-01](entscheide.md), [ADR-0002](adr/0002-plattform-branchen-ausgaben.md)). Gebaut wird zuerst «Vor Ort» (W0-03).
- **Fünf Punkte unten, Einstellungen oben rechts** ([S-26](entscheide.md)): im Büro Heute, Aufträge, Erfassen, Kundschaft, Mehr; für Mitarbeitende Heute, Einsätze, Erfassen, Stunden, Ich. Die Mitte «＋ Erfassen» ist der Weg zu Foto, Rapport, Zeit und später Sagen. «Heute» zeigt, was zu tun ist, mit höchstens fünf Zahlen.
- **Alles am Handy** ([S-29](entscheide.md)): Offerte, Rechnung, Monatsabschluss, Ferienplan, Lohn-Vorbereitung und Sicherung gehen ganz auf dem iPhone. Kundschaft ist ein kleines CRM mit Verlauf, der aus dem entsteht, was ohnehin geschieht.
- **Sagen statt klicken** ([S-24](entscheide.md)), als spätere Schicht: Die Person sagt, tippt oder fotografiert, was war; ein Assistent schlägt Befehle vor, ein Tipp bestätigt. Die App bleibt ohne Assistent voll bedienbar. Vorbereitet ist das ohne Netz und ohne Kosten (W0-04); ein Dienst folgt erst auf Albans Entscheid.
- **Dateien statt Anbindungen:** Bankdateien (camt), Zahlungsdateien (pain.001), Belege als Foto mit Texterkennung auf dem Gerät und Monatspakete als ZIP. Die Person lädt und gibt selbst weiter; die Suite verbindet sich nie mit Banken, Buchhaltungen oder Plattformen ([S-08](entscheide.md), [S-30](entscheide.md)).
- **Buchhaltung in Stufen** ([S-30](entscheide.md)): (a) Buchungssätze mit Soll und Haben aus Rechnung, Zahlung, Kasse und Beleg, dazu Debitoren, Kreditoren und Export; (b) Hauptbuch, Kontenblätter, Erfolgsrechnung, Bilanz und MWST-Vorbereitung; (c) Abschluss als Vorbereitung. Alles auch als Datensatz und Export; die Verantwortung bleibt beim Betrieb und seiner Treuhand.
- **Papier bleibt möglich:** Jede Sache hat ihr Papier als PDF, und Papier kommt als Foto zurück.
- **Die Daten gehören dem Betrieb:** eine Datei, die der Betrieb lesen, mitnehmen und löschen kann; Sicherung mit Erinnerung.

## 4. Zielgruppen und Rollen

### Rollen in einem Betrieb

| Rolle | Wer | Was sie braucht |
| --- | --- | --- |
| **Inhaber:in im Büro** | Chefin oder Chef, oft mit Partner:in oder Halbtagskraft; das Büro ist ein Handy oder ein Laptop am Küchentisch | planen, offerieren, verrechnen, Geld einholen, Stunden prüfen, Monat abschliessen, sichern |
| **Mitarbeitende im Feld** | Angestellte und Aushilfen, oft mehrsprachig, mit eigenem Handy | wissen, wohin, stempeln, Foto und Rapport, Checkliste, eigene Stunden und Ferien; sehen nie Löhne, Margen oder Kasse ([S-28](entscheide.md)) |
| **Treuhand** | externe Fachperson | **Empfängerin des Monatspakets, keine Nutzerin der App.** Sie bekommt Dateien (PDF, CSV, ZIP) und Buchungssätze und arbeitet in ihren eigenen Werkzeugen ([S-30](entscheide.md), [S-21](entscheide.md)) |
| **Kundschaft** | Privatperson, Firma, Verwaltung | erhält Offerte, Rechnung, Rapport als Dokument; kein Zugang zur App in Stufe 1 |

### Branchen und Reihenfolge

Die Reihenfolge ist Albans Entscheid vom 24.11.2026 ([S-09](entscheide.md)); die Wellen folgen der Plattform, nicht der Eignung ([`branchen/`](branchen/README.md)).

| Welle | Branchen | Ausgabe |
| --- | --- | --- |
| läuft | Gastronomie (Randen, eigenes Repo) | Gastro |
| W1 | Facility: Reinigung, Hauswartung | Vor Ort |
| W2 | Maler und Gipser; Umzug und Räumung; Pilot Facility | Vor Ort |
| W3 | Dach, Spengler, Fassade, Gerüst; Haustechnik und Holz; Garten, Kaminfeger, Schädlingsbekämpfung | Vor Ort |
| W4 | Coiffeur, Kosmetik, Fusspflege, Massage; Fitness, Kurse | Studio |
| W5 | kleine Hotels, B&B, Ferienwohnungen | Haus |

Ausserhalb der Suite bleiben Gesundheit mit Abrechnung an Versicherer, Kinderbetreuung, die Treuhand selbst und das grosse Bauhauptgewerbe ([S-21](entscheide.md), Bestätigung offen).

## 5. Ziele und Nicht-Ziele

### Ziele

Die neun Prüfsteine des [Zielbilds](zielbild.md) sind die Ziele der Suite; hier in Kurzform:

1. **Installiert und eingerichtet in fünf Minuten,** ohne Konto und Schulung, mit Beispielbetrieb.
2. **Jede tägliche Handlung unter zehn Sekunden** (Einsatz beginnen, Foto mit Satz, abhaken, stempeln).
3. **Am Monatsende nichts zusammensuchen:** Rapporte werden Rechnungen, Belege das Monatspaket, Stunden die Lohn-Vorbereitung.
4. **Das Geld kommt herein:** Offerte am selben Abend, Rechnung mit QR-Zahlteil, offene Posten sichtbar, Zahlungen aus der Bankdatei.
5. **Es geht ohne Netz, mit Handschuhen, im Sonnenlicht, mit einer Hand.**
6. **Mitarbeitende verstehen ihren Bildschirm** in ihrer Sprache und sehen nur ihre Arbeit.
7. **Papier bleibt möglich.**
8. **Nichts geht verloren, wenn ein Handy fällt:** Abgleich und Sicherung.
9. **Pflichten erfüllen sich nebenbei** und hängen nie an einem Schalter.

Dazu: **Jede Branche in Tagen statt Monaten** andocken, ohne eine Datei der Plattform zu ändern, und **offen und erweiterbar** sein (Client, Kommandozeile, Werkzeug-Definitionen aus der Schnittstelle, [S-23](entscheide.md)).

### Nicht-Ziele

- **Kein Server und keine Konten in Stufe 1.** Stufe 2 (Relais, Konten, Mitteilungen, Seiten für Kundschaft) ist gewollt, aber eine Frage des Zeitpunkts und von Albans JA ([S-25](entscheide.md), [S-14](entscheide.md)).
- **Keine Anbindungen an Partner** (Banken, Buchhaltung, Plattformen, Lieferanten, Zutrittssysteme, Krankenkassen, Steuerverwaltung); nur Handarbeit, Foto oder Datei, die die Person selbst lädt ([S-08](entscheide.md), [S-30](entscheide.md)).
- **Keine rechtliche Beurteilung.** Die App erinnert, dokumentiert und verweist auf die Quelle; sie beurteilt nie Asbest, Absturz, Lohn oder Recht.
- **Kein Standort-Tracking** von Mitarbeitenden. Stempeln geht mit dem QR-Code am Objekt, nie mit Ortung ([S-28](entscheide.md)).
- **Keine Lockmittel:** keine endlosen Listen, Zähler, Lob oder Serien; keine Ausrufezeichen ([S-26](entscheide.md)).
- **Keine Buchhaltung mit Gewähr, keine Lohnbuchhaltung mit Gewähr:** Die Suite bereitet vor ([Zielbild](zielbild.md), «Was die Suite nicht ist»).
- **Keine Plug-ins, die eine installierte App zur Laufzeit nachlädt** (CSP nur `'self'`); Erweiterungen sind Pakete, die mitgebaut werden ([S-23](entscheide.md)).
- **Keine Gesundheitsdaten in Stufe 1** ([S-12](entscheide.md)).

## 6. Nutzergeschichten

Jede Geschichte nennt die Welle, in der sie nach Plan entsteht ([Fahrplan](fahrplan.md)). W0 ist gebaut oder im Bau; alles ab W1 ist Plan. Module in Klammern: Abschnitt 7.

### 6.1 Einrichten und Heute (Inhaber:in)

1. Als Inhaber:in will ich die App installieren und in fünf Minuten ohne Konto einrichten, mit einem Beispielbetrieb zum Anschauen, damit ich ohne Schulung sehe, was sie kann. (W0, P-20, P-06, P-09)
2. Als Inhaber:in will ich beim Einrichten meine Branche und meine Teamgrösse nennen und nur die dazu passenden Funktionen sehen, damit die App klein bleibt und ich später mehr einschalten kann. (W0, P-06)
3. Als Inhaber:in will ich Briefkopf, Logo, Bankverbindung, Kanton und MWST-Art einmal eintragen, damit jedes Dokument richtig ausgestellt wird. (W0, P-20)
4. Als Inhaber:in will ich auf «Heute» sehen, was fällig ist: Einsätze, offene Rechnungen, Fristen, Erinnerungen und höchstens fünf Zahlen, damit ich morgens weiss, womit ich anfange. (W1, P-32)
5. Als Inhaber:in will ich festlegen, wer was sehen und tun darf (Löhne, Kasse, Zeit anderer nur für mich), damit Mitarbeitende nur ihre Arbeit sehen. (W1, P-21)
6. Als Inhaber:in will ich mehrere Betriebe auf einem Gerät getrennt führen können, damit eine Treuhandperson oder ein Inhaber mit zwei Firmen nichts vermischt. (W0, P-03)

### 6.2 Aufträge und Kundschaft (Inhaber:in)

7. Als Inhaber:in will ich Kundschaft von Hand oder aus einem selbst gewählten Kontakt des Handys anlegen, mit Sprache der Dokumente und Rechnungsadresse, damit ich nichts doppelt tippe. (W1, P-22)
8. Als Inhaber:in will ich zu jeder Kundschaft einen Verlauf sehen (Anfrage, Besichtigung, Offerte, Rapport, Rechnung, Zahlung) und einen nächsten Schritt mit Datum, der in «Heute» erscheint, damit keine Anfrage versandet. (W1, P-22, P-28, [S-29](entscheide.md))
9. Als Inhaber:in will ich Objekte (Liegenschaft, Wohnung, Raum, Baustelle) mit Zugangshinweisen, Fotos und QR-Etikett führen, ohne Tür- oder Alarmcodes zu speichern, damit ein verlorenes Handy keinem Haus schadet. (W1, P-23, [S-11](entscheide.md))
10. Als Inhaber:in will ich einen Auftrag von der Anfrage über Besichtigung und Offerte bis zur Abnahme verfolgen, mit Preisart (Pauschal, Einheitspreis, Regie, Kostendach), damit ich weiss, wo er steht. (W1, P-25)
11. Als Inhaber:in will ich wiederkehrende Leistungen je Objekt planen (täglich bis jährlich, Saisonfenster) und daraus Einsätze und einen Aushang als PDF erzeugen, damit der Reinigungsplan nicht im Kopf liegt. (W1, P-26)
12. Als Inhaber:in will ich einen Einsatzplan mit Personen, Fahrzeugen und Fristen führen, der sich beim Verschieben anpasst, damit ich nichts doppelt belege. (W1 bis W3, P-28, P-42)

### 6.3 Erfassen im Feld (Mitarbeitende)

13. Als Mitarbeitende:r will ich auf «Heute» meine Einsätze des Tages sehen, mit Adresse, Hinweis und Schritten, damit ich ohne Rückfrage loslegen kann. (W1, P-32, P-25)
14. Als Mitarbeitende:r will ich mit einem Tipp «＋ Erfassen» ein Foto mit einem Satz, Material oder Zeit festhalten, auch ohne Netz, damit es nach Feierabend nichts mehr zu schreiben gibt. (W1, P-33, P-25)
15. Als Mitarbeitende:r will ich eine Checkliste mit Nachweis abhaken (Haken, Foto, Messwert, Unterschrift), damit der Betrieb belegen kann, was geschehen ist. (W1, P-27)
16. Als Mitarbeitende:r will ich meinen Bildschirm in meiner Sprache sehen, damit ich verstehe, was gemeint ist. (W2, P-07, [S-07](entscheide.md))
17. Als Inhaber:in will ich Mängel und Befunde am Objekt mit Ort, Dringlichkeit und Fotos festhalten und ihren Stand verfolgen, damit nichts vergessen geht. (W1, P-23, P-25)

### 6.4 Zeit stempeln (S-28)

18. Als Mitarbeitende:r will ich mit einem Tipp Kommen, Pause, Weiter und Gehen stempeln, auf «Heute» und unter «＋ Erfassen», damit ich keinen Zettel führe. (W2, P-31, [S-28](entscheide.md))
19. Als Mitarbeitende:r will ich am Objekt mit dem QR-Code stempeln, damit es schneller geht und nie ein Standort erfasst wird. (W2, P-31)
20. Als Mitarbeitende:r will ich nur meine eigenen Stunden sehen, damit ich sie prüfen kann, ohne Löhne oder Stunden anderer zu sehen. (W2, P-31)
21. Als Inhaber:in will ich eine falsche Zeit mit Grund korrigieren, wobei die alte Zeile sichtbar bleibt, damit Korrekturen nachvollziehbar sind. (W2, P-31, P-04)
22. Als Inhaber:in will ich je Person den Erfassungsmodus wählen (vollständig, vereinfacht, Verzicht) und Warnungen zu Höchstarbeitszeit und Ruhezeit als Richtwert sehen, damit ich die Pflicht (Beginn, Ende, Pausen ab 30 Minuten, 5 Jahre aufbewahrt) erfülle, ohne dass die App sie beurteilt. (W2, P-31)
23. Als Inhaber:in will ich ein Monatsblatt zum Unterschreiben und ein Kontrollpaket für Arbeitsinspektorat oder paritätische Kommission erzeugen. (W2, P-31)

### 6.5 Ferien und Abwesenheiten (S-29)

24. Als Mitarbeitende:r will ich Ferien oder Abwesenheit am Handy beantragen und den Stand meines Guthabens sehen, damit ich planen kann. (W2, P-28, P-31, [S-29](entscheide.md))
25. Als Inhaber:in will ich Anträge mit Grund annehmen oder ablehnen und den Teamplan mit Feiertagen je Kanton (Richtwert) sehen, damit ich entscheide, ohne zu suchen. (W2, P-28)
26. Als Inhaber:in will ich bei einer Kollision mit Einsätzen diese sehen und einen Ersatz vorgeschlagen bekommen, damit ich nicht von Hand umplane; die Entscheidung bleibt bei mir. (W2, P-28, P-25)

### 6.6 Rapporte mit Unterschrift

27. Als Mitarbeitende:r will ich einen Rapport mit Stunden, Reisezeit, Material, Fotos und Regie getrennt schreiben und die Kundschaft auf dem Gerät unterschreiben lassen, damit die Leistung belegt ist. (W1, P-25, P-10)
28. Als Inhaber:in will ich, dass ein unterschriebener Rapport gesperrt ist und eine Änderung nur als Nachtrag möglich ist, damit nichts hinterher unbemerkt geändert wird. (W1, P-25)
29. Als Inhaber:in will ich eine Abnahme mit Mängeln und Fristen protokollieren und als PDF übergeben. (W1, P-25, P-11)

### 6.7 Offerten und Rechnungen mit QR-Zahlteil

30. Als Inhaber:in will ich am selben Abend eine Offerte aus Katalog, Ausmass oder Besichtigung als PDF erzeugen und über das Teilen-Menü versenden, damit ich Aufträge nicht verliere. (W2, P-24, P-29, P-11)
31. Als Inhaber:in will ich aus Rapporten, Regie oder Vertrag eine Rechnung mit QR-Zahlteil und richtiger MWST erzeugen, damit Rechnungen am Tag der Leistung hinausgehen. (W2, P-29)
32. Als Inhaber:in will ich eine ausgestellte Rechnung nur durch Gutschrift oder neue Fassung ändern können, damit Dokumente, die Dritte erhalten haben, gesperrt bleiben. (W2, P-29)
33. Als Inhaber:in will ich für feste Leistungen (Hauswartung, Wartungsvertrag, Gartenpflege) einen Vertrag mit Laufzeit und Kündigungsfrist führen, der wiederkehrende Rechnungen und Einsätze erzeugt. (W2, P-51)
34. Als Inhaber:in will ich die Rechnungen an Verwaltungen in der Sprache und Anrede der Dokumente an Dritte erzeugen. (W2, P-07, [S-07](entscheide.md), Anrede offen)

### 6.8 Zahlungen aus Bankdateien, Mahnung

35. Als Inhaber:in will ich offene Posten jederzeit sehen und sie mit einem Tipp erinnern oder mahnen, mit Verzugszins als Richtwert, damit das Geld hereinkommt. (W2, P-29)
36. Als Inhaber:in will ich eine Bankdatei (camt.054 oder camt.053), die ich selbst im E-Banking lade, einlesen und den Rechnungen anhand der Referenz zuordnen lassen, damit ich Zahlungen nicht von Hand abhake. (W2, P-29, P-65, [S-08](entscheide.md))
37. Als Inhaber:in will ich eine Barzahlung mit Quittung und Unterschrift erfassen. (W2, P-29, P-30)

### 6.9 Belege, Kasse und Buchungssätze (S-30)

38. Als Inhaber:in will ich einen Beleg fotografieren, die Angaben mit Texterkennung auf dem Gerät vorschlagen lassen und bestätigen, damit Belege nicht in der Schublade enden. (W2, P-30)
39. Als Inhaber:in will ich ein Kassenbuch mit Tagesabschluss führen. (W2, P-30)
40. Als Inhaber:in will ich, dass jede Rechnung, Gutschrift, Zahlung, Kassenbewegung und jeder Beleg einen Buchungsvorschlag mit Soll, Haben, Betrag und MWST-Code erzeugt, nach Kontenrahmen KMU als Richtwert, mit änderbaren Konten. (W2, P-65, [S-30](entscheide.md))
41. Als Inhaber:in will ich Debitoren (offene Posten der Kundschaft) und Kreditoren (Lieferantenrechnungen) als Nebenbücher führen und Lieferantenrechnungen mit einer Zahlungsdatei pain.001 im E-Banking bezahlen. (W2, P-65)
42. Als Inhaber:in will ich Buchungssätze als Datei für meine Treuhand oder den Import in eine Buchhaltung exportieren, damit nichts neu getippt wird. (W2, P-65)
43. Als Inhaber:in will ich Hauptbuch, Kontenblätter, Erfolgsrechnung, Bilanz und MWST-Abrechnung als Vorbereitung sehen und als Datei exportieren (CSV, JSON, PDF), damit ich die Lage kenne; der Abschluss bleibt bei der Treuhand. (W3, P-65, [S-30](entscheide.md))

### 6.10 Monatspaket für die Treuhand

44. Als Inhaber:in will ich am Monatsende mit einem Tipp ein Paket erzeugen (PDF, CSV, Belege als ZIP, Buchungssätze) und selbst weitergeben, damit ich nichts zusammensuche. (W2, P-30, P-65)
45. Als Treuhänder:in (Empfängerin, keine Nutzerin) will ich ein Paket mit beschriebenen Spalten und lückenlosen Belegen erhalten, damit ich es ohne Rückfrage verarbeiten kann. (W2, P-30, P-65)
46. Als Inhaber:in will ich die Lohn-Vorbereitung aus den bestätigten Stunden mit Regelwerken und Jahrespaketen der Sozialversicherungen (als Daten mit Quelle) erhalten, damit meine Treuhand die Lohnabrechnung nicht neu erfasst. (W2, P-31)

### 6.11 Sicherung und Wiederherstellung

47. Als Inhaber:in will ich eine verschlüsselte Sicherung als Datei erzeugen und auf einem neuen Gerät zurückholen, damit nichts verloren geht, wenn ein Handy vom Gerüst fällt. (W0, P-05, W0-01)
48. Als Inhaber:in will ich an die Sicherung erinnert werden, damit ich sie nicht vergesse. (W0 bis W1, P-05, P-28)
49. Als Inhaber:in will ich, dass auch eine alte Sicherung nach einem Update lesbar bleibt. (W0, P-05)

### 6.12 Dokumente, PDF und Papier

50. Als Inhaber:in will ich jedes Dokument vor dem Drucken in einer Ansicht prüfen und als PDF teilen, damit der Papierweg auf dem Handy möglich ist. (W0 bis W2, P-11)
51. Als Mitarbeitende:r will ich ein Einsatzblatt mit QR ausdrucken oder mitnehmen und das ausgefüllte Papier als Foto zurückbringen, damit Papier und App zusammenpassen. (W1, P-11, P-10)
52. Als Inhaber:in will ich Aushänge mit Piktogrammen in mehreren Sprachen drucken. (W3, P-24, P-26)

### 6.13 Das Gerät und die Kamera

53. Als Mitarbeitende:r will ich die Kamera erst nach meinem Tipp starten und bei Verweigerung ein Foto aus der Datei wählen können, damit ich nie ausgesperrt bin. (W0, P-10)
54. Als Inhaber:in will ich die App mit Face ID sperren und ein Zahlenzeichen am App-Symbol sehen. (W0 bis W1, P-10)
55. Als Mitarbeitende:r will ich die App nach dem Installieren ohne Netz benutzen, auch bei einem Update, damit ich im Keller nicht warten muss. (W0, P-09, P-03)

### 6.14 Team im Feld: Abgleich (S-06)

56. Als Inhaber:in will ich morgens im Werkhof die Mappe der Einsätze auf das Handy einer Mitarbeitenden bringen und abends ihre Rapporte, Stunden und Fotos zurückholen, damit das Team ohne Server arbeitet; doppelt senden ändert nichts. (W3, P-40, [S-06](entscheide.md))
57. Als Inhaber:in will ich ein Handy sperren, das verloren ging, und nur die Daten des Tages dort wissen. (W3, P-40, [S-11](entscheide.md))
58. Als Inhaber:in will ich Material und Lager (auch im Fahrzeug) mit Mindestbestand und Verbrauch aus dem Rapport führen. (W3, P-41)
59. Als Inhaber:in will ich Fristen von Fahrzeugen und Geräten sowie Ausweise je Fahrzeugklasse verfolgen. (W2 bis W3, P-42)

### 6.15 Der Assistent (S-24, später)

60. Als Mitarbeitende:r will ich sagen oder tippen, was war («Rapport Musterweg 12, drei Stunden zu zweit, Fenster»), und einen Vorschlag sehen, den ich mit einem Tipp bestätige, damit ich nicht durch Bildschirme klicke. (Ansicht ab W1 am Demo-Betrieb; Dienst nach Albans Entscheid, P-15)
61. Als Inhaber:in will ich, dass der Assistent nie mehr darf als ich, nie ohne meine Bestätigung etwas ausstellt oder abschliesst und nie Löhne, Gesundheit oder Zugangshinweise sieht, damit ich ihm vertrauen kann. (P-15, [S-24](entscheide.md))
62. Als Betrieb mit eigenen Werkzeugen will ich über Client oder Kommandozeile meine Sicherungsdatei prüfen und als CSV oder JSON ausgeben. (W0, P-14, P-16, [S-23](entscheide.md))

### 6.16 Weitere Branchen (Auswahl)

63. Als Maler:in will ich eine Besichtigung mit Ausmass je Raum erfassen und daraus eine Offerte nach Positionen erzeugen. (W2, Branche `painting`)
64. Als Umzugsunternehmer:in will ich eine Umzugsgutliste mit Volumen erfassen und Fahrzeuge im Einsatzplan belegen. (W2, Branche `moving`)
65. Als Dachdecker:in will ich einen Wetterentscheid und Sicherheitsmassnahmen in der Höhe dokumentieren. (W3, Branche `envelope`)
66. Als Coiffeur will ich Termine mit Ressourcen führen und den Tag an der Theke abschliessen. (W4, P-50, Branche `salon`)
67. Als Fitnessbetreiber:in will ich Mitgliedschaften, Mehrfachkarten und Kurse mit Plätzen führen. (W4, P-51, P-52, Branche `courses`)
68. Als Hotelier will ich Zimmerstatus und Housekeeping führen. (W5, Branche `lodging`)

## 7. Anforderungen

### 7.1 Funktional, nach Bereich

Der Katalog mit Inhalt und Herkunft steht in [`plattform.md`](plattform.md); hier die Zuordnung der Anforderungen zu den Modulen.

| Bereich | Muss leisten | Module | Welle |
| --- | --- | --- | --- |
| Fundament | Kern (Geld, IDs, Datum, Einheiten), Schnittstelle mit Rechten, Speicher mit Sicherung, Ledger, Test-Kit | P-01 bis P-05, P-12, P-13 | W0 (gebaut, W0-01) |
| Zusammensetzen | Register der Branchen, Funktionen, Sprachen; Betrieb und Personen; Manifeste, Speicher im Browser | P-06, P-07, P-20 | W0 (gebaut, W0-02) |
| Oberfläche | UI-Kit mit Themen und Kontrastprüfung, Rahmen mit fünf Punkten, Gerät (Teilen, Drucken, Kamera, QR, Unterschrift), PDF, Heute | P-08 bis P-11, P-32 | W0 (UI-Kit gebaut, Rest im Bau, W0-03) |
| Offene Schnittstelle | Client, Werkzeug-Definitionen, Vorschlag, Modell-Port, Kommandozeile | P-14 bis P-16 | W0 (gebaut, W0-04), P-17 in W1 |
| Rechte | je Funktion nichts, sehen, bedienen, verwalten; heikle Rechte getrennt | P-21 | W1 |
| Kundschaft und Objekte | CRM-Verlauf, Objekte, Zugangshinweise ohne Codes, Schlüssel-Register, Fotos | P-22, P-23, P-33 | W1 |
| Leistungen und Aufträge | Katalog, Aufträge, Einsätze, Rapporte mit Sperre nach Unterschrift, Nachträge, Abnahme, Ausmass | P-24, P-25 | W1 |
| Pläne und Checklisten | Wiederkehr, Saisonfenster, Aushang, Nachweise | P-26, P-27 | W1 |
| Kalender | Feiertage je Kanton, Abwesenheiten, Erinnerungen ohne Server, Fristen | P-28 | W1, Ferien W2 |
| Geld | Offerte, Rechnung mit QR-Zahlteil, Gutschrift, Mahnung, Zahlung aus Bankdatei, Kasse, Belege, Monatspaket | P-29, P-30 | W2 |
| Buchhaltung | Buchungssätze, Debitoren, Kreditoren, pain.001, camt.053 und 054; später Hauptbuch, Bilanz, Abschluss; Export | P-65 | (a) W2, (b) (c) ab W3 |
| Team und Zeit | Stempeln, Zeit-Ledger, Erfassungsmodi, Saldi, Monatsblatt, Lohn-Vorbereitung, Kontrollpaket | P-31 | W2 |
| Verträge und Fahrzeuge | wiederkehrende Rechnung, Mitgliedschaft, Mehrfachkarte; Fahrzeuge mit Fristen | P-51, P-42 | Kern W2 |
| Feld | Kopplung und Abgleich im WLAN oder per Datei, Material und Lager | P-40, P-41 | W3 |
| Termine und Kurse | Termine mit Ressourcen, Kurse mit Plätzen | P-50, P-52 | W4 |
| Stufe 2 | Konten, Relais, Mitteilungen, Seiten für Kundschaft, Standorte | P-60 bis P-64 | W7, nur nach Albans JA |

### 7.2 Nicht funktional

| Anforderung | Inhalt | Quelle |
| --- | --- | --- |
| **Offline und local-first** | Jede Funktion arbeitet ohne Netz; Daten liegen auf dem Gerät; Abgleich nur über Papier, Datei oder Kopplung im WLAN | `CLAUDE.md`, [S-06](entscheide.md) |
| **Privatsphäre** | kein Konto, kein Server, keine Analytics, keine fremden Schriften oder Skripte, CSP nur `'self'`; Daten verlassen das Gerät nur mit Albans JA, eigenem ADR und Eintrag in `docs/nebenwirkungen.md` | `CLAUDE.md`, [S-25](entscheide.md) |
| **Handy zuerst, vier Ansichten** | iPhone, iPad hochkant, iPad quer und Web; jede Funktion auf dem iPhone ganz bedienbar; Ziele mindestens 44 px, Felder mindestens 16 px, Kontrast nach WCAG 2.2 in hell und dunkel, Fokus und Labels | [S-29](entscheide.md), [S-27](entscheide.md) |
| **Bedienmuster** | fünf Punkte unten, Einstellungen oben rechts, eine Hauptaktion je Seite; Prüfliste je Bildschirm | [S-26](entscheide.md) |
| **Sprachen und Ton** | Büro de-CH, die App spricht eine Person mit «du»; Arbeitsplatz der Mitarbeitenden in Französisch, Italienisch, Englisch, Albanisch und den Sprachen des Pilot-Teams; Dokumente an Dritte mit eigener Anrede | [ADR-0007](adr/0007-sprachen.md), [S-07](entscheide.md) |
| **Geld als Ganzzahl** | Rappen, nie Float; Stückpreise in Rappen je 1000 Basiseinheiten; Mengen bis drei Nachkommastellen | `CLAUDE.md` |
| **Ledger und Sperren** | wo Geld, Zeit, Bestand oder Nachweise entstehen, nur anfügen und Korrektur als neue Zeile; was Dritte unterschrieben oder erhalten haben, ist gesperrt | `CLAUDE.md` |
| **Berechnet, nie gespeichert** | Summen, Saldi, Margen, Restguthaben; fehlt ein Preis, sagt die App das | `CLAUDE.md` |
| **Recht nur mit Quelle** | Gesetze, Sätze und Fristen nur aus [`fakten/`](fakten/README.md), in der App als «Richtwert», vom Betrieb änderbar; die App beurteilt nie | `CLAUDE.md`, [S-17](entscheide.md) |
| **Leistung auf älteren Geräten** | Start und tägliche Handlungen bleiben auf einem älteren iPhone flüssig; Fotos werden verkleinert, bevor sie gespeichert werden (Messung im Pilot, Abschnitt 8) | [Zielbild](zielbild.md), Prüfsteine 2 und 5 |
| **Sicherung und Herkunft** | verschlüsselte Sicherung mit Prüfung beim Zurückholen, alte Fassungen lesbar, Test gegen eingefrorene Sicherungen; Datenbankname, Präfix, Format und Adresse einer Ausgabe werden nie umbenannt | W0-01, [ADR-0008](adr/0008-herkunft-namen-und-adressen.md) |
| **Nicht indexiert** | `X-Robots-Tag` und `meta robots` auf `noindex` | `CLAUDE.md` |
| **Kamera und Standort** | Kamera nur nach Nutzeraktion, mit Fallback auf Datei; nie Standort von Mitarbeitenden | `CLAUDE.md`, [S-28](entscheide.md) |
| **Erweiterbar** | jede Operation benannt, mit Schema, Recht und `commandId`; Branchen als Pakete ohne Änderung der Plattform | [S-23](entscheide.md), [ADR-0004](adr/0004-andocken-einer-branche.md) |
| **Lizenzen** | im ausgelieferten Code nur permissive Lizenzen; Lizenz der Suite proprietär | `CLAUDE.md`, [S-13](entscheide.md) |

## 8. Erfolgskriterien

Erfolg wird im Pilot gemessen, neben der Person und mit Aufgaben, nie über das Netz und ohne Analytics ([Zielbild](zielbild.md)). Jedes Kriterium ist ohne Daten, die das Gerät verlassen, prüfbar: durch Beobachtung, Stoppuhr, Gespräch und durch das, was die Person selbst zeigt.

| Nr. | Kriterium | Wie gemessen |
| --- | --- | --- |
| E1 | Ein Betrieb installiert die App und richtet sie ein, ohne Hilfe, in höchstens fünf Minuten | Stoppuhr bei der Einrichtung; Anzahl Rückfragen |
| E2 | Ein Betrieb **stellt seine erste Rechnung mit QR-Zahlteil aus** und wird bezahlt; die Banking-App liest den Zahlteil | Aufgabe im Pilot; Test mit kleinem Betrag durch den Betrieb (Abnahme W2) |
| E3 | Ein Betrieb ordnet drei Zahlungen aus einer selbst geladenen Bankdatei drei Rechnungen zu | Aufgabe; Zahl der Fehlzuordnungen |
| E4 | Ein Team **erfasst eine Woche lang Stunden** mit Stempeln, ohne Zettel, und die Inhaberin bestätigt sie | Wochenende: Vergleich App und eigene Notizen; Zahl der Korrekturen |
| E5 | Ein Betrieb **schliesst einen Monat für die Treuhand ab** und gibt das Paket weiter, ohne etwas zusammenzusuchen | Aufgabe; Rückmeldung der Treuhand, ob das Paket ohne Rückfrage genügte; Zeit bis zum Paket |
| E6 | Tägliche Handlungen (Einsatz beginnen, Foto mit Satz, abhaken, stempeln) dauern unter zehn Sekunden | Stoppuhr je Handlung, Median und langsamster Fall |
| E7 | Mitarbeitende lösen eine Aufgabe in ihrer Sprache ohne Hilfe | Beobachtung; Zahl der Stellen, an denen sie stocken |
| E8 | Zeit von der Besichtigung bis zur versandten Offerte sinkt gegenüber dem bisherigen Weg | Vergleich mit der Schätzung der Person vorher |
| E9 | Zeit von der Leistung bis zur versandten Rechnung sinkt | Vergleich Datum der Leistung und Datum der Rechnung, in der App selbst zu lesen |
| E10 | Gefundene Fehler: falsche Beträge, falsche Zuordnungen, verlorene Daten, Abstürze | Fehlerliste des Pilots; null verlorene Daten nach einer Sicherung mit Rückholen |
| E11 | Es geht ohne Netz: alle täglichen Handlungen im Keller oder Flugmodus | Aufgabe im Flugmodus |
| E12 | Was die Person nicht mehr auf Papier führt (Stundenzettel, Rapportblock, Rechnungsheft, Ferienliste) | Gespräch nach vier Wochen, Liste der abgelösten Papiere |
| E13 | Eine neue Branche dockt an, ohne eine Datei der Plattform zu ändern, und besteht `pnpm check:industry` | Prüfung im Repo (für `muster` bestanden, W0-02) |

Pilotbetriebe: Facility ab Welle 2 mit einem Betrieb von 1 bis 10 Personen, nach Albans Freigabe von Adresse und Name ([Fahrplan](fahrplan.md), [S-04](entscheide.md), [S-05](entscheide.md)). Vor dem Pilot gibt es keine echten Betriebsdaten ([S-25](entscheide.md)).

## 9. Stand

Stand 29.11.2026 ([`auftraege/`](auftraege/README.md), [`AGENTS.md`](../AGENTS.md)). Gebaut und geprüft ist das Fundament; **eine Oberfläche für Betriebe gibt es noch nicht.**

- **W0-01, Werkzeuge und Fundament** (erledigt 25.11.2026, Prüfungen nachgetragen 27.11.2026): pnpm-Monorepo, `pnpm check` mit `ALL=`, Wächter für das öffentliche Repo, Kern, Schnittstelle, Speicher mit Sicherung, Ledger und Test-Kit.
- **W0-02, Zusammensetzen** (erledigt und geprüft 27.11.2026): Register der Funktionen, Rechte, Betrieb und Personen, Sprachen, Manifeste und Zusammensetzen, Speicher im Browser, Referenz-Branche `muster`, Generator `pnpm industry:new` und Prüfung `pnpm check:industry`.
- **W0-03, Oberfläche und erste Ausgabe «Vor Ort»** (läuft seit 27.11.2026): Schritt 1 ist gebaut (UI-Kit mit Thema je Ausgabe und Kontrastprüfung, Farben nach [S-27](entscheide.md)); Rahmen, Gerät, PDF und «Heute» folgen.
- **W0-04, Offene Schnittstelle** (erledigt und geprüft 28.11.2026): Client, Werkzeug-Definitionen, Vorschlag, Modell-Port, Kommandozeile `@onestrand/cli`, Schemas der Register und Manifeste. Offen: Ausführen von Code des Modells (TD-172) und Bündel der Kommandozeile für eine Ausgabe (TD-175).
- **F-01, Fakten für Geld und Buchhaltung:** zwei Durchgänge am 28.11.2026, Rest vor Welle 2.

**Als Nächstes:** W0-03 abschliessen (Vorschau «Vor Ort» mit Demo), dann W1-00 (Verträge des Auftragskerns als «alpha»), danach parallel die Pakete P-21 bis P-28 und P-32 und die Branche Facility ([Fahrplan](fahrplan.md), Welle 1). Randen läuft in seinem eigenen Repo weiter; die Suite übernimmt fertige Teile einmal ([`randen.md`](randen.md)).

## 10. Annahmen und Risiken

| Nr. | Annahme oder Risiko | Was wir tun |
| --- | --- | --- |
| R1 | **Kleine Betriebe nehmen eine App ohne Schulung an.** Wenn nicht, hilft kein Funktionsumfang. | Prüfsteine 1 und 2 sind Abnahme jeder Welle; Pilot neben der Person; Beispielbetrieb zum Anschauen |
| R2 | **Alles am Handy genügt**, auch fürs Büro ([S-29](entscheide.md)). Lange Offerten und Auswertungen sind auf kleinem Bildschirm schwer. | Jede Funktion auf dem iPhone abnehmen; iPad und Web nur grösser; Pilot prüft die schwersten Aufgaben (Offerte, Monatsabschluss) |
| R3 | **Ohne Server ist Abgleich im Feld nur halb versorgt** ([S-06](entscheide.md)). | Welle 1 und 2: Papier und PDF; Welle 3: Kopplung im WLAN und verschlüsseltes Päckli mit eigenem ADR; Relais nach den Zeichen aus dem Pilot |
| R4 | **Browser-Speicher auf dem iPhone kann verloren gehen** (Gerätewechsel, Speicher geleert). | Sicherung mit Erinnerung, Rückholen getestet gegen eingefrorene Sicherungen; Abgleich am Abend |
| R5 | **Rechtliche Aussagen werden falsch oder veralten** (Lohn nach GAV, MWST-Sätze, Fristen). | Recht nur mit Quelle in `fakten/`, als Richtwert, datierter Katalog der Sätze; die App beurteilt nie; Prüfung durch eine Fachperson vor dem Pilot ([S-17](entscheide.md), offen) |
| R6 | **Buchhaltung und Lohn wecken Haftungsfragen** ([S-30](entscheide.md)). | Begriffe «Vorbereitung» und «Vorsystem»; Doppelbuchung von Anfang an; Prüfung der Auswertungen vor einem Pilot mit (b) oder (c) |
| R7 | **Mehrsprachigkeit verlangt Prüfung durch Muttersprachler:innen** und Anrede in Französisch und Italienisch ist offen ([S-07](entscheide.md)). | Struktur ab Fundament; Übersetzung beim Bauen, Prüfung vor jedem Pilot |
| R8 | **Ein Assistent braucht einen Dienst,** der Geld kostet und Daten das Gerät verlassen lässt ([S-24](entscheide.md)). | Jetzt nur vorbereiten (Port, Werkzeuge, Vorschlag mit Platzhaltern); Dienst erst nach Albans Entscheid und eigenem ADR; die App bleibt ohne Assistent voll bedienbar |
| R9 | **Viele Agenten bauen parallel:** Brüche, doppelte Kerne, Abweichung. | Eigentum an Pfaden, Namensregister, Regel der zwei, Wächter, Referenz-Branche `muster`, `pnpm check` ([`zusammenarbeit.md`](zusammenarbeit.md)) |
| R10 | **Randen und die Suite driften auseinander.** | Bauregeln nach [`randen.md`](randen.md), Herkunftsvermerk und Stempel für Kopien; Umzug nach stabilem Pilot ([S-03](entscheide.md)) |
| R11 | **Eine Adresse lässt sich nach dem Pilot nicht ändern.** | Adressen nach Zweck, nicht nach Marke; Entscheid vor dem ersten Pilot ([S-04](entscheide.md)) |
| R12 | **Breite vor Tiefe:** sechs halbe Branchen statt einer, die hält. | Rückgrat vor Breite; Facility zuerst und im Pilot, bevor weitere folgen ([S-09](entscheide.md), [Fahrplan](fahrplan.md)) |
| R13 | **Öffentliches Repo:** Strategie oder Namen geraten hinein. | Wächter und Regel 6 in `CLAUDE.md`; Strategie liegt in einer privaten Ablage |

## 11. Offene Entscheide für Alban

Aus [`entscheide.md`](entscheide.md). Bis zum Entscheid gilt die Empfehlung des Kopfs als Arbeitsannahme, ausser wo Geld oder Datenfluss im Spiel ist: Dort geschieht nichts ohne Albans JA.

| Nr. | Offene Frage |
| --- | --- |
| S-04 | Adressen unter `onestrand.ch`: DNS-Zone, Unteradressen nach Zweck; muss vor dem ersten Pilot von Randen fallen |
| S-05 | Namen der Ausgaben und der Marke: Arbeitstitel gelten bis zum Pilot; Marke Onestrand prüfen und anmelden lassen [Geld] |
| S-07 | Sprachen und Anrede: wer Übersetzungen prüft [Geld], Anrede in Französisch und Italienisch, Anrede in Dokumenten an Dritte |
| S-10 | «Main zieht mit»: Teilentscheid für Doku; ob Plattform-Änderungen künftig nur über PR landen, ist offen |
| S-11 | Handys der Mitarbeitenden und Zugang zu Objekten: Empfehlung gilt als Arbeitsannahme, Bestätigung offen [Datenfluss] |
| S-12 | Gesundheitsdaten: in Stufe 1 nicht erfassen, bis eine Fachperson geprüft hat [Datenfluss] |
| S-14 | Stufe 2 für die Suite (Konten, Relais) [Geld, Datenfluss]: nach dem Pilot einer Aussendienst-Branche |
| S-15 | Wetterprognose aus dem Netz für Dach und Garten [Datenfluss] |
| S-16 | Adresse an die Karten-App übergeben [Datenfluss] |
| S-17 | Rechtliche Prüfung je Branche vor dem Pilot (Lohn, Vertragsrecht, Fristen), auch der Auswertungen aus [S-30](entscheide.md) [Geld] |
| S-18 | Rechnungsformular für Zusatzversicherungen in Fitness und Kursen: vor Welle 4 mit Quelle prüfen |
| S-19 | Kalenderdatei von Buchungsplattformen in der Beherbergung, ab Welle 5 [Datenfluss beim Hochladen] |
| S-20 | Gästemeldung elektronisch an die Behörde [Datenfluss] |
| S-21 | Abgrenzung bestätigen: Gesundheit mit Abrechnung, Kinderbetreuung, Treuhand selbst, grosses Bauhauptgewerbe bleiben ausserhalb |
| S-22 | Mitgliedskarte im Wallet des Handys [Geld] |
| S-23 (b) | Assistent mit echten Betriebsdaten, nur lesen: eigener Entscheid vor dem ersten Pilot [Datenfluss] |
| S-24 (a) | Assistent über einen Dienst von Onestrand: Entscheid am Ende von Welle 1 [Geld, Datenfluss] |
| S-06 (d) | Relais über einen Server für den Abgleich [Geld]: nach den Zeichen aus dem Pilot |

Entschieden sind S-02, S-03, S-09 und die Teile von S-06 (ab Welle 3 mit ADR), S-23 (a), S-24 (b), S-25 bis S-30. S-01 gilt als Entscheid nach Albans Freigabe (vier Ausgaben); S-08 und S-13 stehen als Empfehlung und werden als Arbeitsannahme gelebt.

## 12. Verweise

Die Einzelheiten stehen hier und werden nicht wiederholt:

- Regeln für jede Person und jedes Werkzeug: [`CLAUDE.md`](../CLAUDE.md); Karte und Lesereihenfolge: [`AGENTS.md`](../AGENTS.md)
- Zielbild, Prüfsteine, Anspruch: [`zielbild.md`](zielbild.md)
- Reihenfolge, Wellen, Abnahmen: [`fahrplan.md`](fahrplan.md)
- Pakete und Module (P-01 bis P-65): [`plattform.md`](plattform.md)
- Architektur: Plattform, Branche, Ausgabe: [`architektur.md`](architektur.md); ADRs: [`adr/`](adr/README.md)
- Branchen und Steckbriefe: [`branchen/`](branchen/README.md)
- Entscheide für Alban: [`entscheide.md`](entscheide.md)
- Aufträge und Stand: [`auftraege/`](auftraege/README.md)
- Zusammenarbeit, Eigentum an Pfaden: [`zusammenarbeit.md`](zusammenarbeit.md)
- Fakten mit Quelle (Recht, Arbeit, Geld, Steuern): [`fakten/`](fakten/README.md)
- Randen als Spender und Spur: [`randen.md`](randen.md)
- Schulden, Nebenwirkungen, Lernbuch, Glossar: [`schulden.md`](schulden.md), [`nebenwirkungen.md`](nebenwirkungen.md), [`lernbuch.md`](lernbuch.md), [`glossar.md`](glossar.md)
