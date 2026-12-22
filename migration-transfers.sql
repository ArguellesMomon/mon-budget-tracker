-- Run once to enable transfers between wallets and set-aside money. Safe to run more than once. Keeps all data.
alter table transactions add column if not exists to_wallet_id int references wallets(id) on delete cascade;
alter table transactions drop constraint if exists transactions_kind_check;
alter table transactions add constraint transactions_kind_check check (kind in ('expense','income','aside','transfer'));
alter table transactions drop constraint if exists transactions_transfer_check;
alter table transactions add constraint transactions_transfer_check check (
  (kind='transfer' and to_wallet_id is not null and to_wallet_id<>wallet_id) or (kind<>'transfer' and to_wallet_id is null));
