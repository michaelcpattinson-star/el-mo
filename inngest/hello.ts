import { inngest } from "./client";

/** Smoke-test function proving the Inngest wiring works. Replaced by run.execute in T1.8. */
export const hello = inngest.createFunction(
  { id: "hello-world", triggers: [{ event: "test/hello" }] },
  async ({ event, step }) => {
    const greeting = await step.run("greet", () => `Hello, ${String(event.data?.name ?? "world")}`);
    return { greeting };
  },
);

export const functions = [hello];
