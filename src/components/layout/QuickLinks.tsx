import { ArrowUpRight, Mail } from "lucide-react";
import CopyEmailButton from "@/components/sections/contact/CopyEmailButton";
import { profile, socials } from "@/data/portfolio";
import { cn } from "@/lib/cn";

const PILL =
  "group inline-flex h-10 items-center gap-2 rounded-full border border-line bg-ink/60 px-4 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/85 transition-colors duration-300 hover:border-paper/50 hover:text-paper";

interface QuickLinksProps {
  className?: string;
  /** Show the full address on the email pill (contact hero, footer) instead of just "Email". */
  showAddress?: boolean;
  /** Include the magnetic "Copy email" pill. */
  showCopy?: boolean;
  /** Accessible name for the list. */
  label?: string;
}

function External({ href, children, srHint }: { href: string; children: string; srHint: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={PILL}>
      {children}
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
      <span className="sr-only">{srHint}</span>
    </a>
  );
}

/**
 * The four ways to reach Aryan in one row — email (mailto + copy), LinkedIn, GitHub, Résumé — so a
 * recruiter never has to scroll for them. Used by the contact hero and the footer. Only renders links
 * that exist in the data.
 */
export default function QuickLinks({
  className,
  showAddress = false,
  showCopy = true,
  label = "Quick contact links",
}: QuickLinksProps) {
  const email = profile.email;
  const linkedin = socials.find((s) => s.id === "linkedin");
  const github = socials.find((s) => s.id === "github");
  const resume = profile.resume ?? socials.find((s) => s.id === "resume")?.href;

  return (
    <ul aria-label={label} className={cn("flex flex-wrap items-center gap-2", className)}>
      {email && (
        <li className="max-w-full">
          <a
            href={`mailto:${email}`}
            className={cn(PILL, "max-w-full", showAddress && "normal-case tracking-[0.04em] text-paper")}
            aria-label={`Email ${email}`}
          >
            <Mail aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="truncate">{showAddress ? email : "Email"}</span>
          </a>
        </li>
      )}
      {email && showCopy && (
        <li>
          <CopyEmailButton email={email} className="h-10 px-4 py-0" />
        </li>
      )}
      {linkedin && (
        <li>
          <External href={linkedin.href} srHint="(opens in a new tab)">
            {linkedin.label}
          </External>
        </li>
      )}
      {github && (
        <li>
          <External href={github.href} srHint="(opens in a new tab)">
            {github.label}
          </External>
        </li>
      )}
      {resume && (
        <li>
          <a
            href={resume}
            target="_blank"
            rel="noopener"
            className="group inline-flex h-10 items-center gap-2 rounded-full border border-paper bg-paper px-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ink transition-colors duration-300 hover:bg-transparent hover:text-paper"
          >
            Résumé
            <ArrowUpRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
            <span className="sr-only">(PDF, opens in a new tab)</span>
          </a>
        </li>
      )}
    </ul>
  );
}
