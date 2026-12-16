/**
 * Print font size for KOT slips in the browser. 1 = the sizes the POS screens use. The slip
 * fills the printer's 72 mm paper (not squeezed in from 80 mm), so 0.9 gives the same printed
 * text size as the desktop app. Raise it for bigger text, lower it for smaller.
 */
export const PRINT_FONT_SCALE = 0.9

/** Scales a pixel font size for printing, in half-pixel steps. */
export const fs = (px: number): number => Math.round(px * PRINT_FONT_SCALE * 2) / 2
