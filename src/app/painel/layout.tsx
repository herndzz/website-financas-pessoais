import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SessionRefreshGate } from "@/components/auth/session-refresh-gate";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getCurrentSessionUser, REFRESH_COOKIE_NAME } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentSessionUser();

  if (!user) {
    const cookieStore = await cookies();
    const hasRefreshCookie = Boolean(cookieStore.get(REFRESH_COOKIE_NAME)?.value);
    if (hasRefreshCookie) {
      return <SessionRefreshGate />;
    }
    redirect("/entrar");
  }

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        isDemo: user.isDemo,
      }}
    >
      {children}
    </DashboardShell>
  );
}
