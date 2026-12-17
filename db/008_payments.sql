-- NearMe+: demo payment marker on bookings (no real card data is ever stored).
alter table bookings add column if not exists paid_at timestamptz;
