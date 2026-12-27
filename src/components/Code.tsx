import type { ReactNode } from "react";
/* Focusable, so a long line can be scrolled from the keyboard. */
export const Code = ({ label, children }: { label: string; children: ReactNode }) => (
  <pre className="code" tabIndex={0} role="group" aria-label={label}>
    {children}
  </pre>
);
