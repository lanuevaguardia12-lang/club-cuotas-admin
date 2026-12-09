alter table club_directory.accounts
  add column member_number integer generated always as identity;

alter table club_directory.accounts
  add constraint accounts_member_number_unique unique (member_number);
