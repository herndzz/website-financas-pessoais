import type { Metadata } from "next";
import { ReportsClient } from "@/components/dashboard/reports-client";

export const metadata: Metadata = {
  title: "Relatórios & Exportação",
};

export default function RelatoriosPage() {
  return <ReportsClient />;
}
