alter table doctors add column full_name text not null default 'Doctor';
create policy self_register on patients for insert to authenticated with check (user_id=auth.uid() and has_role('patient') and history is null);

create function settle() returns trigger language plpgsql security definer set search_path=public as $$ begin
  update invoices set status='paid' where id=new.invoice_id and total<=(select sum(amount) from payments where invoice_id=new.invoice_id); return new; end $$;
create trigger settle after insert on payments for each row execute function settle();

create function bed_state() returns trigger language plpgsql security definer set search_path=public as $$ begin
  update hospital_beds set occupied=(new.discharged_at is null) where id=new.bed_id; return new; end $$;
create trigger bed_state after insert or update on admissions for each row execute function bed_state();
