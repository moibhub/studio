import { createContext, memo, useContext, useEffect, useRef, useState } from "react";
import { Code } from "../components/Code.tsx";
import { SiteLink } from "../components/SiteLink.tsx";
import { Slash } from "../components/Slash.tsx";
import { Words } from "../components/Words.tsx";
import { vars } from "../lib/css.ts";
import { useStore } from "../lib/store.ts";
import { CAP, createShop, isLow, rowId, type Row, type Shop, type ShopControls } from "../stock/shop.ts";

const ShopContext = createContext<ShopControls | null>(null);
const useShop = () => useContext(ShopContext)!;
/* Read one value. The component renders again only when that value changes. */
const useShopValue = <T,>(pick: (s: Shop) => T) => useStore(useShop().store, pick);

/* One slat is one unit. Only the difference moves: new ones ride in, sold ones ride out. */
const Slats = memo(function Slats({ count, was, most }: { count: number; was: number; most: number }) {
  return (
    <div className="sl" aria-hidden="true">
      {Array.from({ length: Math.min(most, CAP) }, (_, i) =>
        i >= count ? (
          <i key={i} className="out" />
        ) : i >= was ? (
          <i key={i} className="new" style={vars({ "--i": i - was })} />
        ) : (
          <i key={i} />
        )
      )}
      {count > CAP && <em>+{count - CAP}</em>}
    </div>
  );
});

const History = memo(function History({ id, name }: { id: number; name: string }) {
  const lines = useShopValue((s) => s.history[id]);
  const shop = useShop();
  if (!lines) return null;
  return (
    <ol className="hist" id={`history-${id}`}>
      {lines.map((l) => (
        <li key={l.id}>
          <b>{l.word}</b>
          <span>
            {l.from} to {l.to}
          </span>
          <time>{l.at}</time>
        </li>
      ))}
      <li className="rm">
        <button type="button" onClick={() => shop.remove(id)}>
          Remove {name}
        </button>
      </li>
    </ol>
  );
});

const Product = memo(function Product({ row: r }: { row: Row }) {
  const shop = useShop();
  const open = useShopValue((s) => !!s.history[r.id]);
  const state = [isLow(r) && "low", r.quantity === 0 && "zero", r.denied && "denied", r.born && "born"]
    .filter(Boolean)
    .join(" ");
  return (
    <li className={`it ${state}`.trim()} id={rowId(r.id)}>
      <button
        className="nm"
        type="button"
        title="Show what changed"
        aria-expanded={open}
        aria-controls={open ? `history-${r.id}` : undefined}
        onClick={() => shop.toggleHistory(r.id)}
      >
        <b>{r.name}</b>
        <small>
          {r.category && `${r.category}, `}
          {r.price} each
        </small>
      </button>
      <Slats count={r.quantity} was={r.was} most={r.most} />
      <p className="q">{r.quantity}</p>
      <div className="bt">
        <button className="pill" type="button" aria-label={`Sell 1 ${r.name}`} onClick={() => shop.change(r.id, -1)}>
          Sell 1
        </button>
        <button className="pill" type="button" aria-label={`Add 5 ${r.name}`} onClick={() => shop.change(r.id, 5)}>
          Add 5
        </button>
      </div>
      <History id={r.id} name={r.name} />
    </li>
  );
});

function Shelf() {
  const shop = useShop();
  const rows = useShopValue((s) => s.rows),
    onlyLow = useShopValue((s) => s.show === "low");
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => shop.start(list.current!), [shop]);
  const shown = onlyLow ? rows.filter(isLow) : rows;
  return (
    <>
      <ul className="its" id="shelf" ref={list}>
        {shown.map((r) => (
          <Product key={r.id} row={r} />
        ))}
      </ul>
      {onlyLow && !shown.length && (
        <p className="none" id="noneLow">
          Nothing is running low.
        </p>
      )}
    </>
  );
}

function Bar() {
  const shop = useShop();
  const show = useShopValue((s) => s.show),
    low = useShopValue((s) => s.rows.filter(isLow).length),
    form = useShopValue((s) => s.form);
  return (
    <div className="bar" id="stockBar">
      <fieldset>
        <legend className="sr">Show</legend>
        <div className="opts">
          <label>
            <input type="radio" name="show" value="all" checked={show === "all"} onChange={() => shop.show("all")} />
            <span>Everything</span>
          </label>
          <label>
            <input type="radio" name="show" value="low" checked={show === "low"} onChange={() => shop.show("low")} />
            <span>
              Running low <b id="lowN">{low}</b>
            </span>
          </label>
        </div>
      </fieldset>
      <button
        className="pill"
        type="button"
        id="addOpen"
        aria-expanded={form}
        aria-controls={form ? "addForm" : undefined}
        onClick={() => shop.form(!form)}
      >
        New product
      </button>
    </div>
  );
}

/* The fields keep their own text; React hears about them once, when the form is sent. */
function NewProduct() {
  const shop = useShop(),
    open = useShopValue((s) => s.form);
  if (!open) return null;
  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      text = (name: string) => String(new FormData(form).get(name)).trim();
    shop.add(
      { name: text("name"), quantity: Number(text("quantity")), price: text("price"), category: text("category") },
      () => form.reset()
    );
  };
  return (
    <form id="addForm" autoComplete="off" onSubmit={send}>
      <label className="wide">
        <span>Product</span>
        <input id="pName" name="name" required maxLength={60} />
      </label>
      <label>
        <span>How many</span>
        <input
          id="pQty"
          name="quantity"
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          step={1}
          required
          defaultValue={12}
        />
      </label>
      <label>
        <span>Price</span>
        <input id="pPrice" name="price" type="number" inputMode="decimal" min={0} max={99999} step={0.01} required />
      </label>
      <label>
        <span>Kind</span>
        <input id="pCat" name="category" maxLength={40} />
      </label>
      <div className="cta wide">
        <button className="ax-btn" type="submit">
          <Slash />
          Put it on the shelf
        </button>
        <button className="ax-btn is-ghost" type="button" id="addClose" onClick={() => shop.form(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Verdict() {
  const said = useShopValue((s) => s.said);
  return (
    <div className="answer" id="stockAnswer" role="status">
      <p className={said.id ? "verdict hit" : "verdict"} id="stockVerdict" key={said.id}>
        {said.word}
      </p>
      <p id="stockPlain">{said.text}</p>
    </div>
  );
}
const LastRequest = () => <Code label="The last request and its answer">{useShopValue((s) => s.code)}</Code>;

/* The bar is moved directly as bytes arrive, a few hundred times, without a render. */
function Loading() {
  const shop = useShop();
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => shop.watchProgress(bar.current!), [shop]);
  return (
    <div
      className="load"
      ref={bar}
      role="progressbar"
      aria-label="Loading the backend"
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i />
    </div>
  );
}

function RealBackend() {
  const shop = useShop(),
    real = useShopValue((s) => s.real),
    note = useShopValue((s) => s.note);
  return (
    <div className="sw real" id="realBox">
      <span id="realL">
        Run the real backend<small id="realSay">{note}</small>
      </span>
      <button
        className="ax-toggle"
        id="realOn"
        type="button"
        role="switch"
        aria-checked={real !== "off"}
        aria-labelledby="realL"
        onClick={shop.toggleReal}
      >
        <i />
      </button>
      {real === "loading" && <Loading />}
    </div>
  );
}

export function ShopSection() {
  const [shop] = useState(createShop);
  return (
    <ShopContext value={shop}>
      <section data-tone="dark" className="band navy stock" id="try">
        <div className="wrap">
          <div className="wall-head">
            <h2 data-split>
              <Words>Sell something. Watch the shelf.</Words>
            </h2>
            <p className="lead" data-in>
              A made-up corner shop with six products. One slat is one unit, and a hollow row is running low. Sell,
              restock, then try to sell what isn’t there.
            </p>
          </div>
          <div className="stock-io">
            <div className="shop">
              <Bar />
              <NewProduct />
              <Shelf />
            </div>
            <div className="said">
              <Verdict />
              <LastRequest />
              <RealBackend />
              <div className="cta" id="stockMore">
                <button className="ax-btn is-ghost" type="button" id="askOther" onClick={shop.askOther}>
                  Peek from another shop
                </button>
                <button className="ax-btn is-ghost" type="button" id="stockReset" onClick={shop.reset}>
                  Start over
                </button>
              </div>
            </div>
          </div>
          <div className="demo-foot">
            <p>Nothing you type here leaves your browser. There is no server behind this page.</p>
            <SiteLink className="link" to="https://github.com/moibhub/Inventory-Management-API">
              <Slash />
              Read the code
            </SiteLink>
          </div>
        </div>
      </section>
    </ShopContext>
  );
}
