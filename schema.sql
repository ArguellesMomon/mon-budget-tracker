create table if not exists users(
  id serial primary key, username text unique not null, hash text not null,
  allowance numeric not null default 0, period text not null default 'week',
  week_start int not null default 1, created timestamptz default now());
create table if not exists wallets(
  id serial primary key, user_id int not null references users(id) on delete cascade,
  name text not null, icon text not null default 'wallet', theme text not null default 'auto');
create table if not exists categories(
  id serial primary key, user_id int not null references users(id) on delete cascade,
  name text not null, icon text not null default 'tag', color text not null default '#2cff8a',
  kind text not null check (kind in ('expense','income')), budget numeric);
create table if not exists transactions(
  id serial primary key, user_id int not null references users(id) on delete cascade,
  wallet_id int not null references wallets(id) on delete cascade,
  category_id int references categories(id) on delete set null,
  kind text not null check (kind in ('expense','income')), amount numeric not null check (amount>0),
  note text not null default '', date date not null, created timestamptz default now());
create index if not exists tx_user_date on transactions(user_id,date desc);
create table if not exists recurring(
  id serial primary key, user_id int not null references users(id) on delete cascade,
  wallet_id int not null references wallets(id) on delete cascade,
  category_id int references categories(id) on delete set null,
  kind text not null check (kind in ('expense','income')), amount numeric not null check (amount>0),
  note text not null default '', freq text not null check (freq in ('daily','weekly','monthly')),
  next_date date not null, active boolean not null default true);
