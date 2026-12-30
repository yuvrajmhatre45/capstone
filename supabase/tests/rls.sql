-- Per-role RLS tests. Run with ./run.sh against a throwaway local Postgres, never your real project.
begin;
create schema t;
create function t.ok(label text, q text) returns void language plpgsql as $$ begin execute q; raise info 'PASS %', label; exception when others then raise exception 'FAIL %: %', label, sqlerrm; end $$;
create function t.no(label text, q text) returns void language plpgsql as $$ declare n bigint; begin
  begin execute q; get diagnostics n = row_count; exception when others then raise info 'PASS %', label; return; end;
  if n > 0 then raise exception 'FAIL %: % row(s) allowed', label, n; end if; raise info 'PASS %', label; end $$;
create function t.eq(label text, q text, want text) returns void language plpgsql as $$ declare got text; begin execute q into got;
  if got is distinct from want then raise exception 'FAIL %: got %, want %', label, got, want; end if; raise info 'PASS %', label; end $$;
grant usage on schema t to authenticated, anon, service_role; grant execute on all functions in schema t to authenticated, anon, service_role;

-- users: 1 super, 2 admin, 3 doctor, 4 other doctor, 5 reception, 6 billing, 7 patient A, 8 patient B
insert into auth.users(id) select ('00000000-0000-0000-0000-00000000000'||i)::uuid from generate_series(1,8) i;
update profiles set role=(array['super_admin','admin','doctor','doctor','receptionist','billing','patient','patient'])[right(id::text,1)::int]::app_role;
insert into departments(id,name) values ('d0000000-0000-0000-0000-000000000001','General');
insert into doctors(id,user_id,department_id,specialization,full_name) values
 ('d1000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000001','GP','Dr One'),
 ('d1000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000001','GP','Dr Two');
create function t.as_(n int) returns void language sql as $$ select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-00000000000'||n,true) $$;
grant execute on function t.as_(int) to authenticated, anon, service_role;

set local role authenticated;
select t.as_(7);
select t.no('patient cannot set own history', $q$insert into patients(user_id,full_name,history) values(auth.uid(),'A','x')$q$);
select t.ok('patient A registers', $q$insert into patients(user_id,full_name,phone) values(auth.uid(),'Patient A','9999999999')$q$);
select t.no('patient cannot change role', $q$update profiles set role='super_admin' where id=auth.uid()$q$);
select t.as_(8);
select t.ok('patient B registers', $q$insert into patients(user_id,full_name) values(auth.uid(),'Patient B')$q$);
select t.eq('patient sees only self', 'select count(*) from patients', '1');

select t.as_(7);
select t.no('patient cannot self-confirm', $q$insert into appointments(patient_id,doctor_id,starts_at,status) values(my_patient(),'d1000000-0000-0000-0000-000000000001',now()+interval '3 days','confirmed')$q$);
select t.ok('patient books', $q$insert into appointments(patient_id,doctor_id,starts_at) values(my_patient(),'d1000000-0000-0000-0000-000000000001',date_trunc('hour',now())+interval '3 days')$q$);
select t.ok('patient reschedules own', $q$select reschedule_appointment(id, starts_at+interval '1 day') from appointments$q$);
select t.as_(8);
select t.eq('B sees no appointments of A', 'select count(*) from appointments', '0');
select t.as_(3);
select t.eq('doctor sees no patient before confirming', 'select count(*) from patients', '0');
select t.no('doctor cannot prescribe before confirming', $q$insert into prescriptions(patient_id,doctor_id,content) select patient_id,my_doctor(),'x' from appointments$q$);
select t.as_(5);
select t.ok('reception confirms', $q$update appointments set status='confirmed'$q$);
select t.eq('reception sees no invoices', 'select count(*) from invoices', '0');
select t.no('reception cannot prescribe', $q$insert into prescriptions(patient_id,doctor_id,content) select id,'d1000000-0000-0000-0000-000000000001','x' from patients$q$);
select t.as_(3);
select t.eq('doctor sees treated patient only', 'select count(*) from patients', '1');
select t.ok('doctor prescribes', $q$insert into prescriptions(patient_id,doctor_id,content) select patient_id,my_doctor(),'rest' from appointments$q$);
select t.ok('doctor writes record', $q$insert into medical_records(patient_id,doctor_id,notes) select patient_id,my_doctor(),'ok' from appointments$q$);
select t.ok('doctor uploads file', $q$insert into storage.objects(bucket_id,name) select 'documents','clinical/'||patient_id||'/a.pdf' from appointments$q$);
select t.as_(4);
select t.eq('other doctor sees no prescriptions', 'select count(*) from prescriptions', '0');
select t.eq('other doctor sees no files', 'select count(*) from storage.objects', '0');
select t.as_(2);
select t.eq('admin sees no prescriptions', 'select count(*) from prescriptions', '0');
select t.eq('admin sees no medical records', 'select count(*) from medical_records', '0');
select t.no('admin cannot change roles', $q$update profiles set role='admin' where id='00000000-0000-0000-0000-000000000007'$q$);
select t.eq('admin cannot read audit log', 'select count(*) from audit_logs', '0');
select t.as_(1);
select t.eq('super admin reads audit log', 'select (count(*)>0)::text from audit_logs', 'true');

select t.as_(6);
select t.ok('billing creates invoice', $q$insert into invoices(id,patient_id,total) select 'e0000000-0000-0000-0000-000000000001',id,500 from patients where full_name='Patient A'$q$);
select t.ok('billing part payment', $q$insert into payments(id,invoice_id,amount,method) values('f0000000-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000001',200,'cash')$q$);
select t.eq('part paid is unpaid', 'select status from invoices', 'unpaid');
select t.ok('billing pays rest', $q$insert into payments(invoice_id,amount,method) values('e0000000-0000-0000-0000-000000000001',300,'upi')$q$);
select t.eq('fully paid', 'select status from invoices', 'paid');
select t.ok('delete payment', $q$delete from payments where id='f0000000-0000-0000-0000-000000000001'$q$);
select t.eq('unpaid again', 'select status from invoices', 'unpaid');
select t.eq('billing sees no prescriptions', 'select count(*) from prescriptions', '0');

select t.as_(7);
select t.eq('A reads own invoice', 'select count(*) from invoices', '1');
select t.eq('A reads own prescription', 'select count(*) from prescriptions', '1');
select t.eq('A reads own file', 'select count(*) from storage.objects', '1');
select t.no('patient cannot record payment', $q$insert into payments(invoice_id,amount,method) values('e0000000-0000-0000-0000-000000000001',300,'upi')$q$);
select t.no('patient cannot edit invoice', $q$update invoices set total=1$q$);
select t.ok('patient cancels own', $q$select cancel_appointment(id) from appointments$q$);
select t.as_(8);
select t.eq('B reads no invoice of A', 'select count(*) from invoices', '0');
select t.eq('B reads no payment of A', 'select count(*) from payments', '0');
select t.eq('B reads no file of A', 'select count(*) from storage.objects', '0');

set local role anon;
select set_config('request.jwt.claim.sub','',true);
select t.eq('anon sees no patients', 'select count(*) from patients', '0');
select t.eq('anon sees no doctors', 'select count(*) from doctors', '0');
select t.no('anon cannot cancel', $q$select cancel_appointment(gen_random_uuid())$q$);
reset role;
\ir extra.sql
rollback;
