// src/pages/Dashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { getUserFromToken } from "../utils/auth";

// Pick ONE theme (light or dark) by importing the CSS you want:
import "../styles/dashboard.light.css";
// import "../styles/dashboard.dark.css";

const DISMISSED_KEY = "dismissed_notifications_v1";

const statusLabel = (s) => {
  switch (s) {
    case "DRAFT":
      return "Draft";
    case "APPLIED":
      return "Applied";
    case "INTERVIEW":
      return "Interview";
    case "OFFER":
      return "Offer";
    case "REJECTED":
      return "Rejected";
    default:
      return s;
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const user = getUserFromToken();

  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");

  // Add job (job seeker)
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");

  // Notes drafts
  const [notesDraft, setNotesDraft] = useState({});
  const [savingNotes, setSavingNotes] = useState({});

  // Interview drafts
  const [interviewDraft, setInterviewDraft] = useState({});
  const [savingInterview, setSavingInterview] = useState({});

  // History toggle per job
  const [openHistory, setOpenHistory] = useState({});

  // Search (UI + filtering)
  const [search, setSearch] = useState("");

  // Notifications dismissed ids
  const [dismissed, setDismissed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(DISMISSED_KEY) || "[]");
    } catch {
      return [];
    }
  });

  // If token is missing/invalid, redirect to login
  useEffect(() => {
    if (!user) navigate("/login");
    // eslint-disable-next-line
  }, []);

  const fetchJobs = async () => {
    try {
      if (!user) return;

      const res =
        user.role === "ADMIN"
          ? await API.get("/admin/jobs")
          : await API.get("/jobs");

      const data = res.data || [];
      setJobs(data);

      // init drafts from fetched data (pre-fill)
      const initialNotes = {};
      const initialInterview = {};

      for (const job of data) {
        initialNotes[job._id] = job.notes || "";
        initialInterview[job._id] = job.interviewAt
          ? new Date(job.interviewAt).toISOString().slice(0, 16)
          : "";
      }

      setNotesDraft(initialNotes);
      setInterviewDraft(initialInterview);
    } catch (err) {
      console.error(err);
      setError("Failed to load jobs");
    }
  };

  useEffect(() => {
    fetchJobs();
    // eslint-disable-next-line
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  // CRUD
  const handleAddJob = async (e) => {
    e.preventDefault();
    setError("");

    if (!title || !company || !location) {
      setError("All fields are required");
      return;
    }

    try {
      await API.post("/jobs", { title, company, location });
      setTitle("");
      setCompany("");
      setLocation("");
      fetchJobs();
    } catch (err) {
      console.error(err);
      setError("Failed to add job");
    }
  };

  const handleUpdateStatus = async (jobId, status) => {
    try {
      await API.put(`/jobs/${jobId}`, { status });
      fetchJobs();
    } catch (err) {
      console.error(err);
      setError("Failed to update status");
    }
  };

  const handleDelete = async (jobId) => {
    const ok = window.confirm("Delete this job application?");
    if (!ok) return;

    try {
      if (user?.role === "ADMIN") {
        await API.delete(`/admin/jobs/${jobId}`);
      } else {
        await API.delete(`/jobs/${jobId}`);
      }
      fetchJobs();
    } catch (err) {
      console.error(err);
      setError("Failed to delete job");
    }
  };

  // Notes
  const handleNotesChange = (jobId, value) => {
    setNotesDraft((prev) => ({ ...prev, [jobId]: value }));
  };

  const handleSaveNotes = async (jobId) => {
    try {
      setSavingNotes((prev) => ({ ...prev, [jobId]: true }));
      await API.put(`/jobs/${jobId}`, { notes: notesDraft[jobId] || "" });
      fetchJobs();
    } catch (err) {
      console.error(err);
      setError("Failed to save notes");
    } finally {
      setSavingNotes((prev) => ({ ...prev, [jobId]: false }));
    }
  };

  // Interview
  const handleInterviewChange = (jobId, value) => {
    setInterviewDraft((prev) => ({ ...prev, [jobId]: value }));
  };

  const handleSaveInterview = async (jobId) => {
    try {
      setSavingInterview((prev) => ({ ...prev, [jobId]: true }));
      const value = interviewDraft[jobId];

      await API.put(`/jobs/${jobId}`, {
        interviewAt: value ? new Date(value).toISOString() : null,
      });

      fetchJobs();
    } catch (err) {
      console.error(err);
      setError("Failed to save interview");
    } finally {
      setSavingInterview((prev) => ({ ...prev, [jobId]: false }));
    }
  };

  // History
  const toggleHistory = (jobId) => {
    setOpenHistory((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  };

  const formatHistoryLine = (h) => {
    const when = new Date(h.at).toLocaleString();

    let actor = "You";
    if (user?.role === "ADMIN" && h.by?.email) {
      actor = h.by.email;
    }

    return `${when} — ${actor} changed ${h.field}: "${h.from}" → "${h.to}"`;
  };

  // Analytics
  const stats = useMemo(() => {
    const total = jobs.length;
    const applied = jobs.filter((j) => j.status === "APPLIED").length;
    const interview = jobs.filter((j) => j.status === "INTERVIEW").length;
    const offer = jobs.filter((j) => j.status === "OFFER").length;
    const rejected = jobs.filter((j) => j.status === "REJECTED").length;

    const responseRate =
      total === 0 ? 0 : Math.round(((interview + offer) / total) * 100);

    return { total, applied, interview, offer, rejected, responseRate };
  }, [jobs]);

  // Notifications (in-app)
  const dismissNotification = (id) => {
    const next = [...new Set([...dismissed, id])];
    setDismissed(next);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
  };

  const notifications = useMemo(() => {
    if (user?.role !== "JOB_SEEKER") return [];
    const now = new Date();
    const list = [];

    for (const job of jobs) {
      // Interview in next 24 hours
      if (job.interviewAt) {
        const interviewDate = new Date(job.interviewAt);
        const diffHours = (interviewDate - now) / (1000 * 60 * 60);
        if (diffHours > 0 && diffHours <= 24) {
          list.push({
            id: `interview_24h_${job._id}`,
            title: "Interview soon",
            text: `${job.company}: interview in ~${Math.ceil(diffHours)} hour(s).`,
          });
        }
      }

      // No response 7+ days after APPLIED
      if (job.status === "APPLIED") {
        const base = job.appliedAt
          ? new Date(job.appliedAt)
          : job.createdAt
          ? new Date(job.createdAt)
          : null;

        if (base) {
          const days = (now - base) / (1000 * 60 * 60 * 24);
          if (days >= 7) {
            list.push({
              id: `no_response_7d_${job._id}`,
              title: "No response yet",
              text: `${job.company}: it's been ${Math.floor(
                days
              )} days since you applied. Consider following up.`,
            });
          }
        }
      }

      // Offer reminder
      if (job.status === "OFFER") {
        list.push({
          id: `offer_${job._id}`,
          title: "Offer received",
          text: `${job.company}: you received an offer. Make sure to respond / negotiate on time.`,
        });
      }
    }

    return list.filter((n) => !dismissed.includes(n.id));
  }, [jobs, dismissed, user?.role]);

  // Filtered jobs by search (company/title/location)
  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter((j) => {
      const a = (j.title || "").toLowerCase();
      const b = (j.company || "").toLowerCase();
      const c = (j.location || "").toLowerCase();
      return a.includes(q) || b.includes(q) || c.includes(q);
    });
  }, [jobs, search]);

  return (
    <div className="page">
      {/* Top header row */}
      <div className="topbar">
        <div>
          <h1 className="title">Job Application Tracker</h1>
          <p className="subtitle">
            Keep track of your job applications, interviews, and opportunities
          </p>
        </div>

        <div className="topbarActions">
          {/* Admin navigation (so you don't get stuck) */}
          {user?.role === "ADMIN" && (
            <>
              <button
                className="btn btnGhost"
                type="button"
                onClick={() => navigate("/admin/users")}
              >
                Admin Users
              </button>
              <button
                className="btn btnGhost"
                type="button"
                onClick={() => navigate("/admin/jobs")}
              >
                Admin Jobs
              </button>
            </>
          )}

          <button className="btn btnGhost" type="button" onClick={handleLogout}>
            Logout
          </button>

          {/* Add Application button (Job Seeker only) */}
          {user?.role !== "ADMIN" && (
            <button
              className="btn btnPrimary"
              type="button"
              onClick={() => {
                const el = document.getElementById("add-form");
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              + Add Application
            </button>
          )}
        </div>
      </div>

      {/* Stats cards */}
      <div className="statsGrid">
        <div className="statCard">
          <div className="statNumber">{stats.total}</div>
          <div className="statLabel">Total Applications</div>
        </div>
        <div className="statCard">
          <div className="statNumber statBlue">{stats.applied}</div>
          <div className="statLabel">Applied</div>
        </div>
        <div className="statCard">
          <div className="statNumber statAmber">{stats.interview}</div>
          <div className="statLabel">Interviews</div>
        </div>
        <div className="statCard">
          <div className="statNumber statGreen">{stats.offer}</div>
          <div className="statLabel">Offers</div>
        </div>
        <div className="statCard">
          <div className="statNumber statRed">{stats.rejected}</div>
          <div className="statLabel">Rejected</div>
        </div>
      </div>

      {/* Notifications */}
      {user?.role === "JOB_SEEKER" && (
        <div className="panel">
          <div className="panelHeader">
            <h3 className="panelTitle">Notifications</h3>
            <span className="muted">{notifications.length} active</span>
          </div>

          {notifications.length === 0 ? (
            <p className="muted" style={{ marginTop: 10 }}>
              No notifications right now ✅
            </p>
          ) : (
            <ul className="notifList">
              {notifications.map((n) => (
                <li key={n.id} className="notifItem">
                  <div>
                    <strong>{n.title}:</strong> {n.text}
                  </div>
                  <button
                    className="btn btnSmall btnGhost"
                    type="button"
                    onClick={() => dismissNotification(n.id)}
                  >
                    Dismiss
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Error */}
      {error && <div className="error">{error}</div>}

      {/* Search row */}
      <div className="searchRow">
        <div className="searchBox">
          <span className="searchIcon">🔎</span>
          <input
            className="input inputSearch"
            placeholder="Search companies, positions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filterPills">
          <span className="pill">All Statuses</span>
          <span className="pill">All Priorities</span>
        </div>
      </div>

      {/* Add form */}
      {user?.role !== "ADMIN" && (
        <div id="add-form" className="panel">
          <div className="panelHeader">
            <h3 className="panelTitle">Add Application</h3>
            <span className="muted">Create a new job application</span>
          </div>

          <form className="formRow" onSubmit={handleAddJob}>
            <input
              className="input"
              type="text"
              placeholder="Job Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              className="input"
              type="text"
              placeholder="Company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
            <input
              className="input"
              type="text"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <button className="btn btnPrimary" type="submit">
              Add
            </button>
          </form>
        </div>
      )}

      {/* Table */}
      <div className="panel">
        <div className="panelHeader">
          <h3 className="panelTitle">Applications</h3>
          <span className="muted">
            Logged in as <strong>{user?.email}</strong> ({user?.role})
            {" · "}Response rate: <strong>{stats.responseRate}%</strong>
          </span>
        </div>

        <div className="tableWrap">
          <table className="table">
            <thead>
              <tr>
                <th>Company & Position</th>
                <th>Status</th>
                <th>Interview</th>
                <th>Notes</th>
                <th className="thActions">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredJobs.map((job) => (
                <React.Fragment key={job._id}>
                  <tr>
                    <td>
                      <div className="cellMain">{job.company}</div>
                      <div className="cellSub">{job.title}</div>
                      <div className="cellSub muted">{job.location}</div>
                    </td>

                    <td>
                      <span className={`badge badge-${job.status}`}>
                        {statusLabel(job.status)}
                      </span>
                    </td>

                    <td>
                      {user?.role === "ADMIN" ? (
                        <span className="muted">
                          {job.interviewAt
                            ? new Date(job.interviewAt).toLocaleString()
                            : "Not scheduled"}
                        </span>
                      ) : job.status === "INTERVIEW" ? (
                        <div className="stack">
                          <input
                            className="input"
                            type="datetime-local"
                            value={interviewDraft[job._id] ?? ""}
                            onChange={(e) =>
                              handleInterviewChange(job._id, e.target.value)
                            }
                          />
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() => handleSaveInterview(job._id)}
                            disabled={!!savingInterview[job._id]}
                          >
                            {savingInterview[job._id]
                              ? "Saving..."
                              : "Save Interview"}
                          </button>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>

                    <td className="tdNotes">
                      {user?.role === "ADMIN" ? (
                        <span className="muted">
                          {job.notes?.trim() ? job.notes : "—"}
                        </span>
                      ) : (
                        <div className="stack">
                          <textarea
                            className="textarea"
                            rows={3}
                            placeholder="Add notes..."
                            value={notesDraft[job._id] ?? ""}
                            onChange={(e) =>
                              handleNotesChange(job._id, e.target.value)
                            }
                          />
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() => handleSaveNotes(job._id)}
                            disabled={!!savingNotes[job._id]}
                          >
                            {savingNotes[job._id] ? "Saving..." : "Save Notes"}
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="tdActions">
                      {user?.role !== "ADMIN" && (
                        <>
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(job._id, "APPLIED")
                            }
                          >
                            Applied
                          </button>
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(job._id, "INTERVIEW")
                            }
                          >
                            Interview
                          </button>
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() => handleUpdateStatus(job._id, "OFFER")}
                          >
                            Offer
                          </button>
                          <button
                            className="btn btnSmall btnGhost"
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(job._id, "REJECTED")
                            }
                          >
                            Rejected
                          </button>
                        </>
                      )}

                      <button
                        className="btn btnSmall btnDanger"
                        type="button"
                        onClick={() => handleDelete(job._id)}
                      >
                        Delete
                      </button>

                      <button
                        className="btn btnSmall btnGhost"
                        type="button"
                        onClick={() => toggleHistory(job._id)}
                      >
                        {openHistory[job._id] ? "Hide History" : "View History"}
                      </button>
                    </td>
                  </tr>

                  {openHistory[job._id] && (
                    <tr className="historyRow">
                      <td colSpan={5}>
                        <div className="historyPanel">
                          <strong>History</strong>

                          {job.history && job.history.length > 0 ? (
                            <ul className="historyList">
                              {job.history
                                .slice()
                                .sort(
                                  (a, b) => new Date(b.at) - new Date(a.at)
                                )
                                .map((h) => (
                                  <li key={h._id} className="historyItem">
                                    {formatHistoryLine(h)}
                                  </li>
                                ))}
                            </ul>
                          ) : (
                            <p className="muted" style={{ marginTop: 8 }}>
                              No history recorded yet.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}

              {filteredJobs.length === 0 && (
                <tr>
                  <td colSpan={5} className="muted" style={{ padding: 18 }}>
                    No applications found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
