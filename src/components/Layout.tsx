import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { placeKey } from "../lib/nav.ts";
import { applyHead } from "../lib/seo.ts";
import { scroll, startScroll } from "../motion/scroll.ts";
import { Contact } from "./Contact.tsx";
import { Header } from "./Header.tsx";

/* The only part of the shell that listens to the address. It draws nothing, so a page
   change renders the new page and leaves the header and footer alone. */
function PageMotion() {
  const { pathname } = useLocation(),
    first = useRef(true);
  useLayoutEffect(() => {
    const s = startScroll();
    return s.stop;
  }, [pathname]);
  useEffect(() => {
    applyHead(pathname);
    if (first.current) {
      first.current = false;
      return;
    }
    document.documentElement.classList.add("seen");
    if (!location.hash) document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export function Layout() {
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          scroll()?.jump("main");
          document.getElementById("main")?.focus({ preventScroll: true });
        }}
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
        <Contact />
      </main>
      <ScrollRestoration getKey={placeKey} />
      <PageMotion />
    </>
  );
}
