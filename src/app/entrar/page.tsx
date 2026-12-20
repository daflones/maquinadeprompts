import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthForm } from "@/components/auth/AuthForm";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Entrar" };
export default async function Page() {
  if (await currentUser()) redirect("/app");
  return <AuthShell title={<>Bem-vindo <span className="serif grad-text" style={{ fontStyle: "italic" }}>de volta</span></>} sub="Entre para acessar seus prompts, a narração e a comunidade.">
    <Suspense><AuthForm mode="login" /></Suspense>
  </AuthShell>;
}
