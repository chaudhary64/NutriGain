"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/providers/AuthContext";
import { format, isToday } from "date-fns";
import { Underline } from "@/components/HeroArt";
import FoodSheet from "./FoodSheet";
import MealSkeleton from "./loading";
import { FALLBACK_MACRO_GOALS } from "@/lib/nutrition/goals";
import {
  calculateEntryMacros,
  calculateEntryMicros,
  rollupEntryMicros,
} from "@/lib/nutrition/daily-log";
import { toTitleCase } from "@/lib/format";
import ToastHost, { useToasts } from "../ToastHost";
import { Icon, ICONS } from "./icons";
import { TargetCol, MicroPanel, NutritionDialog } from "./Nutrition";
import LedgerSection from "./LedgerSection";
import { MEAL_TYPES } from "@/lib/constants";
import { SLOT_LABEL } from "./format";
import "./meal.css";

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
  const { toasts, pushToast, dismissToast } = useToasts(5000);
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
  }, [checkAuth]);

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

  const fetchDailyLog = useCallback(async () => {
    try {
      const res = await fetch(`/api/daily-log?date=${currentDate}`);
      const data = await res.json();
      setDailyLog(data.dailyLog);
    } catch (error) {
      console.error("Error fetching daily log:", error);
    } finally {
      setLoading(false);
    }
  }, [currentDate]);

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
  }, [user, fetchDailyLog]);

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

  return (
    <>
      <ToastHost strokeWidth={1.8} toasts={toasts} onDismiss={dismissToast} />
      <div className="mrd meal ng-container">
        {/* Page head — title block left, day navigator right */}
        <div className="ml-head m-in">
          <div style={{ minWidth: 0 }}>
            <p className="ml-kicker">Nutrition · Meal log</p>
            <h1 className="ml-title">
              Meals
              <Underline />
            </h1>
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
