export const SLOT_LABEL = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

/* Trim float noise (0.1 + 0.2) and drop a trailing ".0" for display. */
export const fmtMacro = (value) => {
  const rounded = Math.round((Number(value) || 0) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export const MICRO_UNIT_LABEL = { mg: "mg", ug: "µg", iu: "IU" };

/* Micro amounts span 0.03 µg of B12 and 625 mg of calcium, so the displayed
   precision follows the magnitude instead of one fixed rule. */
export const fmtMicro = (value) => {
  const n = Math.abs(Number(value) || 0);
  if (n >= 100) return Math.round(n).toLocaleString();
  if (n >= 10) return String(Math.round(n * 10) / 10);
  if (n >= 0.01) return String(Math.round(n * 100) / 100);
  // A trace amount is not zero: rounding 0.004 µg down to "0" would claim the
  // day recorded none of that nutrient.
  return n > 0 ? "<0.01" : "0";
};
