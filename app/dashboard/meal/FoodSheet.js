"use client";

import { useEffect, useRef, useState } from "react";
import { MICRO_KEYS, MICRO_NUTRIENTS } from "@/lib/nutrition/micros";
import { MEAL_TYPES } from "@/lib/constants";
import { MICRO_UNIT_LABEL, SLOT_LABEL } from "./format";
import { Icon, ICONS } from "./icons";
import "./food-sheet.css";

/* ------------------------------------------------------------------ */
/* FoodSheet — one sheet for the three ways a food enters the log.     */
/*                                                                     */
/*   create  a food saved to the user's own library (private), with     */
/*           "Save & log" and "Save" as separate outcomes               */
/*   edit    the same form, for a food the user created                 */
/*   quick   a one-off: the numbers are typed, nothing is saved         */
/*                                                                     */
/* A native <dialog> does the work a hand-rolled modal gets wrong:      */
/* focus containment, Escape, inert background, focus back to the       */
/* trigger. Bottom sheet on a phone, centred card on a desk — the same  */
/* rules the nutrition label already uses.                             */
/* ------------------------------------------------------------------ */

const ChevronDown = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const CloseIcon = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

/** Blank-string state for a field, so an empty box stays empty rather than "0". */
const fieldValue = (value) => (value === 0 || value ? String(value) : "");

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export default function FoodSheet({
  mode = "create",
  meal = null,
  initialName = "",
  date,
  dateLabel = "today",
  mealType = "lunch",
  onClose,
  onDone,
}) {
  const dialogRef = useRef(null);
  const nameRef = useRef(null);

  const [name, setName] = useState(meal?.name ? meal.name : initialName);
  const [serving, setServing] = useState(meal?.servingSize || "1 serving");
  const [calories, setCalories] = useState(fieldValue(meal?.macros?.calories));
  const [protein, setProtein] = useState(fieldValue(meal?.macros?.protein));
  const [carbs, setCarbs] = useState(fieldValue(meal?.macros?.carbs));
  const [fats, setFats] = useState(fieldValue(meal?.macros?.fats));
  const [micros, setMicros] = useState(() => {
    const stored = new Map(
      (Array.isArray(meal?.micros?.values) ? meal.micros.values : []).map(
        (v) => [v.key, v.amount],
      ),
    );
    return Object.fromEntries(
      MICRO_KEYS.map((key) => [key, fieldValue(stored.get(key))]),
    );
  });
  const [showMicros, setShowMicros] = useState(
    Boolean(Array.isArray(meal?.micros?.values) && meal.micros.values.length),
  );
  const [slot, setSlot] = useState(
    MEAL_TYPES.includes(mealType) ? mealType : "lunch",
  );
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The sheet unmounts when it closes, so this runs once per open. `close` is
  // listened for natively: Escape, the backdrop and the form all end in that
  // one event, and a dismissed dialog that stays mounted would swallow the
  // next open.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return undefined;
    if (!el.open) el.showModal();
    // A name carried in from the search box is the start of an answer, not
    // something to overwrite: the caret goes to the end, so typing continues
    // the name instead of silently replacing it (and no selection block
    // flashes across a field on a phone).
    const nameEl = nameRef.current;
    if (mode === "quick") el.querySelector("#ml-fs-cal")?.focus();
    else nameEl?.focus();
    const end = nameEl?.value.length ?? 0;
    nameEl?.setSelectionRange(end, end);

    const handleClose = () => onCloseRef.current?.();
    el.addEventListener("close", handleClose);
    return () => el.removeEventListener("close", handleClose);
  }, [mode]);

  const isQuick = mode === "quick";
  const isEdit = mode === "edit";

  // Close through the dialog, never by simply dropping it from the tree: an
  // open modal that is removed leaves focus on <body>, and the next Tab starts
  // from the top of the page. Closing first lets the browser hand focus back to
  // the field that opened the sheet.
  const dismiss = () => {
    const el = dialogRef.current;
    if (el?.open) el.close();
    else onClose();
  };

  const finish = (result) => {
    const el = dialogRef.current;
    if (el?.open) el.close();
    onDone(result);
  };

  const heading = isQuick
    ? "Quick add"
    : isEdit
      ? "Edit food"
      : "Create a food";

  const subtitle = isQuick
    ? "Log once without saving to your food library."
    : isEdit
      ? "Only you can see this food. Past days keep the numbers they were logged with."
      : "Save a private food to reuse in future meals.";

  const macroPayload = {
    calories: toNumber(calories),
    protein: toNumber(protein),
    carbs: toNumber(carbs),
    fats: toNumber(fats),
  };

  const fromMacros =
    macroPayload.protein * 4 + macroPayload.carbs * 4 + macroPayload.fats * 9;
  const labelKcal = macroPayload.calories;
  const showMacroCheck =
    labelKcal > 0 &&
    fromMacros > 0 &&
    Math.abs(fromMacros - labelKcal) / labelKcal > 0.05;

  const microValues = MICRO_KEYS.filter((key) => {
    const raw = micros[key];
    return raw !== "" && raw != null && Number.isFinite(Number(raw));
  }).map((key) => ({
    key,
    amount: Number(micros[key]),
    unit: MICRO_NUTRIENTS[key].unit,
  }));

  const submit = async (event, { log = false } = {}) => {
    event?.preventDefault();
    if (busy) return;

    if (!name.trim()) {
      setError("Give the food a name.");
      nameRef.current?.focus();
      return;
    }
    if (macroPayload.calories <= 0) {
      setError("Calories have to be above 0.");
      // Send the caret to the field that failed, not the first one.
      document.getElementById("ml-fs-cal")?.focus();
      return;
    }
    setError("");

    const payload = {
      name: name.trim(),
      servingSize: serving.trim() || "1 serving",
      macros: macroPayload,
      ...(microValues.length
        ? {
            micros: {
              values: microValues,
              source: "user",
              basis: "serving",
              verified: false,
            },
          }
        : // Omitting the field leaves a stored profile alone, so clearing every
          // box on an edit has to say "clear" explicitly.
          isEdit && meal?.micros?.values?.length
          ? { micros: null }
          : {}),
    };

    try {
      if (isQuick) {
        setBusy("log");
        const res = await fetch("/api/daily-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quick: {
              name: payload.name,
              macros: macroPayload,
              mealType: slot,
              date,
            },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Couldn't log that entry.");
        finish({
          logged: true,
          name: payload.name,
          slot,
          dailyLog: data.dailyLog,
        });
        return;
      }

      setBusy(log ? "save-log" : "save");
      const res = await fetch(
        isEdit ? `/api/meals/${meal._id}` : "/api/meals",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't save that food.");

      if (log && !isEdit) {
        const logRes = await fetch("/api/daily-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mealId: data.meal._id,
            quantity: 1,
            mealType: slot,
            date,
          }),
        });
        const logData = await logRes.json();
        if (!logRes.ok) {
          finish({
            meal: data.meal,
            name: data.meal.name,
            logged: false,
            dailyLog: null,
          });
          return;
        }
        finish({
          meal: data.meal,
          name: data.meal.name,
          logged: true,
          slot,
          dailyLog: logData.dailyLog,
        });
        return;
      }

      finish({
        meal: data.meal,
        name: data.meal.name,
        logged: false,
        edited: isEdit,
      });
    } catch (err) {
      setError(err.message || "Something went wrong. Try again.");
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy("delete");
    setError("");
    try {
      const res = await fetch(`/api/meals/${meal._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't delete that food.");
      finish({ deleted: true, name: meal.name, mealId: meal._id });
    } catch (err) {
      setError(err.message || "Something went wrong. Try again.");
      setBusy(null);
    }
  };

  const energy = (
    <div className="ml-fs-energy">
      <label className="ml-fs-lbl" htmlFor="ml-fs-cal">
        Calories
      </label>
      <div className="ml-fs-suffix">
        <input
          id="ml-fs-cal"
          className="ml-fs-in"
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          max="10000"
          required
          value={calories}
          onChange={(e) => setCalories(e.target.value)}
          placeholder="0"
        />
        <span>kcal</span>
      </div>
    </div>
  );
  return (
    <>
      <dialog
        ref={dialogRef}
        className="ml-fs"
        data-mode={mode}
        aria-labelledby="ml-fs-title"
        aria-describedby="ml-fs-sub"
        onClick={(event) => {
          if (event.target === dialogRef.current) dismiss();
        }}
      >
        <form
          noValidate
          onSubmit={(event) => submit(event, { log: !isEdit && !isQuick })}
        >
          <div className="ml-fs-h">
            <span className="ml-fs-symbol" aria-hidden="true">
              <Icon d={isQuick ? ICONS.zap : ICONS.plus} />
            </span>
            <div>
              <h2 id="ml-fs-title" className="ml-fs-title" tabIndex={-1}>
                {heading}
              </h2>
              <p className="ml-fs-sub" id="ml-fs-sub">
                {subtitle}
              </p>
            </div>
            <button
              type="button"
              className="ml-fs-x"
              onClick={dismiss}
              aria-label="Close"
            >
              {CloseIcon}
            </button>
          </div>

          <div className="ml-fs-body">
            <div className="ml-fs-grid">
              {isQuick && energy}
              <div>
                <label className="ml-fs-lbl" htmlFor="ml-fs-name">
                  Food name
                </label>
                <input
                  id="ml-fs-name"
                  ref={nameRef}
                  required
                  className="ml-fs-in"
                  type="text"
                  maxLength={200}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Paneer bhurji"
                  autoComplete="off"
                />
              </div>
              {!isQuick && (
                <div>
                  <label className="ml-fs-lbl" htmlFor="ml-fs-serving">
                    Serving size
                  </label>
                  <input
                    id="ml-fs-serving"
                    className="ml-fs-in"
                    type="text"
                    maxLength={100}
                    value={serving}
                    onChange={(e) => setServing(e.target.value)}
                    placeholder="e.g. 1 bowl, 150 g"
                  />
                </div>
              )}
            </div>

            <div className="ml-fs-section">
              <h3>{isQuick ? "Macros" : "Nutrition per serving"}</h3>
              <span>{isQuick ? "Optional" : "Only calories required"}</span>
            </div>
            <div className="ml-fs-macros">
              {!isQuick && energy}
              {[
                ["Protein", protein, setProtein, "g", "ml-fs-pro"],
                ["Carbs", carbs, setCarbs, "g", "ml-fs-car"],
                ["Fat", fats, setFats, "g", "ml-fs-fat"],
              ].map(([label, value, setValue, unit, id]) => (
                <div key={id}>
                  <label className="ml-fs-lbl" htmlFor={id}>
                    <i aria-hidden="true" />
                    {label}
                  </label>
                  <div className="ml-fs-suffix">
                    <input
                      id={id}
                      className="ml-fs-in"
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      max="10000"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      placeholder="0"
                    />
                    <span>{unit}</span>
                  </div>
                </div>
              ))}
            </div>

            {showMacroCheck && (
              <p className="ml-fs-note">
                {macroPayload.protein}P + {macroPayload.carbs}C +{" "}
                {macroPayload.fats}F works out to ≈ {Math.round(fromMacros)}{" "}
                kcal. Labels round, so both are kept as entered.
              </p>
            )}

            {!isEdit && (
              <div className="ml-fs-more">
                <div className="ml-fs-row">
                  <span className="ml-fs-lbl" id="ml-fs-slot-lbl">
                    {isQuick ? "Meal" : "Meal if logged"}
                  </span>
                  <span
                    className={`ml-fs-when${dateLabel === "today" ? "" : " is-past"}`}
                  >
                    {dateLabel}
                  </span>
                </div>
                <div
                  className="ml-fs-slots"
                  role="group"
                  aria-labelledby="ml-fs-slot-lbl"
                >
                  {MEAL_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`ml-fs-slot${slot === type ? " on" : ""}`}
                      aria-pressed={slot === type}
                      onClick={() => setSlot(type)}
                    >
                      {SLOT_LABEL[type]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!isQuick && (
              <div className="ml-fs-more">
                <button
                  type="button"
                  className="ml-fs-toggle"
                  aria-expanded={showMicros}
                  aria-controls="ml-fs-micros"
                  onClick={() => setShowMicros((open) => !open)}
                >
                  Micronutrients
                  <span style={{ color: "var(--t3)", fontWeight: 400 }}>
                    {microValues.length
                      ? `· ${microValues.length} added`
                      : "· optional"}
                  </span>
                  {ChevronDown}
                </button>
                {showMicros && (
                  <div className="ml-fs-micros" id="ml-fs-micros">
                    {MICRO_KEYS.map((key) => {
                      const meta = MICRO_NUTRIENTS[key];
                      return (
                        <div key={key}>
                          <label
                            className="ml-fs-lbl"
                            htmlFor={`ml-fs-micro-${key}`}
                          >
                            {meta.label}
                          </label>
                          <div className="ml-fs-suffix">
                            <input
                              id={`ml-fs-micro-${key}`}
                              className="ml-fs-in"
                              type="number"
                              inputMode="decimal"
                              step="any"
                              min="0"
                              value={micros[key]}
                              onChange={(e) =>
                                setMicros((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              placeholder="—"
                            />
                            <span>
                              {MICRO_UNIT_LABEL[meta.unit] || meta.unit}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    <p className="ml-fs-note" style={{ gridColumn: "1 / -1" }}>
                      Leave a field empty if the label doesn&apos;t list it —
                      empty is not zero.
                    </p>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p className="ml-fs-err" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="ml-fs-foot">
            {isEdit && (
              <button
                type="button"
                className="ml-fs-btn is-danger"
                onClick={remove}
                disabled={Boolean(busy)}
              >
                {confirmDelete ? "Delete permanently" : "Delete"}
              </button>
            )}
            {isQuick ? (
              <button
                type="submit"
                className="ml-fs-btn is-primary ml-fs-gap"
                disabled={Boolean(busy)}
              >
                {busy ? "Logging…" : `Log to ${SLOT_LABEL[slot]}`}
              </button>
            ) : isEdit ? (
              <button
                type="submit"
                className="ml-fs-btn is-primary ml-fs-gap"
                disabled={Boolean(busy)}
              >
                {busy ? "Saving…" : "Save changes"}
              </button>
            ) : (
              <>
                <span className="ml-fs-gap" />
                <button
                  type="button"
                  className="ml-fs-btn"
                  disabled={Boolean(busy)}
                  onClick={(event) => submit(event, { log: false })}
                >
                  {busy === "save" ? "Saving…" : "Save only"}
                </button>
                <button
                  type="submit"
                  className="ml-fs-btn is-primary"
                  disabled={Boolean(busy)}
                >
                  {busy === "save-log" ? "Saving…" : "Save & log"}
                </button>
              </>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
