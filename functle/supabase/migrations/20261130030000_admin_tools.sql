-- admin page tools: save a puzzle with its circles in one go, and change someone's role

-- creates a puzzle (no p_id) or updates a future one (p_id), replacing its circles.
-- all in one transaction so a puzzle never ends up half saved.
-- security invoker so the normal admin rls policies still apply
create function public.admin_save_puzzle(
  p_puzzle_date date,
  p_start_x double precision,
  p_start_y double precision,
  p_end_x double precision,
  p_end_y double precision,
  p_circles jsonb,
  p_id bigint default null
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not public.is_admin() then
    raise exception 'only admins can save puzzles' using errcode = '42501';
  end if;

  if p_id is null then
    if p_puzzle_date < current_date then
      raise exception 'puzzle date is in the past';
    end if;

    insert into public.puzzles (puzzle_date, start_x, start_y, end_x, end_y)
    values (p_puzzle_date, p_start_x, p_start_y, p_end_x, p_end_y)
    returning id into v_id;
  else
    -- released puzzles (today or before) can't change, people already played them
    if p_puzzle_date <= current_date then
      raise exception 'can only move a puzzle to a future date';
    end if;

    update public.puzzles
    set puzzle_date = p_puzzle_date,
        start_x = p_start_x,
        start_y = p_start_y,
        end_x = p_end_x,
        end_y = p_end_y
    where id = p_id
      and puzzle_date > current_date
    returning id into v_id;

    if v_id is null then
      raise exception 'puzzle not found or already released';
    end if;

    delete from public.obstacle_circles where puzzle_id = v_id;
  end if;

  insert into public.obstacle_circles (puzzle_id, x, y, radius)
  select v_id, (c ->> 'x')::double precision, (c ->> 'y')::double precision, (c ->> 'radius')::double precision
  from jsonb_array_elements(coalesce(p_circles, '[]'::jsonb)) as c;

  return v_id;
end;
$$;

revoke execute on function public.admin_save_puzzle(date, double precision, double precision, double precision, double precision, jsonb, bigint) from public, anon;
grant execute on function public.admin_save_puzzle(date, double precision, double precision, double precision, double precision, jsonb, bigint) to authenticated;

-- make someone admin or take it away. security definer because nobody can
-- update the role column directly. you can't change your own role, so there's
-- always at least one admin left
create function public.set_user_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'only admins can change roles' using errcode = '42501';
  end if;

  if p_user_id = (select auth.uid()) then
    raise exception 'you can''t change your own role';
  end if;

  if p_role not in ('user', 'admin') then
    raise exception 'invalid role';
  end if;

  update public.profiles set role = p_role where id = p_user_id;
end;
$$;

revoke execute on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
