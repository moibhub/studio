/* The wall. 160 slats stand between you and the light; an opening is where they part.
   The drawing runs outside React. What people read (the form, the answer) lives in a
   small store, and each part of the interface listens only to the value it shows. */
import { createStore } from "../lib/store.ts";
import { clamp, isStill, TAN30 } from "./env.ts";
import {
  freeSpot,
  insert,
  LENGTH,
  maxOffset,
  snap,
  START,
  TYPES,
  type Opening,
  type OpeningType
} from "./wallRules.ts";

export interface Verdict {
  id: number;
  head: string;
  plain: string;
  error: string;
  tone: "" | "yes" | "no";
}
export interface WallState {
  type: OpeningType;
  offset: number;
  entrance: boolean;
  verdict: Verdict;
  hint: boolean;
}

const READY: Verdict = {
  id: 0,
  head: "Ready",
  plain: "Drag the blue one along the wall and let go.",
  error: "",
  tone: ""
};
export const initialWall: WallState = {
  type: "door_single",
  offset: freeSpot(START, "door_single"),
  entrance: false,
  verdict: READY,
  hint: false
};

export const createWallStore = () => createStore(initialWall);
export type WallStore = ReturnType<typeof createWallStore>;
export interface WallControls {
  setType(t: OpeningType): void;
  setOffset(x: number): void;
  toggleEntrance(): void;
  send(): void;
  reset(): void;
  stop(): void;
}

const SLATS = 160,
  TALL = 2.8,
  MID = 1.4;
interface Slat {
  lo: number;
  hi: number;
  vlo: number;
  vhi: number;
  toLo: number | null;
  toHi: number;
}
interface Light {
  of: Opening;
  k: number;
}

export function startWall(canvas: HTMLCanvasElement, store: WallStore): WallControls {
  const g = canvas.getContext("2d")!,
    box = canvas.parentElement!,
    still = isStill(),
    ends = new AbortController(),
    timers = new Set<number>();
  const later = (ms: number, f: () => void) => {
    const id = window.setTimeout(
      () => {
        timers.delete(id);
        f();
      },
      still ? 0 : ms
    );
    timers.add(id);
  };
  let rows: Opening[] = [...START],
    waves: { x: number; at: number; force: number }[] = [],
    lights: Light[] = [];
  let S = 1,
    V = 1,
    X0 = 0,
    Y0 = 0,
    w = 0,
    h = 0,
    dpr = 1;
  let born = still ? 1 : 0,
    demo: 0 | 1 | 2 = still ? 2 : 0,
    glow = 0,
    visible = false,
    awake = false,
    calmFor = 0,
    last = 0,
    raf = 0,
    grab = 0,
    tries = 0;
  const slats: Slat[] = Array.from({ length: SLATS }, () => ({
    lo: MID,
    hi: MID,
    vlo: 0,
    vhi: 0,
    toLo: null,
    toHi: 0
  }));
  const ghost = {
    x: store.get().offset,
    to: store.get().offset,
    v: 0,
    alpha: 1,
    held: false,
    clash: undefined as [number, number] | undefined,
    at: 0
  };
  const kind = () => TYPES[store.get().type];

  const stir = () => {
    calmFor = 0;
    if (visible && !awake && !still) {
      awake = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const aim = (x: number) => {
    ghost.to = x;
    store.set({ offset: snap(x, store.get().type) });
    if (still) {
      ghost.x = x;
      paint();
    }
    stir();
  };
  const say = (v: Omit<Verdict, "id">) => store.set({ verdict: { ...v, id: ++tries } });
  const openHoles = () => {
    for (const s of slats) s.toLo = null;
    for (const o of rows) {
      const t = TYPES[o.type];
      for (let i = Math.round(o.offset * 20); i < Math.round((o.offset + t.w) * 20); i++) {
        slats[i].toLo = t.sill;
        slats[i].toHi = t.sill + t.h;
      }
    }
  };
  const settle = () => {
    for (const s of slats) {
      s.lo = s.toLo ?? MID;
      s.hi = s.toLo === null ? MID : s.toHi;
    }
    lights = rows.map((of) => ({ of, k: 1 }));
    paint();
  };

  function size() {
    const r = box.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    X0 = clamp(w * 0.04, 24, 64) + Math.max(0, (w - 1640) / 2);
    S = (w - X0 * 2) / LENGTH;
    V = w < 700 ? S * 1.9 : S;
    Y0 = h - Math.max(92, Math.min(1.15 * S, h * 0.28));
    paint();
  }

  function paint() {
    const now = performance.now() / 1000,
      sw = S / 20;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const sky = g.createLinearGradient(X0, Y0, X0 + LENGTH * S, Y0 - TALL * V);
    sky.addColorStop(0, "#0a48d8");
    sky.addColorStop(0.45, "#349dff");
    sky.addColorStop(1, "#e4ebf5");
    /* light on the floor falls along the 60° line */
    for (const { of, k } of lights) {
      if (k < 0.01) continue;
      const t = TYPES[of.type],
        door = t.kind === "door",
        d0 = door ? 0 : 0.16 * V,
        d1 = Math.min(h - Y0, (door ? 1.05 : 0.82) * V) * k,
        x = X0 + of.offset * S,
        wide = t.w * S;
      const f = g.createLinearGradient(0, Y0 + d0, 0, Y0 + d1);
      f.addColorStop(0, `rgba(157,213,250,${0.62 + glow * 0.3})`);
      f.addColorStop(1, "rgba(17,105,251,0)");
      g.fillStyle = f;
      g.beginPath();
      g.moveTo(x - d0 * TAN30, Y0 + d0);
      g.lineTo(x + wide - d0 * TAN30, Y0 + d0);
      g.lineTo(x + wide * 0.94 - d1 * TAN30, Y0 + d1);
      g.lineTo(x - wide * 0.06 - d1 * TAN30, Y0 + d1);
      g.fill();
    }
    slats.forEach((s, i) => {
      const x = X0 + i * sw,
        m = i / 20,
        up = 1 - Math.pow(1 - (born >= 1 ? 1 : clamp(born * 1.9 - (i / SLATS) * 0.9)), 4);
      let dy = 0,
        hot = 0;
      for (const q of waves) {
        const age = now - q.at,
          far = Math.abs(m - q.x),
          power = far < age * 9 ? Math.exp(-age * 2.8 - far * 0.45) * q.force : 0;
        dy += Math.sin(far * 5 - age * 24) * 15 * power;
        hot += power;
      }
      const low = Y0 - s.lo * V * up,
        high = Y0 - s.hi * V * up,
        top = Y0 - TALL * V * up + dy,
        open = s.hi - s.lo > 0.02,
        c = Math.min(1, hot * 0.9),
        shade = i % 2 ? 0 : 9;
      if (open) {
        g.fillStyle = sky;
        g.fillRect(x, high, sw + 0.6, low - high);
      }
      g.fillStyle = `rgb(${9 + shade + c * 130},${24 + shade + c * 165},${84 + shade * 2 + c * 160})`;
      if (!open) g.fillRect(x, top, sw - 0.7, Y0 - top);
      else {
        g.fillRect(x, top, sw - 0.7, high - top + dy * 0.3);
        if (low < Y0) g.fillRect(x, low + dy * 0.3, sw - 0.7, Y0 - low - dy * 0.3);
      }
    });
    g.fillStyle = "#9dd5fa";
    g.fillRect(X0, Y0, LENGTH * S * Math.min(1, born * 1.4), 1.5);
    if (born > 0.7) {
      g.font = `500 ${w < 600 ? 12 : 13}px 'IBM Plex Mono', monospace`;
      g.textBaseline = "top";
      g.fillStyle = `rgba(157,213,250,${Math.min(1, (born - 0.7) * 4)})`;
      for (let i = 0; i <= LENGTH; i++) {
        g.fillRect(X0 + i * S - 0.5, Y0, 1, 8);
        g.textAlign = i === 0 ? "left" : i === LENGTH ? "right" : "center";
        g.fillText(i === LENGTH ? "8 m" : String(i), X0 + i * S, Y0 + 14);
      }
    }
    if (ghost.alpha > 0.01 && born > 0.85) {
      const t = kind(),
        wide = t.w * S,
        tall = t.h * V,
        x = X0 + ghost.x * S,
        y = Y0 - (t.sill + t.h) * V - (ghost.held ? 6 : 0),
        cx = x + wide / 2,
        cy = y + tall / 2,
        r = 11;
      g.globalAlpha = ghost.alpha * Math.min(1, (born - 0.85) * 7);
      g.fillStyle = "rgba(0,69,213,.66)";
      g.strokeStyle = "#9dd5fa";
      g.lineWidth = 2;
      g.fillRect(x, y, wide, tall);
      g.strokeRect(x, y, wide, tall);
      if (ghost.clash) {
        g.fillStyle = `rgba(255,255,255,${0.85 * Math.max(0, 1 - (now - ghost.at) * 0.8)})`;
        g.fillRect(X0 + ghost.clash[0] * S, y, (ghost.clash[1] - ghost.clash[0]) * S, tall);
      }
      /* handle: two leaning bars, as in the mark */
      g.fillStyle = "#fff";
      for (const o of [-5, 5]) {
        g.beginPath();
        g.moveTo(cx + o - 2.5 + r * TAN30, cy - r);
        g.lineTo(cx + o + 2.5 + r * TAN30, cy - r);
        g.lineTo(cx + o + 2.5 - r * TAN30, cy + r);
        g.lineTo(cx + o - 2.5 - r * TAN30, cy + r);
        g.fill();
      }
      g.font = `600 ${w < 600 ? 14 : 16}px Outfit, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillText(`${snap(ghost.x, store.get().type).toFixed(2)} m`, clamp(cx, X0 + 26, X0 + LENGTH * S - 26), y - 10);
      g.globalAlpha = 1;
    }
  }

  const atRest = () =>
    born >= 1 &&
    demo > 0 &&
    !ghost.held &&
    !ghost.clash &&
    !waves.length &&
    glow < 0.01 &&
    Math.abs(ghost.v) < 0.0005 &&
    Math.abs(ghost.to - ghost.x) < 0.001 &&
    slats.every((s) => Math.abs(s.vlo) < 0.0005 && Math.abs(s.vhi) < 0.0005) &&
    lights.length === rows.length &&
    lights.every((l) => l.k > 0.995);

  function frame(t: number) {
    if (!visible) {
      awake = false;
      return;
    }
    calmFor = atRest() ? calmFor + 1 : 0;
    if (calmFor > 20) {
      awake = false;
      paint();
      return;
    } /* nothing moves: stop drawing */
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) / 16.7, 2.5);
    last = t;
    if (born < 1) born = Math.min(1, born + 0.0115 * dt);
    for (const s of slats) {
      const open = s.toLo !== null && born > 0.55,
        middle = (s.lo + s.hi) / 2;
      s.vlo = (s.vlo + ((open ? s.toLo! : middle) - s.lo) * 0.05 * dt) * Math.pow(0.78, dt);
      s.lo = Math.max(0, s.lo + s.vlo * dt);
      s.vhi = (s.vhi + ((open ? s.toHi : middle) - s.hi) * 0.05 * dt) * Math.pow(0.78, dt);
      s.hi += s.vhi * dt;
    }
    for (const of of rows) if (!lights.some((l) => l.of === of)) lights.push({ of, k: 0 });
    lights = lights.filter((l) => {
      const on = rows.includes(l.of);
      l.k += ((on && born > 0.6 ? 1 : 0) - l.k) * 0.07 * dt;
      return on || l.k > 0.02;
    });
    ghost.v =
      (ghost.v + (ghost.to - ghost.x) * (ghost.held ? 0.3 : 0.045) * dt) * Math.pow(ghost.held ? 0.55 : 0.82, dt);
    ghost.x += ghost.v * dt;
    glow *= Math.pow(0.95, dt);
    waves = waves.filter((q) => t / 1000 - q.at < 2.4);
    /* once, on arrival: show what happens when two openings want the same place */
    if (born >= 1 && demo === 0) {
      demo = 1;
      later(350, () => {
        if (demo !== 1) return;
        aim(1.5);
        later(1050, () => {
          if (demo === 1) send(true);
        });
      });
    }
    paint();
  }

  function send(auto = false) {
    const { type, offset, entrance } = store.get(),
      answer = insert(rows, { type, offset, entrance }),
      at = performance.now() / 1000;
    stir();
    if (answer.ok) {
      rows = answer.rows;
      openHoles();
      glow = 1;
      waves.push({ x: offset + TYPES[type].w / 2, at, force: 0.35 });
      say({ head: "Accepted", plain: answer.plain, error: "", tone: "yes" });
      ghost.alpha = 0;
      later(900, () => {
        const x = freeSpot(rows, store.get().type);
        ghost.x = x;
        ghost.alpha = 1;
        store.set({ entrance: false });
        aim(x);
      });
      if (still) settle();
    } else {
      ghost.clash = answer.clash;
      ghost.at = at;
      waves.push({ x: answer.clash ? (answer.clash[0] + answer.clash[1]) / 2 : offset, at, force: 1 });
      say({ head: "Rejected", plain: answer.plain, error: `ERROR ${answer.code}: ${answer.message}`, tone: "no" });
      later(620, () => {
        ghost.clash = undefined;
        stir();
        if (!ghost.held) aim(freeSpot(rows, store.get().type));
        if (auto) {
          demo = 2;
          store.set({ hint: true });
        }
      });
    }
  }

  /* ---- drag */
  const metres = (e: PointerEvent) => (e.clientX - canvas.getBoundingClientRect().left - X0) / S;
  const move = (e: PointerEvent) => {
    if (ghost.held) aim(clamp(metres(e) - grab, 0, maxOffset(store.get().type)));
  };
  const drop = (e: PointerEvent) => {
    if (!ghost.held) return;
    ghost.held = false;
    canvas.classList.remove("held");
    aim(store.get().offset);
    if (e.type === "pointerup") send();
  };
  const on = { signal: ends.signal };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      const x = metres(e),
        wide = kind().w;
      if (x < -0.2 || x > LENGTH + 0.2 || e.clientY - canvas.getBoundingClientRect().top > Y0 + 10) return;
      demo = 2;
      ghost.held = true;
      ghost.clash = undefined;
      grab = x >= ghost.x && x <= ghost.x + wide ? x - ghost.x : wide / 2;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("held");
      move(e);
    },
    on
  );
  canvas.addEventListener("pointermove", move, on);
  canvas.addEventListener("pointerup", drop, on);
  canvas.addEventListener("pointercancel", drop, on);

  openHoles();
  size();
  const resized = new ResizeObserver(size);
  resized.observe(box);
  void document.fonts?.ready.then(() => {
    if (!ends.signal.aborted) paint();
  });
  const watched = new IntersectionObserver(
    (e) => {
      visible = e[e.length - 1].isIntersecting;
      if (visible) stir();
    },
    { threshold: 0.3 }
  );
  if (still) {
    settle();
    store.set({ hint: true });
  } else watched.observe(box);

  return {
    setType(type) {
      demo = 2;
      const x = freeSpot(rows, type);
      store.set({ type, ...(TYPES[type].kind === "door" ? {} : { entrance: false }) });
      aim(x);
    },
    setOffset(x) {
      demo = 2;
      aim(x);
    },
    toggleEntrance() {
      demo = 2;
      store.set({ entrance: !store.get().entrance });
    },
    send() {
      demo = 2;
      send();
    },
    reset() {
      demo = 2;
      rows = [...START];
      openHoles();
      store.set({ verdict: { ...READY, id: ++tries } });
      aim(freeSpot(rows, store.get().type));
      if (still) settle();
    },
    stop() {
      ends.abort();
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      resized.disconnect();
      watched.disconnect();
    }
  };
}
