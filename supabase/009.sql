-- per-user limits on the features that call the outside AI service
create table ai_usage(user_id uuid not null references auth.users(id) on delete cascade, kind text not null, at timestamptz not null default now());
create index on ai_usage(user_id, kind, at);
alter table ai_usage enable row level security;  -- no policies: only use_ai() touches it

-- true = allowed (and counted). Limits are fixed here so a caller cannot raise them.
create function use_ai(feature text) returns boolean language plpgsql security definer set search_path=public as $$
declare cap int := case feature when 'assistant' then 20 when 'receipt' then 60 end;
begin
  if auth.uid() is null or cap is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text || feature));
  delete from ai_usage where user_id=auth.uid() and kind=feature and at < now() - interval '10 minutes';
  if (select count(*) from ai_usage where user_id=auth.uid() and kind=feature) >= cap then return false; end if;
  insert into ai_usage(user_id,kind) values(auth.uid(),feature);
  return true;
end $$;
