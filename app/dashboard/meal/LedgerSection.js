import { useState } from "react";
import { resolveEntryMicros } from "@/lib/nutrition/daily-log";
import { MICRO_KEYS, MICRO_NUTRIENTS } from "@/lib/nutrition/micros";
import { toTitleCase } from "@/lib/format";
import { Icon, ICONS } from "./icons";
import { fmtMacro, fmtMicro, MICRO_UNIT_LABEL } from "./format";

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

export default function LedgerSection({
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
          <span className={`ml-slot-ico ml-art-${slot}`} aria-hidden="true" />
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
