import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthForm } from "@/components/auth/AuthForm";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Criar conta" };
export default async function Page() {
  if (await currentUser()) redirect("/app");
  return <AuthShell title={<>Crie sua conta e <span className="serif grad-text" style={{ fontStyle: "italic" }}>ligue a Máquina</span></>} sub="Conta grátis. Você escolhe o pacote de prompts quando quiser.">
    <Suspense><AuthForm mode="register" /></Suspense>
  </AuthShell>;
}
