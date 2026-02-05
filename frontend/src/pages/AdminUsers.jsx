// src/pages/AdminUsers.jsx
import React, { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import { getUserFromToken } from "../utils/auth";
import { Link, useNavigate } from "react-router-dom";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const user = getUserFromToken();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (user.role !== "ADMIN") {
      navigate("/dashboard");
      return;
    }
    fetchUsers();
    // eslint-disable-next-line
  }, []);

  const fetchUsers = async () => {
    try {
      setError("");
      setLoading(true);
      const res = await API.get("/admin/users");
      setUsers(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (userId, newRole) => {
    try {
      setError("");
      setSavingId(userId);
      const res = await API.put(`/admin/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data.user : u)));
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update role");
    } finally {
      setSavingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.role || "").toLowerCase().includes(q)
      );
    });
  }, [users, query]);

  const roleBadge = (role) => {
    const isAdmin = role === "ADMIN";
    return (
      <span
        style={{
          ...styles.badge,
          background: isAdmin ? "#111827" : "#EEF2FF",
          color: isAdmin ? "white" : "#3730A3",
          borderColor: isAdmin ? "#111827" : "#C7D2FE",
        }}
      >
        {role}
      </span>
    );
  };

  if (!user) return null;

  return (
    <div style={styles.page}>
      <div style={styles.shell}>
        {/* Sidebar */}
        <aside style={styles.sidebar}>
          <div style={styles.brand}>
            <div style={styles.logoDot} />
            <div>
              <div style={styles.brandTitle}>Job Tracker</div>
              <div style={styles.brandSub}>Admin Panel</div>
            </div>
          </div>

          <nav style={styles.nav}>
            <Link to="/admin/users" style={{ ...styles.navItem, ...styles.navActive }}>
              Users
            </Link>
            <Link to="/admin/jobs" style={styles.navItem}>
              Job Applications
            </Link>
            <Link to="/dashboard" style={styles.navItem}>
              Back to Dashboard
            </Link>
          </nav>

          <div style={styles.sidebarFooter}>
            <div style={styles.miniUser}>
              <div style={styles.avatar}>{(user.email || "A")[0].toUpperCase()}</div>
              <div>
                <div style={styles.miniUserEmail}>{user.email}</div>
                <div style={styles.miniUserRole}>ADMIN</div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main style={styles.main}>
          <div style={styles.headerRow}>
            <div>
              <h1 style={styles.h1}>Users</h1>
              <p style={styles.sub}>
                Manage users and roles. (Admins can promote/demote users.)
              </p>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={fetchUsers} disabled={loading} style={styles.secondaryBtn}>
                {loading ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>

          {/* Toolbar */}
          <div style={styles.card}>
            <div style={styles.toolbar}>
              <div style={styles.searchWrap}>
                <span style={styles.searchIcon}>⌕</span>
                <input
                  style={styles.search}
                  placeholder="Search name, email, role..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <div style={styles.countPill}>
                {filtered.length} / {users.length}
              </div>
            </div>

            {error && <div style={styles.alert}>{error}</div>}

            {loading ? (
              <div style={styles.loading}>Loading users…</div>
            ) : (
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Name</th>
                      <th style={styles.th}>Email</th>
                      <th style={styles.th}>Role</th>
                      <th style={styles.th}>Created</th>
                      <th style={styles.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((u) => (
                      <tr key={u._id} style={styles.tr}>
                        <td style={styles.td}>{u.name}</td>
                        <td style={styles.td}>{u.email}</td>
                        <td style={styles.td}>{roleBadge(u.role)}</td>
                        <td style={styles.td}>
                          {u.createdAt ? new Date(u.createdAt).toLocaleString() : "-"}
                        </td>
                        <td style={styles.td}>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => updateRole(u._id, "JOB_SEEKER")}
                              disabled={savingId === u._id || u.role === "JOB_SEEKER"}
                              style={styles.actionBtn}
                            >
                              {savingId === u._id ? "Saving..." : "Make Job Seeker"}
                            </button>

                            <button
                              type="button"
                              onClick={() => updateRole(u._id, "ADMIN")}
                              disabled={savingId === u._id || u.role === "ADMIN"}
                              style={{ ...styles.actionBtn, ...styles.actionBtnDark }}
                            >
                              {savingId === u._id ? "Saving..." : "Make Admin"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ ...styles.td, padding: 20, opacity: 0.75 }}>
                          No users match your search.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#F5F7FB",
    padding: 18,
  },
  shell: {
    maxWidth: 1300,
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "280px 1fr",
    gap: 16,
    alignItems: "start",
  },
  sidebar: {
    background: "white",
    border: "1px solid #E6E8EF",
    borderRadius: 16,
    padding: 16,
    position: "sticky",
    top: 18,
    height: "calc(100vh - 36px)",
    display: "flex",
    flexDirection: "column",
  },
  brand: { display: "flex", gap: 10, alignItems: "center", marginBottom: 14 },
  logoDot: { width: 12, height: 12, borderRadius: 999, background: "#111827" },
  brandTitle: { fontWeight: 800, color: "#111827", lineHeight: 1.1 },
  brandSub: { fontSize: 12, color: "#6B7280" },

  nav: { display: "flex", flexDirection: "column", gap: 8, marginTop: 10 },
  navItem: {
    textDecoration: "none",
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid transparent",
    color: "#111827",
    background: "transparent",
    fontWeight: 600,
  },
  navActive: {
    background: "#111827",
    color: "white",
  },

  sidebarFooter: { marginTop: "auto", borderTop: "1px solid #EEF0F6", paddingTop: 14 },
  miniUser: { display: "flex", gap: 10, alignItems: "center" },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    background: "#111827",
    color: "white",
    display: "grid",
    placeItems: "center",
    fontWeight: 800,
  },
  miniUserEmail: { fontSize: 13, fontWeight: 700, color: "#111827" },
  miniUserRole: { fontSize: 12, color: "#6B7280" },

  main: {},
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 12,
    marginBottom: 12,
  },
  h1: { margin: 0, fontSize: 28, letterSpacing: "-0.3px", color: "#111827" },
  sub: { margin: "6px 0 0", color: "#6B7280" },

  card: {
    background: "white",
    border: "1px solid #E6E8EF",
    borderRadius: 16,
    padding: 14,
    boxShadow: "0 10px 30px rgba(16,24,40,0.06)",
  },
  toolbar: { display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" },
  searchWrap: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    border: "1px solid #E6E8EF",
    borderRadius: 12,
    padding: "10px 12px",
    flex: 1,
    maxWidth: 520,
    background: "#FAFBFF",
  },
  searchIcon: { opacity: 0.6 },
  search: {
    border: "none",
    outline: "none",
    width: "100%",
    fontSize: 14,
    background: "transparent",
  },
  countPill: {
    fontSize: 13,
    padding: "8px 10px",
    borderRadius: 999,
    border: "1px solid #E6E8EF",
    background: "#FAFBFF",
    color: "#111827",
    fontWeight: 700,
  },
  alert: {
    marginTop: 12,
    background: "#FFF1F2",
    border: "1px solid #FECDD3",
    color: "#B42318",
    borderRadius: 12,
    padding: "10px 12px",
    fontSize: 14,
  },
  loading: { padding: 18, color: "#6B7280" },

  tableWrap: { marginTop: 12, overflowX: "auto", borderRadius: 12, border: "1px solid #EEF0F6" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    textAlign: "left",
    fontSize: 12,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "#6B7280",
    padding: "12px 12px",
    background: "#FAFBFF",
    borderBottom: "1px solid #EEF0F6",
  },
  tr: { borderBottom: "1px solid #EEF0F6" },
  td: { padding: "12px 12px", color: "#111827", fontSize: 14, verticalAlign: "middle" },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    padding: "6px 10px",
    borderRadius: 999,
    border: "1px solid",
    fontSize: 12,
    fontWeight: 800,
  },

  secondaryBtn: {
    border: "1px solid #E6E8EF",
    background: "white",
    borderRadius: 12,
    padding: "10px 12px",
    cursor: "pointer",
    fontWeight: 700,
  },

  actionBtn: {
    border: "1px solid #E6E8EF",
    background: "white",
    borderRadius: 12,
    padding: "9px 10px",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 13,
  },
  actionBtnDark: {
    background: "#111827",
    color: "white",
    borderColor: "#111827",
  },
};

export default AdminUsers;
