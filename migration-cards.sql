-- Run once to enable wallet card colours. Safe to run more than once. Keeps all data.
alter table wallets add column if not exists theme text not null default 'auto';
