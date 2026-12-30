-- patients can read and download their own VERIFIED scanned receipts
create policy patient_read on receipts for select to authenticated using (patient_id=my_patient() and status='verified');
create policy receipt_patient_read on storage.objects for select to authenticated using (
  bucket_id='documents' and name like 'receipts/%'
  and exists(select 1 from public.receipts r where r.image_path=name and r.patient_id=public.my_patient() and r.status='verified'));

-- online (gateway) payments are written only by the server with the service key.
-- Signed-in users, staff included, cannot forge, change or delete them.
create function guard_gateway() returns trigger language plpgsql set search_path=public as $$ begin
  if auth.uid() is not null then
    if tg_op<>'DELETE' then
      if new.gateway_ref is not null then raise exception 'Online payments cannot be added or changed by hand.'; end if;
    end if;
    if tg_op<>'INSERT' then
      if old.gateway_ref is not null then raise exception 'Online payments cannot be changed or deleted.'; end if;
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new; end $$;
create trigger guard_gateway before insert or update or delete on payments for each row execute function guard_gateway();
