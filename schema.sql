create table members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  plan_name text not null,
  fee integer not null check (fee > 0),
  duration_months integer not null check (duration_months between 1 and 36),
  expires_on date not null,
  pay_token text not null unique,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  amount integer not null,
  months integer not null,
  status text not null default 'pending',
  url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- Only the server (service role key) can read or write.
alter table members enable row level security;
alter table payments enable row level security;

-- Marks a payment paid and renews the member exactly once.
create function complete_payment(p_id uuid) returns boolean
language plpgsql as $$
declare p payments%rowtype;
begin
  update payments set status = 'paid', paid_at = now()
    where id = p_id and status = 'pending' returning * into p;
  if not found then return false; end if;
  update members set expires_on =
    (greatest(expires_on, (now() at time zone 'Asia/Kolkata')::date)
      + make_interval(months => p.months))::date
    where id = p.member_id;
  return true;
end $$;

revoke execute on function complete_payment(uuid) from public, anon, authenticated;
grant execute on function complete_payment(uuid) to service_role;
