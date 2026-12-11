# Pflichtenheft: Studentenfortschritt

## 1. Projektübersicht

**Name:** Studentenfortschritt
**Zweck:** Web-App zur Verwaltung und Fortschrittsverfolgung von Studenten auf Kursen einer Akademie.
**Prinzip:** KISS — einfach, übersichtlich, funktional.

## 2. Technologie

- **Frontend:** React + Vite + TypeScript
- **Datenbank:** Supabase (`ypavtvbtmqeelembmdky.supabase.co`)
- **Charts:** Recharts (Liniendiagramme mit Dual-Y-Achse)
- **Excel:** xlsx-js-style (einheitliches Styling wie im CRM)
- **Deployment:** Vercel (automatisch bei Git Push)
- **Repo:** GitHub `Profi2099/Studentenfortschritt`

## 3. Nutzung

- Einzelner Kurs-PC, an den Studenten hingehen und ihre Daten eingeben.
- Kein Login/Rollen-System nötig — ein einzelner User kann alles.
- Der Kursleiter konfiguriert Kurse und überwacht Statistiken.

## 4. Datenmodell

### Tabelle: `kurse`
| Feld | Typ | Beschreibung |
|------|-----|-------------|
| id | uuid (PK) | |
| name | text | Kursname |
| abschnitte_anzahl | integer | Anzahl der Abschnitte (typ. 10, max ~20) |
| created_at | timestamptz | |

### Tabelle: `studenten`
| Feld | Typ | Beschreibung |
|------|-----|-------------|
| id | uuid (PK) | |
| name | text | Voller Name des Studenten |
| kurs_id | uuid (FK → kurse) | Zugeordneter Kurs |
| created_at | timestamptz | |

### Tabelle: `eintraege`
| Feld | Typ | Beschreibung |
|------|-----|-------------|
| id | uuid (PK) | |
| student_id | uuid (FK → studenten) | |
| datum | date | Eingabedatum |
| stunden | numeric | Stunden auf Kurs an diesem Tag |
| punkte | integer | Studentenpunkte (ganze Zahl, 0–1000 typisch, nie negativ) |
| abschnitt | integer | Aktueller Abschnitt (1-basiert, Anzeige als röm. Zahl) |
| created_at | timestamptz | |

## 5. Bildschirme / Navigation

Navigation über Tastenkombinationen:

| Taste | Bildschirm | Beschreibung |
|-------|-----------|-------------|
| (Standard) | Eingabe | Hauptbildschirm, Studenteneingabe |
| F5 | Statistiken | Kursüberwacher-Ansicht, mehrere Studenten |
| F6 | Fortschritttafel | Alle Studenten + Abschnitts-Balken |
| F7 | Neuer Student | Name + Kurs erfassen |
| F8 | Einträge-Liste | Alle Einträge, neueste oben, editierbar |
| ESC | → Eingabe | Zurück zum Hauptbildschirm |

### 5.1 Hauptbildschirm — Eingabe (Standard)

- Student sucht seinen Namen (Suchfeld / Auswahl)
- Gibt ein:
  - **Stunden** — wie lange er auf Kurs war
  - **Studentenpunkte** — ganze Zahl, selbst berechnet
  - **Abschnitt** — aktueller Abschnitt (Anzeige als röm. Zahl I, II, III, ...)
- Nach Eingabe → persönliche Statistik wird **groß** angezeigt
- Von der Statistik-Anzeige mit ESC zurück zu einer neuen Eingabe

### 5.2 F5 — Kursüberwacher-Statistiken

- Mehrere Studenten-Statistiken gleichzeitig auf einem Bildschirm (Kacheln)
- Klick auf eine Statistik → wird groß angezeigt
- **Liniendiagramm** (wie CRM-Statistiken), letzte 12 Einträge
- **Zwei Werte / Dual-Y-Achse:**
  - Links: Absolute Studentenpunkte
  - Rechts: Punkte pro Stunde (berechnet: `punkte / stunden`)
- **X-Achse:** Datum-Labels (nicht proportional, nur die Daten der letzten 12 Einträge)
- **Y-Achse Skalierung:** ~20% über dem höchsten Wert, ~20% unter dem niedrigsten Wert
- Anzeigezeitraum: Letzte 12 Einträge pro Student

### 5.3 F6 — Fortschritttafel

- Tabellenansicht, alle Studenten untereinander
- **Linke Spalte:** Studentenname, darunter Kursname
- **Rechte Spalten:** Gleichbreite Kästchen für jeden Abschnitt
  - Grün = erledigt (alle bis zum aktuellen Abschnitt)
  - Grau = offen
  - Abschnitte werden immer sequentiell abgeschlossen (Abschnitt 5 → 1-4 sind erledigt)
- Maximale Spaltenanzahl richtet sich nach dem größten Kurs (~20)
- **Design vor Programmierung abstimmen!**

### 5.4 F7 — Neuer Student

- Formular: Name eingeben, Kurs auswählen
- Speichern → zurück zum Hauptbildschirm

### 5.5 F8 — Einträge-Liste

- Alle Einträge, neueste oben
- Editierbar (Stunden, Punkte, Abschnitt korrigieren)
- Letzter Eintrag ganz oben

## 6. Kursverwaltung

- Kurse werden einmalig durch den Kursleiter angelegt
- Ein Kurs hat einen Namen und eine feste Anzahl Abschnitte
- Abschnitte werden mit römischen Ziffern angezeigt (I, II, III, IV, V, ...)
- Typischer Kurs: ~10 Abschnitte

## 7. Allgemeine Regeln (aus NachFass übernommen)

- **Version bei JEDEM Deployment einzeln hochzählen**
- **Immer sofort committen und deployen — nicht nachfragen**
- **KISS** — keine unnötige Komplexität
- **Beträge rechtsbündig** in Tabellen
- **Excel-Export** mit einheitlichem Styling (dunkelblauer Header, Zebra-Streifen, Rahmen)
- **TypeScript-Check** vor jedem Commit: `npx tsc -b --noEmit`
- **Commit-Trailer:** `Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>`

## 8. Sicherheit

- `.env.local` enthält Supabase-URL und Anon-Key — **darf nie überschrieben oder committet werden**
- `*.local` ist in `.gitignore`
