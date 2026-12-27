/* The shelf. Every press is a request to the API, and the shelf shows the answer. Two
   engines can give it: the quick one in api.ts, or the real Django project in a worker.
   Both hear every request, so switching changes nothing. */
import { asset } from "../lib/asset.ts";
import { createStore } from "../lib/store.ts";
import { isStill } from "../motion/env.ts";
import { createApi, essence, LOW, START, type Answer, type Body, type Change, type Item, type List } from "./api.ts";
import type { FromWorker, ToWorker } from "./django.worker.ts";

declare const __ENGINE_BYTES__: number;

export const CAP = 40; /* slats drawn for one product; the rest is written as +12 */
const ME = "your-shop";
const OTHER = "other-shop";
const LIGHT =
  "Now a light copy of its rules answers. Switch on to start the Django project itself, inside your browser. About 8 MB, once.";

export interface Row extends Pick<Item, "id" | "name" | "category" | "price" | "quantity"> {
  was: number; /* the count before, so only the difference moves */
  most: number; /* the most slats it has had */
  born: boolean;
  denied: boolean;
}
export interface Line {
  id: number;
  word: string;
  from: number;
  to: number;
  at: string;
}
export interface Shop {
  rows: Row[];
  show: "all" | "low";
  form: boolean;
  said: { id: number; word: string; text: string };
  code: string;
  history: Record<number, Line[] | undefined>;
  real: "off" | "loading" | "on";
  note: string;
}
type Known = Pick<Item, "id" | "name" | "category" | "price" | "quantity">;
const row = (o: Known, born = false): Row => ({
  id: o.id,
  name: o.name,
  category: o.category,
  price: o.price,
  quantity: o.quantity,
  was: born ? 0 : o.quantity,
  most: o.quantity,
  born,
  denied: false
});
const OPEN = { word: "Open", text: "Two products are running low. Press Sell or Add on any of them." };
export const isLow = (r: Row) => r.quantity < LOW;

/* What the page shows before any script runs: the shop as it opens. */
export const initialShop: Shop = {
  rows: START.map((o, i) => row({ ...o, id: i + 1 })),
  show: "all",
  form: false,
  said: { id: 0, ...OPEN },
  code: `GET /api/items/?ordering=name\n\n200  ${START.length} products`,
  history: {},
  real: "off",
  note: LIGHT
};

interface Django {
  worker: Worker;
  keys: Record<string, string>;
  wait: Map<number, (a: Answer) => void>;
  asked: number;
  stopped: boolean;
}
type Request = [method: string, url: string, who: string, body?: Body];
const hour = (t: string) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const WORDS = { restock: "Restocked", sale: "Sold", adjustment: "Edited" };
export const rowId = (id: number) => `product-${id}`;
const focus = (find: () => HTMLElement | null | undefined, then?: (el: HTMLElement) => void) =>
  requestAnimationFrame(() => {
    const el = find();
    el?.focus({ preventScroll: true });
    if (el) then?.(el);
  });

export function createShop() {
  const store = createStore(initialShop);
  const { get, set } = store;
  let quick = createApi();
  let keys: Record<string, string> = {};
  let journal: Request[] = [];
  let django: Django | null = null;
  let starting: Django | null = null;
  let line: Promise<unknown> = Promise.resolve();
  let list: HTMLElement | null = null;
  let bar: HTMLElement | null = null;
  let said = 0;

  /* ---------- the two engines */
  const viaQuick = ([method, url, who, body]: Request) => {
    const a = quick(method, url, keys[who], body);
    if (url === "/api/login/" && a.status === 200) keys[String(body!.username)] = (a.data as { token: string }).token;
    return a;
  };
  const viaDjango = (d: Django, [method, url, who, body]: Request) =>
    new Promise<Answer>((done) => {
      const id = ++d.asked;
      d.wait.set(id, (a) => {
        if (url === "/api/login/" && a.status === 200)
          d.keys[String(body!.username)] = (a.data as { token: string }).token;
        done(a);
      });
      d.worker.postMessage({ id, method, url, token: d.keys[who] ?? "", body } satisfies ToWorker);
    });
  async function send<T = unknown>(...request: Request): Promise<Answer<T>> {
    journal.push(request);
    const a = viaQuick(request);
    if (!django) return a as Answer<T>;
    const b = await viaDjango(django, request);
    if (essence(a) !== essence(b)) console.warn("The two engines disagree:", request, a, b);
    return b as Answer<T>;
  }
  /* one at a time, in the order they were pressed */
  const queue = (job: () => Promise<unknown> | void) => {
    line = line.then(job).catch(console.error);
  };

  /* ---------- what the page says */
  const say = (word: string, text: string) => set({ said: { id: ++said, word, text } });
  const show = (method: string, url: string, body: Body | null, a: Answer, short?: string) =>
    set({
      code: `${method} ${url}${body ? `\n${JSON.stringify(body)}` : ""}\n\n${a.status}  ${short ?? (a.data ? JSON.stringify(a.data).replace(/([:,])"/g, '$1 "') : "Deleted")}`
    });
  const brief = (o: Item) => `${o.name}\nquantity: ${o.quantity}\nlast_updated: ${o.last_updated.slice(0, 19)}Z`;
  const find = (id: number) => get().rows.find((r) => r.id === id);
  const edit = (id: number, next: Partial<Row>) =>
    set({ rows: get().rows.map((r) => (r.id === id ? { ...r, ...next } : r)) });

  /* every row uses the same slat, sized so the fullest one fits: length is quantity */
  const fit = () => {
    const room = Math.max(0, ...[...(list?.querySelectorAll(".sl") ?? [])].map((s) => s.clientWidth));
    const most = Math.max(1, ...get().rows.map((r) => Math.min(r.quantity, CAP)));
    if (list && room) list.style.setProperty("--s", `${Math.max(3, Math.min(11, (room - 54) / most)).toFixed(2)}px`);
  };

  /* ---------- the shop's own accounts and stock, without touching what is on screen */
  async function furnish() {
    quick = createApi();
    keys = {};
    journal = [];
    for (const who of [ME, OTHER]) {
      await send("POST", "/api/register/", "", {
        username: who,
        email: `${who}@example.com`,
        password: "for-this-visit"
      });
      await send("POST", "/api/login/", "", { username: who, password: "for-this-visit" });
    }
    for (const o of START) await send("POST", "/api/items/", ME, o);
    await send("GET", "/api/items/?ordering=name", ME);
  }

  async function record(id: number, tell: boolean) {
    const r = find(id);
    if (!r) return;
    const url = `/api/changes/?item=${id}`;
    const a = await send<List<Change>>("GET", url, ME);
    const { results, next, count } = a.data;
    const first = next ? null : results.at(-1);
    set({
      history: {
        ...get().history,
        [id]: results.slice(0, 5).map((c) => ({
          id: c.id,
          word: c === first && c.old_quantity === 0 && c.new_quantity > 0 ? "Added" : WORDS[c.change_type],
          from: c.old_quantity,
          to: c.new_quantity,
          at: hour(c.change_date)
        }))
      }
    });
    if (!tell) return;
    show("GET", url, null, a, plural(count, "change"));
    say("On record", `${r.name} has changed ${count === 1 ? "once" : `${count} times`}. The latest is on top.`);
  }

  /* ---------- the real backend */
  const quit = (note: string, d = starting ?? django) => {
    if (d) {
      d.stopped = true;
      d.worker.terminate();
    }
    starting = django = null;
    set({ real: "off", note });
  };
  const load = (k: number) => {
    bar?.style.setProperty("--k", String(k));
    bar?.setAttribute("aria-valuenow", String(Math.round(k * 100)));
  };
  function wakeDjango() {
    let worker: Worker;
    const fail = (why: unknown) => {
      console.warn("The backend did not start:", why);
      if (!d.stopped) quit("It couldn’t start here. The light copy keeps answering, with the same rules.", d);
    };
    try {
      worker = new Worker(new URL("./django.worker.ts", import.meta.url), { type: "module" });
    } catch (e) {
      console.warn(e);
      set({ note: "This browser can’t start it. The light copy keeps answering, with the same rules." });
      return;
    }
    const d: Django = { worker, keys: {}, wait: new Map(), asked: 0, stopped: false };
    starting = d;
    set({ real: "loading", note: "Fetching Python and Django. The shelf keeps working meanwhile." });
    worker.onerror = (e) => fail(e.message || "worker");
    worker.onmessage = ({ data: m }: MessageEvent<FromWorker>) => {
      if (m.kind === "answer") {
        d.wait.get(m.id)?.(m);
        d.wait.delete(m.id);
      } else if (m.kind === "failed") fail(m.why);
      else if (m.kind === "progress") load(m.value * 0.8);
      else if (m.kind === "step") {
        load(m.name === "python" ? 0.86 : 0.94);
        set({ note: m.name === "python" ? "Starting Python." : "Starting Django and creating the database." });
      } else
        queue(async () => {
          if (d.stopped) return;
          /* it hears everything done so far, on a second light copy beside it, and has to give the same answers */
          const kept = { quick, keys },
            all = [...journal];
          let same = 0;
          quick = createApi();
          keys = {};
          try {
            for (const request of all) if (essence(viaQuick(request)) === essence(await viaDjango(d, request))) same++;
          } finally {
            ({ quick, keys } = kept);
          }
          if (d.stopped) return;
          django = d;
          starting = null;
          set({
            real: "on",
            note: `Django ${m.django} is running in this tab, on Python ${m.python}. It replayed your ${all.length} requests and gave the same answer to ${same === all.length ? "every one" : `${same} of them`}.`
          });
          say("Running", "The real project answers from here on. Sell something and it goes through Django.");
        });
    };
    worker.postMessage({
      start: { base: new URL(asset("engine/"), document.baseURI).href, size: __ENGINE_BYTES__ }
    } satisfies ToWorker);
  }

  return {
    store,
    /* the shop runs while its page is open */
    start(shelf: HTMLElement) {
      list = shelf;
      const sized = new ResizeObserver(fit);
      sized.observe(shelf);
      const off = store.subscribe(() => requestAnimationFrame(fit));
      fit();
      if (!journal.length) queue(furnish);
      return () => {
        sized.disconnect();
        off();
        list = null;
        if (starting || django) quit(LIGHT);
      };
    },
    watchProgress(el: HTMLElement) {
      bar = el;
      return () => {
        bar = null;
      };
    },
    change: (id: number, by: number) =>
      queue(async () => {
        const r = find(id);
        if (!r) return;
        const url = `/api/items/${id}/`,
          body = { quantity: r.quantity + by },
          a = await send<Item>("PATCH", url, ME, body);
        if (a.status !== 200) {
          show("PATCH", url, body, a);
          edit(id, { denied: true });
          if (!isStill())
            document
              .getElementById(rowId(id))
              ?.animate(
                { transform: ["none", "translate(6px, -10px)", "translate(-3px, 5px)", "none"] },
                { duration: 500, easing: "cubic-bezier(.16, 1, .3, 1)" }
              );
          return say("Refused", `There is no ${r.name} left to sell. The system won’t let the count go below zero.`);
        }
        const q = a.data.quantity;
        show("PATCH", url, body, a, brief(a.data));
        edit(id, { quantity: q, was: r.quantity, most: Math.max(r.most, q), denied: false });
        if (by > 0) say("Restocked", `${r.name}: ${r.quantity}, now ${q}. The change is on its record.`);
        else
          say(
            "Sold",
            `${r.name}: ${q === 0 ? "that was the last one. Try to sell one more." : `${q} left.${q === LOW - 1 ? " It just joined the running low list." : ""}`}`
          );
        if (get().history[id]) await record(id, false);
      }),
    toggleHistory(id: number) {
      if (get().history[id]) set({ history: { ...get().history, [id]: undefined } });
      else queue(() => record(id, true));
    },
    remove: (id: number) =>
      queue(async () => {
        const { rows, history } = get(),
          i = rows.findIndex((r) => r.id === id);
        if (i < 0) return;
        const url = `/api/items/${id}/`,
          a = await send("DELETE", url, ME),
          near = rows[i + 1] ?? rows[i - 1];
        show("DELETE", url, null, a);
        set({ rows: rows.filter((r) => r.id !== id), history: { ...history, [id]: undefined } });
        say("Removed", `${rows[i].name} is off the shelf.`);
        focus(() =>
          near ? document.getElementById(rowId(near.id))?.querySelector("button") : document.getElementById("addOpen")
        );
      }),
    show: (which: Shop["show"]) => {
      set({ show: which });
      queue(async () => {
        const low = which === "low",
          url = low ? "/api/inventory-levels/?low_stock=true&ordering=name" : "/api/items/?ordering=name",
          a = await send<List<Item>>("GET", url, ME);
        show("GET", url, null, a, plural(a.data.count, "product"));
        if (!low) say("Open", "The whole shelf, by name.");
        else if (a.data.count) say("Order soon", `Everything here has fewer than ${LOW} left.`);
        else say("All good", `Nothing has fewer than ${LOW} left.`);
      });
    },
    form(open: boolean) {
      set({ form: open });
      focus(() => document.getElementById(open ? "pName" : "addOpen"));
    },
    add: (body: Body, done: () => void) =>
      queue(async () => {
        const a = await send<Item>("POST", "/api/items/", ME, body);
        if (a.status !== 201) {
          show("POST", "/api/items/", body, a);
          return say(
            "Refused",
            Object.values(a.data as unknown as Record<string, string[]>)
              .flat()
              .join(" ")
          );
        }
        show("POST", "/api/items/", body, a, brief(a.data));
        done();
        set({ form: false, show: "all", rows: [...get().rows, row(a.data, true)] });
        say("On the shelf", `${a.data.name}, ${a.data.quantity} of them.`);
        focus(
          () => document.getElementById(rowId(a.data.id))?.querySelector("button"),
          (el) => el.scrollIntoView({ block: "nearest" })
        );
      }),
    askOther: () =>
      queue(async () => {
        const r = get().rows[0];
        if (!r) return say("Empty", "There is nothing on the shelf to look for.");
        const url = `/api/items/${r.id}/`,
          a = await send("GET", url, OTHER);
        show("GET", url, null, a);
        say("Not found", `Another shop asked for your ${r.name}. As far as it can tell, no such product exists.`);
      }),
    toggleReal() {
      if (starting) quit(LIGHT);
      else if (django)
        queue(() => {
          quit(LIGHT);
          say("Switched", "The light copy answers again, and the shelf is as you left it.");
        });
      else wakeDjango();
    },
    reset() {
      if (starting) quit(LIGHT);
      queue(async () => {
        if (django) quit(LIGHT);
        await furnish();
        set({
          ...initialShop,
          rows: initialShop.rows.map((r) => ({ ...r, born: true })),
          said: { id: ++said, ...OPEN }
        });
      });
    }
  };
}
export type ShopControls = ReturnType<typeof createShop>;
