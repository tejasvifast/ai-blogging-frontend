import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/public/ProsePage";
import { buildPageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = buildPageMetadata({
  title: "Disclaimer",
  description: `Content and liability disclaimer for ${SITE_NAME}.`,
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <ProsePage title="Disclaimer" updated="December 15, 2026">
      <p>
        The information provided by {SITE_NAME} (the &ldquo;Site&rdquo;) is for general
        informational purposes only. All information is provided in good faith; however, we make no
        representation or warranty of any kind regarding the accuracy, adequacy, validity,
        reliability, or completeness of any information on the Site.
      </p>

      <h2>How articles are produced</h2>
      <p>
        Many articles are drafted with the help of AI writing tools, working from web research and
        published sources that we link in each article. Automated checks stop drafts that lack
        sources or contain unsupported claims from being published automatically. Even so, content
        may contain errors or become outdated, so verify anything important against the linked
        primary sources. Product comparisons are based on manufacturer specifications and published
        reviews, not on our own hands-on testing, unless an article clearly says otherwise.
      </p>

      <h2>Corrections</h2>
      <p>
        If you spot a mistake, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We
        review every report and correct confirmed errors.
      </p>

      <h2>No professional advice</h2>
      <p>
        The Site does not provide professional advice (legal, financial, medical, or otherwise). Any
        reliance you place on our content is strictly at your own risk. Consult a qualified
        professional before acting on anything you read here.
      </p>

      <h2>External links</h2>
      <p>
        The Site may contain links to external websites. We do not warrant, endorse, or assume
        responsibility for the accuracy or reliability of information offered by third-party sites.
      </p>

      <h2>Store links, affiliate links and advertising</h2>
      <p>
        Some articles link to online stores such as Amazon so you can check current prices. We do not
        currently earn money from these links or show advertising. If we start using affiliate links
        or showing ads, we will update this page and disclose affiliate links on the pages where they
        appear. Our recommendations are not paid for by manufacturers or retailers.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this disclaimer? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or visit our{" "}
        <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
