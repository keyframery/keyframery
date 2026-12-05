-- Ask Backroom counters. Run by hand in the Neon SQL editor.
-- Set ASK_DATABASE_URL for the Ask route's server runtime after applying the schema.
-- The app reserves each generation against the site budget and settles measured cost.
-- Visitor rows count tasks. No IP is stored.
begin;

create table if not exists public.ask_usage (
  day date not null,
  visitor text not null,
  tasks int not null default 0 check (tasks >= 0),
  cost_microusd bigint not null default 0 check (cost_microusd >= 0),
  task_times timestamptz[] not null default '{}',
  primary key (day, visitor)
);

-- On a database that already has the phase 1 counters, add task-specific
-- columns and leave historical generation counts untouched.
alter table public.ask_usage add column if not exists tasks int not null default 0 check (tasks >= 0);
alter table public.ask_usage add column if not exists task_times timestamptz[] not null default '{}';

create table if not exists public.ask_generation (
  day date not null,
  visitor text not null,
  task text not null,
  step int not null check (step > 0),
  primary key (day, visitor, task, step)
);

-- All admissions lock the site row first. The checks and reservation share a transaction.
create or replace function public.reserve_ask(
  usage_day date,
  visitor_key text,
  requested_at timestamptz,
  task_key text,
  task_step int,
  reserved_cost bigint,
  daily_limit int,
  rate_limit int,
  site_limit bigint
) returns table (reason text, first_task_ms bigint, tasks_used int)
language plpgsql
as $$
declare
  site_cost bigint;
  visitor_tasks int;
  recent timestamptz[];
begin
  insert into public.ask_usage (day, visitor) values (usage_day, 'site')
    on conflict (day, visitor) do nothing;
  select cost_microusd into site_cost from public.ask_usage
    where day = usage_day and visitor = 'site' for update;

  if exists (select 1 from public.ask_generation
      where day = usage_day and visitor = visitor_key and task = task_key and step = task_step) then
    return query select 'replay'::text, null::bigint, null::int;
    return;
  end if;

  if task_step = 1 then
    insert into public.ask_usage (day, visitor) values (usage_day, visitor_key)
      on conflict (day, visitor) do nothing;
    select tasks, array(select stamp from unnest(task_times) as stamp
      where stamp > requested_at - interval '1 minute' order by stamp)
      into visitor_tasks, recent from public.ask_usage
      where day = usage_day and visitor = visitor_key for update;

    if visitor_tasks >= daily_limit then
      return query select 'daily'::text, null::bigint, visitor_tasks;
      return;
    elsif cardinality(recent) >= rate_limit then
      return query select 'rate'::text, (extract(epoch from recent[1]) * 1000)::bigint, visitor_tasks;
      return;
    end if;
  end if;

  if site_cost + reserved_cost > site_limit then
    return query select 'budget'::text, null::bigint, visitor_tasks;
    return;
  end if;

  insert into public.ask_generation (day, visitor, task, step)
    values (usage_day, visitor_key, task_key, task_step);
  update public.ask_usage set cost_microusd = cost_microusd + reserved_cost
    where day = usage_day and visitor = 'site';
  if task_step = 1 then
    visitor_tasks := visitor_tasks + 1;
    update public.ask_usage set tasks = visitor_tasks, task_times = array_append(recent, requested_at)
      where day = usage_day and visitor = visitor_key;
  end if;
  return query select 'ok'::text, null::bigint, visitor_tasks;
end;
$$;

-- What people ask: one row per Ask step (step 1 carries the request text). Kept so the owner can see what
-- visitors try. The text is cut to 500 characters with emails and long numbers removed before it is stored;
-- the visitor code is the same daily code as above (it can't be turned back into an address). No IP is stored.
create table if not exists public.ask_log (
  task text not null,
  step int not null check (step > 0),
  visitor text not null,
  at timestamptz not null default now(),
  country text,
  prompt text,
  tools text[] not null default '{}',
  answer text,
  outcome text not null default 'running',
  cost_microusd bigint not null default 0 check (cost_microusd >= 0),
  primary key (task, visitor, step)
);
create index if not exists ask_log_at_idx on public.ask_log (at desc);

commit;
