-- Two kinds of board: a bingo grid of any shape, and a chutes-and-ladders path.
-- A path's length is its number of tiles, so only bingo has a width and height.

alter table public.boards
  add column kind text not null default 'bingo' check (kind in ('bingo', 'chutes')),
  add column width smallint,
  add column height smallint;
update public.boards set width = size, height = size;
alter table public.boards
  alter column kind drop default,
  add constraint boards_shape check (
    case kind
      when 'bingo' then width is not null and height is not null
        and width between 2 and 10 and height between 2 and 10
      else width is null and height is null
    end
  ),
  drop column size;
-- For the site as it was before this change. Drop it once nothing reads it.
alter table public.boards
  add column size smallint generated always as (width) stored;

-- Chutes go to a lower position, ladders to a higher one.
create table public.jumps (
  -- Not keyed by position: the API would then see jumps as a link between
  -- boards and tiles, and refuse to guess which one "tiles" means.
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  from_position smallint not null check (from_position > 0),
  to_position smallint not null check (to_position <> from_position),
  unique (board_id, from_position),
  unique (board_id, to_position),
  foreign key (board_id, from_position) references public.tiles (board_id, position) on delete cascade,
  foreign key (board_id, to_position) references public.tiles (board_id, position) on delete cascade
);

alter table public.jumps enable row level security;
revoke all on public.jumps from anon, authenticated;
-- Adding goes through add_jump, which checks the rules between jumps.
grant select, delete on public.jumps to authenticated;
create policy "Host and players read" on public.jumps for select to authenticated
  using (private.is_host(board_id) or private.is_player(board_id));
create policy "Host deletes" on public.jumps for delete to authenticated
  using (private.is_host(board_id));

-- A tile is either a task or the start of a chute or ladder, never both.
-- add_jump checks the other way round.
create function private.keep_jump_tiles_empty() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from public.jumps
    where board_id = new.board_id and from_position = new.position
  ) then
    raise exception 'This tile moves teams, so it can''t have a task.' using errcode = 'P0001';
  end if;
  return new;
end
$$;
create trigger keep_jump_tiles_empty
  before update of title, description on public.tiles
  for each row when (new.title <> '' or new.description <> '')
  execute function private.keep_jump_tiles_empty();

-- Actions -------------------------------------------------------------------

create function private.new_board(
  board_name text, board_kind text, board_width int, board_height int,
  tile_count int, team_names text[]
) returns uuid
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

  insert into public.boards (host_id, name, kind, width, height)
  values ((select auth.uid()), btrim(board_name), board_kind, board_width, board_height)
  returning id into new_id;

  insert into public.teams (board_id, name)
  select new_id, btrim(t) from unnest(team_names) as t;

  insert into public.tiles (board_id, position)
  select new_id, p from generate_series(0, tile_count - 1) as p;

  insert into public.invites (board_id, code)
  values (new_id, private.new_invite_code());

  return new_id;
end
$$;
revoke all on function private.new_board(text, text, int, int, int, text[]) from public;

create function public.create_bingo_board(
  board_name text, board_width int, board_height int, team_names text[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
begin
  if board_width between 2 and 10 and board_height between 2 and 10 then
    return private.new_board(
      board_name, 'bingo', board_width, board_height, board_width * board_height, team_names);
  end if;
  raise exception 'Width and height can each be from 2 to 10.' using errcode = 'P0001';
end
$$;

create function public.create_chutes_board(
  board_name text, board_length int, team_names text[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
begin
  if board_length between 10 and 100 then
    return private.new_board(board_name, 'chutes', null, null, board_length, team_names);
  end if;
  raise exception 'The path can be from 10 to 100 tiles long.' using errcode = 'P0001';
end
$$;

-- Also for the site as it was before this change.
create or replace function public.create_board(board_name text, board_size int, team_names text[])
returns uuid
language sql security definer set search_path = ''
as $$ select public.create_bingo_board(board_name, board_size, board_size, team_names) $$;

-- Takes tile numbers as people see them, counting from 1.
create function public.add_jump(board uuid, from_tile int, to_tile int) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  board_kind text;
  total int;
begin
  if not private.is_host(board) then
    raise exception 'Only the host can add chutes and ladders.' using errcode = '42501';
  end if;
  -- Locks the board so two additions at once can't both pass.
  select kind into board_kind from public.boards where id = board for update;
  if board_kind <> 'chutes' then
    raise exception 'Only a chutes and ladders board can have these.' using errcode = 'P0001';
  end if;

  select count(*) into total from public.tiles where board_id = board;
  if from_tile is null or to_tile is null
     or from_tile not between 1 and total or to_tile not between 1 and total then
    raise exception 'Use tile numbers from 1 to %.', total using errcode = 'P0001';
  elsif from_tile = to_tile then
    raise exception 'Pick two different tiles.' using errcode = 'P0001';
  elsif from_tile = 1 or from_tile = total then
    raise exception 'A chute or ladder can''t start on the first or last tile.' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.jumps
    where board_id = board
      and (from_position in (from_tile - 1, to_tile - 1)
        or to_position in (from_tile - 1, to_tile - 1))
  ) then
    raise exception 'One of those tiles already has a chute or ladder.' using errcode = 'P0001';
  end if;

  -- Locks the tile so a task can't be saved on it at the same moment.
  perform 1 from public.tiles
  where board_id = board and position = from_tile - 1 for update;
  if exists (
    select 1 from public.tiles
    where board_id = board and position = from_tile - 1
      and (title <> '' or description <> '')
  ) then
    raise exception 'Tile % has a task. Clear it first, or start from another tile.', from_tile
      using errcode = 'P0001';
  end if;

  insert into public.jumps (board_id, from_position, to_position)
  values (board, from_tile - 1, to_tile - 1);

  -- A die moves at most six tiles, so six chutes in a row could never be passed.
  if exists (
    select 1 from public.jumps a
    where a.board_id = board and (
      select count(*) from public.jumps b
      where b.board_id = board and b.to_position < b.from_position
        and b.from_position between a.from_position and a.from_position + 5
    ) = 6
  ) then
    raise exception 'Six chutes in a row would block the path. Leave a gap.' using errcode = 'P0001';
  end if;
end
$$;

revoke all on function
  public.create_bingo_board(text, int, int, text[]),
  public.create_chutes_board(text, int, text[]),
  public.add_jump(uuid, int, int)
from public, anon, authenticated;
grant execute on function
  public.create_bingo_board(text, int, int, text[]),
  public.create_chutes_board(text, int, text[]),
  public.add_jump(uuid, int, int)
to authenticated;
