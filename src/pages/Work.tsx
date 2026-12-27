import type { ReactNode } from "react";
import { SiteLink } from "../components/SiteLink.tsx";
import { Slash } from "../components/Slash.tsx";
import content from "../content.ts";
import { vars } from "../lib/css.ts";
import type { Project } from "../lib/types.ts";

const { projects } = content;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const noise = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 * k + k) * 43758.5) % 1;

/* A floor plan being drawn. */
const WALLS = [
  "M20 20H130M190 20H400M500 20H620V150M620 220V270H400V330M400 390V440H250M190 440H20V190M20 100V20",
  "M250 20V110M250 170V270H400M20 270H90M150 270H250"
];

const OPENINGS = [
  "M130 20V80A60 60 0 0 0 190 20",
  "M250 170H190A60 60 0 0 1 250 110",
  "M90 270V330A60 60 0 0 0 150 270",
  "M400 330H460A60 60 0 0 1 400 390",
  "M190 440V380A60 60 0 0 1 250 440",
  "M400 14H500M400 26H500",
  "M614 150V220M626 150V220",
  "M14 100V190M26 100V190" // <-- النافذة بعد رفعها
];
const Plan = () => (
  <div className="viz-in plan">
    <svg viewBox="0 0 640 460" preserveAspectRatio="xMaxYMid meet">
      {WALLS.map((d, i) => (
        <path key={d} pathLength={1} style={vars({ "--i": i * 4 })} d={d} />
      ))}
      <g className="thin">
        {OPENINGS.map((d, i) => (
          <path key={d} pathLength={1} style={vars({ "--i": 8 + i })} d={d} />
        ))}
      </g>
    </svg>
  </div>
);
/* Bars deciding to lean. */
const Bars = () => (
  <div className="viz-in bars">
    {range(24).map((i) => (
      <i key={i} style={vars({ "--i": i, "--h": (0.5 + 0.5 * Math.sin(i * 0.52 + 0.6)).toFixed(2) })} />
    ))}
  </div>
);
/* Moving air. */
const Air = () => (
  <div className="viz-in air">
    {range(26).map((i) => (
      <i
        key={i}
        style={vars({
          "--x": `${(4 + noise(i, 1) * 92).toFixed(1)}%`,
          "--y": `${(noise(i, 2) * 70).toFixed(1)}%`,
          "--l": `${(14 + noise(i, 3) * 34).toFixed(0)}vh`,
          "--t": `${(3.4 + noise(i, 4) * 4).toFixed(2)}s`,
          "--d": `-${(noise(i, 5) * 7).toFixed(2)}s`
        })}
      />
    ))}
  </div>
);
/* A shelf that sells and refills. `sold` marks the slats that leave, and when. */
const SHELF: { count: number; sold: [slat: number, delay: string][]; low?: boolean }[] = [
  { count: 13, sold: [[12, "0.0"]] },
  {
    count: 17,
    sold: [
      [9, "0.9"],
      [16, "2.6"]
    ]
  },
  { count: 3, sold: [[2, "1.8"]], low: true },
  { count: 15, sold: [[14, "2.7"]] },
  {
    count: 20,
    sold: [
      [11, "3.6"],
      [19, "5.3"]
    ]
  }
];
const Shelf = () => (
  <div className="viz-in shelf">
    {SHELF.map(({ count, sold, low }, r) => (
      <p key={r} className={low ? "low" : undefined} style={vars({ "--r": SHELF.length - 1 - r })}>
        {range(count).map((i) => {
          const delay = sold.find(([slat]) => slat === i)?.[1];
          return delay ? <i key={i} className="sold" style={vars({ "--d": delay })} /> : <i key={i} />;
        })}
      </p>
    ))}
  </div>
);
const PICTURES: Record<string, () => ReactNode> = {
  inventory: Shelf,
  "interior-design": Plan,
  axis: Bars,
  "ashrae-sust": Air
};
const TONES = ["field", "dark", "paper"];

function Panel({ project: p, index }: { project: Project; index: number }) {
  const Picture = PICTURES[p.slug] ?? Bars,
    open = !!(p.page ?? p.case);
  return (
    <article className="panel" data-t={p.tone ?? TONES[index % 3]}>
      <div className="viz" aria-hidden="true">
        <Picture />
      </div>
      <div className="wrap">
        <h3 className={p.title.length > 14 ? "long" : undefined}>
          {open ? <SiteLink to={`/${p.slug}`}>{p.title}</SiteLink> : p.title}
        </h3>
        <div>
          <p className="sum">{p.summary}</p>
          <p className="st">
            {[...(p.stack ?? []), [p.status, p.year].filter(Boolean).join(", ")].filter(Boolean).map((s) => (
              <span key={s}>{s}</span>
            ))}
          </p>
        </div>
        {open && (
          <span className="go" aria-hidden="true">
            {p.open ?? "Open it"} <Slash />
          </span>
        )}
      </div>
    </article>
  );
}

/* Full screens, one per gesture. Which one is in front is decided by the scroll, not by React. */
export const Work = () => (
  <section id="work" data-panels data-tone="field" style={vars({ "--count": projects.length })} aria-labelledby="workH">
    <h2 className="sr" id="workH">
      Work
    </h2>
    <div className="panels-pin">
      {projects.map((p, i) => (
        <Panel key={p.slug} project={p} index={i} />
      ))}
      <div className="steps" role="group" aria-label="Projects">
        {projects.map((p) => (
          <button key={p.slug} type="button" aria-label={`Show ${p.title}`}>
            <i />
          </button>
        ))}
      </div>
    </div>
  </section>
);
