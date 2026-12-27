import type { CSSProperties } from "react";
/* Custom properties in a style prop, typed once instead of cast everywhere. */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
