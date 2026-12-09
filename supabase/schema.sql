
/*
 * Creates the PotLuck database: profiles (users), groups, group members, expenses,
 * expense splits, budgets and settlements. It takes no input and is run once in the
 * Supabase SQL Editor. Money is stored as whole cents so splits never have rounding errors.
 * Row Level Security keeps every user inside the groups they belong to, a trigger creates
 * a profile for each new user, and two functions let the app create a group and join one
 * by invite code.
 */

-- Users: extends Supabase Auth with a name, e-transfer email and appearance setting
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  etransfer_email text,
  avatar_url text,
  appearance text not null default 'system' check (appearance in ('system', 'light', 'dark')),
  created_at timestamptz not null default now()
);

-- Groups people share expenses in
create table public.groups (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 1 and 60),
  invite_code text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Who is in each group
create table public.group_members (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

-- Expenses paid by one member of a group
create table public.expenses (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  paid_by uuid not null references public.profiles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  description text not null check (char_length(trim(description)) between 1 and 100),
  amount_cents integer not null check (amount_cents > 0),
  category text not null default 'Other',
  split_type text not null default 'equal' check (split_type in ('equal', 'amounts', 'percent')),
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);

-- Each person's share of an expense, one row per person (ADR-005).
-- Shares must add up to the expense total; leftover cents go to the payer (app logic).
create table public.expense_splits (
  id bigint generated always as identity primary key,
  expense_id bigint not null references public.expenses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete restrict,
  share_cents integer not null check (share_cents >= 0),
  unique (expense_id, user_id)
);

-- A user's personal budget in a group. category null = all categories.
-- Spending is counted from the user's own expense_splits ("your share only").
create table public.budgets (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text,
  limit_cents integer not null check (limit_cents > 0),
  period text not null default 'monthly' check (period in ('weekly', 'monthly', 'never')),
  created_at timestamptz not null default now(),
  unique nulls not distinct (group_id, user_id, category)
);

-- Payments made outside the app (e-transfer); from_user pays to_user
create table public.settlements (
  id bigint generated always as identity primary key,
  group_id bigint not null references public.groups(id) on delete cascade,
  from_user uuid not null references public.profiles(id) on delete restrict,
  to_user uuid not null references public.profiles(id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  check (from_user <> to_user)
);

-- Indexes for the columns the app looks things up by most
create index idx_group_members_user on public.group_members (user_id);
create index idx_expenses_group_date on public.expenses (group_id, spent_on desc);
create index idx_expense_splits_user on public.expense_splits (user_id);
create index idx_budgets_user on public.budgets (user_id);
create index idx_settlements_group on public.settlements (group_id);

-- Turn on Row Level Security
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.budgets enable row level security;
alter table public.settlements enable row level security;

-- Create a profile row automatically for every new user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper: is the current user in this group?
-- security definer lets it read group_members without triggering the group_members policies again
create or replace function public.is_group_member(p_group_id bigint)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = (select auth.uid())
  );
$$;

-- Helper: does the current user own this group?
create or replace function public.is_group_owner(p_group_id bigint)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = (select auth.uid()) and role = 'owner'
  );
$$;

-- Helper: is some other user in this group? (used to check payers and payees)
create or replace function public.is_user_in_group(p_group_id bigint, p_user_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_user_id
  );
$$;

-- Helper: does the current user share any group with this user?
create or replace function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id
  );
$$;

-- Helper: can the current user change this expense? (group member who created or paid it)
create or replace function public.can_edit_expense(p_expense_id bigint)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.expenses e
    where e.id = p_expense_id
      and public.is_group_member(e.group_id)
      and (select auth.uid()) in (e.created_by, e.paid_by)
  );
$$;

-- PROFILES: users see themselves and people in their groups, and edit only their own row
create policy "Users read own and group members' profiles"
  on public.profiles for select
  using ((select auth.uid()) = id or public.shares_group_with(id));

create policy "Users update own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Users may change their settings only, never their id or sign-in email
revoke update on public.profiles from public, anon, authenticated;
grant update (full_name, etransfer_email, avatar_url, appearance)
on public.profiles to authenticated;

-- GROUPS: members can read; owners can rename or delete. Creating and joining use the functions below.
create policy "Members read their groups"
  on public.groups for select
  using (public.is_group_member(id));

create policy "Owners update groups"
  on public.groups for update
  using (public.is_group_owner(id))
  with check (public.is_group_owner(id));

create policy "Owners delete groups"
  on public.groups for delete
  using (public.is_group_owner(id));

-- GROUP MEMBERS: members see who else is in the group; you can leave, owners can remove people
create policy "Members read group members"
  on public.group_members for select
  using (public.is_group_member(group_id));

create policy "Members leave or owners remove"
  on public.group_members for delete
  using ((select auth.uid()) = user_id or public.is_group_owner(group_id));

-- EXPENSES: members read all; you add expenses as yourself, paid by a group member;
-- the creator or payer can edit or delete
create policy "Members read group expenses"
  on public.expenses for select
  using (public.is_group_member(group_id));

create policy "Members add expenses"
  on public.expenses for insert
  with check (
    (select auth.uid()) = created_by
    and public.is_group_member(group_id)
    and public.is_user_in_group(group_id, paid_by)
  );

create policy "Creator or payer updates expenses"
  on public.expenses for update
  using (public.can_edit_expense(id))
  with check (public.is_group_member(group_id) and public.is_user_in_group(group_id, paid_by));

create policy "Creator or payer deletes expenses"
  on public.expenses for delete
  using (public.can_edit_expense(id));

-- EXPENSE SPLITS: readable by the group; changed by whoever can edit the expense
create policy "Members read expense splits"
  on public.expense_splits for select
  using (exists (
    select 1 from public.expenses e
    where e.id = expense_id and public.is_group_member(e.group_id)
  ));

create policy "Expense editors manage splits"
  on public.expense_splits for all
  using (public.can_edit_expense(expense_id))
  with check (public.can_edit_expense(expense_id));

-- BUDGETS: each user manages only their own budgets, in groups they belong to
create policy "Users manage own budgets"
  on public.budgets for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and public.is_group_member(group_id));

-- SETTLEMENTS: members read; the payer records one; participants update status
create policy "Members read settlements"
  on public.settlements for select
  using (public.is_group_member(group_id));

create policy "Payer records settlement"
  on public.settlements for insert
  with check (
    (select auth.uid()) = from_user
    and public.is_group_member(group_id)
    and public.is_user_in_group(group_id, to_user)
  );

-- Users can update only settlement status fields.
revoke update on public.settlements from public, anon, authenticated;

grant update (status, confirmed_at)
on public.settlements to authenticated;

-- Validate settlement updates.
create or replace function public.validate_settlement_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'You must be logged in to update a settlement.';
  end if;

  -- Original payment details must never change.
  if new.id is distinct from old.id
    or new.group_id is distinct from old.group_id
    or new.from_user is distinct from old.from_user
    or new.to_user is distinct from old.to_user
    or new.amount_cents is distinct from old.amount_cents
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Original settlement details cannot be changed.';
  end if;

  -- Only pending settlements can be updated.
  if old.status <> 'pending' then
    raise exception 'Only pending settlements can be updated.';
  end if;

  -- Only the recipient can confirm a payment.
  if new.status = 'confirmed' then
    if v_user_id <> old.to_user then
      raise exception 'Only the recipient can confirm a payment.';
    end if;

    new.confirmed_at := now();

  -- Either participant can cancel a pending payment.
  elsif new.status = 'cancelled' then
    if v_user_id not in (old.from_user, old.to_user) then
      raise exception 'Only settlement participants can cancel a payment.';
    end if;

    new.confirmed_at := null;

  else
    raise exception 'Invalid settlement status transition.';
  end if;

  return new;
end;
$$;

-- Apply the validation trigger.
drop trigger if exists validate_settlement_update
on public.settlements;

create trigger validate_settlement_update
before update on public.settlements
for each row
execute function public.validate_settlement_update();

-- Participants can update a settlement, subject to the trigger and column permissions above.
create policy "Payer or payee updates settlement"
  on public.settlements for update
  using ((select auth.uid()) in (from_user, to_user))
  with check ((select auth.uid()) in (from_user, to_user));

-- Make a random 6-character invite code that isn't already used
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
security definer set search_path = ''
as $$
declare
  v_code text;
begin
  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.groups where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

-- supabase.rpc('create_group', { p_name }) returns the new group; the caller becomes its owner
create or replace function public.create_group(p_name text)
returns public.groups
language plpgsql
security definer set search_path = ''
as $$
declare
  v_group public.groups;
begin
  if (select auth.uid()) is null then
    raise exception 'You must be logged in to create a group.';
  end if;

  insert into public.groups (name, invite_code, created_by)
  values (trim(p_name), public.generate_invite_code(), (select auth.uid()))
  returning * into v_group;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, (select auth.uid()), 'owner');

  return v_group;
end;
$$;

-- supabase.rpc('join_group_by_code', { p_code }) returns the group; safe to call twice
create or replace function public.join_group_by_code(p_code text)
returns public.groups
language plpgsql
security definer set search_path = ''
as $$
declare
  v_group public.groups;
begin
  if (select auth.uid()) is null then
    raise exception 'You must be logged in to join a group.';
  end if;

  select * into v_group from public.groups where invite_code = upper(trim(p_code));
  if not found then
    raise exception 'That invite code doesn''t match any group.';
  end if;

  insert into public.group_members (group_id, user_id, role)
  values (v_group.id, (select auth.uid()), 'member')
  on conflict (group_id, user_id) do nothing;

  return v_group;
end;
$$;

-- Only logged-in users can call the app functions; the internal ones can't be called directly
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.generate_invite_code() from public, anon, authenticated;
revoke execute on function public.create_group(text) from public, anon;
revoke execute on function public.join_group_by_code(text) from public, anon;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group_by_code(text) to authenticated;
