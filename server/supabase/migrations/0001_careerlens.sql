create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  headline text,
  location text,
  target_role text,
  linkedin_url text,
  github_url text,
  portfolio_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  file_name text not null,
  content text not null,
  file_type text not null check (file_type in ('pdf', 'docx', 'txt')),
  file_size integer not null check (file_size between 1 and 10485760),
  uploaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resume_analyses (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  overall_score smallint not null check (overall_score between 0 and 100),
  strengths jsonb not null default '[]'::jsonb,
  weaknesses jsonb not null default '[]'::jsonb,
  suggestions jsonb not null default '[]'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  ats_score smallint not null check (ats_score between 0 and 100),
  ats_compatibility jsonb not null default '[]'::jsonb,
  ats_issues jsonb not null default '[]'::jsonb,
  categories jsonb not null default '[]'::jsonb,
  section_reviews jsonb not null default '[]'::jsonb,
  parsed_resume jsonb,
  checks jsonb,
  score_disclosure text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  resume_id uuid not null references public.resumes(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  questions jsonb not null default '[]'::jsonb,
  difficulty text not null default 'mixed',
  created_at timestamptz not null default now()
);

create table if not exists public.job_descriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  company_name text,
  role_title text not null,
  content text not null,
  source_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  resume_id uuid not null references public.resumes(id) on delete cascade,
  job_description_id uuid references public.job_descriptions(id) on delete set null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.resume_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  label text not null,
  target_role text,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  technologies jsonb not null default '[]'::jsonb,
  features jsonb not null default '[]'::jsonb,
  contribution text not null default '',
  github_url text,
  demo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.learning_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  target_role text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, target_role)
);

create table if not exists public.roadmap_tasks (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.learning_roadmaps(id) on delete cascade,
  title text not null,
  description text not null default '',
  priority smallint not null default 2 check (priority between 1 and 3),
  completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  company_name text not null,
  role_title text not null,
  status text not null default 'interested' check (status in ('interested','applied','assessment','interview','offer','rejected')),
  application_date date,
  interview_at timestamptz,
  job_url text,
  location text,
  salary_range text,
  resume_version_id uuid references public.resume_versions(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resumes_user_uploaded_idx on public.resumes(user_id, uploaded_at desc);
create index if not exists analyses_user_resume_created_idx on public.resume_analyses(user_id, resume_id, created_at desc);
create index if not exists interviews_user_resume_created_idx on public.interview_questions(user_id, resume_id, created_at desc);
create index if not exists jobs_user_created_idx on public.job_descriptions(user_id, created_at desc);
create index if not exists applications_user_status_idx on public.job_applications(user_id, status, updated_at desc);
create index if not exists projects_user_updated_idx on public.projects(user_id, updated_at desc);

alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_analyses enable row level security;
alter table public.interview_questions enable row level security;
alter table public.job_descriptions enable row level security;
alter table public.job_matches enable row level security;
alter table public.resume_versions enable row level security;
alter table public.projects enable row level security;
alter table public.learning_roadmaps enable row level security;
alter table public.roadmap_tasks enable row level security;
alter table public.job_applications enable row level security;

-- The application accesses these tables only through the server service-role key.
-- Never put that key in the browser. Server routes still enforce per-user ownership.
