"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import { Activity, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGaOverview } from "@/hooks/useAnalytics";
import { SITE_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { GaRange } from "@/types";
import { EmptyChart, tooltipStyle } from "./chartStyles";

const RANGES: Array<{ value: GaRange; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "28d", label: "28 days" },
  { value: "90d", label: "90 days" },
];

const DEVICE_COLORS = ["#4f46e5", "#22c55e", "#f59e0b", "#64748b"];

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m}m ${s}s` : `${s}s`;
}

function Kpi({ label, value, loading }: { label: string; value: string; loading: boolean }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-sm text-[var(--color-muted-foreground)]">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-7 w-20" />
        ) : (
          <p className="text-2xl font-bold">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Website traffic from Google Analytics (GA4), read via the backend. */
export function GaTrafficSection() {
  const [range, setRange] = useState<GaRange>("28d");
  const { data, isLoading, isFetching, error } = useGaOverview(range);

  const header = (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">Website traffic</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          From Google Analytics · public pages only
        </p>
      </div>
      <div className="flex items-center gap-3">
        {data?.configured && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600 dark:text-green-400">
            <Activity className="size-3.5" />
            {data.realtimeActiveUsers} active now
          </span>
        )}
        <div className="flex rounded-md border border-[var(--color-border)] p-0.5">
          {RANGES.map((r) => (
            <Button
              key={r.value}
              size="sm"
              variant={range === r.value ? "secondary" : "ghost"}
              className={cn("h-8", isFetching && range === r.value && "opacity-70")}
              onClick={() => setRange(r.value)}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );

  if (error) {
    return (
      <section className="mb-10">
        {header}
        <Card>
          <CardContent className="pt-6 text-sm text-red-600 dark:text-red-400">
            Couldn&apos;t load Google Analytics: {error.message}
          </CardContent>
        </Card>
      </section>
    );
  }

  if (data && !data.configured) {
    return (
      <section className="mb-10">
        {header}
        <Card>
          <CardContent className="pt-6 text-sm text-[var(--color-muted-foreground)]">
            Google Analytics isn&apos;t connected yet. Set <code>GA4_PROPERTY_ID</code> and{" "}
            <code>GA4_CREDENTIALS_BASE64</code> on the backend to see visitor stats here.
          </CardContent>
        </Card>
      </section>
    );
  }

  const ga = data?.configured ? data : null;
  const loading = isLoading || !ga;
  const daily = (ga?.daily ?? []).map((d) => ({ ...d, label: d.date.slice(5) }));
  const sources = (ga?.sources ?? []).map((s) => ({
    name: s.channel || "(other)",
    sessions: s.sessions,
  }));
  const countries = (ga?.countries ?? []).map((c) => ({
    name: c.country || "(unknown)",
    users: c.activeUsers,
  }));
  const devices = (ga?.devices ?? []).map((d) => ({ name: d.device, value: d.activeUsers }));

  return (
    <section className="mb-10">
      {header}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          label="Visitors"
          value={(ga?.totals.activeUsers ?? 0).toLocaleString()}
          loading={loading}
        />
        <Kpi
          label="Page views"
          value={(ga?.totals.pageViews ?? 0).toLocaleString()}
          loading={loading}
        />
        <Kpi
          label="Sessions"
          value={(ga?.totals.sessions ?? 0).toLocaleString()}
          loading={loading}
        />
        <Kpi
          label="Avg. engagement"
          value={formatDuration(ga?.totals.avgEngagementSeconds ?? 0)}
          loading={loading}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Visitors and page views per day</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : daily.length === 0 ? (
              <EmptyChart label="No visits recorded yet. GA can take up to 48 hours to show data." />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={daily} margin={{ left: 4, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    stroke="var(--color-muted-foreground)"
                    allowDecimals={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="activeUsers"
                    name="Visitors"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="pageViews"
                    name="Page views"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Top pages</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (ga?.topPages.length ?? 0) === 0 ? (
              <EmptyChart />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted-foreground)]">
                    <th className="py-2 pr-4 font-medium">Page</th>
                    <th className="py-2 pr-4 text-right font-medium">Views</th>
                    <th className="py-2 text-right font-medium">Visitors</th>
                  </tr>
                </thead>
                <tbody>
                  {ga?.topPages.map((p) => (
                    <tr
                      key={p.path}
                      className="border-b border-[var(--color-border)] last:border-0"
                    >
                      <td className="py-2 pr-4">
                        <a
                          href={`${SITE_URL}${p.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span className="line-clamp-1">{p.title || p.path}</span>
                          <ExternalLink className="size-3 shrink-0 opacity-60" />
                        </a>
                        <span className="block text-xs text-[var(--color-muted-foreground)]">
                          {p.path}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">
                        {p.pageViews.toLocaleString()}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {p.activeUsers.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Traffic sources</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : sources.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={sources} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    stroke="var(--color-muted-foreground)"
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)" }} />
                  <Bar dataKey="sessions" name="Sessions" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Countries</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : countries.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={countries} layout="vertical" margin={{ left: 10, right: 16 }}>
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    stroke="var(--color-muted-foreground)"
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 11 }}
                    stroke="var(--color-muted-foreground)"
                  />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "var(--color-muted)" }} />
                  <Bar dataKey="users" name="Visitors" fill="#22c55e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Devices</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-56 w-full" />
            ) : devices.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={devices}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    label
                  >
                    {devices.map((d, i) => (
                      <Cell key={d.name} fill={DEVICE_COLORS[i % DEVICE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
