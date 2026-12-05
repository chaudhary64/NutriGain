"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { format, isToday } from "date-fns";
import FoodSheet from "@/components/features/food/FoodSheet";
import MealSkeleton from "@/components/skeletons/MealSkeleton";
import { FALLBACK_MACRO_GOALS } from "@/lib/nutrition/goals";
import {
  calculateEntryMacros,
  calculateEntryMicros,
  resolveEntryMicros,
  rollupEntryMicros,
} from "@/lib/nutrition/daily-log";
import {
  MICRO_KEYS,
  MICRO_NUTRIENTS,
  MICRO_RDI_SOURCE,
  microTarget,
} from "@/lib/nutrition/micros";
import { MEAL_TYPES } from "@/lib/constants";
import "./meal.css";

/* Shared drawn icons — one stroke weight, no emoji. */
const Icon = ({ d, className = "m-ic" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {d}
  </svg>
);

const ICONS = {
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  /* Food-source macro glyphs, drawn to match the system stroke style. A meat
     leg for protein and a grain ear for carbs: the two pictures people read as
     those nutrients, where the earlier drumstick's detached knuckles read as a
     magnifying glass and stacked chevrons read as an arrow. */
  drumstick: (
    <>
      <path d="M16.2 3.4c3 0 4.9 2.4 4.9 4.9 0 1.5-.6 2.8-1.6 3.8l-4.6 4.6a2.9 2.9 0 0 1-4.1 0l-1.9-1.9a2.9 2.9 0 0 1 0-4.1l4.6-4.6c1-1 2.1-1.7 2.7-2.7z" />
      <circle cx="7.4" cy="18.4" r="2.2" />
      <path d="M11.4 14.4 9 16.8" />
    </>
  ),
  wheat: (
    <>
      <path d="M12 21.5v-6" />
      <path d="M12 15.5c-2.6 0-4-1.6-4-4.2 2.6 0 4 1.6 4 4.2z" />
      <path d="M12 15.5c2.6 0 4-1.6 4-4.2-2.6 0-4 1.6-4 4.2z" />
      <path d="M12 11.3c-2.6 0-4-1.6-4-4.2 2.6 0 4 1.6 4 4.2z" />
      <path d="M12 11.3c2.6 0 4-1.6 4-4.2-2.6 0-4 1.6-4 4.2z" />
      <path d="M12 7.1V2.5" />
    </>
  ),
  avocado: (
    <>
      <path d="M12 3c3.2 3.2 6.5 7 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 10 8.8 6.2 12 3z" />
      <circle cx="12" cy="14.2" r="2.8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  /* The gym page's trash can (Feather trash-2): the two pages drew the same
     icon as two different shapes. */
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M11 12h1v4h1" />
    </>
  ),
  x: <path d="M18 6 6 18M6 6l12 12" />,
  /* Byte-identical to the shell nav's progress glyph (and to the gym page's
     trend), so the same chart draws everywhere. */
  trend: (
    <>
      <path d="M3 3v18h18" />
      <path d="M6.5 15.5 10 11l3 2.7L18.7 8" />
    </>
  ),
  chevL: <path d="m15 18-6-6 6-6" />,
  chevR: <path d="m9 18 6-6-6-6" />,
  chevD: <path d="m6 9 6 6 6-6" />,
  check: <path d="M20 6 9 17l-5-5" />,
  pencil: (
    <>
      <path d="M4 20h4l10.4-10.4a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="m13.4 6.6 4 4" />
    </>
  ),
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />,
};

/* One label per log slot, read by the select and the ledger alike so a slot
   can never be named two ways. The order comes from MEAL_TYPES. */
const SLOT_LABEL = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

/* Semantic macro metadata — accent icon class + bar class per macro. */
const MACRO_META = {
  calories: { icon: ICONS.flame, iconCls: "i-cal", barCls: "b-cal" },
  protein: { icon: ICONS.drumstick, iconCls: "i-pro", barCls: "b-pro" },
  carbs: { icon: ICONS.wheat, iconCls: "i-car", barCls: "b-car" },
  fats: { icon: ICONS.avocado, iconCls: "i-fat", barCls: "b-fat" },
};

const MACRO_CHIP = {
  protein: "m-chip-p",
  carbs: "m-chip-c",
  fats: "m-chip-f",
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const toTitleCase = (str) => {
  if (!str) return "";
  return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
};

/* Trim float noise (0.1 + 0.2) and drop a trailing ".0" for display. */
const fmtMacro = (value) => {
  const rounded = Math.round((Number(value) || 0) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

/**
 * What one logged entry contributed to the day.
 *
 * The entry's own snapshot wins: it is what the day was logged with, it
 * survives the food being edited, and it still reads correctly after the food
 * is deleted. The linked food is the fallback for entries written before
 * snapshots existed. Both the row and its slot header read this, so they can
 * never disagree.
 */
function entryMacros(entry) {
  const quantity = parseFloat(entry.quantity) || 0;
  const snapshot = entry.macros;
  const mealMacros = entry.meal?.macros || {};
  const hasSnapshot = Number.isFinite(Number(snapshot?.calories));
  const pick = (key) =>
    hasSnapshot
      ? Number(snapshot[key]) || 0
      : (mealMacros[key] || 0) * quantity;

  return {
    quantity,
    calories: pick("calories"),
    protein: pick("protein"),
    carbs: pick("carbs"),
    fats: pick("fats"),
  };
}

/* ------------------------------------------------------------------ */
/* ToastHost — designed feedback replacing native alert()/confirm().  */
/* ------------------------------------------------------------------ */

let toastSeq = 0;

function ToastHost({ toasts, onDismiss }) {
  return (
    <div className="mrd mrd-toast" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`mrd-toast-item ${t.tone === "error" ? "err" : ""}`}
        >
          <span className="mrd-toast-dot"></span>
          <p>{t.message}</p>
          {t.actionLabel && (
            <button
              onClick={() => {
                t.onAction?.();
                onDismiss(t.id);
              }}
              className="mrd-toast-act"
            >
              {t.actionLabel}
            </button>
          )}
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="mrd-toast-x"
          >
            <Icon d={ICONS.x} className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MacroMeter — Meridian row + bar.                                   */
/* ------------------------------------------------------------------ */
/* TargetCol — one column of the day's target strip.                  */
/* ------------------------------------------------------------------ */

function TargetCol({ label, macroKey, value, goal, preview = 0, mode }) {
  const meta = MACRO_META[macroKey];
  const unit = macroKey === "calories" ? "kcal" : "g";

  // Solid segment is food already logged; the ghost segment is the
  // picked-but-unsaved entry, so the strip previews without lying.
  const eaten = value + preview;
  const isOver = value > goal;
  const remaining = goal - eaten;
  const committedPct = Math.min((value / goal) * 100, 100);
  const projectedPct = Math.min((eaten / goal) * 100, 100);
  const ghostPct = Math.max(projectedPct - committedPct, 0);

  const fmtAmount = (n) =>
    macroKey === "calories" ? Math.round(n).toLocaleString() : fmtMacro(n);
  const shown = mode === "remaining" ? Math.max(remaining, 0) : eaten;
  const shownText = fmtAmount(shown);
  // The headline names its own number ("kcal left" / "kcal eaten") instead of
  // the old "2,093 of 2,100", where "of" meant remaining or consumed depending
  // on the toggle. The note then carries the complementary fact only.
  const modeWord = mode === "remaining" ? "left" : "eaten";
  const pctOfGoal = goal > 0 ? Math.round((eaten / goal) * 100) : 0;
  const note =
    mode === "remaining"
      ? `${pctOfGoal}% of ${goal.toLocaleString()} ${unit}`
      : remaining < 0
        ? `${fmtAmount(Math.abs(remaining))} ${unit} over`
        : `${fmtAmount(remaining)} ${unit} left`;

  return (
    <div className={`ml-col${macroKey === "calories" ? " is-cal" : ""}`}>
      <div className="ml-col-lbl">
        <Icon d={meta.icon} className={`m-ic ${meta.iconCls}`} />
        {label}
      </div>
      <div className="ml-val m-num">
        {shownText}
        <small>
          {unit} {modeWord}
        </small>
      </div>
      <div className="ml-bar">
        <i
          className={`${meta.barCls}${isOver ? " is-over" : ""}`}
          style={{ transform: `scaleX(${committedPct / 100})` }}
        />
        {ghostPct > 0 && (
          <i
            aria-hidden="true"
            className={`${meta.barCls} is-ghost`}
            style={{
              opacity: 0.4,
              transform: `translateX(${committedPct}%) scaleX(${ghostPct / 100})`,
            }}
          />
        )}
      </div>
      <div className={`ml-note${remaining < 0 ? " is-over" : ""}`}>{note}</div>
    </div>
  );
}

const MICRO_UNIT_LABEL = { mg: "mg", ug: "µg", iu: "IU" };

/* Micro amounts span 0.03 µg of B12 and 625 mg of calcium, so the displayed
   precision follows the magnitude instead of one fixed rule. */
const fmtMicro = (value) => {
  const n = Math.abs(Number(value) || 0);
  if (n >= 100) return Math.round(n).toLocaleString();
  if (n >= 10) return String(Math.round(n * 10) / 10);
  if (n >= 0.01) return String(Math.round(n * 100) / 100);
  // A trace amount is not zero: rounding 0.004 µg down to "0" would claim the
  // day recorded none of that nutrient.
  return n > 0 ? "<0.01" : "0";
};

/* A share of a target never rounds down to a flat "0%" while something was
   eaten: a trace is still progress. */
const fmtPct = (pct) => (pct > 0 && pct < 1 ? "<1%" : `${Math.round(pct)}%`);

function MicroCell({ nutrientKey, meta, value, profile }) {
  const unit = MICRO_UNIT_LABEL[meta.unit] || meta.unit;
  // Sex and age decide the target, so the same day can be enough for one
  // profile and short for another — the number alone never says which.
  const target = microTarget(nutrientKey, profile);
  // "Verified" means every food behind the number reported a composition-table
  // row; as soon as any of it was summed from ingredients the total is a mixed
  // answer and says so. Counted per contributing food, not read off the amounts:
  // a verified food reporting 0 alongside an estimated one is still mixed.
  const status = !value
    ? "none"
    : value.estimatedEntries === 0
      ? "verified"
      : value.verifiedEntries === 0
        ? "estimated"
        : "mixed";
  // A total is silent about provenance unless something is missing: every food
  // here is either measured from a table or partly guessed, and "MIXED" told
  // nobody which. Only the absence of data needs a word.
  const qualifier = status === "none" ? "not reported" : null;

  const targetText = target === null ? null : `${fmtMicro(target)} ${unit}`;
  const pct = value && target ? (value.amount / target) * 100 : null;
  const pctLabel = pct === null ? null : fmtPct(pct);

  const title = value
    ? [
        targetText
          ? `${fmtMicro(value.amount)} ${unit} of ${targetText} (${pctLabel})`
          : `${fmtMicro(value.amount)} ${unit}`,
        status === "mixed"
          ? `${fmtMicro(value.verified)} ${unit} from food data · ${fmtMicro(value.estimated)} ${unit} estimated`
          : status === "verified"
            ? "all from food data"
            : "all estimated",
        targetText ? `${MICRO_RDI_SOURCE} adult RDA` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : `No logged food reported ${meta.label.toLowerCase()}${
        targetText ? ` · target ${targetText} (${MICRO_RDI_SOURCE})` : ""
      }`;

  return (
    <li
      className={`ml-micro-cell${value ? "" : " is-empty"}`}
      title={title}
      data-micro={nutrientKey}
    >
      <span className="ml-micro-lbl">{meta.label}</span>
      <span className="ml-micro-val m-num">
        {value ? fmtMicro(value.amount) : "—"}
        {targetText ? (
          <small className="ml-micro-of">/ {targetText}</small>
        ) : (
          value && <small>{unit}</small>
        )}
      </span>
      {/* Width is progress toward the target; the fill carries one weight so a
          glance reads as "how far along", not as a code to learn. */}
      <span className="ml-micro-bar" aria-hidden="true">
        {pct !== null && pct > 0 && (
          <span
            className="ml-micro-fill"
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        )}
      </span>
      <span className="ml-micro-foot">
        {pctLabel && <span className="ml-micro-pct">{pctLabel}</span>}
        {qualifier && <span className="ml-micro-q">{qualifier}</span>}
      </span>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* MicroPanel — the day's six nutrients, with the provenance of each  */
/* total kept visible.                                               */
/* ------------------------------------------------------------------ */

function MicroPanel({ rollup, profile }) {
  // Coverage is a background fact, not a target to plan the day around: the
  // calories and macros are what the next meal is steered by, so this strip
  // stays one line until someone asks for the detail. Saying it once is
  // enough, too: one recipe in the day weakens every nutrient it touches, so
  // repeating the caveat in all six cells is noise, not detail.
  const [open, setOpen] = useState(false);
  const byKey = new Map(rollup.values.map((value) => [value.key, value]));
  const partlyEstimated = rollup.values.some(
    (value) => value.estimatedEntries > 0,
  );

  // Weakest nutrient first: the strip exists to show where the day is short,
  // and a fixed alphabetical-ish order would bury that under "vitamin D".
  const cells = MICRO_KEYS.map((key) => {
    const value = byKey.get(key);
    const target = microTarget(key, profile);
    const pct = value && target ? (value.amount / target) * 100 : null;
    return { key, value, pct };
  }).sort((a, b) => {
    if (a.pct === null && b.pct === null) return 0;
    if (a.pct === null) return 1;
    if (b.pct === null) return -1;
    return a.pct - b.pct;
  });

  const reported = cells.filter((cell) => cell.pct !== null);
  const lowest = reported[0];
  const summary =
    reported.length === 0
      ? "No logged food reported micronutrients"
      : [
          `${reported.length} of ${cells.length} reported`,
          lowest
            ? `${MICRO_NUTRIENTS[lowest.key].label} lowest at ${fmtPct(lowest.pct)}`
            : null,
        ]
          .filter(Boolean)
          .join(" · ");

  return (
    <section
      className={`ml-micros m-in${open ? " is-open" : ""}`}
      aria-label="Micronutrient coverage"
    >
      <button
        type="button"
        className="ml-micros-h"
        aria-expanded={open}
        aria-controls="micro-board"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="ml-eyebrow">Nutrient coverage</span>
        <span
          className="ml-micro-sum"
          title={`${summary} · ${MICRO_RDI_SOURCE} adult RDA`}
        >
          {summary}
        </span>
        <span className="ml-micro-chev" aria-hidden="true">
          <Icon d={ICONS.chevD} />
        </span>
      </button>

      {/* Kept in the DOM and hidden, so aria-controls always resolves and the
          board does not remount every time the strip is opened. */}
      <div id="micro-board" hidden={!open}>
        <ul className="ml-micro-grid">
          {cells.map((cell) => (
            <MicroCell
              key={cell.key}
              nutrientKey={cell.key}
              meta={MICRO_NUTRIENTS[cell.key]}
              value={cell.value}
              profile={profile}
            />
          ))}
        </ul>
        <p className="ml-micro-note">
          Targets are {MICRO_RDI_SOURCE} adult RDA · “—” means no logged food
          reported that nutrient.
          {partlyEstimated
            ? " Some values are estimated from recipe ingredients."
            : ""}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* NutritionDialog — the full label for the food in the pick summary.  */
/* Same basis as the strip beside it: the quantity about to be logged, */
/* stated once in the header, so no number here needs a second column. */
/* ------------------------------------------------------------------ */

function NutritionDialog({
  open,
  onClose,
  meal,
  qty,
  macros,
  micros,
  profile,
}) {
  const ref = useRef(null);
  const titleRef = useRef(null);
  const name = toTitleCase(meal.name);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // A read-only panel: focus the title, so the ring lands on the heading
      // instead of painting a button that is not the point of the sheet.
      titleRef.current?.focus();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const amounts = new Map(
    (micros?.values || []).map((value) => [value.key, value.amount]),
  );
  const missing = MICRO_KEYS.filter((key) => amounts.get(key) == null).length;
  // Some foods are stored with a bare "1" as their serving size, where "1 × 1"
  // says nothing; and a plain "1 bowl" reads better counted ("2 bowls") than
  // multiplied. Anything with a stated weight keeps the multiplication, because
  // that is the number the values were measured against.
  const serving = (meal.servingSize || "")
    .replace(/\s+/g, " ")
    .replace(/\(\s*/g, "(")
    .replace(/\s*\)/g, ")")
    .trim();
  const unit = serving.match(/^1\s+([a-z]+)(\s.*)?$/i);
  const basis =
    !serving || serving === "1"
      ? `${qty} ${qty === 1 ? "serving" : "servings"}`
      : unit
        ? `${qty} ${unit[1]}${qty === 1 ? "" : "s"}${unit[2] || ""}`
        : `${qty} × ${serving}`;

  return (
    <dialog
      ref={ref}
      className="ml-nut"
      aria-labelledby="ml-nut-title"
      onClose={onClose}
      /* A click that lands on the dialog itself is a click on the backdrop; the
         panel's own children stop it from ever being the target. */
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="ml-nut-h">
        <div>
          <div className="ml-nut-eyebrow">Nutrition</div>
          <h2
            id="ml-nut-title"
            className="ml-nut-title"
            ref={titleRef}
            tabIndex={-1}
          >
            {name}
          </h2>
          <div className="ml-nut-sub">{basis}</div>
        </div>
        <button
          type="button"
          className="ml-nut-x"
          onClick={onClose}
          aria-label="Close nutrition details"
        >
          <Icon d={ICONS.x} />
        </button>
      </div>

      <div className="ml-nut-body">
        <div className="ml-nut-kcal">
          <b>{Math.round(macros.calories || 0).toLocaleString()}</b>
          <span>kcal</span>
        </div>

        <div className="ml-nut-macros">
          {[
            ["Protein", "protein"],
            ["Carbs", "carbs"],
            ["Fat", "fats"],
          ].map(([label, key]) => (
            <div key={key} className="ml-nut-macro">
              <span>{label}</span>
              <b>
                {fmtMacro(macros[key])}
                <small>g</small>
              </b>
            </div>
          ))}
        </div>

        <div className="ml-nut-sect">
          <div className="ml-nut-sect-h">
            <span className="ml-nut-eyebrow">Micronutrients</span>
            <i>{MICRO_RDI_SOURCE} adult RDA</i>
          </div>
          {MICRO_KEYS.map((key) => {
            const meta = MICRO_NUTRIENTS[key];
            const amount = amounts.get(key);
            const unitLabel = MICRO_UNIT_LABEL[meta.unit] || meta.unit;
            const target = microTarget(key, profile);
            const pct =
              amount != null && target ? (amount / target) * 100 : null;
            const pctLabel =
              pct === null
                ? ""
                : pct > 0 && pct < 1
                  ? "<1%"
                  : `${Math.round(pct)}%`;
            return (
              <div
                key={key}
                className={`ml-nut-row${amount == null ? " is-missing" : ""}`}
              >
                <span>{meta.label}</span>
                <b>
                  {amount == null ? (
                    "—"
                  ) : (
                    <>
                      {fmtMicro(amount)}
                      <small>{unitLabel}</small>
                    </>
                  )}
                </b>
                <i>{pctLabel}</i>
              </div>
            );
          })}
          {missing > 0 && missing < MICRO_KEYS.length && (
            <p className="ml-nut-miss">
              A dash means this food does not report that nutrient.
            </p>
          )}
        </div>

        <p className="ml-nut-foot">
          {micros?.values?.length
            ? meal.micros?.verified
              ? "From composition tables"
              : "Partly estimated from ingredients"
            : "This food has no micronutrient profile, so only energy and macros are known"}
          {". "}Values for {basis}.
        </p>
      </div>
    </dialog>
  );
}

/* ------------------------------------------------------------------ */
/* EntryRow — one logged food inside a slot.                          */
/* ------------------------------------------------------------------ */

function EntryRow({ entry, onUpdateQuantity, onDelete }) {
  const logged = entryMacros(entry);
  const q = logged.quantity;
  const tP = logged.protein;
  const tC = logged.carbs;
  const tF = logged.fats;
  const tK = Math.round(logged.calories);
  // Same resolution the day's totals use, so "no micros" here means the entry
  // really contributed nothing to the board — not that its snapshot was skipped.
  const micros = resolveEntryMicros(entry);
  const microValues = new Map(
    (Array.isArray(micros?.values) ? micros.values : []).map((value) => [
      String(value.key).toLowerCase(),
      Number(value.amount) || 0,
    ]),
  );
  const hasMicros = microValues.size > 0;
  const [showMicros, setShowMicros] = useState(false);

  return (
    <div className="ml-entry">
      {/* The quantity lives in the stepper and the calories at the row's end;
          repeating them here only made the name cell two lines tall. The
          serving size stays in the nutrition label, one tap away. */}
      <span className="ml-entry-name">{toTitleCase(entry.mealName)}</span>

      {/* Macros, then calories, then micros — one nutrition block. The narrow
          layout folds the same three items into two columns. */}
      <span className="ml-meta">
        <span className="ml-chips" title={`Total for ×${q}`}>
          <span>{fmtMacro(tP)}P</span>
          <span>{fmtMacro(tC)}C</span>
          <span>{fmtMacro(tF)}F</span>
        </span>

        <span className="ml-kcal">
          {tK.toLocaleString()}
          <small>kcal</small>
        </span>

        {hasMicros ? (
          <button
            type="button"
            className={`ml-micro-toggle${showMicros ? " is-open" : ""}`}
            onClick={() => setShowMicros((open) => !open)}
            aria-expanded={showMicros}
            aria-controls={`entry-micros-${entry._id}`}
            title={`Micronutrients in ${toTitleCase(entry.mealName)}`}
          >
            Micros
            <span className="ml-micro-toggle-chev" aria-hidden="true">
              <Icon d={ICONS.chevD} />
            </span>
          </button>
        ) : (
          <span
            className="ml-micro-none"
            title="No micronutrient profile for this food, so it adds nothing to the day's micros"
          >
            no micros
          </span>
        )}
      </span>

      <div className="ml-step">
        <button
          type="button"
          onClick={() => onUpdateQuantity(entry._id, Math.max(0.5, q - 0.5))}
          aria-label={`Decrease quantity of ${toTitleCase(entry.mealName)}`}
        >
          −
        </button>
        <input
          type="number"
          step="0.5"
          min="0.5"
          value={entry.quantity}
          onChange={(e) =>
            onUpdateQuantity(entry._id, parseFloat(e.target.value))
          }
          aria-label={`Quantity of ${toTitleCase(entry.mealName)}`}
        />
        <button
          type="button"
          onClick={() => onUpdateQuantity(entry._id, q + 0.5)}
          aria-label={`Increase quantity of ${toTitleCase(entry.mealName)}`}
        >
          +
        </button>
      </div>

      <button
        type="button"
        onClick={() => onDelete(entry._id)}
        aria-label={`Delete ${toTitleCase(entry.mealName)}`}
        className="ml-iconbtn ml-del"
        title="Delete entry"
      >
        <Icon d={ICONS.trash} />
      </button>

      {/* The entry's own six values, scaled to the quantity logged. Kept out of
          the collapsed row so the ledger still scans as a food list. */}
      {showMicros && (
        <div className="ml-entry-micro-wrap" id={`entry-micros-${entry._id}`}>
          <div className="ml-entry-micro-head">
            <span>
              {micros?.verified ? "Verified profile" : "Estimated profile"}
            </span>
            <span>this entry · ×{q}</span>
          </div>
          <div className="ml-entry-micro-grid">
            {MICRO_KEYS.map((key) => {
              const amount = microValues.get(key);
              const meta = MICRO_NUTRIENTS[key];
              const unit = MICRO_UNIT_LABEL[meta.unit] || meta.unit;
              return (
                <div key={key} className="ml-entry-micro-cell">
                  <span className="ml-entry-micro-l">
                    {meta.short || meta.label}
                  </span>
                  <span
                    className={`ml-entry-micro-v${amount === undefined ? " is-blank" : ""}`}
                  >
                    {amount === undefined ? (
                      "—"
                    ) : (
                      <>
                        {fmtMicro(amount)}
                        <small>{unit}</small>
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* LedgerSection — one collapsible meal slot of the day log.          */
/* ------------------------------------------------------------------ */

/* A glyph per slot, drawn as the food the slot is for rather than the hour it
   happens at: a sun and a moon say when you ate, not what, and they collapse
   into near-identical dots at the 14px this renders at. A cup, a bowl, an
   apple and cutlery stay distinguishable at that size. Keyed in MEAL_TYPES
   order so the object reads the way a day does. */
const SLOT_ICONS = {
  /* Cup with steam — the morning cup. */
  breakfast: (
    <>
      <path d="M17 8h1a3 3 0 0 1 0 6h-1" />
      <path d="M3 8h14v6a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" />
      <path d="M6 2v2M10 2v2M14 2v2" />
    </>
  ),
  /* A filled bowl: rim, body, and the mound of food above it. */
  lunch: (
    <>
      <path d="M3.6 10.8h16.8" />
      <path d="M4.2 10.8a7.8 7.8 0 0 0 15.6 0" />
      <path d="M8.2 8.2c.9-1.4 2.3-2.2 3.8-2.2s2.9.8 3.8 2.2" />
    </>
  ),
  /* An apple — the one slot that is a snack by nature, not a sitting. */
  snacks: (
    <>
      <path d="M12 8.4c-1.1-1.1-3.1-1.3-4.4-.2-1.5 1.2-1.2 3.8.1 5.9 1.2 2 2.8 3.6 4.3 4.2 1.5-.6 3.1-2.2 4.3-4.2 1.3-2.1 1.6-4.7.1-5.9-1.3-1.1-3.3-.9-4.4.2z" />
      <path d="M12 8.4V4.8" />
      <path d="M12.2 5.8c.9-1.5 2.3-2.1 3.8-1.9-.3 1.5-1.6 2.5-3.8 2.3" />
    </>
  ),
  /* Fork and knife: the one slot that is a meal at a table. */
  dinner: (
    <>
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" />
    </>
  ),
};

function LedgerSection({
  slot,
  label,
  entries,
  open,
  onToggle,
  onAdd,
  onUpdateQuantity,
  onDelete,
}) {
  const totals = entries.reduce(
    (acc, e) => {
      const logged = entryMacros(e);
      acc.kcal += logged.calories;
      acc.p += logged.protein;
      acc.c += logged.carbs;
      acc.f += logged.fats;
      return acc;
    },
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
  const has = entries.length > 0;
  const expanded = has && open;
  // Share of the meal's calories from each macro: 4/4/9 kcal per gram.
  // Stored food calories don't always equal that sum, so anything left over
  // gets a neutral "other" slice instead of being folded into the macros.
  const macroCals = totals.p * 4 + totals.c * 4 + totals.f * 9;
  const otherKcal = Math.max(0, totals.kcal - macroCals);
  const splitTitle = [
    `P ${Math.round(totals.p * 4)} kcal`,
    `C ${Math.round(totals.c * 4)} kcal`,
    `F ${Math.round(totals.f * 9)} kcal`,
    otherKcal >= 1 ? `Unaccounted ${Math.round(otherKcal)} kcal` : null,
    macroCals > totals.kcal + 1
      ? `Macros imply ${Math.round(macroCals)} kcal vs ${Math.round(totals.kcal)} stored`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      className={`ml-slot${has ? "" : " is-empty"}${expanded ? " is-open" : ""}`}
    >
      <div className="ml-slot-head">
        <button
          type="button"
          className="ml-slot-toggle"
          aria-expanded={has ? expanded : undefined}
          aria-controls={has ? `slot-${slot}` : undefined}
          onClick={has ? onToggle : onAdd}
        >
          <span className="ml-chev" aria-hidden="true">
            <Icon d={ICONS.chevR} />
          </span>
          <span className="ml-slot-ico" aria-hidden="true">
            <Icon d={SLOT_ICONS[slot]} />
          </span>
          <span className="ml-slot-id">
            <span className="ml-slot-name">{label}</span>
            {has && (
              <span className="ml-slot-count">
                {entries.length} {entries.length === 1 ? "item" : "items"}
              </span>
            )}
          </span>
          {has && (
            <span className="ml-slot-nums">
              <span
                className="ml-slot-macros"
                title="Protein · carbohydrates · fats, in grams"
                aria-label={`Protein ${fmtMacro(totals.p)} grams, carbohydrates ${fmtMacro(totals.c)} grams, fats ${fmtMacro(totals.f)} grams${otherKcal >= 1 ? `, ${Math.round(otherKcal)} calories unaccounted` : ""}`}
              >
                <span className="ml-macro is-p">
                  <i>P</i>
                  <b>{fmtMacro(totals.p)}</b>
                </span>
                <span className="ml-macro is-c">
                  <i>C</i>
                  <b>{fmtMacro(totals.c)}</b>
                </span>
                <span className="ml-macro is-f">
                  <i>F</i>
                  <b>{fmtMacro(totals.f)}</b>
                </span>
              </span>
              {(macroCals > 0 || totals.kcal > 0) && (
                <span
                  className="ml-slot-split"
                  aria-hidden="true"
                  title={splitTitle}
                >
                  {totals.p > 0 && (
                    <i className="seg-p" style={{ flexGrow: totals.p * 4 }} />
                  )}
                  {totals.c > 0 && (
                    <i className="seg-c" style={{ flexGrow: totals.c * 4 }} />
                  )}
                  {totals.f > 0 && (
                    <i className="seg-f" style={{ flexGrow: totals.f * 9 }} />
                  )}
                  {otherKcal >= 1 && (
                    <i className="seg-o" style={{ flexGrow: otherKcal }} />
                  )}
                </span>
              )}
              <span className="ml-slot-kcal">
                <b>{Math.round(totals.kcal).toLocaleString()}</b>
                <small>kcal</small>
              </span>
            </span>
          )}
        </button>
        <button
          type="button"
          className={`ml-slot-add${has ? "" : " is-labeled"}`}
          onClick={onAdd}
          aria-label={`Add food to ${label}`}
          title={`Add to ${label}`}
        >
          <Icon d={ICONS.plus} />
          {!has && <span>Add food</span>}
        </button>
      </div>

      {expanded && (
        <div className="ml-entries" id={`slot-${slot}`}>
          {entries.map((entry) => (
            <EntryRow
              key={entry._id}
              entry={entry}
              onUpdateQuantity={onUpdateQuantity}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                               */
/* ------------------------------------------------------------------ */

export default function MealTrackingPage() {
  const { user, checkAuth } = useAuth();
  const [dailyLog, setDailyLog] = useState(null);
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  // Search-first logging: the slot is a default, not a prerequisite. It is
  // suggested from the clock and stays editable in the log bar.
  const [selectedMealType, setSelectedMealType] = useState(() => {
    // A link from Today names the slot it wants filled (?slot=dinner);
    // otherwise the clock suggests one. The value stays editable either way.
    const requested =
      typeof window === "undefined"
        ? null
        : new URLSearchParams(window.location.search).get("slot");
    if (MEAL_TYPES.includes(requested)) return requested;
    const hour = new Date().getHours();
    return hour < 11 ? "breakfast" : hour < 16 ? "lunch" : "dinner";
  });
  const [selectedMeal, setSelectedMeal] = useState("");
  const [quantity, setQuantity] = useState(1);
  // Which food's full label is open, by id: picking another food closes it by
  // itself, and a cleared selection can never reopen a stale one.
  const [nutritionFor, setNutritionFor] = useState(null);
  const [openSlots, setOpenSlots] = useState(() =>
    Object.fromEntries(MEAL_TYPES.map((type) => [type, true])),
  );
  const [mealSearch, setMealSearch] = useState("");
  const [showMealDropdown, setShowMealDropdown] = useState(false);
  // Which side of the field the list has room for. Measured when it opens, not
  // on every render: the answer only changes when the field moves.
  const [dropUp, setDropUp] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  // Research-backed: MacroFactor-style Consumed ↔ Remaining toggle —
  // remaining is the default because it helps plan the rest of the day.
  const [macroView, setMacroView] = useState("remaining");
  // Recently logged foods float to the top of search (persisted locally).
  const [recentIds, setRecentIds] = useState(() => {
    try {
      if (typeof localStorage === "undefined") return [];
      const raw = JSON.parse(localStorage.getItem("ng-recent-meals") || "[]");
      return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  // The create / edit / quick-add sheet. Kept as one state object so the mode
  // and the food it targets can never disagree.
  const [foodSheet, setFoodSheet] = useState(null);
  const searchInputRef = useRef(null);
  const qtyInputRef = useRef(null);
  const submitRef = useRef(null);
  const [currentDate, setCurrentDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );

  // Designed feedback — replaces native alert()/confirm() everywhere.
  const pushToast = (message, tone = "success", action = null, ttl = 5000) => {
    const id = ++toastSeq;
    setToasts((prev) => [...prev, { id, message, tone, ...action }]);
    if (ttl > 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, ttl);
    }
  };
  const dismissToast = (id) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  // Recently logged foods float to the top of search; the list is small and
  // local, so a storage failure only costs the ordering, never the action.
  const rememberMeal = (id) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      try {
        localStorage.setItem("ng-recent-meals", JSON.stringify(next));
      } catch {
        /* private mode — recency just won't persist */
      }
      return next;
    });
  };

  // Refresh user data when component mounts or becomes visible
  useEffect(() => {
    checkAuth();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkAuth();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showMealDropdown && !event.target.closest(".ml-dd-anchor")) {
        setShowMealDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMealDropdown]);

  // Keyboard accelerators: "/" or Ctrl/Cmd+K focuses search, Esc steps back out.
  useEffect(() => {
    const handleShortcuts = (event) => {
      const target = event.target;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement;

      if (
        (event.key === "k" || event.key === "K") &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (event.key === "Escape") {
        if (showMealDropdown) {
          setShowMealDropdown(false);
          searchInputRef.current?.focus();
        } else if (document.activeElement === qtyInputRef.current) {
          searchInputRef.current?.focus();
        } else if (document.activeElement === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", handleShortcuts);
    return () => window.removeEventListener("keydown", handleShortcuts);
  }, [showMealDropdown]);

  const fetchDailyLog = async () => {
    try {
      const res = await fetch(`/api/daily-log?date=${currentDate}`);
      const data = await res.json();
      setDailyLog(data.dailyLog);
    } catch (error) {
      console.error("Error fetching daily log:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMeals = async () => {
    try {
      const res = await fetch("/api/meals");
      const data = await res.json();
      // Sort meals alphabetically by name
      const sortedMeals = data.meals.sort((a, b) =>
        a.name.localeCompare(b.name),
      );
      setMeals(sortedMeals);
    } catch (error) {
      console.error("Error fetching meals:", error);
    }
  };

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchDailyLog();
      fetchMeals();
    }
  }, [user, currentDate]);

  const handleAddMeal = async (e) => {
    e.preventDefault();

    if (!selectedMeal || !(parseFloat(quantity) > 0)) {
      pushToast(
        "Pick a meal from the search list and set a quantity above 0.",
        "error",
      );
      return;
    }
    if (submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/daily-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealId: selectedMeal,
          quantity: parseFloat(quantity),
          mealType: selectedMealType,
          date: currentDate,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDailyLog(data.dailyLog);
        const addedName = meals.find((m) => m._id === selectedMeal)?.name;
        const addedId = selectedMeal;
        setSelectedMeal("");
        rememberMeal(addedId);
        setQuantity(1);
        setMealSearch("");
        setShowMealDropdown(false);
        pushToast(
          `${toTitleCase(addedName || "Meal")} added to ${selectedMealType}.`,
          "success",
        );
        searchInputRef.current?.focus();
      } else {
        const data = await res.json();
        pushToast(data.error || "Couldn't add that meal. Try again.", "error");
      }
    } catch (error) {
      console.error("Error adding meal:", error);
      pushToast(
        "Couldn't reach the server. Check your connection and retry.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateQuantity = async (entryId, newQuantity) => {
    const qty = parseFloat(newQuantity);

    if (isNaN(qty) || qty <= 0) {
      pushToast(
        "Quantity has to be at least 0.5. Adjusted back for you.",
        "error",
      );
      return;
    }

    try {
      const res = await fetch(`/api/daily-log/${entryId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quantity: qty,
          date: currentDate,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setDailyLog(data.dailyLog);
      } else {
        const data = await res.json();
        console.error("Update failed:", data);
        pushToast(
          data.error || "Couldn't update that entry. Try again.",
          "error",
        );
      }
    } catch (error) {
      console.error("Error updating quantity:", error);
      pushToast(
        "Couldn't reach the server. Check your connection and retry.",
        "error",
      );
    }
  };

  const handleDeleteEntry = async (entryId) => {
    const snapshot = dailyLog;
    const entry = dailyLog?.meals?.find((m) => m._id === entryId);
    if (!entry) return;

    // Optimistic remove — the Undo toast is the safety net, not a dialog.
    setDailyLog({
      ...dailyLog,
      meals: dailyLog.meals.filter((m) => m._id !== entryId),
    });

    try {
      const res = await fetch(`/api/daily-log/${entryId}?date=${currentDate}`, {
        method: "DELETE",
      });

      if (res.ok) {
        const data = await res.json();
        setDailyLog(data.dailyLog);
        pushToast(`${toTitleCase(entry.mealName)} removed.`, "success", {
          actionLabel: "Undo",
          onAction: () => {
            const restore = async () => {
              try {
                const res = await fetch("/api/daily-log", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    mealId: entry.meal?._id || entry.meal,
                    quantity: entry.quantity,
                    mealType: entry.mealType,
                    date: currentDate,
                  }),
                });
                if (res.ok) {
                  const data = await res.json();
                  setDailyLog(data.dailyLog);
                } else {
                  setDailyLog(snapshot);
                  pushToast(
                    "Couldn't restore it. Your log is back as it was.",
                    "error",
                  );
                }
              } catch (error) {
                console.error("Error restoring entry:", error);
                setDailyLog(snapshot);
                pushToast(
                  "Couldn't reach the server. Your log is back as it was.",
                  "error",
                );
              }
            };
            restore();
          },
        });
      } else {
        const data = await res.json();
        console.error("Delete failed:", data);
        setDailyLog(snapshot);
        pushToast(
          data.error || "Couldn't remove that entry. Try again.",
          "error",
        );
      }
    } catch (error) {
      console.error("Error deleting entry:", error);
      setDailyLog(snapshot);
      pushToast("Couldn't reach the server. Nothing was deleted.", "error");
    }
  };

  const getMealsByType = (type) => {
    if (!dailyLog) return [];
    return dailyLog.meals.filter((entry) => entry.mealType === type);
  };

  if (loading) {
    return <MealSkeleton />;
  }

  const totalMacros = dailyLog?.totalMacros || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  };

  // Rolled up from the entry snapshots, so editing a food later never rewrites
  // what this day recorded.
  const microRollup = rollupEntryMicros(dailyLog?.meals || []);

  // Per-user daily goals (editable on the profile page)
  const goals = user?.macroGoals || FALLBACK_MACRO_GOALS;

  // Selected-date info
  const [selY, selM, selD] = currentDate.split("-").map(Number);
  const selDate = new Date(selY, selM - 1, selD);
  const selectedIsToday = isToday(selDate);
  // Named in the create sheet so "Save & log" cannot back-date in silence.
  const selectedDateLabel = selectedIsToday
    ? "today"
    : format(
        selDate,
        selDate.getFullYear() === new Date().getFullYear()
          ? "EEE, d MMM"
          : "d MMM yyyy",
      );

  const mealCount = dailyLog?.meals?.length || 0;
  const daySummary = `${mealCount} ${mealCount === 1 ? "entry" : "entries"} logged`;
  const shiftDay = (delta) => {
    const base = new Date(selY, selM - 1, selD);
    base.setDate(base.getDate() + delta);
    setCurrentDate(format(base, "yyyy-MM-dd"));
  };
  const toggleSlot = (slot) =>
    setOpenSlots((prev) => ({ ...prev, [slot]: !prev[slot] }));
  const focusSlot = (type) => {
    setSelectedMealType(type);
    setShowMealDropdown(true);
    requestAnimationFrame(() => searchInputRef.current?.focus());
  };

  const openFoodSheet = (options) => {
    setShowMealDropdown(false);
    setFoodSheet(options);
  };

  const openDropdown = () => {
    const anchor = searchInputRef.current?.closest(".ml-dd-anchor");
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      // Flip only when below is genuinely cramped and above is roomier, so a
      // desktop list keeps opening downward.
      setDropUp(below < 340 && rect.top > below);
    }
    setShowMealDropdown(true);
  };

  // One place to reconcile what the sheet did: the library changed either way,
  // and a log or a delete also moves the day or the recent list.
  const handleFoodDone = (result) => {
    setFoodSheet(null);
    const label = toTitleCase(result.name || "Food");

    if (result.deleted) {
      if (selectedMeal === result.mealId) {
        setSelectedMeal("");
        setMealSearch("");
      }
      setRecentIds((prev) => {
        const next = prev.filter((id) => id !== result.mealId);
        try {
          localStorage.setItem("ng-recent-meals", JSON.stringify(next));
        } catch {
          /* private mode — recency just won't persist */
        }
        return next;
      });
      fetchMeals();
      pushToast(
        `${label} deleted. Days it was logged keep their own numbers.`,
        "success",
      );
      // The trigger that opened the sheet is gone with the row; without this
      // the caret lands on the document body.
      requestAnimationFrame(() => searchInputRef.current?.focus());
      return;
    }

    if (result.dailyLog) setDailyLog(result.dailyLog);
    fetchMeals();

    if (result.logged) {
      if (result.meal?._id) rememberMeal(result.meal._id);
      pushToast(
        `${label} added to ${result.slot || selectedMealType}.`,
        "success",
      );
      requestAnimationFrame(() => searchInputRef.current?.focus());
      return;
    }

    if (result.edited) {
      // An edit is not a pick: only refresh the field if the edited food is the
      // one already selected, so a rename can't silently swap the log target.
      if (selectedMeal === result.meal?._id)
        setMealSearch(toTitleCase(result.meal.name));
      requestAnimationFrame(() => searchInputRef.current?.focus());
    } else if (result.meal?._id) {
      // Saved without logging: load it into the log bar so the remaining step
      // is the one visible button, not another search.
      setSelectedMeal(result.meal._id);
      setMealSearch(toTitleCase(result.meal.name));
      requestAnimationFrame(() => qtyInputRef.current?.focus());
    }

    pushToast(`${label} saved to your foods.`, "success");
  };

  const recentSet = new Set(recentIds);
  // Personal history first (recent picks, in recency order), then A–Z —
  // returning users can re-log a familiar food without full-db hunting.
  const filteredMeals = (() => {
    const q = mealSearch.toLowerCase();
    const hit = meals.filter((meal) => meal.name.toLowerCase().includes(q));
    const rank = new Map(recentIds.map((id, i) => [id, i]));
    return [...hit].sort((a, b) => {
      const ra = rank.has(a._id) ? rank.get(a._id) : Infinity;
      const rb = rank.has(b._id) ? rank.get(b._id) : Infinity;
      return ra - rb;
    });
  })();

  // What the keyboard actually walks: the rows on screen, then the two actions
  // pinned under them. Bounded to the visible slice so ArrowDown can never
  // highlight a row that was cut off at 30.
  const searchTerm = mealSearch.trim();
  const visibleMeals = filteredMeals.slice(0, 30);
  const menuSize = visibleMeals.length + 2;

  const pickMeal = (meal) => {
    setSelectedMeal(meal._id);
    setMealSearch(toTitleCase(meal.name));
    setShowMealDropdown(false);
    qtyInputRef.current?.focus();
  };

  const runMenuItem = (index) => {
    if (index < visibleMeals.length) {
      const meal = visibleMeals[index];
      if (meal) pickMeal(meal);
      return;
    }
    if (index === visibleMeals.length) {
      openFoodSheet({ mode: "create", name: searchTerm });
      return;
    }
    openFoodSheet({ mode: "quick" });
  };

  // Live preview of the picked-but-unsaved entry. It only tints the Daily
  // targets rail — the log below stays committed until "Add entry" succeeds.
  const previewQty = parseFloat(quantity);
  const previewMeal = selectedMeal
    ? meals.find((meal) => meal._id === selectedMeal)
    : null;
  const previewMacros =
    previewMeal?.macros && previewQty > 0
      ? calculateEntryMacros(previewMeal, previewQty)
      : null;
  // Scaled to the picked quantity, like the kcal and macros beside it, so the
  // preview answers "what does this add?" rather than "what is one serving?".
  const previewMicros =
    previewMeal && previewQty > 0
      ? calculateEntryMicros(previewMeal, previewQty)
      : null;
  const previewing = Boolean(previewMacros);
  const previewOf = (key) => previewMacros?.[key] || 0;
  const displayedCalories = totalMacros.calories + previewOf("calories");

  return (
    <>
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
      <div
        className="mrd meal brand-page ng-container"
        style={{ padding: "32px var(--layout-gutter) 56px" }}
      >
        {/* Page head — title block left, day navigator right */}
        <div className="ml-head m-in">
          <div style={{ minWidth: 0 }}>
            <p className="ml-kicker">Nutrition · Meal log</p>
            <h1 className="ml-title">Meals</h1>
            <p className="ml-sub">
              {selectedIsToday ? "Today" : format(selDate, "EEEE, MMMM d")} ·{" "}
              <b>{daySummary}</b>
              {previewing && (
                <>
                  {" "}
                  ·{" "}
                  <b>
                    {Math.round(previewOf("calories")).toLocaleString()} kcal
                    preview
                  </b>
                </>
              )}
            </p>
          </div>

          <div className="ml-nav" role="group" aria-label="Change day">
            <button
              type="button"
              className="ml-nav-btn"
              onClick={() => shiftDay(-1)}
              aria-label="Previous day"
              title="Previous day"
            >
              <Icon d={ICONS.chevL} />
            </button>

            <div className="ml-date">
              <span
                className={`ml-status${selectedIsToday ? " is-today" : ""}`}
              >
                <i aria-hidden="true" />
                {selectedIsToday ? "Today" : "Viewing"}
              </span>
              <span className="ml-datestr">
                {format(selDate, "EEE, MMM d")}
              </span>
              <span className="ml-datewrap">
                <Icon d={ICONS.calendar} className="m-ic" />
                <input
                  type="date"
                  value={currentDate}
                  onChange={(e) =>
                    e.target.value && setCurrentDate(e.target.value)
                  }
                  aria-label="Select date"
                />
              </span>
            </div>

            <button
              type="button"
              className="ml-nav-btn"
              onClick={() => shiftDay(1)}
              aria-label="Next day"
              title="Next day"
            >
              <Icon d={ICONS.chevR} />
            </button>

            {!selectedIsToday && (
              <button
                type="button"
                className="ml-nav-today"
                onClick={() => setCurrentDate(format(new Date(), "yyyy-MM-dd"))}
              >
                Today
              </button>
            )}
          </div>
        </div>

        {/* Targets — one strip, four columns. The only place the numbers live. */}
        <section className="ml-targets m-in" aria-label="Daily targets">
          <div className="ml-targets-h">
            <span className="ml-eyebrow">Daily targets</span>
            <div
              className="ml-seg"
              role="group"
              aria-label="Macro breakdown view"
            >
              {["consumed", "remaining"].map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={macroView === v}
                  className={macroView === v ? "on" : ""}
                  onClick={() => setMacroView(v)}
                >
                  {v === "consumed" ? "Eaten" : "Left"}
                </button>
              ))}
            </div>
          </div>
          <div className="ml-cols">
            <TargetCol
              label="Calories"
              macroKey="calories"
              value={totalMacros.calories}
              goal={goals.calories}
              preview={previewOf("calories")}
              mode={macroView}
            />
            <TargetCol
              label="Protein"
              macroKey="protein"
              value={totalMacros.protein}
              goal={goals.protein}
              preview={previewOf("protein")}
              mode={macroView}
            />
            <TargetCol
              label="Carbs"
              macroKey="carbs"
              value={totalMacros.carbs}
              goal={goals.carbs}
              preview={previewOf("carbs")}
              mode={macroView}
            />
            <TargetCol
              label="Fats"
              macroKey="fats"
              value={totalMacros.fats}
              goal={goals.fats}
              preview={previewOf("fats")}
              mode={macroView}
            />
          </div>
        </section>

        {/* Micronutrients — derived from the entries above, never stored.
              Shown on any day with food, including a day whose foods have no
              profiles: the six labels are how someone learns what is tracked,
              and a hidden board reads as a missing feature. */}
        {microRollup.totalEntries > 0 && (
          <MicroPanel rollup={microRollup} profile={user?.profile} />
        )}

        {/* Log bar — search first, slot assigned before it is logged. */}
        <section
          className={`ml-log m-in${showMealDropdown ? " m-dd-open" : ""}`}
          aria-label="Log food"
        >
          <div className="ml-log-h">
            <span className="ml-eyebrow">Log food</span>
            <span className="ml-hint">↑↓ to browse · Enter to add</span>
          </div>

          <form onSubmit={handleAddMeal}>
            <div className="ml-form">
              <div
                className={`ml-dd-anchor ml-search${previewMacros ? " is-picked" : ""}`}
              >
                <span className="ml-search-ico" aria-hidden="true">
                  <Icon d={ICONS.search} />
                </span>
                <input
                  id="m-search"
                  type="text"
                  ref={searchInputRef}
                  autoComplete="off"
                  value={mealSearch}
                  onChange={(e) => {
                    // Editing the text means searching again — drop any
                    // picked meal so the input is a single source of truth.
                    setSelectedMeal("");
                    setMealSearch(e.target.value);
                    openDropdown();
                    setActiveIdx(0);
                  }}
                  onFocus={(e) => {
                    openDropdown();
                    // Revisiting a picked meal: select-all so typing or one
                    // backspace replaces it cleanly.
                    if (selectedMeal) e.target.select();
                  }}
                  role="combobox"
                  aria-expanded={showMealDropdown}
                  aria-controls="m-food-panel"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    showMealDropdown && activeIdx < visibleMeals.length
                      ? `m-food-${activeIdx}`
                      : undefined
                  }
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      if (!showMealDropdown) {
                        openDropdown();
                        setActiveIdx(0);
                      } else {
                        setActiveIdx((i) => Math.min(i + 1, menuSize - 1));
                      }
                      return;
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setActiveIdx((i) => Math.max(i - 1, 0));
                      return;
                    }
                    if (e.key === "Enter") {
                      // With a food already picked and the list closed, Enter
                      // belongs to the form (it adds the entry).
                      if (selectedMeal && !showMealDropdown) return;
                      e.preventDefault();
                      if (!showMealDropdown) {
                        openDropdown();
                        setActiveIdx(0);
                        return;
                      }
                      runMenuItem(Math.min(activeIdx, menuSize - 1));
                    }
                  }}
                  placeholder="Search foods…"
                  aria-label="Search foods"
                  required={!selectedMeal}
                />{" "}
                {previewMeal && previewMacros ? (
                  <button
                    type="button"
                    className="ml-nut-btn"
                    onClick={() => {
                      setShowMealDropdown(false);
                      setNutritionFor(previewMeal._id);
                    }}
                    aria-haspopup="dialog"
                    aria-label={`Nutrition details for ${toTitleCase(previewMeal.name)}`}
                  >
                    <Icon d={ICONS.info} />
                    <span>Nutrition</span>
                  </button>
                ) : (
                  <span className="ml-kbd" aria-hidden="true">
                    /
                  </span>
                )}
                {showMealDropdown && (
                  <div
                    className={`m-dd${dropUp ? " is-up" : ""}`}
                    id="m-food-panel"
                    data-lenis-prevent="true"
                  >
                    {visibleMeals.length > 0 ? (
                      <div
                        id="m-food-list"
                        role="listbox"
                        aria-label="Matching foods"
                      >
                        {visibleMeals.map((meal, idx) => (
                          <div
                            key={meal._id}
                            id={`m-food-${idx}`}
                            role="option"
                            aria-selected={activeIdx === idx}
                            tabIndex={-1}
                            onMouseEnter={() => setActiveIdx(idx)}
                            onClick={() => pickMeal(meal)}
                            className={`m-dd-item${activeIdx === idx ? " is-active" : ""}${selectedMeal === meal._id ? " is-picked" : ""}`}
                          >
                            <span className="m-dd-main">
                              <span className="m-dd-name">
                                {toTitleCase(meal.name)}
                              </span>
                              <span className="m-dd-sub">
                                {meal.servingSize} · {meal.macros?.protein || 0}
                                P · {meal.macros?.carbs || 0}C ·{" "}
                                {meal.macros?.fats || 0}F
                              </span>
                            </span>
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                flex: "none",
                              }}
                            >
                              {recentSet.has(meal._id) && (
                                <span className="m-dd-recent">Recent</span>
                              )}
                              <span className="m-dd-kcal m-num">
                                {meal.macros?.calories || 0} kcal
                              </span>
                              {/* Only reachable for a food this user made: the
                                    API never returns someone else's private food. */}
                              {meal.isPrivate && (
                                <button
                                  type="button"
                                  className="m-dd-edit"
                                  aria-label={`Edit ${toTitleCase(meal.name)}`}
                                  title="Edit this food"
                                  onClick={(event) => {
                                    // The row's own click picks the food;
                                    // editing is a separate action here.
                                    event.stopPropagation();
                                    openFoodSheet({ mode: "edit", meal });
                                  }}
                                >
                                  <Icon d={ICONS.pencil} />
                                </button>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="m-dd-empty" role="status">
                        No food matches
                        {searchTerm ? ` “${searchTerm}”` : " your search"}.
                      </p>
                    )}

                    {filteredMeals.length > visibleMeals.length && (
                      <p className="m-dd-more">
                        Showing {visibleMeals.length} of {filteredMeals.length}{" "}
                        — keep typing to narrow.
                      </p>
                    )}

                    {/* A food that isn't in the library is not a dead end:
                          it can be saved for next time, or counted once. The
                          footer stays pinned so the way out never scrolls
                          away behind 30 results. */}
                    <div className="m-dd-foot">
                      <button
                        type="button"
                        id="m-food-create"
                        className={`m-dd-act${activeIdx === visibleMeals.length ? " is-active" : ""}`}
                        onMouseEnter={() => setActiveIdx(visibleMeals.length)}
                        onClick={() =>
                          openFoodSheet({ mode: "create", name: searchTerm })
                        }
                      >
                        <span className="m-dd-act-ico" aria-hidden="true">
                          <Icon d={ICONS.plus} />
                        </span>
                        <span className="m-dd-act-main">
                          <span className="m-dd-act-name">
                            {searchTerm
                              ? `Create “${searchTerm}”`
                              : "Create a food"}
                          </span>
                          <span className="m-dd-act-sub">
                            Saved to your foods
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        id="m-food-quick"
                        className={`m-dd-act${activeIdx === visibleMeals.length + 1 ? " is-active" : ""}`}
                        onMouseEnter={() =>
                          setActiveIdx(visibleMeals.length + 1)
                        }
                        onClick={() => openFoodSheet({ mode: "quick" })}
                      >
                        <span className="m-dd-act-ico" aria-hidden="true">
                          <Icon d={ICONS.zap} />
                        </span>
                        <span className="m-dd-act-main">
                          <span className="m-dd-act-name">Quick add</span>
                          <span className="m-dd-act-sub">
                            Counted once, this day only
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="ml-qty">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.max(0.5, (parseFloat(q) || 0) - 0.5),
                    )
                  }
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <input
                  id="m-qty"
                  type="number"
                  ref={qtyInputRef}
                  step="0.5"
                  min="0.5"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      submitRef.current?.click();
                    }
                  }}
                  aria-label="Quantity"
                  required
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => (parseFloat(q) || 0) + 0.5)}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <div className="ml-slotwrap">
                <select
                  id="m-type"
                  value={selectedMealType}
                  onChange={(e) => setSelectedMealType(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      searchInputRef.current?.focus();
                    }
                  }}
                  aria-label="Meal slot"
                  title="Meal slot"
                >
                  {MEAL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {SLOT_LABEL[type]}
                    </option>
                  ))}
                </select>
                <span className="ml-selchev" aria-hidden="true">
                  <Icon d={ICONS.chevD} />
                </span>
              </div>

              <div className="ml-addwrap">
                <button
                  type="submit"
                  ref={submitRef}
                  disabled={submitting}
                  className="m-btn m-btn-primary"
                >
                  <Icon d={ICONS.plus} />
                  {submitting ? "Adding…" : "Add entry"}
                </button>
              </div>
            </div>

            {/* The trigger sits inside the field, so the sheet it opens is
                  attached to the food named there and the card gains no row. */}
            {previewMeal && previewMacros && (
              <>
                <NutritionDialog
                  open={nutritionFor === previewMeal._id}
                  onClose={() => setNutritionFor(null)}
                  meal={previewMeal}
                  qty={previewQty}
                  macros={previewMacros}
                  micros={previewMicros}
                  profile={user?.profile}
                />
              </>
            )}
          </form>
        </section>

        {/* One sheet for all three ways a food enters the log: created,
              edited, or counted once. Mounted only while open, so its form
              state is always the current food's. */}
        {foodSheet && (
          <FoodSheet
            mode={foodSheet.mode}
            meal={foodSheet.meal || null}
            initialName={foodSheet.name || ""}
            date={currentDate}
            dateLabel={selectedDateLabel}
            mealType={selectedMealType}
            onClose={() => setFoodSheet(null)}
            onDone={handleFoodDone}
          />
        )}

        {/* Day log — one slot per meal, collapsible rows */}
        <section
          className="ml-ledger m-in"
          aria-label="Food logged for this day"
        >
          <div className="ml-ledger-h">
            <span className="ml-eyebrow">Day log</span>
            <span className="ml-ledger-meta">
              {mealCount === 0
                ? "Nothing logged yet"
                : `${mealCount} ${mealCount === 1 ? "entry" : "entries"} · ${Math.round(totalMacros.calories).toLocaleString()} kcal`}
            </span>
          </div>

          {MEAL_TYPES.map((type) => (
            <LedgerSection
              key={type}
              slot={type}
              label={SLOT_LABEL[type]}
              entries={getMealsByType(type)}
              open={openSlots[type]}
              onToggle={() => toggleSlot(type)}
              onAdd={() => focusSlot(type)}
              onUpdateQuantity={handleUpdateQuantity}
              onDelete={handleDeleteEntry}
            />
          ))}
        </section>
      </div>
    </>
  );
}
