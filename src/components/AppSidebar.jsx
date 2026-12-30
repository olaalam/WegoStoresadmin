import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Store,
  LayoutGrid,
} from "lucide-react";
import { adminNavItems } from "@/config/navigation";
import { cn } from "@/lib/utils";
import { useGet } from "@/hooks/useGet";
import { useI18n } from "@/i18n/I18nProvider";
import useAuthStore from "@/store/useAuthStore";
import { canAccessRoute } from "@/lib/permissions";

// مجموعات الموديولات: لو المستخدم دخل أي مسار جوه مجموعة، يظهر عناصر المجموعة دي فقط
const MODULE_GROUPS = [
  ["/", "/custom-domains"],
  [
    "/products",
    "/categories",
    "/sub_categories",
    "/brands",
    "/attributes",
    "/warranties",
    "/measurement-points",
    "/size-charts",
    "/custom-labels",
    "/units",
    "/barcode-labels",
  ],
  ["/customers", "/customer-groups", "/addresses", "/contacts"],
  ["/cities", "/zones", "/branch", "/warehouses", "/location-stock", "/inventory-alerts", "/transfers", "/wasted-products", "/stocking", "/purchases", "/product-movements"],
  ["/taxes", "/pos-taxes", "/discounts", "/pos-discounts", "/flash-discounts", "/popups", "/bundles", "/bulk-apply","/shifts"],
  ["/bulk-apply",],
  [
    "/settings",
    "/tracking-pixels",
    "/smtp-settings",
    "/meta-ads",
    "/languages",
    "/oauth-settings",
    "/pos",
  ],
  ["/payment-methods", "/payment-gateways", "/cash-settings", "/boosta", "/financial-accounts", "/expense-categories", "/expenses"],
  ["/themes", "/sections"],
  ["/custom-domains"],
  ["/admins", "/roles", "/suppliers", "/cashiers"],
  ["/reports", "/cashier-shifts", "/ledger", "/reports/financial", "/reports/returns", "/reports/pos-products"],
  ["/orders", "/refunds", "/pos-orders"],
];

export function AppSidebar({ side = "left", items = adminNavItems }) {
  const { open: desktopOpen, isMobile, setOpenMobile } = useSidebar();
  // the mobile drawer always shows labels
  const open = isMobile || desktopOpen;
  const { language, t } = useI18n();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const permissions = useAuthStore((state) => state.permissions);
  const [openMenus, setOpenMenus] = useState([]);
  const { data: orderCountsData, isLoading: orderCountsLoading, isError: orderCountsError } =
    useGet({
      key: ["order-counts", language],
      url: "/sub_admin/orders/counts",
      params: { lang: language },
    });
  const orderCounts = orderCountsData?.data?.counts || {};

  const visibleItems = useMemo(() => {
    const pathname = location.pathname;
    const permittedItems = items.filter(
      (item) =>
        canAccessRoute(user, permissions, item.url) ||
        canAccessRoute(user, permissions, `${item.url}/add`)
    );
    const matchedGroup = MODULE_GROUPS.find((group) =>
      group.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
      )
    );

    if (matchedGroup) {
      const groupedItems = permittedItems.filter((item) =>
        matchedGroup.includes(item.url)
      );
      if (groupedItems.length > 0) return groupedItems;
    }

    const currentItem = permittedItems.find((item) => {
      if (item.url === "/") return pathname === "/";
      return (
        pathname === item.url ||
        pathname.startsWith(`${item.url}/`) ||
        item.subItems?.some((sub) => pathname.startsWith(sub.url))
      );
    });

    return currentItem ? [currentItem] : permittedItems;
  }, [location.pathname, items, user, permissions]);

  useEffect(() => {
    const activeParentMenu = visibleItems.find(
      (item) =>
        item.subItems?.some((subItem) =>
          location.pathname.startsWith(subItem.url)
        ) ||
        (item.url !== "/" && location.pathname.startsWith(item.url))
    );

    if (activeParentMenu) {
      setOpenMenus((prev) =>
        prev.includes(activeParentMenu.title)
          ? prev
          : [...prev, activeParentMenu.title]
      );
    }
  }, [location.pathname, visibleItems]);

  // close the mobile drawer after picking a page
  useEffect(() => {
    setOpenMobile(false);
  }, [location.pathname, setOpenMobile]);

  const toggleMenu = (title, e) => {
    e?.stopPropagation();
    setOpenMenus((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title]
    );
  };

  return (
    <Sidebar
      side={side}
      variant="sidebar"
      collapsible="icon"
      className={`${side === "right" ? "border-l" : "border-r"} app-sidebar-gradient border-zinc-800 bg-gradient-to-b from-zinc-950 via-zinc-900 to-zinc-800 text-zinc-100`}
    >
      <SidebarHeader className="flex items-center justify-center border-b border-white/10 bg-transparent py-5">
        <Link to="/home" className="group flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-zinc-700 to-zinc-900 text-white shadow-lg shadow-black/30 transition-transform duration-200 group-hover:scale-105">
            <Store className="h-5 w-5" />
          </div>
          {open && (
            <div className="flex flex-col">
              <span className="sidebar-gradient-text text-lg font-black tracking-tight leading-none">
                {t("WegoStores")}
              </span>
              <span className="mt-1 text-[11px] font-medium text-zinc-400">
                {t("Store Admin")}
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="bg-transparent pt-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5 px-2.5">
              {/* رابط سريع للرجوع لقائمة كل الموديولات */}
              <SidebarMenuItem>
                <SidebarMenuButton asChild tooltip={t("All Modules")}>
                  <Link
                    to="/home"
                    className={cn(
                      "group flex w-full select-none items-center gap-3 rounded-xl px-3 py-2.5 text-zinc-300 transition-all duration-200 hover:bg-white/8 hover:text-white",
                      open ? "justify-start" : "justify-center"
                    )}
                  >
                    <LayoutGrid size={18} className="shrink-0" />
                    {open && (
                      <span className="sidebar-gradient-text text-sm font-medium truncate">
                        {t("All Modules")}
                      </span>
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {visibleItems.map((item) => {
                const IconComponent = item.icon;
                const hasSubItems = item.subItems?.length > 0;
                const isOpen = openMenus.includes(item.title);

                const isActive =
                  item.url === "/"
                    ? location.pathname === "/"
                    : location.pathname === item.url ||
                      location.pathname.startsWith(`${item.url}/`) ||
                      item.subItems?.some((sub) =>
                        location.pathname.startsWith(sub.url)
                      );

                const targetUrl = hasSubItems
                  ? item.subItems[0].url
                  : canAccessRoute(user, permissions, item.url)
                    ? item.url
                    : `${item.url}/add`;

                return (
                  <div key={item.title}>
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild tooltip={t(item.title)}>
                        <Link
                          to={targetUrl}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "group flex items-center w-full gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 select-none",
                            open ? "justify-start" : "justify-center",
                            open && hasSubItems && "pe-10",
                            isActive
                              ? "border border-white/15 bg-gradient-to-r from-zinc-800 via-zinc-700 to-zinc-600 font-semibold text-white shadow-sm shadow-black/20"
                              : "text-zinc-300 hover:bg-white/8 hover:text-white"
                          )}
                        >
                          {IconComponent ? (
                            <IconComponent
                              size={19}
                              className={cn(
                                "shrink-0 transition-transform duration-200 group-hover:scale-110",
                                isActive
                                  ? "text-white"
                                  : "text-zinc-400 group-hover:text-zinc-100"
                              )}
                            />
                          ) : (
                            <HelpCircle size={19} className="shrink-0" />
                          )}
                          {open && (
                            <>
                              <span className="sidebar-gradient-text text-sm font-medium truncate">
                                {t(item.title)}
                              </span>
                            </>
                          )}
                        </Link>
                      </SidebarMenuButton>
                      {hasSubItems && open && (
                        <button
                          type="button"
                          className="absolute end-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-zinc-200 hover:bg-white/10"
                          aria-expanded={isOpen}
                          aria-label={t("Toggle {title} menu", { title: t(item.title) })}
                          onClick={(e) => toggleMenu(item.title, e)}
                        >
                          {isOpen ? (
                            <ChevronDown size={16} />
                          ) : (
                            <ChevronRight size={16} className="rtl:rotate-180" />
                          )}
                        </button>
                      )}
                    </SidebarMenuItem>

                    {hasSubItems && isOpen && open && (
                      <div className="ms-6 mt-1 space-y-1 border-s border-white/10 ps-2">
                        {item.subItems.map((subItem) => {
                          const isOrderSubItem =
                            subItem.orderStatus !== undefined;
                          const isSubActive = isOrderSubItem
                            ? location.pathname === subItem.url
                            : subItem.exact
                              ? location.pathname === subItem.url
                              : location.pathname === subItem.url ||
                                location.pathname.startsWith(
                                  `${subItem.url}/`
                                );
                          const SubIcon = subItem.icon;
                          const count =
                            subItem.countKey === "all"
                              ? Object.values(orderCounts).reduce(
                                  (total, value) => total + (Number(value) || 0),
                                  0
                                )
                              : Number(orderCounts[subItem.countKey]) || 0;

                          return (
                            <SidebarMenuItem key={subItem.title}>
                              <SidebarMenuButton asChild>
                                <Link
                                  to={subItem.url}
                                  aria-current={isSubActive ? "page" : undefined}
                                  className={cn(
                                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                                    isSubActive
                                      ? "bg-gradient-to-r from-zinc-800 to-zinc-700 font-medium text-white"
                                      : "text-zinc-300 hover:bg-white/8 hover:text-white"
                                  )}
                                >
                                  {SubIcon && (
                                    <SubIcon size={16} className="shrink-0" />
                                  )}
                                  <span className="sidebar-gradient-text min-w-0 flex-1 truncate">
                                    {t(subItem.title)}
                                  </span>
                                  {isOrderSubItem && (
                                    <span
                                      className="ms-auto min-w-6 rounded-full bg-white/10 px-1.5 py-0.5 text-center text-[11px] tabular-nums text-zinc-300"
                                      aria-label={
                                        orderCountsError
                                          ? t("{title} count unavailable", {
                                              title: t(subItem.title),
                                            })
                                            : t("{title}: {count}", {
                                                title: t(subItem.title),
                                                count: orderCountsLoading
                                                  ? t("Loading...")
                                                  : count,
                                              })
                                      }
                                    >
                                      {orderCountsLoading || orderCountsError
                                        ? "—"
                                        : count}
                                    </span>
                                  )}
                                </Link>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-white/10 bg-transparent p-3 text-center text-[11px] text-zinc-400">
        {open && t("WegoStores Admin v1.0")}
      </SidebarFooter>
    </Sidebar>
  );
}

