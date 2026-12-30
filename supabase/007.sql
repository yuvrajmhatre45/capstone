-- staff management: show emails, keep at least one super admin, log role changes
alter table profiles add column email text;
update profiles p set email=u.email from auth.users u where u.id=p.id;
create or replace function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin
  insert into profiles(id,full_name,email) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.email); return new; end $$;

create function keep_super_admin() returns trigger language plpgsql security definer set search_path=public as $$ begin
  if old.role='super_admin' and (tg_op='DELETE' or new.role<>'super_admin') then
    perform pg_advisory_xact_lock(hashtext('keep_super_admin'));
    if not exists(select 1 from profiles where role='super_admin' and id<>old.id) then raise exception 'There must be at least one super admin.'; end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new; end $$;
create trigger keep_super_admin before update or delete on profiles for each row execute function keep_super_admin();
create trigger audit after update or delete on profiles for each row execute function audit();
