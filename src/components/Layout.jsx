import { useEffect } from "react";
import { useLocation, useNavigate, Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "./AppSidebar";
import useAuthStore from "@/store/useAuthStore";
import useThemeStore from "@/store/useThemeStore";
import useNotificationStore from "@/store/useNotificationStore";
import { useSocket } from "@/hooks/useSocket";
import { playNotificationSound } from "@/lib/notificationSound";
import { useQueryClient } from "@tanstack/react-query";
import { useGet } from "@/hooks/useGet";
import api from "@/lib/axios";
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserCircle2,
  Sun,
  Moon,
  Bell,
  CheckCheck,
  Languages,
  Globe2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";

function getNotificationOrderId(notification) {
  const directId =
    notification?.order_id ||
    notification?.orderId ||
    notification?.order?.id ||
    notification?.data?.order_id ||
    notification?.data?.orderId;
  if (typeof directId === "string" && directId.trim()) return directId.trim();

  const body = notification?.body || notification?.message || "";
  return typeof body === "string"
    ? body.match(/\b([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\b/i)?.[1] ||
    null
    : null;
}

export default function Layout() {
  const { setLogout, user, upgrade, subdomain } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const { language, setLanguage, isRTL, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isModulesHome = location.pathname === "/home";
  const storeUrl =
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(subdomain || "")
      ? `https://${subdomain}.wegostores.com`
      : null;

  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const addLive = useNotificationStore((s) => s.addLive);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  const {
    data: notificationsQueryData,
    isLoading: notificationsLoading,
    isError: notificationsError,
  } = useGet({
    key: ["notifications"],
    url: "/sub_admin/notifications",
    params: { page: 1, limit: 6 },
  });

  const notificationData = notificationsQueryData?.data;
  const recentNotifications = notificationData?.notifications || [];
  const apiUnreadCount = notificationData?.unread_count;

  useEffect(() => {
    if (typeof apiUnreadCount === "number") {
      setUnreadCount(apiUnreadCount);
    }
  }, [apiUnreadCount, setUnreadCount]);

  // Real-time socket for new orders & notifications
  useSocket({
    new_order: (order) => {
      playNotificationSound();
      toast.success(
        t("New order #{orderNumber} received!", {
          orderNumber: order.id.slice(0, 8),
        })
      );
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-counts"] });
    },
    new_notification: (notif) => {
      if (getNotificationOrderId(notif)) playNotificationSound();
      addLive(notif);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    "notification:new": (notif) => {
      if (getNotificationOrderId(notif)) playNotificationSound();
      addLive(notif);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    },
  });

  const handleMarkAllAsRead = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await api.patch("/sub_admin/notifications/read-all");
      setUnreadCount(0);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(t("All notifications marked as read"));
    } catch {
      toast.error(t("Failed to mark all as read"));
    }
  };

  const handleBack = () => {
    const editMatch = location.pathname.match(/^(\/.*?)\/edit\/([^/]+)$/);
    if (editMatch) {
      navigate(editMatch[1], {
        state: {
          highlightedId: editMatch[2],
          pageIndex: location.state?.fromPage,
        },
      });
      return;
    }

    const addMatch = location.pathname.match(/^(\/.*?)\/add$/);
    if (addMatch) {
      navigate(addMatch[1], {
        state: { pageIndex: location.state?.fromPage },
      });
      return;
    }

    if (window.history.length <= 2) {
      navigate("/");
    } else {
      navigate(-1);
    }
  };

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider dir={isRTL ? "rtl" : "ltr"}>
        {!isModulesHome && <AppSidebar side={isRTL ? "right" : "left"} />}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
        >
          {t("Skip to main content")}
        </a>

        <main
          id="main-content"
          tabIndex={-1}
          dir={isRTL ? "rtl" : "ltr"}
          className="relative flex flex-col flex-1 min-w-0 min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-100/70 dark:from-zinc-950 dark:via-zinc-950 dark:to-zinc-900"
        >
          <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 shadow-sm shadow-black/[0.03] backdrop-blur-md">
            <div className="flex h-15 items-center justify-between gap-2 px-4 sm:px-6">
              {/* Left: Sidebar Trigger & Back Button */}
              <div className="flex items-center gap-2">
                {!isModulesHome && (
                  <SidebarTrigger className="hover:bg-accent transition-transform duration-200 hover:scale-105 active:scale-95" />
                )}
                {location.pathname !== "/" && (
                  <button
                    onClick={handleBack}
                    className="p-2 rounded-xl hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                    title={t("Go back")}
                    aria-label={t("Go back")}
                  >
                    {isRTL ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                )}
              </div>

              {/* Right: Notifications Dropdown, Theme Toggle & Profile Dropdown */}
              <div className="flex items-center gap-2">
                {storeUrl && (
                  <a
                    href={storeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95"
                    title={t("Open store")}
                    aria-label={t("Open store")}
                  >
                    <Globe2 className="w-5 h-5" />
                  </a>
                )}

                {/* Notifications Select / Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="relative rounded-xl p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                      title={t("Notifications")}
                      aria-label={`${t("Notifications")}${unreadCount > 0 ? `, ${t("{count} new", { count: unreadCount })}` : ""}`}
                    >
                      <Bell className="w-5 h-5" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 end-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white leading-none">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    sideOffset={8}
                    className="w-80 sm:w-96 p-0 rounded-2xl shadow-xl border border-border/80 overflow-hidden"
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-muted/30 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {t("Notifications")}
                        </span>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[11px] font-semibold">
                            {t("{count} new", { count: unreadCount })}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>{t("Mark all as read")}</span>
                      </button>
                    </div>

                    {/* Body */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
                      {notificationsLoading ? (
                        <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                          {t("Loading notifications...")}
                        </div>
                      ) : notificationsError ? (
                        <div className="px-4 py-8 text-center text-sm text-destructive">
                          {t("Could not load notifications.")}
                        </div>
                      ) : recentNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                          <Bell className="w-7 h-7 text-muted-foreground/50 mb-2" />
                          <p className="text-sm font-medium text-muted-foreground">
                            {t("No notifications yet.")}
                          </p>
                        </div>
                      ) : (
                        recentNotifications.map((item, idx) => {
                          const isUnread =
                            item?.is_read === false ||
                            item?.isRead === false ||
                            item?.read === false ||
                            item?.status === "unread";
                          const orderId = getNotificationOrderId(item);

                          return (
                            <DropdownMenuItem
                              key={item?.id || item?._id || idx}
                              disabled={!orderId}
                              onSelect={() => {
                                if (orderId) navigate(`/orders/${orderId}`);
                              }}
                              className={`flex flex-col items-start gap-1 px-4 py-3 rounded-none ${isUnread ? "bg-primary/5" : ""
                                }`}
                            >
                              <div className="flex w-full items-start justify-between gap-2 flex-wrap">
                                <p
                                  className={`text-xs sm:text-sm line-clamp-1 ${isUnread
                                      ? "font-bold text-foreground [text-shadow:0_0_0.6px_currentColor]"
                                      : "font-normal text-foreground/65"
                                    }`}
                                >
                                  {item?.body ||
                                    item?.message ||
                                    item?.title ||
                                    t("New notification")}
                                </p>
                                {isUnread && (
                                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                                )}
                              </div>
                              {(item?.createdAt || item?.time) && (
                                <span className="text-[11px] text-muted-foreground/80">
                                  {item.createdAt || item.time}
                                </span>
                              )}
                            </DropdownMenuItem>
                          );
                        })
                      )}
                    </div>

                  </DropdownMenuContent>
                </DropdownMenu>

                <button
                  type="button"
                  onClick={() => setLanguage(language === "en" ? "ar" : "en")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border/60 px-2.5 py-2 text-xs font-semibold text-muted-foreground transition-all duration-200 hover:bg-accent hover:text-foreground hover:scale-105 active:scale-95"
                  title={t("Switch language")}
                  aria-label={t("Switch language")}
                >
                  <Languages className="h-4 w-4" />
                  <span className="hidden sm:inline">{language === "en" ? "العربية" : t("English")}</span>
                </button>

                <button
                  onClick={toggleTheme}
                  className="rounded-xl p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                  title={t(theme === "dark" ? "Light Mode" : "Dark Mode")}
                  aria-label={t(theme === "dark" ? "Light Mode" : "Dark Mode")}
                >
                  {theme === "dark" ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-label={user?.name || t("Account menu")} className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 border border-transparent hover:border-border/70 hover:bg-accent/70 transition-all duration-200 cursor-pointer">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-slate-900 to-slate-700 text-white shadow-sm">
                        <UserCircle2 className="w-5 h-5" />
                      </div>
                      {user?.name && (
                        <span className="hidden sm:inline text-sm font-semibold">
                          {user.name}
                        </span>
                      )}
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    className="w-48 rounded-xl shadow-lg"
                  >
                    <DropdownMenuItem
                      onClick={() => navigate("/payment-gateways")}
                      className="cursor-pointer flex items-center gap-2"
                    >
                      <UserCircle2 size={16} />
                      <span>{t("Payment Gateways")}</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setLogout();
                        navigate("/login", { replace: true });
                      }}
                      className="cursor-pointer flex items-center gap-2 text-destructive focus:text-destructive"
                    >
                      <LogOut size={16} />
                      <span>{t("Logout")}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          {upgrade && (
            <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-gradient-to-r from-zinc-100 via-zinc-50 to-white px-4 py-3 text-zinc-900 dark:border-zinc-700 dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-950 dark:text-zinc-100 sm:mx-6">
              <p className="text-sm">
                {t(
                  "You’ve reached your package order limit. Upgrade your package to keep growing your store."
                )}
              </p>
              <Button
                type="button"
                size="sm"
                className="bg-zinc-900 text-white hover:bg-black dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                onClick={() => navigate("/upgrade")}
              >
                {t("View upgrade options")}
              </Button>
            </div>
          )}

          <div
            key={location.pathname}
            className="page-transition flex-1 p-4 sm:p-6 lg:p-8"
          >
            <Outlet />
          </div>
        </main>
      </SidebarProvider>
    </TooltipProvider>
  );
}