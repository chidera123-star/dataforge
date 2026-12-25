import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[12.5px] text-white/50 transition-colors hover:bg-white/5 hover:text-white">
        <LogOut className="h-3.5 w-3.5" /> Log out
      </button>
    </form>
  );
}
