/* The motion runs outside React. This keeps it that way: the engines may not import React,
   and the shell may not hold state that would draw the page again. */
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createWallStore, initialWall } from "../src/motion/wall.ts";

test("the motion code never touches React", () => {
  for (const f of readdirSync("src/motion"))
    expect(readFileSync(`src/motion/${f}`, "utf8"), f).not.toMatch(/from "react/);
});

test("the header, the menu and the links hold no state", () => {
  for (const f of ["Header", "SiteLink", "Layout", "Field"])
    expect(readFileSync(`src/components/${f}.tsx`, "utf8"), f).not.toMatch(
      /useState|useReducer|useNavigate|useContext/
    );
});

test("the wall tells its listeners only about real changes", () => {
  const store = createWallStore();
  let calls = 0;
  store.subscribe(() => calls++);
  store.set({ offset: initialWall.offset, type: initialWall.type });
  expect(calls).toBe(0);
  store.set({ offset: 3 });
  expect(calls).toBe(1);
});
