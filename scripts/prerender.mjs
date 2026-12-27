/* Turns the built app into static pages: every address is complete HTML before any script runs. */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { render, publicPaths, robots, sitemap } from "../.ssr/entry-server.js";

const template = readFileSync("dist/index.html", "utf8");
const paths = [...publicPaths, "/404"];

for (const path of paths) {
  const { head, html } = await render(path);
  writeFileSync(
    `dist${path === "/" ? "/index" : path}.html`,
    template.replace("<!--head-->", () => head).replace("<!--app-->", () => html)
  );
}
writeFileSync("dist/sitemap.xml", sitemap());
writeFileSync("dist/robots.txt", robots());
writeFileSync("dist/.nojekyll", "");
rmSync(".ssr", { recursive: true, force: true });
console.log(`Prerendered ${paths.length} pages into dist/`);
