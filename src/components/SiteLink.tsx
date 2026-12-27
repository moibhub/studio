import type { MouseEvent, ReactNode } from "react";
import { visit } from "../lib/nav.ts";
import { scroll } from "../motion/scroll.ts";

interface Props {
  to: string;
  className?: string;
  children: ReactNode;
}
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/* One link for everything: another site, another page ("/axis"), a section of another page
   ("/#work") or of this one ("#contact"). Always a real address, so it can be opened in a
   new tab, copied, and followed by a search engine. */
export function SiteLink({ to, className, children }: Props) {
  if (/^https?:/.test(to))
    return (
      <a href={to} className={className} target="_blank" rel="noopener">
        {children}
      </a>
    );
  const [path, id] = to.replace("#main", "").split("#");
  const press = (e: MouseEvent) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const here = to.split("#")[1];
    if (here && document.getElementById(here) && (here !== "main" || document.querySelector(".hero")))
      scroll()?.sweep(here);
    else visit(path + (id ? `#${id}` : ""));
  };
  return (
    <a href={(path && base + path) + (id ? `#${id}` : "")} className={className} onClick={press}>
      {children}
    </a>
  );
}
