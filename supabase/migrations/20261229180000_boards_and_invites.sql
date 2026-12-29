-- Boards run by a signed-in host, joined by players through an invite code.
-- Players are Supabase anonymous users. They share the "authenticated" role
-- with hosts, so every rule below checks who they are on that board.

create schema if not exists private;
grant usage on schema private to authenticated;

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  size smallint not null check (size between 3 and 7),
  teams_locked boolean not null default false,
  created_at timestamptz not null default now()
);
create index boards_host_id_idx on public.boards (host_id);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_at timestamptz not null default now(),
  -- Target of the players foreign key: a player's team is always on their board.
  unique (id, board_id)
);
create unique index teams_name_key on public.teams (board_id, lower(btrim(name)));

create table public.tiles (
  board_id uuid not null references public.boards (id) on delete cascade,
  position smallint not null check (position >= 0),
  title text not null default '' check (char_length(title) <= 60),
  description text not null default '' check (char_length(description) <= 500),
  primary key (board_id, position)
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  team_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- RuneScape names: up to 12 letters, numbers, spaces, hyphens or underscores.
  rsn text not null check (rsn ~ '^[A-Za-z0-9]([A-Za-z0-9 _-]{0,10}[A-Za-z0-9])?$'),
  joined_at timestamptz not null default now(),
  unique (board_id, user_id),
  -- No cascade: a team with players on it can't be deleted. The check waits
  -- until the end of the statement, so deleting a whole board still works.
  foreign key (team_id, board_id) references public.teams (id, board_id)
);
-- The game treats spaces, hyphens and underscores in names as the same.
create unique index players_rsn_key on public.players (board_id, lower(translate(rsn, '_-', '  ')));
create index players_user_id_idx on public.players (user_id);
create index players_team_id_idx on public.players (team_id, board_id);

-- Kept apart from boards so that players, who can read their board, can't
-- read the code.
create table public.invites (
  board_id uuid primary key references public.boards (id) on delete cascade,
  code text not null unique
);

-- Helpers -------------------------------------------------------------------

create function private.new_invite_code() returns text
language sql volatile set search_path = ''
as $$ select replace(gen_random_uuid()::text, '-', '') $$;

-- Security definer so the policies below don't call each other in a loop.
create function private.is_host(board uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.boards b
    where b.id = board and b.host_id = (select auth.uid())
  )
$$;

create function private.is_player(board uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.players p
    where p.board_id = board and p.user_id = (select auth.uid())
  )
$$;

revoke all on all functions in schema private from public;
grant execute on function private.is_host(uuid), private.is_player(uuid) to authenticated;

-- A board keeps between 1 and 12 teams.
create function private.check_team_count() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  board uuid := coalesce(new.board_id, old.board_id);
  total int;
begin
  -- Locks the board so two changes at once can't both pass. Finds nothing when
  -- the board itself is being deleted, which is fine.
  perform 1 from public.boards where id = board for update;
  if not found then
    return null;
  end if;
  select count(*) into total from public.teams where board_id = board;
  if total < 1 then
    raise exception 'A board needs at least one team.' using errcode = 'P0001';
  elsif total > 12 then
    raise exception 'A board can have up to 12 teams.' using errcode = 'P0001';
  end if;
  return null;
end
$$;
revoke all on function private.check_team_count() from public;
create trigger check_team_count after insert or delete on public.teams
  for each row execute function private.check_team_count();

-- Table access --------------------------------------------------------------

alter table public.boards enable row level security;
alter table public.teams enable row level security;
alter table public.tiles enable row level security;
alter table public.players enable row level security;
alter table public.invites enable row level security;

revoke all on public.boards, public.teams, public.tiles, public.players, public.invites
  from anon, authenticated;

grant select, delete on public.boards to authenticated;
grant update (name, teams_locked) on public.boards to authenticated;
grant select, delete on public.teams to authenticated;
grant insert (board_id, name), update (name) on public.teams to authenticated;
grant select on public.tiles to authenticated;
grant update (title, description) on public.tiles to authenticated;
grant select, delete on public.players to authenticated;
grant select on public.invites to authenticated;

create policy "Host and players read" on public.boards for select to authenticated
  using (host_id = (select auth.uid()) or private.is_player(id));
create policy "Host edits" on public.boards for update to authenticated
  using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "Host deletes" on public.boards for delete to authenticated
  using (host_id = (select auth.uid()));

create policy "Host and players read" on public.teams for select to authenticated
  using (private.is_host(board_id) or private.is_player(board_id));
create policy "Host adds" on public.teams for insert to authenticated
  with check (private.is_host(board_id));
create policy "Host edits" on public.teams for update to authenticated
  using (private.is_host(board_id)) with check (private.is_host(board_id));
create policy "Host deletes" on public.teams for delete to authenticated
  using (private.is_host(board_id));

create policy "Host and players read" on public.tiles for select to authenticated
  using (private.is_host(board_id) or private.is_player(board_id));
create policy "Host edits" on public.tiles for update to authenticated
  using (private.is_host(board_id)) with check (private.is_host(board_id));

create policy "Host and players read" on public.players for select to authenticated
  using (private.is_host(board_id) or private.is_player(board_id));
create policy "Host removes" on public.players for delete to authenticated
  using (private.is_host(board_id));

create policy "Host reads" on public.invites for select to authenticated
  using (private.is_host(board_id));

-- Actions -------------------------------------------------------------------

create function public.create_board(board_name text, board_size int, team_names text[])
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  new_id uuid;
begin
  if (select auth.uid()) is null
     or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in to host a board.' using errcode = '42501';
  end if;
  if coalesce(cardinality(team_names), 0) not between 1 and 12 then
    raise exception 'A board needs between 1 and 12 teams.' using errcode = 'P0001';
  end if;

  insert into public.boards (host_id, name, size)
  values ((select auth.uid()), btrim(board_name), board_size)
  returning id into new_id;

  insert into public.teams (board_id, name)
  select new_id, btrim(t) from unnest(team_names) as t;

  insert into public.tiles (board_id, position)
  select new_id, p from generate_series(0, board_size * board_size - 1) as p;

  insert into public.invites (board_id, code)
  values (new_id, private.new_invite_code());

  return new_id;
end
$$;

-- What the join page shows. Works before the visitor has any session.
create function public.get_invite(invite_code text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'board_id', b.id,
    'board_name', b.name,
    'teams_locked', b.teams_locked,
    'teams', (
      select jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'name', t.name,
          'players', (select count(*) from public.players p where p.team_id = t.id)
        ) order by t.created_at, t.name
      )
      from public.teams t where t.board_id = b.id
    )
  )
  from public.invites i join public.boards b on b.id = i.board_id
  where i.code = invite_code
$$;

create function public.join_board(invite_code text, player_name text, team uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  board public.boards;
  taken text;
begin
  if (select auth.uid()) is null then
    raise exception 'No session.' using errcode = '42501';
  end if;

  -- Share lock: a join can't slip past the host locking teams.
  select b.* into board
  from public.boards b join public.invites i on i.board_id = b.id
  where i.code = invite_code
  for share of b;
  if not found then
    raise exception 'This invite link no longer works. Ask your host for a new one.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.players
    where board_id = board.id and user_id = (select auth.uid())
  ) then
    return board.id;
  end if;
  if board.teams_locked then
    raise exception 'The host has locked the teams, so nobody new can join right now.'
      using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.teams where id = team and board_id = board.id
  ) then
    raise exception 'Pick a team.' using errcode = 'P0001';
  end if;

  insert into public.players (board_id, team_id, user_id, rsn)
  values (board.id, team, (select auth.uid()), btrim(player_name));
  return board.id;
exception
  when unique_violation then
    get stacked diagnostics taken = constraint_name;
    if taken = 'players_rsn_key' then
      raise exception 'That name is already on this board. If it''s yours, ask your host to remove the old entry and join again.'
        using errcode = 'P0001';
    end if;
    -- The same visitor pressed Join twice.
    return board.id;
  when check_violation then
    raise exception 'Enter your RuneScape name: up to 12 letters, numbers, spaces, - or _.'
      using errcode = 'P0001';
end
$$;

create function public.switch_team(board uuid, team uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  locked boolean;
begin
  select teams_locked into locked from public.boards where id = board for share;
  if locked then
    raise exception 'The host has locked the teams.' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.teams where id = team and board_id = board
  ) then
    raise exception 'Pick a team.' using errcode = 'P0001';
  end if;
  update public.players set team_id = team
  where board_id = board and user_id = (select auth.uid());
  if not found then
    raise exception 'You are not on this board.' using errcode = '42501';
  end if;
end
$$;

create function public.replace_invite(board uuid) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  new_code text := private.new_invite_code();
begin
  if not private.is_host(board) then
    raise exception 'Only the host can replace the link.' using errcode = '42501';
  end if;
  update public.invites set code = new_code where board_id = board;
  return new_code;
end
$$;

revoke all on function
  public.create_board(text, int, text[]),
  public.get_invite(text),
  public.join_board(text, text, uuid),
  public.switch_team(uuid, uuid),
  public.replace_invite(uuid)
from public, anon, authenticated;

grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function
  public.create_board(text, int, text[]),
  public.join_board(text, text, uuid),
  public.switch_team(uuid, uuid),
  public.replace_invite(uuid)
to authenticated;
