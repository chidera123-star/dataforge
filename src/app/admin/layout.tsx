import { Suspense } from "react";
import { AppSidebar, AppSidebarFallback } from "@/components/app/AppSidebar";
import { SignOutButton } from "@/components/app/SignOutButton";
import { Topbar } from "@/components/app/Topbar";
import { adminNav } from "@/lib/portal";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen bg-white">
      <Suspense fallback={<AppSidebarFallback />}>
        <AppSidebar items={adminNav.map(({ href, label, icon }) => ({ href, label, icon }))} accent="orange" footer={<SignOutButton />} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar searchHref="/admin/students" notificationsHref="/admin/notifications" settingsHref="/admin/settings" placeholder="Search students by name or email…" />
        <main className="flex-1 px-6 py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
