import { useRef, useState } from "react";
import content from "../content.ts";
import { vars } from "../lib/css.ts";
import { Field } from "./Field.tsx";
import { SiteLink } from "./SiteLink.tsx";
import { Slash } from "./Slash.tsx";
import { Words } from "./Words.tsx";

const { profile: P } = content;

function CopyEmail() {
  const mail = useRef<HTMLAnchorElement>(null),
    [said, say] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(P.email);
      say("Email copied");
    } catch {
      const range = document.createRange(),
        selection = getSelection();
      range.selectNodeContents(mail.current!);
      selection?.removeAllRanges();
      selection?.addRange(range);
      say("Address selected. Press Ctrl or Cmd and C.");
    }
  };
  return (
    <>
      <p className="mail" data-in style={vars({ "--i": 1 })}>
        <a ref={mail} href={`mailto:${P.email}`}>
          {P.email}
        </a>
      </p>
      <div className="cta" data-in style={vars({ "--i": 2 })}>
        <button className="ax-btn" id="copyMail" type="button" onClick={() => void copy()}>
          <Slash />
          Copy email
        </button>
        <span className="said-copy" id="copyState" role="status">
          {said}
        </span>
      </div>
    </>
  );
}

export function Contact() {
  return (
    <section className="band field contact" id="contact" data-tone="field">
      <Field />
      <div className="wrap">
        <h2 data-split>
          <Words>Bring me the hard problem.</Words>
        </h2>
        <p className="lead" data-in>
          I’m open to software engineering roles and to work that has to last. Email is the fastest way to reach me.
        </p>
        <CopyEmail />
        <div className="ways">
          {(
            [
              ["GitHub", P.github],
              ["LinkedIn", P.linkedin],
              ["Résumé", P.resume]
            ] as const
          ).map(([name, to]) => (
            <SiteLink key={name} className="link" to={to}>
              <Slash />
              {name}
            </SiteLink>
          ))}
          <SiteLink className="link" to={`${P.github}/studio`}>
            Source of this site
          </SiteLink>
        </div>
      </div>
    </section>
  );
}
