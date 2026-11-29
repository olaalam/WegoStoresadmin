import { useState, useEffect } from "react";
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
import { ChevronDown, ChevronRight, HelpCircle, Store } from "lucide-react";
import { adminNavItems } from "@/config/navigation";
import { cn } from "@/lib/utils";

export function AppSidebar({ side = "left", items = adminNavItems }) {
  const { open } = useSidebar();
  const location = useLocation();
  const [openMenus, setOpenMenus] = useState([]);

  useEffect(() => {
    const activeParentMenu = items.find(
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
  }, [location.pathname, items]);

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
      className="border-r border-slate-800/80 bg-gradient-to-b from-slate-950 via-zinc-950 to-slate-900 text-slate-100"
    >
      <SidebarHeader className="flex items-center justify-center py-5 border-b border-white/10 bg-slate-950/60">
        <Link to="/" className="group flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-black border border-white/15 text-white shadow-lg transition-transform duration-300 group-hover:scale-105">
            <Store className="h-5 w-5" />
          </div>
          {open && (
            <div className="flex flex-col">
              <span className="text-lg font-black tracking-tight leading-none text-white">
                WegoStores
              </span>
              <span className="text-[11px] font-medium text-slate-400 mt-1">
                Super Admin
              </span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="pt-4 bg-gradient-to-b from-slate-950 via-zinc-950 to-slate-900">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1.5 px-2.5">
              {items.map((item) => {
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
                  : item.url;

                return (
                  <div key={item.title}>
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild tooltip={item.title}>
                        <Link
                          to={targetUrl}
                          className={cn(
                            "group flex items-center w-full gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 select-none",
                            open ? "justify-start" : "justify-center",
                            isActive
                              ? "bg-gradient-to-r from-white/18 via-white/12 to-white/5 text-white font-semibold border border-white/15 shadow-md shadow-black/25"
                              : "text-slate-400 hover:bg-white/8 hover:text-white hover:translate-x-1"
                          )}
                        >
                          {IconComponent ? (
                            <IconComponent
                              size={19}
                              className={cn(
                                "shrink-0 transition-transform duration-200 group-hover:scale-110",
                                isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                              )}
                            />
                          ) : (
                            <HelpCircle size={19} className="shrink-0" />
                          )}
                          {open && (
                            <>
                              <span className="text-sm font-medium truncate">
                                {item.title}
                              </span>
                              {hasSubItems && (
                                <span
                                  className="ml-auto shrink-0 p-1 hover:bg-white/10 rounded-full transition-colors"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    toggleMenu(item.title, e);
                                  }}
                                >
                                  {isOpen ? (
                                    <ChevronDown size={16} />
                                  ) : (
                                    <ChevronRight size={16} />
                                  )}
                                </span>
                              )}
                            </>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>

                    {hasSubItems && isOpen && open && (
                      <div className="ml-6 mt-1 space-y-1 border-l border-white/10 pl-2">
                        {item.subItems.map((subItem) => {
                          const isSubActive =
                            location.pathname === subItem.url ||
                            location.pathname.startsWith(`${subItem.url}/`);
                          const SubIcon = subItem.icon;

                          return (
                            <SidebarMenuItem key={subItem.title}>
                              <SidebarMenuButton asChild>
                                <Link
                                  to={subItem.url}
                                  className={cn(
                                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                                    isSubActive
                                      ? "bg-white/15 text-white font-medium"
                                      : "text-slate-400 hover:bg-white/8 hover:text-white hover:translate-x-1"
                                  )}
                                >
                                  {SubIcon && (
                                    <SubIcon size={16} className="shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {subItem.title}
                                  </span>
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

      <SidebarFooter className="p-3 border-t border-white/10 bg-slate-950/80 text-center text-[11px] text-slate-500">
        {open && "WegoStores Admin v1.0"}
      </SidebarFooter>
    </Sidebar>
  );
}
