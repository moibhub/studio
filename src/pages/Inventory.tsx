import { Code } from "../components/Code.tsx";
import { Words } from "../components/Words.tsx";
import { vars } from "../lib/css.ts";
import { ShopSection } from "./ShopSection.tsx";

interface KeptProps {
  title: string;
  text: string;
  label: string;
  code: string;
}
const PROMISES: KeptProps[] = [
  {
    title: "The short list, before it’s a problem",
    text: "Ask what’s running low and you get those products, not the whole shop. Under five is the usual line, and you can move it.",
    label: "Request for low stock with its own threshold",
    code: `GET /api/inventory-levels/
    ?low_stock=true
    &low_stock_threshold=8`
  },
  {
    title: "Every change leaves a line",
    text: "The old count, the new count, the time and the account are saved each time a product changes. Nobody has to remember to write it down.",
    label: "One line of a product’s history",
    code: `{
  "item": 4,
  "changed_by": "your-shop",
  "old_quantity": 10,
  "new_quantity": 7,
  "change_type": "sale",
  "change_date": "2026-12-27T17:03:51Z"
}`
  },
  {
    title: "You can’t sell what isn’t there",
    text: "A count below zero is refused by the system itself, so it doesn’t matter which screen or which person sent it.",
    label: "A refused change",
    code: `PATCH /api/items/4/
{ "quantity": -1 }

400
{ "quantity": ["Quantity cannot be negative."] }`
  },
  {
    title: "Your numbers stay yours",
    text: "Each account sees only its own stock. Anyone else who asks for your product gets the answer they’d get if it didn’t exist.",
    label: "Another account asking for your product",
    code: `GET /api/items/4/

404
{ "detail": "Item not found." }`
  },
  {
    title: "One stock, any screen",
    text: "Everything goes through one API. A phone app, a till or an online shop can be added later and still read the same count.",
    label: "The same stock from any program",
    code: `curl https://your-shop.example/api/items/ \\
  -H "Authorization: Token …"`
  }
];
const Kept = ({ title, text, label, code }: KeptProps) => (
  <article className="dec" data-in>
    <div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
    <Code label={label}>{code}</Code>
  </article>
);

/* Recorded from the real project on an empty database. */
const TRIALS: [tried: string, said: string, code: number, quoted: boolean][] = [
  ["Selling 3 of 10", "Accepted, and written down as a sale: 10, then 7", 200, false],
  ["Taking the count below zero", "Quantity cannot be negative.", 400, true],
  ["Reading stock without signing in", "Authentication credentials were not provided.", 401, true],
  ["A normal account asking for the list of users", "You do not have permission to perform this action.", 403, true],
  ["Opening, changing or deleting another shop’s product", "Item not found.", 404, true]
];

export const Inventory = () => (
  <>
    <section data-tone="paper" className="band paper">
      <div className="wrap split">
        <h2 data-split>
          <Words>A count goes wrong quietly</Words>
        </h2>
        <div className="prose">
          <p>
            A notebook, a spreadsheet, someone’s memory. Any of them can hold a stock count, until two people change it
            on the same day.
          </p>
          <p>
            Then a customer asks for something the list says you have, and the shelf is empty. Nobody lied. The count
            drifted, and there’s no way to see when.
          </p>
          <p>
            Inventory keeps one number per product, refuses a number that can’t be true, and writes down every change
            with its time. When something looks wrong, you can walk back to the moment it did.
          </p>
        </div>
      </div>
    </section>

    <ShopSection />
    <section data-tone="paper" className="band paper" id="gets">
      <div className="wrap">
        <h2 data-split>
          <Words>What a shop gets, and what keeps the promise</Words>
        </h2>
        <div className="decs">
          {PROMISES.map((p) => (
            <Kept key={p.title} {...p} />
          ))}
        </div>
      </div>
    </section>

    <section data-tone="dark" className="band navy" id="checked">
      <div className="wrap">
        <h2 data-split>
          <Words>Asked the system, wrote down the answer</Words>
        </h2>
        <p className="lead">
          The project was started on an empty database and sent real requests. The switch above does the same thing in
          front of you.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">What was tried</th>
              <th scope="col">What it said</th>
              <th scope="col">Code</th>
            </tr>
          </thead>
          <tbody>
            {TRIALS.map(([tried, said, code, quoted]) => (
              <tr key={tried}>
                <td>{tried}</td>
                <td>{quoted ? <code>{said}</code> : said}</td>
                <td>
                  <code>{code}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section data-tone="paper" className="band paper" id="limits">
      <div className="wrap split">
        <h2 data-split>
          <Words>What I’d add for you</Words>
        </h2>
        <div>
          <div className="prose flush">
            <p>This is version 1, and it stops in three places. For a working shop, I’d start with these.</p>
          </div>
          <ul className="tight">
            <li data-in>
              <strong>Your staff, one stock.</strong> Today one account owns one stock. People who work together should
              share it, each under their own name.
            </li>
            <li data-in>
              <strong>Why it left.</strong> Every drop is written down as a sale. Damaged, lost and returned should say
              so.
            </li>
            <li data-in>
              <strong>A history that stays.</strong> Deleting a product deletes its past too. It should leave the shelf
              and keep its record.
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section data-tone="field" className="band blue" id="start">
      <div className="wrap">
        <h2 data-split>
          <Words>From your notebook to your screen</Words>
        </h2>
        <ol className="three">
          <li data-in>
            <h3>Show me how you count</h3>
            <p>A photo of the notebook or the spreadsheet you use now is enough to begin.</p>
          </li>
          <li data-in style={vars({ "--i": 1 })}>
            <h3>Try yours like this one</h3>
            <p>You open a link and your own products are on the shelf. No server yet, nothing to install.</p>
          </li>
          <li data-in style={vars({ "--i": 2 })}>
            <h3>Put it to work</h3>
            <p>When it fits, it moves to a server with a lasting database and an account for your shop.</p>
          </li>
        </ol>
      </div>
    </section>
  </>
);
