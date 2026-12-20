import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getCurrentSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Criar Conta",
  description: "Cadastre-se gratuitamente para controlar receitas, despesas e metas financeiras.",
};

export const dynamic = "force-dynamic";

export default async function CadastrarPage() {
  try {
    const user = await getCurrentSessionUser();
    if (user) {
      redirect("/painel");
    }
  } catch {
    // Ignora erro de banco offline durante render inicial
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="conteudo-principal"
        className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6"
      >
        <RegisterForm />
      </main>
      <SiteFooter />
    </div>
  );
}
