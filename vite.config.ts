import { readFileSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import react from "@vitejs/plugin-react";
import { defineConfig, minify, transformWithOxc } from "vite";
import content from "./src/content.ts";

/* The Axis page states how much code the motion takes, so it is measured, not typed: the
   motion folder and its stylesheet, minified and compressed as a visitor receives them. */
const motionKb = async () => {
  const code = await Promise.all(
    readdirSync("src/motion").map(
      async (f) =>
        (await minify(f, (await transformWithOxc(readFileSync(`src/motion/${f}`, "utf8"), f)).code, { module: true }))
          .code
    )
  );
  return ((gzipSync(code.join("\n")).length + gzipSync(readFileSync("src/styles/axis.css")).length) / 1024).toFixed(1);
};

export default defineConfig(async ({ command, isPreview }) => ({
  /* The published address decides the base path. Development runs at the root. */
  base: command === "build" || isPreview ? new URL(content.site.url).pathname : "/",
  plugins: [react()],
  define: {
    __MOTION_KB__: JSON.stringify(await motionKb()),
    /* for the loading bar: servers that compress don't say how much is coming */
    __ENGINE_BYTES__: statSync("public/engine/engine.bin").size
  },
  worker: { format: "es" as const },
  server: { port: 3000, open: true },
  preview: { port: 3000, open: true },
  build: { target: "es2022", assetsInlineLimit: 0 }
}));
