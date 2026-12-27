import { Fragment } from "react";

/* Text whose words ride in one after another, from behind an edge */
export function Words({ children, from = 0 }: { children: string; from?: number }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="wd">
        <span style={{ "--i": from + i } as React.CSSProperties}>{word}</span>
      </span>
    </Fragment>
  ));
}
