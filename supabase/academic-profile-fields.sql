alter table public.profiles
  add column if not exists institution_name text,
  add column if not exists grading_scale jsonb,
  add column if not exists academic_calendar text,
  add column if not exists program text,
  add column if not exists current_level text,
  add column if not exists current_term text,
  add column if not exists graduation_credits numeric(8, 2);

alter table public.profiles
  alter column school_id drop not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_academic_calendar_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_academic_calendar_check
      check (academic_calendar is null or academic_calendar in ('semesters', 'trimesters'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_grading_scale_object_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_grading_scale_object_check
      check (grading_scale is null or jsonb_typeof(grading_scale) = 'object');
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_graduation_credits_positive_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_graduation_credits_positive_check
      check (graduation_credits is null or graduation_credits > 0);
  end if;
end $$;
