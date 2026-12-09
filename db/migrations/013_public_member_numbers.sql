-- Keep the original identity for internal use. The card has its own stable number.
alter table club_directory.accounts
  add column public_member_number integer unique
    check (public_member_number between 100000 and 999999);

create function club_directory.allocate_member_number() returns integer
language plpgsql volatile
set search_path = pg_catalog
as $$
declare
  candidate integer;
begin
  -- Serialize allocations, including concurrent registrations and imports.
  perform pg_advisory_xact_lock(827415093);
  for attempt in 1..100 loop
    candidate := 100000 + floor(random() * 900000)::integer;
    if not exists (
      select 1 from club_directory.accounts where public_member_number = candidate
    ) then
      return candidate;
    end if;
  end loop;
  raise exception 'No se pudo asignar un número de socio disponible.';
end;
$$;

revoke all on function club_directory.allocate_member_number() from public, anon, authenticated;

alter table club_directory.accounts
  alter column public_member_number set default club_directory.allocate_member_number();

update club_directory.accounts set public_member_number = default
where public_member_number is null;

alter table club_directory.accounts
  alter column public_member_number set not null;
