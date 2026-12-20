import type { Metadata } from "next";
import { OverviewClient } from "@/components/dashboard/overview-client";

export const metadata: Metadata = {
  title: "Painel — Visão Geral",
};

export default function PainelPage() {
  return <OverviewClient />;
}
