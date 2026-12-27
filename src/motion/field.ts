/* The brand field and the mark, drawn live in WebGL2. Runs outside React: it reads
   the page and the pointer, writes to one canvas, and never causes a render. */
import { clamp, easeInOut, opening, TAN30 } from "./env.ts";
import { fieldFragment, fieldVertex, markFragment, markVertex } from "./shaders.ts";

const MARK_W = 353.58,
  SLASH_X = 75.49,
  SLASH_Y = 86.05,
  SLASH_W = 51.63;

interface Program {
  program: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment]
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const at: Program["at"] = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(program, i)!;
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

/* The mark cut into strips along 60°. The bounds are read from the supplied vector. */
function strips() {
  const out: number[][] = [],
    mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const group = (u0: number, u1: number, n: number, lo0: number, lo1: number, hi0: number, hi1: number) => {
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n;
      out.push([
        mix(u0, u1, a),
        mix(u0, u1, b),
        mix(lo0, lo1, a),
        mix(lo0, lo1, b),
        mix(hi0, hi1, a),
        mix(hi0, hi1, b)
      ]);
    }
  };
  group(0, 51.63, 12, 0, 0, 172.09, 172.09);
  group(103.24, 154.87, 12, 0, 0, 172.09, 172.09);
  group(154.87, 250.33, 22, 127.38, 44.71, 172.09, 89.42);
  group(198.69, 250.33, 12, 44.71, 0, 44.71, 44.71);
  group(250.33, 353.58, 24, 0, 0, 89.42, 0);
  const data = new Float32Array(out.length * 7);
  out.forEach((s, i) => {
    const seed = Math.abs(Math.sin(i * 91.7 + 3.1) * 4375.85) % 1;
    /* a hair of overlap hides the seams; the ends follow their own edge so it stays straight */
    const g = 0.25,
      w = s[1] - s[0],
      dl = ((s[3] - s[2]) / w) * g,
      dh = ((s[5] - s[4]) / w) * g;
    data.set([s[0] - g, s[1] + g, s[2] - dl, s[3] + dl, s[4] - dh, s[5] + dh, seed], i * 7);
  });
  return { count: out.length, data };
}

/* Starts drawing into `canvas` and returns the function that stops it. */
export function startField(canvas: HTMLCanvasElement, withMark: boolean): () => void {
  const host = canvas.parentElement!;
  const giveUp = () => {
    host.classList.remove("gl");
    host.classList.add("flat");
    return () => {};
  };
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return giveUp();
  const field = compile(gl, fieldVertex, fieldFragment),
    mark = withMark ? compile(gl, markVertex, markFragment) : null;
  if (!field || (withMark && !mark)) return giveUp();

  const attribute = (p: Program, name: string, size: number, stride = 0, offset = 0, each = 0) => {
    const l = gl.getAttribLocation(p.program, name);
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset);
    if (each) gl.vertexAttribDivisor(l, each);
  };
  const upload = (data: Float32Array<ArrayBuffer>) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  };
  const screen = gl.createVertexArray(),
    shape = gl.createVertexArray();
  gl.bindVertexArray(screen);
  upload(new Float32Array([-1, -1, 3, -1, -1, 3]));
  attribute(field, "p", 2);
  let count = 0;
  if (mark) {
    const s = strips();
    count = s.count;
    gl.bindVertexArray(shape);
    upload(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    attribute(mark, "c", 2);
    upload(s.data);
    attribute(mark, "u", 2, 28, 0, 1);
    attribute(mark, "lo", 2, 28, 8, 1);
    attribute(mark, "hi", 2, 28, 16, 1);
    attribute(mark, "sd", 1, 28, 24, 1);
  }

  /* ---- size and pointer */
  const slot = host.querySelector(".slot"),
    menu = document.querySelector<HTMLDialogElement>("#menu"),
    ends = new AbortController();
  let w = 0,
    h = 0,
    dpr = 1,
    scale = 1,
    originX = 0,
    originY = 0,
    thrift = 1,
    stale = false;
  const size = () => {
    const r = host.getBoundingClientRect();
    w = r.width;
    h = r.height;
    dpr = Math.min(devicePixelRatio || 1, w > 1500 ? 1.25 : 1.75) * thrift;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (slot) {
      const b = slot.getBoundingClientRect();
      scale = b.width / MARK_W;
      originX = b.left - r.left + SLASH_X * scale;
      originY = r.bottom - b.bottom + SLASH_Y * scale;
    }
  };
  size();
  const resized = new ResizeObserver(() => {
    stale = true;
  });
  resized.observe(host);
  const pointer = { x: 0.5, y: -0.6, toX: 0.5, toY: -0.6, line: -999, push: 0, toPush: 0 },
    shock = { at: -9e3, line: 0 };
  const lineAt = (x: number, y: number) =>
    (x - originX) / scale + SLASH_X - ((h - y - originY) / scale + SLASH_Y) * TAN30;
  host.addEventListener(
    "pointermove",
    (e) => {
      const r = host.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      pointer.toX = x / w;
      pointer.toY = 1 - y / h;
      if (!withMark) return;
      pointer.line = lineAt(x, y);
      if (Math.abs((h - y - originY) / scale) < 140)
        pointer.toPush = clamp(pointer.toPush + (e.movementX * 0.5 - e.movementY * 0.866) * 0.02, -1, 1);
    },
    { signal: ends.signal }
  );
  host.addEventListener(
    "pointerleave",
    () => {
      pointer.toX = 0.5;
      pointer.toY = -0.6;
    },
    { signal: ends.signal }
  );
  if (withMark)
    host.addEventListener(
      "pointerdown",
      (e) => {
        if ((e.target as Element).closest("a,button")) return;
        const r = host.getBoundingClientRect();
        shock.at = performance.now();
        shock.line = lineAt(e.clientX - r.left, e.clientY - r.top);
      },
      { signal: ends.signal }
    );

  /* ---- the loop */
  const born = performance.now(),
    seen = document.documentElement.classList.contains("seen");
  let visible = true,
    dead = false,
    last = born,
    frames = 0,
    spent = 0,
    covered = 0,
    raf = 0;
  const stop = () => {
    dead = true;
    cancelAnimationFrame(raf);
    ends.abort();
    resized.disconnect();
    seenBy.disconnect();
  };
  const frame = (now: number) => {
    if (!visible || dead) return;
    raf = requestAnimationFrame(frame);
    if (menu?.open) {
      covered ||= now;
      if (now - covered > 700) {
        last = now;
        return;
      }
    } else covered = 0; /* the menu covers it */
    if (stale) {
      stale = false;
      size();
    } /* resize and redraw in the same frame, so it never blinks */
    /* If 30 frames in a row are slow, draw fewer pixels. If that isn't enough, step aside for the still version. */
    if (now - born > 2000) {
      /* the first moments are busy with loading and say nothing about the machine */
      frames++;
      spent += Math.min(now - last, 400);
    }
    if (frames === 30) {
      if (spent / 30 > 42 && !navigator.webdriver) {
        if (thrift === 1) {
          thrift = 0.55;
          size();
        } else if (!withMark || opening.depth <= 0.01) {
          stop();
          giveUp();
          return;
        }
      }
      frames = 0;
      spent = 0;
    }
    const dt = Math.min((now - last) / 16.7, 3),
      t = (now - born) / 1000,
      z = withMark ? opening.depth : 0;
    last = now;
    pointer.x += (pointer.toX - pointer.x) * 0.045 * dt;
    pointer.y += (pointer.toY - pointer.y) * 0.045 * dt;
    pointer.toPush *= Math.pow(0.9, dt);
    pointer.push += (pointer.toPush - pointer.push) * 0.16 * dt;
    if (z >= 0.67) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(field.program);
    gl.bindVertexArray(screen);
    gl.uniform2f(field.at.R, canvas.width, canvas.height);
    gl.uniform2f(field.at.M, pointer.x, pointer.y);
    gl.uniform1f(field.at.P, dpr);
    gl.uniform1f(field.at.T, t + 40);
    gl.uniform1f(field.at.I, 0.25 + 0.75 * easeInOut(seen ? 1 : Math.min(t / 1.1, 1)));
    gl.uniform1f(field.at.D, Math.min(z * 1.6, 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!mark) return;
    /* scrolling walks straight into the slash until it fills the screen */
    const k = z / 0.65,
      full = ((w + h * TAN30) * 1.12) / SLASH_W,
      s = scale * Math.pow(full / scale, Math.pow(k, 1.25)),
      m = easeInOut(Math.min(k * 1.15, 1)),
      u = mark.at;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(mark.program);
    gl.bindVertexArray(shape);
    gl.uniform2f(u.R, canvas.width, canvas.height);
    gl.uniform2f(u.O, (originX + (w / 2 - originX) * m) * dpr, (originY + (h / 2 - originY) * m) * dpr);
    gl.uniform1f(u.S, s * dpr);
    gl.uniform1f(u.A, seen ? 1.2 : clamp((t - 0.15) / 1.7, 0, 1.2));
    gl.uniform1f(u.T, t + 9);
    gl.uniform1f(u.PU, pointer.line);
    gl.uniform1f(u.PV, pointer.push * (1 - Math.min(z * 4, 1)));
    gl.uniform1f(u.SH, (now - shock.at) / 1000);
    gl.uniform1f(u.SU, shock.line);
    gl.uniform1f(u.Z, Math.min(z * 3, 1));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };
  const seenBy = new IntersectionObserver((e) => {
    const on = e[e.length - 1].isIntersecting;
    if (on && !visible) {
      visible = true;
      last = performance.now();
      frames = spent = 0;
      raf = requestAnimationFrame(frame);
    } else if (!on) visible = false;
  });
  seenBy.observe(host);
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      stop();
      giveUp();
    },
    { signal: ends.signal }
  );
  host.classList.add("gl");
  raf = requestAnimationFrame(frame);
  return stop;
}
