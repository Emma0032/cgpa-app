with seed_data (name, grades) as (
  values
    (
      'University of Ibadan (2016/17+ cohort)',
      '{"A": 4, "B": 3, "C": 2, "D": 1, "E": 0}'::jsonb
    ),
    (
      'University of Ilorin (B.Eng. Computer Engineering)',
      '{"A": 5, "B": 4, "C": 3, "D": 2, "E": 1, "F": 0}'::jsonb
    )
)
insert into public.schools (name, grades)
select seed_data.name, seed_data.grades
from seed_data
where not exists (
  select 1
  from public.schools as existing
  where lower(btrim(existing.name)) = lower(seed_data.name)
);
