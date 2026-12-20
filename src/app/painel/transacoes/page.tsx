import type { Metadata } from "next";
import { TransactionsClient } from "@/components/dashboard/transactions-client";

export const metadata: Metadata = {
  title: "Transações",
};

export default function TransacoesPage() {
  return <TransactionsClient />;
}
