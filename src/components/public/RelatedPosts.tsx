import Link from "next/link";
import { PostCard } from "./PostCard";
import { SITE_NAME } from "@/lib/constants";
import type { Post } from "@/types";

export function RelatedPosts({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="related-heading">
      <h2 id="related-heading" className="mb-6 font-serif text-2xl font-bold">
        Related posts
      </h2>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.slice(0, 3).map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  );
}

/** Compact list of more recent posts (plain links), shown under related posts. */
export function LatestPosts({ posts }: { posts: Post[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby="latest-heading" className="mt-12">
      <h2 id="latest-heading" className="mb-4 font-serif text-xl font-bold">
        Latest on {SITE_NAME}
      </h2>
      <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {posts.map((post) => (
          <li key={post.id} className="border-b border-[var(--color-border)] pb-3">
            <Link
              href={`/blog/${post.slug}`}
              className="font-medium leading-snug hover:text-[var(--color-primary)]"
            >
              {post.title}
            </Link>
            <span className="mt-0.5 block text-xs text-[var(--color-muted-foreground)]">
              {post.category.name}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
