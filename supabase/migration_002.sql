-- Eigene Abschnittsnamen je Kurs und Stand je Student (ohne erfundene Einträge)
alter table kurse add column if not exists abschnitte text[];
alter table kurse add column if not exists reihenfolge integer not null default 100;
alter table studenten add column if not exists start_datum date;
alter table studenten add column if not exists start_abschnitt integer not null default 0;
notify pgrst, 'reload schema';
