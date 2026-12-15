import { CONTACT_EMAIL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./constants";
import { absoluteUrl, ogImageUrl } from "./seo";
import type { Post } from "@/types";

/** JSON-LD `Article` for a post. */
export function articleJsonLd(post: Post) {
  const url = absoluteUrl(`/blog/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    description: post.metaDescription ?? post.excerpt ?? undefined,
    image: [post.coverImage ?? ogImageUrl(post.title, { category: post.category.name })],
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    author: {
      "@type": "Person",
      name: post.author.name,
      url: absoluteUrl(`/author/${post.author.id}`),
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: { "@type": "ImageObject", url: absoluteUrl("/icon"), width: 192, height: 192 },
    },
    articleSection: post.category.name,
    keywords: post.keywords.join(", ") || undefined,
    wordCount: post.content ? post.content.split(/\s+/).length : undefined,
  };
}

/** JSON-LD `BreadcrumbList`. */
export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

/** JSON-LD `Organization` — emitted on every public page by `(public)/layout.tsx`. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    logo: { "@type": "ImageObject", url: absoluteUrl("/icon"), width: 192, height: 192 },
  };
}

/** JSON-LD `WebSite` with a SearchAction. */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: absoluteUrl("/search?q={search_term_string}"),
      },
      "query-input": "required name=search_term_string",
    },
  };
}

/** JSON-LD `Person` for an author page — only fields backed by real profile data. */
export function personJsonLd(author: { id: string; name: string; bio?: string | null; avatar?: string | null }) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    url: absoluteUrl(`/author/${author.id}`),
    ...(author.bio ? { description: author.bio } : {}),
    ...(author.avatar ? { image: author.avatar } : {}),
    worksFor: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
}
