"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useAuth } from "@/providers/AuthContext";
import AdminSection, {
  AdminSearch,
  icons,
  scrollToEditor,
} from "../AdminSection";
import { MUSCLE_GROUPS } from "@/lib/constants";
import SplitTemplates from "./SplitTemplates";

export default function AdminGymPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  function notify(tone, text) {
    setNotice({ tone, text });
  }

  const exerciseFormRef = useRef(null);
  const [gymQuery, setGymQuery] = useState("");
  const [templates, setTemplates] = useState([]);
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.isAdmin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchGymData();
    }
  }, [user]);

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
      scrollToEditor(exerciseFormRef.current);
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

  /* Groups with nothing to show are dropped: eight empty exercise tables are
     noise, not information. */
  const gymGroups = useMemo(() => {
    const q = gymQuery.trim().toLowerCase();
    return MUSCLE_GROUPS.map((group) => ({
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
    })).filter((entry) => entry.items.length > 0);
  }, [exercises, gymQuery]);

  const gymResultCount = gymGroups.reduce(
    (total, entry) => total + entry.items.length,
    0,
  );

  return (
    <AdminSection
      title="Gym"
      blurb="Manage the exercise library and the split templates members start from."
      loading={loading}
      notice={notice}
      setNotice={setNotice}
    >
      <div>
        <SplitTemplates
          templates={templates}
          notify={notify}
          onChange={fetchGymData}
        />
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
          <AdminSearch
            value={gymQuery}
            onChange={setGymQuery}
            placeholder="Search exercises, types or muscle groups"
            label="Search exercises"
          />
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
              <h3>{editingExercise ? "Edit exercise" : "Add new exercise"}</h3>

              {/* Desktop buttons */}
              <div className="hidden md:flex gap-3">
                <button
                  type="button"
                  onClick={resetExerciseForm}
                  className="adm-ghost"
                >
                  Cancel
                </button>
                <button type="submit" form="exercise-form" className="adm-btn">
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
                    {MUSCLE_GROUPS.filter((group) =>
                      group
                        .toLowerCase()
                        .includes(muscleGroupSearch.toLowerCase()),
                    ).map((group) => (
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
          {gymGroups.map(({ group: muscleGroup, items: groupExercises }) => {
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
                                onClick={() => handleEditExercise(exercise)}
                                className="adm-icon"
                                title="Edit"
                                aria-label={`Edit ${exercise.name}`}
                              >
                                {icons.pencil}
                              </button>
                              <button
                                onClick={() =>
                                  handleDeleteExercise(exercise.id)
                                }
                                className="adm-icon danger"
                                title="Delete"
                                aria-label={`Delete ${exercise.name}`}
                              >
                                {icons.trash}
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
                          {icons.pencil}
                        </button>
                        <button
                          onClick={() => handleDeleteExercise(exercise.id)}
                          className="adm-icon danger"
                          aria-label={`Delete ${exercise.name}`}
                        >
                          {icons.trash}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {gymGroups.length === 0 && (
          <div className="adm-empty" style={{ borderRadius: 12 }}>
            {gymQuery.trim()
              ? `No exercises match “${gymQuery.trim()}”.`
              : "No exercises yet — add the first one."}
          </div>
        )}
      </div>
    </AdminSection>
  );
}
