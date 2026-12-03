-- 在 Supabase 项目的 SQL Editor 中运行此脚本。
create table if not exists public.draw_records (
  id bigint generated always as identity primary key,
  event_name text not null check (char_length(event_name) between 1 and 120),
  team_count integer not null check (
    team_count between 2 and 64
    and (team_count & (team_count - 1)) = 0
  ),
  teams jsonb not null,
  matches jsonb not null,
  progress jsonb not null default '[]'::jsonb,
  lock_hash text not null check (lock_hash ~ '^[0-9a-f]{64}$'),
  locked_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint draw_records_json_shape check (
    jsonb_typeof(teams) = 'array'
    and jsonb_array_length(teams) = team_count
    and jsonb_typeof(matches) = 'array'
    and jsonb_array_length(matches) = team_count / 2
    and jsonb_typeof(progress) = 'array'
  )
);

alter table public.draw_records enable row level security;

-- 访客可以查看公开记录并提交一条已锁定的记录；通过 RLS 禁止访客更新或删除。
drop policy if exists "Anyone can view draw records" on public.draw_records;
create policy "Anyone can view draw records" on public.draw_records
  for select to anon, authenticated using (true);

drop policy if exists "Anyone can publish locked draw records" on public.draw_records;
create policy "Anyone can publish locked draw records" on public.draw_records
  for insert to anon, authenticated with check (
    team_count between 2 and 64
    and jsonb_array_length(teams) = team_count
    and jsonb_array_length(matches) = team_count / 2
    and length(lock_hash) = 64
  );

grant select, insert on public.draw_records to anon, authenticated;
revoke update, delete on public.draw_records from anon, authenticated;
grant usage, select on sequence public.draw_records_id_seq to anon, authenticated;

