import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
    ],
    routes: [{ title: "All Orders", url: "/orders" }],
  },
  {
    title: "Product Management",
    icon: Package,
    url: "/products",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Products", "Categories", "Brands", "Attributes", "Warranties"],
    routes: [
      { title: "Products", url: "/products" },
      { title: "Categories", url: "/categories" },
      { title: "Brands", url: "/brands" },
      { title: "Attributes", url: "/attributes" },
      { title: "Warranties", url: "/warranties" },
    ],
  },
  {
    title: "Customers & Support",
    icon: Headset,
    url: "/customers",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Customers", "Contacts"],
    routes: [
      { title: "Customers", url: "/customers" },
      { title: "Contacts", url: "/contacts" },
    ],
  },
  {
    title: "Marketing & Pricing",
    icon: Tag,
    accent: "from-zinc-800 to-zinc-600",
    links: ["Taxes", "Discounts", "Flash Discounts", "Bulk Apply", "Popups", "Bundles"],
    actions: [
      { title: "Taxes", url: "/taxes", icon: Percent },
      { title: "Discounts", url: "/discounts", icon: Tag },
      { title: "Flash Discounts", url: "/flash-discounts", icon: Zap },
      { title: "Bulk Apply", url: "/bulk-apply", icon: ListChecks },
      { title: "Popups", url: "/popups", icon: Megaphone },
      { title: "Bundles", url: "/bundles", icon: PackageOpen },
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
    links: ["Cities", "Zones", "Boosta Shipping"],
    routes: [
      { title: "Cities", url: "/cities" },
      { title: "Zones", url: "/zones" },
      { title: "Boosta Shipping", url: "/boosta" },
    ],
  },
  {
    title: "Payments",
    icon: Wallet,
    url: "/payment-methods",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Payment Methods", "Payment Gateways"],
    routes: [
      { title: "Payment Methods", url: "/payment-methods" },
      { title: "Payment Gateways", url: "/payment-gateways" },
    ],
  },
  {
    title: "Reports",
    icon: ChartNoAxesCombined,
    url: "/reports",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Reports"],
    routes: [{ title: "Reports", url: "/reports" }],
  },
  {
    title: "Users & Permissions",
    icon: ShieldCheck,
    url: "/admins",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Admins", "Roles"],
    routes: [
      { title: "Admins", url: "/admins" },
      { title: "Roles", url: "/roles" },
    ],
  },
  {
    title: "Settings & Languages",
    icon: Languages,
    url: "/languages",
    accent: "from-zinc-800 to-zinc-600",
    links: ["Languages", "Store Settings"],
    routes: [
      { title: "Languages", url: "/languages" },
      { title: "Store Settings", url: "/settings" },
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
  const navigate = useNavigate();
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
            return {
              ...group,
              actions,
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
    <div className="mx-auto max-w-7xl space-y-8 text-foreground">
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
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            placeholder={t("Search modules...")}
            className="h-11 rounded-full border-border bg-card pl-11 shadow-sm"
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((group) => {
            const Icon = group.icon;
            const cardContent = (
              <>
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${group.accent} text-white shadow-md shadow-black/10 transition-transform duration-200 group-hover:scale-105`}>
                  <Icon className="h-5 w-5" />
                </div>

                <h3 className="mt-4 text-base font-bold text-foreground">
                  {t(group.title)}
                </h3>
                <p className="mt-1 min-h-10 text-xs leading-relaxed text-muted-foreground">
                  {group.links.map((link) => t(link)).join(", ")}
                </p>
              </>
            );

            if (group.actions) {
              return (
                <section
                  key={group.title}
                  className="flex min-h-[190px] flex-col items-center justify-center rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-zinc-100/80 px-5 py-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-lg hover:shadow-black/5 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70"
                >
                  {cardContent}
                  {/* <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {group.actions.map((action) => {
                      const ActionIcon = action.icon;
                      return (
                        <button
                          key={action.url}
                          type="button"
                          onClick={() => navigate(action.url)}
                          className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
                        >
                          <ActionIcon className="h-3.5 w-3.5" />
                          {t(action.title)}
                        </button>
                      );
                    })}
                  </div> */}
                </section>
              );
            }

            return (
              <button
                key={group.title}
                type="button"
                onClick={() => navigate(group.url)}
                className="group flex min-h-[190px] flex-col items-center justify-center rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-zinc-100/80 px-5 py-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-lg hover:shadow-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70"
              >
                {cardContent}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}