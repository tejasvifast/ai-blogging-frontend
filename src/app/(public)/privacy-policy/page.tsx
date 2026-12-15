import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/public/ProsePage";
import { buildPageMetadata } from "@/lib/seo";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/constants";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `What ${SITE_NAME} collects when you visit, why, and the choices you have.`,
  path: "/privacy-policy",
});

/**
 * Keep this page accurate: it must describe only what the site actually does.
 * Update it before enabling ads, affiliate tags or any new tracking.
 */
export default function PrivacyPolicyPage() {
  return (
    <ProsePage title="Privacy Policy" updated="December 15, 2026">
      <p>
        This policy explains what information {SITE_NAME} (&ldquo;we&rdquo;, &ldquo;us&rdquo;)
        collects when you visit <a href={SITE_URL}>{SITE_URL}</a> (the &ldquo;Site&rdquo;), how we
        use it, and the choices you have. We collect as little as we can to run and improve the Site.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Server logs.</strong> Like most websites, our server records technical request
          data such as your IP address, browser type, the page requested and the time. We use these
          logs to keep the Site secure and working, and we keep them only for as long as needed for
          that.
        </li>
        <li>
          <strong>Analytics.</strong> We use Google Analytics 4 to understand which articles people
          read, how they find the Site, and the type of device and approximate region (country/city)
          of visitors. Google Analytics sets first-party cookies (such as <code>_ga</code>) to tell
          visits apart. We have turned off Google Analytics&rsquo; optional data-sharing settings,
          and analytics does not run on our admin and sign-in pages.
        </li>
        <li>
          <strong>Article view counts.</strong> When you open an article, your browser tells our
          server to count one view. To avoid counting the same visitor repeatedly, the server keeps a
          one-way hash of your IP address for 24 hours, then discards it. The hash is not linked to
          your identity and the raw IP address is not stored for this purpose.
        </li>
        <li>
          <strong>Newsletter.</strong> If you subscribe, we store your email address and send a
          confirmation email (double opt-in) through our email provider, Resend. Every newsletter
          email includes an unsubscribe link.
        </li>
        <li>
          <strong>Messages you send us.</strong> If you use the contact form or email us, we receive
          your name, email address and message so we can reply.
        </li>
      </ul>

      <h2>Cookies and browser storage</h2>
      <ul>
        <li>
          <strong>Analytics cookies</strong> set by Google Analytics, described above.
        </li>
        <li>
          <strong>Browser storage (not cookies):</strong> your light/dark theme choice, and a note
          that you already viewed an article in this browser session, so it isn&rsquo;t counted
          twice.
        </li>
        <li>
          <strong>Sign-in cookies</strong> are set only for site staff who sign in to the admin
          area. Readers never need an account.
        </li>
      </ul>
      <p>
        You can block or delete cookies in your browser settings, and you can opt out of Google
        Analytics with the{" "}
        <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
          Google Analytics opt-out browser add-on
        </a>
        . The Site works normally without cookies.
      </p>

      <h2>Advertising</h2>
      <p>
        The Site does <strong>not</strong> currently show advertising. If we start showing ads (for
        example through Google AdSense), we will update this policy before doing so. Ad providers such
        as Google may then use cookies to serve and measure ads, and where the law requires it (for
        example for visitors in the EEA and UK) we will ask for your consent first.
      </p>

      <h2>Links to stores and other websites</h2>
      <p>
        Some articles link to online stores (such as Amazon) or other websites. We currently earn
        nothing from these links. If we ever use affiliate links, we will say so on the pages where
        they appear. Other websites have their own privacy policies; we are not responsible for them.
      </p>

      <h2>Service providers and where data is processed</h2>
      <p>
        The Site runs on our own server (Oracle Cloud, India). We use Google (Analytics), Resend
        (newsletter and contact emails) and ImprovMX (email forwarding) to provide the services
        described above, so some data may be processed in other countries, including the United
        States. We do not sell your personal information.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live (for example under the GDPR, UK GDPR or California law), you may
        have the right to access, correct or delete your personal data, or to object to certain
        processing. To make a request, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>

      <h2>Children&rsquo;s privacy</h2>
      <p>
        The Site is not directed to children under 13, and we do not knowingly collect personal
        information from them. If you believe a child has sent us information, contact us and we will
        delete it.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We will update this page when our practices change, and the date above shows the latest
        revision.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about this policy? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or
        use our <Link href="/contact">contact page</Link>.
      </p>
    </ProsePage>
  );
}
