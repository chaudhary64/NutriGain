"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import AdminConsoleSkeleton from "@/components/skeletons/AdminSkeleton";
import { useRouter } from "next/navigation";

import {
  MICRO_KEYS,
  MICRO_NUTRIENTS,
  MICRO_SOURCES,
  MICRO_BASES,
} from "@/lib/nutrition/micros";
import { MUSCLE_GROUP_OPTIONS, WEEKDAYS } from "@/lib/constants";
import "./admin.css";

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

// Helper function to convert text to title case
const toTitleCase = (str) => {
  if (!str) return "";
  return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
};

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

/* Meridian stroke icons */
const I = {
  utensils: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  ),
  dumbbell: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  users: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  pencil: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </svg>
  ),
  trash: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  ),
  x: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  calendar: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
    </svg>
  ),
  search: (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  ),
};

/* Fixed muscle-group ladder for the exercise library. Module scope so the
   filtered list memo has a stable dependency. */
const uniqueMuscleGroups = [
  "Abs",
  "Back",
  "Bicep",
  "Chest",
  "Forearms",
  "Legs",
  "Rest Day",
  "Shoulders",
  "Tricep",
];

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();
  const mealFormRef = useRef(null);
  const exerciseFormRef = useRef(null);

  /* The section lives in the URL, so a refresh or a shared link returns to the
     same tab. Reading it in the initializer (not an effect) avoids a second
     render; the first paint is the skeleton either way, so hydration matches. */
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === "undefined") return "meals";
    const tab = new URLSearchParams(window.location.search).get("tab");
    return tab === "gym" || tab === "users" || tab === "meals" ? tab : "meals";
  });
  // One query per section: a search in Meals should not follow the reader into
  // the user directory.
  const [mealQuery, setMealQuery] = useState("");
  const [gymQuery, setGymQuery] = useState("");
  const [userQuery, setUserQuery] = useState("");
  // Non-blocking save/delete feedback. Errors used to be alert() dialogs.
  const [notice, setNotice] = useState(null);
  const microsRef = useRef(null);
  const [meals, setMeals] = useState([]);
  // Foods with no micro profile, ranked by log usage. Null until the admin-only
  // coverage call answers; the queue is simply absent until then.
  const [coverage, setCoverage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [formData, setFormData] = useState({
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
  });

  // Users state
  const [users, setUsers] = useState([]);

  // Gym workout state — split templates
  const TEMPLATE_DAYS = WEEKDAYS;
  const TEMPLATE_GROUPS = MUSCLE_GROUP_OPTIONS;
  const [templates, setTemplates] = useState([]);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null); // {_id|null, name, description, days}
  const [savingTemplate, setSavingTemplate] = useState(false);

  const [exercises, setExercises] = useState([]);

  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [exerciseFormData, setExerciseFormData] = useState({
    muscleGroup: "",
    name: "",
    type: "COMPOUND",
  });

  // Searchable dropdown state
  const [muscleGroupSearch, setMuscleGroupSearch] = useState("");
  const [showMuscleGroupDropdown, setShowMuscleGroupDropdown] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showMuscleGroupDropdown &&
        !event.target.closest(".muscle-group-dropdown")
      ) {
        setShowMuscleGroupDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMuscleGroupDropdown]);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      setNotice({
        tone: "err",
        text: "Couldn't load users. Check the connection and refresh.",
      });
    }
  };

  const fetchGymData = async () => {
    try {
      // Fetch exercises
      const exercisesRes = await fetch("/api/exercises");
      const exercisesData = await exercisesRes.json();
      if (exercisesData && Array.isArray(exercisesData)) {
        setExercises(exercisesData.map((ex) => ({ ...ex, id: ex._id })));
      }

      // Fetch split templates
      const templatesRes = await fetch("/api/workout-templates");
      if (templatesRes.ok) {
        const templatesData = await templatesRes.json();
        if (Array.isArray(templatesData)) setTemplates(templatesData);
      }
    } catch (error) {
      console.error("Error fetching gym data:", error);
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
      fetchGymData();
      fetchUsers();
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
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    setFormData({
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
    });
    setEditingMeal(null);
    setShowForm(false);
  };

  // Gym exercise functions
  const handleExerciseSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingExercise
        ? `/api/exercises/${editingExercise.id}`
        : "/api/exercises";
      const method = editingExercise ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseFormData),
      });

      if (res.ok) {
        const wasEditing = !!editingExercise;
        await fetchGymData();
        resetExerciseForm();
        setGymQuery("");
        notify("ok", wasEditing ? "Exercise updated." : "Exercise added.");
      } else {
        const data = await res.json();
        notify("err", data.error || "Failed to save exercise");
      }
    } catch (error) {
      console.error("Error saving exercise:", error);
      notify("err", "Failed to save exercise");
    }
  };

  const handleEditExercise = (exercise) => {
    setEditingExercise(exercise);
    setExerciseFormData(exercise);
    setShowExerciseForm(true);

    // Scroll to the form once it renders
    setTimeout(() => {
      exerciseFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 100);
  };

  const handleDeleteExercise = async (id) => {
    if (!confirm("Are you sure you want to delete this exercise?")) return;

    try {
      const res = await fetch(`/api/exercises/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchGymData();
        notify("ok", "Exercise deleted.");
      } else {
        const data = await res.json();
        notify("err", data.error || "Failed to delete exercise");
      }
    } catch (error) {
      console.error("Error deleting exercise:", error);
      notify("err", "Failed to delete exercise");
    }
  };

  const resetExerciseForm = () => {
    setExerciseFormData({
      muscleGroup: "",
      name: "",
      type: "COMPOUND",
    });
    setEditingExercise(null);
    setShowExerciseForm(false);
    setMuscleGroupSearch("");
    setShowMuscleGroupDropdown(false);
  };

  const openNewTemplate = () => {
    setEditingTemplate({
      _id: null,
      name: "",
      description: "",
      isDefault: false,
      days: Object.fromEntries(TEMPLATE_DAYS.map((d) => [d, ["Rest Day"]])),
    });
    setShowTemplateForm(true);
  };

  const openEditTemplate = (tpl) => {
    setEditingTemplate({
      _id: tpl._id,
      name: tpl.name,
      description: tpl.description || "",
      isDefault: !!tpl.isDefault,
      days: Object.fromEntries(
        TEMPLATE_DAYS.map((d) => [
          d,
          tpl.days?.[d]?.length ? tpl.days[d] : ["Rest Day"],
        ]),
      ),
    });
    setShowTemplateForm(true);
  };

  const handleTemplateSubmit = async (e) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setSavingTemplate(true);
    try {
      const payload = {
        name: editingTemplate.name,
        description: editingTemplate.description,
        isDefault: !!editingTemplate.isDefault,
        days: editingTemplate.days,
      };
      const res = await fetch(
        editingTemplate._id
          ? `/api/workout-templates/${editingTemplate._id}`
          : "/api/workout-templates",
        {
          method: editingTemplate._id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("err", data.error || "Failed to save template");
        return;
      }
      const wasEditing = !!editingTemplate._id;
      setShowTemplateForm(false);
      setEditingTemplate(null);
      await fetchGymData();
      notify("ok", wasEditing ? "Template updated." : "Template created.");
    } catch (error) {
      console.error("Error saving template:", error);
      notify("err", "Failed to save template");
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (tpl) => {
    if (
      !window.confirm(
        `Delete the "${tpl.name}" template? Users who forked it keep their copy.`,
      )
    )
      return;
    try {
      const res = await fetch(`/api/workout-templates/${tpl._id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        notify("err", data.error || "Failed to delete template");
        return;
      }
      await fetchGymData();
      notify("ok", "Template deleted.");
    } catch (error) {
      console.error("Error deleting template:", error);
      notify("err", "Failed to delete template");
    }
  };

  const toggleTemplateDayGroup = (day, group) => {
    setEditingTemplate((prev) => {
      if (!prev) return prev;
      const current = prev.days[day] || [];
      let next;
      if (current.includes(group)) {
        next = current.filter((g) => g !== group);
        if (next.length === 0) next = ["Rest Day"];
      } else {
        next = [...current.filter((g) => g !== "Rest Day"), group].slice(0, 4);
      }
      return { ...prev, days: { ...prev.days, [day]: next } };
    });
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

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((userData) =>
      [userData.name, userData.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [users, userQuery]);

  /* Groups with nothing to show are dropped: eight empty exercise tables are
     noise, not information. */
  const gymGroups = useMemo(() => {
    const q = gymQuery.trim().toLowerCase();
    return uniqueMuscleGroups
      .filter((group) => group !== "Rest Day")
      .map((group) => ({
        group,
        items: exercises.filter((exercise) => {
          if (exercise.muscleGroup !== group) return false;
          if (!q) return true;
          return [exercise.name, exercise.type, exercise.muscleGroup]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q);
        }),
      }))
      .filter((entry) => entry.items.length > 0);
  }, [exercises, gymQuery]);

  const gymResultCount = gymGroups.reduce(
    (total, entry) => total + entry.items.length,
    0,
  );

  /* Declared, not a const arrow, so the fetchers above can report failures
     without tripping the use-before-declare rule. */
  function notify(tone, text) {
    setNotice({ tone, text });
  }

  /* Feedback dismisses itself; it confirms what just happened, it is not a
     page the reader has to close. */
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const TAB_IDS = ["meals", "gym", "users"];

  const selectTab = (next) => {
    setActiveTab(next);
    const url = new URL(window.location.href);
    if (next === "meals") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  };

  const handleTabKeys = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const index = TAB_IDS.indexOf(activeTab);
    let next = index;
    if (event.key === "ArrowLeft") {
      next = (index - 1 + TAB_IDS.length) % TAB_IDS.length;
    } else if (event.key === "ArrowRight") {
      next = (index + 1) % TAB_IDS.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = TAB_IDS.length - 1;
    }
    selectTab(TAB_IDS[next]);
    requestAnimationFrame(() =>
      document.getElementById(`tab-${TAB_IDS[next]}`)?.focus(),
    );
  };

  if (loading) {
    return <AdminConsoleSkeleton />;
  }

  return (
    <>
      <div className="adm brand-page ng-container py-8">
        {/* Page header */}
        <div className="adm-head">
          <p className="adm-crumb">Admin</p>
          <h1 className="adm-h1">Console</h1>
          <p className="adm-sub">
            Manage the meal database, exercise library, split templates, and
            users.
          </p>
        </div>

        {notice && (
          <div className={`adm-notice ${notice.tone}`} role="status">
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="adm-icon"
              aria-label="Dismiss message"
            >
              {I.x}
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="adm-tabs" role="tablist" aria-label="Admin sections">
          {[
            { id: "meals", name: "Meals", sub: "Database", icon: I.utensils },
            { id: "gym", name: "Gym", sub: "Library", icon: I.dumbbell },
            { id: "users", name: "Users", sub: "Directory", icon: I.users },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={handleTabKeys}
              className={`adm-tab ${activeTab === tab.id ? "on" : ""}`}
            >
              <span className="adm-tab-ico">{tab.icon}</span>
              <span>
                <span className="adm-tab-name">{tab.name}</span>
                <span className="adm-tab-sub" style={{ display: "block" }}>
                  {tab.sub}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* Meal Management Section */}
        {activeTab === "meals" && (
          <div
            id="panel-meals"
            role="tabpanel"
            aria-labelledby="tab-meals"
            className="space-y-5"
          >
            {!showForm && (
              <div className="adm-toolbar">
                <div className="adm-search">
                  {I.search}
                  <input
                    type="search"
                    value={mealQuery}
                    onChange={(e) => setMealQuery(e.target.value)}
                    placeholder="Search meals, categories, servings"
                    aria-label="Search meals"
                  />
                  {mealQuery && (
                    <button
                      type="button"
                      className="adm-search-x"
                      onClick={() => setMealQuery("")}
                      aria-label="Clear search"
                    >
                      {I.x}
                    </button>
                  )}
                </div>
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
                <div
                  className="adm-sec"
                  style={{ marginTop: 0, marginBottom: 12 }}
                >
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
                    {I.x}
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
                          Leave a field empty if the source didn&apos;t measure
                          it — empty is not zero.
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
                          above, so that field has to state grams (e.g.
                          &ldquo;250 g&rdquo;).
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="pt-4 flex justify-end gap-3"
                    style={{ borderTop: "1px solid var(--line)" }}
                  >
                    <button
                      type="button"
                      onClick={resetForm}
                      className="adm-ghost"
                    >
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
                          <span className="tname">
                            {toTitleCase(meal.name)}
                          </span>
                          {/* Mobile only details */}
                          <div className="sm:hidden mt-2 flex flex-col gap-1.5">
                            <span style={{ fontSize: 12 }}>
                              {meal.servingSize} •{" "}
                              <span className="tnum">
                                {meal.macros.calories}
                              </span>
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
                      <td className="hidden sm:table-cell">
                        {meal.servingSize}
                      </td>
                      <td className="hidden sm:table-cell">
                        <span className="tnum">{meal.macros.calories}</span>
                        <span className="tunit">kcal</span>
                      </td>
                      <td className="hidden md:table-cell">
                        <span className="adm-chip pro">
                          {meal.macros.protein}g
                        </span>
                      </td>
                      <td className="hidden md:table-cell">
                        <span className="adm-chip car">
                          {meal.macros.carbs}g
                        </span>
                      </td>
                      <td className="hidden md:table-cell">
                        <span className="adm-chip fat">
                          {meal.macros.fats}g
                        </span>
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
                            {I.pencil}
                          </button>
                          <button
                            onClick={() => handleDelete(meal._id)}
                            className="adm-icon danger"
                            title="Delete meal"
                            aria-label={`Delete ${meal.name}`}
                          >
                            {I.trash}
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
        )}

        {/* Gym Management Section */}
        {activeTab === "gym" && (
          <div>
            {/* Split Templates Management */}
            <div className="adm-sec" style={{ marginTop: 0, marginBottom: 18 }}>
              <div>
                <h2>Split templates</h2>
                <p>
                  Curated training splits users can adopt, then customize freely
                  — their fork is their own.
                </p>
              </div>
              {!showTemplateForm && (
                <button onClick={openNewTemplate} className="adm-btn">
                  New template
                </button>
              )}
            </div>

            {!showTemplateForm && (
              <div style={{ display: "grid", gap: 14 }}>
                {templates.map((tpl) => (
                  <div
                    key={tpl._id}
                    className="adm-card"
                    style={{ padding: 18 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            flexWrap: "wrap",
                          }}
                        >
                          <h3
                            style={{
                              fontSize: 15,
                              fontWeight: 600,
                              letterSpacing: "-.02em",
                              color: "var(--t1)",
                              margin: 0,
                            }}
                          >
                            {tpl.name}
                          </h3>
                          {tpl.isDefault && (
                            <span
                              style={{
                                fontFamily: "var(--font-mono)",
                                fontSize: 10,
                                fontWeight: 500,
                                letterSpacing: ".06em",
                                textTransform: "uppercase",
                                color: "var(--t2)",
                                background: "var(--sunken)",
                                border: "1px solid var(--line)",
                                padding: "3px 8px",
                                borderRadius: 6,
                              }}
                            >
                              Default
                            </span>
                          )}
                        </div>
                        {tpl.description && (
                          <p
                            style={{
                              fontSize: 12,
                              fontWeight: 400,
                              color: "var(--t2)",
                              margin: "3px 0 0",
                            }}
                          >
                            {tpl.description}
                          </p>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          onClick={() => openEditTemplate(tpl)}
                          className="adm-icon"
                          aria-label={`Edit ${tpl.name}`}
                        >
                          {I.pencil}
                        </button>
                        <button
                          onClick={() => handleDeleteTemplate(tpl)}
                          className="adm-icon danger"
                          aria-label={`Delete ${tpl.name}`}
                        >
                          {I.trash}
                        </button>
                      </div>
                    </div>
                    <div className="adm-days" style={{ marginTop: 14 }}>
                      {TEMPLATE_DAYS.map((day) => (
                        <div
                          key={day}
                          className="adm-day"
                          style={{ padding: 10 }}
                        >
                          <div className="adm-day-h">
                            <span>{day.substring(0, 3)}</span>
                          </div>
                          {(tpl.days?.[day] || []).length > 0 ? (
                            tpl.days[day].map((group, idx) => (
                              <span key={idx} className="adm-day-chip">
                                {group}
                              </span>
                            ))
                          ) : (
                            <div className="adm-day-rest">Rest</div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                {templates.length === 0 && (
                  <div className="adm-empty">
                    No templates yet — create one so users have a starting
                    split.
                  </div>
                )}
              </div>
            )}

            {/* Template Form */}
            {showTemplateForm && editingTemplate && (
              <form
                onSubmit={handleTemplateSubmit}
                className="adm-card adm-form"
                style={{ marginBottom: 24 }}
              >
                <div className="flex items-center justify-between mb-5">
                  <h3>
                    {editingTemplate._id ? "Edit template" : "New template"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTemplateForm(false);
                      setEditingTemplate(null);
                    }}
                    className="adm-icon"
                    aria-label="Close form"
                  >
                    {I.x}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="adm-lbl" htmlFor="tpl-name">
                      Template name
                    </label>
                    <input
                      id="tpl-name"
                      className="adm-in"
                      value={editingTemplate.name}
                      onChange={(e) =>
                        setEditingTemplate({
                          ...editingTemplate,
                          name: e.target.value,
                        })
                      }
                      placeholder="e.g. Push Pull Legs"
                      maxLength={40}
                      minLength={2}
                      required
                    />
                  </div>
                  <div>
                    <label className="adm-lbl" htmlFor="tpl-desc">
                      Description (optional)
                    </label>
                    <input
                      id="tpl-desc"
                      className="adm-in"
                      value={editingTemplate.description}
                      onChange={(e) =>
                        setEditingTemplate({
                          ...editingTemplate,
                          description: e.target.value,
                        })
                      }
                      placeholder="One line on who it's for"
                      maxLength={140}
                    />
                  </div>
                </div>

                <label
                  className={`adm-check ${editingTemplate.isDefault ? "on" : ""}`}
                  style={{ marginTop: 16, width: "fit-content" }}
                >
                  <input
                    type="checkbox"
                    checked={editingTemplate.isDefault}
                    onChange={(e) =>
                      setEditingTemplate({
                        ...editingTemplate,
                        isDefault: e.target.checked,
                      })
                    }
                  />
                  Set as default — new users start with this split
                </label>

                <div className="mt-5">
                  <label className="adm-lbl">
                    Weekly split — pick 1-4 muscle groups per day
                  </label>
                  <div className="adm-days">
                    {TEMPLATE_DAYS.map((day) => (
                      <div key={day} className="adm-day">
                        <div className="adm-day-h">
                          <span>{day.substring(0, 3)}</span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 5,
                          }}
                        >
                          {TEMPLATE_GROUPS.map((group) => {
                            const on = (
                              editingTemplate.days[day] || []
                            ).includes(group);
                            return (
                              <label
                                key={group}
                                className={`adm-check ${on ? "on" : ""}`}
                                style={{ padding: "7px 10px", fontSize: 12 }}
                              >
                                <input
                                  type="checkbox"
                                  checked={on}
                                  onChange={() =>
                                    toggleTemplateDayGroup(day, group)
                                  }
                                />
                                {group}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTemplateForm(false);
                      setEditingTemplate(null);
                    }}
                    className="adm-ghost"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="adm-btn"
                    disabled={savingTemplate}
                  >
                    {savingTemplate
                      ? "Saving…"
                      : editingTemplate._id
                        ? "Update template"
                        : "Create template"}
                  </button>
                </div>
              </form>
            )}

            {/* Exercise Management */}
            <div
              className="adm-sec"
              style={{ borderTop: "1px solid var(--line)", paddingTop: 30 }}
            >
              <div>
                <h2>Exercise library</h2>
                <p>Manage the exercise database.</p>
              </div>
              {!showExerciseForm && (
                <button
                  onClick={() => setShowExerciseForm(true)}
                  className="adm-btn"
                >
                  Add new exercise
                </button>
              )}
            </div>

            <div className="adm-toolbar" style={{ marginTop: -10 }}>
              <div className="adm-search">
                {I.search}
                <input
                  type="search"
                  value={gymQuery}
                  onChange={(e) => setGymQuery(e.target.value)}
                  placeholder="Search exercises, types or muscle groups"
                  aria-label="Search exercises"
                />
                {gymQuery && (
                  <button
                    type="button"
                    className="adm-search-x"
                    onClick={() => setGymQuery("")}
                    aria-label="Clear search"
                  >
                    {I.x}
                  </button>
                )}
              </div>
              <span className="adm-toolbar-count">
                {gymResultCount} of {exercises.length} exercises
              </span>
            </div>

            {/* Exercise Form */}
            {showExerciseForm && (
              <div
                ref={exerciseFormRef}
                className="adm-card adm-form"
                style={{ marginBottom: 24 }}
              >
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-5">
                  <h3>
                    {editingExercise ? "Edit exercise" : "Add new exercise"}
                  </h3>

                  {/* Desktop buttons */}
                  <div className="hidden md:flex gap-3">
                    <button
                      type="button"
                      onClick={resetExerciseForm}
                      className="adm-ghost"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="exercise-form"
                      className="adm-btn"
                    >
                      {editingExercise ? "Update" : "Save"}
                    </button>
                  </div>
                </div>

                <form
                  id="exercise-form"
                  onSubmit={handleExerciseSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  <div className="relative muscle-group-dropdown">
                    <label className="adm-lbl">Muscle group</label>
                    <input
                      type="text"
                      value={muscleGroupSearch || exerciseFormData.muscleGroup}
                      onChange={(e) => {
                        setMuscleGroupSearch(e.target.value);
                        setShowMuscleGroupDropdown(true);
                      }}
                      onFocus={() => setShowMuscleGroupDropdown(true)}
                      className="adm-in"
                      placeholder="Search or select…"
                      required={!exerciseFormData.muscleGroup}
                    />
                    {showMuscleGroupDropdown && (
                      <div className="adm-dd" data-lenis-prevent="true">
                        {uniqueMuscleGroups
                          .filter((group) => group !== "Rest Day")
                          .filter((group) =>
                            group
                              .toLowerCase()
                              .includes(muscleGroupSearch.toLowerCase()),
                          )
                          .map((group) => (
                            <button
                              key={group}
                              type="button"
                              onClick={() => {
                                setExerciseFormData({
                                  ...exerciseFormData,
                                  muscleGroup: group,
                                });
                                setMuscleGroupSearch("");
                                setShowMuscleGroupDropdown(false);
                              }}
                            >
                              {group}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="adm-lbl">Exercise name</label>
                    <input
                      type="text"
                      value={exerciseFormData.name}
                      onChange={(e) =>
                        setExerciseFormData({
                          ...exerciseFormData,
                          name: e.target.value,
                        })
                      }
                      className="adm-in"
                      placeholder="e.g., Incline Dumbbell Press"
                      required
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="adm-lbl">Exercise type</label>
                    <select
                      value={exerciseFormData.type}
                      onChange={(e) =>
                        setExerciseFormData({
                          ...exerciseFormData,
                          type: e.target.value,
                        })
                      }
                      className="adm-in"
                      required
                    >
                      <option value="COMPOUND">Compound movement</option>
                      <option value="ISOLATION">Isolation movement</option>
                    </select>
                  </div>

                  {/* Mobile buttons */}
                  <div
                    className="md:col-span-2 flex flex-col-reverse gap-3 md:hidden"
                    style={{
                      borderTop: "1px solid var(--line)",
                      paddingTop: 16,
                    }}
                  >
                    <button
                      type="button"
                      onClick={resetExerciseForm}
                      className="adm-ghost w-full"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="adm-btn w-full">
                      {editingExercise ? "Update" : "Save"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Exercise List by Muscle Group */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {gymGroups.map(
                ({ group: muscleGroup, items: groupExercises }) => {
                  return (
                    <div key={muscleGroup} className="adm-eg">
                      <div className="adm-eg-h">
                        <h4>{muscleGroup}</h4>
                        <span className="count">
                          {groupExercises.length} exercises
                        </span>
                      </div>

                      {/* Desktop table */}
                      <div className="hidden md:block adm-tblwrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Exercise name</th>
                              <th>Type</th>
                              <th style={{ textAlign: "right" }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {groupExercises.map((exercise) => (
                              <tr key={exercise.id}>
                                <td>{exercise.name}</td>
                                <td>
                                  <span
                                    className={`adm-type ${exercise.type === "COMPOUND" ? "compound" : ""}`}
                                  >
                                    {exercise.type === "COMPOUND" && <i />}
                                    {exercise.type}
                                  </span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      onClick={() =>
                                        handleEditExercise(exercise)
                                      }
                                      className="adm-icon"
                                      title="Edit"
                                      aria-label={`Edit ${exercise.name}`}
                                    >
                                      {I.pencil}
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleDeleteExercise(exercise.id)
                                      }
                                      className="adm-icon danger"
                                      title="Delete"
                                      aria-label={`Delete ${exercise.name}`}
                                    >
                                      {I.trash}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile cards */}
                      <div className="md:hidden">
                        {groupExercises.map((exercise) => (
                          <div
                            key={exercise.id}
                            className="p-4 flex justify-between gap-3"
                            style={{ borderBottom: "1px solid var(--line)" }}
                          >
                            <div>
                              <h5
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: "var(--t1)",
                                  margin: 0,
                                }}
                              >
                                {exercise.name}
                              </h5>
                              <span
                                className={`adm-type ${exercise.type === "COMPOUND" ? "compound" : ""}`}
                                style={{ marginTop: 8, display: "inline-flex" }}
                              >
                                {exercise.type === "COMPOUND" && <i />}
                                {exercise.type}
                              </span>
                            </div>
                            <div className="flex flex-col gap-2">
                              <button
                                onClick={() => handleEditExercise(exercise)}
                                className="adm-icon"
                                aria-label={`Edit ${exercise.name}`}
                              >
                                {I.pencil}
                              </button>
                              <button
                                onClick={() =>
                                  handleDeleteExercise(exercise.id)
                                }
                                className="adm-icon danger"
                                aria-label={`Delete ${exercise.name}`}
                              >
                                {I.trash}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                },
              )}
            </div>
            {gymGroups.length === 0 && (
              <div className="adm-empty" style={{ borderRadius: 12 }}>
                {gymQuery.trim()
                  ? `No exercises match “${gymQuery.trim()}”.`
                  : "No exercises yet — add the first one."}
              </div>
            )}
          </div>
        )}

        {/* Users Management Section */}
        {activeTab === "users" && (
          <div>
            <div className="adm-sec" style={{ marginTop: 0 }}>
              <div>
                <h2>Registered users</h2>
                <p>Manage and review user progress and statistics.</p>
              </div>
            </div>

            <div className="adm-toolbar">
              <div className="adm-search">
                {I.search}
                <input
                  type="search"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search users by name or email"
                  aria-label="Search users"
                />
                {userQuery && (
                  <button
                    type="button"
                    className="adm-search-x"
                    onClick={() => setUserQuery("")}
                    aria-label="Clear search"
                  >
                    {I.x}
                  </button>
                )}
              </div>
              <span className="adm-toolbar-count">
                {filteredUsers.length} of {users.length} users
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredUsers.map((userData) => {
                const stats = userData.stats || {};
                const macros = stats.averageMacros || {};
                const p = Number(macros.protein) || 0;
                const c = Number(macros.carbs) || 0;
                const f = Number(macros.fats) || 0;
                // Avoid division by zero
                const totalWeight = p + c + f || 1;

                return (
                  <div
                    key={userData._id}
                    className="adm-user"
                    onClick={() => router.push(`/admin/user/${userData._id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/admin/user/${userData._id}`);
                      }
                    }}
                  >
                    {/* User header */}
                    <div className="flex items-center gap-4 mb-5">
                      <div className="adm-ava">
                        {userData.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3
                          style={{
                            fontSize: 15,
                            fontWeight: 600,
                            letterSpacing: "-.02em",
                            color: "var(--t1)",
                            margin: 0,
                          }}
                          className="truncate"
                        >
                          {toTitleCase(userData.name)}
                        </h3>
                        <p
                          style={{
                            fontSize: 12,
                            fontWeight: 400,
                            color: "var(--t3)",
                            margin: 0,
                          }}
                          className="truncate"
                        >
                          {userData.email}
                        </p>
                      </div>
                    </div>

                    {/* Stats summary */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="adm-mini">
                        <span>Days logged</span>
                        <b>{stats.daysLogged || 0}</b>
                      </div>
                      <div className="adm-mini">
                        <span>Last activity</span>
                        <b style={{ fontSize: 12, fontWeight: 500 }}>
                          {stats.latestLogDate || "Inactive"}
                        </b>
                      </div>
                    </div>

                    {/* Average macros */}
                    {stats.daysLogged > 0 ? (
                      <div className="mb-4">
                        <div className="flex items-end justify-between">
                          <span
                            style={{
                              fontFamily: "var(--font-mono)",
                              fontSize: 10,
                              fontWeight: 500,
                              letterSpacing: ".06em",
                              textTransform: "uppercase",
                              color: "var(--t3)",
                            }}
                          >
                            Avg intake
                          </span>
                          <span className="tnum" style={{ fontSize: 13 }}>
                            {macros.calories}
                            <span className="tunit">kcal</span>
                          </span>
                        </div>

                        <div className="adm-mbar">
                          <i
                            style={{
                              width: `${(p / totalWeight) * 100}%`,
                              background: "var(--pro)",
                            }}
                            title="Protein"
                          />
                          <i
                            style={{
                              width: `${(c / totalWeight) * 100}%`,
                              background: "var(--car)",
                            }}
                            title="Carbs"
                          />
                          <i
                            style={{
                              width: `${(f / totalWeight) * 100}%`,
                              background: "var(--green)",
                            }}
                            title="Fats"
                          />
                        </div>

                        <div className="adm-mrow">
                          <span style={{ color: "var(--pro)" }}>P {p}g</span>
                          <span style={{ color: "var(--car)" }}>C {c}g</span>
                          <span style={{ color: "var(--green)" }}>F {f}g</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="adm-mini"
                        style={{ marginBottom: 16, padding: "18px 11px" }}
                      >
                        <span>No log data available</span>
                      </div>
                    )}

                    {/* Member since */}
                    <div
                      className="flex items-center justify-between pt-4"
                      style={{ borderTop: "1px solid var(--line)" }}
                    >
                      <div
                        className="flex items-center gap-1.5"
                        style={{
                          fontSize: 12,
                          fontWeight: 400,
                          color: "var(--t3)",
                        }}
                      >
                        {I.calendar}
                        {new Date(userData.createdAt).toLocaleDateString()}
                      </div>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          letterSpacing: "-.01em",
                          color: "var(--t1)",
                        }}
                      >
                        View profile →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredUsers.length === 0 && (
              <div className="adm-empty" style={{ borderRadius: 12 }}>
                {userQuery.trim()
                  ? `No users match “${userQuery.trim()}”.`
                  : "No users found — wait for users to register."}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
