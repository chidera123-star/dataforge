-- ════════════════════════════════════════════════════════════════
-- DataForge Analytics: student dashboard + admin control centre
-- Run after 20261204000000_init.sql
-- ════════════════════════════════════════════════════════════════

-- ── Helpers ─────────────────────────────────────────────────────
-- Staff = people who teach and review (admins and instructors)
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'instructor'));
$$;

-- ── Profiles: portfolio, career and notification fields ─────────
alter table public.profiles
  add column if not exists linkedin_url        text,
  add column if not exists github_url          text,
  add column if not exists cv_url              text,
  add column if not exists skills              text[] not null default '{}',
  add column if not exists portfolio_approved  boolean not null default false,
  add column if not exists notify_email        boolean not null default true,
  add column if not exists notify_whatsapp     boolean not null default false;

-- Users edit their own profile, but never their role or portfolio approval
create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for the service role and the SQL editor
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change roles';
    end if;
    new.portfolio_approved := old.portfolio_approved;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Signed-in users can see who their instructors and mentors are
create policy "staff profiles visible" on public.profiles for select to authenticated
  using (role in ('instructor', 'mentor'));

-- ── Platform settings (configurable, never hard-coded) ──────────
create table if not exists public.settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);
alter table public.settings enable row level security;
create policy "settings readable" on public.settings for select using (true);
create policy "admin settings"    on public.settings for all using (public.is_admin()) with check (public.is_admin());

insert into public.settings (key, value) values
  ('meeting_platform',          '"Google Meet"'),
  ('assessment_pass_mark',      '50'),
  ('assessment_beginner_below', '40'),
  ('assessment_advanced_from',  '70'),
  ('required_projects',         '3'),
  ('attendance_required_pct',   '75'),
  ('payments_enabled',          'true'),
  ('bank_details',              '""'),
  ('whatsapp_link',             '""'),
  ('support_email',             '""')
on conflict (key) do nothing;

-- ── Curriculum extras ───────────────────────────────────────────
alter table public.lessons
  add column if not exists exercise      text,
  add column if not exists resource_url  text,
  add column if not exists duration_min  int;

-- Students only see published lessons of programmes they are enrolled in
drop policy if exists "lessons read" on public.lessons;
create policy "lessons read" on public.lessons for select to authenticated using (
  public.is_staff()
  or (
    is_published and exists (
      select 1 from public.modules m
      join public.cohorts c on c.programme_id = m.programme_id
      join public.enrolments e on e.cohort_id = c.id
      where m.id = lessons.module_id and e.student_id = auth.uid()
    )
  )
);

-- LMS progress flows automatically into enrolments.progress
create or replace function public.recalc_progress()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  sid uuid := coalesce(new.student_id, old.student_id);
begin
  update public.enrolments e
  set progress = coalesce((
    select round(100.0 * count(lp.lesson_id) / nullif(count(l.id), 0))::int
    from public.cohorts c
    join public.modules m on m.programme_id = c.programme_id
    join public.lessons l on l.module_id = m.id and l.is_published
    left join public.lesson_progress lp on lp.lesson_id = l.id and lp.student_id = sid
    where c.id = e.cohort_id
  ), 0)
  where e.student_id = sid;
  return null;
end $$;

drop trigger if exists lesson_progress_recalc on public.lesson_progress;
create trigger lesson_progress_recalc
  after insert or delete on public.lesson_progress
  for each row execute function public.recalc_progress();

-- Publishing, unpublishing or removing lessons changes everyone's percentage
create or replace function public.recalc_programme_progress()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  pid uuid;
begin
  select m.programme_id into pid from public.modules m where m.id = coalesce(new.module_id, old.module_id);
  if pid is null then return null; end if;
  update public.enrolments e
  set progress = coalesce((
    select round(100.0 * count(lp.lesson_id) / nullif(count(l.id), 0))::int
    from public.modules m
    join public.lessons l on l.module_id = m.id and l.is_published
    left join public.lesson_progress lp on lp.lesson_id = l.id and lp.student_id = e.student_id
    where m.programme_id = pid
  ), 0)
  from public.cohorts c
  where c.id = e.cohort_id and c.programme_id = pid;
  return null;
end $$;

drop trigger if exists lessons_recalc on public.lessons;
create trigger lessons_recalc
  after insert or delete or update of is_published, module_id on public.lessons
  for each row execute function public.recalc_programme_progress();

-- ── Live classes extras ─────────────────────────────────────────
alter table public.live_classes
  add column if not exists resources_url  text,
  add column if not exists notes          text;

-- ── Submissions: files + protected grading fields ───────────────
alter table public.submissions
  add column if not exists file_path    text,
  add column if not exists notes        text,
  add column if not exists reviewed_at  timestamptz;

create or replace function public.protect_submission()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then
    -- A student (re)submitting: grading fields stay as the instructor left them
    new.status := 'submitted';
    new.submitted_at := now();
    if tg_op = 'INSERT' then
      new.grade := null; new.feedback := null; new.reviewed_at := null;
    else
      new.grade := old.grade; new.feedback := old.feedback; new.reviewed_at := old.reviewed_at;
    end if;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    new.reviewed_at := now();
  end if;
  return new;
end $$;

drop trigger if exists submissions_protect on public.submissions;
create trigger submissions_protect
  before insert or update on public.submissions
  for each row execute function public.protect_submission();

-- ── Projects (portfolio_projects): six-part write-up + review ───
alter table public.portfolio_projects
  add column if not exists project_key      text,
  add column if not exists problem          text,
  add column if not exists data_used        text,
  add column if not exists cleaning         text,
  add column if not exists techniques       text,
  add column if not exists findings         text,
  add column if not exists recommendations  text,
  add column if not exists dashboard_url    text,
  add column if not exists file_path        text,
  add column if not exists status           text not null default 'draft',
  add column if not exists feedback         text,
  add column if not exists reviewed_at      timestamptz,
  add column if not exists updated_at       timestamptz not null default now();

do $$ begin
  alter table public.portfolio_projects
    add constraint portfolio_projects_status_check
    check (status in ('draft', 'submitted', 'revision_requested', 'approved'));
exception when duplicate_object then null; end $$;

create unique index if not exists portfolio_projects_student_key
  on public.portfolio_projects (student_id, project_key) where project_key is not null;

-- Only instructor-approved projects become verified
create or replace function public.protect_project()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then
    if new.status not in ('draft', 'submitted') then new.status := 'submitted'; end if;
    new.verified := false;
    new.verified_by := null;
    if tg_op = 'UPDATE' then new.feedback := old.feedback; else new.feedback := null; end if;
  else
    new.verified := new.status = 'approved';
    if new.status = 'approved' then new.verified_by := auth.uid(); end if;
    if tg_op = 'UPDATE' and new.status is distinct from old.status then new.reviewed_at := now(); end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists portfolio_projects_protect on public.portfolio_projects;
create trigger portfolio_projects_protect
  before insert or update on public.portfolio_projects
  for each row execute function public.protect_project();

create policy "staff read projects"   on public.portfolio_projects for select using (public.is_staff());
create policy "staff review projects" on public.portfolio_projects for update using (public.is_staff());

-- ── Skills assessment: question bank + server-side scoring ──────
create table if not exists public.assessment_questions (
  id          uuid primary key default gen_random_uuid(),
  area        text not null,
  prompt      text not null,
  options     text[] not null,
  answer      int not null,             -- index into options (0-based)
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  check (array_length(options, 1) between 2 and 6),
  check (answer >= 0 and answer < array_length(options, 1))
);
alter table public.assessment_questions enable row level security;
create policy "admin questions" on public.assessment_questions for all using (public.is_staff()) with check (public.is_staff());

-- Students get questions without the answers
create or replace function public.get_assessment()
returns table (id uuid, area text, prompt text, options text[])
language sql stable security definer set search_path = public as $$
  select q.id, q.area, q.prompt, q.options
  from public.assessment_questions q
  where q.is_active and auth.uid() is not null
  order by q.area, q.sort_order, q.created_at;
$$;
grant execute on function public.get_assessment() to authenticated;

-- Results are calculated in the database so they can't be forged
drop policy if exists "take assessment" on public.assessment_results;

create or replace function public.submit_assessment(answers jsonb)
returns public.assessment_results
language plpgsql security definer set search_path = public as $$
declare
  uid      uuid := auth.uid();
  total    int;
  correct  int;
  pct      int;
  bd       jsonb;
  lvl      text;
  res      public.assessment_results;
  low      int := coalesce((select value::int from public.settings where key = 'assessment_beginner_below'), 40);
  high     int := coalesce((select value::int from public.settings where key = 'assessment_advanced_from'), 70);
begin
  if uid is null then raise exception 'Not signed in'; end if;

  with scored as (
    select q.area, (answers ->> q.id::text) = q.answer::text as ok
    from public.assessment_questions q where q.is_active
  )
  select count(*), count(*) filter (where ok) into total, correct from scored;
  if total = 0 then raise exception 'No assessment questions are configured'; end if;

  select coalesce(jsonb_object_agg(area, p), '{}') into bd from (
    select q.area, round(100.0 * count(*) filter (where (answers ->> q.id::text) = q.answer::text) / count(*))::int as p
    from public.assessment_questions q where q.is_active group by q.area
  ) s;

  pct := round(100.0 * correct / total);
  lvl := case when pct < low then 'Beginner' when pct < high then 'Intermediate' else 'Advanced' end;

  insert into public.assessment_results (student_id, overall, breakdown, level)
  values (uid, pct, bd, lvl)
  returning * into res;
  return res;
end $$;
grant execute on function public.submit_assessment(jsonb) to authenticated;

-- ── Mentorship ──────────────────────────────────────────────────
create table if not exists public.mentor_assignments (
  student_id   uuid primary key references public.profiles (id) on delete cascade,
  mentor_id    uuid not null references public.profiles (id) on delete cascade,
  assigned_at  timestamptz not null default now()
);
alter table public.mentor_assignments enable row level security;
create policy "see own mentor link" on public.mentor_assignments for select using (student_id = auth.uid() or mentor_id = auth.uid() or public.is_admin());
create policy "admin mentor links"  on public.mentor_assignments for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.mentorship_requests (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  mentor_id     uuid references public.profiles (id) on delete set null,
  kind          text not null check (kind in ('session', 'question')),
  subject       text not null,
  message       text,
  preferred_at  timestamptz,
  status        text not null default 'open' check (status in ('open', 'scheduled', 'answered', 'closed')),
  response      text,
  scheduled_at  timestamptz,
  meeting_url   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.mentorship_requests enable row level security;
create policy "student requests read"   on public.mentorship_requests for select using (student_id = auth.uid() or mentor_id = auth.uid() or public.is_admin());
create policy "student requests create" on public.mentorship_requests for insert with check (student_id = auth.uid());
create policy "mentor requests update"  on public.mentorship_requests for update using (mentor_id = auth.uid() or public.is_admin());
create policy "admin requests"          on public.mentorship_requests for delete using (public.is_admin());

create or replace function public.prepare_mentorship_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select mentor_id into new.mentor_id from public.mentor_assignments where student_id = new.student_id;
    new.status := 'open'; new.response := null; new.scheduled_at := null; new.meeting_url := null;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists mentorship_requests_prepare on public.mentorship_requests;
create trigger mentorship_requests_prepare
  before insert or update on public.mentorship_requests
  for each row execute function public.prepare_mentorship_request();

-- ── Career readiness: records verified by staff or mentor ───────
create table if not exists public.career_records (
  student_id   uuid references public.profiles (id) on delete cascade,
  item         text not null check (item in ('cv', 'linkedin', 'mock_interview')),
  verified_by  uuid references public.profiles (id) on delete set null,
  verified_at  timestamptz not null default now(),
  note         text,
  primary key (student_id, item)
);
alter table public.career_records enable row level security;
create policy "own career read" on public.career_records for select using (
  student_id = auth.uid() or public.is_admin()
  or exists (select 1 from public.mentor_assignments m where m.student_id = career_records.student_id and m.mentor_id = auth.uid())
);
create policy "staff career write" on public.career_records for all using (
  public.is_admin()
  or exists (select 1 from public.mentor_assignments m where m.student_id = career_records.student_id and m.mentor_id = auth.uid())
) with check (
  public.is_admin()
  or exists (select 1 from public.mentor_assignments m where m.student_id = career_records.student_id and m.mentor_id = auth.uid())
);

-- ── Payments (recorded by admins; no card details are stored) ───
create table if not exists public.payments (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid references public.profiles (id) on delete set null,
  application_id  uuid references public.applications (id) on delete set null,
  payer_name      text not null,
  payer_email     text,
  amount          numeric(12, 2) not null check (amount >= 0),
  currency        text not null default 'NGN',
  method          text,
  reference       text,
  status          text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  paid_at         timestamptz,
  note            text,
  recorded_by     uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);
alter table public.payments enable row level security;
create policy "own payments"   on public.payments for select using (
  student_id = auth.uid() or lower(payer_email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_admin()
);
create policy "admin payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- ── Blog ────────────────────────────────────────────────────────
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  title         text not null,
  excerpt       text,
  body          text,
  tag           text,
  cover_url     text,
  read_minutes  int,
  is_published  boolean not null default false,
  published_at  timestamptz,
  author_id     uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.posts enable row level security;
create policy "published posts" on public.posts for select using (is_published or public.is_admin());
create policy "admin posts"     on public.posts for all using (public.is_admin()) with check (public.is_admin());

-- ── Notifications: broadcasts, links, per-user read state ───────
alter table public.notifications
  add column if not exists link       text,
  add column if not exists sender_id  uuid references public.profiles (id) on delete set null;

create table if not exists public.notification_reads (
  notification_id  uuid references public.notifications (id) on delete cascade,
  user_id          uuid references public.profiles (id) on delete cascade,
  read_at          timestamptz not null default now(),
  primary key (notification_id, user_id)
);
alter table public.notification_reads enable row level security;
create policy "own reads" on public.notification_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own notifications" on public.notifications;
create policy "own notifications" on public.notifications for select using (
  user_id = auth.uid()
  or (cohort_id is not null and public.in_cohort(cohort_id))
  or (user_id is null and cohort_id is null and auth.uid() is not null)
  or public.is_admin()
);

-- Event notifications (Flow Guide, section 18)
create or replace function public.notify(uid uuid, cid uuid, t text, b text, l text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, cohort_id, title, body, link) values (uid, cid, t, b, l);
$$;
revoke execute on function public.notify(uuid, uuid, text, text, text) from public, anon, authenticated;

create or replace function public.on_assignment_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(null, new.cohort_id, 'New assignment: ' || new.title,
    case when new.due_at is not null then 'Due ' || to_char(new.due_at, 'Dy DD Mon, HH24:MI') else null end,
    '/dashboard/assignments/' || new.id);
  return new;
end $$;
drop trigger if exists assignments_notify on public.assignments;
create trigger assignments_notify after insert on public.assignments
  for each row execute function public.on_assignment_created();

create or replace function public.on_class_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(null, new.cohort_id, 'Class scheduled: ' || new.title,
    to_char(new.starts_at, 'Dy DD Mon, HH24:MI'), '/dashboard/live-classes');
  return new;
end $$;
drop trigger if exists live_classes_notify on public.live_classes;
create trigger live_classes_notify after insert on public.live_classes
  for each row execute function public.on_class_created();

create or replace function public.on_submission_reviewed()
returns trigger language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if new.status is distinct from old.status and new.status <> 'submitted' then
    select title into t from public.assignments where id = new.assignment_id;
    perform public.notify(new.student_id, null,
      case new.status when 'revision_requested' then 'Revision requested: ' else 'Assignment graded: ' end || coalesce(t, 'assignment'),
      new.feedback, '/dashboard/assignments/' || new.assignment_id);
  end if;
  return new;
end $$;
drop trigger if exists submissions_notify on public.submissions;
create trigger submissions_notify after update on public.submissions
  for each row execute function public.on_submission_reviewed();

create or replace function public.on_project_reviewed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'revision_requested') then
    perform public.notify(new.student_id, null,
      case new.status when 'approved' then 'Project approved: ' else 'Project needs changes: ' end || new.title,
      new.feedback, '/dashboard/projects');
  end if;
  return new;
end $$;
drop trigger if exists portfolio_projects_notify on public.portfolio_projects;
create trigger portfolio_projects_notify after update on public.portfolio_projects
  for each row execute function public.on_project_reviewed();

create or replace function public.on_certificate_issued()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.student_id, null, 'Certificate issued: ' || new.programme_title,
    'Certificate ID ' || new.code, '/dashboard/certificates');
  return new;
end $$;
drop trigger if exists certificates_notify on public.certificates;
create trigger certificates_notify after insert on public.certificates
  for each row execute function public.on_certificate_issued();

create or replace function public.on_assessment_completed()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify(new.student_id, null, 'Assessment completed',
    'You scored ' || new.overall || '/100. Your report and next steps are ready.', '/dashboard/assessments');
  return new;
end $$;
drop trigger if exists assessment_results_notify on public.assessment_results;
create trigger assessment_results_notify after insert on public.assessment_results
  for each row execute function public.on_assessment_completed();

create or replace function public.on_application_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if new.status is distinct from old.status and new.status in ('approved', 'awaiting_payment', 'enrolled') then
    uid := coalesce(new.user_id, (select id from public.profiles where lower(email) = lower(new.email) limit 1));
    if uid is not null then
      perform public.notify(uid, null,
        case new.status when 'approved' then 'Application approved'
                        when 'awaiting_payment' then 'Application approved: payment due'
                        else 'You are enrolled' end,
        null, '/dashboard');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists applications_notify on public.applications;
create trigger applications_notify after update of status on public.applications
  for each row execute function public.on_application_status();

create or replace function public.on_lesson_published()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    insert into public.notifications (cohort_id, title, link)
    select c.id, 'New lesson: ' || new.title, '/dashboard/learning/' || new.id
    from public.modules m join public.cohorts c on c.programme_id = m.programme_id
    where m.id = new.module_id;
  end if;
  return new;
end $$;
drop trigger if exists lessons_notify on public.lessons;
create trigger lessons_notify after insert or update of is_published on public.lessons
  for each row execute function public.on_lesson_published();

-- ── Public portfolio (dataforge.com/portfolio/username) ─────────
create or replace function public.get_public_portfolio(uname text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'full_name', p.full_name, 'username', p.username, 'headline', p.headline, 'bio', p.bio,
    'avatar_url', p.avatar_url, 'skills', p.skills, 'github_url', p.github_url, 'linkedin_url', p.linkedin_url,
    'discoverable', p.discoverable,
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', pp.title, 'summary', pp.summary, 'tools', pp.tools, 'github_url', pp.github_url,
        'dashboard_url', pp.dashboard_url, 'problem', pp.problem, 'findings', pp.findings,
        'recommendations', pp.recommendations) order by pp.created_at)
      from public.portfolio_projects pp where pp.student_id = p.id and pp.verified), '[]'),
    'certificates', coalesce((
      select jsonb_agg(jsonb_build_object('code', c.code, 'programme_title', c.programme_title, 'issued_on', c.issued_on) order by c.issued_on)
      from public.certificates c where c.student_id = p.id and not c.revoked), '[]')
  )
  from public.profiles p
  where p.username = lower(trim(uname)) and p.portfolio_approved;
$$;
grant execute on function public.get_public_portfolio(text) to anon, authenticated;

-- ── Storage buckets ─────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit) values
  ('submissions', 'submissions', false, 26214400),  -- 25 MB, private
  ('avatars',     'avatars',     true,  5242880),   -- 5 MB, public
  ('materials',   'materials',   true,  52428800)   -- 50 MB, public datasets and slides
on conflict (id) do nothing;

-- Each user writes only inside a folder named after their user id
create policy "submissions upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "submissions update own" on storage.objects for update to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "submissions read"       on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));

create policy "avatars upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars read"       on storage.objects for select using (bucket_id = 'avatars');

create policy "materials staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and public.is_staff());
create policy "materials staff update" on storage.objects for update to authenticated
  using (bucket_id = 'materials' and public.is_staff());
create policy "materials read"         on storage.objects for select using (bucket_id = 'materials');
