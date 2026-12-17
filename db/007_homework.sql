-- NearMe+: homework given by a provider to a student, with the student's difficulty rating.
create table if not exists homework (
  id bigint generated always as identity primary key,
  provider_id bigint not null references users (id) on delete cascade,
  student_id bigint not null references users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  due_date date,
  created_at timestamptz not null default now(),
  done_at timestamptz,
  difficulty int check (difficulty between 1 and 5),
  student_note text check (student_note is null or char_length(student_note) <= 500)
);
create index if not exists homework_student_idx on homework (student_id);
create index if not exists homework_provider_idx on homework (provider_id);
