// src/pages/Register.jsx
import React, { useState } from "react";
import { register } from "../services/authService";
import { useNavigate, Link } from "react-router-dom";

const Register = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!name || !email || !password) {
      setError("All fields are required");
      setLoading(false);
      return;
    }

    try {
      // ROLE IS FIXED → JOB_SEEKER
      const data = await register({
        name,
        email,
        password,
        role: "JOB_SEEKER",
      });

      localStorage.setItem("token", data.token);
      navigate("/dashboard");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Create account</h1>
        <p style={styles.subtitle}>
          Start tracking your job applications in one place.
        </p>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Full name</label>
          <input
            style={styles.input}
            type="text"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create account"}
          </button>
        </form>

        <div style={styles.footer}>
          <span style={{ opacity: 0.8 }}>Already have an account?</span>{" "}
          <Link to="/login" style={styles.link}>
            Login
          </Link>
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f4f6fb",
    padding: "24px",
  },
  card: {
    width: "100%",
    maxWidth: "420px",
    background: "white",
    border: "1px solid #e6e8ef",
    borderRadius: "14px",
    padding: "24px",
    boxShadow: "0 10px 30px rgba(16, 24, 40, 0.08)",
  },
  title: { margin: 0, fontSize: "26px", letterSpacing: "-0.3px" },
  subtitle: { marginTop: "8px", marginBottom: "18px", color: "#667085" },
  error: {
    background: "#fff1f2",
    border: "1px solid #fecdd3",
    color: "#b42318",
    borderRadius: "10px",
    padding: "10px 12px",
    marginBottom: "14px",
    fontSize: "14px",
  },
  form: { display: "flex", flexDirection: "column", gap: "10px" },
  label: { fontSize: "13px", color: "#344054", marginTop: "6px" },
  input: {
    border: "1px solid #d0d5dd",
    borderRadius: "10px",
    padding: "10px 12px",
    outline: "none",
    fontSize: "14px",
  },
  button: {
    marginTop: "10px",
    border: "none",
    borderRadius: "10px",
    padding: "12px 14px",
    background: "#111827",
    color: "white",
    cursor: "pointer",
    fontWeight: 600,
  },
  footer: {
    marginTop: "16px",
    fontSize: "14px",
    textAlign: "center",
    color: "#344054",
  },
  link: { color: "#111827", fontWeight: 700, textDecoration: "none" },
};

export default Register;
