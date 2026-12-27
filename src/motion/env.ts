export const TAN30 = 0.57735; /* the lean of everything */
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/* How far the opening has been scrolled, 0 to 1. Written by the scroll loop, read by the WebGL loop. */
export const opening = { depth: 0 };

let gpu: boolean | undefined;
/* WebGL2 with a graphics card behind it. Software rendering would only stutter. */
export function hasGpu() {
  if (gpu !== undefined) return gpu;
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const card = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gpu = !!gl && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(card);
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gpu;
}
