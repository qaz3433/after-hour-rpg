-- THE MISSING INVITATION · optional ONLINE multiplayer backend
-- Run ONCE in the Supabase SQL Editor. Enable Authentication > Anonymous Sign-ins.
-- Uses authenticated anonymous sessions, protected participant-only RPC methods,
-- and optimistic concurrency so simultaneous updates do not overwrite each other.

create table if not exists public.ah_cases (
  room_id uuid primary key default gen_random_uuid(),
  join_code text not null unique check (join_code ~ '^[0-9A-F]{8}$'),
  jill_user uuid,
  marta_user uuid,
  state jsonb not null,
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint different_players check (jill_user is null or marta_user is null or jill_user <> marta_user)
);
create index if not exists ah_cases_updated_idx on public.ah_cases (updated_at desc);
alter table public.ah_cases enable row level security;
-- No direct SELECT/INSERT/UPDATE/DELETE via PostgREST; all access goes through RPC
-- functions that check auth.uid() against the two player seats.
revoke all on table public.ah_cases from anon, authenticated;

create or replace function public.create_case(p_actor text, p_initial_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  r public.ah_cases%rowtype;
  attempts integer := 0;
  code text;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_actor not in ('jill','marta') then raise exception 'INVALID_ROLE'; end if;
  if jsonb_typeof(p_initial_state) <> 'object' or p_initial_state->>'schema' <> '1' then
    raise exception 'INVALID_GAME_STATE';
  end if;
  loop
    attempts := attempts + 1;
    code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.ah_cases (join_code,jill_user,marta_user,state)
      values (code, case when p_actor='jill' then uid else null end,
                    case when p_actor='marta' then uid else null end, p_initial_state)
      returning * into r;
      exit;
    exception when unique_violation then
      if attempts >= 8 then raise exception 'ROOM_CODE_GENERATION_FAILED'; end if;
    end;
  end loop;
  return jsonb_build_object('room_id',r.room_id,'join_code',r.join_code,
                            'revision',r.revision,'state',r.state);
end;
$$;

create or replace function public.join_case(p_code text, p_actor text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  r public.ah_cases%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_actor not in ('jill','marta') then raise exception 'INVALID_ROLE'; end if;
  select * into r from public.ah_cases
  where join_code=upper(trim(p_code)) for update;
  if not found then raise exception 'INVALID_INVITE_CODE'; end if;
  if (r.jill_user=uid and p_actor='marta') or
     (r.marta_user=uid and p_actor='jill') then
    raise exception 'SAME_PERSON_CANNOT_TAKE_BOTH_SEATS';
  end if;
  if p_actor='jill' then
    if r.jill_user is not null and r.jill_user<>uid then raise exception 'JILL_SEAT_ALREADY_TAKEN'; end if;
    update public.ah_cases set jill_user=uid where room_id=r.room_id;
  else
    if r.marta_user is not null and r.marta_user<>uid then raise exception 'MARTA_SEAT_ALREADY_TAKEN'; end if;
    update public.ah_cases set marta_user=uid where room_id=r.room_id;
  end if;
  select * into r from public.ah_cases where room_id=r.room_id;
  return jsonb_build_object('room_id',r.room_id,'join_code',r.join_code,
                            'revision',r.revision,'state',r.state);
end;
$$;

create or replace function public.load_case(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  r public.ah_cases%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into r from public.ah_cases
  where room_id=p_room_id and (jill_user=uid or marta_user=uid);
  if not found then raise exception 'CASE_NOT_FOUND_OR_ACCESS_DENIED'; end if;
  return jsonb_build_object('room_id',r.room_id,'join_code',r.join_code,
                            'revision',r.revision,'state',r.state);
end;
$$;

create or replace function public.save_case(p_room_id uuid, p_expected_revision integer, p_next_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  r public.ah_cases%rowtype;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if jsonb_typeof(p_next_state) <> 'object' or p_next_state->>'schema' <> '1' then
    raise exception 'INVALID_GAME_STATE';
  end if;
  update public.ah_cases set state=p_next_state,
                             revision=revision+1,
                             updated_at=now()
  where room_id=p_room_id
    and (jill_user=uid or marta_user=uid)
    and revision=p_expected_revision
  returning * into r;
  if not found then
    if not exists (select 1 from public.ah_cases
                   where room_id=p_room_id and (jill_user=uid or marta_user=uid)) then
      raise exception 'CASE_NOT_FOUND_OR_ACCESS_DENIED';
    end if;
    raise exception 'REVISION_CONFLICT';
  end if;
  return jsonb_build_object('room_id',r.room_id,'join_code',r.join_code,
                            'revision',r.revision,'state',r.state);
end;
$$;

revoke all on function public.create_case(text,jsonb) from public, anon;
revoke all on function public.join_case(text,text) from public, anon;
revoke all on function public.load_case(uuid) from public, anon;
revoke all on function public.save_case(uuid,integer,jsonb) from public, anon;
grant execute on function public.create_case(text,jsonb) to authenticated;
grant execute on function public.join_case(text,text) to authenticated;
grant execute on function public.load_case(uuid) to authenticated;
grant execute on function public.save_case(uuid,integer,jsonb) to authenticated;
