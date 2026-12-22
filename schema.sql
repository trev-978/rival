create table public.profiles(id uuid primary key references auth.users on delete cascade, username text unique not null check (username ~ '^[a-z0-9_]{3,16}$'));
create table public.scores(user_id uuid references public.profiles on delete cascade, day date, mode text check (mode in ('price','hl','who','math','react')), score int not null check (score between 0 and 100), primary key(user_id,day,mode));
create table public.friends(requester uuid references public.profiles on delete cascade, addressee uuid references public.profiles on delete cascade, accepted boolean not null default false, primary key(requester,addressee), check (requester<>addressee));
create unique index one_pair on public.friends(least(requester,addressee),greatest(requester,addressee));

alter table public.profiles enable row level security;
alter table public.scores enable row level security;
alter table public.friends enable row level security;

revoke all on public.profiles, public.scores, public.friends from anon, authenticated;
grant select, insert on public.profiles, public.scores to authenticated;
grant select, insert, delete on public.friends to authenticated;
grant update(accepted) on public.friends to authenticated;

create policy p_read on public.profiles for select to authenticated using (true);
create policy p_add on public.profiles for insert to authenticated with check (id=auth.uid());
create policy s_add on public.scores for insert to authenticated with check (user_id=auth.uid() and day between current_date-1 and current_date+1);
create policy s_read on public.scores for select to authenticated using (user_id=auth.uid() or exists(select 1 from public.friends f where f.accepted and ((f.requester=auth.uid() and f.addressee=user_id) or (f.addressee=auth.uid() and f.requester=user_id))));
create policy f_read on public.friends for select to authenticated using (auth.uid() in (requester,addressee));
create policy f_add on public.friends for insert to authenticated with check (requester=auth.uid() and not accepted);
create policy f_accept on public.friends for update to authenticated using (addressee=auth.uid()) with check (addressee=auth.uid());
create policy f_del on public.friends for delete to authenticated using (auth.uid() in (requester,addressee));
