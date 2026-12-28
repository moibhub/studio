export interface CaseText {
  problem?: string;
  approach?: string;
  highlights?: string[];
  outcome?: string;
}

export interface Project {
  slug: string;
  title: string;
  summary: string;
  year?: string;
  status?: string;
  role?: string;
  stack?: string[];
  links?: { live?: string; repo?: string };
  /* the ground the project stands on when it fills the screen; left out, the three take turns */
  tone?: "field" | "dark" | "paper";
  /* the words on its door, "Open it" when left out */
  open?: string;
  /* the opening line of its page, and its buttons, when they differ from the summary and links */
  lead?: string;
  buttons?: { label: string; to: string }[];
  seoTitle?: string;
  image?: string;
  topics?: string[];
  page?: "custom";
  case?: CaseText;
}

export interface Content {
  site: { url: string; title: string; description: string; updated: string; googleVerification: string };
  profile: {
    name: string;
    alsoKnownAs: string[];
    role: string;
    headline: string[];
    statement: string;
    focus: string[];
    email: string;
    github: string;
    linkedin: string;
    resume: string;
    location: string;
  };
  projects: Project[];
  services: { name: string; text: string; gives: string[]; proof: string; href: string }[];
  stack: { proven: { name: string; use: string; proof: string; href: string }[]; also: string[] };
  learning: {
    now: { topic: string; why: string }[];
    log: { date: string; topic: string; note: string; link?: string }[];
  };
}
