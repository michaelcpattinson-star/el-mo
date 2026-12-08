import type { Metadata } from "next";
import { Prose } from "@/components/legal/prose";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Privacy notice" };

const UPDATED = "6 December 2026";

export default function PrivacyPage() {
  const e = company();
  const contact = <a href={`mailto:${e.CONTACT_EMAIL}`}>{e.CONTACT_EMAIL}</a>;
  return (
    <Prose>
      <h1>Privacy notice</h1>
      <p className="text-muted-foreground">Last updated {UPDATED}</p>

      <h2>Who we are</h2>
      <p>
        {e.BRAND_NAME} is run by {e.COMPANY_NAME} (company number {e.COMPANY_NUMBER}), {e.COMPANY_ADDRESS}. We are the controller of the personal data
        described here and are registered with the Information Commissioner&apos;s Office (registration {e.ICO_REGISTRATION}). Contact us about anything in this
        notice at {contact}.
      </p>

      <h2>What we collect and why</h2>
      <table>
        <thead>
          <tr><th>What</th><th>Why</th><th>Lawful basis</th><th>How long we keep it</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Business details you enter or we look up on Google (clinic name, address, website, phone, rating)</td>
            <td>To run the free AI visibility check</td>
            <td>Legitimate interests (this is public business information)</td>
            <td>12 months after the check, or while you are a client</td>
          </tr>
          <tr>
            <td>A scrambled (hashed) version of your IP address</td>
            <td>To stop abuse: limiting free checks to a few a day</td>
            <td>Legitimate interests</td>
            <td>30 days</td>
          </tr>
          <tr>
            <td>Your email address</td>
            <td>To send the report you asked for, and to follow up about it</td>
            <td>Legitimate interests (you asked for the report)</td>
            <td>24 months after you asked for the report, unless you become a client or ask us to delete it sooner</td>
          </tr>
          <tr>
            <td>Your marketing choice and when you made it</td>
            <td>To send occasional tips, only if you ticked the box</td>
            <td>Consent, which you can withdraw at any time</td>
            <td>Until you unsubscribe</td>
          </tr>
          <tr>
            <td>Client login email and the work we do for you</td>
            <td>To provide the service you pay for: your dashboard, monthly reports and billing</td>
            <td>Contract</td>
            <td>While you are a client, then 6 years for tax records (billing only)</td>
          </tr>
        </tbody>
      </table>
      <p>
        We don&apos;t collect patient data. Please don&apos;t enter any. The questions we ask AI assistants are about your clinic and town, not about people.
      </p>

      <h2>Who we share it with</h2>
      <p>We use these suppliers to run the service. Each acts on our instructions under a data processing agreement.</p>
      <ul>
        <li>Supabase (database and logins), hosted in London</li>
        <li>Vercel (website hosting) and Inngest (background jobs)</li>
        <li>Resend (sending email)</li>
        <li>Sentry (error reports, without your name or email)</li>
        <li>Stripe (payments, for clients only)</li>
        <li>Cloudflare Turnstile (checking you&apos;re not a bot)</li>
        <li>PostHog, EU cloud (counting product events such as &quot;check completed&quot;, without cookies or personal details)</li>
        <li>OpenAI, Google (Gemini and Places), Perplexity, Anthropic and xAI (Grok): we send them your clinic&apos;s name and town, never your email</li>
      </ul>
      <p>
        Some of these suppliers are based in the United States. Where your data leaves the UK, it is protected by the UK International Data Transfer
        Addendum or the UK Extension to the EU-US Data Privacy Framework.
      </p>

      <h2>Cookies</h2>
      <p>
        We only use cookies that are strictly necessary: a sign-in cookie for clients and Cloudflare&apos;s bot check. We don&apos;t use advertising or analytics
        cookies, so there is nothing to accept or decline.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask for a copy of your data, ask us to correct or delete it, object to how we use it, or withdraw marketing consent. Email {contact} and we
        will reply within one month. Every marketing email also has an unsubscribe link. If you&apos;re unhappy with how we handle your data, you can complain
        to the Information Commissioner&apos;s Office at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.
      </p>
    </Prose>
  );
}
