/* =============================================================================
   CONTENT: the only file you edit day to day.
   Change it, push, and GitHub builds and publishes the site for you.
   To see it on your own computer first: npm run dev
   ============================================================================= */
import type { Content } from "./lib/types.ts";

const content: Content = {
  site: {
    url: "https://moibhub.github.io/studio/", // your public address, with the last slash
    title: "Modther Abdalhag",
    description:
      "Modther Abdalhag is a software developer working with Go, PostgreSQL and React. Case studies that show how each system holds together, with a live demo you can try.",
    updated: "2026-12-27", // change it when you change the site; search engines read it
    googleVerification: "" // the code Search Console gives you, only the part inside content="…"
  },

  profile: {
    name: "Modther Abdalhag",
    alsoKnownAs: ["moibhub"], // other spellings people may search, such as your name in Arabic
    role: "Software Developer",
    headline: ["Everything I build", "leans forward."],
    statement:
      "The angle in my logo is the angle I’m climbing at: a software developer aiming at the engineering teams whose code the world runs on.",
    focus: ["Go", "PostgreSQL", "React"],
    email: "modtherabdalhag@gmail.com",
    github: "https://github.com/moibhub",
    linkedin: "https://www.linkedin.com/in/moibhub/",
    resume: "https://drive.google.com/file/d/1QlCkNDIhbavgdXk18jDW9_OnVYAkMIdU/view?usp=sharing",
    location: "" // "City, Country". Empty hides it.
  },

  /* ---------------------------------------------------------------- PROJECTS
     Newest or strongest first. Only `title` and `summary` are required.
       page: "custom"   the page is a component, registered in src/pages/CasePage.tsx
       case: { problem, approach, highlights: [], outcome }
                        a page is generated for you from these texts
       neither          the project is listed without a page
     ------------------------------------------------------------------------ */
  projects: [
    {
      slug: "inventory",
      title: "Inventory",
      summary:
        "Stock control for a shop: what’s on the shelf, what’s running out, and what changed when. Try it here, with nothing to install.",
      lead: "Know what’s on the shelf, what’s running out, and what changed when. A stock system for a shop, and you can try it on this page.",
      buttons: [
        { label: "Try it now", to: "#try" },
        { label: "Ask for one like it", to: "#contact" }
      ],
      tone: "paper",
      open: "Try it",
      year: "2025",
      status: "Version 1",
      role: "Design and build",
      stack: ["Python", "Django", "JavaScript"],
      seoTitle: "Inventory: stock control for a shop, live in your browser",
      image: "og-inventory.jpg",
      topics: ["Inventory management", "Django REST Framework", "REST API", "WebAssembly", "Small business software"],
      page: "custom"
    },
    {
      slug: "interior-design",
      title: "interiorDesign",
      summary:
        "Try putting one door on top of another. interiorDesign refuses, because the rule lives in the database, not just on the screen.",
      tone: "field",
      year: "2026",
      status: "In progress",
      role: "Design and build",
      stack: ["Go", "PostgreSQL", "React"],
      seoTitle: "interiorDesign: floor-plan rules inside PostgreSQL",
      image: "og-interior-design.jpg",
      topics: ["PostgreSQL", "Exclusion constraints", "Partial unique indexes", "Database design", "Go"],
      page: "custom"
    },
    /* {
      slug: "JAVA",
      title: "Axis",
      summary: "A motion system built on one 60° angle. Everything moves along it, and every move answers you.",
      tone: "dark",
      year: "2026",
      status: "Live",
      role: "Design and build",
      stack: ["JavaScript", "CSS", "SVG"],
      links: { live: "https://moibhub.github.io/linktree/", repo: "https://github.com/moibhub/linktree" },
      seoTitle: "Axis: a CSS and WebGL motion system on one angle",
      image: "og-axis.jpg",
      topics: ["Web animation", "CSS", "JAVA", "View transitions", "Accessibility"],
      page: "custom"
    }, */
    {
      slug: "ashrae-sust",
      title: "ASHRAE SUST branch",
      summary:
        "The website of the ASHRAE student branch at Sudan University. Its forms run on GitHub, so it costs the branch nothing to keep online.",
      tone: "paper",
      year: "2026",
      status: "In progress",
      stack: ["JavaScript", "GitHub"]
    }
  ],

  /* ------------------------------------------------------------------- STACK
     Every row points at something a reader can check. No proof, no row:
     put the name in `also` until there is one.
     ------------------------------------------------------------------------ */
  stack: {
    proven: [
      {
        name: "PostgreSQL",
        use: "Schema design, constraints and reversible migrations",
        proof: "interiorDesign, the decisions",
        href: "/interior-design#decisions"
      },
      { name: "Go", use: "The backend of interiorDesign", proof: "interiorDesign", href: "/interior-design" },
      {
        name: "React",
        use: "This site, in TypeScript, and the front end of interiorDesign",
        proof: "The source of this site",
        href: "https://github.com/moibhub/portfolio"
      },
      {
        name: "Django",
        use: "A Python API with accounts, permissions and a record of every change",
        proof: "Inventory, what a shop gets",
        href: "/inventory#gets"
      }
      /* {
        name: "JavaScript",
        use: "The Axis runtime and everything that moves here, with no animation library",
        proof: "Axis, the five moves",
        href: "/axis#moves"
      }, */
      /* {
        name: "CSS and SVG",
        use: "One angle carried through layout, type and motion",
        proof: "Axis, the geometry",
        href: "/axis#geometry"
      } */
    ],
    also: ["C++", "Java", "TypeScript", "SQL", "Node.js", "Express", "Git", "Linux"]
  },

  /* ---------------------------------------------------------------- LEARNING
     now   what you study at the moment (one or two)
     log   newest first. date: "2026-11" or "2026-11-25". link is optional.
     ------------------------------------------------------------------------ */
  learning: {
    now: [
      {
        topic: "Backend engineering, from first principles",
        why: "Learning to think in systems, make deliberate engineering decisions, and build software with a deeper understanding of what happens beneath the surface."
      }
    ],
    log: [
      {
        date: "2026-12",
        topic: "Building backend systems with Go",
        note: "Exploring database design, PostgreSQL, migrations, data access, authentication, and the foundations of reliable backend systems.",
        link: "/interior-design"
      },
      {
        date: "2026-07",
        topic: "Closures and the lexical environment",
        note: "Understanding execution context, scope, and why inner functions retain access to the environment in which they were created."
      },
      {
        date: "2026-07",
        topic: "JavaScript fundamentals, completed",
        note: "Built a foundation in scope, functions, objects, and JSON through small, focused programs."
      }
    ]
  }
};

export default content;
