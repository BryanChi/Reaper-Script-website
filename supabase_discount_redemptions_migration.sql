-- One-time discount codes (api/_lib/discounts.js singleUse): the PayPal order that used each one.
-- The server (service role) claims a code before it captures the payment; the primary key makes a
-- second order for the same code fail. Applied to the live project 2026-12-13.
create table if not exists public.discount_redemptions (
  discount_id text primary key,
  order_id text not null,
  email text,
  product text,
  redeemed_at timestamptz not null default now()
);
alter table public.discount_redemptions enable row level security;
