import { renderToString } from "react-dom/server";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router";
import { headHtml, publicPaths, robots, sitemap } from "./lib/seo.ts";
import { routes } from "./routes.tsx";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/* One page as HTML, for scripts/prerender.mjs. */
export async function render(path: string) {
  const handler = createStaticHandler(routes, { basename: base || "/" });
  const context = await handler.query(new Request(`https://site.local${base}${path}`));
  if (context instanceof Response) throw new Error(`${path} answered ${context.status}`);
  const router = createStaticRouter(handler.dataRoutes, context);
  return {
    head: headHtml(path),
    html: renderToString(<StaticRouterProvider router={router} context={context} hydrate={false} />)
  };
}
export { publicPaths, robots, sitemap };
