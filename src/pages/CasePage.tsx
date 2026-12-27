import type { ReactNode } from "react";
import { Field } from "../components/Field.tsx";
import { SiteLink } from "../components/SiteLink.tsx";
import { Slash } from "../components/Slash.tsx";
import { Words } from "../components/Words.tsx";
import { vars } from "../lib/css.ts";
import { pageProjects } from "../lib/seo.ts";
import type { CaseText, Project } from "../lib/types.ts";
import { Axis } from "./Axis.tsx";
import { Inventory } from "./Inventory.tsx";
/* import { InteriorDesign } from "./InteriorDesign.tsx"; */

const CASES: Record<string, () => ReactNode> = {
  inventory: Inventory,
  /* "interior-design": InteriorDesign, */ axis: Axis
};

function CaseHead({ project: p }: { project: Project }) {
  const meta = [
    ["Status", p.status],
    ["Year", p.year],
    ["Role", p.role],
    ["Built with", p.stack?.join(", ")]
  ].filter((m) => m[1]);
  const { live, repo } = p.links ?? {};
  const buttons = p.buttons ?? [
    ...(live ? [{ label: "See it live", to: live }] : []),
    ...(repo ? [{ label: "Read the code", to: repo }] : [])
  ];
  return (
    <header className="case-head field band" data-tone="field">
      <Field />
      <div className="wrap">
        <h1 data-split>
          <Words>{p.title}</Words>
        </h1>
        <p className="lead">{p.lead ?? p.summary}</p>
        {buttons.length > 0 && (
          <div className="cta">
            {buttons.map(({ label, to }, i) => (
              <SiteLink key={label} className={i ? "ax-btn is-ghost" : "ax-btn"} to={to}>
                {!i && <Slash />}
                {label}
              </SiteLink>
            ))}
          </div>
        )}
        <dl className="meta" data-in style={vars({ "--delay": "200ms" })}>
          {meta.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </header>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="band paper" data-tone="paper">
    <div className="wrap split">
      <h2 data-split>
        <Words>{title}</Words>
      </h2>
      <div className="prose">{children}</div>
    </div>
  </section>
);
const FromText = ({ text: t }: { text: CaseText }) => (
  <>
    {t.problem && (
      <Part title="The problem">
        <p>{t.problem}</p>
      </Part>
    )}
    {t.approach && (
      <Part title="The approach">
        <p>{t.approach}</p>
      </Part>
    )}
    {t.highlights?.length && (
      <Part title="What mattered">
        <ul className="tight">
          {t.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </Part>
    )}
    {t.outcome && (
      <Part title="The outcome">
        <p>{t.outcome}</p>
      </Part>
    )}
  </>
);

export function CasePage({ slug }: { slug: string }) {
  const i = pageProjects.findIndex((p) => p.slug === slug),
    project = pageProjects[i],
    next = pageProjects[(i + 1) % pageProjects.length],
    Body = CASES[slug];
  return (
    <>
      <article>
        <CaseHead project={project} />
        {Body ? <Body /> : project.case && <FromText text={project.case} />}
      </article>
      {next !== project && (
        <SiteLink className="next" to={`/${next.slug}`}>
          <span className="wrap" data-tone="dark">
            <span>Next project</span>
            <span className="to">
              {next.title} <Slash />
            </span>
          </span>
        </SiteLink>
      )}
    </>
  );
}
