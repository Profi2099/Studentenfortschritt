-- Voraussichtliches Abschlussdatum je Student und Kurs
alter table studenten add column if not exists ziel_datum date;
notify pgrst, 'reload schema';

-- Höchstens ein Eintrag je Student (und Kurs) und Tag.
-- Als Trigger, damit vorhandene Doppel nicht stören: geprüft werden nur neue bzw. verschobene Einträge.
create or replace function ein_eintrag_pro_tag() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.datum = old.datum and new.student_id = old.student_id then
    return new;
  end if;
  if exists (select 1 from eintraege where student_id = new.student_id and datum = new.datum and id <> new.id) then
    raise exception 'Für diesen Tag gibt es schon einen Eintrag.';
  end if;
  return new;
end $$;

drop trigger if exists eintraege_ein_pro_tag on eintraege;
create trigger eintraege_ein_pro_tag before insert or update on eintraege
  for each row execute function ein_eintrag_pro_tag();
