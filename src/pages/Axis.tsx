import { useRef, type ReactNode } from "react";
import { Code } from "../components/Code.tsx";
import { Slash } from "../components/Slash.tsx";
import { Words } from "../components/Words.tsx";
import { A_FILL, SLASH_FILL, SLASH_LINE } from "../lib/brand.ts";

declare const __MOTION_KB__: string;

interface MoveProps {
  name: string;
  about: string;
  play?: string;
  className?: string;
  stage: ReactNode;
}
const MOVES: MoveProps[] = [
  {
    name: "Draw",
    about: "An outline traces itself. It announces a shape before the shape arrives.",
    play: "Play draw",
    stage: (
      <svg className="tall" viewBox="-2 -2 155 177">
        <path className="line" pathLength={1} d={SLASH_LINE} />
      </svg>
    )
  },
  {
    name: "Ride",
    about: "A shape slides up the axis and slows to a stop. The slash enters the logo this way.",
    play: "Play ride",
    stage: (
      <svg className="tall rider" viewBox="0 0 151 172">
        <path className="fill" d={SLASH_FILL} />
      </svg>
    )
  },
  {
    name: "Cut",
    about: "A 60° blade uncovers what was already there. Text, panels and page changes use it.",
    play: "Play cut",
    stage: <span className="big blade">Built to last.</span>
  },
  {
    name: "Open",
    about:
      "The slash is a door. On the home page it grows until it fills the screen, and you scroll straight through it.",
    play: "Play open",
    className: "open-s",
    stage: <i />
  },
  {
    name: "Rest",
    about: "Every scene ends still and complete. Rest is what makes the other four readable.",
    stage: (
      <svg viewBox="0 0 353.58 172.09">
        <path className="fill" d={SLASH_FILL} />
        <path className="fill" d={A_FILL} />
      </svg>
    )
  }
];
function Move({ name, about, play, className, stage }: MoveProps) {
  const ref = useRef<HTMLDivElement>(null);
  /* restart the CSS animation; nothing needs to render for that */
  const run = () => {
    const s = ref.current!;
    s.classList.remove("play");
    s.getBoundingClientRect();
    s.classList.add("play");
  };
  return (
    <li>
      <div ref={ref} className={className ? `stage ${className}` : "stage"} aria-hidden="true">
        {stage}
      </div>
      <h3>{name}</h3>
      <p>{about}</p>
      {play && (
        <button className="ax-btn is-ghost" type="button" data-play onClick={run}>
          <Slash />
          {play}
        </button>
      )}
    </li>
  );
}

const CUT = `--o: calc(var(--h) * .57735);   /* tan 30° */

clip-path: polygon(
  0 0,
  calc(var(--c) * (100% + var(--o))) 0,
  calc(var(--c) * (100% + var(--o)) - var(--o)) 100%,
  0 100%
);                      /* --c runs 0 to 1, once */`;

export const Axis = (): ReactNode => (
  <>
    <section data-tone="paper" className="band paper">
      <div className="wrap split">
        <h2 data-split>
          <Words>Motion should mean something</Words>
        </h2>
        <div className="prose">
          <p>It’s easy to make a page move. Things float and glow in every direction, and none of it says anything.</p>
          <p>
            I wanted motion you could recognise with the logo hidden. So it gets one direction, and it answers you: your
            scroll, your pointer, your press.
          </p>
          <p>
            The logo already had the first rule. Both of its shapes lean at 60°, so everything that moves here moves
            along that line or is cut by it.
          </p>
        </div>
      </div>
    </section>

    <section data-tone="dark" className="band navy" id="moves">
      <div className="wrap">
        <h2 data-split>
          <Words>Five moves, and one of them is rest</Words>
        </h2>
        <p className="lead">
          Press to play each one. If your device asks for reduced motion, every move shows its finished state.
        </p>
        <ul className="moves">
          {MOVES.map((m) => (
            <Move key={m.name} {...m} />
          ))}
        </ul>
      </div>
    </section>

    <section data-tone="paper" className="band paper" id="geometry">
      <div className="wrap">
        <h2 data-split>
          <Words>One number holds it together</Words>
        </h2>
        <div className="prose">
          <p>
            At 60°, a line that rises by one unit travels 0.57735 across, the tangent of 30°. That number is a single
            CSS variable, and it gives every cut its blade and every door its lean.
          </p>
        </div>
        <div className="geo-in">
          <figure className="geo">
            <svg
              viewBox="-6 -8 376 226"
              role="img"
              aria-label="The logo mark with its construction: the slash, the gap and the first leg of the letter share one width, and every diagonal is 60 degrees."
            >
              <defs>
                <linearGradient id="slash" x1="0" x2="150.98" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#0532ab" />
                  <stop offset="1" stopColor="#116af8" />
                </linearGradient>
              </defs>
              <path fill="url(#slash)" d={SLASH_FILL} />
              <path fill="#00072c" d={A_FILL} />
              <g fill="none" stroke="#0045d5">
                <path d="M0 182v10M51.63 182v10M103.24 182v10M154.87 182v10M0 187h154.87" />
              </g>
              <path d="M30 172.09A30 30 0 0 0 15 146.1" fill="none" stroke="#fff" strokeWidth="1.5" />
              <g textAnchor="middle">
                <text x="25.8" y="209">
                  w
                </text>
                <text x="77.4" y="209">
                  w
                </text>
                <text x="129" y="209">
                  w
                </text>
              </g>
              <text x="42" y="146" style={{ fill: "#fff" }} textAnchor="middle">
                60°
              </text>
            </svg>
          </figure>
          <Code label="The cut, in CSS">{CUT}</Code>
        </div>
        <dl className="nums">
          <div>
            <dt>of code for the site’s motion, compressed</dt>
            <dd>{__MOTION_KB__} KB</dd>
          </div>
          <div>
            <dt>animation libraries</dt>
            <dd>0</dd>
          </div>
          <div>
            <dt>direction for everything that moves</dt>
            <dd>1</dd>
          </div>
        </dl>
      </div>
    </section>

    <section data-tone="dark" className="band navy" id="review">
      <div className="wrap split">
        <h2 data-split>
          <Words>Too much, too little, then this</Words>
        </h2>
        <div>
          <div className="prose flush">
            <p>It took three versions to find the balance.</p>
          </div>
          <ul className="tight">
            <li data-in>
              <strong>First, too much.</strong> Light ran around the outlines forever, whether or not anyone was there.
              It had energy and no reason.
            </li>
            <li data-in>
              <strong>Then, too little.</strong> I banned loops, hover and pointer effects. The page was correct, and
              nobody would remember it.
            </li>
            <li data-in>
              <strong>Now, it answers.</strong> The mark is built from strips that slide when you touch them. Scrolling
              carries you through the slash. Every move is large, and every move is yours.
            </li>
          </ul>
        </div>
      </div>
    </section>
  </>
);
