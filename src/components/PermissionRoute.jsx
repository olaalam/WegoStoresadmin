import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/i18n/I18nProvider";
import useAuthStore from "@/store/useAuthStore";
import { canAccessRoute, getAccessibleHome } from "@/lib/permissions";

export default function PermissionRoute() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);

  if (canAccessRoute(user, permissions, pathname)) {
    return <Outlet />;
  }

  const accessibleHome = getAccessibleHome(user, permissions);
  if (accessibleHome && pathname !== accessibleHome) {
    return <Navigate to={accessibleHome} replace />;
  }

  return (
    <Card className="m-8">
      <CardContent className="py-10 text-center text-sm text-destructive">
        {t("You do not have permission to access this page.")}
      </CardContent>
    </Card>
  );
}
