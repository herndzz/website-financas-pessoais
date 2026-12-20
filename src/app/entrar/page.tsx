import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getCurrentSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Acesse seu painel de finanças pessoais ou entre com a conta demo.",
};

export const dynamic = "force-dynamic";

export default async function EntrarPage() {
  try {
    const user = await getCurrentSessionUser();
    if (user) {
      redirect("/painel");
    }
  } catch {
    // Se o banco ainda não estiver conectado, renderiza o formulário normalmente
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="conteudo-principal"
        className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6"
      >
        <LoginForm />
      </main>
      <SiteFooter />
    </div>
  );
}
