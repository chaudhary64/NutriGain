"use client";

import { useCallback, useEffect, useState } from "react";
import { Underline } from "@/components/landing/HeroArt";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { useAuth } from "@/context/AuthContext";
import Loader from "@/components/ui/Loader";
import { FALLBACK_MACRO_GOALS } from "@/lib/nutrition/goals";
import "./today.css";

/* ------------------------------------------------------------------ */
/* Today — the daily landing surface.                                  */
/*                                                                     */
/* The page answers one question: what is left to do today. It leads  */
/* with the food budget still available, lists every meal slot         */
/* with their own log actions, and states today's session. History,    */
/* streaks, and weight belong to Progress; a second copy of them here  */
/* only competed with the actions.                                     */
/* ------------------------------------------------------------------ */

/* Slots are a fixed set in the log model, and the order is the order of
   a day — the index carries meaning, so it is not decorative. */
const SLOTS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "snacks", label: "Snacks" },
  { key: "dinner", label: "Dinner" },
];

/* Each bar shows the share consumed. */
const MACROS = [
  { key: "protein", label: "Protein", unit: "g" },
  { key: "carbs", label: "Carbs", unit: "g" },
  { key: "fats", label: "Fats", unit: "g" },
];

const GYM_LABEL = {
  "not-completed": "Not logged",
  "partially-completed": "Partly logged",
  completed: "Session logged",
};

const DATASETS = [
  { key: "log", url: "/api/daily-log", label: "today's log" },
  { key: "split", url: "/api/workout-schedule", label: "your split" },
];

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString();

const toTitle = (s) => String(s || "").replace(/\b\w/g, (c) => c.toUpperCase());

/* The clock only ranks the slots; it never decides what counts as logged. */
const clockSlot = () => {
  const hour = new Date().getHours();
  return hour < 11 ? "breakfast" : hour < 16 ? "lunch" : "dinner";
};

/** One macro's remaining allowance: the number left, and the bar spent. */
function Macro({ label, remaining, goal, unit, pending, tone }) {
  const spent = Math.max(0, goal - remaining);
  const pct = goal > 0 ? Math.min(100, (spent / goal) * 100) : 0;
  const over = remaining < 0;
  return (
    <div className="td-cell">
      <span className="td-cell-k">{label}</span>
      {pending ? (
        <span className="td-pend" aria-hidden="true" />
      ) : (
        <div className={over ? "td-figure over" : "td-figure"}>
          {over ? `+${fmt(-remaining)}` : fmt(remaining)}
          <small>
            {unit} {over ? "over" : "left"}
          </small>
        </div>
      )}
      <div className="td-track" data-tone={tone} aria-hidden="true">
        <i
          className={over ? "over" : ""}
          style={{ width: `${pending ? 0 : pct}%` }}
        />
      </div>
      {!pending && (
        <p className="td-note">
          {fmt(spent)} of <b>{fmt(goal)}</b> {unit}
        </p>
      )}
    </div>
  );
}

/** One dataset failed — say which, and offer the one action that fixes it. */
function Stale({ label, message, retrying, onRetry }) {
  return (
    <div className="td-stale" role="status">
      <span>
        Couldn&apos;t load {label} ({message}).
      </span>
      <button type="button" onClick={onRetry} disabled={retrying}>
        {retrying ? "Retrying…" : "Try again"}
      </button>
    </div>
  );
}

export default function TodayPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState({});
  const [failed, setFailed] = useState({});
  const [loadedUser, setLoadedUser] = useState(null);
  const [retrying, setRetrying] = useState({});
  const router = useRouter();

  const fetchOne = useCallback((key) => {
    const url = DATASETS.find((d) => d.key === key).url;
    return fetch(url, { credentials: "include" }).then((res) =>
      res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`)),
    );
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.allSettled(DATASETS.map((d) => fetchOne(d.key))).then((results) => {
      if (cancelled) return;
      const values = {};
      const errors = {};
      results.forEach((result, i) => {
        const key = DATASETS[i].key;
        if (result.status === "fulfilled") values[key] = result.value;
        else errors[key] = result.reason?.message || "network error";
      });
      setData(values);
      setFailed(errors);
      setLoadedUser(user);
    });
    return () => {
      cancelled = true;
    };
  }, [user, fetchOne]);

  /* Keyboard path — L and W jump straight to logging. Ignored while typing
     so a shortcut can never steal a keystroke from a field. */
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      const tag = t?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        t?.isContentEditable
      )
        return;
      if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        router.push("/dashboard/meal");
      } else if (e.key === "w" || e.key === "W") {
        e.preventDefault();
        router.push("/dashboard/gym");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  /* Retry a single dataset in place — one failure never blanks the page. */
  const retry = useCallback(
    (key) => {
      setRetrying((r) => ({ ...r, [key]: true }));
      fetchOne(key)
        .then((value) => {
          setData((d) => ({ ...d, [key]: value }));
          setFailed((f) => {
            const next = { ...f };
            delete next[key];
            return next;
          });
        })
        .catch((err) =>
          setFailed((f) => ({ ...f, [key]: err?.message || "network error" })),
        )
        .finally(() => setRetrying((r) => ({ ...r, [key]: false })));
    },
    [fetchOne],
  );

  if (authLoading) return <Loader />;
  if (!user) return null;

  /* Derived, not effect-set: nothing renders as real until the data for THIS
     user has actually arrived. */
  const loading = loadedUser !== user;

  const log = data.log?.dailyLog || null;
  const split = data.split?.days || null;
  const goals = user.macroGoals || FALLBACK_MACRO_GOALS;
  const totals = log?.totalMacros || {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  };
  const entries = log?.meals || [];
  const gymStatus = log?.gymStatus || "not-completed";
  const weekday = format(new Date(), "EEEE");
  const todaySplit = Array.isArray(split?.[weekday]) ? split[weekday] : null;
  /* A rest day has no session board on the gym page, so Today must not offer
     to log one either. */
  const isRest = Boolean(todaySplit?.includes("Rest Day"));

  const bySlot = SLOTS.map((slot) => {
    const items = entries.filter((e) => e.mealType === slot.key);
    return {
      ...slot,
      items,
      kcal: items.reduce(
        (sum, e) => sum + (Number(e.macros?.calories) || 0),
        0,
      ),
    };
  });

  const remaining = {
    calories: (goals.calories || 0) - (totals.calories || 0),
    protein: (goals.protein || 0) - (totals.protein || 0),
    carbs: (goals.carbs || 0) - (totals.carbs || 0),
    fats: (goals.fats || 0) - (totals.fats || 0),
  };

  /* The next open slot is the first empty slot from the current one onwards,
     so a 2pm page never sends you back to breakfast while dinner is still
     open. If only earlier slots are empty, the earliest of those is offered.
     A fully logged day has no open slot — the action becomes adding food. */
  const clockIndex = SLOTS.findIndex((s) => s.key === clockSlot());
  const nextSlot =
    bySlot.find((s, i) => i >= clockIndex && s.items.length === 0) ||
    bySlot.find((s) => s.items.length === 0) ||
    null;
  const openCount = bySlot.filter((s) => s.items.length === 0).length;

  const sub = (() => {
    if (loading) return "Loading today’s log…";
    if (failed.log) return "Today’s log is unavailable right now.";
    if (!nextSlot) return "Every slot logged — the rest of the day is yours.";
    if (!entries.length)
      return "Nothing logged yet — every target is still open.";
    if (remaining.calories < 0)
      return `${fmt(-remaining.calories)} kcal over — noted, not judged.`;
    return `${openCount} ${openCount === 1 ? "slot" : "slots"} open — ${nextSlot.label.toLowerCase()} is next.`;
  })();

  const loggedKcal = fmt(totals.calories);
  const spentPct =
    goals.calories > 0
      ? Math.min(100, ((totals.calories || 0) / goals.calories) * 100)
      : 0;
  const overDay = remaining.calories < 0;
  /* The ring stops at the track's end; the caption still tells the truth
     when the day runs past its goal. */
  const goalPct =
    goals.calories > 0
      ? Math.round((totals.calories / goals.calories) * 100)
      : 0;

  return (
    <main
      className="today brand-page ng-container"
      aria-busy={loading || undefined}
    >
      <header className="td-mast">
        <div>
          <p className="td-kicker">{format(new Date(), "EEEE, d MMMM")}</p>
          <h1>
            Today
            <Underline />
          </h1>
          <p className="td-sub">{sub}</p>
        </div>
        <div className="td-acts">
          {/* The slot travels with the action, so the logger opens on the
                meal the button named. */}
          <Link
            href={
              nextSlot
                ? `/dashboard/meal?slot=${nextSlot.key}`
                : "/dashboard/meal"
            }
            className="td-button td-primary"
          >
            <span aria-hidden="true">+</span>
            {nextSlot ? `Log ${nextSlot.label.toLowerCase()}` : "Add food"}
          </Link>
        </div>
      </header>

      {/* ---------- What is left ---------- */}
      <section className="td-panel" aria-label="Left today">
        <div className="td-head">
          <h2>Left today</h2>
          {!failed.log && (
            <span className="td-total">
              {loading
                ? "Loading"
                : `${loggedKcal} of ${fmt(goals.calories)} kcal logged`}
            </span>
          )}
        </div>

        {failed.log ? (
          <Stale
            label="today's log"
            message={failed.log}
            retrying={retrying.log}
            onRetry={() => retry("log")}
          />
        ) : (
          <div className="td-budget">
            <div className="td-energy">
              <div className="td-ring" aria-hidden="true">
                <svg viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" />
                  <circle
                    cx="50"
                    cy="50"
                    r="45"
                    pathLength="100"
                    className={overDay ? "over" : ""}
                    strokeDasharray={(loading ? 0 : spentPct) + " 100"}
                  />
                </svg>
                {!loading && <strong>{goalPct}%</strong>}
              </div>
              <div className="td-cell">
                <span className="td-cell-k">Calories</span>
                {loading ? (
                  <span className="td-pend tall" aria-hidden="true" />
                ) : (
                  <div className={`td-figure${overDay ? " over" : ""}`}>
                    {overDay
                      ? `+${fmt(-remaining.calories)}`
                      : fmt(remaining.calories)}
                    <small>{overDay ? "over" : "kcal left"}</small>
                  </div>
                )}

                {!loading && (
                  <p className="td-note">
                    <span className="sr-only">
                      {goalPct}% of the daily goal.{" "}
                    </span>
                    {entries.length}{" "}
                    {entries.length === 1 ? "entry" : "entries"}
                  </p>
                )}
              </div>
            </div>
            {MACROS.map((m) => (
              <Macro
                key={m.key}
                tone={m.key}
                label={m.label}
                remaining={remaining[m.key]}
                goal={goals[m.key] || 0}
                unit={m.unit}
                pending={loading}
              />
            ))}
          </div>
        )}
      </section>

      <div className="td-details">
        <section className="td-panel" aria-label="Today's meals">
          <div className="td-head">
            <h2>Meals</h2>
            <Link href="/dashboard/meal" className="td-open">
              Open food log →
            </Link>
          </div>
          {failed.log ? (
            <div className="td-stale">
              <span>Entries unavailable until today’s log loads.</span>
            </div>
          ) : (
            bySlot.map((slot) => (
              <div
                className={`td-slot${nextSlot?.key === slot.key && !loading ? " next" : ""}`}
                key={slot.key}
              >
                <span className={"td-art td-" + slot.key} aria-hidden="true" />
                <span className="td-slot-k">
                  {slot.label}
                  {nextSlot?.key === slot.key && !loading && (
                    <span className="td-next">Next</span>
                  )}
                </span>
                <div className="td-slot-list">
                  {loading ? (
                    <span className="td-slot-none">Loading…</span>
                  ) : slot.items.length ? (
                    /* Per-entry macros, not per-entry calories: the slot total
                       already carries the calorie figure beside each row. */
                    slot.items.map((entry, idx) => (
                      <span className="td-entry" key={entry._id || idx}>
                        <span>
                          {toTitle(entry.mealName)}
                          {entry.quantity > 1 ? ` ×${entry.quantity}` : ""}
                        </span>
                        <small className="td-entry-m">
                          {fmt(entry.macros?.protein)}P{" "}
                          {fmt(entry.macros?.carbs)}C {fmt(entry.macros?.fats)}F
                        </small>
                      </span>
                    ))
                  ) : (
                    <span className="td-slot-none">Nothing logged.</span>
                  )}
                </div>
                <span className="td-slot-end">
                  <span
                    className={`td-slot-kcal${slot.kcal ? "" : " is-empty"}`}
                  >
                    {loading ? "—" : fmt(slot.kcal)} <u>kcal</u>
                  </span>
                  <Link
                    href={`/dashboard/meal?slot=${slot.key}`}
                    className="td-slot-log"
                    aria-label={`Log food to ${slot.label}`}
                  >
                    Log
                  </Link>
                </span>
              </div>
            ))
          )}
        </section>

        {/* ---------- Today's session ---------- */}
        <section className="td-panel td-training" aria-label="Today's training">
          <div className="td-head">
            <h2>Training</h2>
            <Link href="/dashboard/gym" className="td-open">
              Open gym →
            </Link>
          </div>
          {failed.split ? (
            <Stale
              label="your split"
              message={failed.split}
              retrying={retrying.split}
              onRetry={() => retry("split")}
            />
          ) : (
            <div className="td-train">
              <div className="td-gym-art" aria-hidden="true" />
              <div className="td-train-plan">
                {loading ? (
                  <span className="td-train-note">Loading…</span>
                ) : isRest ? (
                  <>
                    <span className="td-group">Rest day</span>
                    <span className="td-train-note">
                      Recovery — nothing planned.
                    </span>
                  </>
                ) : todaySplit?.length ? (
                  todaySplit.map((g) => (
                    <span className="td-group" key={g}>
                      {g}
                    </span>
                  ))
                ) : (
                  <>
                    <span className="td-train-note">
                      No split set for {weekday}.
                    </span>
                    <Link href="/dashboard/account" className="td-open">
                      Set your split →
                    </Link>
                  </>
                )}
              </div>
              {!loading && !isRest && (
                <div className="td-train-end">
                  <span className="td-status">
                    <span
                      className={`td-dot${gymStatus === "completed" ? " done" : gymStatus === "partially-completed" ? " part" : ""}`}
                      aria-hidden="true"
                    />
                    {failed.log
                      ? "Status unavailable"
                      : GYM_LABEL[gymStatus] || GYM_LABEL["not-completed"]}
                  </span>
                  <Link
                    href="/dashboard/gym"
                    className="td-button td-secondary"
                  >
                    {gymStatus === "completed" ? "View session" : "Log workout"}
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      <p className="td-foot">
        Weight, streaks, and 30-day trends live in{" "}
        <Link href="/dashboard/stats">Progress</Link>.
      </p>
    </main>
  );
}
