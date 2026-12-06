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
};

const ACTION_ALIASES = {
  add: ["add", "create"],
  view: ["view"],
  edit: ["edit"],
  delete: ["delete"],
  apply: ["apply"],
};

export function hasPermission(user, permissions, moduleName, action = "view") {
  if (!user?.role_id) return true;
  const assigned = Array.isArray(permissions)
    ? permissions
    : Array.isArray(user.permissions)
      ? user.permissions
      : [];
  const entry = assigned.find((item) => item?.permission === moduleName);
  if (!entry || !Array.isArray(entry.actions)) return false;
  const acceptedActions = ACTION_ALIASES[action] || [action];
  return entry.actions.includes("all") ||
    acceptedActions.some((allowed) => entry.actions.includes(allowed));
}

export function getRoutePermission(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  const route = segments[0];
  if (route === "home" || !route) return { module: "dashboard", action: "view" };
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

export function canAccessRoute(user, permissions, pathname) {
  const requirement = getRoutePermission(pathname);
  if (!requirement) return true;
  if (requirement.any) {
    return requirement.any.some((module) =>
      hasPermission(user, permissions, module, requirement.action)
    );
  }
  return hasPermission(
    user,
    permissions,
    requirement.module,
    requirement.action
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
