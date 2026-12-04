-- Ask Backroom counters. Run by hand in the Neon SQL editor.
-- Set ASK_DATABASE_URL for the Ask route's server runtime after applying the schema.
-- The app reserves a generation before calling the gateway and later settles measured usage.
-- No IP is stored. Visitor keys are keyed hashes of the opaque visitor id and the UTC day.

begin;

create table if not exists public.ask_usage (
  day date not null,
  visitor text not null,
  tokens int not null default 0 check (tokens >= 0),
  requests int not null default 0 check (requests >= 0),
  cost_microusd bigint not null default 0 check (cost_microusd >= 0),
  request_times timestamptz[] not null default '{}',
  primary key (day, visitor)
);

-- All admissions lock the site row first. The visitor and site checks and updates share a transaction.
create or replace function public.reserve_ask(
  usage_day date,
  visitor_key text,
  requested_at timestamptz,
  reserved_tokens int,
  reserved_cost bigint,
  token_limit int,
  rate_limit int,
  site_limit bigint,
  starts_task boolean
) returns table (reason text, first_request_ms bigint)
language plpgsql
as $$
declare
  site_cost bigint;
  visitor_tokens int;
  recent timestamptz[];
begin
  insert into public.ask_usage (day, visitor) values (usage_day, 'site')
    on conflict (day, visitor) do nothing;
  select cost_microusd into site_cost from public.ask_usage
    where day = usage_day and visitor = 'site' for update;

  insert into public.ask_usage (day, visitor) values (usage_day, visitor_key)
    on conflict (day, visitor) do nothing;
  select tokens, array(select stamp from unnest(request_times) as stamp
    where stamp > requested_at - interval '1 minute' order by stamp)
    into visitor_tokens, recent from public.ask_usage
    where day = usage_day and visitor = visitor_key for update;

  if starts_task and cardinality(recent) >= rate_limit then
    return query select 'rate'::text, (extract(epoch from recent[1]) * 1000)::bigint;
  elsif visitor_tokens + reserved_tokens > token_limit then
    return query select 'tokens'::text, null::bigint;
  elsif site_cost + reserved_cost > site_limit then
    return query select 'budget'::text, null::bigint;
  else
    update public.ask_usage
      set tokens = tokens + reserved_tokens, requests = requests + case when starts_task then 1 else 0 end, cost_microusd = cost_microusd + reserved_cost,
          request_times = case when visitor <> 'site' and starts_task then array_append(recent, requested_at) else request_times end
      where day = usage_day and visitor in ('site', visitor_key);
    return query select 'ok'::text, null::bigint;
  end if;
end;
$$;

commit;
