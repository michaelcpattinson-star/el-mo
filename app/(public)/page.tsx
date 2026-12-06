import { CheckForm } from "@/components/check-form";

export default function HomePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-20">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Does ChatGPT recommend your clinic?</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Patients now ask AI assistants for a dentist or aesthetics clinic. See in two minutes whether ChatGPT, Gemini
        and Perplexity name you, or your competitors.
      </p>
      <CheckForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
      <p className="mt-6 text-sm text-muted-foreground">Free. No sign-up needed to see your score.</p>
    </section>
  );
}
