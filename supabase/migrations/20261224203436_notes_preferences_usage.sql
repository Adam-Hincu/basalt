-- Notes and recordings, preferences, and daily limits. Everything belongs to one
-- account, and goes with it when the account is deleted.

-- Notes and recordings -------------------------------------------------------

-- A recording becomes a note once its notes are generated. The audio itself
-- stays on the iPhone it was recorded on.
create table public.notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('note', 'recording')),
  title text not null check (char_length(title) between 1 and 500),
  description text not null default '' check (char_length(description) <= 2000),
  -- Markdown. Null until it is generated.
  content text check (char_length(content) <= 2000000),
  -- When the content was generated: tells an iPhone that its copy is old.
  generated_at timestamptz,
  recorded_at timestamptz not null,
  audio_duration_ms integer not null default 0 check (audio_duration_ms >= 0),
  pinned boolean not null default false,
  trashed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_id_recorded_at_idx on public.notes (user_id, recorded_at desc);

-- Preferences ----------------------------------------------------------------

-- How notes are generated: Settings, Custom Rules and Language.
create table public.preferences (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- BCP 47. Null for the language of the recording.
  language text check (language ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$'),
  custom_rules text not null default '' check (char_length(custom_rules) <= 2000),
  updated_at timestamptz not null default now()
);

-- Daily limits ---------------------------------------------------------------

-- What each account has asked of the AI, by day in UTC. Only `claim_usage` writes it.
create table public.usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('job', 'chat')),
  count integer not null default 0,
  primary key (user_id, day, kind)
);

-- Counts one use for the signed-in account. False once the day's limit is
-- reached. Basalt-Server calls it with the person's own token, and has the
-- limits: calling it directly only uses up one's own day.
create function public.claim_usage(p_kind text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_day date := (now() at time zone 'utc')::date;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  if p_limit < 1 then
    return false;
  end if;

  insert into public.usage as u (user_id, day, kind, count)
  values (v_user, v_day, p_kind, 1)
  on conflict (user_id, day, kind) do update
    set count = u.count + 1
    where u.count < p_limit;

  return found;
end;
$$;

-- Deletes the signed-in account, and with it everything above.
create function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  delete from auth.users where id = v_user;
end;
$$;

-- updated_at -----------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

create trigger preferences_set_updated_at
  before update on public.preferences
  for each row execute function public.set_updated_at();

-- Access ---------------------------------------------------------------------

alter table public.notes enable row level security;
alter table public.preferences enable row level security;
alter table public.usage enable row level security;

revoke all on public.notes, public.preferences, public.usage from anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update on public.preferences to authenticated;
grant select on public.usage to authenticated;

revoke all on function public.claim_usage(text, integer) from public, anon, authenticated;
revoke all on function public.delete_account() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
grant execute on function public.claim_usage(text, integer) to authenticated;
grant execute on function public.delete_account() to authenticated;

create policy "Read own notes" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own notes" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own notes" on public.notes
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own notes" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Read own preferences" on public.preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add own preferences" on public.preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Change own preferences" on public.preferences
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Read own usage" on public.usage
  for select to authenticated using ((select auth.uid()) = user_id);
