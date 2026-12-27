/* Scrolling, the header, and moving between sections. Runs outside React.
   Scrolling is native everywhere except two scenes, the opening and the projects:
   there, one gesture moves one step, so the page never rests halfway through one.
   Positions are measured once and cached, so scrolling never forces a layout, and each
   value is written only to the element that uses it, only when it has changed. */
import { mark } from "../lib/nav.ts";
import { clamp, easeInOut, isStill, opening as shared } from "./env.ts";

interface Zone {
  n: number;
  ms: number;
  cur: number;
  base: number;
  top: number;
  end: number;
  step: number;
}
interface Box {
  top: number;
  h: number;
}
export interface Scroll {
  sweep(id: string): void;
  jump(id: string): void;
  halt(): void;
  stop(): void;
}

const EASE = "cubic-bezier(.7,0,.2,1)";
export const PLANE = {
  right: "translate3d(110%,0,0) skewX(-30deg)",
  on: "translate3d(0,0,0) skewX(-30deg)",
  left: "translate3d(-110%,0,0) skewX(-30deg)",
  ease: EASE
};

let current: Scroll | null = null;
/* The page's scroll, for components that need to move it. */
export const scroll = () => current;

/* The page can be read before the app arrives. Starting up makes the opening taller and lets
   the router set the scroll, so remember the line being read, and return to it. */
let reading: { el: HTMLElement; top: number } | null = null;
export function holdPlace() {
  const load = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (scrollY < 9 || (load && load.type !== "navigate")) return;
  const asked = location.hash && document.getElementById(location.hash.slice(1));
  if (asked && Math.abs(asked.getBoundingClientRect().top) < 80) return;
  const el = [...document.querySelectorAll<HTMLElement>("main section, main article > header")].findLast(
    (x) => x.getBoundingClientRect().top <= 1
  );
  if (el) reading = { el, top: el.getBoundingClientRect().top };
}

/* On a slow connection the page stops waiting and shows itself without motion, so nobody
   stares at hidden text. When the app does arrive, motion comes back, and what was already
   on screen stays as it is. */
function arm() {
  clearTimeout((window as { __fallback?: number }).__fallback);
  const root = document.documentElement;
  if (!isStill() && !root.classList.contains("motion")) {
    const line = reading ? reading.el.getBoundingClientRect().top - reading.top : 0;
    for (const el of document.querySelectorAll("[data-split], [data-in]"))
      if (el.getBoundingClientRect().top - line < innerHeight) el.classList.add("in");
    root.classList.add("seen", "motion");
  }
  if (reading) scrollBy({ top: reading.el.getBoundingClientRect().top - reading.top, behavior: "instant" });
  reading = null;
}

export function startScroll(): Scroll {
  arm();
  const root = document.documentElement,
    still = isStill(),
    ends = new AbortController(),
    on = { signal: ends.signal },
    observers: (ResizeObserver | IntersectionObserver)[] = [];
  const one = <T extends HTMLElement>(s: string) => document.querySelector<T>(s),
    all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
  const bar = one("header.top")!,
    meter = one("#menuOpen .door"),
    menu = one<HTMLDialogElement>("#menu"),
    wipe = one(".wipe")!;
  const hero = one(".hero-pin"),
    after = one("#approach"),
    lines = all(".hero .ln"),
    belief = one(".belief"),
    work = one("[data-panels]"),
    pinned = one(".panels-pin");
  const plates = still ? [] : all(".panel"),
    steps = all(".steps button"),
    tones = all("[data-tone]").map((el) => ({ el, top: 0, h: 0 }));

  /* ---- reveal once */
  if (!still) {
    const reveal = new IntersectionObserver(
      (list) => {
        for (const x of list)
          if (x.isIntersecting || x.boundingClientRect.top < 0) {
            x.target.classList.add("in");
            reveal.unobserve(x.target);
          }
      },
      { rootMargin: "0px 0px -14% 0px" }
    );
    for (const el of all("[data-split], [data-in]")) if (!el.closest(".case-head")) reveal.observe(el);
    requestAnimationFrame(() => {
      for (const el of all(".case-head [data-split], .case-head [data-in]")) el.classList.add("in");
    });
    observers.push(reveal);
  }

  /* ---- measuring */
  const written = new WeakMap<Element, Record<string, number>>();
  const put = (el: HTMLElement, name: string, v: number) => {
    let w = written.get(el);
    if (!w) written.set(el, (w = {}));
    if (w[name] !== v) {
      w[name] = v;
      el.style.setProperty(name, String(v));
    }
  };
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top + scrollY), h: r.height };
  };
  const zone = (n: number, ms: number): Zone => ({ n, ms, cur: 0, base: 0, top: 0, end: 0, step: 1 });
  const opening = zone(2, 1250),
    projects = zone(plates.length, 700);
  let zones: Zone[] = [],
    heroH = 1,
    beliefBox: Box = { top: 0, h: 1 },
    max = 1;
  const measure = () => {
    if (hero) heroH = hero.parentElement!.offsetHeight;
    if (belief) beliefBox = box(belief);
    for (const t of tones) Object.assign(t, box(t.el));
    max = Math.max(1, root.scrollHeight - innerHeight);
    zones = [];
    if (!still && after && hero?.classList.contains("gl")) {
      opening.top = 0;
      opening.step = opening.end = box(after).top;
      zones.push(opening);
    }
    if (work && pinned && plates.length > 1) {
      const b = box(work);
      projects.top = b.top;
      projects.end = Math.floor(b.top + b.h - pinned.offsetHeight);
      projects.step = (projects.end - projects.top) / (projects.n - 1);
      zones.push(projects);
    }
  };
  const stopAt = (z: Zone, i: number) => Math.round(z.top + z.step * i);
  const nearest = (z: Zone, y: number) => clamp(Math.round((y - z.top) / z.step), 0, z.n - 1);
  /* a step is taken once the page has moved a fifth of the way from where it last rested */
  const place = (z: Zone, y: number) => {
    const r = (y - z.top) / z.step;
    z.cur = clamp(r > z.base + 0.2 ? Math.ceil(r - 0.2) : r < z.base - 0.2 ? Math.floor(r + 0.2) : z.base, 0, z.n - 1);
    if (r <= 0 || r >= z.n - 1 || Math.abs(r - z.cur) < 0.01) z.base = z.cur;
  };

  /* ---- drawing: one loop, asleep unless the page is moving */
  const glide = { on: false, dir: 1, zone: null as Zone | null, y: 0, at: -1e4, id: 0 };
  let y0 = scrollY,
    soft = scrollY,
    busy = false,
    speed = 0,
    front = -1,
    before = -1;
  const show = (i: number) => {
    if (i === front) return;
    before = front;
    front = i;
    plates.forEach((el, k) => {
      el.classList.toggle("is-next", k > i);
      el.classList.toggle("is-past", k < i);
      el.classList.toggle("is-now", k === i);
    });
    steps.forEach((b, k) => {
      if (k === i) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    pinned!.dataset.on = plates[i].dataset.t;
  };
  const round = (x: number) => Math.round(x * 2000) / 2000;
  const draw = () => {
    const y = scrollY;
    if (hero && !still) {
      const z = round(Math.min(clamp(soft / Math.max(1, heroH - innerHeight)), 0.7));
      if (shared.depth !== z) {
        shared.depth = z;
        hero.classList.toggle("gone", z > 0.32);
        hero.classList.toggle("done", z > 0.665);
      }
      put(hero, "--z", z);
      if (z < 0.32) for (const l of lines) put(l, "--v", Math.abs(speed) < 0.004 ? 0 : Math.round(speed * 200) / 200);
    }
    if (belief && !still)
      put(
        belief,
        "--p",
        round(
          clamp(
            (soft + innerHeight * 0.88 - beliefBox.top) /
              Math.max(1, Math.min(beliefBox.h, innerHeight * 0.9) + innerHeight * 0.08)
          )
        )
      );
    if (plates.length > 1) {
      if (!glide.on || glide.zone !== projects) place(projects, y);
      show(projects.cur);
      const near = y > projects.top - innerHeight && y < projects.end + innerHeight;
      plates.forEach((el, k) => {
        el.classList.toggle("on", near && (k === front || k === before));
        if (k === front && y > projects.top - innerHeight * 0.4) el.classList.add("drawn");
      });
    }
    if (zones.includes(opening) && (!glide.on || glide.zone !== opening)) place(opening, y);
    /* the header takes the colour of the ground it stands on */
    let tone = "";
    for (const t of tones)
      if (t.top <= y + 36 && t.top + t.h > y + 36)
        tone = (t.el === work && plates.length ? pinned!.dataset.on : t.el.dataset.tone) ?? "";
    if (zones.includes(opening) && y < opening.end - 36) tone = "field";
    if (tone && bar.dataset.on !== tone) bar.dataset.on = tone;
    if (meter) put(meter, "--sp", Math.round(clamp(y / max) * 50) / 50);
  };
  const tick = () => {
    if (ends.signal.aborted) return;
    let d = scrollY - soft;
    if (Math.abs(d) > innerHeight * 1.3) {
      soft = scrollY - Math.sign(d) * innerHeight * 0.4;
      d = scrollY - soft;
    } /* a long jump doesn't replay what it passed */
    soft += still || glide.on ? d : d * 0.18;
    if (Math.abs(scrollY - soft) < 0.4) soft = scrollY;
    speed += (clamp((d + 260) / 520) * 2 - 1 - speed) * 0.14;
    draw();
    if (soft !== scrollY || glide.on || Math.abs(speed) > 0.004) requestAnimationFrame(tick);
    else {
      speed = 0;
      busy = false;
    }
  };
  const wake = () => {
    if (!busy) {
      busy = true;
      requestAnimationFrame(tick);
    }
  };

  /* ---- header: clear at the top. Further down it leaves, and comes back on the way up as
     a solid bar, so text never shows through it. Inside a scene it stays away; bringing
     the mouse to the top edge calls it. */
  let climb = 0,
    called = false;
  const inside = (y: number) =>
    zones.some((z) => (y > z.top + 2 && y < z.end - 2) || (z === projects && y >= z.top - 2 && y <= z.end + 2));
  const header = (d: number) => {
    if (scrollY < 8) {
      climb = 0;
      bar.classList.remove("up", "solid");
      return;
    }
    climb = d < 0 ? Math.min(0, climb) + d : Math.max(0, climb) + d;
    if (called) return;
    if (glide.on || inside(scrollY) || climb > 6) bar.classList.add("up");
    else if (climb < -40) {
      bar.classList.add("solid");
      bar.classList.remove("up");
    }
  };
  addEventListener(
    "mousemove",
    (e) => {
      if (called ? e.clientY <= 96 : e.clientY >= 64) return;
      called = !called;
      if (scrollY < 8) return;
      if (called) {
        bar.classList.add("solid");
        bar.classList.remove("up");
      } else {
        climb = 0;
        bar.classList.add("up");
      }
    },
    { ...on, passive: true }
  );

  /* ---- steps */
  const halt = () => {
    if (glide.on) {
      glide.on = false;
      glide.at = -1e4;
    }
  };
  const slide = (z: Zone, i: number, ms = z.ms) => {
    const from = scrollY,
      to = stopAt(z, i),
      t0 = performance.now(),
      id = ++glide.id;
    z.cur = z.base = i;
    if (Math.abs(to - from) < 2) return wake();
    Object.assign(glide, { on: true, dir: to > from ? 1 : -1, zone: z, y: from });
    header(0);
    const go = (t: number) => {
      if (id !== glide.id || !glide.on || ends.signal.aborted) return;
      if (Math.abs(scrollY - glide.y) > 3) {
        halt();
        return rest();
      } /* someone moved the page: theirs wins */
      const k = clamp((t - t0) / ms);
      scrollTo(0, k === 1 ? to : from + (to - from) * easeInOut(k));
      glide.y = scrollY;
      if (k < 1) requestAnimationFrame(go);
      else {
        glide.on = false;
        glide.at = performance.now();
        wake();
      }
    };
    requestAnimationFrame(go);
    wake();
  };
  /* the stop a gesture leads to; -1 past the last one; null when the page should simply scroll */
  const aim = (dir: number): [Zone, number] | null => {
    const y = scrollY,
      edge = innerHeight * 0.3;
    for (const z of zones) {
      if (y < z.top - edge || y > z.end + edge) continue;
      if (y < z.top - 2) return dir > 0 ? [z, 0] : null;
      if (y > z.end + 2) return dir < 0 ? [z, z.n - 1] : null;
      const r = (y - z.top) / z.step,
        i = dir > 0 ? Math.floor(r + 0.02) + 1 : Math.ceil(r - 0.02) - 1;
      return [z, i >= 0 && i < z.n ? i : -1];
    }
    return null;
  };
  let wheelAt = 0,
    wheelBy = 0,
    low = 0;
  if (!still)
    addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || menu?.open) return;
        const by = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1),
          dir = e.deltaY > 0 ? 1 : -1,
          now = e.timeStamp,
          gap = now - wheelAt,
          since = now - glide.at;
        /* a trackpad keeps sending, weaker and weaker, after the fingers lift. A new push is a pause,
       a rise after that fading, or a mouse wheel, whose clicks are all the same size. */
        const fresh =
          gap > 300 || (gap > 120 && by >= 20) || by > low * 2.5 + 12 || (since > 250 && by >= 50 && by === wheelBy);
        low = fresh ? by : Math.min(low, by);
        wheelAt = now;
        wheelBy = by;
        if (!by) return;
        if (glide.on) {
          e.preventDefault();
          if (dir !== glide.dir && fresh) {
            halt();
            const back = aim(dir);
            if (back && back[1] >= 0) slide(...back);
          }
          return;
        }
        const next = aim(dir);
        if (!next) return;
        if (!fresh) {
          if (inside(scrollY) || since < 900) e.preventDefault();
          return;
        }
        if (next[1] >= 0) {
          e.preventDefault();
          slide(...next);
        }
      },
      { ...on, passive: false }
    );
  if (!still)
    addEventListener(
      "keydown",
      (e) => {
        if (
          e.defaultPrevented ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          menu?.open ||
          (e.target as Element).closest("input,button,textarea,select,pre")
        )
          return;
        const dir =
          { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === " " ? (e.shiftKey ? -1 : 1) : 0);
        if (!dir) {
          if (e.key === "Home" || e.key === "End") halt();
          return;
        }
        if (glide.on) return e.preventDefault();
        const next = aim(dir);
        if (next && next[1] >= 0) {
          e.preventDefault();
          slide(...next);
        }
      },
      on
    );

  /* touch, or anything else that scrolls: once it stops, finish the step it was on */
  let touching = false,
    idle = 0,
    way = 1;
  const settle = () => {
    if (still || touching || glide.on || menu?.open || ends.signal.aborted) return;
    const y = scrollY,
      edge = innerHeight * 0.3;
    for (const z of zones) {
      if (y > z.top + 1 && y < z.end - 1) {
        place(z, y);
        if (Math.abs(stopAt(z, z.cur) - y) > 1) slide(z, z.cur, Math.max(320, z.ms * 0.7));
      } else if (z === projects && y > z.top - edge && y < z.top && way > 0) slide(z, 0, 420);
      else if (z === projects && y < z.end + edge && y > z.end && way < 0) slide(z, z.n - 1, 420);
    }
  };
  const rest = () => {
    clearTimeout(idle);
    idle = window.setTimeout(settle, 130);
  };
  addEventListener(
    "touchstart",
    () => {
      touching = true;
      halt();
    },
    { ...on, passive: true }
  );
  for (const n of ["touchend", "touchcancel"])
    addEventListener(
      n,
      () => {
        touching = false;
        rest();
      },
      { ...on, passive: true }
    );
  addEventListener(
    "scroll",
    () => {
      const d = scrollY - y0;
      y0 = scrollY;
      if (d) way = d;
      header(d);
      wake();
      rest();
    },
    { ...on, passive: true }
  );

  let width = innerWidth;
  const again = () => {
    const wide = innerWidth !== width,
      held = zones.includes(projects) && scrollY >= projects.top - 2 && scrollY <= projects.end + 2;
    width = innerWidth;
    measure();
    if (wide && held && !glide.on) {
      scrollTo(0, stopAt(projects, projects.cur));
      soft = scrollY;
    }
    wake();
  };
  const sized = new ResizeObserver(again);
  sized.observe(document.body);
  observers.push(sized);
  addEventListener("resize", again, on);
  steps.forEach((b, i) => b.addEventListener("click", () => slide(projects, i), on));
  work?.addEventListener(
    "focusin",
    (e) => {
      if (still || !(e.target as Element).matches(":focus-visible")) return;
      const i = plates.findIndex((x) => x.contains(e.target as Node));
      if (i >= 0 && (i !== projects.cur || !inside(scrollY))) slide(projects, i);
    },
    on
  );

  /* ---- moving to a section */
  const land = () => {
    soft = y0 = scrollY;
    speed = 0;
    climb = 0;
    for (const z of zones) z.cur = z.base = nearest(z, scrollY);
    bar.classList.toggle("up", scrollY > 8);
    bar.classList.toggle("solid", scrollY > 8);
    draw();
  };
  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    halt();
    measure();
    mark(id);
    scrollTo(0, id === "main" ? 0 : box(el).top);
    land();
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  };
  /* Back and Forward: the router restores the place, and this catches up with it */
  addEventListener(
    "popstate",
    () => {
      halt();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!ends.signal.aborted) land();
        })
      );
    },
    on
  );
  /* a blade crosses the screen and the page changes behind it, so nothing in between flashes past */
  let wiping = false;
  const sweep = (id: string) => {
    if (still) {
      jump(id);
      document.getElementById(id)?.focus({ preventScroll: true });
      return;
    }
    if (wiping) return;
    wiping = true;
    wipe.hidden = false;
    wipe.animate({ transform: [PLANE.left, PLANE.on] }, { duration: 420, easing: EASE, fill: "both" }).onfinish =
      () => {
        jump(id);
        document.getElementById(id)?.focus({ preventScroll: true });
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            wipe.animate(
              { transform: [PLANE.on, PLANE.right] },
              { duration: 520, easing: EASE, fill: "both" }
            ).onfinish = () => {
              wipe.hidden = true;
              for (const a of wipe.getAnimations()) a.cancel();
              wiping = false;
            };
          })
        );
      };
  };

  measure();
  shared.depth = 0;
  land();
  /* the router, or the browser, may still be putting the page where it belongs */
  requestAnimationFrame(() => {
    if (!ends.signal.aborted) {
      measure();
      land();
    }
  });

  const api: Scroll = {
    sweep,
    jump,
    halt,
    stop() {
      ends.abort();
      clearTimeout(idle);
      for (const o of observers) o.disconnect();
      wipe.hidden = true;
      if (current === api) current = null;
    }
  };
  current = api;
  return api;
}
