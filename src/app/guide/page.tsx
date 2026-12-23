import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

const STEPS = [
  "Open MaxAIE and describe the business in plain words.",
  "Read Mission, Audience, and Domains, which fill in as you type, and fix anything that is wrong.",
  "Click Generate workforce and open AGENTS.md, BUSINESS.md, and FIRST-WEEK.md.",
  "Download the zip and save the folder.",
  "Draft one real task. If no model is set up, you get a review worksheet.",
  "Approve the draft yourself before anyone outside the business sees it.",
];

const APPROVALS = [
  "Customer messages",
  "Quotes, prices, discounts, and refunds",
  "Visit times and availability",
  "Public posts and review replies",
  "Anything legal, medical, financial, or safety-related",
];

export default function GuidePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 md:px-6">
      <header className="flex flex-col gap-3">
        <Badge variant="outline">User guide</Badge>
        <h1 className="font-heading text-3xl tracking-tight md:text-4xl">
          Start using MaxAIE
        </h1>
        <p className="text-muted-foreground">
          MaxAIE writes a folder of instructions for your business. It does
          not send email, post online, or call a model by itself. You do not
          need a model key to start.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href="/" className={buttonVariants()}>
            Open the generator
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">What to type</h2>
        <p className="text-sm text-muted-foreground">
          Use the business name, what the business does, the customers, the
          services, the tools already in use, the limits, and the tone. Leave
          customer records, passwords, and card numbers out of the form.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">Six steps</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">Without a model key</h2>
        <p className="text-sm text-muted-foreground">
          Mission, audience, and domains still fill in from what you typed.
          Generate workforce still writes the folder. Draft a task returns a worksheet
          so you can fill in the facts you can confirm. Add a key and a model name later only
          if you want the server to draft for you. The key stays on the server and
          is never written into the downloaded folder.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">After you download the folder</h2>
        <p className="text-sm text-muted-foreground">
          Open the folder in an AI assistant that can read markdown files. Add
          real services, approved prices, hours, and rules to
          knowledge/business.md. Ask for one low-risk draft, save it under
          work/, and check names, prices, dates, and promises against your own
          records. The role pages point to how-to pages in skills/, which
          generating again replaces.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">Always approve these yourself</h2>
        <p className="text-sm text-muted-foreground">
          The folder asks the assistant to wait for you. It cannot force it to,
          so check before anything goes out.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {APPROVALS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl">If something looks wrong</h2>
        <p className="text-sm text-muted-foreground">
          If a draft invents a price or a date, delete that line and add the
          real rule to knowledge/. If the mission does not match the business,
          edit the form and generate again. If you are unsure, do not send the
          draft.
        </p>
      </section>
    </div>
  );
}
