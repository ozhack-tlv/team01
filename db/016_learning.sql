-- NearMe+: learning tracks (a goal, a weekly plan and a checklist of milestones).
create table if not exists learning_tracks (
  id bigint generated always as identity primary key,
  user_id bigint not null references users (id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  goal text not null check (char_length(goal) between 2 and 120),
  weeks int not null check (weeks between 2 and 12),
  lessons_per_week int not null check (lessons_per_week between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists learning_tracks_user_idx on learning_tracks (user_id);

create table if not exists learning_steps (
  id bigint generated always as identity primary key,
  track_id bigint not null references learning_tracks (id) on delete cascade,
  position int not null,
  week int not null,
  title text not null check (char_length(title) <= 160),
  done_at timestamptz
);
create index if not exists learning_steps_track_idx on learning_steps (track_id);
