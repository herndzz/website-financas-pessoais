import type { Metadata } from "next";
import { GoalsClient } from "@/components/dashboard/goals-client";

export const metadata: Metadata = {
  title: "Metas Financeiras",
};

export default function MetasPage() {
  return <GoalsClient />;
}
