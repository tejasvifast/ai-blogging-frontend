import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { ServerActivityClient } from "@/components/admin/ServerActivityClient";

export const metadata: Metadata = { title: "Server activity" };

export default async function ServerActivityPage() {
  // /admin/activity is ADMIN-only on the backend; gate the page to match.
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/dashboard");

  return <ServerActivityClient />;
}
