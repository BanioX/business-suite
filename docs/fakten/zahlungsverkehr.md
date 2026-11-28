# Zahlungsverkehr, Kontenrahmen und MWST-Vorbereitung

Fakten für Welle 2 (QR-Rechnung, Zahlungseingang aus Bankdateien, Zahlungsdatei, Buchungssätze, MWST-Vorbereitung); Auftrag [F-01](../auftraege/f-01-fakten-zahlungsverkehr.md), Anlass [S-30](../entscheide.md). Ergänzt [`geld-steuern.md`](geld-steuern.md); Marken A, A*, H, V, S wie dort.

- **Stand:** 28.11.2026.
- **Erreichbarkeit:** In dieser Recherche liess sich keine Seite und kein PDF der Quellen öffnen (six-group.com, estv.admin.ch und fedlex.admin.ch lösten nicht auf). Belegt wurde allein über **Suchauszüge** der amtlichen Seiten und der Herausgeberin; das heisst hier «Auszug». Jede Zeile mit «Auszug» wird vor dem Einbau im Dokument gelesen. Kein Feld, keine Länge und kein Code wurde aus dem Gedächtnis ergänzt; was fehlt, steht unter «Nicht belegt».
- **Kein Steuer- und kein Rechtsrat.** Die App bereitet vor und erinnert, sie rechnet nie die Abrechnung und beurteilt nie.

## 1. QR-Rechnung

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Geltende Fassung der IG | 2.4 vom 24.02.2026, gültig ab 14.11.2026; löst 2.3 vom 21.11.2025 ab, die bis November 2027 gültig bleibt | [IG 2.4 de][six-ig24] · H (Auszug) | 28.11.2026 |
| Änderung 2.4 | keine technische Anpassung für CHF; für EUR nur IBAN mit SCOR oder IBAN mit unstrukturierter Mitteilung; Änderungen in den Kapiteln «Informationsbereich» (3.5.4 und 3.6.2 in en und fr) | [IG 2.4 en][six-ig24en] · H (Auszug) | 28.11.2026 |
| Zahlteil | 148 × 105 mm; mit Empfangsschein 210 × 105 mm (Breite von A4 quer zur Höhe 105 mm) | [Style Guide][six-style] · H (Auszug) | 28.11.2026 |
| Schriftgrössen | Zahlteil: Überschriften 6 bis 10 pt, Werte 2 pt grösser; empfohlen 8 pt und 10 pt; Titel «Zahlteil» 11 pt fett. Empfangsschein: Überschriften 6 pt fett, Werte 8 pt | [Style Guide][six-style] · H (Auszug) | 28.11.2026 |
| Referenzarten | QRR mit QR-IBAN; SCOR mit IBAN; NON ohne Referenz; im camt.054 steht die QR-Referenz oder die ISO-Creditor-Reference im Element `CdtrRefInf` | [IG Cash Management 2026][six-cm26] · H (Auszug) | 28.11.2026 |
| Namen der QR-IID und QR-IBAN | Technische Information der Herausgeberin: [QR-IID und QR-IBAN][six-iid]; Inhalt nicht gelesen | H (nur Titel) | 28.11.2026 |

### Nicht belegt

- Datenelemente des Swiss QR Code mit Länge und Pflicht, Zeichensatz, Betragsformat, Höchstbetrag.
- Mass von QR-Code und Schweizerkreuz (46 × 46 mm und 7 × 7 mm nur aus einer Nebenquelle, nicht übernommen).
- Bereich der QR-IID, Länge der SCOR, Prüfziffer-Verfahren: bleiben wie in [`geld-steuern.md`](geld-steuern.md) Abschnitt 1.
- paymentstandards.ch: nicht erreicht.

## 2. Bankdateien: camt.053 und camt.054

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Fassung | Swiss Payment Standards 2026, Implementation Guidelines Cash Management, Version 2.3 vom 20.02.2026, gültig ab 14.11.2026; deckt camt.052, camt.053 und camt.054 ab | [IG Cash Management 2026 de][six-cm26] · H (Auszug) | 28.11.2026 |
| Vorgängerin | SPS 2025, gültig ab 22.11.2025 (Fassung der Zahlungsdatei, 2.2) | [IG Credit Transfer 2025][six-ct25] · H (Auszug) | 28.11.2026 |
| Geplante Änderungen | der Konsultationsbericht nennt für Cash Management keine Anpassung | [Konsultationsbericht SPS 2026][six-cons26] · H (Auszug) | 28.11.2026 |
| Zahlung mit Referenz | die QR-Referenz oder die ISO-Referenz steht in `CdtrRefInf`; mit QR-IBAN wird immer Typ QRR gemeldet | [IG Cash Management 2026][six-cm26] · H (Auszug) | 28.11.2026 |
| Sammelbuchung | camt.054 dient für Gut- und Lastschriftanzeigen und für die Aufteilung von Sammelbuchungen; die Aufteilung läuft unabhängig von den Anzeigen; ein Eintrag verweist über den «Additional Information Indicator» auf höchstens **eine** camt.054 | [IG Cash Management 2026][six-cm26] · H (Auszug) | 28.11.2026 |
| Mitteilung | strukturiert (`Strd`) oder unstrukturiert, nicht beides; `Strd` höchstens 9000 Zeichen ohne Tags | [IG Cash Management 2026][six-cm26] · H (Auszug) | 28.11.2026 |
| Rückweisungen | ältere Fassungen (1.5, 1.6) meldeten Rejects im Zusatzfeld: 0 kein, 1 Reject, 5 Massenreject; für 2.3 **nicht geprüft** | [IG camt 1.6][six-camt16] · H (Auszug, alt) | 28.11.2026, unsicher |

### Nicht belegt

- ISO-20022-Schema-Version von camt.053 und camt.054 in der Fassung 2.3 (nicht abgelesen).
- Pfade der Felder für Betrag, Währung, Buchungs- und Valutadatum, Soll/Haben-Kennung, Konto, Bank-Referenz, Gegenpartei.
- Wie eine Rückweisung in camt.054 oder in einer Statusmeldung (pain.002) gemeldet wird; Code-Liste.
- Ob camt.054 für Gutschriften je Einzelzahlung oder je Sammelbuchung geliefert wird, hängt von der Bank ab; nicht belegt.

## 3. Zahlungsdatei: pain.001

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Fassung | Swiss Payment Standards 2026, Implementation Guidelines Credit Transfer, Version 2.3 vom 20.02.2026, gültig ab 14.11.2026; Business Rules 3.3 | [IG Credit Transfer 2026 de][six-ct26] · [Business Rules 2026][six-br26] · H (Auszug) | 28.11.2026 |
| Schema | ISO 20022 `pain.001.001.09` | [IG Credit Transfer 2026 en][six-ct26en] · H (Auszug) | 28.11.2026 |
| Zahlungsarten | D: Inland in CHF und EUR über SIC oder euroSIC (D in Fassung 2 für Instant, nur CHF auf IBAN, über «Local Instrument»); S: SEPA; X: Ausland und Fremdwährung im Inland; C: Bankcheck und PostCash | [Business Rules 2025][six-br25] · [IG 2.1.1][six-ct24en] · H (Auszug) | 28.11.2026 |
| Zahlungsmethode | `TRF` für D, S und X; `CHK` für C | [IG Credit Transfer 2026 en][six-ct26en] · H (Auszug) | 28.11.2026 |
| Referenz bei Zahlung | mit QR-IBAN ist `CdtrRefInf` Pflicht; erlaubt sind QRR, SCOR und NON; `Strd` höchstens 9000 Zeichen | [IG Credit Transfer 2026 de][six-ct26] · H (Auszug) | 28.11.2026 |

### Nicht belegt

- Pflichtfelder je Zahlungsart und Stufe (A, B, C), Feldlängen, Zeichensatz, Datumsformat, Schreibweise der Adresse.
- Ausführungsdatum und seine Grenzen, Sammelauftrag je Belastungskonto, Gebührenregelung.
- Gültigkeit der Fassung 2.2 neben 2.3 (Übergangszeit nicht belegt).

## 4. Kontenrahmen KMU

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Rechtsstellung | Kein Gesetz: das OR verlangt ordnungsgemässe Buchführung, schreibt aber keinen Kontenrahmen vor (OR 957a); der Kontenrahmen KMU ist eine Branchenübung und löste den Kontenrahmen Käfer ab | [KMU-Portal, Buchhaltung organisieren][kmu-org] · A (Auszug) | 28.11.2026 |
| Gliederung | Klassen 1 und 2 Bilanz, Klassen 3 bis 8 Erfolgsrechnung, Klasse 9 Abschluss | [KMU-Portal, Buchhaltung organisieren][kmu-org] · [Schulkontenrahmen KMU][kmu-schul] · A (Auszug), S | 28.11.2026, unsicher |
| Herausgeber | Das Standardwerk (Sterchi, Mattle, Helbling, 2. Auflage 2023, Verlag SKV) ist die Grundlage; Herausgeber des Kontenrahmens am Stand nicht bestätigt | [Schulkontenrahmen KMU][kmu-schul] · A (Verweis), S | 28.11.2026, nicht bestätigt |
| Bezeichnung der Klassen 3 bis 9, einzelne Konten | Klasse 3 Betriebsertrag, 4 Material- und Warenaufwand, 5 Personalaufwand, 6 übriger Betriebsaufwand, 7 betriebliche Nebenerfolge, 8 ausserordentlicher Erfolg, 9 Abschluss: so üblich beschrieben, aber **nicht an der Quelle gelesen** | S | 28.11.2026, nicht bestätigt |

Der Kontenplan der Suite ist ein **Richtwert** nach diesem Muster; der Betrieb oder seine Treuhand ändert ihn. Konten für Kasse, Bank, Forderungen, Vorsteuer, geschuldete MWST, Verbindlichkeiten und Löhne werden erst übernommen, wenn der Schulkontenrahmen gelesen ist.

### Nicht belegt

- Kontonummern und Namen der Konten für Rechnung (Forderungen, Erlös), Zahlung (Bank, Post), Kasse, Belege, MWST (Vorsteuer, geschuldete Steuer) und Löhne (Lohnaufwand, Sozialversicherungen, durchlaufende Posten).
- Name und Sitz der Herausgeberin.

## 5. MWST

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Sätze | Normalsatz 8,1 %, reduzierter Satz 2,6 %, Sondersatz Beherbergung 3,8 % seit 1.1.2024 (Art. 25 MWSTG); Sondersatz befristet bis 31.12.2027; vorher 7,7 %, 2,5 %, 3,7 % | [ESTV, Sätze][estv-saetze] · [Grundsätze der MWST][estv-grund] · A (Auszug) | 28.11.2026 |
| Abstimmung 29.11.2026 | Zusatzfinanzierung der 13. AHV-Rente über die MWST um 0,4 Prozentpunkte; nicht erhöht werden «gewisse alltägliche Güter wie Lebensmittel»; Inkrafttreten frühestens Anfang 2028; Ausgang am Stand dieser Datei **offen** (Urnengang am Folgetag); neue Sätze nicht belegt | [BSV][bsv-ahv] · [admin.ch][admin-ahv] · A (Auszug) | 28.11.2026 |
| Abrechnungsarten | effektive Methode, Saldosteuersatz, Pauschalsteuersatz | Abschnitt 2.1 in [`geld-steuern.md`](geld-steuern.md); Pauschalsteuersatz **nicht belegt** | 28.11.2026 |
| Perioden | effektiv vierteljährlich, Saldosteuersatz halbjährlich; Frist 60 Tage | wie in [`geld-steuern.md`](geld-steuern.md); Saldosteuersatz halbjährlich [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |
| Ziffer 200 | Gesamtumsatz: Entgelte inkl. Steuer aus allen Leistungen, mit befreiten und ausgenommenen, ohne Bezugsteuer (Ziffer 381) und ohne Nicht-Entgelte (Ziffern 900 und 910) | [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |
| Ziffer 299 | steuerbarer Gesamtumsatz = Ziffer 200 minus Ziffer 289; Grundlage der Steuerberechnung | [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |
| Satzzeilen | getrennt nach Satz und nach dem Datum der Leistung; die Ziffern 302 (Normalsatz) und 312 sowie 342 für die anderen Sätze: Zuordnung je Satzänderung **nicht gelesen** | [ESTV-Formular][estv-form-eff] · A (Auszug), unsicher | 28.11.2026, unsicher |
| Ziffer 400 | Vorsteuer auf Material- und Dienstleistungsaufwand | [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |
| Ziffer 900 | Nicht-Entgelte wie Subventionen und Tourismusabgaben; nie in Ziffer 200 | [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |
| Saldosteuersatz | Abrechnung des Bruttoumsatzes inkl. Steuer mal Satz, ohne Vorsteuerberechnung | [ESTV-Formular][estv-form-eff] · A (Auszug) | 28.11.2026 |

Die Vorbereitung füllt nur, was aus Belegen und Rechnungen folgt: Umsatz je Satz (Ziffern 200 bis 299), Steuer je Satz, Vorsteuer (400, 405) und Nicht-Entgelte (900, 910). Alles andere bleibt leer; die Abrechnung reicht der Betrieb selbst ein.

### Nicht belegt

- Amtliche Liste aller Ziffern der Formulare 2026 (effektiv, Saldosteuersatz) mit Nummer und Name; die Auszüge stammen aus Formularen von 2024 und älter.
- Ziffern der Pauschalsteuersatz-Abrechnung; Bedingungen und Sätze.
- Ziffern 405, 410 und 415 ff. im Wortlaut; Ziffer 381.
- Sätze nach der Abstimmung (Ausgang offen).

## 6. Buchführung und Abschluss

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Einnahmen-Ausgaben-Rechnung | Einzelunternehmen und Personengesellschaften unter 500'000 Franken Umsatz: Einnahmen, Ausgaben, Vermögenslage (OR 957 Abs. 2) | [`geld-steuern.md`](geld-steuern.md) Abschnitt 3 · A | 24.11.2026 |
| Doppelte Buchhaltung und Abschluss | ab 500'000 Franken, ferner GmbH, AG, Genossenschaft; Abschluss besteht aus Bilanz, Erfolgsrechnung und Anhang (OR 958 Abs. 2); für kleine Betriebe Anhang nach Gesetz in kurzer Form: Umfang **nicht gelesen** | [OR][or] · A* | 28.11.2026, unsicher |
| Integrität | veränderbare Träger nur mit technischen Verfahren (etwa digitale Signatur) und unverfälschbar nachweisbarem Zeitpunkt der Speicherung (etwa Zeitstempel); veränderbar heisst: Änderung oder Löschung ohne Nachweis möglich (GeBüV Art. 9) | [GeBüV][gebuev-pdf] · [ESTV-Merkblatt][estv-merk] · A (Auszug) | 28.11.2026 |
| ElDI-V | die ESTV verweist neben GeBüV Art. 9 auf die Verordnung des EFD über elektronische Daten und Informationen (SR 641.201.511); Inhalt nicht gelesen | [ESTV-Merkblatt][estv-merk] · A (Auszug) | 28.11.2026 |
| Ordnungsmässigkeit | richtet sich nach anerkannten Standards der Rechnungslegung, soweit Gesetz und Verordnung nichts anderes sagen (GeBüV Art. 3 Abs. 3 in der Fassung 2013, Zählung nicht bestätigt) | [GeBüV][gebuev-pdf] · A (Auszug), unsicher | 28.11.2026, unsicher |
| Aufbewahrung | 10 Jahre, MWST ebenso (siehe [`geld-steuern.md`](geld-steuern.md) Abschnitt 3) | A | 24.11.2026 |

### Nicht belegt

- Mindestinhalt von Bilanz, Erfolgsrechnung und Anhang nach OR 959 bis 959c für kleine Betriebe; die Gliederungsvorschriften nach OR 959a, 959b.
- Aktuelle Fassung der GeBüV (der Auszug nennt Stand 1.1.2013) und deren Revision.
- Mindestinhalt eines Kassenbuchs und einer Einnahmen-Ausgaben-Rechnung ausser dem Satz oben.

## Folgen für die Plattform

- Die Fassung der IG, die Fassung der Swiss Payment Standards und die MWST-Sätze sind **datierte Stammdaten** («gültig ab»); 14.11.2026 ist das Datum der neuen Fassungen; Übergangszeit der QR-IG bis November 2027.
- Bankdateien lesen nur über Datei, die die Person selbst lädt ([S-08](../entscheide.md)); ohne die Felder aus Abschnitt 2 (nicht belegt) wird kein Leser gebaut.
- Eine Zahlungsdatei (pain.001) wird erst gebaut, wenn die Pflichtfelder aus Abschnitt 3 am Dokument gelesen sind.
- Der Kontenplan der Buchungssätze ist ein änderbarer Richtwert; die MWST-Vorbereitung füllt nur die Ziffern aus Abschnitt 5, die belegt sind.
- **Vor dem Einbau lesen:** jede Zeile mit «Auszug», «unsicher» oder «nicht bestätigt», sobald die Quellen erreichbar sind.

## Quellen

[six-ig24]: https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/ig-qr-bill-v2.4-de.pdf
[six-ig24en]: https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/ig-qr-bill-v2.4-en.pdf
[six-style]: https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/style-guide-qr-bill-de.pdf
[six-iid]: https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/qr-iid-iban-en.pdf
[six-cm26]: https://www.six-group.com/dam/download/banking-services/standardization/sps/ig-cash-management-sps-2026-de.pdf
[six-camt16]: https://www.six-group.com/dam/download/banking-services/interbank-clearing/de/standardization/iso/swiss-recommendations/archives/implementation-guidelines-cm/implementation-guidelines-camt_v1_6.pdf
[six-cons26]: https://www.six-group.com/dam/download/banking-services/standardization/consultation/consultation-report-sps2026-en.pdf
[six-ct25]: https://www.six-group.com/dam/download/banking-services/standardization/sps/ig-credit-transfer-sps-2025-de.pdf
[six-ct26]: https://www.six-group.com/dam/download/banking-services/standardization/sps/ig-credit-transfer-sps-2026-de.pdf
[six-ct26en]: https://www.six-group.com/dam/download/banking-services/standardization/sps/ig-credit-transfer-sps-2026-en.pdf
[six-ct24en]: https://www.six-group.com/dam/download/banking-services/standardization/sps/ig-credit-transfer-sps2024-2.1.1-en.pdf
[six-br26]: https://www.six-group.com/dam/download/banking-services/standardization/sps/business-rules-sps-2026-de.pdf
[six-br25]: https://www.six-group.com/dam/download/banking-services/standardization/sps/business-rules-sps-2025-en.pdf
[kmu-org]: https://www.kmu.admin.ch/kmu/de/home/praktisches-wissen/finanzielles/buchhaltung-und-revision/jahresabschluesse/revisionsstelle/wie-man-seine-buchhaltung-organisiert.html
[kmu-schul]: https://www.kmu.admin.ch/dam/de/sd-web/Q2HAXEngBfiW/schulkontenrahmen-kmu.pdf
[estv-saetze]: https://www.estv.admin.ch/estv/de/home/mehrwertsteuer/mwst-steuersaetze.html
[estv-grund]: https://www.estv.admin.ch/dam/estv/de/dokumente/estv/steuersystem/dossier-steuerinformationen/d/d-grundsaetze-der-mehrwertsteuer.pdf.download.pdf/d-grundsaetze-der-mehrwertsteuer.pdf
[estv-form-eff]: https://www.estv2.admin.ch/mwst/formulare/mwst-form-abr-muster-2024-4470-eff-de.pdf
[estv-merk]: https://www.kmu.admin.ch/dam/kmu/de/dokumente/savoir-pratique/Financement/buchfuehrung-und-rechnungsstellung.pdf.download.pdf/605-525-16_d.pdf
[bsv-ahv]: https://www.bsv.admin.ch/de/abstimmung-13-ahv-rente
[admin-ahv]: https://www.admin.ch/de/ahv-zusatzfinanzierung
[or]: https://www.fedlex.admin.ch/eli/cc/27/317_321_377/de
[gebuev]: https://www.fedlex.admin.ch/eli/cc/2002/248/de
[gebuev-pdf]: https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2002/216/20130101/de/pdf-a/fedlex-data-admin-ch-eli-cc-2002-216-20130101-de-pdf-a.pdf
