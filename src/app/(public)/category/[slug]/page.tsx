import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/public/Container";
import { Breadcrumbs } from "@/components/public/Breadcrumbs";
import { PostGrid } from "@/components/public/PostGrid";
import { Pagination } from "@/components/public/Pagination";
import { SortSelect } from "@/components/public/SortSelect";
import { JsonLd } from "@/components/shared/JsonLd";
import { publicApi } from "@/lib/api/public.server";
import { buildPageMetadata, pagedPath, parsePage } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { DEFAULT_PAGE_SIZE } from "@/lib/constants";
import type { Post, PostSort } from "@/types";

export const revalidate = 3600;

type Params = { slug: string };
type SP = { page?: string; sort?: string };

function parseSort(v?: string): PostSort {
  return v === "oldest" || v === "popular" ? v : "newest";
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const category = await publicApi.getCategory(slug).catch(() => null);
  if (!category) return { title: "Category not found", robots: { index: false } };
  const empty = (category._count?.posts ?? 0) === 0;
  return buildPageMetadata({
    title: page > 1 ? `${category.name} — page ${page}` : category.name,
    description: category.description ?? `Articles in ${category.name}.`,
    path: sp.sort ? `/category/${category.slug}` : pagedPath(`/category/${category.slug}`, page),
    // Empty categories and re-sorted views add nothing for search.
    noIndexFollow: empty || Boolean(sp.sort),
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SP>;
}) {
  const { slug } = await params;
  const { page: pageParam, sort: sortParam } = await searchParams;

  const category = await publicApi.getCategory(slug).catch(() => null);
  if (!category) notFound();

  const page = parsePage(pageParam);
  const sort = parseSort(sortParam);

  const listing = await publicApi
    .listPosts({ category: slug, page, limit: DEFAULT_PAGE_SIZE, sort })
    .catch(() => ({ items: [] as Post[], meta: undefined }));
  if (page > 1 && listing.meta && page > listing.meta.totalPages) notFound();

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Blog", href: "/blog" },
    { name: category.name, href: `/category/${category.slug}` },
  ];

  return (
    <Container className="py-10 sm:py-14">
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Breadcrumbs items={crumbs} />

      <header className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-wider text-[var(--color-primary)]">
            Category
          </p>
          <h1 className="mt-1 font-serif text-4xl font-bold sm:text-5xl">{category.name}</h1>
          {category.description && (
            <p className="mt-3 max-w-2xl text-[var(--color-muted-foreground)]">
              {category.description}
            </p>
          )}
        </div>
        <SortSelect activeSort={sort} />
      </header>

      {listing.items.length === 0 ? (
        <p className="py-20 text-center text-[var(--color-muted-foreground)]">
          No posts in this category yet.
        </p>
      ) : (
        <PostGrid posts={listing.items} priorityCount={2} headingLevel={2} />
      )}

      <Pagination
        page={page}
        totalPages={listing.meta?.totalPages ?? 1}
        basePath={`/category/${category.slug}`}
        params={{ sort: sort !== "newest" ? sort : undefined }}
      />
    </Container>
  );
}
