
import React from "react";
import { Navigate } from "react-router-dom";
import { getUserFromToken } from "../utils/auth";

const AdminRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  const user = getUserFromToken();

  if (!token) return <Navigate to="/login" replace />;
  if (!user || user.role !== "ADMIN") return <Navigate to="/dashboard" replace />;

  return children;
};

export default AdminRoute;
