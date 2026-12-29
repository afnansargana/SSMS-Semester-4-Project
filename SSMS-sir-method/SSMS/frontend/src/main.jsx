import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import axios from "axios";
import App from "./App.jsx";
import Shell from "./components/Shell.jsx";
import RequireAdmin from "./components/RequireAdmin.jsx";
import {
  Login,
  Signup,
  Forgot,
  Reset,
} from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Students from "./pages/Students.jsx";
import Admin from "./pages/Admin.jsx";
import "./index.css";

axios.defaults.baseURL =
  import.meta.env.VITE_API_URL || "/api";
// Har request ke saath login token bhejta hai
axios.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("ssms_token");
  if (token)
    config.headers.Authorization = `Bearer ${token}`;
  return config;
});

createRoot(
  document.getElementById("root"),
).render(
  <BrowserRouter>
    <Routes>
      <Route element={<App />}>
        <Route
          path="/login"
          element={<Login />}
        />
        <Route
          path="/signup"
          element={<Signup />}
        />
        <Route
          path="/forgot-password"
          element={<Forgot />}
        />
        <Route
          path="/reset-password"
          element={<Reset />}
        />
        <Route element={<Shell />}>
          <Route
            path="/"
            element={<Dashboard />}
          />
          <Route
            path="/students"
            element={<Students />}
          />
          <Route element={<RequireAdmin />}>
            <Route
              path="/admin"
              element={<Admin />}
            />
          </Route>
        </Route>
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Route>
    </Routes>
  </BrowserRouter>,
);
