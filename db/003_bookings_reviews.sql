-- NearMe+: bookings, reviews, verification flag and demo marker.

alter table users add column if not exists verified boolean not null default false;
alter table users add column if not exists is_demo boolean not null default false;

create table if not exists bookings (
  id bigint generated always as identity primary key,
  customer_id bigint not null references users (id) on delete cascade,
  provider_id bigint not null references users (id) on delete cascade,
  booking_date date not null,
  slot text not null check (char_length(slot) <= 10),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_customer_idx on bookings (customer_id);
create index if not exists bookings_provider_idx on bookings (provider_id);

create table if not exists reviews (
  id bigint generated always as identity primary key,
  booking_id bigint unique references bookings (id) on delete set null,
  provider_id bigint not null references users (id) on delete cascade,
  reviewer_id bigint references users (id) on delete set null,
  reviewer_name text not null check (char_length(reviewer_name) between 1 and 80),
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  recommend boolean not null default true,
  professionalism int check (professionalism between 1 and 5),
  communication int check (communication between 1 and 5),
  price int check (price between 1 and 5),
  punctuality int check (punctuality between 1 and 5),
  provider_reply text check (provider_reply is null or char_length(provider_reply) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists reviews_provider_idx on reviews (provider_id);
