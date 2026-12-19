-- Run once if your database already has tables from an earlier version.
-- Safe to run more than once. Keeps all accounts, categories and expenses.
create table if not exists wallets(
  id serial primary key, user_id int not null references users(id) on delete cascade,
  name text not null, icon text not null default 'wallet');
insert into wallets(user_id,name,icon)
  select u.id,'Cash','wallet' from users u where not exists (select 1 from wallets w where w.user_id=u.id);
alter table transactions add column if not exists wallet_id int references wallets(id) on delete cascade;
alter table recurring add column if not exists wallet_id int references wallets(id) on delete cascade;
update transactions t set wallet_id=(select min(w.id) from wallets w where w.user_id=t.user_id) where t.wallet_id is null;
update recurring r set wallet_id=(select min(w.id) from wallets w where w.user_id=r.user_id) where r.wallet_id is null;
alter table transactions alter column wallet_id set not null;
alter table recurring alter column wallet_id set not null;
alter table wallets add column if not exists theme text not null default 'auto';
