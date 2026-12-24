const ROUTE_PERMISSIONS = {
  admins: "admins",
  roles: "roles",
  staff: "staff",
  languages: "languages",
  customers: "customers",
  addresses: "addresses",
  cities: "cities",
  zones: "zones",
  categories: "categories",
  brands: "brands",
  products: "products",
  bundles: "bundles",
  attributes: "attributes",
  taxes: "taxes",
  discounts: "discounts",
  "flash-discounts": "flash_discounts",
  warranties: "warranties",
  popups: "popups",
  "payment-methods": "payment_methods",
  boosta: "boosta",
  themes: "themes",
  sections: "sections",
  settings: "settings",
  "custom-domains": "custom_domains",
  contacts: "contacts",
  reports: "reports",
  orders: "orders",
  refunds: "refunds",
  "tracking-pixels": "settings",
  "measurement-points": "measurement_points",
  "size-charts": "size_charts",
  "custom-labels": "custom_labels",
  "smtp-settings": "settings",
  "meta-ads": "settings",
  "cash-settings": "cash",
  pos: "pos",
  shifts: "shifts",
  cashiers: "cashiers",
  "cashier-shifts": "cashier_shifts",
  "customer-groups": "customer_groups",
};

const ACTION_ALIASES = {
  add: ["add", "create"],
  view: ["view", "read"],
  edit: ["edit", "update"],
  delete: ["delete"],
  apply: ["apply", "add", "create", "edit", "update"],
};

export function hasPermission(user, permissions, moduleName, action = "view") {
  if (!user?.role_id) return true;
  const assigned = Array.isArray(permissions)
    ? permissions
    : Array.isArray(user.permissions)
      ? user.permissions
      : [];
  if (assigned.length === 0) return true;

  const entries = assigned.filter((item) => item?.permission === moduleName);
  if (entries.length === 0) return false;

  const allowedActions = entries.flatMap((entry) =>
    Array.isArray(entry.actions) ? entry.actions : []
  );
  const acceptedActions = ACTION_ALIASES[action] || [action];
  return allowedActions.includes("all") ||
    acceptedActions.some((allowed) => allowedActions.includes(allowed));
}

export function getRoutePermission(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  const route = segments[0];
  if (route === "home") return null;
  if (!route) return { module: "dashboard", action: "view" };
  if (route === "bulk-apply") {
    return { any: ["taxes", "discounts", "flash_discounts"], action: "apply" };
  }
  if (route === "payment-gateways") {
    return { any: ["gedia", "paymob", "kashier", "fawry"], action: "view" };
  }
  const module = ROUTE_PERMISSIONS[route];
  if (!module) return null;
  const action =
    segments[1] === "add"
      ? "add"
      : segments[1] === "edit"
        ? "edit"
        : "view";
  return { module, action };
}

export function canAccessRoute(user, permissions, pathname, actionOverride) {
  const requirement = getRoutePermission(pathname);
  if (!requirement) return true;
  const requirementWithOverride = actionOverride
    ? { ...requirement, action: actionOverride }
    : requirement;
  if (requirement.any) {
    return requirement.any.some((module) =>
      hasPermission(user, permissions, module, requirementWithOverride.action)
    );
  }
  return hasPermission(
    user,
    permissions,
    requirement.module,
    requirementWithOverride.action
  );
}

export function getAccessibleHome(user, permissions) {
  const createRoutes = [
    "admins",
    "roles",
    "staff",
    "languages",
    "customers",
    "addresses",
    "cities",
    "zones",
    "categories",
    "brands",
    "products",
    "bundles",
    "attributes",
    "taxes",
    "discounts",
    "flash-discounts",
    "warranties",
    "popups",
    "payment-methods",
    "measurement-points",
    "size-charts",
    "custom-labels",
    "smtp-settings",
    "meta-ads",
    "cash-settings",
  ];
  const candidates = [
    "/home",
    "/",
    "/bulk-apply",
    "/payment-gateways",
    ...Object.keys(ROUTE_PERMISSIONS).map((route) => `/${route}`),
    ...createRoutes.map((route) => `/${route}/add`),
  ];
  return candidates.find((path) => canAccessRoute(user, permissions, path)) || null;
}
