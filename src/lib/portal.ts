import type { NavItem } from "@/components/app/AppSidebar";

export const studentNav: (NavItem & { desc?: string })[] = [
  { href: "/dashboard", label: "Overview", icon: "LayoutGrid" },
  { href: "/dashboard/programmes", label: "My Programmes", icon: "GraduationCap", desc: "Your enrolled courses and cohort details." },
  { href: "/dashboard/learning", label: "Learning Materials", icon: "BookOpen", desc: "Lessons, videos, datasets and downloadable resources for each pathway stage." },
  { href: "/dashboard/live-classes", label: "Live Classes", icon: "CalendarClock", desc: "Your class timetable, one-click join links, recordings and attendance." },
  { href: "/dashboard/assignments", label: "Assignments", icon: "ClipboardList", desc: "Practical exercises: download datasets, upload submissions and read instructor feedback." },
  { href: "/dashboard/assessments", label: "Assessments", icon: "ListChecks", desc: "Your skills assessment, tests and examination results." },
  { href: "/dashboard/projects", label: "Projects", icon: "FolderKanban", desc: "Real-world analytics projects and your capstone." },
  { href: "/dashboard/portfolio", label: "My Portfolio", icon: "BriefcaseBusiness", desc: "Your public, shareable portfolio of verified projects." },
  { href: "/dashboard/mentorship", label: "Mentorship", icon: "Users", desc: "Your mentor, session requests, questions and feedback." },
  { href: "/dashboard/career", label: "Career Centre", icon: "Compass", desc: "CV, LinkedIn, GitHub and interview preparation, plus your readiness score." },
  { href: "/dashboard/certificates", label: "Certificates", icon: "Award", desc: "Certificates you have earned, each with a verifiable ID and QR code." },
  { href: "/dashboard/notifications", label: "Notifications", icon: "Bell", desc: "Announcements and updates from your cohort." },
  { href: "/dashboard/settings", label: "Settings", icon: "Settings" },
];

export const adminNav: (NavItem & { desc?: string })[] = [
  { href: "/admin", label: "Overview", icon: "LayoutGrid" },
  { href: "/admin/applications", label: "Applications", icon: "Inbox", desc: "Manage admissions." },
  { href: "/admin/students", label: "Students", icon: "Users", desc: "Student records and accounts." },
  { href: "/admin/programmes", label: "Programmes", icon: "GraduationCap", desc: "Manage training programmes, fees and cohorts." },
  { href: "/admin/courses", label: "Courses & Modules", icon: "BookOpen", desc: "Create and manage courses and curriculum." },
  { href: "/admin/live-classes", label: "Live Classes", icon: "CalendarClock", desc: "Manage online sessions and meeting links." },
  { href: "/admin/instructors", label: "Instructors", icon: "Presentation", desc: "Manage instructors and cohort assignments." },
  { href: "/admin/mentors", label: "Mentors", icon: "HeartHandshake", desc: "Manage mentorship." },
  { href: "/admin/assignments", label: "Assignments", icon: "ClipboardList", desc: "Create and manage tasks." },
  { href: "/admin/assessments", label: "Assessments", icon: "ListChecks", desc: "Manage tests, questions and scoring rules." },
  { href: "/admin/projects", label: "Projects", icon: "FolderKanban", desc: "Review student projects." },
  { href: "/admin/portfolios", label: "Portfolios", icon: "BriefcaseBusiness", desc: "Approve student portfolios." },
  { href: "/admin/certificates", label: "Certificates", icon: "Award", desc: "Issue and verify certificates." },
  { href: "/admin/payments", label: "Payments", icon: "CreditCard", desc: "Manage transactions." },
  { href: "/admin/notifications", label: "Notifications", icon: "Megaphone", desc: "Send announcements to a cohort." },
  { href: "/admin/blog", label: "Blog", icon: "Newspaper", desc: "Publish articles." },
  { href: "/admin/reports", label: "Reports", icon: "ChartColumn", desc: "Generate organisational reports." },
  { href: "/admin/settings", label: "Settings", icon: "Settings", desc: "Configure the platform." },
];
