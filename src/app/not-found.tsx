import Link from "next/link";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
        Erro 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
        Página não encontrada
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">
        O endereço acessado não existe ou foi movido durante a reestruturação da plataforma.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        Voltar ao início
      </Link>
    </main>
  );
}
