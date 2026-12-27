/* The expected answers were recorded from PostgreSQL running the real migrations. */
import { expect, test } from "vitest";
import { freeSpot, insert, START, type Opening } from "../src/motion/wallRules.ts";

const [door] = START;
const ask = (rows: readonly Opening[], type: Opening["type"], offset: number, entrance = false) => {
  const answer = insert(rows, { type, offset, entrance });
  return answer.ok ? "saved" : answer.code;
};

test.each([
  ["a window across the door", START, "window_fixed", 1.5, false, "23P01"],
  ["touching is allowed", START, "window_fixed", 1.9, false, "saved"],
  ["a second entrance in a free place", START, "door_double", 2.5, true, "23505"],
  ["both rules broken: the overlap is reported", START, "door_double", 1.5, true, "23P01"],
  ["0.4 + 0.6 ends exactly at 1", [door], "window_small", 0.4, false, "saved"],
  ["five centimetres too far", [door], "window_small", 0.45, false, "23P01"]
] as const)("%s", (_, rows, type, offset, entrance, answer) => {
  expect(ask(rows, type, offset, entrance)).toBe(answer);
});

test("the suggested place is really free", () => {
  for (const type of ["door_single", "door_double", "window_small"] as const)
    expect(ask(START, type, freeSpot(START, type))).toBe("saved");
});
