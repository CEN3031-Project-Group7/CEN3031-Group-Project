-- daily puzzles from nov 28 to dec 11 so there's always one for today
-- circles only for now. every puzzle was checked to have at least one solution
-- (the comment on each line) and the straight line between the points is always blocked

with new_puzzles (puzzle_date, start_x, start_y, end_x, end_y, circles) as (
  values
    ('2026-11-28'::date,  0,   0, 40,   0, '[[20, 0, 5]]'::jsonb),                       -- -0.05x(x-40)
    ('2026-11-29'::date,  0, -10, 40,  10, '[[20, 0, 4]]'::jsonb),                       -- x/2-10+8sin(pi*x/40)
    ('2026-11-30'::date,  0,   0, 40,   0, '[[10, 0, 4], [30, 0, 4]]'::jsonb),           -- 10sin(pi*x/20)
    ('2026-12-01'::date,  0,  20, 40, -20, '[[20, 0, 5], [10, 15, 3]]'::jsonb),          -- 20-x-10sin(pi*x/40)
    ('2026-12-02'::date,  5,  -5, 45,  15, '[[25, 5, 4], [15, -10, 3]]'::jsonb),         -- x/2-7.5+10sin(pi*(x-5)/40)
    ('2026-12-03'::date,  0,   0, 40,  16, '[[20, 10, 4], [30, 4, 2.5]]'::jsonb),        -- 0.01x^2
    ('2026-12-04'::date,  0, -20, 40, -20, '[[20, -20, 6], [20, 10, 5]]'::jsonb),        -- -20+15sin(pi*x/40)
    ('2026-12-05'::date,  0,  10, 40,  10, '[[10, 10, 3], [20, 10, 3], [30, 10, 3]]'::jsonb), -- 10+8sin(pi*x/40)
    ('2026-12-06'::date,  0,   0, 40,   0, '[[20, 12, 5], [20, -12, 5], [10, 0, 2]]'::jsonb), -- -6sin(pi*x/20)
    ('2026-12-07'::date, -5,   0, 45,   0, '[[20, 0, 8]]'::jsonb),                       -- -0.02(x+5)(x-45)
    ('2026-12-08'::date,  0,  25, 40, -25, '[[20, 0, 5], [10, 10, 3], [30, -14, 3]]'::jsonb), -- 25-1.25x+12sin(pi*x/40)
    ('2026-12-09'::date,  0,   0, 40,   0, '[[20, 0, 4], [20, 15, 4]]'::jsonb),          -- 0.03x(x-40)
    ('2026-12-10'::date,  0, -15, 40,  15, '[[10, -7.5, 3], [30, 7.5, 3], [20, 0, 3]]'::jsonb), -- 0.75x-15+8sin(pi*x/40)
    ('2026-12-11'::date,  0,   5, 40,   5, '[[20, 5, 6], [5, 15, 3], [35, -5, 3]]'::jsonb)      -- 5-0.03x(x-40)
), p as (
  insert into public.puzzles (puzzle_date, start_x, start_y, end_x, end_y)
  select puzzle_date, start_x, start_y, end_x, end_y from new_puzzles
  on conflict (puzzle_date) do nothing
  returning id, puzzle_date
)
insert into public.obstacle_circles (puzzle_id, x, y, radius)
select p.id, (c ->> 0)::double precision, (c ->> 1)::double precision, (c ->> 2)::double precision
from p
join new_puzzles n using (puzzle_date)
cross join lateral jsonb_array_elements(n.circles) c;
