import { useState, useEffect, useRef } from "react";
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
  carbs: { icon: ICONS.bread, iconCls: "i-car", barCls: "b-car" },
  fats: { icon: ICONS.avocado, iconCls: "i-fat", barCls: "b-fat" },
};

export function DailyTargets({ totals, goals, previewOf }) {
  const [macroView, setMacroView] = useState("remaining");
  return (
    <>
      <div className="ml-targets-h">
        <span className="ml-eyebrow">Daily targets</span>
        <div className="ml-seg" role="group" aria-label="Macro breakdown view">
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
        {Object.keys(MACRO_META).map((key) => (
          <TargetCol
            key={key}
            label={key[0].toUpperCase() + key.slice(1)}
            macroKey={key}
            value={totals[key] ?? 0}
            goal={goals[key] ?? 0}
            preview={previewOf?.(key)}
            mode={macroView}
          />
        ))}
      </div>
    </>
  );
}

function TargetCol({ label, macroKey, value, goal, preview = 0, mode }) {
  const meta = MACRO_META[macroKey];
  const unit = macroKey === "calories" ? "kcal" : "g";

  // Solid segment is food already logged; the ghost segment is the
  // picked-but-unsaved entry, so the strip previews without lying.
  const eaten = value + preview;
  const isOver = value > goal;
  const remaining = goal - eaten;
  const committedPct = goal > 0 ? Math.min((value / goal) * 100, 100) : 0;
  const projectedPct = goal > 0 ? Math.min((eaten / goal) * 100, 100) : 0;
  const ghostPct = Math.max(projectedPct - committedPct, 0);

  const fmtAmount = (n) =>
    macroKey === "calories" ? Math.round(n).toLocaleString() : fmtMacro(n);
  const shown = mode === "remaining" ? Math.max(remaining, 0) : eaten;
  const shownText = fmtAmount(shown);
  const over = remaining < 0;
  const modeWord = mode === "remaining" ? "left" : "eaten";
  const pctOfGoal = goal > 0 ? fmtPct((eaten / goal) * 100) : "—";
  const note = over
    ? fmtAmount(-remaining) + " " + unit + " over"
    : pctOfGoal + " of " + fmtAmount(goal) + " " + unit;

  if (macroKey === "calories") {
    return (
      <div className="ml-col is-cal">
        <div className="ml-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <g transform="rotate(135 50 50)">
              <circle
                cx="50"
                cy="50"
                r="46"
                pathLength="100"
                strokeDasharray="75 100"
              />
              <path
                className="ml-ticks"
                d="M89 50 A39 39 0 1 1 50 11"
                pathLength="75"
                strokeDasharray=".5 2.5"
              />
              {ghostPct > 0 && (
                <circle
                  className="ml-arc"
                  cx="50"
                  cy="50"
                  r="46"
                  pathLength="100"
                  strokeDasharray={projectedPct * 0.75 + " 100"}
                  opacity="0.4"
                />
              )}
              {committedPct > 0 && (
                <circle
                  className={isOver ? "ml-arc is-over" : "ml-arc"}
                  cx="50"
                  cy="50"
                  r="46"
                  pathLength="100"
                  strokeDasharray={committedPct * 0.75 + " 100"}
                />
              )}
            </g>
          </svg>
          <div className="ml-val m-num">
            <Icon d={ICONS.flame} className="ml-flame" />
            {shownText}
            <small>
              {unit} {modeWord}
            </small>
          </div>
        </div>
        <div className={over ? "ml-note is-over" : "ml-note"}>{note}</div>
      </div>
    );
  }

  return (
    <div className={`ml-col ${meta.iconCls}`}>
      <div className="ml-col-lbl">
        <Icon d={meta.icon} className="m-ic" />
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
      <div className={`ml-note${over ? " is-over" : ""}`}>{note}</div>
    </div>
  );
}

/* A share of a target never rounds down to a flat "0%" while something was
   eaten: a trace is still progress. */
const fmtPct = (pct) => (pct > 0 && pct < 1 ? "<1%" : `${Math.round(pct)}%`);

function MicroCell({ nutrientKey, meta, value, profile, emptyDay }) {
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
  const amount = emptyDay ? 0 : value?.amount;
  const targetText = target === null ? null : `${fmtMicro(target)} ${unit}`;
  const pct = amount != null && target ? (amount / target) * 100 : null;
  // Keep a nearly complete ring consistent with the count of targets met.
  const pctLabel =
    pct === null ? null : pct >= 99.5 && pct < 100 ? "<100%" : fmtPct(pct);

  const title = emptyDay
    ? `Nothing logged${targetText ? " · target " + targetText : ""}`
    : value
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
    <li className="ml-micro-cell" title={title} data-micro={nutrientKey}>
      <span
        className={pct === null ? "ml-micro-ring is-missing" : "ml-micro-ring"}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="21" />
          {pct > 0 && (
            <circle
              cx="24"
              cy="24"
              r="21"
              pathLength="100"
              strokeDasharray={Math.min(100, pct) + " 100"}
            />
          )}
        </svg>
        <span>{pctLabel ?? "—"}</span>
      </span>
      <span className="ml-micro-lbl">{meta.label}</span>
      <span className="ml-micro-val m-num">
        {amount == null ? "—" : fmtMicro(amount)}
        {targetText ? (
          <small className="ml-micro-of">/ {targetText}</small>
        ) : (
          amount != null && <small>{unit}</small>
        )}
      </span>
    </li>
  );
}

export function MicroPanel({ rollup, profile }) {
  const emptyDay = rollup.totalEntries === 0;
  const byKey = new Map(rollup.values.map((value) => [value.key, value]));
  const missing = !emptyDay && MICRO_KEYS.some((key) => !byKey.has(key));
  const met = MICRO_KEYS.filter((key) => {
    const target = microTarget(key, profile);
    return target != null && byKey.get(key)?.amount >= target;
  }).length;
  const estimated = rollup.values.some((value) => value.estimatedEntries > 0);

  return (
    <section className="ml-micros" aria-label="Micronutrients">
      <div className="ml-micros-h">
        <h2 className="ml-eyebrow">Micronutrients</h2>
        <span className="ml-micro-summary">
          <span>Logged / daily target · {MICRO_RDI_SOURCE}</span>
          <strong>
            {met} of {MICRO_KEYS.length} met
          </strong>
        </span>
      </div>
      <ul className="ml-micro-grid">
        {MICRO_KEYS.map((key) => (
          <MicroCell
            key={key}
            nutrientKey={key}
            meta={MICRO_NUTRIENTS[key]}
            value={byKey.get(key)}
            profile={profile}
            emptyDay={emptyDay}
          />
        ))}
      </ul>
      {(missing ||
        estimated ||
        rollup.enrichedEntries < rollup.totalEntries) && (
        <p className="ml-micro-note">
          {missing && "A dash means no logged food reported that nutrient. "}
          {rollup.enrichedEntries < rollup.totalEntries &&
            "Some foods have no micronutrient data. "}
          {estimated && "Some values are estimated from recipe ingredients."}
        </p>
      )}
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
