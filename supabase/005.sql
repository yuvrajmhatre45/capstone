-- files live at clinical/<patient_id>/<uuid>.<ext>; CASE stops the uuid cast running on other paths
create policy clinical_upload on storage.objects for insert to authenticated with check (
  case when bucket_id='documents' and name like 'clinical/%' then public.treats(split_part(name,'/',2)::uuid) else false end);
create policy clinical_read on storage.objects for select to authenticated using (
  case when bucket_id='documents' and name like 'clinical/%' then public.treats(split_part(name,'/',2)::uuid) or split_part(name,'/',2)::uuid=public.my_patient() else false end);
create policy clinical_cleanup on storage.objects for delete to authenticated using (
  bucket_id='documents' and name like 'clinical/%' and owner_id=auth.uid()::text);
create policy write on laboratory_reports for insert to authenticated with check (
  treats(patient_id) and file_path like 'clinical/'||patient_id||'/%'
  and exists(select 1 from laboratory_tests t where t.id=test_id and t.patient_id=laboratory_reports.patient_id));
create trigger audit after insert or update or delete on laboratory_reports for each row execute function audit();
