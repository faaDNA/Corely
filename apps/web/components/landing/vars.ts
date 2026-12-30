import type { CSSProperties } from 'react';

/** Variabel CSS sebagai atribut `style`. */
export const vars = (v: Record<`--${string}`, number | string>) => v as CSSProperties;
