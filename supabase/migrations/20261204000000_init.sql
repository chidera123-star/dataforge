-- ════════════════════════════════════════════════════════════════
-- DataForge Analytics: core schema
-- One backend, one database, many portals (Flow Guide, section 19)
-- ════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ── Enums ───────────────────────────────────────────────────────
create type public.app_role as enum ('student', 'instructor', 'mentor', 'admin', 'employer');

create type public.application_status as enum (
  'pending', 'under_review', 'approved', 'rejected', 'awaiting_payment', 'enrolled'
);

create type public.stage_state as enum ('locked', 'active', 'completed');

create type public.submission_status as enum (
  'submitted', 'revision_requested', 'approved', 'graded'
);

-- ── Profiles (one per auth user) ────────────────────────────────
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text,
  email         text,
  phone         text,
  username      text unique,
  avatar_url    text,
  headline      text,
  bio           text,
  role          public.app_role not null default 'student',
  discoverable  boolean not null default false, -- employer portal opt-in
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helpers (security definer so RLS policies can call them without recursion)
create or replace function public.current_role_is(r public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = r);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_is('admin');
$$;

-- Users may edit their own profile but never their own role
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for the service role and the SQL editor
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only administrators can change roles';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ── Programmes & cohorts (fees/dates configurable, never hard-coded) ──
create table public.programmes (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  tagline       text,
  summary       text,
  level         text,
  duration      text,
  format        text default '100% online',
  fee_amount    numeric(12, 2),
  fee_currency  text default 'NGN',
  is_published  boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now()
);

-- Cohorts are first-class entities (Flow Guide, section 15)
create table public.cohorts (
  id               uuid primary key default gen_random_uuid(),
  programme_id     uuid not null references public.programmes (id) on delete cascade,
  name             text not null,            -- e.g. "Cohort 2"
  starts_on        date,
  ends_on          date,
  format           text default '100% online',
  enrolment_open   boolean not null default false,
  created_at       timestamptz not null default now()
);

create table public.cohort_instructors (
  cohort_id      uuid references public.cohorts (id) on delete cascade,
  instructor_id  uuid references public.profiles (id) on delete cascade,
  primary key (cohort_id, instructor_id)
);

-- ── Applications (public enrolment form) ────────────────────────
create table public.applications (
  id               uuid primary key default gen_random_uuid(),
  programme_id     uuid references public.programmes (id) on delete set null,
  programme_slug   text not null,
  cohort_id        uuid references public.cohorts (id) on delete set null,
  user_id          uuid references public.profiles (id) on delete set null,
  full_name        text not null,
  email            text not null,
  phone            text not null,
  education        text,
  skill_level      text,
  reason           text,
  status           public.application_status not null default 'pending',
  admin_notes      text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index applications_status_idx on public.applications (status);
create index applications_email_idx on public.applications (lower(email));

-- Link programme_id from slug, force new public applications to 'pending'
create or replace function public.prepare_application()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.status := 'pending';
      new.admin_notes := null;
    end if;
    select id into new.programme_id from public.programmes where slug = new.programme_slug;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger applications_prepare
  before insert or update on public.applications
  for each row execute function public.prepare_application();

-- Every status change queues an email (sent by an Edge Function / worker)
create table public.email_outbox (
  id          bigint generated always as identity primary key,
  to_email    text not null,
  template    text not null,
  payload     jsonb not null default '{}',
  sent_at     timestamptz,
  created_at  timestamptz not null default now()
);

create or replace function public.queue_application_email()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.email_outbox (to_email, template, payload)
    values (
      new.email,
      'application_' || new.status::text,
      jsonb_build_object('application_id', new.id, 'full_name', new.full_name,
                         'programme', new.programme_slug, 'status', new.status)
    );
  end if;
  return new;
end $$;

create trigger applications_email
  after insert or update of status on public.applications
  for each row execute function public.queue_application_email();

-- ── Enrolments ──────────────────────────────────────────────────
create table public.enrolments (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles (id) on delete cascade,
  cohort_id    uuid not null references public.cohorts (id) on delete cascade,
  progress     int not null default 0 check (progress between 0 and 100),
  enrolled_at  timestamptz not null default now(),
  unique (student_id, cohort_id)
);

-- ── Curriculum: pathway stages → modules → lessons ──────────────
create table public.modules (
  id            uuid primary key default gen_random_uuid(),
  programme_id  uuid not null references public.programmes (id) on delete cascade,
  stage         int not null,               -- pathway stage 1..7
  title         text not null,
  sort_order    int not null default 0
);

create table public.lessons (
  id            uuid primary key default gen_random_uuid(),
  module_id     uuid not null references public.modules (id) on delete cascade,
  title         text not null,
  video_url     text,
  body          text,
  dataset_url   text,
  sort_order    int not null default 0,
  is_published  boolean not null default false
);

create table public.lesson_progress (
  student_id    uuid references public.profiles (id) on delete cascade,
  lesson_id     uuid references public.lessons (id) on delete cascade,
  completed_at  timestamptz not null default now(),
  primary key (student_id, lesson_id)
);

-- ── Live classes ────────────────────────────────────────────────
create table public.live_classes (
  id              uuid primary key default gen_random_uuid(),
  cohort_id       uuid not null references public.cohorts (id) on delete cascade,
  instructor_id   uuid references public.profiles (id) on delete set null,
  title           text not null,
  starts_at       timestamptz not null,
  duration_min    int not null default 60,
  meeting_url     text,
  recording_url   text
);

create table public.attendance (
  live_class_id  uuid references public.live_classes (id) on delete cascade,
  student_id     uuid references public.profiles (id) on delete cascade,
  joined_at      timestamptz not null default now(),
  primary key (live_class_id, student_id)
);

-- ── Assignments & submissions ───────────────────────────────────
create table public.assignments (
  id            uuid primary key default gen_random_uuid(),
  cohort_id     uuid not null references public.cohorts (id) on delete cascade,
  title         text not null,
  instructions  text,
  dataset_url   text,
  due_at        timestamptz
);

create table public.submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  file_url       text,
  github_url     text,
  status         public.submission_status not null default 'submitted',
  grade          numeric(5, 2),
  feedback       text,
  submitted_at   timestamptz not null default now(),
  unique (assignment_id, student_id)
);

-- ── Skills assessment ───────────────────────────────────────────
create table public.assessment_results (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles (id) on delete cascade,
  overall      int not null,
  breakdown    jsonb not null default '{}', -- {"Excel": 65, "SQL": 25, ...}
  level        text,
  taken_at     timestamptz not null default now()
);

-- ── Portfolio projects (only instructor-approved appear verified) ──
create table public.portfolio_projects (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  summary       text,
  tools         text[] not null default '{}',
  github_url    text,
  verified      boolean not null default false,
  verified_by   uuid references public.profiles (id),
  created_at    timestamptz not null default now()
);

-- ── Certificates ────────────────────────────────────────────────
create table public.certificates (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  student_id        uuid not null references public.profiles (id) on delete cascade,
  programme_id      uuid references public.programmes (id),
  student_name      text not null,
  programme_title   text not null,
  issued_on         date not null default current_date,
  revoked           boolean not null default false
);

-- Public verification without exposing the table
create or replace function public.verify_certificate(cert_code text)
returns table (code text, student_name text, programme_title text, issued_on date, revoked boolean)
language sql stable security definer set search_path = public as $$
  select c.code, c.student_name, c.programme_title, c.issued_on, c.revoked
  from public.certificates c
  where c.code = upper(trim(cert_code));
$$;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- ── Notifications & contact ─────────────────────────────────────
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id) on delete cascade,
  cohort_id   uuid references public.cohorts (id) on delete cascade,
  title       text not null,
  body        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  subject     text,
  message     text not null,
  created_at  timestamptz not null default now()
);

-- ════════════════════════════════════════════════════════════════
-- Row Level Security
-- ════════════════════════════════════════════════════════════════
alter table public.profiles            enable row level security;
alter table public.programmes          enable row level security;
alter table public.cohorts             enable row level security;
alter table public.cohort_instructors  enable row level security;
alter table public.applications        enable row level security;
alter table public.email_outbox        enable row level security;
alter table public.enrolments          enable row level security;
alter table public.modules             enable row level security;
alter table public.lessons             enable row level security;
alter table public.lesson_progress     enable row level security;
alter table public.live_classes        enable row level security;
alter table public.attendance          enable row level security;
alter table public.assignments         enable row level security;
alter table public.submissions         enable row level security;
alter table public.assessment_results  enable row level security;
alter table public.portfolio_projects  enable row level security;
alter table public.certificates        enable row level security;
alter table public.notifications       enable row level security;
alter table public.contact_messages    enable row level security;

-- helper: is the current user enrolled in a cohort?
create or replace function public.in_cohort(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.enrolments where cohort_id = c and student_id = auth.uid())
      or exists (select 1 from public.cohort_instructors where cohort_id = c and instructor_id = auth.uid());
$$;

-- profiles
create policy "own profile read"    on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "discoverable read"   on public.profiles for select using (discoverable = true);
create policy "own profile update"  on public.profiles for update using (id = auth.uid() or public.is_admin());

-- programmes / cohorts: public catalogue
create policy "published programmes" on public.programmes for select using (is_published or public.is_admin());
create policy "admin programmes"     on public.programmes for all using (public.is_admin()) with check (public.is_admin());
create policy "cohorts readable"     on public.cohorts for select using (true);
create policy "admin cohorts"        on public.cohorts for all using (public.is_admin()) with check (public.is_admin());
create policy "admin cohort staff"   on public.cohort_instructors for all using (public.is_admin()) with check (public.is_admin());
create policy "staff read own"       on public.cohort_instructors for select using (instructor_id = auth.uid());

-- applications: anyone may apply; applicants see their own; admins manage
create policy "anyone can apply"     on public.applications for insert to anon, authenticated with check (true);
create policy "applicant reads own"  on public.applications for select using (
  user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
);
create policy "admin applications"   on public.applications for all using (public.is_admin()) with check (public.is_admin());

-- outbox: admin only (workers use the service role)
create policy "admin outbox" on public.email_outbox for select using (public.is_admin());

-- enrolments
create policy "own enrolments"   on public.enrolments for select using (student_id = auth.uid() or public.in_cohort(cohort_id) or public.is_admin());
create policy "admin enrolments" on public.enrolments for all using (public.is_admin()) with check (public.is_admin());

-- curriculum: readable by signed-in users, managed by admins/instructors
create policy "modules read"   on public.modules for select to authenticated using (true);
create policy "lessons read"   on public.lessons for select to authenticated using (is_published or public.is_admin() or public.current_role_is('instructor'));
create policy "modules manage" on public.modules for all using (public.is_admin() or public.current_role_is('instructor')) with check (public.is_admin() or public.current_role_is('instructor'));
create policy "lessons manage" on public.lessons for all using (public.is_admin() or public.current_role_is('instructor')) with check (public.is_admin() or public.current_role_is('instructor'));
create policy "own progress"   on public.lesson_progress for all using (student_id = auth.uid()) with check (student_id = auth.uid());

-- live classes / assignments: cohort members
create policy "cohort classes"        on public.live_classes for select using (public.in_cohort(cohort_id) or public.is_admin());
create policy "manage classes"        on public.live_classes for all using (public.is_admin() or instructor_id = auth.uid()) with check (public.is_admin() or instructor_id = auth.uid());
create policy "own attendance"        on public.attendance for all using (student_id = auth.uid() or public.is_admin()) with check (student_id = auth.uid());
create policy "cohort assignments"    on public.assignments for select using (public.in_cohort(cohort_id) or public.is_admin());
create policy "manage assignments"    on public.assignments for all using (public.is_admin() or public.in_cohort(cohort_id) and public.current_role_is('instructor')) with check (public.is_admin() or public.current_role_is('instructor'));
create policy "own submissions"       on public.submissions for select using (student_id = auth.uid() or public.is_admin() or public.current_role_is('instructor'));
create policy "submit own"            on public.submissions for insert with check (student_id = auth.uid());
create policy "resubmit own"          on public.submissions for update using (student_id = auth.uid() or public.is_admin() or public.current_role_is('instructor'));

-- assessments, portfolio, certificates, notifications
create policy "own results"       on public.assessment_results for select using (student_id = auth.uid() or public.is_admin());
create policy "take assessment"   on public.assessment_results for insert with check (student_id = auth.uid());
create policy "own portfolio"     on public.portfolio_projects for all using (student_id = auth.uid() or public.is_admin()) with check (student_id = auth.uid() or public.is_admin());
create policy "verified public"   on public.portfolio_projects for select using (verified = true);
create policy "own certificates"  on public.certificates for select using (student_id = auth.uid() or public.is_admin());
create policy "admin certificates" on public.certificates for all using (public.is_admin()) with check (public.is_admin());
create policy "own notifications" on public.notifications for select using (user_id = auth.uid() or (cohort_id is not null and public.in_cohort(cohort_id)));
create policy "read own notif"    on public.notifications for update using (user_id = auth.uid());
create policy "admin notifications" on public.notifications for all using (public.is_admin()) with check (public.is_admin());

-- contact form
create policy "anyone can contact" on public.contact_messages for insert to anon, authenticated with check (true);
create policy "admin contact"      on public.contact_messages for select using (public.is_admin());
