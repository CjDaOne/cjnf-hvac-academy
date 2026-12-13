create table if not exists public.learner_course_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  progress_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, course_slug)
);

alter table public.learner_course_progress enable row level security;

drop policy if exists "Users manage own course progress" on public.learner_course_progress;

create policy "Users manage own course progress"
  on public.learner_course_progress
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
