create function cancel_appointment(a uuid) returns void language plpgsql security definer set search_path=public as $$ begin
  update appointments set status='cancelled' where id=a and patient_id=my_patient() and status in ('requested','confirmed') and starts_at>now();
  if not found then raise exception 'not allowed'; end if; end $$;
create function reschedule_appointment(a uuid, t timestamptz) returns void language plpgsql security definer set search_path=public as $$ begin
  if t is null or t<=now() then raise exception 'choose a future time'; end if;
  update appointments set starts_at=t, status='requested' where id=a and patient_id=my_patient() and status in ('requested','confirmed') and starts_at>now();
  if not found then raise exception 'not allowed'; end if; end $$;
revoke execute on function cancel_appointment(uuid), reschedule_appointment(uuid,timestamptz) from public, anon;
grant execute on function cancel_appointment(uuid), reschedule_appointment(uuid,timestamptz) to authenticated;

do $$ declare t text; begin
  foreach t in array array['prescriptions','medical_records','laboratory_tests'] loop
    execute format('create policy doctor_edit on %I for update to authenticated using (doctor_id=my_doctor() and treats(patient_id)) with check (doctor_id=my_doctor() and treats(patient_id))',t);
    execute format('create policy doctor_delete on %I for delete to authenticated using (doctor_id=my_doctor() and treats(patient_id))',t);
  end loop;
  foreach t in array array['appointments','laboratory_tests','admissions'] loop
    execute format('create trigger audit after insert or update or delete on %I for each row execute function audit()',t);
  end loop;
end $$;

-- keep bill status and bed occupancy right after edits and deletes
create or replace function settle() returns trigger language plpgsql security definer set search_path=public as $$
declare ids uuid[] := '{}'; begin
  if tg_op<>'DELETE' then ids := ids || new.invoice_id; end if;
  if tg_op<>'INSERT' then ids := ids || old.invoice_id; end if;
  update invoices i set status=case when i.total<=(select sum(amount) from payments p where p.invoice_id=i.id) then 'paid' else 'unpaid' end where i.id=any(ids);
  return null; end $$;
drop trigger settle on payments;
create trigger settle after insert or update or delete on payments for each row execute function settle();

create function retotal() returns trigger language plpgsql security definer set search_path=public as $$ begin
  new.status := case when new.total<=(select sum(amount) from payments where invoice_id=new.id) then 'paid' else 'unpaid' end; return new; end $$;
create trigger retotal before update of total on invoices for each row execute function retotal();

create or replace function bed_state() returns trigger language plpgsql security definer set search_path=public as $$
declare ids uuid[] := '{}'; begin
  if tg_op<>'DELETE' then ids := ids || new.bed_id; end if;
  if tg_op<>'INSERT' then ids := ids || old.bed_id; end if;
  update hospital_beds b set occupied=exists(select 1 from admissions a where a.bed_id=b.id and a.discharged_at is null) where b.id=any(ids);
  return null; end $$;
drop trigger bed_state on admissions;
create trigger bed_state after insert or update or delete on admissions for each row execute function bed_state();
