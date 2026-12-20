-- NearMe+: reviews of businesses, written only by teens who were hired there.
create table if not exists business_reviews (
  id bigint generated always as identity primary key,
  business_id bigint not null references users (id) on delete cascade,
  reviewer_id bigint not null references users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  fair_pay boolean not null default true,
  comment text not null default '' check (char_length(comment) <= 600),
  created_at timestamptz not null default now(),
  unique (business_id, reviewer_id)
);
create index if not exists business_reviews_business_idx on business_reviews (business_id);
