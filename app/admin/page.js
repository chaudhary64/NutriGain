"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Underline } from "@/components/landing/HeroArt";
import AdminOverviewSkeleton from "@/components/skeletons/AdminOverviewSkeleton";
import NavIcon from "@/components/ui/NavIcon";
import "./overview.css";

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

function LibraryLink({ href, icon, title, count, action, children }) {
  return (
    <Link href={href} className="ov-card">
      <span className="ov-card-h">
        <NavIcon name={icon} className="ov-icon" />
        {title}
        <NavIcon name="arrow" className="ov-arrow" />
      </span>
      <span className="ov-num">{num.format(count)}</span>
      <span className="ov-sub">{children}</span>
      <span className="sr-only">{action}</span>
    </Link>
  );
}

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
    return <AdminOverviewSkeleton />;
  }

  const { meals, users, exercises, templates } = data;
  const { missing, affected, groups, defaults, idle, active, queue, newest } =
    summary;

  const needsAttention = missing > 0 || idle.length > 0;

  return (
    <div className="ov ng-container">
      <header className="ov-mast">
        <div>
          <h1>
            Admin{" "}
            <em>
              overview
              <Underline />
            </em>
          </h1>
          <p>
            Review food and training libraries, member activity and sign-ups.
          </p>
        </div>
        <div className="ov-art" aria-hidden="true" />
      </header>

      {failed && (
        <p className="ov-notice" role="status">
          Some figures could not be loaded. Refresh to try the libraries again.
        </p>
      )}

      <div className="ov-stats">
        <LibraryLink
          href="/admin/meals"
          icon="meal"
          title="Foods"
          count={meals.length}
          action="Open meals"
        >
          {missing > 0 ? (
            <span className="ov-warm">
              {num.format(missing)} missing micro{" "}
              {missing === 1 ? "profile" : "profiles"}
            </span>
          ) : data.coverage ? (
            "No missing profiles"
          ) : (
            "Coverage unavailable"
          )}
        </LibraryLink>
        <LibraryLink
          href="/admin/gym"
          icon="gym"
          title="Exercises"
          count={exercises.length}
          action="Open gym"
        >
          {num.format(groups)} muscle {groups === 1 ? "group" : "groups"}
        </LibraryLink>
        <LibraryLink
          href="/admin/gym#templates"
          icon="overview"
          title="Split templates"
          count={templates.length}
          action="Open templates"
        >
          {defaults > 0
            ? `${num.format(defaults)} offered by default`
            : "No default split yet"}
        </LibraryLink>
        <LibraryLink
          href="/admin/users"
          icon="users"
          title="Members"
          count={users.length}
          action="Open users"
        >
          {users.length === 0
            ? "No members yet"
            : `${num.format(active.length)} active in the past 7 days`}
        </LibraryLink>
      </div>
      <div className="ov-grid">
        <section className="ov-panel" aria-labelledby="ov-attention">
          <div className="ov-panel-h">
            <h2 id="ov-attention">Needs attention</h2>
            {needsAttention && (
              <span className="ov-count">
                {num.format(missing + idle.length)}{" "}
                {missing + idle.length === 1 ? "item" : "items"}
              </span>
            )}
          </div>

          {!needsAttention && (
            <p className="ov-empty">No items to review right now.</p>
          )}

          {missing > 0 && (
            <div className="ov-block">
              <h3 className="ov-block-h">
                Missing micronutrient profiles
                <span>
                  {num.format(affected)} {affected === 1 ? "entry" : "entries"}{" "}
                  affected
                </span>
              </h3>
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
                      <span className="ov-action">
                        Add micros <NavIcon name="arrow" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {queue.length > 5 && (
                <Link href="/admin/meals" className="ov-more">
                  View all {num.format(missing)} in Meals{" "}
                  <NavIcon name="arrow" />
                </Link>
              )}
            </div>
          )}

          {idle.length > 0 && (
            <div className="ov-block">
              <h3 className="ov-block-h">Members who have never logged</h3>
              <ul className="ov-list">
                {idle.slice(0, 4).map((member) => (
                  <li key={member._id}>
                    <Link href={`/admin/user/${member._id}`} className="ov-row">
                      <span className="ov-row-main">
                        <b>{member.name}</b>
                        <small>{member.email}</small>
                      </span>
                      <span className="ov-action">
                        Open record <NavIcon name="arrow" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {idle.length > 4 && (
                <Link href="/admin/users" className="ov-more">
                  View all {num.format(idle.length)} in Users{" "}
                  <NavIcon name="arrow" />
                </Link>
              )}
            </div>
          )}
        </section>

        <section className="ov-panel" aria-labelledby="ov-newest">
          <div className="ov-panel-h">
            <h2 id="ov-newest">Newest members</h2>
            {users.length > 0 && (
              <Link href="/admin/users" className="ov-more">
                All users <NavIcon name="arrow" />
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
                          ? ` · ${num.format(member.stats.daysLogged)} ${member.stats.daysLogged === 1 ? "day" : "days"} logged`
                          : ""}
                      </small>
                    </span>
                    <span className="ov-action">
                      <span className="sr-only">Record</span>
                      <NavIcon name="arrow" />
                    </span>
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
