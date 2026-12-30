"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useAuth } from "@/providers/AuthContext";
import AdminSection, {
  AdminSearch,
  icons,
  scrollToEditor,
} from "../AdminSection";
import { toTitleCase } from "@/lib/format";
import {
  MICRO_KEYS,
  MICRO_NUTRIENTS,
  MICRO_SOURCES,
  MICRO_BASES,
} from "@/lib/nutrition/micros";

/** One blank field per tracked nutrient — an admin fills only what a source reported. */
const emptyMicroValues = () =>
  Object.fromEntries(MICRO_KEYS.map((key) => [key, ""]));

const MICRO_SOURCE_LABEL = {
  usda: "USDA FoodData Central",
  indb: "Indian Nutrient Databank",
  ifct: "IFCT 2017",
  off: "Open Food Facts",
  user: "Entered by hand",
  estimate: "Estimated from a recipe",
};

const MICRO_BASIS_LABEL = { serving: "One serving", "100g": "100 g" };

function emptyMeal() {
  return {
    name: "",
    servingSize: "1 serving",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    category: "general",
    micros: emptyMicroValues(),
    microSource: "usda",
    microBasis: "serving",
    microVerified: false,
  };
}

/* A DailyLog date is a yyyy-MM-dd string; parsing the parts keeps it from
   drifting a day in a timezone west of UTC. */
const fmtLoggedDay = (value) => {
  if (!value) return "—";
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function AdminMealsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  function notify(tone, text) {
    setNotice({ tone, text });
  }

  const mealFormRef = useRef(null);
  /* A link from the console can pre-filter the food list (?q=paneer), so the
     reader lands on the record the overview pointed at. */
  const [mealQuery, setMealQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });
  const microsRef = useRef(null);
  const [meals, setMeals] = useState([]);
  // Foods with no micro profile, ranked by log usage. Null until the admin-only
  // coverage call answers; the queue is simply absent until then.
  const [coverage, setCoverage] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [formData, setFormData] = useState(emptyMeal);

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
      setNotice({
        tone: "err",
        text: "Couldn't load meals. Check the connection and refresh.",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCoverage = async () => {
    try {
      const res = await fetch("/api/admin/micro-coverage");
      if (!res.ok) return;
      setCoverage(await res.json());
    } catch (error) {
      console.error("Error fetching micro coverage:", error);
    }
  };

  useEffect(() => {
    if (user && user.isAdmin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchMeals();
      fetchCoverage();
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    /* Only fields that were actually filled go up. An empty field means the
       source didn't report that nutrient, which is not the same as zero. */
    const microValues = MICRO_KEYS.map((key) => ({
      key,
      raw: formData.micros[key],
    }))
      // Whitespace is still an empty field: Number(' ') is 0, and saving it as a
      // measured zero would claim the source reported none of that nutrient.
      .filter(({ raw }) => String(raw ?? "").trim() !== "")
      .map(({ key, raw }) => ({ key, amount: Number(String(raw).trim()) }))
      .filter(({ amount }) => Number.isFinite(amount) && amount >= 0);

    const payload = {
      name: formData.name,
      servingSize: formData.servingSize,
      macros: {
        calories: parseFloat(formData.calories) || 0,
        protein: parseFloat(formData.protein) || 0,
        carbs: parseFloat(formData.carbs) || 0,
        fats: parseFloat(formData.fats) || 0,
      },
      category: formData.category,
      micros: microValues.length
        ? {
            values: microValues,
            source: formData.microSource,
            basis: formData.microBasis,
            verified: formData.microVerified,
          }
        : null,
    };

    try {
      const url = editingMeal ? `/api/meals/${editingMeal._id}` : "/api/meals";
      const method = editingMeal ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const wasEditing = !!editingMeal;
        const savedName = formData.name;
        fetchMeals();
        // The saved food may have just left the coverage queue.
        fetchCoverage();
        resetForm();
        // Show the row just written; a leftover filter would hide it.
        setMealQuery("");
        notify("ok", `${wasEditing ? "Updated" : "Added"} “${savedName}”.`);
      } else {
        const data = await res.json();
        notify("err", data.error || "Failed to save meal");
      }
    } catch (error) {
      console.error("Error saving meal:", error);
      notify("err", "Failed to save meal");
    }
  };

  const handleEdit = (meal, { focusMicros = false } = {}) => {
    setEditingMeal(meal);
    const storedMicros = meal.micros || {};
    const microValues = emptyMicroValues();
    for (const value of storedMicros.values || []) {
      if (value?.key in microValues)
        microValues[value.key] = String(value.amount);
    }
    setFormData({
      name: meal.name,
      servingSize: meal.servingSize,
      calories: meal.macros.calories,
      protein: meal.macros.protein,
      carbs: meal.macros.carbs,
      fats: meal.macros.fats,
      category: meal.category,
      micros: microValues,
      microSource: storedMicros.source || "usda",
      microBasis: storedMicros.basis || "serving",
      microVerified: !!storedMicros.verified,
    });
    setShowForm(true);

    /* From the coverage queue the reader came for the micro fields, so land
       there instead of at the top of a long form. */
    setTimeout(() => {
      const target = focusMicros ? microsRef.current : mealFormRef.current;
      scrollToEditor(target);
      if (focusMicros) {
        microsRef.current?.querySelector('input[type="number"]')?.focus();
      }
    }, 100);
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this meal?")) return;

    try {
      const res = await fetch(`/api/meals/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchMeals();
        fetchCoverage();
        notify("ok", "Meal deleted.");
      } else {
        const data = await res.json();
        notify("err", data.error || "Failed to delete meal");
      }
    } catch (error) {
      console.error("Error deleting meal:", error);
      notify("err", "Failed to delete meal");
    }
  };

  const resetForm = () => {
    setFormData(emptyMeal());
    setEditingMeal(null);
    setShowForm(false);
  };

  const filteredMeals = useMemo(() => {
    const q = mealQuery.trim().toLowerCase();
    if (!q) return meals;
    return meals.filter((meal) =>
      [meal.name, meal.servingSize, meal.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [meals, mealQuery]);

  return (
    <AdminSection
      title="Meals"
      blurb="Manage the food database and close micronutrient gaps."
      loading={loading}
      notice={notice}
      setNotice={setNotice}
    >
      <div className="space-y-5">
        {!showForm && (
          <div className="adm-toolbar">
            <AdminSearch
              value={mealQuery}
              onChange={setMealQuery}
              placeholder="Search meals, categories, servings"
              label="Search meals"
            />
            <span className="adm-toolbar-count">
              {filteredMeals.length} of {meals.length} meals
            </span>
            <button onClick={() => setShowForm(true)} className="adm-btn">
              Add new meal
            </button>
          </div>
        )}

        {/* Foods the board cannot count because no profile was entered —
                ranked by how many logged entries they affect. */}
        {coverage && (
          <>
            <div className="adm-sec" style={{ marginTop: 0, marginBottom: 12 }}>
              <div>
                <h2>Micro coverage</h2>
                <p>
                  {coverage.totals.missing === 0
                    ? `All ${coverage.totals.meals} foods have a micro profile.`
                    : `${coverage.totals.missing} of ${coverage.totals.meals} foods have no micro profile. Ranked by how often they are logged — a gap near the top costs the most days.`}
                </p>
              </div>
              {coverage.totals.missing > 0 && (
                <span className="adm-chip" style={{ whiteSpace: "nowrap" }}>
                  {coverage.totals.entriesAffected.toLocaleString()} entries
                  affected
                </span>
              )}
            </div>

            {coverage.totals.missing > 0 && (
              <div className="adm-card adm-tblwrap">
                <table>
                  <thead>
                    <tr>
                      <th>Food</th>
                      <th className="hidden sm:table-cell">Serving</th>
                      <th>Logged</th>
                      <th className="hidden md:table-cell">Last logged</th>
                      <th style={{ textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coverage.queue.map(({ meal, entries, lastLogged }) => (
                      <tr key={meal._id}>
                        <td>
                          <span className="tname">
                            {toTitleCase(meal.name)}
                          </span>
                        </td>
                        <td className="hidden sm:table-cell">
                          {meal.servingSize}
                        </td>
                        <td>
                          <span className="tnum">{entries}</span>
                          <span className="tunit">
                            {entries === 1 ? "entry" : "entries"}
                          </span>
                        </td>
                        <td className="hidden md:table-cell">
                          {fmtLoggedDay(lastLogged)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(meal, { focusMicros: true })
                            }
                            className="adm-ghost"
                            style={{
                              height: 30,
                              padding: "0 12px",
                              fontSize: 12,
                              whiteSpace: "nowrap",
                            }}
                            title={`Add micronutrients for ${meal.name}`}
                          >
                            Add micros
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {showForm && (
          <div ref={mealFormRef} className="adm-card adm-form">
            <div className="flex items-center justify-between mb-5">
              <h3>{editingMeal ? "Edit meal" : "Add new meal"}</h3>
              <button
                onClick={resetForm}
                className="adm-icon"
                aria-label="Close form"
              >
                {icons.x}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="adm-lbl">Meal name</label>
                  <input
                    type="text"
                    placeholder="e.g. Grilled Chicken"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="adm-in"
                    required
                  />
                </div>

                <div>
                  <label className="adm-lbl">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="adm-in"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="general">General</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="adm-lbl">Serving</label>
                  <input
                    type="text"
                    placeholder="e.g. 100g"
                    value={formData.servingSize}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        servingSize: e.target.value,
                      })
                    }
                    className="adm-in"
                  />
                </div>
                <div>
                  <label className="adm-lbl">Calories</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.calories}
                    onChange={(e) =>
                      setFormData({ ...formData, calories: e.target.value })
                    }
                    className="adm-in"
                    required
                  />
                </div>
                <div>
                  <label className="adm-lbl">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.protein}
                    onChange={(e) =>
                      setFormData({ ...formData, protein: e.target.value })
                    }
                    className="adm-in"
                    required
                  />
                </div>
                <div>
                  <label className="adm-lbl">Carbs / Fats (g)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.1"
                      placeholder="C"
                      value={formData.carbs}
                      title="Carbs"
                      onChange={(e) =>
                        setFormData({ ...formData, carbs: e.target.value })
                      }
                      className="adm-in"
                      style={{ textAlign: "center" }}
                      required
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="F"
                      value={formData.fats}
                      title="Fats"
                      onChange={(e) =>
                        setFormData({ ...formData, fats: e.target.value })
                      }
                      className="adm-in"
                      style={{ textAlign: "center" }}
                      required
                    />
                  </div>
                </div>
              </div>

              <div
                ref={microsRef}
                style={{
                  borderTop: "1px solid var(--line)",
                  paddingTop: 18,
                }}
              >
                <div
                  className="flex items-start justify-between mb-4"
                  style={{ gap: 12, flexWrap: "wrap" }}
                >
                  <div>
                    <label className="adm-lbl" style={{ marginBottom: 2 }}>
                      Micronutrients (optional)
                    </label>
                    <p
                      style={{
                        fontSize: 12,
                        fontWeight: 400,
                        color: "var(--t2)",
                        margin: 0,
                        maxWidth: "60ch",
                      }}
                    >
                      Leave a field empty if the source didn&apos;t measure it —
                      empty is not zero.
                    </p>
                  </div>
                  <label
                    className={`adm-check ${formData.microVerified ? "on" : ""}`}
                    style={{ width: "fit-content" }}
                  >
                    <input
                      type="checkbox"
                      checked={formData.microVerified}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          microVerified: e.target.checked,
                        })
                      }
                    />
                    Verified
                  </label>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {MICRO_KEYS.map((key) => {
                    const nutrient = MICRO_NUTRIENTS[key];
                    return (
                      <div key={key}>
                        <label className="adm-lbl" htmlFor={`micro-${key}`}>
                          {nutrient.label} (
                          {nutrient.unit === "ug" ? "µg" : nutrient.unit})
                        </label>
                        <input
                          id={`micro-${key}`}
                          type="number"
                          step="any"
                          min="0"
                          value={formData.micros[key]}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              micros: {
                                ...formData.micros,
                                [key]: e.target.value,
                              },
                            })
                          }
                          className="adm-in"
                          placeholder="—"
                        />
                      </div>
                    );
                  })}
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  style={{ marginTop: 16 }}
                >
                  <div>
                    <label className="adm-lbl" htmlFor="micro-source">
                      Source
                    </label>
                    <select
                      id="micro-source"
                      className="adm-in"
                      value={formData.microSource}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          microSource: e.target.value,
                        })
                      }
                    >
                      {MICRO_SOURCES.map((source) => (
                        <option key={source} value={source}>
                          {MICRO_SOURCE_LABEL[source] || source}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="adm-lbl" htmlFor="micro-basis">
                      Amounts are per
                    </label>
                    <select
                      id="micro-basis"
                      className="adm-in"
                      value={formData.microBasis}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          microBasis: e.target.value,
                        })
                      }
                    >
                      {MICRO_BASES.map((basis) => (
                        <option key={basis} value={basis}>
                          {MICRO_BASIS_LABEL[basis] || basis}
                        </option>
                      ))}
                    </select>
                  </div>
                  {formData.microBasis === "100g" && (
                    <p
                      style={{
                        gridColumn: "1 / -1",
                        margin: 0,
                        fontSize: 12,
                        fontWeight: 400,
                        color: "var(--t2)",
                      }}
                    >
                      Per-100 g amounts are converted with the serving size
                      above, so that field has to state grams (e.g. &ldquo;250
                      g&rdquo;).
                    </p>
                  )}
                </div>
              </div>

              <div
                className="pt-4 flex justify-end gap-3"
                style={{ borderTop: "1px solid var(--line)" }}
              >
                <button type="button" onClick={resetForm} className="adm-ghost">
                  Cancel
                </button>
                <button type="submit" className="adm-btn">
                  {editingMeal ? "Update meal" : "Add meal"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="adm-card adm-tblwrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th className="hidden sm:table-cell">Serving</th>
                <th className="hidden sm:table-cell">Calories</th>
                <th className="hidden md:table-cell">Protein</th>
                <th className="hidden md:table-cell">Carbs</th>
                <th className="hidden md:table-cell">Fats</th>
                <th className="hidden lg:table-cell">Category</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMeals.map((meal) => (
                <tr key={meal._id}>
                  <td>
                    <div className="flex flex-col">
                      <span className="tname">{toTitleCase(meal.name)}</span>
                      {/* Mobile only details */}
                      <div className="sm:hidden mt-2 flex flex-col gap-1.5">
                        <span style={{ fontSize: 12 }}>
                          {meal.servingSize} •{" "}
                          <span className="tnum">{meal.macros.calories}</span>
                          <span className="tunit">kcal</span>
                        </span>
                        <div className="flex gap-1.5 flex-wrap">
                          <span className="adm-chip pro">
                            P: {meal.macros.protein}g
                          </span>
                          <span className="adm-chip car">
                            C: {meal.macros.carbs}g
                          </span>
                          <span className="adm-chip fat">
                            F: {meal.macros.fats}g
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell">{meal.servingSize}</td>
                  <td className="hidden sm:table-cell">
                    <span className="tnum">{meal.macros.calories}</span>
                    <span className="tunit">kcal</span>
                  </td>
                  <td className="hidden md:table-cell">
                    <span className="adm-chip pro">{meal.macros.protein}g</span>
                  </td>
                  <td className="hidden md:table-cell">
                    <span className="adm-chip car">{meal.macros.carbs}g</span>
                  </td>
                  <td className="hidden md:table-cell">
                    <span className="adm-chip fat">{meal.macros.fats}g</span>
                  </td>
                  <td className="hidden lg:table-cell">
                    <span className={`adm-cat ${meal.category}`}>
                      <i />
                      {meal.category}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(meal)}
                        className="adm-icon"
                        title="Edit meal"
                        aria-label={`Edit ${meal.name}`}
                      >
                        {icons.pencil}
                      </button>
                      <button
                        onClick={() => handleDelete(meal._id)}
                        className="adm-icon danger"
                        title="Delete meal"
                        aria-label={`Delete ${meal.name}`}
                      >
                        {icons.trash}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredMeals.length === 0 && (
                <tr>
                  <td colSpan="8" className="adm-empty">
                    {mealQuery.trim()
                      ? `No meals match “${mealQuery.trim()}”.`
                      : "No meals in the database yet — add the first one."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminSection>
  );
}
