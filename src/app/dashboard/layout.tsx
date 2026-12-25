import { Suspense } from "react";
import { AppSidebar, AppSidebarFallback } from "@/components/app/AppSidebar";
import { SignOutButton } from "@/components/app/SignOutButton";
import { Topbar } from "@/components/app/Topbar";
import { studentNav } from "@/lib/portal";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-screen bg-mist">
      <Suspense fallback={<AppSidebarFallback />}>
        <AppSidebar items={studentNav.map(({ href, label, icon }) => ({ href, label, icon }))} accent="teal" footer={<SignOutButton />} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar searchHref="/dashboard/search" settingsHref="/dashboard/settings" placeholder="Search lessons, assignments…" />
        <main className="flex-1 px-6 py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
