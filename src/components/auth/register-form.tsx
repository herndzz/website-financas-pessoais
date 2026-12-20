"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: ["As senhas digitadas não conferem."] });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error?.message ?? "Não foi possível concluir o cadastro.");
        if (data?.error?.details) {
          setFieldErrors(data.error.details);
        }
        return;
      }

      router.push("/painel");
      router.refresh();
    } catch {
      setError("Falha de conexão com o servidor. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card mx-auto w-full max-w-md rounded-2xl p-6 shadow-sm sm:p-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Criar conta</h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Seus dados ficam isolados no PostgreSQL com senha protegida por hash{" "}
          <code className="text-xs">scrypt</code> e cookies{" "}
          <code className="text-xs">HttpOnly</code>.
        </p>
      </div>

      {error && (
        <Alert variant="error" className="mb-5">
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="register-name"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
          >
            Nome completo
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Seu nome completo"
              aria-invalid={Boolean(fieldErrors.name)}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
          {fieldErrors.name?.[0] && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.name[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
          >
            E-mail
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              aria-invalid={Boolean(fieldErrors.email)}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
          {fieldErrors.email?.[0] && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
          >
            Senha
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres com letra e número"
              aria-invalid={Boolean(fieldErrors.password)}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-11 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {fieldErrors.password?.[0] && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.password[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-confirm"
            className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]"
          >
            Confirmar senha
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="register-confirm"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
          {fieldErrors.confirmPassword?.[0] && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {fieldErrors.confirmPassword[0]}
            </p>
          )}
        </div>

        <Button type="submit" loading={loading} size="lg" className="w-full">
          Criar conta e acessar painel
        </Button>
      </form>

      <div className="mt-5 border-t border-[var(--border-subtle)] pt-5">
        <DemoLoginButton
          variant="outline"
          size="md"
          label="Ou testar com conta demo"
          className="w-full"
          onError={(msg) => setError(msg)}
        />
      </div>

      <p className="mt-5 text-center text-sm text-[var(--text-muted)]">
        Já possui conta?{" "}
        <Link
          href="/entrar"
          className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Fazer login
        </Link>
      </p>
    </div>
  );
}
