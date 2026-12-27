import type { RouteObject } from "react-router";
import { Layout } from "./components/Layout.tsx";
import { pageProjects } from "./lib/seo.ts";
import { CasePage } from "./pages/CasePage.tsx";
import { Home } from "./pages/Home.tsx";
import { NotFound } from "./pages/NotFound.tsx";

/* Elements are created once, so moving between pages never re-renders the shell around them. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      ...pageProjects.map((p) => ({ path: `/${p.slug}`, element: <CasePage key={p.slug} slug={p.slug} /> })),
      { path: "*", element: <NotFound /> }
    ]
  }
];
