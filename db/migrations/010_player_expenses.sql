create table club_finance.player_expenses (
 sequence bigint generated always as identity unique,
 data jsonb not null,
 id text generated always as (data->>'id') stored primary key,
 player_id text generated always as (data->>'playerId') stored not null,
 period text generated always as (data->>'period') stored not null,
 date text generated always as (data->>'date') stored not null,
 amount numeric generated always as ((data->>'amount')::numeric) stored not null check(amount > 0),
 check(length(id)>0),
 check(date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 check(period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 check(period = substring(date from 1 for 7))
);
create index player_expenses_player_period on club_finance.player_expenses(player_id, period);
alter table club_finance.player_expenses enable row level security;
revoke all on club_finance.player_expenses from public, anon, authenticated;
