import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/public/ProsePage";
import { NewsletterCTA } from "@/components/public/NewsletterCTA";
import { buildPageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = buildPageMetadata({
  title: "About",
  description: `What ${SITE_NAME} covers, who runs it, and how articles are researched, sourced and corrected.`,
  path: "/about",
});

/**
 * Keep every statement here true. Add the editor's real bio, role and profile
 * links only when the owner provides them — never invent credentials.
 */
export default function AboutPage() {
  return (
    <>
      <ProsePage
        title={`About ${SITE_NAME}`}
        intro="Clear, practical guides to AI, software and gadgets — what's worth your time and money."
      >
        <p>
          {SITE_NAME} explains technology for people who want a straight answer: how new AI tools
          and software actually work, what changed and why it matters, and which gadgets are worth
          buying. We write for readers in the US, the UK and India, and we link to the sources behind
          our claims so you can check them yourself.
        </p>

        <h2>What we cover</h2>
        <ul>
          <li>
            <strong>AI and software</strong> — explainers and practical guides on AI models, agents,
            developer tools and web technology.
          </li>
          <li>
            <strong>Security and infrastructure</strong> — what new threats and standards mean for
            ordinary users and teams, based on official guidance.
          </li>
          <li>
            <strong>Gadgets</strong> — buying guides built from manufacturer specifications and
            published reviews.
          </li>
        </ul>
        <p>
          Browse the <Link href="/blog">full archive</Link> to see everything we have published.
        </p>

        <h2>Who runs {SITE_NAME}</h2>
        <p>
          {SITE_NAME} is an independent site run by Tejasvi Kumar, its founder and editor, who sets
          the topics, edits the site and answers reader email. It is not owned by or affiliated with any manufacturer or
          retailer.
        </p>

        <h2>How we research and write</h2>
        <p>
          We use AI writing tools to help research and draft articles, and we are open about it. Each
          article starts from web research into current, authoritative sources — official
          documentation, standards bodies, company announcements and reputable publications — and
          the article links to those sources. Our publishing system runs automated checks before
          anything goes live, and drafts that lack sources or contain unsupported claims are held
          back instead of being published.
        </p>
        <p>We follow a few firm rules:</p>
        <ul>
          <li>No invented facts, statistics, quotes or sources.</li>
          <li>
            No fake hands-on testing or personal anecdotes. Product guides are based on specifications
            and published reviews, and say so.
          </li>
          <li>Prices are approximate and change; we never present them as live deals.</li>
          <li>When a fact can&rsquo;t be verified, we leave it out or say it&rsquo;s uncertain.</li>
        </ul>

        <h2>Corrections</h2>
        <p>
          Found a mistake or something out of date? Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We check every report and fix
          confirmed errors, updating the article&rsquo;s &ldquo;Updated&rdquo; date when we do.
        </p>

        <h2>Money and independence</h2>
        <p>
          {SITE_NAME} does not currently show ads or earn from links. If that changes, we will say so
          clearly — see our <Link href="/disclaimer">Disclaimer</Link> and{" "}
          <Link href="/privacy-policy">Privacy Policy</Link>.
        </p>

        <h2>Get in touch</h2>
        <p>
          Questions, corrections or topic ideas are welcome at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or through our{" "}
          <Link href="/contact">contact page</Link>.
        </p>
      </ProsePage>
      <div className="mt-8">
        <NewsletterCTA />
      </div>
    </>
  );
}
