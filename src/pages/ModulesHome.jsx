import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Package,
  Headset,
  Tag,
  Paintbrush,
  MapPin,
  Wallet,
  ShieldCheck,
  Languages,
  Store,
  Search,
  ChartNoAxesCombined,
  PackageOpen,
  Percent,
  Zap,
  ListChecks,
  Megaphone,
  Clock,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";
import useAuthStore from "@/store/useAuthStore";
import { canAccessRoute } from "@/lib/permissions";

/**
 * كل كارت = مجموعة (Module).
 * - url: الصفحة اللي بتتفتح لما تدوس على الكارت
 * - links: أسماء الصفحات اللي جوه المجموعة (بتظهر كوصف تحت العنوان)
 */
const moduleGroups = [
  {
    title: "Store Overview",
    icon: Store,
    url: "/",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Dashboard", "Store Settings", "Custom Domain"],
    routes: [
      { title: "Dashboard", url: "/" },
      { title: "Store Settings", url: "/settings" },
      { title: "Custom Domain", url: "/custom-domains" },
    ],
  },
  {
    title: "Order Management",
    icon: ShoppingBag,
    url: "/orders",
    accent: "from-zinc-800 to-zinc-600",
    links: [
      "All Orders",
      "Pending",
      "Accepted",
      "Rejected",
      "Cancelled",
      "Returned",
      "Out for delivery",
      "Delivered",
      "Rated Orders",
      "Refunds",
      "POS Orders",
    ],
    routes: [
      { title: "All Orders", url: "/orders" },
      { title: "Refunds", url: "/refunds" },
      { title: "POS Orders", url: "/pos-orders" },
    ],
  },
  {
    title: "Product Management",
    icon: Package,
    url: "/products",
    accent: "from-zinc-800 to-zinc-600",
    links: [
      "Products",
      "Categories",
      "Brands",
      "Attributes",
      "Warranties",
      "Measurement Points",
      "Size Charts",
      "Custom Labels",
      "Units",
      "Barcode Labels",
    ],
    routes: [
      { title: "Products", url: "/products" },
      { title: "Categories", url: "/categories" },
      { title: "Brands", url: "/brands" },
      { title: "Attributes", url: "/attributes" },
      { title: "Warranties", url: "/warranties" },
      { title: "Measurement Points", url: "/measurement-points" },
      { title: "Size Charts", url: "/size-charts" },
      { title: "Custom Labels", url: "/custom-labels" },
      { title: "Units", url: "/units" },
      { title: "Barcode Labels", url: "/barcode-labels" },
    ],
  },
  {
    title: "Customers & Support",
    icon: Headset,
    url: "/customers",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Customers", "Customer Groups", "Contacts"],
    routes: [
      { title: "Customers", url: "/customers" },
      { title: "Customer Groups", url: "/customer-groups" },
      { title: "Contacts", url: "/contacts" },


    ],
  },
  {
    title: "Marketing & Pricing",
    icon: Tag,
    accent: "from-zinc-800 to-zinc-600",
    links: ["Taxes", "POS Taxes", "Discounts", "POS Discounts", "Flash Discounts", "Bulk Apply", "Popups", "Bundles"],
    actions: [
      { title: "Taxes", url: "/taxes", icon: Percent },
      { title: "POS Taxes", url: "/pos-taxes", icon: Percent },
      { title: "Discounts", url: "/discounts", icon: Tag },
      { title: "POS Discounts", url: "/pos-discounts", icon: Tag },
      { title: "Flash Discounts", url: "/flash-discounts", icon: Zap },
      { title: "Bulk Apply", url: "/bulk-apply", icon: ListChecks },
      { title: "Popups", url: "/popups", icon: Megaphone },
      { title: "Bundles", url: "/bundles", icon: PackageOpen },
      { title: "Shifts", url: "/shifts", icon: Clock },

    ],
  },
  {
    title: "Storefront Design",
    icon: Paintbrush,
    url: "/themes",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Themes", "Sections"],
    routes: [
      { title: "Themes", url: "/themes" },
      { title: "Sections", url: "/sections" },
    ],
  },
  {
    title: "Location & Shipping",
    icon: MapPin,
    url: "/cities",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Cities", "Zones", "Boosta Shipping", "branch", "Warehouses", "Location Stock", "Inventory Alerts", "Transfers", "Wasted Products", "Stocking", "Purchases", "Product Movements"],
    routes: [
      { title: "Cities", url: "/cities" },
      { title: "Zones", url: "/zones" },
      { title: "Boosta Shipping", url: "/boosta" },
      { title: "Branches", url: "/branch" },
      { title: "Warehouses", url: "/warehouses" },
      { title: "Location Stock", url: "/location-stock" },
      { title: "Inventory Alerts", url: "/inventory-alerts" },
      { title: "Transfers", url: "/transfers" },
      { title: "Wasted Products", url: "/wasted-products" },
      { title: "Stocking", url: "/stocking" },
      { title: "Purchases", url: "/purchases" },
      { title: "Product Movements", url: "/product-movements" },
    ],
  },
  {
    title: "Payments",
    icon: Wallet,
    url: "/payment-methods",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Payment Methods", "Payment Gateways", "Cash Settings", "Financial Accounts", "Expense Categories", "Expenses"],
    routes: [
      { title: "Payment Methods", url: "/payment-methods" },
      { title: "Payment Gateways", url: "/payment-gateways" },
      { title: "Cash Settings", url: "/cash-settings" },
      { title: "Financial Accounts", url: "/financial-accounts" },
      { title: "Expense Categories", url: "/expense-categories" },
      { title: "Expenses", url: "/expenses" },
    ],
  },
  {
    title: "Reports",
    icon: ChartNoAxesCombined,
    url: "/reports/sales",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Overall sales", "Product sales", "Sales by payment method", "Product stock report", "Cashier Shifts", "Ledger", "Product Movements", "Financial Report", "Returns Report", "POS Product Report"],
    routes: [
      { title: "Overall sales", url: "/reports/sales" },
      { title: "Product sales", url: "/reports/product-sales" },
      {
        title: "Sales by payment method",
        url: "/reports/payment-method-sales",
      },
      { title: "Product stock report", url: "/reports/product-stock" },
      { title: "Cashier Shifts", url: "/cashier-shifts" },
      { title: "Ledger", url: "/ledger" },
      { title: "Product Movements", url: "/product-movements" },
      { title: "Financial Report", url: "/reports/financial" },
      { title: "Returns Report", url: "/reports/returns" },
      { title: "POS Product Report", url: "/reports/pos-products" },
    ],
  },
  {
    title: "Users & Permissions",
    icon: ShieldCheck,
    url: "/admins",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Admins", "Roles", "Suppliers","Cashiers"],
    routes: [
      { title: "Admins", url: "/admins" },
      { title: "Roles", url: "/roles" },
      { title: "Suppliers", url: "/suppliers" },
      { title: "Cashiers", url: "/cashiers" },
    ],
  },
  {
    title: "Settings & Languages",
    icon: Languages,
    url: "/languages",
    accent: "from-zinc-800 to-zinc-600",
    links: [
      "Languages",
      "OAuth Settings",
      "Store Settings",
      "Tracking & Analytics",
      "SMTP Settings",
      "Meta Ads",
      "Points of Sale",
    ],
    routes: [
      { title: "Languages", url: "/languages" },
      { title: "OAuth Settings", url: "/oauth-settings" },
      { title: "Store Settings", url: "/settings" },
      { title: "Tracking & Analytics", url: "/tracking-pixels" },
      { title: "SMTP Settings", url: "/smtp-settings" },
      { title: "Meta Ads", url: "/meta-ads" },
      { title: "Points of Sale", url: "/pos" },
    ],
  },
];

function getAccessibleRoute(user, permissions, pathname) {
  if (canAccessRoute(user, permissions, pathname)) return pathname;
  if (canAccessRoute(user, permissions, `${pathname}/add`)) {
    return `${pathname}/add`;
  }
  return null;
}

export default function ModulesHome() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);

  const permittedGroups = useMemo(
    () =>
      moduleGroups
        .map((group) => {
          if (group.actions) {
            const actions = group.actions
              .map((action) => ({
                ...action,
                url: getAccessibleRoute(user, permissions, action.url),
              }))
              .filter((action) => action.url);
            if (actions.length === 0) return null;

            return {
              ...group,
              actions,
              url: actions[0].url,
              items: actions,
              links: actions.map((action) => action.title),
            };
          }

          const accessibleRoutes = (group.routes || [])
            .map((route) => ({
              ...route,
              url: getAccessibleRoute(user, permissions, route.url),
            }))
            .filter((route) => route.url);

          if (accessibleRoutes.length === 0) return null;

          return {
            ...group,
            url: accessibleRoutes[0].url,
            items: accessibleRoutes,
            links: accessibleRoutes.map((route) => route.title),
          };
        })
        .filter(Boolean),
    [user, permissions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return permittedGroups;
    return permittedGroups.filter(
      (g) =>
        t(g.title).toLowerCase().includes(q) ||
        g.links.some((l) => t(l).toLowerCase().includes(q))
    );
  }, [search, t, permittedGroups]);

  return (
    <div className="mx-auto max-w-8xl space-y-8 text-foreground">
      {/* Header + search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-gradient text-3xl font-extrabold tracking-tight">
            {t("Modules")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Everything you can manage, in one place.")}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            placeholder={t("Search modules...")}
            aria-label={t("Search modules...")}
            className="h-11 rounded-full border-border bg-card ps-11 shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Modules grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-gradient-to-br from-card to-zinc-100/70 py-20 text-muted-foreground dark:border-zinc-700 dark:from-zinc-900 dark:to-zinc-800/60">
          <Search className="h-9 w-9 text-zinc-500 opacity-70" />
          <p className="text-sm">
            {t("No modules found for “{search}”", { search })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-5">
          {filtered.map((group) => {
            const Icon = group.icon;
            return (
              <section
                key={group.title}
                className="flex h-full flex-col rounded-2xl border border-border/80 bg-card shadow-xs transition-shadow hover:shadow-md"
              >
                <Link
                  to={group.url}
                  className="group flex items-center gap-3 rounded-t-2xl border-b border-border/70 p-4"
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${group.accent} text-white transition-transform group-hover:scale-105`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="min-w-0 flex-1 text-base font-bold">{t(group.title)}</h2>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground" aria-hidden="true">
                    {group.items.length}
                  </span>
                </Link>

                <ul className="grid grid-cols-1 content-start gap-x-2 gap-y-0.5 p-3 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <li key={item.title}>
                      <Link
                        to={item.url}
                        className="block rounded-lg px-2.5 py-2 text-sm leading-snug text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        {t(item.title)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}