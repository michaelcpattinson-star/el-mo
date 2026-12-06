import type { Metadata } from "next";
import { Prose } from "@/components/legal/prose";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Terms" };

const UPDATED = "6 December 2026";

export default function TermsPage() {
  const e = company();
  return (
    <Prose>
      <h1>Terms</h1>
      <p className="text-muted-foreground">Last updated {UPDATED}</p>
      <p>
        These terms cover the free AI visibility check and our paid service. {e.BRAND_NAME} is run by {e.COMPANY_NAME} (company number {e.COMPANY_NUMBER}),{" "}
        {e.COMPANY_ADDRESS}. Our services are for businesses, not consumers.
      </p>

      <h2>The free check</h2>
      <ul>
        <li>Only check a business you own, work for, or are allowed to check.</li>
        <li>Don&apos;t use automated tools to run checks or copy results in bulk.</li>
        <li>Results are a sample of AI answers on the day. AI answers vary by person, wording and time, so they are not a guarantee of what any patient sees.</li>
      </ul>

      <h2>The paid service</h2>
      <ul>
        <li>You pay monthly in advance through Stripe, at the price shown when you sign up. Prices include VAT where it applies.</li>
        <li>You can cancel at any time. Your plan runs to the end of the month you have paid for, and we don&apos;t refund part months.</li>
        <li>We track how AI assistants describe your business, make the improvements in your plan, and report on progress each month.</li>
        <li>
          We don&apos;t control AI assistants and can&apos;t guarantee any ranking, number of mentions or patient enquiries. We will do the work described in
          your plan with reasonable skill and care.
        </li>
        <li>
          You confirm that the information you give us is accurate, and that any claims we publish for you (for example about treatments or qualifications)
          are true and meet the rules of your regulator and the ASA. You approve content before we publish it.
        </li>
      </ul>

      <h2>Liability</h2>
      <p>
        Nothing in these terms limits liability that can&apos;t be limited by law. Otherwise, our total liability to you is limited to the fees you paid in the
        12 months before the claim, and we are not liable for lost profits, revenue or business.
      </p>

      <h2>General</h2>
      <p>
        We may update these terms and will email clients 30 days before a change that affects them. These terms are governed by the law of England and Wales.
        Questions: <a href={`mailto:${e.CONTACT_EMAIL}`}>{e.CONTACT_EMAIL}</a>.
      </p>
    </Prose>
  );
}
