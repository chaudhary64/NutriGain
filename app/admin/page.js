"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminConsoleSkeleton from "@/components/skeletons/AdminSkeleton";
import "./admin.css";

const num = new Intl.NumberFormat();

/* Whole days between a date and now. Log dates are midnight strings, so the
   comparison is deliberately coarse. */
const daysSince = (value) => {
  if (!value) return null;
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return null;
  return Math.floor((Date.now() - time) / 86_400_000);
};

const joinedLabel = (value) => {
  const days = daysSince(value);
  if (days === null) return "Joined recently";
  if (days <= 0) return "Joined today";
  if (days === 1) return "Joined yesterday";
  if (days < 30) return `Joined ${days} days ago`;
  return `Joined ${new Date(value).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  })}`;
};

/**
 * Admin overview (/admin).
 *
 * The questions an administrator opens the console to answer — is anything
 * missing, is anyone stuck, what changed — get one screen. The libraries
 * themselves live on their own routes, so this page never grows into a second
 * application.
 */
export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const [mealsRes, usersRes, exercisesRes, templatesRes, coverageRes] =
        await Promise.allSettled([
          fetch("/api/meals"),
          fetch("/api/users"),
          fetch("/api/exercises"),
          fetch("/api/workout-templates"),
          fetch("/api/admin/micro-coverage"),
        ]);

      if (cancelled) return;

      const read = async (result, key) => {
        if (result.status !== "fulfilled" || !result.value.ok) {
          return key ? [] : null;
        }
        const body = await result.value.json();
        if (!key) return body;
        if (Array.isArray(body)) return body;
        return body?.[key] ?? null;
      };

      const [mealsBody, users, exercises, templates, coverage] =
        await Promise.all([
          read(mealsRes, "meals"),
          read(usersRes),
          read(exercisesRes),
          read(templatesRes),
          read(coverageRes),
        ]);

      if (cancelled) return;

      setFailed(
        [mealsRes, usersRes, exercisesRes, templatesRes].some(
          (result) => result.status !== "fulfilled" || !result.value.ok,
        ),
      );
      setData({
        meals: Array.isArray(mealsBody) ? mealsBody : [],
        users: Array.isArray(users) ? users : [],
        exercises: Array.isArray(exercises) ? exercises : [],
        templates: Array.isArray(templates) ? templates : [],
        coverage: coverage || null,
      });
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    const { meals, users, exercises, templates, coverage } = data;

    const missing = coverage?.totals?.missing ?? 0;
    const affected = coverage?.totals?.entriesAffected ?? 0;
    const groups = new Set(
      exercises.map((exercise) => exercise.muscleGroup).filter(Boolean),
    );
    const defaults = templates.filter((template) => template.isDefault).length;
    const idle = users.filter((member) => !member.stats?.daysLogged);
    const active = users.filter((member) => {
      const days = daysSince(member.stats?.latestLogDate);
      return days !== null && days <= 7;
    });

    return {
      missing,
      affected,
      groups: groups.size,
      defaults,
      idle,
      active,
      queue: coverage?.queue ?? [],
      newest: [...users]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime(),
        )
        .slice(0, 4),
    };
  }, [data]);

  if (!data) {
    return <AdminConsoleSkeleton />;
  }

  const { meals, users, exercises, templates } = data;
  const { missing, affected, groups, defaults, idle, active, queue, newest } =
    summary;

  const needsAttention = missing > 0 || idle.length > 0;

  return (
    <div className="adm brand-page ng-container py-8">
      <div className="adm-head">
        <p className="adm-crumb">Admin</p>
        <h1 className="adm-h1">Overview</h1>
        <p className="adm-sub">
          What needs attention across the food, exercise and member libraries.
        </p>
      </div>

      {failed && (
        <div className="adm-notice err" role="status">
          <span>
            Some figures could not be loaded. Refresh to try the libraries
            again.
          </span>
        </div>
      )}

      <div className="ov-stats">
        <Link href="/admin/meals" className="ov-card">
          <span className="ov-card-h">Foods</span>
          <span className="ov-num">{num.format(meals.length)}</span>
          <span className={missing > 0 ? "ov-sub warm" : "ov-sub"}>
            {missing > 0
              ? `${num.format(missing)} need a micro profile`
              : "Every food has a micro profile"}
          </span>
          <span className="ov-go">Open meals →</span>
        </Link>

        <Link href="/admin/gym" className="ov-card">
          <span className="ov-card-h">Exercises</span>
          <span className="ov-num">{num.format(exercises.length)}</span>
          <span className="ov-sub">
            Across {num.format(groups)} muscle groups
          </span>
          <span className="ov-go">Open gym →</span>
        </Link>

        <Link href="/admin/gym#templates" className="ov-card">
          <span className="ov-card-h">Split templates</span>
          <span className="ov-num">{num.format(templates.length)}</span>
          <span className="ov-sub">
            {defaults > 0
              ? `${num.format(defaults)} offered by default`
              : "No default split yet"}
          </span>
          <span className="ov-go">Open templates →</span>
        </Link>

        <Link href="/admin/users" className="ov-card">
          <span className="ov-card-h">Members</span>
          <span className="ov-num">{num.format(users.length)}</span>
          <span className="ov-sub">
            {users.length === 0
              ? "No members yet"
              : `${num.format(active.length)} active in the last 7 days`}
          </span>
          <span className="ov-go">Open users →</span>
        </Link>
      </div>

      <div className="ov-grid">
        <section className="adm-card ov-panel" aria-labelledby="ov-attention">
          <div className="ov-panel-h">
            <h2 id="ov-attention">Needs attention</h2>
            {needsAttention && (
              <span className="adm-chip">
                {num.format(missing + idle.length)} items
              </span>
            )}
          </div>

          {!needsAttention && (
            <p className="ov-empty">
              Nothing is missing. Every food has a micro profile and every
              member has logged a day.
            </p>
          )}

          {missing > 0 && (
            <div className="ov-block">
              <p className="ov-block-h">
                Foods without micronutrients
                <span>{num.format(affected)} entries affected</span>
              </p>
              <ul className="ov-list">
                {queue.slice(0, 5).map((entry) => (
                  <li key={entry.meal._id}>
                    <Link
                      href={`/admin/meals?q=${encodeURIComponent(entry.meal.name)}`}
                      className="ov-row"
                    >
                      <span className="ov-row-main">
                        <b>{entry.meal.name}</b>
                        <small>
                          {entry.meal.servingSize} · {num.format(entry.entries)}{" "}
                          {entry.entries === 1 ? "entry" : "entries"}
                        </small>
                      </span>
                      <span className="ov-action">Add micros →</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {queue.length > 5 && (
                <Link href="/admin/meals" className="ov-more">
                  View all {num.format(missing)} in Meals →
                </Link>
              )}
            </div>
          )}

          {idle.length > 0 && (
            <div className="ov-block">
              <p className="ov-block-h">Members who have never logged</p>
              <ul className="ov-list">
                {idle.slice(0, 4).map((member) => (
                  <li key={member._id}>
                    <Link href={`/admin/user/${member._id}`} className="ov-row">
                      <span className="ov-row-main">
                        <b>{member.name}</b>
                        <small>{member.email}</small>
                      </span>
                      <span className="ov-action">Open record →</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {idle.length > 4 && (
                <Link href="/admin/users" className="ov-more">
                  View all {num.format(idle.length)} in Users →
                </Link>
              )}
            </div>
          )}
        </section>

        <section className="adm-card ov-panel" aria-labelledby="ov-newest">
          <div className="ov-panel-h">
            <h2 id="ov-newest">Newest members</h2>
            {users.length > 0 && (
              <Link href="/admin/users" className="ov-more">
                All users →
              </Link>
            )}
          </div>

          {newest.length === 0 ? (
            <p className="ov-empty">No members have registered yet.</p>
          ) : (
            <ul className="ov-list">
              {newest.map((member) => (
                <li key={member._id}>
                  <Link href={`/admin/user/${member._id}`} className="ov-row">
                    <span className="ov-ava" aria-hidden="true">
                      {(member.name || "?").charAt(0).toUpperCase()}
                    </span>
                    <span className="ov-row-main">
                      <b>{member.name}</b>
                      <small>
                        {joinedLabel(member.createdAt)}
                        {member.stats?.daysLogged
                          ? ` · ${num.format(member.stats.daysLogged)} days logged`
                          : ""}
                      </small>
                    </span>
                    <span className="ov-action">Record →</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
