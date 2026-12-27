/* The Inventory Management API's answers, as one small function. The page starts with
   this, so the demo works at once. The switch on the page replaces it with the real
   Django project, and tests/stock.test.ts checks that both give the same answers. */
export const LOW = 5;
const PAGE = 10;
const HOST = "http://inventory.local";
const FIELDS = ["name", "description", "quantity", "price", "category"] as const;

export interface Item {
  id: number;
  name: string;
  description: string;
  quantity: number;
  price: string;
  category: string;
  date_added: string;
  last_updated: string;
  owner: string;
}
export interface Change {
  id: number;
  item: number;
  changed_by: string;
  old_quantity: number;
  new_quantity: number;
  change_type: "restock" | "sale" | "adjustment";
  change_date: string;
}
export interface List<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
export type Body = Record<string, unknown>;
export interface Answer<T = unknown> {
  status: number;
  data: T;
}
export type Ask = (method: string, url: string, token?: string, body?: Body) => Answer;

/* a made-up corner shop */
export const START = [
  { name: "Batteries AA", quantity: 31, price: "1.20", category: "Electronics" },
  { name: "Cooking oil 1.5 L", quantity: 4, price: "4.75", category: "Food" },
  { name: "Notebook A5", quantity: 14, price: "2.10", category: "Stationery" },
  { name: "Phone charger", quantity: 2, price: "9.00", category: "Electronics" },
  { name: "Rice 5 kg", quantity: 18, price: "8.50", category: "Food" },
  { name: "Tea 500 g", quantity: 23, price: "3.40", category: "Food" }
];

type Stored = Item & { touched: number };
type Values = Partial<Pick<Item, (typeof FIELDS)[number]>>;

/* The serializer's rules, with its own words. */
function check(body: Body, partial: boolean): { errors: Record<string, string[]> | null; values: Values } {
  const errors: Record<string, string[]> = {};
  const values: Values = {};
  const refuse = (field: string, why: string) => {
    (errors[field] ??= []).push(why);
  };
  for (const field of FIELDS) {
    const given = body[field];
    if (given === undefined) {
      if (!partial && (field === "name" || field === "price")) refuse(field, "This field is required.");
      continue;
    }
    if (given === null) {
      refuse(field, "This field may not be null.");
      continue;
    }
    const text = String(given).trim();
    if (field === "quantity") {
      if (!/^-?\d+$/.test(text)) refuse(field, "A valid integer is required.");
      else if (Number(text) < 0) refuse(field, "Quantity cannot be negative.");
      else values.quantity = Number(text);
    } else if (field === "price") {
      if (!/^-?\d*\.?\d+$/.test(text)) refuse(field, "A valid number is required.");
      else if ((text.split(".")[1] ?? "").length > 2)
        refuse(field, "Ensure that there are no more than 2 decimal places.");
      else if (text.replace(/^-?0*/, "").split(".")[0].length > 8)
        refuse(field, "Ensure that there are no more than 8 digits before the decimal point.");
      else if (Number(text) < 0) refuse(field, "Price cannot be negative.");
      else values.price = Number(text).toFixed(2);
    } else {
      const max = { name: 255, category: 120, description: Infinity }[field];
      if (field === "name" && !text) refuse(field, "This field may not be blank.");
      else if (text.length > max) refuse(field, `Ensure this field has no more than ${max} characters.`);
      else values[field] = text;
    }
  }
  return { errors: Object.keys(errors).length ? errors : null, values };
}

function pages<T>(list: T[], path: string, query: URLSearchParams): Answer {
  const last = Math.max(1, Math.ceil(list.length / PAGE));
  const page = Number(query.get("page") || 1);
  if (!(page >= 1 && page <= last)) return { status: 404, data: { detail: "Invalid page." } };
  const link = (n: number) => {
    const next = new URLSearchParams(query);
    if (n === 1) next.delete("page");
    else next.set("page", String(n));
    const text = next.toString();
    return HOST + path + (text ? `?${text}` : "");
  };
  return {
    status: 200,
    data: {
      count: list.length,
      next: page < last ? link(page + 1) : null,
      previous: page > 1 ? link(page - 1) : null,
      results: list.slice((page - 1) * PAGE, page * PAGE)
    }
  };
}

/* The stock levels view sorts by price, quantity and time only; asked for names, it keeps its own order. */
const has = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());
function filter(list: Stored[], query: URLSearchParams, byName: boolean) {
  const category = query.get("category");
  const min = query.get("min_price");
  const max = query.get("max_price");
  const search = query.get("search");
  if (category) list = list.filter((o) => has(o.category, category));
  if (min) list = list.filter((o) => Number(o.price) >= Number(min));
  if (max) list = list.filter((o) => Number(o.price) <= Number(max));
  if (query.get("low_stock") === "true") {
    const asked = query.get("low_stock_threshold") ?? "";
    const under = /^\d+$/.test(asked) ? Number(asked) : LOW;
    list = list.filter((o) => o.quantity < under);
  }
  for (const word of search?.trim().split(/\s+/) ?? [])
    list = list.filter((o) => has(o.name, word) || has(o.description, word) || has(o.category, word));

  let by = query.get("ordering") ?? "";
  let direction = 1;
  if (by.startsWith("-")) {
    direction = -1;
    by = by.slice(1);
  }
  let key: (o: Stored) => number | string;
  if (by === "price" || by === "quantity") key = (o) => Number(o[by as "price"]);
  else if ((by === "name" && byName) || by === "last_updated") key = (o) => o[by as "name"];
  else {
    key = (o) => o.touched; /* newest change first, as the model orders it */
    direction = -1;
  }
  return [...list].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0) * direction);
}
const view = ({ touched, ...item }: Stored): Item => item;

export function createApi(now = () => new Date().toISOString().replace("Z", "000Z")): Ask {
  const users: { username: string; email: string; password: string; token?: string }[] = [];
  const signedIn = new Map<string, string>();
  let items: Stored[] = [];
  let log: Change[] = [];
  let itemId = 0;
  let logId = 0;
  let touched = 0;
  const say = (status: number, data: unknown = null): Answer => ({ status, data: structuredClone(data) });
  const note = (item: Item, by: string, before: number, after: number, type: Change["change_type"]) => {
    log.push({
      id: ++logId,
      item: item.id,
      changed_by: by,
      old_quantity: before,
      new_quantity: after,
      change_type: type,
      change_date: now()
    });
  };

  return (method, url, token = "", body = {}) => {
    const [path, rest] = url.split("?");
    const query = new URLSearchParams(rest);

    if (path === "/api/register/" && method === "POST") {
      const errors: Record<string, string[]> = {};
      for (const k of ["username", "email"] as const)
        if (users.some((u) => u[k] === body[k])) errors[k] = ["This field must be unique."];
      if (String(body.password ?? "").length < 8) errors.password = ["Ensure this field has at least 8 characters."];
      if (Object.keys(errors).length) return say(400, errors);
      users.push({ username: String(body.username), email: String(body.email), password: String(body.password) });
      return say(201, { username: body.username, email: body.email });
    }
    if (path === "/api/login/" && method === "POST") {
      const user = users.find((u) => u.username === body.username && u.password === body.password);
      if (!user) return say(400, { error: "Invalid credentials" });
      user.token ??= Array.from({ length: 40 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
      signedIn.set(user.token, user.username);
      return say(200, { message: `Welcome ${user.username}, you are logged in`, token: user.token });
    }

    const me = signedIn.get(token);
    if (!me) return say(401, { detail: token ? "Invalid token." : "Authentication credentials were not provided." });
    const mine = items.filter((o) => o.owner === me);

    if (path === "/api/changes/" && method === "GET") {
      const only = query.get("item");
      const own = new Set(mine.map((o) => o.id));
      return pages(log.filter((c) => own.has(c.item) && (!only || c.item === Number(only))).reverse(), path, query);
    }
    if ((path === "/api/items/" || path === "/api/inventory-levels/") && method === "GET")
      return pages(filter(mine, query, path === "/api/items/").map(view), path, query);
    if (path === "/api/items/" && method === "POST") {
      const { errors, values } = check(body, false);
      if (errors) return say(400, errors);
      const time = now();
      const item = {
        id: ++itemId,
        name: "",
        description: "",
        quantity: 0,
        price: "0.00",
        category: "",
        date_added: time,
        last_updated: time,
        owner: me,
        touched: ++touched,
        ...values
      };
      items.push(item);
      note(item, me, 0, item.quantity, "restock");
      return say(201, view(item));
    }

    const id = path.match(/^\/api\/items\/(\d+)\/$/)?.[1];
    if (!id) return say(404, { detail: "Not found." });
    const item = mine.find((o) => o.id === Number(id));
    if (!item) return say(404, { detail: "Item not found." });
    if (method === "GET") return say(200, view(item));
    if (method === "DELETE") {
      items = items.filter((o) => o !== item);
      log = log.filter((c) => c.item !== item.id);
      return say(204);
    }
    const { errors, values } = check(body, method === "PATCH");
    if (errors) return say(400, errors);
    const before = item.quantity;
    Object.assign(item, values, { last_updated: now(), touched: ++touched });
    note(
      item,
      me,
      before,
      item.quantity,
      item.quantity > before ? "restock" : item.quantity < before ? "sale" : "adjustment"
    );
    return say(200, view(item));
  };
}

/* What two answers must share. Times and keys are each engine's own. */
export const essence = (a: Answer) =>
  a.status + JSON.stringify(a.data, (k, v) => (/date|updated|token/.test(k) ? 0 : v));
