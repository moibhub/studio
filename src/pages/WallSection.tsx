import { createContext, memo, useContext, useEffect, useRef, useState } from "react";
import { SiteLink } from "../components/SiteLink.tsx";
import { Code } from "../components/Code.tsx";
import { Slash } from "../components/Slash.tsx";
import { Words } from "../components/Words.tsx";
import { useStore } from "../lib/store.ts";
import { createWallStore, startWall, type WallControls, type WallState, type WallStore } from "../motion/wall.ts";
import { HEIGHT, maxOffset, sql, START, TYPE_KEYS, TYPES } from "../motion/wallRules.ts";

interface Wall {
  store: WallStore;
  controls: { current: WallControls | null };
}
const WallContext = createContext<Wall | null>(null);
const useWall = () => useContext(WallContext)!;
/* Read one value. The component renders again only when that value changes. */
const useWallValue = <T,>(pick: (s: WallState) => T) => useStore(useWall().store, pick);

const Types = memo(function Types() {
  const type = useWallValue((s) => s.type),
    { controls } = useWall();
  return (
    <fieldset>
      <legend>Opening</legend>
      <div className="opts">
        {TYPE_KEYS.map((k) => (
          <label key={k}>
            <input
              type="radio"
              name="wallType"
              value={k}
              checked={k === type}
              onChange={() => controls.current?.setType(k)}
            />
            <span>{TYPES[k].name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
});

const Offset = memo(function Offset() {
  const offset = useWallValue((s) => s.offset),
    max = useWallValue((s) => maxOffset(s.type)),
    { controls } = useWall();
  return (
    <div>
      <div className="off">
        <label className="lab" htmlFor="wallOffset">
          Distance from the left end
        </label>
        <output id="wallAt" htmlFor="wallOffset">
          {offset.toFixed(2)} m
        </output>
      </div>
      <input
        type="range"
        id="wallOffset"
        min={0}
        max={max.toFixed(2)}
        step={0.05}
        value={offset}
        aria-valuetext={`${offset.toFixed(2)} metres from the left end`}
        onChange={(e) => controls.current?.setOffset(Number(e.target.value))}
      />
    </div>
  );
});

const Entrance = memo(function Entrance() {
  const on = useWallValue((s) => s.entrance),
    isDoor = useWallValue((s) => TYPES[s.type].kind === "door"),
    { controls } = useWall();
  return (
    <div className="sw">
      <span id="entL">
        Main entrance<small>Doors only. A project can have one.</small>
      </span>
      <button
        className="ax-toggle"
        id="wallEntrance"
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby="entL"
        disabled={!isDoor}
        onClick={() => controls.current?.toggleEntrance()}
      >
        <i />
      </button>
    </div>
  );
});

const Verdict = memo(function Verdict() {
  const v = useWallValue((s) => s.verdict);
  return (
    <div className="answer" id="wallAnswer" role="status" data-tone={v.tone}>
      <p className={v.tone ? "verdict hit" : "verdict"} id="wallVerdict" key={v.id}>
        {v.head}
      </p>
      <p id="wallPlain">{v.plain}</p>
      {v.error && (
        <p className="err" id="wallError">
          {v.error}
        </p>
      )}
    </div>
  );
});

const Statement = memo(function Statement() {
  const text = useWallValue((s) => sql({ type: s.type, offset: s.offset, entrance: s.entrance }));
  return <Code label="The statement being sent">{text}</Code>;
});

const Hint = memo(function Hint() {
  const on = useWallValue((s) => s.hint);
  return (
    <p className={on ? "hint in" : "hint"} id="wallHint">
      Drag the blue one along the wall and let go
    </p>
  );
});

/* What the wall looks like to a reader without scripts. */
const StillWall = () => (
  <svg viewBox="0 0 800 280" aria-hidden="true">
    <rect className="w" width={800} height={280} />
    {START.map((o) => {
      const t = TYPES[o.type],
        x = o.offset * 100;
      return (
        <g className="o" key={o.type}>
          <rect x={x} y={(HEIGHT - t.sill - t.h) * 100} width={t.w * 100} height={t.h * 100} />
        </g>
      );
    })}
  </svg>
);

export function WallSection() {
  const canvas = useRef<HTMLCanvasElement>(null),
    controls = useRef<WallControls | null>(null);
  const [wall] = useState<Wall>(() => ({ store: createWallStore(), controls }));
  useEffect(() => {
    const c = startWall(canvas.current!, wall.store);
    controls.current = c;
    return () => {
      c.stop();
      controls.current = null;
    };
  }, [wall]);

  return (
    <WallContext value={wall}>
      <section className="band navy wall" id="proof" data-tone="dark">
        <div className="wrap wall-head">
          <h2 data-split>
            <Words>Plan your home floor by floor, with rules that hold.</Words>
          </h2>
          <p className="lead" data-in>
            Set your family's needs, outline your space, place doors and windows, and save versions as you go. Two
            openings can never overlap on the same wall, because the database itself enforces it.
          </p>
        </div>
        <div className="wall-box live">
          <canvas
            ref={canvas}
            id="wallCanvas"
            role="img"
            aria-label="An 8 metre wall with a door and a window. Light falls through them onto the floor. A new opening can be dragged along the wall; the form below does the same."
          />
          <StillWall />
          <Hint />
        </div>
        <div className="wrap wall-io">
          <form
            id="wallForm"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              controls.current?.send();
            }}
          >
            <Types />
            <Offset />
            <Entrance />
            <div className="cta">
              <button className="ax-btn" type="submit">
                <Slash />
                Insert opening
              </button>
              <button
                className="ax-btn is-ghost"
                type="button"
                id="wallReset"
                onClick={() => controls.current?.reset()}
              >
                Reset wall
              </button>
            </div>
          </form>
          <div className="said">
            <Verdict />
            <Statement />
            <div>
              <p className="cap">The rule, from the project’s fifth migration</p>
              <Code label="The exclusion constraint">
                {"EXCLUDE USING gist (\n    wall_id WITH =,\n    "}
                <b>{"numrange(offset_m, offset_m + width_m) WITH &&"}</b>
                {"\n)"}
              </Code>
            </div>
          </div>
        </div>
        <div className="wrap">
          <div className="demo-foot">
            <p>This page replays the rule in your browser. The error text is what PostgreSQL returns.</p>
            <SiteLink className="link" to="/interior-design">
              <Slash />
              full case study soon
            </SiteLink>
          </div>
        </div>
      </section>
    </WallContext>
  );
}
