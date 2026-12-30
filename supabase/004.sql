-- 30-minute slots in IST inside the doctor's hours; a doctor with no hours set accepts any time
create function check_slot() returns trigger language plpgsql security definer set search_path=public as $$
declare a jsonb; l timestamp; begin
  if new.status='cancelled' then return new; end if;
  if tg_op='UPDATE' and new.starts_at=old.starts_at and new.doctor_id=old.doctor_id and old.status<>'cancelled' then return new; end if;
  select availability into a from doctors where id=new.doctor_id;
  if jsonb_array_length(a)=0 then return new; end if;
  l := new.starts_at at time zone 'Asia/Kolkata';
  if extract(minute from l) not in (0,30) or extract(second from l)<>0 or not exists(
    select 1 from jsonb_array_elements(a) w where (w->>'day')::int=extract(dow from l) and l::time>=(w->>'from')::time and l::time<(w->>'to')::time)
  then raise exception 'Outside the doctor''s hours. Pick a time on the hour or half hour within them.'; end if;
  return new; end $$;
create trigger check_slot before insert or update on appointments for each row execute function check_slot();
