"use client";

import { useCallback, useEffect, useState } from "react";
import { Underline } from "@/components/HeroArt";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, format } from "date-fns";
import { useAuth } from "@/providers/AuthContext";
import { FALLBACK_MACRO_GOALS } from "@/lib/nutrition/goals";
import { DailyTargets } from "./meal/Nutrition";
import "./meal/meal.css";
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
  return hour < 11
    ? "breakfast"
    : hour < 16
      ? "lunch"
      : hour < 18
        ? "snacks"
        : "dinner";
};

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
  const { user } = useAuth();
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
  const picks = data.split?.exercises;
  const session = (day) => {
    const groups = split?.[day] || [];
    if (picks?.[day]?.length === 0) return "";
    if (picks?.[day]?.length)
      return (
        groups.filter((g) => g !== "Rest Day").join(" · ") || "Custom workout"
      );
    return groups.includes("Rest Day") ? "" : groups.join(" · ");
  };
  const workout = session(weekday);
  const upcoming = Array.from({ length: 7 }, (_, i) =>
    format(addDays(new Date(), i + 1), "EEEE"),
  ).find((day) => session(day));
  const isRest = !workout && (todaySplit?.length || upcoming);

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

  /* The next open slot is the first empty slot from the current one onwards,
     so a 2pm page never sends you back to breakfast while dinner is still
     open. If only earlier slots are empty, the earliest of those is offered.
     A fully logged day has no open slot — the action becomes adding food. */
  const clockIndex = SLOTS.findIndex((s) => s.key === clockSlot());
  const nextSlot =
    loading || failed.log
      ? null
      : bySlot.find((s, i) => i >= clockIndex && s.items.length === 0) ||
        bySlot.find((s) => s.items.length === 0) ||
        null;
  const mealCount = bySlot.filter((s) => s.items.length).length;
  const sub = loading
    ? "Loading today’s log…"
    : failed.log
      ? "Log unavailable"
      : `${mealCount} of 4 meals logged · ${fmt(totals.calories)} kcal eaten`;

  return (
    <main
      className="today meal mrd brand-page ng-container"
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

      <section className="ml-targets" aria-label="Daily targets">
        {failed.log ? (
          <Stale
            label="today's log"
            message={failed.log}
            retrying={retrying.log}
            onRetry={() => retry("log")}
          />
        ) : loading ? (
          <div className="td-wait" role="status">
            Loading daily targets…
          </div>
        ) : (
          <DailyTargets totals={totals} goals={goals} />
        )}
      </section>

      <div className="td-details">
        <section className="td-panel" aria-label="Today's meals">
          <div className="td-head">
            <h2>Meals</h2>
            <Link href="/dashboard/meal" className="td-open">
              Food log →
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
                <div className="td-copy">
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
                            {fmt(entry.macros?.carbs)}C{" "}
                            {fmt(entry.macros?.fats)}F
                          </small>
                        </span>
                      ))
                    ) : null}
                  </div>
                </div>
                <span className="td-slot-end">
                  {slot.items.length > 0 && (
                    <span className="td-slot-kcal">
                      {loading ? "—" : fmt(slot.kcal)} <u>kcal</u>
                    </span>
                  )}
                  <Link
                    href={`/dashboard/meal?slot=${slot.key}`}
                    className="td-slot-log"
                    aria-label={`Log food to ${slot.label}`}
                  >
                    + Add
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
              Gym →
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
                ) : (
                  <>
                    <h3>
                      {workout || (isRest ? "Rest day" : "No training split")}
                    </h3>
                    {upcoming && (
                      <p className="td-train-note">
                        Next up · {upcoming}, {session(upcoming)}
                      </p>
                    )}
                    {!workout && !isRest && (
                      <p className="td-train-note">
                        Choose your training days and exercises.
                      </p>
                    )}
                  </>
                )}
              </div>
              {!loading && !workout && (
                <Link
                  className="td-button td-secondary"
                  href="/dashboard/account#acc-training"
                >
                  {isRest ? "View training split" : "Set up training split"}
                </Link>
              )}
              {!loading && workout && (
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
                    {failed.log || gymStatus === "completed"
                      ? "View session"
                      : gymStatus === "partially-completed"
                        ? "Continue workout"
                        : "Log workout"}
                  </Link>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
      <Link className="td-open td-foot" href="/dashboard/stats">
        View progress →
      </Link>
    </main>
  );
}
