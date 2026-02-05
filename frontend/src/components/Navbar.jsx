// import React from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { getUserFromToken } from "../utils/auth";

// const Navbar = () => {
//   const user = getUserFromToken();
//   const navigate = useNavigate();

//   const handleLogout = () => {
//     localStorage.removeItem("token");
//     navigate("/login");
//   };

//   return (
//     <nav
//       style={{
//         display: "flex",
//         justifyContent: "space-between",
//         alignItems: "center",
//         padding: "10px 20px",
//         backgroundColor: "#282c34",
//         color: "white",
//       }}
//     >
//       <div>
//         <Link to="/" style={{ color: "white", textDecoration: "none" }}>
//           <h2>Job Tracker</h2>
//         </Link>
//       </div>

//       {user ? (
//         <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
//           {/* ADMIN LINK */}
//           {user.role === "ADMIN" && (
//             <Link to="/admin/users" style={{ color: "white" }}>
//               Admin Users
//             </Link>
//           )}
//           {user.role === "ADMIN" && (
//            <Link to="/admin/jobs" style={{ color: "white" }}>
//               Admin Jobs
//           </Link>
//           )}

          

//           <span>
//             {user.email} ({user.role})
//           </span>

//           <button onClick={handleLogout} style={{ cursor: "pointer" }}>
//             Logout
//           </button>
//         </div>
//       ) : (
//         <div>
//           <Link to="/login" style={{ color: "white", marginRight: "10px" }}>
//             Login
//           </Link>
//           <Link to="/register" style={{ color: "white" }}>
//             Register
//           </Link>
//         </div>
//       )}
//     </nav>
//   );
// };

// export default Navbar;
