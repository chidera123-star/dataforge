import { setRoleByEmail } from "@/app/actions/admin";
import { ActionForm, ActionSubmit } from "@/components/app/forms";

/** Give an existing account a staff role by email. */
export function AddStaffForm({ role, label }: { role: "instructor" | "mentor" | "admin"; label: string }) {
  return (
    <ActionForm action={setRoleByEmail} resetOnSuccess className="space-y-3">
      <input type="hidden" name="role" value={role} />
      <label className="block">
        <span className="field-label">Email of their DataForge account</span>
        <input name="email" type="email" required placeholder="name@example.com" className="field" />
      </label>
      <ActionSubmit className="btn btn-dark">{label}</ActionSubmit>
      <p className="text-[11.5px] text-muted">They need to sign up on the website first. Their sidebar access changes the next time they load a page.</p>
    </ActionForm>
  );
}
