import {
  Navigate,
  Outlet,
} from "react-router-dom";
import { getUser } from "../lib/auth";

export default function RequireAdmin() {
  const user = getUser();
  if (!user)
    return (
      <Navigate
        to="/login"
        state={{ from: { pathname: "/admin" } }}
        replace
      />
    );
  if (user.role !== "admin")
    return <Navigate to="/" replace />;
  return <Outlet />;
}
