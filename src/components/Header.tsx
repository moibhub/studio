import { useRef } from "react";
import content from "../content.ts";
import { asset } from "../lib/asset.ts";
import { vars } from "../lib/css.ts";
import { isStill } from "../motion/env.ts";
import { PLANE, scroll } from "../motion/scroll.ts";
import { SiteLink } from "./SiteLink.tsx";
import { Slash } from "./Slash.tsx";

const { profile: P } = content;
const NAV = [
  ["Work", "/#work"],
  ["Approach", "/#approach"],
  ["Services", "/#services"],
  ["Stack", "/#stack"],
  ["Learning", "/#learning"],
  ["Contact", "#contact"]
] as const;
const logo = (name: string, alt = "") => (
  <img
    src={asset(`brand/lockup-${name}.svg`)}
    width={173}
    height={40}
    alt={alt}
    fetchPriority={name === "white" ? "high" : "low"}
  />
);

/* The header and the full-screen menu. The menu is a native dialog driven through a ref:
   opening it changes no React state, so nothing on the page renders again. */
export function Header() {
  const menu = useRef<HTMLDialogElement>(null),
    sheet = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null),
    closing = useRef(false);

  const open = () => {
    if (menu.current!.open) return;
    scroll()?.halt();
    menu.current!.showModal();
    button.current!.setAttribute("aria-expanded", "true");
    if (!isStill())
      sheet.current!.animate(
        { transform: [PLANE.right, PLANE.on] },
        { duration: 520, easing: PLANE.ease, fill: "both" }
      );
  };
  const close = (then?: () => void) => {
    const m = menu.current!;
    if (closing.current || !m.open) return;
    const end = () => {
      m.close();
      closing.current = false;
      then?.();
    };
    if (isStill()) return end();
    closing.current = true;
    m.classList.add("out");
    sheet.current!.animate(
      { transform: [PLANE.on, PLANE.right] },
      { duration: 520, delay: 90, easing: PLANE.ease, fill: "both" }
    ).onfinish = end;
  };
  const closed = () => {
    for (const a of sheet.current!.getAnimations()) a.cancel();
    menu.current!.classList.remove("out");
    button.current!.setAttribute("aria-expanded", "false");
  };
  /* a section of this page: go there behind the plane, then lift it */
  const choose = (e: React.MouseEvent) => {
    const id = (e.target as Element).closest("a:not([target])")?.getAttribute("href")?.split("#")[1];
    if (!id || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (document.getElementById(id)) {
      e.preventDefault();
      e.stopPropagation();
      scroll()?.jump(id);
      close(() => document.getElementById(id)?.focus({ preventScroll: true }));
    } else close(); /* on another page: the router is already on its way */
  };
  /* the page behind must not scroll while the menu is over it */
  const hold = (e: React.SyntheticEvent) => {
    const m = menu.current!;
    if (m.scrollHeight <= m.clientHeight + 1) e.preventDefault();
  };
  const keys = (e: React.KeyboardEvent) => {
    if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) hold(e);
  };

  return (
    <>
      <header className="top" data-on="field">
        <SiteLink className="brand" to="/#main">
          {logo("white", `${P.name}, home`)}
          {logo("color")}
          {logo("mono")}
        </SiteLink>
        <div className="top-r">
          <SiteLink to="#contact">Contact</SiteLink>
          <button
            ref={button}
            className="menu-btn"
            id="menuOpen"
            type="button"
            aria-haspopup="dialog"
            aria-expanded="false"
            onClick={open}
          >
            Menu <span className="door" aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="wipe" aria-hidden="true" hidden />
      <dialog
        ref={menu}
        id="menu"
        aria-label="Menu"
        onClose={closed}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={keys}
      >
        <div ref={sheet} className="sheet" aria-hidden="true" />
        <div className="top">
          <span className="brand">{logo("mono")}</span>
          <button className="menu-btn" type="button" onClick={() => close()}>
            Close <span className="door" aria-hidden="true" />
          </button>
        </div>
        <div className="menu-in">
          <nav aria-label="Main" onClickCapture={choose}>
            {NAV.map(([name, to], i) => (
              <SiteLink key={name} to={to}>
                <span className="item" style={vars({ "--i": i })}>
                  <Slash />
                  <span className="label">{name}</span>
                </span>
              </SiteLink>
            ))}
          </nav>
          <div className="menu-side">
            <p>
              {P.role}. {P.focus.join(", ")}.
            </p>
            <div>
              <SiteLink to={P.github}>GitHub</SiteLink>
              <SiteLink to={P.linkedin}>LinkedIn</SiteLink>
              <SiteLink to={P.resume}>Résumé</SiteLink>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
