import { useLocation, useNavigate, Outlet } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "./AppSidebar";
import useAuthStore from "@/store/useAuthStore";
import useThemeStore from "@/store/useThemeStore";
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  UserCircle2,
  Sun,
  Moon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Layout({ isRTL = false }) {
  const { setLogout, user } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const location = useLocation();
  const navigate = useNavigate();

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
        <AppSidebar side={isRTL ? "right" : "left"} />

        <main className="relative flex flex-col flex-1 min-w-0 min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100/80 dark:from-slate-950 dark:via-zinc-950 dark:to-slate-900">
          <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
            <div className="flex h-15 items-center justify-between gap-2 px-4 sm:px-6">
              {/* Left: Sidebar Trigger & Back Button */}
              <div className="flex items-center gap-2">
                <SidebarTrigger className="hover:bg-accent transition-transform duration-200 hover:scale-105 active:scale-95" />
                {location.pathname !== "/" && (
                  <button
                    onClick={handleBack}
                    className="p-2 rounded-xl hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                    title="Go back"
                  >
                    {isRTL ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronLeft className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                )}
              </div>

              {/* Right: Theme Toggle & Profile Dropdown */}
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleTheme}
                  className="rounded-xl p-2 text-muted-foreground hover:text-foreground hover:bg-accent transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer"
                  title={theme === "dark" ? "Light Mode" : "Dark Mode"}
                >
                  {theme === "dark" ? (
                    <Sun className="w-5 h-5" />
                  ) : (
                    <Moon className="w-5 h-5" />
                  )}
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 border border-transparent hover:border-border/70 hover:bg-accent/70 transition-all duration-200 cursor-pointer">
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

                  <DropdownMenuContent align="end" className="w-48 rounded-xl shadow-lg">
                    <DropdownMenuItem
                      onClick={() => navigate("/settings")}
                      className="cursor-pointer flex items-center gap-2"
                    >
                      <UserCircle2 size={16} />
                      <span>Settings</span>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setLogout();
                        navigate("/login", { replace: true });
                      }}
                      className="cursor-pointer flex items-center gap-2 text-destructive focus:text-destructive"
                    >
                      <LogOut size={16} />
                      <span>Logout</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          <div className="flex-1 p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
            <Outlet />
          </div>
        </main>
      </SidebarProvider>
    </TooltipProvider>
  );
}
