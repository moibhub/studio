import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { connect, forgetPlace } from "./lib/nav.ts";
import { holdPlace } from "./motion/scroll.ts";
import { routes } from "./routes.tsx";
import "./styles/axis.css";
import "./styles/site.css";
import "./styles/stock.css";

/* Older links ended in .html. Keep them working, at the clean address. */
const tidy = location.pathname.replace(/(\/)index\.html$|\.html$/, "$1");
if (tidy !== location.pathname) history.replaceState(history.state, "", tidy + location.search + location.hash);

forgetPlace();
holdPlace();
const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
connect(router);
const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);

if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
