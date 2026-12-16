"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

type SessionUser = { name?: string | null; image?: string | null };

/**
 * "Sign in" for visitors, the signed-in user's avatar (→ admin) for staff.
 * Public pages don't load next-auth's client: this does one plain session
 * request once the browser is idle, so it never delays the page.
 */
export function AccountButton() {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = () =>
      fetch("/api/auth/session", { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s: { user?: SessionUser } | null) => !cancelled && setUser(s?.user ?? null))
        .catch(() => undefined);
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    idle(check);
    return () => {
      cancelled = true;
    };
  }, []);

  if (user) {
    const initial = user.name?.trim()?.[0]?.toUpperCase() ?? "U";
    return (
      <Link
        href="/admin/dashboard"
        aria-label={`Dashboard (signed in as ${user.name ?? "you"})`}
        title="Dashboard"
        className="ml-1 flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[var(--color-primary)] text-sm font-semibold text-[var(--color-primary-foreground)]"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          initial
        )}
      </Link>
    );
  }

  return (
    <Button variant="ghost" size="icon" asChild aria-label="Sign in">
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname || "/")}`} title="Sign in">
        <LogIn className="h-5 w-5" />
      </Link>
    </Button>
  );
}
