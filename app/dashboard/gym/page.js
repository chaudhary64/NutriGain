"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { Underline } from "@/components/HeroArt";
import NavIcon from "@/components/NavIcon";
import Link from "next/link";
import { useAuth } from "@/providers/AuthContext";
import { format, parseISO } from "date-fns";
import { buildExerciseSections } from "@/lib/training/muscle-groups";
import {
  exerciseMedia,
  EXERCISE_MEDIA_CREDIT,
} from "@/lib/training/exercise-media";
import { WEEKDAYS } from "@/lib/constants";
import GymSkeleton from "./loading";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Icon, ICONS } from "../Icon";
import ToastHost, { useToasts } from "../ToastHost";
import { toTitleCase } from "@/lib/format";
import "./gym.css";

/* Recharts chrome in Meridian colors */
const AXIS_TICK = { fill: "var(--t3)", fontSize: 12 };
const RT_GRID = "var(--track)";

const exerciseName = (str) =>
  toTitleCase(str)
    .replace(/\(\s+/g, "(") // "Fly( Lower Chest )" → "Fly(Lower Chest)"
    .replace(/\s+\)/g, ")");

/* Status is carried by the label, not by a coloured fill: chips stay neutral
   so the ink/hairline chrome holds. */
const STATUS_META = {
  completed: { label: "Completed" },
  "partially-completed": { label: "Partial" },
  "not-completed": { label: "Pending" },
};

export default function GymTrackingPage() {
  const { user, checkAuth } = useAuth();

  // Data State
  const [exercises, setExercises] = useState([]);
  const [splitDays, setSplitDays] = useState({}); // raw user schedule: { Monday: [...], ... }
  // Per-day exercise picks from Account → Training split: { Monday: [id, ...] }.
  // A day absent here keeps the muscle-group default.
  const [splitExercises, setSplitExercises] = useState({});

  // Per-dataset failure flags — every initial-load fetch surfaces its own
  // inline notice (with retry) instead of failing silently.
  const [dataErrors, setDataErrors] = useState({});
  const [dataErrorsTick, setDataErrorsTick] = useState(0); // retry lever
  const setDataError = (key, failed) =>
    setDataErrors((prev) =>
      prev[key] === failed ? prev : { ...prev, [key]: failed },
    );

  /** Inline "couldn't load X" notice with a retry button, for dataset `key`. */
  const renderStaleNotice = (key, message) =>
    dataErrors[key] ? (
      <div className="st-notice" role="alert">
        <span>{message}</span>
        <button type="button" onClick={() => setDataErrorsTick((t) => t + 1)}>
          Retry
        </button>
      </div>
    ) : null;

  // UI State
  const [loading, setLoading] = useState(true);
  const [setDrafts, setSetDrafts] = useState({}); // exerciseId -> [{weight, reps}]
  const [selectedSession, setSelectedSession] = useState(null); // session for the selected date (source of set editor seeds)
  const [savingExercise, setSavingExercise] = useState(null); // exerciseId being saved
  const [savedExercises, setSavedExercises] = useState({}); // exerciseId -> true (flash)
  const [newPRs, setNewPRs] = useState({}); // exerciseId -> { newPR, previousPR }
  const [currentDate, setCurrentDate] = useState(
    format(new Date(), "yyyy-MM-dd"),
  );
  const { toasts, pushToast, dismissToast } = useToasts();
  const statusMenuRef = useRef(null); // closes the day-status menu after a pick
  const prRequestRef = useRef(null); // exerciseId of the trend request in flight

  // Recharts keeps the width it measured on mount, so it goes stale when its
  // column changes width (window resize, breakpoint). The chart's slot reports
  // its own width instead, which also settles once the series loads.
  const [trendWidth, setTrendWidth] = useState(0);
  const trendObserver = useRef(null);
  const attachTrend = useCallback((node) => {
    trendObserver.current?.disconnect();
    if (!node) return;
    const measure = () =>
      setTrendWidth(Math.round(node.getBoundingClientRect().width));
    measure();
    trendObserver.current = new ResizeObserver(measure);
    trendObserver.current.observe(node);
  }, []);

  // Day status
  const [todayGymStatus, setTodayGymStatus] = useState("not-completed");

  // Forms
  const [prSeries, setPrSeries] = useState([]); // six-month top-set series for the open row
  // Session board: one exercise expanded at a time, and none of them on load.
  // null = the board is fully collapsed; a row opens only when picked.
  const [openExerciseId, setOpenExerciseId] = useState(null);

  // Warm-up editor — per-exercise, persisted via PUT /api/exercises/[id]
  const [wuExerciseId, setWuExerciseId] = useState(null);
  const [wuDraft, setWuDraft] = useState([]);
  const [savingWarmUp, setSavingWarmUp] = useState(null); // exerciseId being saved

  // Manual PR editor — weight + optional date (auto-detection only fires on heavier logged sets)
  const [prEditExerciseId, setPrEditExerciseId] = useState(null);
  const [prEditDraft, setPrEditDraft] = useState({ weight: "", date: "" });
  const [savingPrEdit, setSavingPrEdit] = useState(false);

  // Initial Fetch Setup
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const dismiss = (event) => {
      const menu = statusMenuRef.current;
      if (menu?.open && !menu.contains(event.target)) menu.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  const fetchGymHistory = async () => {
    try {
      const res = await fetch(`/api/daily-log?date=${currentDate}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTodayGymStatus(data.dailyLog?.gymStatus || "not-completed");
      setDataError("history", false);
    } catch (error) {
      console.error("Error fetching gym history:", error);
      setDataError("history", true);
    }
  };

  const fetchGymData = async () => {
    try {
      const [exercisesRes, scheduleRes] = await Promise.all([
        fetch("/api/exercises"),
        fetch("/api/workout-schedule"),
      ]);

      if (!exercisesRes.ok || !scheduleRes.ok)
        throw new Error("Plan unavailable");
      const exercisesData = await exercisesRes.json();
      const scheduleData = await scheduleRes.json();

      if (Array.isArray(exercisesData)) setExercises(exercisesData);

      const rawDays = scheduleData?.days;
      const days = Array.isArray(rawDays)
        ? Object.fromEntries(rawDays)
        : rawDays;
      if (days && typeof days === "object") {
        setSplitDays(days);
      }

      const picks = scheduleData?.exercises;
      if (picks && typeof picks === "object" && !Array.isArray(picks)) {
        const normalized = {};
        for (const [day, ids] of Object.entries(picks)) {
          if (Array.isArray(ids)) normalized[day] = ids.map(String);
        }
        setSplitExercises(normalized);
      } else {
        setSplitExercises({});
      }
      setDataError("plan", false);
    } catch (error) {
      console.error("Error fetching gym data:", error);
      setDataError("plan", true);
    }
  };

  const fetchSession = async () => {
    try {
      const res = await fetch(`/api/workout-sessions?date=${currentDate}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setSelectedSession(data.session || null); // the set editor seeds from this date's session
      setDataError("session", false);
    } catch (error) {
      console.error("Error fetching workout session:", error);
      setDataError("session", true);
    }
  };

  // `loading` starts true, so refreshes run in place instead of toggling it
  // synchronously from the effect below.
  const fetchData = useEffectEvent(async () => {
    await Promise.all([fetchGymData(), fetchGymHistory(), fetchSession()]);

    setLoading(false);
  });

  // Fetch on mount/date change and again when the tab regains focus. Declared
  // after the fetchers so every callback the effect calls already exists; the
  // one-tick deferral keeps the fetch chain out of the effect body.
  useEffect(() => {
    if (!user) return undefined;
    const id = setTimeout(() => fetchData(), 0);
    return () => clearTimeout(id);
  }, [user, dataErrorsTick, currentDate]);

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkAuth();
        if (user) {
          fetchData();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [user, checkAuth]);

  const handleGymStatusUpdate = async (status) => {
    const prev = todayGymStatus;
    try {
      const res = await fetch("/api/daily-log", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gymStatus: status,
          date: currentDate,
        }),
      });

      if (res.ok) {
        setTodayGymStatus(status);
        pushToast(
          status === prev
            ? `Status set to ${STATUS_META[status]?.label}.`
            : `Marked ${STATUS_META[status]?.label.toLowerCase()}${isToday ? " for today" : ` for ${format(parseISO(currentDate), "d MMM")}`}.`,
        );
      } else {
        pushToast(
          "Couldn't update status. Check your connection and retry.",
          "error",
        );
      }
    } catch (error) {
      console.error("Error updating gym status:", error);
      pushToast(
        "Couldn't update status. Check your connection and retry.",
        "error",
      );
    }
  };

  // ---------- Workout sessions (numeric sets) ----------

  const getSetsFor = (exerciseId) => {
    if (setDrafts[exerciseId] !== undefined) return setDrafts[exerciseId];
    const logged = (selectedSession?.exercises || []).find(
      (e) => e.exercise === exerciseId || e.exercise?.toString() === exerciseId,
    );
    return logged?.sets?.length ? [...logged.sets] : [{ weight: "", reps: "" }];
  };

  // Warm-up set editing — mirrors the working-set rows, but saves to the
  // per-user exercise profile so it persists across every training day.
  const openWarmUpEdit = (ex) => {
    setWuExerciseId(ex._id);
    setWuDraft(
      ex.warmUpSets?.length > 0
        ? ex.warmUpSets.map((s) => ({ ...s }))
        : [{ weight: "", reps: "" }],
    );
  };

  const updateWuSet = (index, field, value) => {
    setWuDraft((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    );
  };

  const addWuRow = () =>
    setWuDraft((prev) => [...prev, { weight: "", reps: "" }]);

  const removeWuRow = (index) =>
    setWuDraft((prev) =>
      prev.length > 1
        ? prev.filter((_, i) => i !== index)
        : [{ weight: "", reps: "" }],
    );

  const handleSaveWarmUp = async () => {
    const sets = wuDraft
      .map((s) => ({
        weight: parseFloat(s.weight),
        reps: parseInt(s.reps, 10),
      }))
      .filter(
        (s) =>
          Number.isFinite(s.weight) &&
          s.weight >= 0 &&
          Number.isInteger(s.reps) &&
          s.reps >= 0,
      );

    setSavingWarmUp(wuExerciseId);
    try {
      const res = await fetch(`/api/exercises/${wuExerciseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warmUpSets: sets }),
      });
      const data = await res.json();
      if (res.ok) {
        setExercises((prev) =>
          prev.map((e) =>
            e._id === wuExerciseId
              ? { ...e, warmUpSets: data.warmUpSets || [] }
              : e,
          ),
        );
        setWuExerciseId(null);
        pushToast("Warm-up saved for this exercise.");
      } else {
        pushToast(
          data.error || "Couldn't save the warm-up. Try again.",
          "error",
        );
      }
    } catch (error) {
      console.error("Error saving warm-up:", error);
      pushToast("Network error — warm-up wasn't saved. Try again.", "error");
    } finally {
      setSavingWarmUp(null);
    }
  };

  // Manual PR — for weights set before the app or on untracked machines.
  // Safe alongside auto-detection: the logger only promotes strictly heavier sets.
  const openPrEdit = (ex) => {
    setPrEditExerciseId(ex._id);
    setPrEditDraft({
      weight: ex.prWeight != null ? String(ex.prWeight) : "",
      date: ex.lastPRDate || format(new Date(), "yyyy-MM-dd"),
    });
  };

  const handleSavePrEdit = async () => {
    const parsed = parseFloat(prEditDraft.weight);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000) {
      pushToast("PR weight must be between 0 and 1000 kg.", "error");
      return;
    }

    setSavingPrEdit(true);
    try {
      const res = await fetch(`/api/exercises/${prEditExerciseId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prWeight: parsed,
          lastPRDate: prEditDraft.date,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setExercises((prev) =>
          prev.map((e) =>
            e._id === prEditExerciseId
              ? {
                  ...e,
                  prWeight: data.prWeight ?? null,
                  lastPRDate: data.lastPRDate ?? "",
                }
              : e,
          ),
        );
        setPrEditExerciseId(null);
        pushToast(`Personal best updated — ${parsed} kg.`);
      } else {
        pushToast(data.error || "Couldn't update the PR. Try again.", "error");
      }
    } catch (error) {
      console.error("Error updating PR:", error);
      pushToast("Network error — PR wasn't updated. Try again.", "error");
    } finally {
      setSavingPrEdit(false);
    }
  };

  const updateSet = (exerciseId, index, field, value) => {
    setSetDrafts((prev) => {
      const base =
        prev[exerciseId] !== undefined
          ? prev[exerciseId]
          : getSetsFor(exerciseId);
      const sets = base.map((s, i) =>
        i === index ? { ...s, [field]: value } : s,
      );
      return { ...prev, [exerciseId]: sets };
    });
  };

  // New rows prefill weight from the previous set — between rest timers the
  // next attempt is usually the same load, so the athlete edits (or skips)
  // instead of retyping. Focus follows the new row one frame later, once React
  // has committed it; a state flag here would only re-run an effect to undo it.
  const addSetRow = (exerciseId) => {
    setSetDrafts((prev) => {
      const base =
        prev[exerciseId] !== undefined
          ? prev[exerciseId]
          : getSetsFor(exerciseId);
      // The most recent set that actually carries a load wins: an Enter pressed
      // on an untouched row must not blank out the rest of the column.
      const last =
        [...base].reverse().find((r) => r.weight !== "" && r.weight != null) ||
        base[base.length - 1];
      return {
        ...prev,
        [exerciseId]: [...base, { weight: last?.weight || "", reps: "" }],
      };
    });
    requestAnimationFrame(() => {
      const rows = document.querySelectorAll(
        `[data-ex-sets="${exerciseId}"] > div`,
      );
      const input = rows[rows.length - 1]?.querySelector("input");
      if (input) input.focus();
    });
  };

  // Enter in a reps field commits the row (same as clicking Add set) instead
  // of submitting nothing — the keyboard path through the logging loop.
  const handleSetRowKeyDown = (e, exerciseId) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    addSetRow(exerciseId);
  };

  const removeSetRow = (exerciseId, index) => {
    setSetDrafts((prev) => {
      const base =
        prev[exerciseId] !== undefined
          ? prev[exerciseId]
          : getSetsFor(exerciseId);
      const sets = base.filter((_, i) => i !== index);
      return {
        ...prev,
        [exerciseId]: sets.length > 0 ? sets : [{ weight: "", reps: "" }],
      };
    });
  };

  const handleSaveSessionSets = async (exerciseId) => {
    setSavingExercise(exerciseId);
    try {
      const draft = setDrafts[exerciseId] ?? getSetsFor(exerciseId);
      const sets = draft
        .map((s) => ({
          weight: parseFloat(s.weight),
          reps: parseInt(s.reps, 10),
        }))
        .filter(
          (s) =>
            Number.isFinite(s.weight) &&
            s.weight >= 0 &&
            Number.isInteger(s.reps) &&
            s.reps >= 0,
        );

      if (sets.length === 0) {
        pushToast(
          "Add at least one set with a weight and reps before logging.",
          "error",
        );
        return;
      }

      const res = await fetch("/api/workout-sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: currentDate,
          mode: "replace",
          exercises: [{ exercise: exerciseId, sets }],
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSelectedSession(data.session || null);
        setSetDrafts((prev) => {
          const next = { ...prev };
          delete next[exerciseId];
          return next;
        });
        setSavedExercises((prev) => ({ ...prev, [exerciseId]: true }));
        setTimeout(
          () => setSavedExercises((prev) => ({ ...prev, [exerciseId]: false })),
          2500,
        );

        if (data.prs && data.prs.length > 0) {
          const pr = data.prs.find((p) => p.exerciseId === exerciseId);
          if (pr) {
            setNewPRs((prev) => ({ ...prev, [exerciseId]: pr }));
            pushToast(
              `New personal best — ${pr.newPR} kg${pr.previousPR != null ? ` (was ${pr.previousPR} kg)` : ""}.`,
            );
          }
          // Refresh plan/PR data and the heatmap so the new PR shows everywhere.
          fetchGymData();
          fetchGymHistory();
        } else {
          pushToast(
            isToday
              ? "Sets logged for today."
              : `Sets saved for ${format(parseISO(currentDate), "d MMM")}.`,
          );
        }
      } else {
        pushToast(data.error || "Failed to save sets. Try again.", "error");
      }
    } catch (error) {
      console.error("Error saving sets:", error);
      pushToast("Network error — your sets weren't saved. Try again.", "error");
    } finally {
      setSavingExercise(null);
    }
  };

  // The trend is part of the open card, so opening a row loads its history.
  // Late responses are dropped when another row has been opened since.
  const loadPrSeries = async (exerciseId) => {
    prRequestRef.current = exerciseId;
    setPrSeries([]);
    setDataError("pr", false);
    try {
      const res = await fetch(
        `/api/workout-sessions?exerciseId=${exerciseId}&months=6`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (prRequestRef.current !== exerciseId) return;
      setPrSeries(data.series || []);
    } catch (error) {
      if (prRequestRef.current !== exerciseId) return;
      console.error("Error fetching PR series:", error);
      setPrSeries([]);
      setDataError("pr", true);
    }
  };

  // Opening loads the row's history; closing forgets it, so the next open
  // never flashes the previous movement's line.
  const toggleRow = (exerciseId) => {
    if (openExerciseId === exerciseId) {
      setOpenExerciseId(null);
      prRequestRef.current = null;
      setPrSeries([]);
      return;
    }
    setOpenExerciseId(exerciseId);
    loadPrSeries(exerciseId);
  };

  /** "2× 60kg · 50kg" style summary of a numeric sets array. */
  const formatSetsDisplay = (sets) => {
    if (!sets || sets.length === 0) return "";
    const grouped = {};
    for (const s of sets) {
      const key = `${s.weight}kg`;
      grouped[key] = (grouped[key] || 0) + 1;
    }
    return Object.entries(grouped)
      .map(([weight, count]) => (count > 1 ? `${count}× ${weight}` : weight))
      .join(" · ");
  };

  if (loading) {
    return <GymSkeleton />;
  }

  const TODAY = format(new Date(), "yyyy-MM-dd");
  const isToday = currentDate === TODAY;
  const selectedDayName = WEEKDAYS[(parseISO(currentDate).getDay() + 6) % 7]; // Monday = 0 … Sunday = 6
  const scheduled = splitDays[selectedDayName] || ["Rest Day"];
  const muscleGroups = scheduled.length ? scheduled : ["Rest Day"];
  const picks = splitExercises[selectedDayName];
  const isRestDay = muscleGroups.includes("Rest Day") && !picks;
  const sections = buildExerciseSections(exercises, scheduled, picks);

  // Resolve custom exercise picks the same way as the selected workout.
  let nextWorkout;
  if (isRestDay) {
    for (let offset = 1; offset < WEEKDAYS.length; offset++) {
      const day =
        WEEKDAYS[
          (WEEKDAYS.indexOf(selectedDayName) + offset) % WEEKDAYS.length
        ];
      const groups = buildExerciseSections(
        exercises,
        splitDays[day] || [],
        splitExercises[day],
      );
      if (groups.length) {
        nextWorkout = {
          day,
          name: groups.map(({ group }) => group).join(" & "),
          count: groups.reduce((sum, group) => sum + group.exercises.length, 0),
        };
        break;
      }
    }
  }

  // Date navigation — view and edit any past day (the API accepts any non-future date).
  const shiftDate = (days) => {
    const next = parseISO(currentDate);
    next.setDate(next.getDate() + days);
    const nextStr = format(next, "yyyy-MM-dd");
    if (nextStr > TODAY) return; // never navigate into the future
    if (nextStr === currentDate) return;
    setLoading(true);
    setCurrentDate(nextStr);
    setSetDrafts({}); // stale drafts from another date would mislead
    prRequestRef.current = null;
    setPrSeries([]);
    setOpenExerciseId(null);
  };

  const goToday = () => {
    if (currentDate === TODAY) return;
    setLoading(true);
    setCurrentDate(TODAY);
    setSetDrafts({});
    prRequestRef.current = null;
    setPrSeries([]);
    setOpenExerciseId(null);
  };

  const flatExercises = sections.flatMap((section) => section.exercises);
  const totalExercises = flatExercises.length;
  const illustratedExercises = flatExercises.filter((ex) =>
    exerciseMedia(ex.name),
  ).length;

  // Saved sets for one exercise — the row summary and the session progress
  // both read from the persisted session, never from unsaved drafts.
  const summarizeSets = (exerciseId) => {
    const logged = (selectedSession?.exercises || []).find(
      (e) => e.exercise === exerciseId || e.exercise?.toString() === exerciseId,
    );
    const sets = (logged?.sets || []).filter(
      (s) =>
        Number.isFinite(Number(s.weight)) && Number.isFinite(Number(s.reps)),
    );
    if (sets.length === 0) return null;
    return {
      count: sets.length,
      top: Math.max(...sets.map((s) => Number(s.weight))),
      volume: sets.reduce(
        (sum, s) => sum + Number(s.weight) * Number(s.reps),
        0,
      ),
    };
  };

  const summaries = new Map(
    flatExercises.map((ex) => [ex._id, summarizeSets(ex._id)]),
  );
  const loggedSummaries = [...summaries.values()].filter(Boolean);
  const setCount = loggedSummaries.reduce((sum, entry) => sum + entry.count, 0);
  const workoutName = isRestDay
    ? "Rest & recovery"
    : picks
      ? sections.map((section) => section.group).join(" & ") || "Custom workout"
      : muscleGroups.join(" & ");
  const loggedCount = loggedSummaries.length;
  const dayVolume = loggedSummaries.reduce((sum, s) => sum + s.volume, 0);
  const isRowOpen = (id) => openExerciseId === id;

  return (
    <>
      <ToastHost gym toasts={toasts} onDismiss={dismissToast} />
      <div className="gym ng-container">
        <header className="gy-head m-in">
          <div className="gy-head-main">
            <p className="gy-kicker">Training · Workout log</p>
            <h1 className="gy-title">
              <em>
                Gym
                <Underline />
              </em>
            </h1>
            <p className="gy-dek">
              {format(parseISO(currentDate), "EEEE, d MMMM")}
            </p>
          </div>
          <div className="gy-head-tools">
            <div className="gy-tools-row">
              {/* The day's own reading of its status: set from a menu, so the
                    board keeps one primary action instead of two. */}
              <details
                className="gy-status"
                ref={statusMenuRef}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.currentTarget.open = false;
                    event.currentTarget.querySelector("summary").focus();
                  }
                }}
              >
                <summary
                  aria-label={`Day status: ${STATUS_META[todayGymStatus].label}`}
                >
                  <span
                    className="gy-status-dot"
                    data-state={todayGymStatus}
                    aria-hidden="true"
                  />
                  {STATUS_META[todayGymStatus].label}
                  <Icon d={ICONS.chevron} className="w-3 h-3" />
                </summary>
                <div className="gy-status-menu">
                  {Object.entries(STATUS_META).map(([val, meta]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={todayGymStatus === val}
                      onClick={() => {
                        statusMenuRef.current?.querySelector("summary").focus();
                        statusMenuRef.current?.removeAttribute("open");
                        handleGymStatusUpdate(val);
                      }}
                    >
                      {meta.label}
                      {todayGymStatus === val && (
                        <Icon d={ICONS.check} className="w-3 h-3" />
                      )}
                    </button>
                  ))}
                </div>
              </details>
              <div
                className="gy-daynav"
                role="group"
                aria-label="Change the session date"
              >
                <button
                  type="button"
                  onClick={() => shiftDate(-1)}
                  aria-label="View the previous day"
                >
                  <span
                    style={{
                      display: "inline-flex",
                      transform: "rotate(90deg)",
                    }}
                    aria-hidden="true"
                  >
                    <Icon d={ICONS.chevron} className="w-3.5 h-3.5" />
                  </span>
                </button>
                <span className="gy-daynav-date m-num">
                  {isToday
                    ? "Today"
                    : format(parseISO(currentDate), "EEE d MMM")}
                </span>
                <button
                  type="button"
                  onClick={() => shiftDate(1)}
                  aria-label="View the next day"
                  disabled={isToday}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      transform: "rotate(-90deg)",
                    }}
                    aria-hidden="true"
                  >
                    <Icon d={ICONS.chevron} className="w-3.5 h-3.5" />
                  </span>
                </button>
                {!isToday && (
                  <button type="button" className="gy-today" onClick={goToday}>
                    Today
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        {renderStaleNotice("history", "Couldn’t load the workout status.")}
        {renderStaleNotice("session", "Couldn’t load saved sets.")}
        {renderStaleNotice("plan", "Couldn’t load your training plan.")}
        <section
          hidden={dataErrors.plan || dataErrors.session}
          className="gy-session m-in"
          aria-labelledby="gy-session-lbl"
        >
          <div className="gy-overview">
            <div className="gy-session-h">
              <div className="gy-session-meta">
                <h2 id="gy-session-lbl">{workoutName}</h2>
                <Link
                  href="/dashboard/account#acc-training"
                  className="gy-split-link"
                >
                  <Icon d={ICONS.pencil} className="w-3.5 h-3.5" />
                  Edit training split
                </Link>
              </div>
            </div>
            {totalExercises > 0 && (
              <dl className="gy-stats" aria-live="polite">
                <div>
                  <dt>Exercises logged</dt>
                  <dd>
                    {loggedCount} <small>/ {totalExercises}</small>
                  </dd>
                  <progress
                    aria-label="Exercises logged"
                    value={loggedCount}
                    max={totalExercises}
                  />
                </div>
                <div>
                  <dt>Working sets</dt>
                  <dd>{setCount}</dd>
                </div>
                <div>
                  <dt>Volume</dt>
                  <dd>
                    {dayVolume.toLocaleString()} <small>kg</small>
                  </dd>
                </div>
              </dl>
            )}
          </div>
          {isRestDay ? (
            <div className="gy-rest">
              {nextWorkout ? (
                <>
                  <p className="gy-kicker">Next workout · {nextWorkout.day}</p>
                  <p className="gy-rest-t">{nextWorkout.name}</p>
                  <p className="gy-rest-d">
                    {nextWorkout.count}{" "}
                    {nextWorkout.count === 1 ? "exercise" : "exercises"}
                  </p>
                </>
              ) : (
                <>
                  <p className="gy-rest-t">No upcoming workouts</p>
                  <p className="gy-rest-d">
                    Edit your training split to schedule your next workout.
                  </p>
                </>
              )}
            </div>
          ) : totalExercises === 0 ? (
            <div className="gy-rest">
              <p className="gy-rest-t">No exercises scheduled</p>
              <p className="gy-rest-d">
                Edit your training split in Account to choose exercises for this
                day.
              </p>
            </div>
          ) : (
            <div className="gy-board">
              {sections.map((section) => (
                <div className="gy-group" key={section.group}>
                  <div className="gy-group-h">
                    <h3 className="gy-group-name">{section.group}</h3>
                    <span className="gy-group-count">
                      {
                        section.exercises.filter((ex) => summaries.get(ex._id))
                          .length
                      }{" "}
                      / {section.exercises.length} logged
                    </span>
                  </div>

                  <ul className="gy-rows">
                    {section.exercises.map((ex) => {
                      const open = isRowOpen(ex._id);
                      const summary = summaries.get(ex._id);
                      const pr = newPRs[ex._id];
                      const stateLabel = pr
                        ? `PR ${pr.newPR} kg`
                        : savedExercises[ex._id]
                          ? "Saved"
                          : summary
                            ? "Logged"
                            : open
                              ? "Close"
                              : "Log sets";
                      const media = exerciseMedia(ex.name);
                      return (
                        <li
                          key={ex._id}
                          className={`gy-row${open ? " is-open" : ""}${summary ? " is-logged" : ""}`}
                        >
                          <button
                            type="button"
                            className="gy-row-h"
                            onClick={() => toggleRow(ex._id)}
                            aria-expanded={open}
                            aria-controls={
                              open ? `gy-panel-${ex._id}` : undefined
                            }
                          >
                            <span className="gy-thumb" aria-hidden="true">
                              {media && (
                                <Image
                                  unoptimized
                                  key={media.frames[0]}
                                  src={media.frames[0]}
                                  onLoad={(event) => {
                                    event.currentTarget.dataset.loaded = "true";
                                  }}
                                  alt=""
                                  width="512"
                                  height="512"
                                  loading="lazy"
                                  decoding="async"
                                />
                              )}
                              <NavIcon name="gym" className="w-7 h-7" />
                            </span>
                            <span className="gy-row-main">
                              <span className="gy-row-name">
                                {exerciseName(ex.name)}
                              </span>
                              {summary ? (
                                <span className="gy-row-meta">
                                  {summary.count}{" "}
                                  {summary.count === 1 ? "set" : "sets"} ·{" "}
                                  {summary.top} kg top set ·{" "}
                                  {summary.volume.toLocaleString()} kg volume
                                </span>
                              ) : (
                                ex.prWeight != null && (
                                  <span className="gy-row-meta">
                                    Personal best · {ex.prWeight} kg
                                  </span>
                                )
                              )}
                            </span>
                            <span
                              className={`gy-row-state${pr ? " is-pr" : ""}`}
                            >
                              {summary && !pr && (
                                <Icon d={ICONS.check} className="w-3.5 h-3.5" />
                              )}
                              {stateLabel}
                            </span>
                            <span className="gy-caret" aria-hidden="true">
                              <Icon d={ICONS.chevron} className="w-4 h-4" />
                            </span>
                          </button>

                          {open && (
                            <div className="gy-panel" id={`gy-panel-${ex._id}`}>
                              <div className="gy-main">
                                <div className="gy-facts">
                                  <div className="gy-fact">
                                    <span className="gy-label">Warm up</span>
                                    <span className="gy-spec-val">
                                      {ex.warmUpSets?.length > 0
                                        ? formatSetsDisplay(ex.warmUpSets)
                                        : "Not set"}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => openWarmUpEdit(ex)}
                                      aria-label={`Edit warm-up for ${exerciseName(ex.name)}`}
                                      className="gy-edit"
                                    >
                                      <Icon
                                        d={ICONS.pencil}
                                        className="w-3.5 h-3.5"
                                      />
                                    </button>
                                  </div>
                                  <div className="gy-fact">
                                    <span className="gy-label">Best</span>
                                    <span className="gy-spec-val">
                                      {ex.prWeight != null
                                        ? `${ex.prWeight} kg`
                                        : "None"}
                                      {ex.lastPRDate && (
                                        <span className="gy-spec-sub">
                                          {format(
                                            new Date(ex.lastPRDate),
                                            "d MMM yyyy",
                                          )}
                                        </span>
                                      )}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => openPrEdit(ex)}
                                      aria-label={`Edit personal best for ${exerciseName(ex.name)}`}
                                      className="gy-edit"
                                    >
                                      <Icon
                                        d={ICONS.pencil}
                                        className="w-3.5 h-3.5"
                                      />
                                    </button>
                                  </div>
                                </div>

                                {wuExerciseId === ex._id && (
                                  <div className="gy-wu-edit">
                                    {wuDraft.map((set, idx) => (
                                      <div className="gy-wu-row" key={idx}>
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="0"
                                          placeholder="kg"
                                          aria-label={`Warm-up set ${idx + 1} weight in kilograms`}
                                          value={set.weight}
                                          onChange={(e) =>
                                            updateWuSet(
                                              idx,
                                              "weight",
                                              e.target.value,
                                            )
                                          }
                                          className="gy-input"
                                        />
                                        <span
                                          className="gy-x"
                                          aria-hidden="true"
                                        >
                                          ×
                                        </span>
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="reps"
                                          aria-label={`Warm-up set ${idx + 1} repetitions`}
                                          value={set.reps}
                                          onChange={(e) =>
                                            updateWuSet(
                                              idx,
                                              "reps",
                                              e.target.value,
                                            )
                                          }
                                          className="gy-input"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => removeWuRow(idx)}
                                          aria-label={`Remove warm-up set ${idx + 1}`}
                                          className="gy-icon-btn"
                                        >
                                          <Icon
                                            d={ICONS.trash}
                                            className="w-3.5 h-3.5"
                                          />
                                        </button>
                                      </div>
                                    ))}
                                    <div className="gy-edit-actions">
                                      <button
                                        type="button"
                                        onClick={addWuRow}
                                        className="gy-text-btn"
                                      >
                                        <Icon
                                          d={ICONS.plus}
                                          className="w-3.5 h-3.5"
                                        />
                                        Add
                                      </button>
                                      <button
                                        type="button"
                                        onClick={handleSaveWarmUp}
                                        disabled={savingWarmUp === wuExerciseId}
                                        className="gy-save-btn"
                                      >
                                        {savingWarmUp === wuExerciseId
                                          ? "Saving…"
                                          : "Save warm-up"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setWuExerciseId(null)}
                                        aria-label="Cancel warm-up editing"
                                        className="gy-icon-btn"
                                      >
                                        <Icon
                                          d={ICONS.x}
                                          className="w-3.5 h-3.5"
                                        />
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {prEditExerciseId === ex._id && (
                                  <div className="gy-pr-edit">
                                    <input
                                      type="number"
                                      step="0.5"
                                      min="0"
                                      max="1000"
                                      placeholder="kg"
                                      aria-label={`Personal best weight in kilograms for ${ex.name}`}
                                      className="gy-input"
                                      value={prEditDraft.weight}
                                      autoFocus
                                      onChange={(e) =>
                                        setPrEditDraft((prev) => ({
                                          ...prev,
                                          weight: e.target.value,
                                        }))
                                      }
                                    />
                                    <input
                                      type="date"
                                      max={TODAY}
                                      aria-label="Date the personal best was set"
                                      className="gy-input gy-input-date"
                                      value={prEditDraft.date}
                                      onChange={(e) =>
                                        setPrEditDraft((prev) => ({
                                          ...prev,
                                          date: e.target.value,
                                        }))
                                      }
                                    />
                                    <button
                                      type="button"
                                      onClick={handleSavePrEdit}
                                      disabled={savingPrEdit}
                                      aria-label="Save personal best"
                                      className="gy-icon-btn"
                                    >
                                      <Icon
                                        d={ICONS.check}
                                        className="w-3.5 h-3.5"
                                      />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPrEditExerciseId(null)}
                                      aria-label="Cancel personal best editing"
                                      className="gy-icon-btn"
                                    >
                                      <Icon
                                        d={ICONS.x}
                                        className="w-3.5 h-3.5"
                                      />
                                    </button>
                                  </div>
                                )}

                                <div className="gy-setblock">
                                  <div className="gy-setblock-h">
                                    <span className="gy-label">
                                      Working sets
                                    </span>
                                  </div>
                                  <div
                                    className="gy-setrow gy-setrow-head"
                                    aria-hidden="true"
                                  >
                                    <span>Set</span>
                                    <span>Weight (kg)</span>
                                    <span>Reps</span>
                                    <span></span>
                                  </div>
                                  <div
                                    className="gy-sets"
                                    data-ex-sets={ex._id}
                                  >
                                    {getSetsFor(ex._id).map((set, idx) => (
                                      <div className="gy-setrow" key={idx}>
                                        <span className="gy-setno m-num">
                                          {String(idx + 1).padStart(2, "0")}
                                        </span>
                                        <input
                                          type="number"
                                          step="0.5"
                                          min="0"
                                          placeholder="kg"
                                          aria-label={`Set ${idx + 1} weight in kilograms`}
                                          value={set.weight}
                                          onChange={(e) =>
                                            updateSet(
                                              ex._id,
                                              idx,
                                              "weight",
                                              e.target.value,
                                            )
                                          }
                                          className="gy-input"
                                        />
                                        <input
                                          type="number"
                                          min="0"
                                          placeholder="reps"
                                          aria-label={`Set ${idx + 1} repetitions`}
                                          value={set.reps}
                                          onChange={(e) =>
                                            updateSet(
                                              ex._id,
                                              idx,
                                              "reps",
                                              e.target.value,
                                            )
                                          }
                                          onKeyDown={(e) =>
                                            handleSetRowKeyDown(e, ex._id)
                                          }
                                          className="gy-input"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            removeSetRow(ex._id, idx)
                                          }
                                          aria-label={`Remove set ${idx + 1}`}
                                          className="gy-icon-btn"
                                        >
                                          <Icon
                                            d={ICONS.trash}
                                            className="w-3.5 h-3.5"
                                          />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => addSetRow(ex._id)}
                                    className="gy-addrow"
                                  >
                                    <Icon
                                      d={ICONS.plus}
                                      className="w-3.5 h-3.5"
                                    />
                                    Add set
                                  </button>
                                </div>

                                <div className="gy-main-foot">
                                  {(() => {
                                    const valid = getSetsFor(ex._id).filter(
                                      (s) =>
                                        Number(s.weight) > 0 &&
                                        Number(s.reps) > 0,
                                    );
                                    if (valid.length === 0) return null;
                                    const volume = valid.reduce(
                                      (sum, s) =>
                                        sum + Number(s.weight) * Number(s.reps),
                                      0,
                                    );
                                    return (
                                      <span className="gy-foot-sum">
                                        {valid.length} set
                                        {valid.length === 1 ? "" : "s"} ·{" "}
                                        {volume.toLocaleString()} kg
                                      </span>
                                    );
                                  })()}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSaveSessionSets(ex._id)
                                    }
                                    disabled={savingExercise === ex._id}
                                    className="gy-log-btn"
                                  >
                                    {savingExercise === ex._id
                                      ? "Saving…"
                                      : summary
                                        ? "Update sets"
                                        : "Log sets"}
                                  </button>
                                </div>
                              </div>

                              <aside
                                className="gy-side"
                                aria-label="Top set weight trend"
                              >
                                <div className="gy-side-h">
                                  <span className="gy-label">
                                    Top set weight
                                  </span>
                                  <span className="gy-side-sub">
                                    Last 6 months
                                  </span>
                                </div>
                                {renderStaleNotice(
                                  "pr",
                                  "Couldn't load your PR history.",
                                )}
                                {prSeries.length === 0 ? (
                                  <p className="gy-side-empty">
                                    No sets logged yet — save your working sets
                                    to build history.
                                  </p>
                                ) : (
                                  <div className="gy-chart" ref={attachTrend}>
                                    <ResponsiveContainer
                                      key={trendWidth}
                                      width={trendWidth || 1}
                                      height={200}
                                    >
                                      <LineChart data={prSeries}>
                                        <CartesianGrid
                                          stroke={RT_GRID}
                                          strokeDasharray="3 3"
                                          vertical={false}
                                        />
                                        <XAxis
                                          dataKey="date"
                                          tick={AXIS_TICK}
                                          axisLine={{ stroke: RT_GRID }}
                                          tickLine={false}
                                          tickFormatter={(d) =>
                                            format(new Date(d), "MMM d")
                                          }
                                        />
                                        <YAxis
                                          tick={AXIS_TICK}
                                          axisLine={false}
                                          tickLine={false}
                                          width={34}
                                          domain={[0, "dataMax + 5"]}
                                        />
                                        <Tooltip
                                          isAnimationActive={false}
                                          contentStyle={{
                                            backgroundColor: "var(--card)",
                                            border: "1px solid var(--line)",
                                            borderRadius: "var(--ng-r-sm, 6px)",
                                            boxShadow: "var(--ng-shadow-2)",
                                            fontSize: 12,
                                          }}
                                          formatter={(value, name) => [
                                            name === "weight"
                                              ? `${value} kg`
                                              : value,
                                            name === "weight"
                                              ? "Top set"
                                              : name,
                                          ]}
                                        />
                                        <Line
                                          isAnimationActive={false}
                                          type="monotone"
                                          dataKey="weight"
                                          stroke="var(--ac)"
                                          strokeWidth={2}
                                          dot={{ r: 3, fill: "var(--ac)" }}
                                        />
                                      </LineChart>
                                    </ResponsiveContainer>
                                  </div>
                                )}
                              </aside>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              {/* The artwork is CC BY-SA 4.0: the credit travels with the
                    board, not only inside an expanded row. */}
              {illustratedExercises > 0 && (
                <p className="gy-credit">
                  Movement illustrations:{" "}
                  <a
                    href={EXERCISE_MEDIA_CREDIT.url}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {EXERCISE_MEDIA_CREDIT.label}
                  </a>{" "}
                  · {EXERCISE_MEDIA_CREDIT.license}
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
