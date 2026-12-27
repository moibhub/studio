/* Runs the real Django project in a background thread. One file holds Python, Django and
   the project (scripts/engine builds it). It is fetched once, unpacked here, and answers
   requests without a server. */
interface Python {
  unpackArchive(data: Uint8Array, format: string, options: { extractDir: string }): void;
  runPython(code: string): unknown;
  globals: {
    get(name: "ask"): (method: string, url: string, token: string, body: string) => string;
    get(name: "VERSIONS"): string;
  };
}
export type ToWorker =
  | { start: { base: string; size: number } }
  | { id: number; method: string; url: string; token: string; body?: Record<string, unknown> };
export type FromWorker =
  | { kind: "progress"; value: number }
  | { kind: "step"; name: "python" | "django" }
  | { kind: "ready"; django: string; python: string }
  | { kind: "failed"; why: string }
  | { kind: "answer"; id: number; status: number; data: unknown };

const tell = (m: FromWorker) => postMessage(m);
const why = (e: unknown) => (e instanceof Error ? e.message : String(e));
let ask: ReturnType<Python["globals"]["get"]> & ((method: string, url: string, token: string, body: string) => string);

async function unpack(address: string, size: number) {
  const response = await fetch(address);
  if (!response.ok || !response.body) throw new Error(`engine.bin answered ${response.status}`);
  let got = 0;
  const counted = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, out) {
      got += chunk.length;
      tell({ kind: "progress", value: Math.min(1, got / size) });
      out.enqueue(chunk);
    }
  });
  const plain = response.body.pipeThrough(counted).pipeThrough(new DecompressionStream("gzip"));
  const all = new Uint8Array(await new Response(plain).arrayBuffer());
  const length = new DataView(all.buffer).getUint32(0, true);
  const index: [string, number][] = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + length)));
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  let at = 4 + length;
  for (const [name, bytes] of index) {
    files.set(name, all.subarray(at, at + bytes));
    at += bytes;
  }
  return files;
}

async function start({ base, size }: { base: string; size: number }) {
  const files = await unpack(`${base}engine.bin`, size);
  tell({ kind: "step", name: "python" });
  /* the runtime asks for its parts by address; they are already here */
  const network = self.fetch;
  self.fetch = (input, init) => {
    const name = String(input instanceof Request ? input.url : input)
      .split("/")
      .pop()!;
    const file = files.get(name);
    if (!file) return network(input, init);
    const type = name.endsWith(".wasm") ? "application/wasm" : "application/octet-stream";
    return Promise.resolve(new Response(file, { headers: { "Content-Type": type } }));
  };
  const { loadPyodide } = (await import(/* @vite-ignore */ `${base}pyodide.js`)) as {
    loadPyodide(options: { indexURL: string }): Promise<Python>;
  };
  const python = await loadPyodide({ indexURL: base });
  self.fetch = network;
  tell({ kind: "step", name: "django" });
  python.unpackArchive(files.get("site.zip")!, "zip", { extractDir: "/" });
  python.runPython(new TextDecoder().decode(files.get("boot.py")));
  ask = python.globals.get("ask") as typeof ask;
  tell({ kind: "ready", ...(JSON.parse(python.globals.get("VERSIONS")) as { django: string; python: string }) });
}

addEventListener("message", ({ data: m }: MessageEvent<ToWorker>) => {
  if ("start" in m) return void start(m.start).catch((e) => tell({ kind: "failed", why: why(e) }));
  try {
    const { status, text } = JSON.parse(ask(m.method, m.url, m.token, m.body ? JSON.stringify(m.body) : "")) as {
      status: number;
      text: string;
    };
    tell({ kind: "answer", id: m.id, status, data: text ? JSON.parse(text) : null });
  } catch (e) {
    tell({ kind: "answer", id: m.id, status: 500, data: { detail: why(e) } });
  }
});
