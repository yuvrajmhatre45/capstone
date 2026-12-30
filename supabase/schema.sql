create type app_role as enum ('super_admin','admin','doctor','receptionist','billing','patient');

create table profiles(id uuid primary key references auth.users on delete cascade, full_name text not null default '', role app_role not null default 'patient');
create table departments(id uuid primary key default gen_random_uuid(), name text unique not null);
create table doctors(id uuid primary key default gen_random_uuid(), user_id uuid unique references profiles, department_id uuid references departments, specialization text not null, availability jsonb not null default '[]');
create table patients(id uuid primary key default gen_random_uuid(), user_id uuid unique references profiles, patient_code bigint generated always as identity unique, full_name text not null, dob date, gender text, phone text, history text, created_at timestamptz not null default now());
create table appointments(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, doctor_id uuid not null references doctors, starts_at timestamptz not null, status text not null default 'requested' check (status in ('requested','confirmed','completed','cancelled')));
create unique index one_booking_per_slot on appointments(doctor_id, starts_at) where status<>'cancelled';
create table prescriptions(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, doctor_id uuid not null references doctors, content text not null, created_at timestamptz default now());
create table medical_records(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, doctor_id uuid references doctors, notes text, file_path text, created_at timestamptz default now());
create table laboratory_tests(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, doctor_id uuid references doctors, test_name text not null, status text not null default 'booked');
create table laboratory_reports(id uuid primary key default gen_random_uuid(), test_id uuid not null references laboratory_tests, patient_id uuid not null references patients, file_path text not null);
create table receipts(id uuid primary key default gen_random_uuid(), patient_id uuid references patients, receipt_no text, receipt_date date, items jsonb, total numeric(12,2) check (total>=0), image_path text not null, status text not null default 'pending' check (status in ('pending','verified')), verified_by uuid references profiles, check (status='pending' or (verified_by is not null and patient_id is not null and total is not null)));
create table invoices(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, items jsonb not null default '[]', total numeric(12,2) not null check (total>=0), status text not null default 'unpaid' check (status in ('unpaid','paid')), created_at timestamptz default now());
create table payments(id uuid primary key default gen_random_uuid(), invoice_id uuid not null references invoices, amount numeric(12,2) not null check (amount>0), method text not null, gateway_ref text unique, paid_at timestamptz not null default now());
create table medicines(id uuid primary key default gen_random_uuid(), name text not null, category text, price numeric(10,2) not null);
create table pharmacy_inventory(id uuid primary key default gen_random_uuid(), medicine_id uuid not null references medicines, quantity int not null check (quantity>=0), reorder_level int not null default 10, expiry date not null);
create table hospital_beds(id uuid primary key default gen_random_uuid(), ward text not null, bed_no text not null, occupied boolean not null default false, unique(ward,bed_no));
create table admissions(id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients, bed_id uuid not null references hospital_beds, admitted_at timestamptz default now(), discharged_at timestamptz);
create unique index one_patient_per_bed on admissions(bed_id) where discharged_at is null;
create table audit_logs(id bigint generated always as identity primary key, actor uuid, action text, table_name text, row_id uuid, at timestamptz default now());
create index on appointments(patient_id); create index on appointments(starts_at); create index on invoices(patient_id); create index on medical_records(patient_id); create index on payments(paid_at);

-- helpers (security definer avoids recursive RLS)
create function has_role(variadic r app_role[]) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role=any(r)) $$;
create function my_patient() returns uuid language sql stable security definer set search_path=public as $$ select id from patients where user_id=auth.uid() $$;
create function my_doctor() returns uuid language sql stable security definer set search_path=public as $$ select id from doctors where user_id=auth.uid() and has_role('doctor') $$;
create function treats(p uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from appointments where patient_id=p and doctor_id=my_doctor() and status in ('confirmed','completed')) $$;

-- every new signup is a patient; only a super admin can change roles
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

do $$ declare t text; begin
  foreach t in array array['profiles','departments','doctors','patients','appointments','prescriptions','medical_records','laboratory_tests','laboratory_reports','receipts','invoices','payments','medicines','pharmacy_inventory','hospital_beds','admissions','audit_logs'] loop
    execute format('alter table %I enable row level security',t);
  end loop;
  foreach t in array array['departments','doctors','medicines','pharmacy_inventory','hospital_beds','admissions','appointments','patients','receipts','invoices','payments'] loop
    execute format('create policy admin_all on %I for all to authenticated using (has_role(''super_admin'',''admin''))',t);
  end loop;
  foreach t in array array['receipts','invoices','payments'] loop
    execute format('create policy billing_all on %I for all to authenticated using (has_role(''billing''))',t);
  end loop;
  foreach t in array array['prescriptions','medical_records','laboratory_tests','laboratory_reports'] loop
    execute format('create policy patient_read on %I for select to authenticated using (patient_id=my_patient())',t);
    execute format('create policy doctor_read on %I for select to authenticated using (treats(patient_id))',t);
  end loop;
end $$;

create policy own_profile on profiles for select to authenticated using (id=auth.uid() or has_role('super_admin','admin'));
create policy roles on profiles for update to authenticated using (has_role('super_admin'));
create policy read_dept on departments for select to authenticated using (true);
create policy read_doc on doctors for select to authenticated using (true);
create policy reception on patients for all to authenticated using (has_role('receptionist'));
create policy read_patient on patients for select to authenticated using (user_id=auth.uid() or treats(id) or has_role('billing'));
create policy reception on appointments for all to authenticated using (has_role('receptionist'));
create policy read_appt on appointments for select to authenticated using (patient_id=my_patient() or doctor_id=my_doctor());
create policy book on appointments for insert to authenticated with check (patient_id=my_patient() and status='requested' and starts_at>now());
create policy reception on hospital_beds for all to authenticated using (has_role('receptionist'));
create policy reception on admissions for all to authenticated using (has_role('receptionist'));
create policy write on prescriptions for insert to authenticated with check (doctor_id=my_doctor() and treats(patient_id));
create policy write on medical_records for insert to authenticated with check (doctor_id=my_doctor() and treats(patient_id));
create policy write on laboratory_tests for insert to authenticated with check (doctor_id=my_doctor() and treats(patient_id));
create policy own_invoices on invoices for select to authenticated using (patient_id=my_patient());
create policy own_payments on payments for select to authenticated using (exists(select 1 from invoices i where i.id=invoice_id and i.patient_id=my_patient()));
create policy audit_read on audit_logs for select to authenticated using (has_role('super_admin'));

create function audit() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into audit_logs(actor,action,table_name,row_id) values(auth.uid(),tg_op,tg_table_name,coalesce(new.id,old.id)); return coalesce(new,old); end $$;
do $$ declare t text; begin foreach t in array array['patients','medical_records','prescriptions','receipts','invoices','payments'] loop
  execute format('create trigger audit after insert or update or delete on %I for each row execute function audit()',t); end loop; end $$;

insert into storage.buckets(id,name,public) values('documents','documents',false);
create policy receipt_files on storage.objects for all to authenticated using (bucket_id='documents' and name like 'receipts/%' and public.has_role('super_admin','admin','billing'));
