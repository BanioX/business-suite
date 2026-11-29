# Zahlungsverkehr, Kontenrahmen und MWST-Vorbereitung

Fakten für Welle 2 (QR-Rechnung, Zahlungseingang aus Bankdateien, Zahlungsdatei, Buchungssätze, MWST-Vorbereitung); Auftrag [F-01](../auftraege/f-01-fakten-zahlungsverkehr.md), Anlass [S-30](../entscheide.md). Ergänzt [`geld-steuern.md`](geld-steuern.md); Marken A, A*, H, V, S wie dort.

- **Stand:** 28.11.2026, zweiter Anlauf am selben Tag.
- **«geöffnet»** in der Spalte «geprüft am» heisst: das Dokument selbst wurde am 28.11.2026 geladen und gelesen (PDF der Herausgeberin oder der Behörde, bei ESTV die Seite). «Auszug» heisst: nur Suchauszug, nicht gelesen; «unsicher» heisst: nicht bestätigt.
- **Nicht erreichbar:** `estv2.admin.ch` (die ESTV-Formulare als PDF), `fedlex.data.admin.ch` und `paymentstandards.ch`; das Abrechnungsformular der MWST ist darum nur über Suchauszüge belegt.
- **Kein Steuer- und kein Rechtsrat.** Die App bereitet vor und erinnert, sie rechnet nie die Abrechnung und beurteilt nie.

## 1. QR-Rechnung

Quelle der Elemente: [IG QR-Rechnung 2.4][six-ig24], Tabelle 8 und Kapitel 4 und 6. Version 2.4 vom 24.02.2026, gültig ab 14.11.2026; 2.3 bleibt bis November 2027 gültig (siehe [`geld-steuern.md`](geld-steuern.md)).

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Zeichensatz | UTF-8, Teilmenge: Basic-Latin U+0020 bis U+007E, Latin1-Supplement U+00A0 bis U+00FF, Latin Extended-A U+0100 bis U+017F, dazu Ș ș Ț ț; Header-Coding fix `1`. «numerisch» 0 bis 9, «alphanumerisch» A bis Z, a bis z, 0 bis 9, «dezimal» 0 bis 9 und «.» | [IG 2.4][six-ig24] Kap. 4.1 · H | 28.11.2026, geöffnet |
| Zeilen | Elemente durch Zeilenschaltung getrennt (CR+LF oder LF, im Dokument einheitlich); jedes Element muss vorhanden sein, leer mit einer Zeilenschaltung; nach dem letzten Element keine; Längen sind Höchstlängen, kein Auffüllen; höchstens **997 Zeichen** inklusive Trennzeichen | [IG 2.4][six-ig24] Kap. 4.1.3, 4.1.4, 6.2 · H | 28.11.2026, geöffnet |
| Kopf | `QRType` = «SPC» (3), `Version` = «0200» (4, fix), `Coding` = «1» (1) | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Konto | `IBAN` 21 alphanumerische Zeichen ohne Leerschläge, nur CH oder LI; Pflicht | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Zahlungsempfänger (`Cdtr`) | Adresstyp «S» (Pflicht, 1); `Name` höchstens 70 (Pflicht); `StrtNmOrAdrLine1` höchstens 70 (optional); `BldgNbOrAdrLine2` höchstens 16 (optional); `PstCd` höchstens 16 und `TwnNm` höchstens 35 (je Pflicht, ohne vorangestellten Landescode); `Ctry` 2 Zeichen ISO 3166-1 (Pflicht) | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Endgültiger Zahlungsempfänger (`UltmtCdtr`) | die ganze Gruppe bleibt leer (nur Zeilenschaltungen) | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Betrag und Währung | `Amt` optional, ohne führende Nullen, Punkt als Dezimaltrennzeichen, 2 Nachkommastellen, höchstens 12 Stellen inklusive Punkt, von 0.01 bis 999'999'999.99; `Ccy` nur «CHF» oder «EUR» (Pflicht) | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Zahlungspflichtiger (`UltmtDbtr`) | optionale Gruppe; wenn gefüllt, dieselben Felder und Längen wie `Cdtr` (`AdrTp` «S», `Name` 70, Strasse 70, Hausnummer 16, `PstCd` 16, `TwnNm` 35, `Ctry` 2); ganz leer lassen ist zulässig | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| Referenz (`RmtInf`) | `Tp` höchstens 4: «QRR» (mit QR-IBAN, nur CHF), «SCOR» oder «NON» (mit IBAN); `Ref`: QRR genau 27 numerische Stellen, Modulo 10 rekursiv (27. Stelle); SCOR 5 bis 25 alphanumerische Zeichen, «RF» + Prüfziffern an Stelle 3 und 4, Modulo 97-10; bei «NON» bleibt `Ref` leer | [IG 2.4][six-ig24] Tab. 8, Anhang B · H | 28.11.2026, geöffnet |
| Mitteilung, Rechnungsinformationen | `Ustrd` höchstens 140; `Ustrd` und `StrdBkgInf` (Rechnungsinformationen) zusammen höchstens 140; Trailer «EPD» (3, Pflicht); `AltPmt` bis zu zweimal, je höchstens 100 Zeichen | [IG 2.4][six-ig24] Tab. 8 · H | 28.11.2026, geöffnet |
| QR-IID, QR-IBAN | QR-IID nur 30000 bis 31999; QR-IBAN nur für Zahlungseingänge und nur in CHF, nicht für Zahlungen zulasten | [IG 2.4][six-ig24] Kap. 2.8, 2.10 · H | 28.11.2026, geöffnet |
| Fehlerkorrektur, Grösse | Fehlerkorrekturstufe «M»; Version höchstens 25 (117 × 117 Module); Modul mindestens 0,4 mm | [IG 2.4][six-ig24] Kap. 6 · H | 28.11.2026, geöffnet |
| Mass des Codes | Swiss QR Code **46 × 46 mm** ohne Ruhezone, immer in der kleinsten Version erzeugt und skaliert (Vektor); Schweizerkreuz **7 × 7 mm** mittig; Ruhezone mindestens 4 Module (1,6 mm), nach Gestaltung 5 mm | [IG 2.4][six-ig24] Kap. 6.3, 6.4 · H | 28.11.2026, geöffnet |
| Leerfelder (Zahlteil) | ohne Zahlungspflichtigen: farbloses Feld 65 × 25 mm mit schwarzen Eckmarken (0,75 pt); ohne Betrag: 40 × 15 mm. Empfangsschein: 52 × 20 mm und 30 × 10 mm | [Style Guide][six-style] · H | 28.11.2026, geöffnet |
| Trennung | Papier: Perforation zwischen Rechnungsangaben und Zahlteil und zwischen Zahlteil und Empfangsschein; als PDF: Linien und Scherensymbol, alternativ der Hinweis «Vor der Einzahlung abzutrennen» oberhalb der Linie | [Style Guide][six-style] · H | 28.11.2026, geöffnet |
| Vorlage «nicht zur Zahlung» | Betrag 0.00 und die Mitteilung «NICHT ZUR ZAHLUNG VERWENDEN» (fr, it, en je eigener Text) | [IG 2.4][six-ig24] Kap. 4.4 · H | 28.11.2026, geöffnet |
| EUR | QR-Rechnungen in EUR werden spätestens nach November 2027 als SEPA-Überweisung abgewickelt; Weitergabe der Zusatzdaten dann nicht gewährleistet | [IG 2.4][six-ig24] Fussnote Kap. 4.3 · H | 28.11.2026, geöffnet |
| Schriftgrössen | siehe erster Anlauf: Zahlteil 6 bis 10 pt, Titel 11 pt fett, Empfangsschein 6 pt fett und 8 pt | [Style Guide][six-style] · H | 28.11.2026, geöffnet |

### Nicht belegt

- Syntax der Rechnungsinformationen (`StrdBkgInf`, Struktur der Swico-Empfehlung): verweist auf eine andere Stelle der Herausgeberin; nicht gelesen.
- Änderungen von 2.4 im Wortlaut (Kapitel «Informationsbereich»).
- paymentstandards.ch nicht erreichbar; die Seite von SIX ist die Quelle.

## 2. Bankdateien: camt.053 und camt.054

Quelle: [IG Cash Management 2026][six-cm26], Version 2.3 vom 20.02.2026, gültig ab 14.11.2026.

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Schemas | `camt.053.001.08` (BankToCustomerStatement) und `camt.054.001.08` (BankToCustomerDebitCreditNotification), ISO Release 2019 | [IG CM 2026][six-cm26] Kap. 1 und 4 · H | 28.11.2026, geöffnet |
| Aufbau | A-Level Group Header, B-Level Statement (Konto, Salden), C-Level Entry (`Ntry`, 0..n), D-Level `NtryDtls` mit `TxDtls` (0..n) und `Btch` (0..1) | [IG CM 2026][six-cm26] Kap. 4.1 · H | 28.11.2026, geöffnet |
| Buchung (`Ntry`) | `Amt` (1..1, Pflicht; Betrag und Währung), `CdtDbtInd` (CRDT oder DBIT, Pflicht), `RvslInd` (0..1; CRDT mit TRUE = Rückbuchung einer Belastung), `Sts/Cd` (Pflicht), `BookgDt/Dt` (0..1, bei QR immer geliefert), `ValDt/Dt` (0..1, bei QR immer geliefert), `AcctSvcrRef` (0..1; Referenz der Bank), `BkTxCd` mit `Domn/Cd`, `Fmly/Cd`, `SubFmlyCd` (Pflicht) | [IG CM 2026][six-cm26] Kap. 4.1 · H | 28.11.2026, geöffnet |
| Sammelbuchung | `NtryRef` wird bei QR-IBAN und bei IBAN mit SCOR immer geliefert; Varianten: 1 QR-IBAN; 2 QR-IBAN und die ersten 6 Stellen der QR-Referenz; 3 IBAN; 4 IBAN und Stellen 5 bis 10 der Creditor Reference. `Btch` trägt `MsgId`, `PmtInfId`, `NbOfTxs`, `TtlAmt`. `AddtlInfInd` im Eintrag verweist auf eine getrennte camt.054 mit den Einzelheiten (höchstens eine) | [IG CM 2026][six-cm26] Kap. 4.1.4 bis 4.1.6 · H | 28.11.2026, geöffnet |
| Zahlung mit Referenz | in `TxDtls/RmtInf/Strd/CdtrRefInf`: `Tp/CdOrPrtry/Prtry` = «QRR» (bei QR-IBAN immer), `Tp/CdOrPrtry/Cd` = «SCOR» (bei IBAN mit Creditor Reference), Wert in `Ref` (0..1) | [IG CM 2026][six-cm26] Kap. 4.1.7 · H | 28.11.2026, geöffnet |
| Mitteilung | `RmtInf/Ustrd` (0..n) bei IBAN ohne SCOR trägt die Mitteilung aus dem QR-Code; bei QR-IBAN oder SCOR stehen die Zusatzangaben in `AddtlRmtInf` (0..3) | [IG CM 2026][six-cm26] Kap. 4.1.7 · H | 28.11.2026, geöffnet |
| Referenzen der Zahlung | `Refs`: `MsgId`, `AcctSvcrRef`, `PmtInfId`, `InstrId`, `EndToEndId` (Kundenreferenz aus dem Auftrag), `UETR`, `TxId` | [IG CM 2026][six-cm26] Kap. 4.1.7 · H | 28.11.2026, geöffnet |
| Rückweisung, Rückgabe | Return und Reject entstehen im Interbankverkehr (pacs.004, pacs.002); in der camt-Meldung als Buchung in Gegenrichtung (`RvslInd`) mit `TxDtls/RtrInf` (Ursprungs-Code `OrgnlBkTxCd`, Auslöser `Orgtr`, Grund `Rsn/Cd`, `AddtlInf`); nicht jede Bank folgt dieser Logik bei allen Typen | [IG CM 2026][six-cm26] Kap. 3.10, 4.1.7 · H | 28.11.2026, geöffnet |
| Zeichensatz | wie bei pain.001: Unicode-Teilmenge Latin (Kapitel 3.1) | [IG CM 2026][six-cm26] Kap. 3.1 · H | 28.11.2026, geöffnet |
| Vorgängerin | SPS 2025, gültig ab 22.11.2025 | [Suchauszug][six-ct25] · H | 28.11.2026, Auszug |

### Nicht belegt

- Salden (`Bal`) und Kontoauszugsnummern im Einzelnen; camt.052.
- Bank-Transaktionscodes (Liste der Domain-, Family- und SubFamily-Codes).
- pain.002 (Statusbericht, getrenntes Dokument): Codes nicht gelesen.
- Welche Bank camt.054 je Einzelzahlung oder je Sammelbuchung liefert: bankabhängig.

## 3. Zahlungsdatei: pain.001

Quelle: [IG Credit Transfer 2026][six-ct26], Version 2.3 vom 20.02.2026, gültig ab 14.11.2026; Schema `pain.001.001.09`; Statusbericht `pain.002.001.10`; Business Rules 3.3.

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Zeichensatz | wie QR-Code: Basic-Latin, Latin1-Supplement, Latin Extended-A, dazu Ș ș Ț ț und € (U+20AC); nicht zugelassene Zeichen führen zur Abweisung; Escapes: `&` und `<` nur als `&amp;` und `&lt;` | [IG CT 2026][six-ct26] Kap. 3.1 · H | 28.11.2026, geöffnet |
| Referenzelemente | `MsgId`, `PmtInfId`, `InstrId`, `EndToEndId` nur A bis Z, a bis z, 0 bis 9, Leerzeichen und `' ( ) + , - . / : ?`; nicht mit Leerzeichen oder «/» beginnen, nicht mit «/» enden, nie «//» | [IG CT 2026][six-ct26] Kap. 3.2 · H | 28.11.2026, geöffnet |
| Gruppe (A-Level) | `MsgId` (Pflicht, eindeutig; Duplikatsprüfung), `CreDtTm` (Pflicht), `NbOfTxs` (Pflicht, falsch heisst ganze Meldung abgewiesen), `CtrlSum` (empfohlen), `InitgPty` (Pflicht; mindestens `Nm` oder `Id`) | [IG CT 2026][six-ct26] Kap. 4 · H | 28.11.2026, geöffnet |
| Zahlungsgruppe (B-Level) | `PmtInfId` (Pflicht, in der Meldung eindeutig), `PmtMtd` (Pflicht, nur TRF; bei Zahlungsart C nur CHK), `ReqdExctnDt` (Pflicht), `Dbtr` (Pflicht), `DbtrAcct` (Pflicht, IBAN empfohlen), `DbtrAgt` (Pflicht, BIC empfohlen); `CdtTrfTxInf` (1..n, Pflicht) | [IG CT 2026][six-ct26] Kap. 4 · H | 28.11.2026, geöffnet |
| Zahlung (C-Level) | `EndToEndId` (Pflicht), `InstrId` (empfohlen), `Amt` (Pflicht, `InstdAmt`; pro Währung ein B-Level), `Cdtr` (Pflicht), `CdtrAcct` (bedingt, bei Zahlungsart C nicht), `CdtrAgt` (bedingt), `RmtInf` (optional) | [IG CT 2026][six-ct26] Kap. 4 · H | 28.11.2026, geöffnet |
| Betrag | Zahlungsart D, Version 1: nur CHF oder EUR (EUR bis November 2027), 0.01 bis 9'999'999'999.99; Version 2 (Instant): nur CHF | [IG CT 2026][six-ct26] Kap. 4 · H | 28.11.2026, geöffnet |
| Zahlungsarten | D Inland (V1 Zahlung, V2 Instant), S SEPA, X Ausland und Fremdwährung, C Bankcheck und PostCash; Zuordnung nach `PmtMtd`, `SvcLvl` = SEPA, Konto-IBAN CH oder LI, Währung, `LclInstrm` INST oder ITP; Service Level darf bei D, X, C nicht SEPA sein; Währung S: EUR | [IG CT 2026][six-ct26] Kap. 3.15 · H | 28.11.2026, geöffnet |
| Referenz im Auftrag | mit QR-IBAN: `Ustrd` darf nicht, `Strd` (mit `CdtrRefInf`) muss geliefert werden; sonst `Ustrd` höchstens 140 Zeichen, einmal; `Strd` höchstens 9000 Zeichen ohne Tags | [IG CT 2026][six-ct26] Kap. 4 · H | 28.11.2026, geöffnet |

### Nicht belegt

- Ausführungsdatum im Einzelnen (Grenzen in der Vergangenheit und Zukunft), Gebührenregelung `ChrgBr` je Art.
- Pflichtfelder der Zahlungsart X und C ausser den Zeilen oben; Adresse des Zahlungsempfängers (Pflicht je Land).
- Geltung der Fassung 2.2 neben 2.3 (Übergang nicht gefunden).

## 4. Kontenrahmen KMU

Herausgeber ist ein Fachverband des Rechnungswesens; das Buch «Der Schweizer Kontenrahmen KMU» erscheint in einem Fachverlag (Namen von Personen und Firmen nennt dieses öffentliche Repo nicht, CLAUDE.md Regel 6). Die «offizielle Schulversion» liegt als PDF auf dem KMU-Portal des Bundes ([Schulkontenrahmen][kmu-schul]); sie darf nur wörtlich nicht vervielfältigt werden, darum nennt diese Datei nur Nummern und Namen der Konten als Richtwert. Die Autoren halten fest: Einzelkonten dürfen weggelassen oder ergänzt werden, die Struktur muss erhalten bleiben. Kein Gesetz schreibt den Kontenrahmen vor ([KMU-Portal][kmu-org]).

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Klassen | 1 Aktiven; 2 Passiven; 3 Betrieblicher Ertrag aus Lieferungen und Leistungen; 4 Aufwand für Material, Handelswaren, Dienstleistungen und Energie; 5 Personalaufwand; 6 Übriger betrieblicher Aufwand, Abschreibungen, Finanzergebnis; 7 Betrieblicher Nebenerfolg; 8 Betriebsfremder, ausserordentlicher Erfolg und direkte Steuern; 9 Abschluss | [Schulkontenrahmen][kmu-schul] · A (Verweis des Bundes), H | 28.11.2026, geöffnet |
| Kasse, Bank | 1000 Kasse; 1020 Bankguthaben; 1045 Kreditkarten und Debitkarten | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Forderungen | 1100 Forderungen aus Lieferungen und Leistungen (Debitoren); 1109 Wertberichtigungen dazu | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Vorsteuer | 1170 Vorsteuer MWST auf Material, Waren, Dienstleistungen, Energie (Klasse 4); 1171 Vorsteuer MWST auf Investitionen und übrigen Betriebsaufwand (Klassen 1 und 5 bis 8) | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Verbindlichkeiten | 2000 Verbindlichkeiten aus Lieferungen und Leistungen (Kreditoren); 2030 Anzahlungen von Dritten; 2100 Bankverbindlichkeiten | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Geschuldete MWST | 2200 Umsatzsteuer; 2201 Abrechnungskonto MWST; 2270 Sozialversicherungen und Vorsorgeeinrichtungen | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Erlös | 3000 Produktionserlöse; 3200 Handelserlöse; 3400 Dienstleistungserlöse; 3600 Übrige Erlöse; 3800 Erlösminderungen; 3805 Verluste Forderungen; 3809 MWST Saldosteuersatz | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Aufwand | 4000 Materialaufwand Produktion; 4200 Handelswarenaufwand; 4400 Aufwand für bezogene Dienstleistungen; 5000 Lohnaufwand; 5700 Sozialversicherungsaufwand; 5800 Übriger Personalaufwand; 6000 Raumaufwand; 6200 Fahrzeug- und Transportaufwand; 6500 Verwaltungsaufwand; 6600 Werbeaufwand; 6900 Finanzaufwand; 6950 Finanzertrag | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Eigenkapital Einzelunternehmen | 2800 Eigenkapital zu Beginn; 2820 Kapitalanlagen und Kapitalrückzüge; 2850 Privat; 2891 Jahresgewinn oder Jahresverlust | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |
| Abschluss | 9200 Jahresgewinn oder Jahresverlust; 8900 Direkte Steuern | [Schulkontenrahmen][kmu-schul] | 28.11.2026, geöffnet |

Der Kontenplan der Suite ist ein **Richtwert** nach diesem Muster; der Betrieb oder seine Treuhand ändert ihn.

### Nicht belegt

- Konten für durchlaufende Posten bei Löhnen (Quellensteuer: 2209 ist belegt; Lohn-Vorschüsse: 1140 nur als «Vorschüsse und Darlehen»); die vollständige Gliederung der Klassen 5 und 6 unterhalb der genannten Konten.
- Einzelkonten der Branchen (Facility, Maler und so weiter): der Rahmen zeigt nur die Hauptgruppen.

## 5. MWST

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Sätze | Normalsatz 8,1 %, reduzierter Satz 2,6 %, Sondersatz für Beherbergung 3,8 % «aktuell geltend» | [ESTV, Sätze][estv-saetze] · A | 28.11.2026, geöffnet |
| Abstimmung 29.11.2026 | Normalsatz würde um 0,4 Prozentpunkte steigen, frühestens Anfang 2028; Ausgang am Stand dieser Datei offen (Abstimmungstag ist der Folgetag) | [BSV][bsv-ahv] · [admin.ch][admin-ahv] · A | 28.11.2026, Auszug |
| Saldosteuersatz: Grenzen | steuerbarer Jahresumsatz inkl. Steuer höchstens 5,024 Mio. Franken **und** geschuldete Steuer höchstens 108'000 Franken im Jahr; im ersten Jahr und vor dem Wechsel von der effektiven Methode gelten je nach Satz tiefere Umsatzgrenzen (Satz 3,0 %: 3,60 Mio.; 3,7 %: 2,92 Mio.; 4,5 %: 2,40 Mio.; 5,3 %: 2,04 Mio.; 6,2 %: 1,74 Mio.) | [ESTV, SSS und PSS][estv-sss-pss] · A | 28.11.2026, geöffnet (schliesst den Punkt «nicht bestätigt» aus [`geld-steuern.md`](geld-steuern.md)) |
| Saldosteuersatz: Berechnung | Steuer = Bruttoumsatz (inkl. Steuer) mal bewilligter Satz; mehr als zwei Sätze möglich, ein Satz je Tätigkeit über 10 % des steuerbaren Gesamtumsatzes; zusätzliche Tätigkeit direkt in der Abrechnung beantragen; Tätigkeiten in der Buchhaltung getrennt erfassen | [ESTV, SSS ab 2025][estv-sss] · A | 28.11.2026, geöffnet |
| Pauschalsteuersatzmethode | gleiche Berechnung mit bewilligtem Pauschalsteuersatz; Wechsel über das ESTV-Portal («Abrechnungsmodalitäten»), Korrekturen beim Wechsel; Abrechnung in der Regel vierteljährlich; wer sie anwenden darf, nicht gelesen | [ESTV, SSS und PSS][estv-sss-pss] · [ESTV, PSS ab 2025][estv-pss] · A | 28.11.2026, geöffnet (Voraussetzungen unsicher) |
| Jährliche Abrechnung | seit 1.1.2025 auf Antrag bis 5'005'000 Franken Jahresumsatz | [ESTV, jährliche Abrechnung][estv-jahr] · A | 28.11.2026, geöffnet |
| Ziffer 200 | Gesamtumsatz: Entgelte inkl. Steuer aus allen Leistungen, mit befreiten und ausgenommenen, ohne Bezugsteuer (Ziffer 381) und ohne Nicht-Entgelte (Ziffern 900 und 910) | [ESTV-Formular][estv-form-eff] (Muster 2024) · A | 28.11.2026, Auszug |
| Ziffer 299 | steuerbarer Gesamtumsatz = Ziffer 200 minus Ziffer 289 | [ESTV-Formular][estv-form-eff] · A | 28.11.2026, Auszug |
| Ziffer 400 | Vorsteuer auf Material- und Dienstleistungsaufwand | [ESTV-Formular][estv-form-eff] · A | 28.11.2026, Auszug |
| Ziffer 900 | Nicht-Entgelte wie Subventionen und Tourismusabgaben | [ESTV-Formular][estv-form-eff] · A | 28.11.2026, Auszug |
| Satzzeilen | getrennt nach Satz und Zeitraum; Zuordnung der Ziffern 302, 312, 342 zu Sätzen aus einem älteren Muster: **unsicher** | [ESTV-Formular][estv-form-eff] · A | 28.11.2026, unsicher |

Die Vorbereitung füllt nur, was aus Belegen und Rechnungen folgt: Umsatz je Satz und Zeitraum, Steuer je Satz, Vorsteuer und Nicht-Entgelte. Alles andere bleibt leer; die Abrechnung reicht der Betrieb selbst im Portal der ESTV ein.

### Nicht belegt

- Formular der Abrechnung für 2026 mit allen Ziffern (die PDF liegen auf einem nicht erreichbaren Host); Ziffern 405 bis 415 und 381.
- Pauschalsteuersatz: Berechtigte, Sätze, Ziffern.
- Ausgang der Abstimmung; Sätze danach.

## 6. Buchführung und Abschluss

Quelle: [OR][or-pdf] in der Fassung vom 1. Oktober 2026 (PDF geöffnet) und [GeBüV][gebuev-pdf] (Fassung vom 1. Januar 2013, die neueste, die die Behörde unter dieser Adresse lieferte).

| Fakt | Wert | Quelle | geprüft am |
| --- | --- | --- | --- |
| Einnahmen-Ausgaben-Rechnung | Einzelunternehmen und Personengesellschaften mit weniger als 500'000 Franken Umsatzerlös im letzten Geschäftsjahr; Vereine und Stiftungen ohne Handelsregisterpflicht; Inhalt: Einnahmen, Ausgaben, Vermögenslage; Grundsätze ordnungsmässiger Buchführung sinngemäss (OR 957 Abs. 2 und 3) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Buchführung und Rechnungslegung | ab 500'000 Franken Umsatzerlös und für juristische Personen (OR 957 Abs. 1); Buchführung folgt den Grundsätzen: vollständig, wahrheitsgetreu, systematisch; Belegnachweis; Klarheit; Zweckmässigkeit; Nachprüfbarkeit (OR 957a Abs. 2) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Hauptbuch (GeBüV Art. 1) | Konten (sachlogisch) und Journal (chronologisch) als Hauptbuch; Hilfsbücher je nach Geschäft, namentlich Lohn-, Debitoren- und Kreditorenbuchhaltung und Warenbestände | [GeBüV][gebuev-pdf] · A | 28.11.2026, geöffnet |
| Jahresrechnung | Geschäftsbericht mit Bilanz, Erfolgsrechnung und Anhang; innert 6 Monaten nach Ende des Geschäftsjahres zu erstellen und zu genehmigen, vom Vorsitzenden und der zuständigen Person zu unterzeichnen (OR 958 Abs. 2 und 3); Vorjahreswerte angeben (958d Abs. 2) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Verzicht auf zeitliche Abgrenzung | bei Nettoerlösen oder Finanzerträgen bis 100'000 Franken darf auf Ausgaben und Einnahmen abgestellt werden (OR 958b Abs. 2) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Mindestgliederung Bilanz (OR 959a) | Aktiven: flüssige Mittel und kurzfristig gehaltene Aktiven mit Börsenkurs; Forderungen aus Lieferungen und Leistungen; übrige kurzfristige Forderungen; Vorräte und nicht fakturierte Dienstleistungen; aktive Rechnungsabgrenzungen; Finanzanlagen; Beteiligungen; Sachanlagen; immaterielle Werte; nicht einbezahltes Kapital. Passiven: Verbindlichkeiten aus Lieferungen und Leistungen; kurzfristige verzinsliche; übrige kurzfristige; passive Rechnungsabgrenzungen; langfristige verzinsliche; übrige langfristige; Rückstellungen; Eigenkapital je Rechtsform; Jahresgewinn oder -verlust | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Mindestgliederung Erfolgsrechnung (OR 959b Abs. 2) | Produktionserfolgsrechnung: Nettoerlöse; Bestandesänderungen; Materialaufwand; Personalaufwand; übriger betrieblicher Aufwand; Abschreibungen; Finanzaufwand und -ertrag; betriebsfremder Aufwand und Ertrag; ausserordentlicher Aufwand und Ertrag; direkte Steuern; Jahresgewinn oder -verlust | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Anhang | Einzelunternehmen und Personengesellschaften dürfen auf den Anhang verzichten, solange sie nicht nach den Vorschriften für grössere Unternehmen rechnen müssen; verlangte Zusatzangaben stehen dann in Bilanz oder Erfolgsrechnung (OR 959c Abs. 3) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Aufbewahrung | 10 Jahre ab Ende des Geschäftsjahres; Geschäftsbericht und Revisionsbericht schriftlich und unterzeichnet; Bücher und Belege auf Papier oder elektronisch, wenn die Übereinstimmung gewährleistet und jederzeit lesbar (OR 958f) | [OR][or-pdf] · A | 28.11.2026, geöffnet |
| Integrität (GeBüV Art. 3, 9) | Bücher und Belege dürfen sich nicht ändern lassen, ohne dass sich dies feststellen lässt; veränderbare Träger nur mit technischem Verfahren (etwa digitale Signatur), unverfälschbar nachweisbarem Speicherzeitpunkt (etwa Zeitstempel), Einhaltung weiterer Vorschriften und dokumentierten Abläufen samt aufbewahrten Protokollen; als veränderbar gelten Träger mit Änderung ohne Nachweis, auch Fest- und Wechselplatten und solid state-Speicher | [GeBüV][gebuev-pdf] · A | 28.11.2026, geöffnet |
| Weitere Pflichten (GeBüV Art. 4 bis 10) | Dokumentation der Abläufe, bleibt so lange aufbewahrt wie die Bücher; sorgfältig, geordnet, geschützt aufbewahren; Einsicht innert angemessener Frist, auch ohne Hilfsmittel lesbar; Archiv getrennt oder gekennzeichnet, Zugriffe aufzeichnen; Träger regelmässig prüfen; Datenmigration protokolliert und mit den Daten aufbewahrt | [GeBüV][gebuev-pdf] · A | 28.11.2026, geöffnet |

### Nicht belegt

- ob die GeBüV-Fassung 2013 noch die geltende ist (die Behörde lieferte unter dieser Adresse keine neuere);
- die ElDI-V (SR 641.201.511) im Wortlaut;
- Verordnung über anerkannte Standards zur Rechnungslegung.

## Folgen für die Plattform

- Die Fassung der IG, der Swiss Payment Standards und die MWST-Sätze sind **datierte Stammdaten** («gültig ab»); 14.11.2026 ist das Datum der neuen Fassungen; die QR-IG 2.3 gilt bis November 2027 weiter.
- **QR-Rechnung:** Alle Elemente, Längen, Pflichten, Zeichensatz, Betragsformat und Masse stehen in Abschnitt 1 und genügen für einen Erzeuger und einen Prüfer; offen bleibt die Syntax der Rechnungsinformationen.
- **Bankdatei:** camt.053 und camt.054 in der Schemaversion `001.08`, Referenz in `CdtrRefInf/Ref`, Sammelbuchung über `NtryRef` und `Btch`; ein Leser darf nach Abschnitt 2 gebaut werden, ohne Salden und Bank-Transaktionscodes; Rückbuchung über `RvslInd`.
- **Zahlungsdatei:** Pflichtfelder nach Abschnitt 3 für Zahlungsart D genügen für ein Muster; Zahlungsart S, X, C erst nach weiterer Lektüre.
- **Buchungssätze:** der Kontenplan der Suite ist ein änderbarer Richtwert nach Abschnitt 4; Konten für Kasse, Bank, Forderungen, Verbindlichkeiten, Vorsteuer, geschuldete MWST, Löhne und Sozialversicherungen liegen vor.
- **MWST-Vorbereitung:** nur die Ziffern aus Abschnitt 5; das Formular von 2026 und der Pauschalsteuersatz sind nicht gelesen.
- **Bankdatei lesen** nur über eine Datei, die die Person selbst lädt ([S-08](../entscheide.md)).
- **Vor dem Einbau lesen:** jede Zeile mit «Auszug» oder «unsicher», sobald estv2.admin.ch erreichbar ist.

## Quellen

[six-ig24]: https://www.six-group.com/dam/download/banking-services/standardization/qr-bill/ig-qr-bill-v2.4-de.pdf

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
[estv-saetze]: https://www.estv.admin.ch/de/mwst-steuersaetze-schweiz
[estv-grund]: https://www.estv.admin.ch/dam/estv/de/dokumente/estv/steuersystem/dossier-steuerinformationen/d/d-grundsaetze-der-mehrwertsteuer.pdf.download.pdf/d-grundsaetze-der-mehrwertsteuer.pdf
[estv-form-eff]: https://www.estv2.admin.ch/mwst/formulare/mwst-form-abr-muster-2024-4470-eff-de.pdf
[estv-merk]: https://www.kmu.admin.ch/dam/kmu/de/dokumente/savoir-pratique/Financement/buchfuehrung-und-rechnungsstellung.pdf.download.pdf/605-525-16_d.pdf
[bsv-ahv]: https://www.bsv.admin.ch/de/abstimmung-13-ahv-rente
[admin-ahv]: https://www.admin.ch/de/ahv-zusatzfinanzierung
[or]: https://www.fedlex.admin.ch/eli/cc/27/317_321_377/de
[gebuev]: https://www.fedlex.admin.ch/eli/cc/2002/248/de
[or-pdf]: https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/27/317_321_377/20261001/de/pdf-a/fedlex-data-admin-ch-eli-cc-27-317_321_377-20261001-de-pdf-a.pdf
[estv-sss-pss]: https://www.estv.admin.ch/de/mwst-saldosteuersaetze-pauschalsteuersaetze
[estv-pss]: https://www.estv.admin.ch/de/mwst-pauschalsteuersatzmethode-2025
[estv-jahr]: https://www.estv.admin.ch/de/mwst-jaehrliche-abrechnung-2025
[gebuev-pdf]: https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2002/216/20130101/de/pdf-a/fedlex-data-admin-ch-eli-cc-2002-216-20130101-de-pdf-a.pdf
[estv-sss]: https://www.estv.admin.ch/de/mwst-saldosteuersatzmethode-2025
