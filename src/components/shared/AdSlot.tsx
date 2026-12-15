"use client";

import { useEffect, useRef, useState } from "react";
import { ADSENSE_CLIENT } from "@/lib/constants";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

type AdSlotProps = {
  slot: string;
  format?: string;
  reserveHeight?: number;
  lazyLoad?: boolean;
  className?: string;
};

/**
 * CLS-safe AdSense slot. Reserves exact height so ads never shift layout, and
 * lazy-loads when scrolled near the viewport. Renders nothing at all while
 * AdSense isn't configured — no empty "Advertisement" boxes for readers (or
 * AdSense reviewers) to see.
 */
export function AdSlot(props: AdSlotProps) {
  if (!ADSENSE_CLIENT) return null;
  return <AdUnit {...props} />;
}

function AdUnit({
  slot,
  format = "auto",
  reserveHeight = 280,
  lazyLoad = true,
  className,
}: AdSlotProps) {
  const ref = useRef<HTMLModElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(!lazyLoad);
  const [pushed, setPushed] = useState(false);

  // Lazy reveal.
  useEffect(() => {
    if (!lazyLoad || inView || !containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [lazyLoad, inView]);

  // Request the ad once visible. Pushing onto the queue works even before the
  // AdSense script has loaded; the script drains it on startup.
  useEffect(() => {
    if (!inView || pushed) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      setPushed(true);
    } catch {
      /* AdSense throws if this slot was already filled */
    }
  }, [inView, pushed]);

  return (
    <div
      ref={containerRef}
      className={cn("mx-auto flex w-full items-center justify-center overflow-hidden", className)}
      style={{ minHeight: reserveHeight }}
      aria-hidden
    >
      <ins
        ref={ref}
        className="adsbygoogle block w-full"
        style={{ display: "block", minHeight: reserveHeight }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
