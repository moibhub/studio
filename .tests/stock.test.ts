/* The light copy and the real Django project must give the same answers. This starts the
   project from public/engine, the very file a visitor's browser gets. */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { beforeAll, expect, test } from "vitest";
import { createApi, essence, START, type Answer, type Body } from "../src/stock/api.ts";

interface Python {
  unpackArchive(data: Uint8Array, format: string, options: { extractDir: string }): void;
  runPython(code: string): unknown;
  globals: { get(name: string): (method: string, url: string, token: string, body: string) => string };
}
let django: ReturnType<Python["globals"]["get"]>;

beforeAll(async () => {
  const all = gunzipSync(readFileSync("public/engine/engine.bin"));
  const length = all.readUInt32LE(0);
  const files = new Map<string, Buffer>();
  let at = 4 + length;
  for (const [name, bytes] of JSON.parse(all.subarray(4, at).toString()) as [string, number][]) {
    files.set(name, all.subarray(at, at + bytes));
    at += bytes;
  }
  const { writeFileSync, mkdtempSync, copyFileSync } = await import("node:fs");
  const folder = `${mkdtempSync(`${(await import("node:os")).tmpdir()}/engine-`)}/`;
  for (const name of ["pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"])
    writeFileSync(folder + name, files.get(name)!);
  writeFileSync(`${folder}package.json`, '{"type":"module"}');
  for (const name of ["pyodide.js", "pyodide.asm.js"]) copyFileSync(`public/engine/${name}`, folder + name);
  const { loadPyodide } = (await import(/* @vite-ignore */ pathToFileURL(`${folder}pyodide.js`).href)) as {
    loadPyodide(o: { indexURL: string }): Promise<Python>;
  };
  const python = await loadPyodide({ indexURL: folder });
  python.unpackArchive(new Uint8Array(files.get("site.zip")!), "zip", { extractDir: "/" });
  python.runPython(files.get("boot.py")!.toString());
  django = python.globals.get("ask");
}, 60_000);

test("both engines answer every kind of request the same way", () => {
  const light = createApi();
  const keys = { light: {} as Record<string, string>, django: {} as Record<string, string> };
  const ask = (method: string, url: string, who = "", body?: Body) => {
    const raw = JSON.parse(django(method, url, keys.django[who] ?? "", body ? JSON.stringify(body) : "")) as {
      status: number;
      text: string;
    };
    const real: Answer = { status: raw.status, data: raw.text ? JSON.parse(raw.text) : null };
    const copy = light(method, url, keys.light[who], body);
    if (url === "/api/login/" && real.status === 200) {
      keys.django[String(body!.username)] = (real.data as { token: string }).token;
      keys.light[String(body!.username)] = (copy.data as { token: string }).token;
    }
    expect(essence(copy), `${method} ${url} ${JSON.stringify(body)}`).toBe(essence(real));
  };

  for (const username of ["mine", "other"]) {
    ask("POST", "/api/register/", "", { username, email: `${username}@example.com`, password: "for-this-visit" });
    ask("POST", "/api/login/", "", { username, password: "for-this-visit" });
  }
  ask("POST", "/api/register/", "", { username: "mine", email: "new@example.com", password: "short" });
  ask("POST", "/api/login/", "", { username: "mine", password: "wrong" });
  ask("GET", "/api/items/");
  for (const item of START) ask("POST", "/api/items/", "mine", item);
  for (let i = 0; i < 8; i++) ask("POST", "/api/items/", "mine", { name: `Extra ${i}`, price: `${i}.5`, quantity: i });

  for (const body of [
    {},
    { name: "", price: "x" },
    { name: null, price: 1 },
    { name: "a", price: -1 },
    { name: "a", price: "1.234" },
    { name: "a", price: "123456789" },
    { name: "a", price: 1, quantity: -2 },
    { name: "a", price: 1, quantity: "1.5" }
  ])
    ask("POST", "/api/items/", "mine", body);

  for (const query of [
    "",
    "?ordering=name",
    "?ordering=-price",
    "?ordering=name&page=2",
    "?page=9",
    "?search=food",
    "?category=elec&ordering=name",
    "?min_price=3&max_price=9&ordering=name",
    "?low_stock=true&ordering=name",
    "?low_stock=true&low_stock_threshold=8&ordering=name"
  ])
    ask("GET", `/api/items/${query}`, "mine");
  for (const order of ["quantity", "name"])
    ask("GET", `/api/inventory-levels/?low_stock=true&ordering=${order}`, "mine");

  for (const body of [{ quantity: 3 }, { quantity: -1 }, { quantity: 9 }, { name: "Renamed" }])
    ask("PATCH", "/api/items/2/", "mine", body);
  ask("PATCH", "/api/items/2/", "other", { quantity: 1 });
  ask("GET", "/api/items/2/", "other");
  ask("DELETE", "/api/items/2/", "other");
  for (const url of ["/api/changes/?item=2", "/api/changes/"]) ask("GET", url, "mine");
  ask("GET", "/api/changes/", "other");
  ask("DELETE", "/api/items/2/", "mine");
  ask("GET", "/api/items/2/", "mine");
});
