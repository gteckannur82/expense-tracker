# Expense Tracker

A simple expense tracker: sign up/sign in, then add, view, edit and delete your own expenses.

- **Frontend**: React + Vite, deployed to GitHub Pages
- **Backend/DB/Auth**: Supabase (Postgres + Supabase Auth), called directly from the frontend via `@supabase/supabase-js`
- **Security**: Row Level Security on the `expenses` table so each user can only read/write their own rows

## Local development

```
npm install
cp .env.example .env   # fill in your Supabase project URL + anon key
npm run dev
```

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it to GitHub Pages.

Two repository secrets must be set under Settings → Secrets and variables → Actions:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

These are injected at build time into the static bundle. The anon key is safe to expose client-side — Row Level Security enforces per-user access on the database side.

Enable Pages once under Settings → Pages → Source → "GitHub Actions".

## Database schema

```sql
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  amount numeric(12,2) not null check (amount > 0),
  category text not null,
  expense_date date not null,
  note text,
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

create policy "Users can view their own expenses" on public.expenses
  for select using (auth.uid() = user_id);
create policy "Users can insert their own expenses" on public.expenses
  for insert with check (auth.uid() = user_id);
create policy "Users can update their own expenses" on public.expenses
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own expenses" on public.expenses
  for delete using (auth.uid() = user_id);
```
