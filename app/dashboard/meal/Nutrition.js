import { useEffect, useRef, useState } from "react";
import { toTitleCase } from "@/lib/format";
import {
  MICRO_KEYS,
  MICRO_NUTRIENTS,
  MICRO_RDI_SOURCE,
  microTarget,
} from "@/lib/nutrition/micros";
import { Icon, ICONS } from "./icons";
import { fmtMacro, fmtMicro, MICRO_UNIT_LABEL } from "./format";

/* Semantic macro metadata — accent icon class + bar class per macro. */
const MACRO_META = {
  calories: { icon: ICONS.flame, iconCls: "i-cal", barCls: "b-cal" },
  protein: { icon: ICONS.drumstick, iconCls: "i-pro", barCls: "b-pro" },
  carbs: { icon: ICONS.wheat, iconCls: "i-car", barCls: "b-car" },
  fats: { icon: ICONS.avocado, iconCls: "i-fat", barCls: "b-fat" },
};

export function TargetCol({ label, macroKey, value, goal, preview = 0, mode }) {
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

export function MicroPanel({ rollup, profile }) {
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

export function NutritionDialog({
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
