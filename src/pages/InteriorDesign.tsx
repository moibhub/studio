import type { ReactNode } from "react";
import { Code } from "../components/Code.tsx";
import { Words } from "../components/Words.tsx";

const TABLES: TableProps[] = [
  { name: "users", about: "Email is stored lower case, and the database checks it." },
  { name: "projects", about: "Marked as deleted, not erased.", relation: "belongs to users" },
  { name: "home_profiles", about: "Who lives there and what they need.", relation: "one per project" },
  { name: "spaces", about: "The outline: rectangle, L, T or U.", relation: "one per project" },
  { name: "space_vertices", about: "The corners of the outline, in order.", relation: "belongs to projects" },
  { name: "walls", about: "Start, end, length and thickness in metres.", relation: "belongs to projects" },
  { name: "opening_types", about: "The catalogue: eight doors and windows with their limits." },
  {
    name: "openings",
    about: "A door or window at a measured place on a wall.",
    relation: "belongs to projects, walls and opening_types",
    main: true
  }
];
interface TableProps {
  name: string;
  about: string;
  relation?: string;
  main?: boolean;
}
const Table = ({ name, about, relation, main }: TableProps) => (
  <li data-in className={main ? "tb key-t" : "tb"}>
    <h3>{name}</h3>
    <p>{about}</p>
    {relation && <span className="rel">{relation}</span>}
  </li>
);

const DECISIONS: DecisionProps[] = [
  {
    title: "Openings can’t overlap",
    why: [
      "An opening takes up a range: from its offset to its offset plus its width. PostgreSQL can compare ranges, so the constraint reads almost like the sentence. Same wall, overlapping range, not allowed.",
      "The range is half-open. A window can start exactly where a door ends, which is what a real wall allows."
    ],
    label: "Exclusion constraint on openings",
    sql: `EXCLUDE USING gist (
    wall_id WITH =,
    numrange(offset_m, offset_m + width_m) WITH &&
)`
  },
  {
    title: "One main entrance",
    why: [
      "A unique index that only looks at rows marked as the entrance. Every other opening is invisible to it.",
      "Two requests arriving at the same moment can both pass a check in application code. They can’t both pass this."
    ],
    label: "Partial unique index",
    sql: `CREATE UNIQUE INDEX openings_one_entrance_per_project
    ON openings (project_id)
    WHERE is_entrance;`
  },
  {
    title: "A wall in use can’t be deleted",
    why: [
      "Deleting a project clears everything inside it. Deleting a wall that still holds a door is almost always a mistake, so it stops and says so.",
      "Same relationship on paper, two different answers, because the two actions mean different things."
    ],
    label: "Foreign keys on openings",
    sql: `project_id uuid NOT NULL
    REFERENCES projects (id) ON DELETE CASCADE,
wall_id    uuid NOT NULL
    REFERENCES walls (id)    ON DELETE RESTRICT,`
  },
  {
    title: "Numbers that belong together agree",
    why: [
      "Two adults and one child don’t make four people. When columns depend on each other, the table checks them as a group."
    ],
    label: "Check constraint on home_profiles",
    sql: `CHECK (adults + children = occupants_total)`
  },
  {
    title: "The catalogue is data, not code",
    why: [
      "Door and window types are rows with a smallest, usual and largest width. A new type is an insert, not a release, and a type whose limits contradict each other never gets in."
    ],
    label: "Check constraint on opening_types",
    sql: `CHECK (min_width_m <= default_width_m
   AND default_width_m <= max_width_m)`
  }
];
interface DecisionProps {
  title: string;
  why: string[];
  label: string;
  sql: string;
}
const Decision = ({ title, why, label, sql }: DecisionProps) => (
  <article className="dec" data-in>
    <div>
      <h3>{title}</h3>
      {why.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </div>
    <Code label={label}>{sql}</Code>
  </article>
);

/* Recorded from PostgreSQL 19 running the real migrations. */
const TRIALS: [tried: string, answer: string, code?: string][] = [
  ["A window across an existing door", "openings_wall_id_numrange_excl", "23P01"],
  ["A window starting where the door ends", "Accepted"],
  ["A second main entrance", "openings_one_entrance_per_project", "23505"],
  ["Deleting a wall that holds a door", "openings_wall_id_fkey", "23001"],
  ["Two adults, one child, four people", "home_profiles_check", "23514"],
  ["Loading the catalogue a second time", "Accepted, still eight types"]
];

export const InteriorDesign = (): ReactNode => (
  <>
    <section data-tone="paper" className="band paper">
      <div className="wrap split">
        <h2 data-split>
          <Words>A plan is full of rules nobody says out loud</Words>
        </h2>
        <div className="prose">
          <p>
            Two doors can’t occupy the same stretch of wall. A home has one main entrance. A wall with a window in it
            can’t just disappear.
          </p>
          <p>
            On paper these are obvious. In software each one is a check somebody has to remember, in every form, every
            request and every script that touches the data. Forget one and the plan is saved broken, and the mistake
            shows up much later, somewhere else.
          </p>
          <p>
            So I moved the rules down. A Go backend and a React front end sit on top of the database, and both may check
            early to be helpful. The database is the one that decides.
          </p>
        </div>
      </div>
    </section>

    <section data-tone="dark" className="band navy" id="model">
      <div className="wrap">
        <h2 data-split>
          <Words>Eight tables, one path to the wall</Words>
        </h2>
        <p className="lead">
          A user owns projects. A project holds one household, one space and its walls. Openings sit at the end of the
          line, where everything meets, so that’s where most of the rules live.
        </p>
        <ul className="model">
          {TABLES.map((t) => (
            <Table key={t.name} {...t} />
          ))}
        </ul>
      </div>
    </section>

    <section data-tone="paper" className="band paper" id="decisions">
      <div className="wrap">
        <h2 data-split>
          <Words>Five decisions, and what each one prevents</Words>
        </h2>
        <div className="decs">
          {DECISIONS.map((d) => (
            <Decision key={d.title} {...d} />
          ))}
        </div>
      </div>
    </section>

    <section data-tone="dark" className="band navy" id="checked">
      <div className="wrap">
        <h2 data-split>
          <Words>Asked the database, wrote down the answer</Words>
        </h2>
        <p className="lead">
          All six migrations were applied to an empty PostgreSQL 19 database, given bad data on purpose, then rolled
          back to nothing.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">What was tried</th>
              <th scope="col">What PostgreSQL said</th>
              <th scope="col">Code</th>
            </tr>
          </thead>
          <tbody>
            {TRIALS.map(([tried, by, code]) => (
              <tr key={tried}>
                <td>{tried}</td>
                <td>
                  {code ? (
                    <>
                      Rejected by <code>{by}</code>
                    </>
                  ) : (
                    by
                  )}
                </td>
                <td>{code && <code>{code}</code>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section data-tone="paper" className="band paper" id="limits">
      <div className="wrap split">
        <div>
          <h2 data-split>
            <Words>Where the schema stops</Words>
          </h2>
        </div>
        <div>
          <div className="prose flush">
            <p>
              These get past the database today. Each one compares two tables, which a check constraint can’t do on its
              own.
            </p>
          </div>
          <ul className="tight">
            <li>
              <strong>Running past the end of the wall.</strong> The offset can’t be negative, but nothing compares
              offset plus width with the wall’s length.
            </li>
            <li>
              <strong>A wall from another project.</strong> An opening names its project and its wall separately. A
              composite foreign key would tie the two together.
            </li>
            <li>
              <strong>The wrong side of the house.</strong> The catalogue says which types belong on outer or inner
              walls. The openings table doesn’t enforce it.
            </li>
          </ul>
        </div>
      </div>
    </section>
  </>
);
