// src/pages/AdminJobs.jsx
import React, { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import { getUserFromToken } from "../utils/auth";
import { Link, useNavigate } from "react-router-dom";

const AdminJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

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
    fetchJobs();
    // eslint-disable-next-line
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/admin/jobs");
      setJobs(res.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (jobId) => {
    const ok = window.confirm("Delete this job application?");
    if (!ok) return;

    try {
      await API.delete(`/admin/jobs/${jobId}`);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
    } catch (err) {
      console.error(err);
      setError("Failed to delete job");
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      const matchesQuery =
        !q ||
        (j.title || "").toLowerCase().includes(q) ||
        (j.company || "").toLowerCase().includes(q) ||
        (j.owner?.email || "").toLowerCase().includes(q) ||
        (j.status || "").toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || j.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [jobs, query, statusFilter]);

  const statusBadge = (status) => {
    const map = {
      DRAFT: { bg: "#F3F4F6", border: "#E5E7EB", color: "#374151" },
      APPLIED: { bg: "#EEF2FF", border: "#C7D2FE", color: "#3730A3" },
      INTERVIEW: { bg: "#ECFEFF", border: "#A5F3FC", color: "#155E75" },
      OFFER: { bg: "#ECFDF3", border: "#A7F3D0", color: "#065F46" },
      REJECTED: { bg: "#FFF1F2", border: "#FECDD3", color: "#9F1239" },
    };
    const s = map[status] || map.DRAFT;
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "6px 10px",
          borderRadius: 999,
          border: `1px solid ${s.border}`,
          background: s.bg,
          color: s.color,
          fontSize: 12,
          fontWeight: 800,
        }}
      >
        {status}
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
            <Link to="/admin/users" style={styles.navItem}>
              Users
            </Link>
            <Link to="/admin/jobs" style={{ ...styles.navItem, ...styles.navActive }}>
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
        <main>
          <div style={styles.headerRow}>
            <div>
              <h1 style={styles.h1}>Job Applications</h1>
              <p style={styles.sub}>Moderate job applications across the platform.</p>
            </div>

            <button onClick={fetchJobs} disabled={loading} style={styles.secondaryBtn}>
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          <div style={styles.card}>
            {/* Toolbar */}
            <div style={styles.toolbar}>
              <div style={styles.searchWrap}>
                <span style={styles.searchIcon}>⌕</span>
                <input
                  style={styles.search}
                  placeholder="Search title, company, owner email..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={styles.select}
              >
                <option value="ALL">All statuses</option>
                <option value="DRAFT">DRAFT</option>
                <option value="APPLIED">APPLIED</option>
                <option value="INTERVIEW">INTERVIEW</option>
                <option value="OFFER">OFFER</option>
                <option value="REJECTED">REJECTED</option>
              </select>

              <div style={styles.countPill}>
                {filtered.length} / {jobs.length}
              </div>
            </div>

            {error && <div style={styles.alert}>{error}</div>}

            {loading ? (
              <div style={styles.loading}>Loading jobs…</div>
            ) : (
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Title</th>
                      <th style={styles.th}>Company</th>
                      <th style={styles.th}>Owner</th>
                      <th style={styles.th}>Status</th>
                      <th style={styles.th}>Interview</th>
                      <th style={styles.th}>Notes</th>
                      <th style={styles.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((job) => (
                      <tr key={job._id} style={styles.tr}>
                        <td style={styles.td}>{job.title}</td>
                        <td style={styles.td}>{job.company}</td>
                        <td style={styles.td}>{job.owner?.email || "-"}</td>
                        <td style={styles.td}>{statusBadge(job.status)}</td>
                        <td style={styles.td}>
                          {job.interviewAt ? new Date(job.interviewAt).toLocaleString() : "-"}
                        </td>
                        <td style={{ ...styles.td, maxWidth: 280 }}>
                          <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {job.notes?.trim() ? job.notes : "-"}
                          </div>
                        </td>
                        <td style={styles.td}>
                          <button onClick={() => handleDelete(job._id)} style={styles.dangerBtn}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ ...styles.td, padding: 20, opacity: 0.75 }}>
                          No jobs match your search.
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
  select: {
    border: "1px solid #E6E8EF",
    borderRadius: 12,
    padding: "10px 12px",
    background: "#FAFBFF",
    fontWeight: 700,
    color: "#111827",
    outline: "none",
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

  secondaryBtn: {
    border: "1px solid #E6E8EF",
    background: "white",
    borderRadius: 12,
    padding: "10px 12px",
    cursor: "pointer",
    fontWeight: 700,
  },
  dangerBtn: {
    border: "1px solid #FECDD3",
    background: "#FFF1F2",
    color: "#9F1239",
    borderRadius: 12,
    padding: "9px 10px",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: 13,
  },
};

export default AdminJobs;
