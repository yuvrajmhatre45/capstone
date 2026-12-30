-- SECURITY FIX: staff who can edit patients (admin, reception) could set patients.user_id to their own
-- login and then read that patient's prescriptions, records, reports and files as "the patient".
create or replace function my_patient() returns uuid language sql stable security definer set search_path=public as $$
  select id from patients where user_id=auth.uid() and has_role('patient') $$;

create function guard_patient_link() returns trigger language plpgsql security definer set search_path=public as $$ begin
  if auth.uid() is not null then
    if tg_op='INSERT' then
      if new.user_id is not null and (new.user_id<>auth.uid() or not has_role('patient')) then raise exception 'A patient record can only be linked to the patient''s own login.'; end if;
    elsif new.user_id is distinct from old.user_id then raise exception 'The login linked to a patient record cannot be changed.'; end if;
  end if;
  return new; end $$;
create trigger guard_patient_link before insert or update on patients for each row execute function guard_patient_link();

-- read_patient used user_id directly; keep it to real patient accounts too
drop policy read_patient on patients;
create policy read_patient on patients for select to authenticated using ((user_id=auth.uid() and has_role('patient')) or treats(id) or has_role('billing'));
