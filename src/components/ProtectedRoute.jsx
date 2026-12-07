import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuthStore from "@/store/useAuthStore";

export default function ProtectedRoute() {
  const token = useAuthStore((s) => s.token) || localStorage.getItem("token");
  const blockedToUpgrade = useAuthStore((s) => s.blockedToUpgrade);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (blockedToUpgrade && location.pathname !== "/upgrade") {
    return <Navigate to="/upgrade" replace />;
  }

  return <Outlet />;
}
