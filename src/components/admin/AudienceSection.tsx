"use client";

import { ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAudienceInsights } from "@/hooks/useAnalytics";
import { SITE_URL } from "@/lib/constants";

const th = "py-2 pr-4 font-medium";
const thNum = "py-2 pr-4 text-right font-medium last:pr-0";
const td = "py-2 pr-4";
const tdNum = "py-2 pr-4 text-right tabular-nums last:pr-0";
const row = "border-b border-[var(--color-border)] last:border-0";

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-sm text-[var(--color-muted-foreground)]">{text}</p>;
}

/**
 * Which posts, categories and Google searches bring US/UK readers. The same
 * data steers AI topic research towards those readers.
 */
export function AudienceSection() {
  const { data, isLoading, error } = useAudienceInsights();
  const posts = data?.posts.slice(0, 10) ?? [];
  const categories = data?.categories.slice(0, 8) ?? [];
  const queries = data?.queries.slice(0, 15) ?? [];

  return (
    <section className="mb-10">
      <div className="mb-4">
        <h2 className="text-lg font-semibold">US &amp; UK audience</h2>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          Last 90 days · US/UK readers count 3× when ranking · topic research uses this list
        </p>
      </div>

      {error ? (
        <Card>
          <CardContent className="pt-6 text-sm text-red-600">
            Couldn&apos;t load audience data: {(error as Error).message}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Posts by audience</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : posts.length === 0 ? (
                <Empty
                  text={
                    data?.sources.ga
                      ? "No post views yet."
                      : "Google Analytics isn't connected on the backend."
                  }
                />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted-foreground)]">
                      <th className={th}>Post</th>
                      <th className={thNum}>US/UK</th>
                      <th className={thNum}>Other</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.map((p) => (
                      <tr key={p.slug} className={row}>
                        <td className={td}>
                          <a
                            href={`${SITE_URL}/blog/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <span className="line-clamp-1">{p.title}</span>
                            <ExternalLink className="size-3 shrink-0 opacity-60" />
                          </a>
                          <span className="block text-xs text-[var(--color-muted-foreground)]">
                            {p.category}
                          </span>
                        </td>
                        <td className={`${tdNum} font-semibold`}>{p.usUkViews.toLocaleString()}</td>
                        <td className={tdNum}>{p.otherViews.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Categories</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : categories.length === 0 ? (
                <Empty text="No data yet." />
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted-foreground)]">
                      <th className={th}>Category</th>
                      <th className={thNum}>US/UK</th>
                      <th className={thNum}>Other</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.slug} className={row}>
                        <td className={td}>{c.name}</td>
                        <td className={`${tdNum} font-semibold`}>{c.usUkViews.toLocaleString()}</td>
                        <td className={tdNum}>{c.otherViews.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {data?.sources.searchConsole && (
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">US/UK Google searches that showed TechSahi</CardTitle>
              </CardHeader>
              <CardContent>
                {queries.length === 0 ? (
                  <Empty text="No US/UK search impressions yet." />
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted-foreground)]">
                        <th className={th}>Search</th>
                        <th className={th}>Country</th>
                        <th className={thNum}>Impressions</th>
                        <th className={thNum}>Clicks</th>
                        <th className={thNum}>Avg. position</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queries.map((q) => (
                        <tr key={`${q.query}-${q.country}-${q.page}`} className={row}>
                          <td className={td}>{q.query}</td>
                          <td className={td}>{q.country.toUpperCase()}</td>
                          <td className={tdNum}>{q.impressions.toLocaleString()}</td>
                          <td className={tdNum}>{q.clicks.toLocaleString()}</td>
                          <td className={tdNum}>{q.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {data && !data.hasData && !isLoading && (
        <p className="mt-3 text-sm text-[var(--color-muted-foreground)]">
          No US/UK readers on posts yet. Until they arrive, new topics lean US/UK through the
          research prompt alone.
        </p>
      )}
    </section>
  );
}
