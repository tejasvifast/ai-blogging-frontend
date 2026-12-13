"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The admin panel and login page aren't site traffic. */
const UNTRACKED = /^\/(admin|login)(\/|$)/;

/**
 * GA4 tag for the whole site, switched off on admin/login pages via Google's
 * documented `window['ga-disable-<ID>']` flag. The flag is set before the tag
 * loads and updated on every client-side navigation, so moving between the
 * blog and the admin panel never counts admin pages as visits.
 */
export function GoogleAnalytics({ id }: { id: string }) {
  const pathname = usePathname();

  useEffect(() => {
    (window as unknown as Record<string, boolean>)[`ga-disable-${id}`] = UNTRACKED.test(pathname);
  }, [id, pathname]);

  return (
    <>
      <Script
        id="ga4-src"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window['ga-disable-${id}']=${UNTRACKED}.test(location.pathname);window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  );
}
