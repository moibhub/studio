/* Runs against dist/. `npm run check` builds first, then tests. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, test } from "vitest";
import content from "../src/content.ts";

const base = new URL(content.site.url).pathname;
const read = (file: string) => readFileSync(`dist/${file}`, "utf8");
const pages = readdirSync("dist").filter((f) => f.endsWith(".html"));
const listed = pages.filter((f) => f !== "404.html");
const pick = (html: string, pattern: RegExp) => html.match(pattern)?.[1] ?? "";
/* the file a published address is served from: GitHub Pages answers /axis with axis.html */
const fileFor = (path: string) => {
  const name = path.slice(base.length) || "index.html";
  return [name, `${name}.html`].find((f) => existsSync(`dist/${f}`));
};

describe.each(pages)("%s", (page) => {
  const html = read(page);

  test("every internal link and file exists", () => {
    for (const [, address] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(address)) continue;
      const [path, id] = address.split("#");
      const file = path ? fileFor(path) : page;
      expect(file, address).toBeDefined();
      if (id) expect(read(file!), address).toContain(`id="${id}"`);
    }
  });

  test("the whole page is in the HTML, before any script runs", () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('property="og:image"');
    expect(html.replace(/<[^>]+>/g, " ").length).toBeGreaterThan(page === "404.html" ? 300 : 3000);
    const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]));
    levels.reduce((above, level) => (expect(level - above).toBeLessThanOrEqual(1), level), 0);
  });

  test("no placeholder text and no local address", () => {
    expect(html).not.toMatch(/lorem|localhost|127\.0\.0\.1|undefined|\[object|your-(?!shop)|<!--(head|app)-->/i);
  });
});

test("search engines get valid, unique data on every page", () => {
  const map = read("sitemap.xml");
  const titles = new Set<string>();
  const texts = new Set<string>();
  for (const page of listed) {
    const html = read(page);
    const title = pick(html, /<title>([^<]+)</);
    const text = pick(html, /name="description" content="([^"]+)"/);
    const canonical = pick(html, /rel="canonical" href="([^"]+)"/);
    expect(title.length, title).toBeLessThanOrEqual(80);
    expect(text.length, text).toBeGreaterThanOrEqual(80);
    expect(text.length, text).toBeLessThanOrEqual(170);
    titles.add(title);
    texts.add(text);
    expect(map).toContain(`<loc>${canonical}</loc>`);
    expect(fileFor(new URL(canonical).pathname)).toBe(page);

    type Thing = { "@type"?: string; "@id"?: string; image?: string };
    const graph: Thing[] = JSON.parse(pick(html, /application\/ld\+json">([^]+?)<\/script>/))["@graph"];
    const ids = new Set(graph.map((x) => x["@id"]));
    expect(graph.some((x) => x["@type"] === "Person" && x.image)).toBe(true);
    expect(graph.some((x) => /ProfilePage|TechArticle/.test(x["@type"] ?? ""))).toBe(true);
    JSON.stringify(graph, (_, v) => {
      if (v && typeof v === "object" && Object.keys(v).length === 1 && v["@id"]) expect(ids).toContain(v["@id"]);
      return v;
    });
    for (const [, image] of html.matchAll(/\/img\/([\w-]+\.\w+)/g))
      expect(existsSync(`dist/img/${image}`), image).toBe(true);
  }
  expect(titles.size).toBe(listed.length);
  expect(texts.size).toBe(listed.length);
  expect(read("404.html")).toContain('content="noindex"');
});

test("what starts hidden is hidden only while motion is on", () => {
  const css = readFileSync("src/styles/site.css", "utf8").replace(/\/\*[^]*?\*\//g, "");
  expect(readFileSync("index.html", "utf8")).toContain("prefers-reduced-motion: reduce");
  for (const [, selectors] of css.matchAll(/([^{}]+)\{/g))
    for (const s of selectors.split(","))
      if (/\[data-(in|split)\]/.test(s) && !/^\s*@/.test(s)) expect(s.trim()).toMatch(/^\.motion /);
});

test("no scroll bar is ever drawn", () => {
  const css = readFileSync(`dist/assets/${readdirSync("dist/assets").find((f) => f.endsWith(".css"))}`, "utf8");
  expect(/\*\{[^}]*scrollbar-width:none/.test(css)).toBe(true);
  expect(/::-webkit-scrollbar\{[^}]*display:none/.test(css)).toBe(true);
});

test("every page stays light", () => {
  /* what a visitor downloads to use a page: HTML, styles, scripts, fonts. Compressed, as served. */
  const kb = (files: string[]) =>
    files.reduce((n, f) => n + (f.endsWith("woff2") ? readFileSync(f) : gzipSync(readFileSync(f))).length, 0) / 1024;
  const shared = [
    ...readdirSync("dist/assets").map((f) => `dist/assets/${f}`),
    ...readdirSync("dist/fonts").map((f) => `dist/fonts/${f}`)
  ];
  for (const page of listed) expect(kb([`dist/${page}`, ...shared]), page).toBeLessThan(220);
});
