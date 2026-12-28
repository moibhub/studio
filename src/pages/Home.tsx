import content from "../content.ts";
import { Field } from "../components/Field.tsx";
import { SiteLink } from "../components/SiteLink.tsx";
import { Slash } from "../components/Slash.tsx";
import { Words } from "../components/Words.tsx";
import { A_FILL, SLASH_FILL } from "../lib/brand.ts";
import { vars } from "../lib/css.ts";
import { WallSection } from "./WallSection.tsx";
import { Work } from "./Work.tsx";

const { profile: P, services, stack, learning } = content;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const readable = (d: string) => {
  const [y, m, day] = d.split("-");
  return [day && Number(day), m && MONTHS[Number(m) - 1], y].filter(Boolean).join(" ");
};

const Hero = () => (
  <section className="hero">
    <div className="hero-pin">
      <Field mark />
      <div className="slot" aria-hidden="true">
        <svg viewBox="0 0 353.58 172.09" fill="#f5f5f5">
          <path d={SLASH_FILL} />
          <path d={A_FILL} />
        </svg>
      </div>
      <div className="wrap hero-in">
        <h1 style={vars({ "--k": 0 })}>
          <span className="role ax-mono">
            {P.name} / {P.role}
          </span>{" "}
          <span className="big" data-now>
            {P.headline.map((line, i) => (
              <span className="ln" key={line}>
                <Words from={i * 3}>{line}</Words>{" "}
              </span>
            ))}
          </span>
        </h1>
        <div className="hero-row" style={vars({ "--k": 1 })}>
          <p>{P.statement}</p>
          <div className="cta">
            <SiteLink className="ax-btn" to="/#work">
              <Slash />
              See the work
            </SiteLink>
            <SiteLink className="ax-btn is-ghost" to="#contact">
              Work with me
            </SiteLink>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const BELIEF = "Anyone can make it work; an engineer makes it last.".split(" ");
const PRINCIPLES = [
  [
    "Make it last",
    "Working is only the beginning. I build with maintainability in mind, designing database changes, APIs, and system foundations so they can evolve without compromising what already works."
  ],
  [
    "Look beyond the code",
    "I trace how data flows, how components interact, and where responsibilities belong. Good engineering means placing every decision and rule where it naturally belongs."
  ],
  [
    "Lean forward",
    "I believe in deliberate decisions and purposeful execution. I choose a direction, understand the trade-offs, and move forward with clarity. Every detail serves a reason, and every interaction is built with intention."
  ]
];
const Approach = () => (
  <section className="band paper paper-first" id="approach" data-tone="paper">
    <div className="wrap">
      <h2 className="belief">
        {BELIEF.map((w, i) => (
          <span key={i} style={vars({ "--i": i })}>
            {w}
            {i < BELIEF.length - 1 && " "}
          </span>
        ))}
      </h2>
      <ul className="three">
        {PRINCIPLES.map(([title, text], i) => (
          <li key={title} data-in style={vars({ "--i": i })}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Services = () => (
  <section className="band paper" id="services" data-tone="paper">
    <div className="wrap">
      <h2 data-split>
        <Words>What I can build for you</Words>
      </h2>
      <ul className="offers">
        {services.map((s) => (
          <li key={s.name} data-in>
            <h3>{s.name}</h3>
            <div>
              <p>{s.text}</p>
              <ul>
                {s.gives.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
              <SiteLink className="link" to={s.href}>
                <Slash />
                {s.proof}
              </SiteLink>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const Stack = () => (
  <section className="band navy" id="stack" data-tone="dark">
    <div className="wrap">
      <h2 data-split>
        <Words>What I work with, and where it shows</Words>
      </h2>
      <ul className="stack">
        {stack.proven.map((s) => (
          <li key={s.name} data-in>
            <SiteLink to={s.href}>
              <h3>{s.name}</h3>
              <div>
                <p>{s.use}</p>
                <span className="pr">
                  <Slash />
                  {s.proof}
                </span>
              </div>
            </SiteLink>
          </li>
        ))}
      </ul>
      {stack.also.length > 0 && <p className="also">Also used: {stack.also.join(", ")}.</p>}
    </div>
  </section>
);

const Learning = () => (
  <section className="band paper" id="learning" data-tone="paper">
    <div className="wrap learn">
      <div className="now">
        <h2 data-split>
          <Words>What I’m learning now</Words>
        </h2>
        {learning.now.map((n) => (
          <div key={n.topic} data-in>
            <h3>{n.topic}</h3>
            <p>{n.why}</p>
          </div>
        ))}
      </div>
      <div>
        <h2 data-split>
          <Words>Understood so far</Words>
        </h2>
        <ol className="log">
          {learning.log.map((l) => (
            <li key={l.topic} data-in>
              <time dateTime={l.date}>{readable(l.date)}</time>
              <h3>{l.link ? <SiteLink to={l.link}>{l.topic}</SiteLink> : l.topic}</h3>
              <p>{l.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  </section>
);

export const Home = () => (
  <>
    <Hero />
    <Approach />
    <WallSection />
    <Work />
    <Services />
    <Stack />
    <Learning />
  </>
);
