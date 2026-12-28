import { useRef, useState } from "react";
import content from "../content.ts";
import { vars } from "../lib/css.ts";
import { Field } from "./Field.tsx";
import { SiteLink } from "./SiteLink.tsx";
import { Slash } from "./Slash.tsx";
import { Words } from "./Words.tsx";

const { profile: P } = content;
const PATHS = [
  {
    title: "Have a project in mind?",
    text: "Tell me what you’re building and where it stands. I’ll tell you how I can help.",
    action: "Start a project",
    subject: "A project for you"
  },
  {
    title: "Hiring a developer?",
    text: "I’m open to software roles on teams that care how things are built.",
    action: "Discuss a role",
    subject: "A role for you"
  }
];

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
        <button className="ax-btn is-ghost" id="copyMail" type="button" onClick={() => void copy()}>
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
        <ul className="paths">
          {PATHS.map((p, i) => (
            <li key={p.title} data-in style={vars({ "--i": i })}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <a className="ax-btn" href={`mailto:${P.email}?subject=${encodeURIComponent(p.subject)}`}>
                <Slash />
                {p.action}
              </a>
            </li>
          ))}
        </ul>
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
