-- Renumber once, in the order of the original account identities.
select pg_advisory_xact_lock(827415093);

alter table club_directory.accounts
  drop constraint accounts_public_member_number_check,
  drop constraint accounts_public_member_number_key;

with numbered as (
  select member_number, row_number() over (order by member_number) as new_number
  from club_directory.accounts
)
update club_directory.accounts as account
set public_member_number = numbered.new_number
from numbered
where account.member_number = numbered.member_number;

alter table club_directory.accounts
  add constraint accounts_public_member_number_check check (public_member_number > 0),
  add constraint accounts_public_member_number_key unique (public_member_number);

-- Upserts evaluate the default even on profile edits. Only a committed new
-- account should advance the next number, so serialize reads of the maximum.
create or replace function club_directory.allocate_member_number() returns integer
language plpgsql volatile
set search_path = pg_catalog
as $$
begin
  perform pg_advisory_xact_lock(827415093);
  return (select coalesce(max(public_member_number), 0) + 1 from club_directory.accounts);
end;
$$;
