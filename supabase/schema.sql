-- Studentenfortschritt: Schema für Supabase (SQL Editor ausführen)
create extension if not exists pgcrypto;

create table if not exists kurse (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  abschnitte_anzahl integer not null default 10 check (abschnitte_anzahl between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists studenten (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kurs_id uuid not null references kurse(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists eintraege (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references studenten(id) on delete cascade,
  datum date not null default current_date,
  stunden numeric not null check (stunden > 0),
  punkte integer not null check (punkte >= 0),
  abschnitt integer not null check (abschnitt >= 1),
  created_at timestamptz not null default now()
);

create index if not exists eintraege_student_idx on eintraege(student_id, datum desc);

-- Kein Login: Anon-Key darf alles (Einzelplatz-Kurs-PC)
alter table kurse enable row level security;
alter table studenten enable row level security;
alter table eintraege enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='kurse' and policyname='anon_all') then
    create policy anon_all on kurse for all to anon using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='studenten' and policyname='anon_all') then
    create policy anon_all on studenten for all to anon using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='eintraege' and policyname='anon_all') then
    create policy anon_all on eintraege for all to anon using (true) with check (true);
  end if;
end $$;

-- Zugriffsrechte für den Anon-Key (sonst: "permission denied for table ...")
grant usage on schema public to anon;
grant select, insert, update, delete on kurse, studenten, eintraege to anon;
