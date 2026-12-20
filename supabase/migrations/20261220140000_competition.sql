-- Competition: Players, Games, Leaderboards, Groups.
--
-- Clients never touch the tables directly: RLS is enabled with no policies, and every read or
-- write goes through the security-definer functions in `public`, which check the caller and
-- validate input. Helpers live in the `vialin_private` schema, which the API does not expose.

create schema if not exists vialin_private;

-- ---------------------------------------------------------------- tables

create table public.players (
  id uuid primary key default gen_random_uuid(),
  -- The anonymous login currently playing as this Player; a transfer code moves it to another device.
  auth_uid uuid not null unique references auth.users (id) on delete cascade,
  nickname text not null,
  nickname_key text not null unique,
  transfer_code_hash text unique,
  created_at timestamptz not null default now()
);

create table public.games (
  id bigint generated always as identity primary key,
  -- Generated on the device, so a Game queued offline is never stored twice.
  client_id uuid not null unique,
  player_id uuid not null references public.players (id) on delete cascade,
  clef_mode text not null check (clef_mode in ('TREBLE_ONLY', 'BASS_ONLY', 'BOTH')),
  score integer not null check (score >= 0),
  correct integer not null check (correct >= 0),
  answered integer not null check (answered >= correct),
  average_ms integer check (average_ms >= 0),
  fastest_ms integer check (fastest_ms >= 0),
  played_at timestamptz not null,
  received_at timestamptz not null default now()
);

create index games_board_idx on public.games (clef_mode, played_at desc, score desc);
create index games_player_idx on public.games (player_id, received_at desc);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text not null unique,
  owner_id uuid not null references public.players (id),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, player_id)
);

create index group_members_player_idx on public.group_members (player_id);

alter table public.players enable row level security;
alter table public.games enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

-- ---------------------------------------------------------------- private helpers

create function vialin_private.fail(code text) returns void
language plpgsql as $$
begin
  raise exception using errcode = 'P0001', message = code;
end $$;

create function vialin_private.current_player_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.players where auth_uid = auth.uid()
$$;

create function vialin_private.require_player() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.current_player_id();
begin
  if pid is null then
    perform vialin_private.fail('no_player');
  end if;
  return pid;
end $$;

/** Monday 00:00 in Budapest, as an instant. */
create function vialin_private.week_start() returns timestamptz
language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'Europe/Budapest') at time zone 'Europe/Budapest'
$$;

create function vialin_private.has_blocked_word(value text) returns boolean
language sql immutable set search_path = '' as $$
  select exists (
    select 1
    from unnest(array[
      'fasz', 'geci', 'kurva', 'picsa', 'buzi', 'köcsög', 'kocsog', 'ribanc', 'segg',
      'fuck', 'shit', 'cunt', 'bitch', 'nigg', 'faggot', 'whore', 'hitler', 'nazi'
    ]) as w
    where lower(value) like '%' || w || '%'
  )
$$;

/** Collapses runs of spaces and trims. */
create function vialin_private.clean_name(value text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(coalesce(value, ''), '\s+', ' ', 'g'))
$$;

create function vialin_private.check_nickname(value text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if char_length(value) < 3 or char_length(value) > 16 then
    perform vialin_private.fail('nickname_length');
  end if;
  if value !~ '^[A-Za-z0-9áéíóöőúüűÁÉÍÓÖŐÚÜŰäÄ _-]+$' then
    perform vialin_private.fail('nickname_chars');
  end if;
  if vialin_private.has_blocked_word(value) then
    perform vialin_private.fail('nickname_blocked');
  end if;
end $$;

create function vialin_private.check_group_name(value text) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if char_length(value) < 1 or char_length(value) > 30 then
    perform vialin_private.fail('group_name_length');
  end if;
  if vialin_private.has_blocked_word(value) then
    perform vialin_private.fail('group_name_blocked');
  end if;
end $$;

/** Six characters without look-alikes (no 0/O, 1/I/L). */
create function vialin_private.new_join_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.groups where join_code = code);
  end loop;
  return code;
end $$;

create function vialin_private.hash_code(code text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(upper(replace(btrim(code), '-', '')), 'sha256'), 'hex')
$$;

/**
 * Best Score per Player in one Clef mode since `since` (all-time when null), optionally only
 * members of one Group, ranked into Places. Equal Scores go to whoever reached them first.
 */
create function vialin_private.board(p_mode text, p_since timestamptz, p_group uuid)
returns table (place bigint, player_id uuid, nickname text, score integer, achieved_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with bests as (
    select distinct on (g.player_id) g.player_id, g.score, g.played_at
    from public.games g
    where g.clef_mode = p_mode
      and (p_since is null or g.played_at >= p_since)
      and (p_group is null or exists (
        select 1 from public.group_members m where m.group_id = p_group and m.player_id = g.player_id))
    order by g.player_id, g.score desc, g.played_at asc
  )
  select row_number() over (order by b.score desc, b.played_at asc), b.player_id, p.nickname, b.score, b.played_at
  from bests b
  join public.players p on p.id = b.player_id
$$;

create function vialin_private.weekly_place(p_player uuid, p_mode text) returns bigint
language sql stable security definer set search_path = '' as $$
  select b.place from vialin_private.board(p_mode, vialin_private.week_start(), null) b where b.player_id = p_player
$$;

/** When the owner leaves, the longest-standing member takes over; an empty Group is deleted. */
create function vialin_private.hand_over_group(p_group uuid, p_leaving uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  successor uuid;
begin
  select player_id into successor
  from public.group_members
  where group_id = p_group and player_id <> p_leaving
  order by joined_at asc
  limit 1;
  if successor is null then
    delete from public.groups where id = p_group;
  else
    update public.groups set owner_id = successor where id = p_group;
  end if;
end $$;

create function vialin_private.require_owner(p_group uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
begin
  if not exists (select 1 from public.groups where id = p_group and owner_id = pid) then
    perform vialin_private.fail('not_owner');
  end if;
  return pid;
end $$;

create function vialin_private.require_member(p_group uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
begin
  if not exists (select 1 from public.group_members where group_id = p_group and player_id = pid) then
    perform vialin_private.fail('not_member');
  end if;
  return pid;
end $$;

-- ---------------------------------------------------------------- Player

/** The caller's Player with their all-time Best score per Clef mode, or null if they have none yet. */
create function public.my_player() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id,
    'nickname', p.nickname,
    'best', jsonb_build_object(
      'TREBLE_ONLY', coalesce((select max(score) from public.games where player_id = p.id and clef_mode = 'TREBLE_ONLY'), 0),
      'BASS_ONLY', coalesce((select max(score) from public.games where player_id = p.id and clef_mode = 'BASS_ONLY'), 0),
      'BOTH', coalesce((select max(score) from public.games where player_id = p.id and clef_mode = 'BOTH'), 0)
    )
  )
  from public.players p
  where p.auth_uid = auth.uid()
$$;

/** Creates the caller's Player, or renames it. */
create function public.set_nickname(p_nickname text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  nick text := vialin_private.clean_name(p_nickname);
begin
  if auth.uid() is null then
    perform vialin_private.fail('not_signed_in');
  end if;
  perform vialin_private.check_nickname(nick);
  if exists (select 1 from public.players where nickname_key = lower(nick) and auth_uid <> auth.uid()) then
    perform vialin_private.fail('nickname_taken');
  end if;
  insert into public.players (auth_uid, nickname, nickname_key)
  values (auth.uid(), nick, lower(nick))
  on conflict (auth_uid) do update set nickname = excluded.nickname, nickname_key = excluded.nickname_key;
  return public.my_player();
exception
  when unique_violation then
    perform vialin_private.fail('nickname_taken');
    return null;
end $$;

/** A fresh transfer code for the caller's Player; it replaces any earlier one. Shown once, stored hashed. */
create function public.new_transfer_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  raw text := '';
begin
  for i in 1..12 loop
    raw := raw || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  update public.players set transfer_code_hash = vialin_private.hash_code(raw) where id = pid;
  return substr(raw, 1, 4) || '-' || substr(raw, 5, 4) || '-' || substr(raw, 9, 4);
end $$;

/**
 * Continues as the Player the code belongs to, on this device. The code works once. A Player
 * already on this device is replaced only if it has no Games yet.
 */
create function public.use_transfer_code(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  target uuid;
  current_pid uuid := vialin_private.current_player_id();
begin
  if auth.uid() is null then
    perform vialin_private.fail('not_signed_in');
  end if;
  select id into target from public.players where transfer_code_hash = vialin_private.hash_code(p_code);
  if target is null then
    perform vialin_private.fail('transfer_code_invalid');
  end if;
  if current_pid = target then
    return public.my_player();
  end if;
  if current_pid is not null then
    if exists (select 1 from public.games where player_id = current_pid) then
      perform vialin_private.fail('has_own_player');
    end if;
    perform public.delete_my_player();
  end if;
  update public.players set auth_uid = auth.uid(), transfer_code_hash = null where id = target;
  return public.my_player();
end $$;

/** Deletes the caller's Player with all their Games and memberships. */
create function public.delete_my_player() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
  owned uuid;
begin
  for owned in select id from public.groups where owner_id = pid loop
    perform vialin_private.hand_over_group(owned, pid);
  end loop;
  delete from public.players where id = pid;
end $$;

-- ---------------------------------------------------------------- Games

/**
 * Stores a finished Game after basic sanity checks and returns the caller's weekly Place in that
 * Clef mode before and after it. Re-sending the same client_id is harmless.
 */
create function public.submit_game(
  p_client_id uuid,
  p_clef_mode text,
  p_score integer,
  p_correct integer,
  p_answered integer,
  p_average_ms integer,
  p_fastest_ms integer,
  p_played_at timestamptz
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
  before_place bigint;
begin
  if exists (select 1 from public.games where client_id = p_client_id) then
    return jsonb_build_object('before', null, 'after', vialin_private.weekly_place(pid, p_clef_mode));
  end if;
  if p_clef_mode not in ('TREBLE_ONLY', 'BASS_ONLY', 'BOTH')
     or p_correct < 0 or p_answered < p_correct
     -- Each answer takes at least the 150 ms pause plus a reaction, so 60 s allows ~250 at most.
     or p_answered > 250
     or p_score < 0 or p_score > p_correct * 1000
     or p_average_ms < 0 or p_average_ms > 60000
     or p_fastest_ms < 0 or p_fastest_ms > 60000 then
    perform vialin_private.fail('game_invalid');
  end if;
  if (select count(*) from public.games where player_id = pid and received_at > now() - interval '1 hour') >= 30 then
    perform vialin_private.fail('rate_limited');
  end if;

  before_place := vialin_private.weekly_place(pid, p_clef_mode);
  insert into public.games (client_id, player_id, clef_mode, score, correct, answered, average_ms, fastest_ms, played_at)
  values (
    p_client_id, pid, p_clef_mode, p_score, p_correct, p_answered, p_average_ms, p_fastest_ms,
    -- Games queued offline keep their time, but nothing in the future or older than three days.
    least(now(), greatest(coalesce(p_played_at, now()), now() - interval '3 days'))
  );
  return jsonb_build_object('before', before_place, 'after', vialin_private.weekly_place(pid, p_clef_mode));
end $$;

-- ---------------------------------------------------------------- Leaderboards

/**
 * Top 20 of a Leaderboard plus the caller's own row (which may be outside the top 20).
 * p_period: 'week' or 'all'. p_group: null for everyone, else a Group the caller belongs to.
 */
create function public.leaderboard(p_mode text, p_period text, p_group uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.current_player_id();
  since timestamptz := case when p_period = 'week' then vialin_private.week_start() end;
begin
  if p_group is not null then
    perform vialin_private.require_member(p_group);
  end if;
  return (
    with b as (select * from vialin_private.board(p_mode, since, p_group))
    select jsonb_build_object(
      'rows', coalesce((
        select jsonb_agg(jsonb_build_object('place', place, 'nickname', nickname, 'score', score, 'me', player_id = pid) order by place)
        from b where place <= 20), '[]'::jsonb),
      'me', (select jsonb_build_object('place', place, 'nickname', nickname, 'score', score, 'me', true) from b where player_id = pid),
      'players', (select count(*) from b)
    )
  );
end $$;

-- ---------------------------------------------------------------- Groups

create function public.my_groups() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'joinCode', g.join_code,
    'isOwner', g.owner_id = m.player_id,
    'members', (select count(*) from public.group_members x where x.group_id = g.id)
  ) order by lower(g.name)), '[]'::jsonb)
  from public.group_members m
  join public.groups g on g.id = m.group_id
  where m.player_id = vialin_private.current_player_id()
$$;

create function public.create_group(p_name text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
  v_name text := vialin_private.clean_name(p_name);
  gid uuid;
begin
  perform vialin_private.check_group_name(v_name);
  insert into public.groups (name, join_code, owner_id) values (v_name, vialin_private.new_join_code(), pid) returning id into gid;
  insert into public.group_members (group_id, player_id) values (gid, pid);
  return (select jsonb_build_object('id', g.id, 'name', g.name, 'joinCode', g.join_code) from public.groups g where g.id = gid);
end $$;

create function public.join_group(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_player();
  gid uuid;
begin
  select id into gid from public.groups where join_code = upper(btrim(p_code));
  if gid is null then
    perform vialin_private.fail('group_not_found');
  end if;
  if not exists (select 1 from public.group_members where group_id = gid and player_id = pid) then
    if (select count(*) from public.group_members where group_id = gid) >= 100 then
      perform vialin_private.fail('group_full');
    end if;
    insert into public.group_members (group_id, player_id) values (gid, pid);
  end if;
  return (select jsonb_build_object('id', g.id, 'name', g.name, 'joinCode', g.join_code) from public.groups g where g.id = gid);
end $$;

create function public.leave_group(p_group uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_member(p_group);
begin
  delete from public.group_members where group_id = p_group and player_id = pid;
  if exists (select 1 from public.groups where id = p_group and owner_id = pid) then
    perform vialin_private.hand_over_group(p_group, pid);
  end if;
end $$;

create function public.group_member_list(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_member(p_group);
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'playerId', p.id,
      'nickname', p.nickname,
      'isOwner', p.id = g.owner_id,
      'me', p.id = pid
    ) order by p.id <> g.owner_id, lower(p.nickname)), '[]'::jsonb)
    from public.group_members m
    join public.players p on p.id = m.player_id
    join public.groups g on g.id = m.group_id
    where m.group_id = p_group
  );
end $$;

create function public.rename_group(p_group uuid, p_name text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := vialin_private.clean_name(p_name);
begin
  perform vialin_private.require_owner(p_group);
  perform vialin_private.check_group_name(v_name);
  update public.groups set name = v_name where id = p_group;
end $$;

create function public.new_join_code(p_group uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  code text := vialin_private.new_join_code();
begin
  perform vialin_private.require_owner(p_group);
  update public.groups set join_code = code where id = p_group;
  return code;
end $$;

create function public.remove_member(p_group uuid, p_player uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  pid uuid := vialin_private.require_owner(p_group);
begin
  if p_player = pid then
    perform vialin_private.fail('cannot_remove_self');
  end if;
  delete from public.group_members where group_id = p_group and player_id = p_player;
end $$;

create function public.delete_group(p_group uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform vialin_private.require_owner(p_group);
  delete from public.groups where id = p_group;
end $$;

-- ---------------------------------------------------------------- access

revoke all on all tables in schema public from anon, authenticated;
revoke all on schema vialin_private from public, anon, authenticated;
revoke execute on all functions in schema vialin_private from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
