import content from "../content.ts";
import { caseDescriptions } from "../pages/descriptions.ts";
import type { Project } from "./types.ts";

const { site, profile: P, projects, stack } = content;
const unique = <T>(a: T[]) => [...new Set(a)];
export const pageProjects = projects.filter((p) => p.page || p.case);

export interface Head {
  title: string;
  description: string;
  url: string;
  image: string;
  index: boolean;
  project?: Project;
}

/* Every address the site publishes, and what a search engine should know about it. */
export function headFor(path: string): Head {
  if (path === "/")
    return { title: site.title, description: site.description, url: site.url, image: "og.jpg", index: true };
  const project = pageProjects.find((p) => `/${p.slug}` === path);
  if (!project)
    return {
      title: `Page not found — ${P.name}`,
      description: "This address doesn’t exist.",
      url: site.url,
      image: "og.jpg",
      index: false
    };
  return {
    title: `${project.seoTitle ?? project.title} — ${P.name}`,
    description: caseDescriptions[project.slug] ?? project.summary,
    url: site.url + project.slug,
    image: project.image ?? "og.jpg",
    index: true,
    project
  };
}
export const publicPaths = ["/", ...pageProjects.map((p) => `/${p.slug}`)];

function graph(h: Head) {
  const person = { "@id": `${site.url}#person` },
    website = { "@id": `${site.url}#site` };
  const base = {
    "@id": `${h.url}#page`,
    url: h.url,
    name: h.title,
    description: h.description,
    inLanguage: "en",
    isPartOf: website,
    dateModified: site.updated
  };
  const [first, ...rest] = P.name.split(" ");
  const nodes: object[] = [
    {
  "@type": "WebSite",
  ...website,
  url: site.url,
  name: P.name,
  alternateName: [...P.alsoKnownAs, new URL(site.url).hostname],
  inLanguage: "en",
  publisher: person
},
    {
      "@type": "Person",
      ...person,
      name: P.name,
      givenName: first,
      familyName: rest.join(" "),
      alternateName: P.alsoKnownAs,
      jobTitle: P.role,
      url: site.url,
      email: `mailto:${P.email}`,
      image: `${site.url}img/avatar.png`,
      sameAs: [P.github, P.linkedin].filter(Boolean),
      knowsAbout: unique([...P.focus, ...stack.proven.map((s) => s.name)]),
      ...(P.location ? { homeLocation: { "@type": "Place", name: P.location } } : {})
    }
  ];
  if (h.project) {
    const p = h.project;
    nodes.push(
      {
        "@type": "TechArticle",
        ...base,
        headline: p.seoTitle ?? p.title,
        image: `${site.url}img/${h.image}`,
        author: person,
        publisher: person,
        mainEntityOfPage: h.url,
        about: p.topics ?? p.stack,
        keywords: unique([...(p.stack ?? []), ...(p.topics ?? [])]).join(", ")
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          [P.name, site.url],
          ["Work", `${site.url}#work`],
          [p.title, h.url]
        ].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item }))
      }
    );
  } else {
    nodes.push({
      "@type": "ProfilePage",
      ...base,
      mainEntity: person,
      hasPart: pageProjects.map((p) => ({
        "@type": "TechArticle",
        headline: p.seoTitle ?? p.title,
        url: site.url + p.slug
      }))
    });
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function headHtml(path: string) {
  const h = headFor(path),
    meta = (k: "name" | "property", n: string, c: string) => `<meta ${k}="${n}" content="${esc(c)}">`;
  return [
    `<title>${esc(h.title)}</title>`,
    meta("name", "description", h.description),
    ...(h.index
      ? [
          `<link rel="canonical" href="${h.url}">`,
          meta("name", "robots", "index, follow, max-image-preview:large, max-snippet:-1"),
          ...(path === "/" && site.googleVerification
            ? [meta("name", "google-site-verification", site.googleVerification)]
            : [])
        ]
      : [meta("name", "robots", "noindex")]),
    meta("name", "author", P.name),
    meta("property", "og:type", h.project ? "article" : "website"),
    meta("property", "og:locale", "en_US"),
    meta("property", "og:site_name", P.name),
    meta("property", "og:title", h.title),
    meta("property", "og:description", h.description),
    meta("property", "og:url", h.url),
    meta("property", "og:image", `${site.url}img/${h.image}`),
    meta("property", "og:image:type", "image/jpeg"),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:image:alt", h.title),
    meta("name", "twitter:card", "summary_large_image"),
    ...[P.github, P.linkedin].filter(Boolean).map((u) => `<link rel="me" href="${u}">`),
    ...(h.index
      ? [`<script type="application/ld+json">${JSON.stringify(graph(h)).replace(/</g, "\\u003c")}</script>`]
      : [])
  ].join("\n");
}

/* Moving between pages inside the app: keep the tab title and address data true. */
export function applyHead(path: string) {
  const h = headFor(path);
  document.title = h.title;
  document.querySelector('meta[name="description"]')?.setAttribute("content", h.description);
  document.querySelector('link[rel="canonical"]')?.setAttribute("href", h.url);
}

export function sitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${publicPaths
    .map((p) => {
      const h = headFor(p);
      return `  <url><loc>${h.url}</loc><lastmod>${site.updated}</lastmod><image:image><image:loc>${site.url}img/${h.image}</image:loc></image:image></url>`;
    })
    .join("\n")}\n</urlset>\n`;
}
export const robots = () => `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`;
