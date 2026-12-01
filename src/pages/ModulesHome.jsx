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
  Settings,
  Store,
  Search,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n/I18nProvider";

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
    links: ["Dashboard", "Store Settings", "Custom Domain"],
  },
  {
    title: "Order Management",
    icon: ShoppingBag,
    url: "/orders",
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
  },
  {
    title: "Product Management",
    icon: Package,
    url: "/products",
    links: ["Products", "Categories", "Brands", "Attributes", "Warranties"],
  },
  {
    title: "Customers & Support",
    icon: Headset,
    url: "/customers",
    links: ["Customers", "Contacts"],
  },
  {
    title: "Marketing & Pricing",
    icon: Tag,
    url: "/taxes",
    links: ["Taxes", "Discounts", "Flash Discounts", "Bulk Apply", "Popups"],
  },
  {
    title: "Storefront Design",
    icon: Paintbrush,
    url: "/themes",
    links: ["Themes", "Sections"],
  },
  {
    title: "Location & Shipping",
    icon: MapPin,
    url: "/cities",
    links: ["Cities", "Zones", "Boosta Shipping"],
  },
  {
    title: "Payments",
    icon: Wallet,
    url: "/payment-methods",
    links: ["Payment Methods", "Payment Gateways"],
  },
  {
    title: "Users & Permissions",
    icon: ShieldCheck,
    url: "/admins",
    links: ["Admins", "Roles"],
  },
  {
    title: "Settings & Languages",
    icon: Languages,
    url: "/languages",
    links: ["Languages", "Store Settings"],
    actions: [
      { title: "Languages", url: "/languages", icon: Languages },
      { title: "Store Settings", url: "/settings", icon: Settings },
    ],
  },
];

export default function ModulesHome() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return moduleGroups;
    return moduleGroups.filter(
      (g) =>
        t(g.title).toLowerCase().includes(q) ||
          g.links.some((l) => t(l).toLowerCase().includes(q))
    );
  }, [search, t]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 text-zinc-900 dark:text-zinc-100">
      {/* Header + search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {t("Modules")}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {t("Everything you can manage, in one place.")}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            placeholder={t("Search modules...")}
            className="h-11 rounded-full border-zinc-200 bg-white pl-11 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Modules grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white py-20 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40">
          <Search className="h-9 w-9 opacity-40" />
          <p className="text-sm">
            {t("No modules found for “{search}”", { search })}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((group) => {
            const Icon = group.icon;
            const cardContent = (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900 transition-colors duration-200 group-hover:bg-zinc-950 group-hover:text-white dark:bg-zinc-800 dark:text-zinc-100">
                  <Icon className="h-6 w-6" />
                </div>

                <h3 className="mt-5 text-base font-bold text-zinc-900 dark:text-zinc-100">
                  {t(group.title)}
                </h3>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {group.links.map((link) => t(link)).join(", ")}
                </p>
              </>
            );

            if (group.actions) {
              return (
                <section
                  key={group.title}
                  className="flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-zinc-200 bg-white px-6 py-8 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-zinc-900 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-400"
                >
                  {cardContent}
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {group.actions.map((action) => {
                      const ActionIcon = action.icon;
                      return (
                        <button
                          key={action.url}
                          type="button"
                          onClick={() => navigate(action.url)}
                          className="inline-flex items-center gap-2 rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:border-zinc-900 hover:bg-zinc-950 hover:text-white dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-400"
                        >
                          <ActionIcon className="h-3.5 w-3.5" />
                          {t(action.title)}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            }

            return (
              <button
                key={group.title}
                type="button"
                onClick={() => navigate(group.url)}
                className="group flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-zinc-200 bg-white px-6 py-8 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-zinc-900 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-400"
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