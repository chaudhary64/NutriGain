"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/providers/AuthContext";
import AdminSection, { AdminSearch, icons } from "../AdminSection";
import { toTitleCase } from "@/lib/format";
import { useRouter } from "next/navigation";

export default function AdminUsersPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const router = useRouter();
  const [userQuery, setUserQuery] = useState("");
  const [users, setUsers] = useState([]);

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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.isAdmin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchUsers();
    }
  }, [user]);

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

  return (
    <AdminSection
      title="Users"
      blurb="Review member activity, logs and goals."
      loading={loading}
      notice={notice}
      setNotice={setNotice}
    >
      <div>
        <div className="adm-sec" style={{ marginTop: 0 }}>
          <div>
            <h2>Registered users</h2>
            <p>Manage and review user progress and statistics.</p>
          </div>
        </div>

        <div className="adm-toolbar">
          <AdminSearch
            value={userQuery}
            onChange={setUserQuery}
            placeholder="Search users by name or email"
            label="Search users"
          />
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
                    {icons.calendar}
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
    </AdminSection>
  );
}
