import Link from "next/link";

import { cn } from "@/lib/utils";
import { brand } from "@/config/brand";

/** Two interlocking links around a pair of dots. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="42 62 232 260" aria-hidden className={cn("h-10 w-9 shrink-0 text-foreground", className)}>
      <g fill="none" stroke="currentColor" strokeWidth="29" strokeLinecap="round" strokeLinejoin="round">
        <path d="M146 166 139 138Q137 112 172 85L228 125Q253 146 252 178 244 226 196 226L172 223" />
        <path d="M102 161Q64 182 64 212 66 232 88 250L150 299 183 254" />
      </g>
      <g fill="currentColor">
        <circle cx="185" cy="175" r="16" />
        <circle cx="126" cy="211" r="16" />
      </g>
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  markClassName,
}: {
  href?: string | null;
  className?: string;
  markClassName?: string;
}) {
  const content = (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className={markClassName} />
      <span>
        <span className="block text-[26px] leading-none font-bold tracking-tight">{brand.name}</span>
        <span className="mt-1 block text-[13px] leading-none text-muted-foreground">{brand.byline}</span>
      </span>
    </span>
  );
  if (!href) return content;
  return (
    <Link href={href} aria-label={`${brand.name} home`} className="rounded-lg">
      {content}
    </Link>
  );
}
