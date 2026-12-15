-- Run once if you already created the tables with the older version
alter table transactions drop column if exists wallet_id;
alter table recurring drop column if exists wallet_id;
drop table if exists wallets;
