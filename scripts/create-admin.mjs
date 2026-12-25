import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

const { NEXT_PUBLIC_SUPABASE_URL: url, ADMIN_USERNAME: username, ADMIN_EMAIL: email } = process.env;
if (!url || !username?.trim() || !email?.includes("@")) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, ADMIN_USERNAME and ADMIN_EMAIL in .env.local.");
}

async function readSecret(prompt) {
  if (!process.stdin.isTTY) throw new Error("Run setup in an interactive terminal.");
  const rl = createInterface({
    input: process.stdin,
    output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
    terminal: true,
  });
  try {
    process.stdout.write(prompt);
    return await rl.question("");
  } finally {
    rl.close();
    console.log();
  }
}

async function provision() {
  console.log("Creating a new administrator on", new URL(url).origin);
  const key = await readSecret("Supabase secret or service role key (hidden): ");
  const password = await readSecret("New administrator password (hidden): ");
  if (!key || password.length < 8 || password !== await readSecret("Repeat password (hidden): ")) {
    throw new Error("Enter a key and matching passwords of at least eight characters.");
  }
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: username.trim() },
  });
  if (error || !data.user) throw new Error(error?.message ?? "Account creation failed.");
  // Only grant access to the UUID returned by this successful creation.
  const { error: roleError } = await client.from("profiles").update({ role: "admin" })
    .eq("id", data.user.id).select("id").single();
  if (roleError) throw new Error(`Account created. Verify and set the role for UUID ${data.user.id} in Supabase. ${roleError.message}`);
  console.log("Administrator created. Sign in at /admin.");
}

provision().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
