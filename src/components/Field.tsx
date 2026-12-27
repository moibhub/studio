import { useLayoutEffect, useRef } from "react";
import { hasGpu, isStill } from "../motion/env.ts";
import { startField } from "../motion/field.ts";

/* The live brand field. It starts when it is about to be seen, after the page has painted. */
export function Field({ mark = false }: { mark?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!,
      host = canvas.parentElement!;
    if (isStill()) return;
    if (!hasGpu()) {
      host.classList.add("flat");
      return;
    }
    if (mark) host.classList.add("gl"); /* gives the opening its height before anything measures the page */
    let stop: (() => void) | undefined,
      timer = 0;
    const soon = new IntersectionObserver(
      (e) => {
        if (!e.some((x) => x.isIntersecting)) return;
        soon.disconnect();
        timer = window.setTimeout(() => {
          stop = startField(canvas, mark);
        });
      },
      { rootMargin: "60% 0px" }
    );
    soon.observe(canvas);
    return () => {
      soon.disconnect();
      clearTimeout(timer);
      stop?.();
      host.classList.remove("gl");
    };
  }, [mark]);
  return <canvas ref={ref} aria-hidden="true" />;
}
