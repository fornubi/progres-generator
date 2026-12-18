import { redirect } from "next/navigation";
import { userAktif } from "@/lib/auth";
import { dbTerpasang } from "@/lib/db";
import { sekarangWib } from "@/lib/waktu";
import { AuthForm, type ModeAuth } from "./auth-form";

export async function AuthPage({ mode }: { mode: ModeAuth }) {
  if (await userAktif()) redirect("/dashboard");
  return (
    <main className="auth">
      <AuthForm mode={mode} dbSiap={dbTerpasang()} shift={sekarangWib().shift} />
    </main>
  );
}
