"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";

export function DemoLoginButton({
  className,
  size = "md",
  variant = "secondary",
  label = "Entrar com conta demo",
  onError,
}: {
  className?: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
  label?: string;
  onError?: (msg: string) => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);

  const handleDemoLogin = async () => {
    setLoading(true);
    setLocalError(null);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const message =
          data?.error?.message ?? "Não foi possível entrar com a conta demo no momento.";
        setLocalError(message);
        onError?.(message);
        return;
      }

      router.push("/painel");
      router.refresh();
    } catch {
      const message =
        "Erro de conexão ao iniciar sessão demo. Verifique se o servidor e o banco estão ativos.";
      setLocalError(message);
      onError?.(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        variant={variant}
        size={size}
        loading={loading}
        onClick={handleDemoLogin}
        className={className}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>{loading ? "Preparando conta demo..." : label}</span>
      </Button>
      {localError && !onError && (
        <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {localError}
        </p>
      )}
    </div>
  );
}
