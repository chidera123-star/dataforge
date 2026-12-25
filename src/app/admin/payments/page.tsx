import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { savePayment, setPaymentStatus } from "@/app/actions/admin";
import { ActionForm, ActionSubmit, AutoSelect } from "@/components/app/forms";
import { Notice, Page, PageHeader, Panel, Skeleton, Stats, Table, TableEmpty, Td } from "@/components/app/ui";
import { requireAdmin } from "@/lib/auth";
import { getPeople, personName } from "@/lib/admin";
import { getProgramme } from "@/lib/content";
import { dateShort, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Payments" };

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

export default function PaymentsPage() {
  return (
    <Page>
      <PageHeader eyebrow="Admin" title="Payments" desc="Record fees received by bank transfer, card or cash. Marking an 'awaiting payment' applicant as paid moves them back to Approved, ready to enrol." />
      <Suspense fallback={<Skeleton h={640} />}>
        <Payments />
      </Suspense>
    </Page>
  );
}

async function Payments() {
  await requireAdmin();
  const supabase = await createClient();
  const [settings, students, { data: payments }, { data: awaiting }] = await Promise.all([
    getSettings(),
    getPeople("student"),
    supabase.from("payments").select("id, payer_name, payer_email, amount, currency, method, reference, status, paid_at, created_at, student_id, application_id").order("created_at", { ascending: false }).limit(300),
    supabase.from("applications").select("id, full_name, email, programme_slug").eq("status", "awaiting_payment").order("created_at"),
  ]);
  const rows = payments ?? [];
  const sum = (s: string) => rows.filter((p) => p.status === s).reduce((n, p) => n + Number(p.amount), 0);
  const thisMonth = new Date().toISOString().slice(0, 7);

  return (
    <>
      {!settings.payments_enabled && <Notice tone="orange">Payments are switched off in <Link href="/admin/settings" className="underline">Settings</Link>, so revenue is hidden from the overview. You can still record payments here.</Notice>}
      <Stats
        items={[
          { v: money(sum("paid")), l: "Total received" },
          { v: money(rows.filter((p) => p.status === "paid" && (p.paid_at ?? "").startsWith(thisMonth)).reduce((n, p) => n + Number(p.amount), 0)), l: "Received this month" },
          { v: money(sum("pending")), l: "Pending" },
          { v: awaiting?.length ?? 0, l: "Applicants awaiting payment", hot: (awaiting?.length ?? 0) > 0 },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Table head={["Payer", "Amount", "Method", "Date", "Status"]} minWidth={620} empty={!rows.length && <TableEmpty>No payments recorded yet.</TableEmpty>}>
          {rows.map((p) => (
            <tr key={p.id}>
              <Td>
                {p.student_id ? <Link href={`/admin/students/${p.student_id}`} className="font-medium text-navy hover:underline">{p.payer_name}</Link> : <span className="font-medium text-navy">{p.payer_name}</span>}
                <span className="block text-[11.5px] text-muted">{p.payer_email}{p.reference ? ` · ref ${p.reference}` : ""}</span>
              </Td>
              <Td className="font-medium text-navy">{money(p.amount, p.currency)}</Td>
              <Td className="text-slate">{p.method ?? "—"}</Td>
              <Td className="text-slate">{dateShort(p.paid_at ?? p.created_at)}</Td>
              <Td>
                <form action={setPaymentStatus}>
                  <input type="hidden" name="id" value={p.id} />
                  <AutoSelect name="status" value={p.status} options={STATUSES} label="Payment status" />
                </form>
              </Td>
            </tr>
          ))}
        </Table>

        <Panel title="Record a payment" className="lg:sticky lg:top-24 lg:self-start">
          <ActionForm action={savePayment} resetOnSuccess>
            {awaiting && awaiting.length > 0 && (
              <label className="block">
                <span className="field-label">For an application awaiting payment</span>
                <select name="application_id" defaultValue="" className="field">
                  <option value="">None</option>
                  {awaiting.map((a) => <option key={a.id} value={a.id}>{a.full_name} · {getProgramme(a.programme_slug)?.short ?? a.programme_slug}</option>)}
                </select>
              </label>
            )}
            <label className="block">
              <span className="field-label">Student account (optional)</span>
              <select name="student_id" defaultValue="" className="field">
                <option value="">Not linked</option>
                {students.map((s) => <option key={s.id} value={s.id}>{personName(s)}</option>)}
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block"><span className="field-label">Payer name</span><input name="payer_name" required className="field" /></label>
              <label className="block"><span className="field-label">Payer email</span><input name="payer_email" type="email" className="field" /></label>
            </div>
            <div className="grid grid-cols-[1fr_80px] gap-3">
              <label className="block"><span className="field-label">Amount</span><input name="amount" inputMode="decimal" required placeholder="250000" className="field" /></label>
              <label className="block"><span className="field-label">Currency</span><input name="currency" defaultValue="NGN" maxLength={3} className="field uppercase" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Method</span>
                <select name="method" defaultValue="Bank transfer" className="field">
                  {["Bank transfer", "Card", "Cash", "POS", "Other"].map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label className="block"><span className="field-label">Reference</span><input name="reference" className="field" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Status</span>
                <select name="status" defaultValue="paid" className="field">{STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
              </label>
              <label className="block"><span className="field-label">Date paid</span><input name="paid_at" type="datetime-local" className="field" /></label>
            </div>
            <label className="block"><span className="field-label">Note</span><input name="note" className="field" /></label>
            <ActionSubmit className="btn btn-dark">Record payment</ActionSubmit>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
