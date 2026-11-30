import { Link } from "react-router-dom";
import {
  Package,
  FolderTree,
  Users,
  Award,
  ArrowUpRight,
  Sparkles,
  CreditCard,
  Landmark,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";
import useAuthStore from "@/store/useAuthStore";

export default function Dashboard() {
  const subdomain = useAuthStore((s) => s.subdomain);

  const { data: productsRes } = useGet({
    key: ["dashboard-products"],
    url: "/sub_admin/products",
    params: { page: 1, limit: 1 },
  });
  const { data: categoriesRes } = useGet({
    key: ["dashboard-categories"],
    url: "/sub_admin/categories",
    params: { page: 1, limit: 1 },
  });
  const { data: customersRes } = useGet({
    key: ["dashboard-customers"],
    url: "/sub_admin/customers",
    params: { page: 1, limit: 1 },
  });
  const { data: brandsRes } = useGet({
    key: ["dashboard-brands"],
    url: "/sub_admin/brands",
    params: { page: 1, limit: 1 },
  });

  const stats = [
    {
      title: "Total Products",
      value: productsRes?.data?.pagination?.total ?? 0,
      icon: Package,
      to: "/products",
      subtitle: "Catalog items & variants",
    },
    {
      title: "Categories",
      value: categoriesRes?.data?.pagination?.total ?? 0,
      icon: FolderTree,
      to: "/categories",
      subtitle: "Store product categories",
    },
    {
      title: "Customers",
      value: customersRes?.data?.pagination?.total ?? 0,
      icon: Users,
      to: "/customers",
      subtitle: "Registered store buyers",
    },
    {
      title: "Brands",
      value: brandsRes?.data?.pagination?.total ?? 0,
      icon: Award,
      to: "/brands",
      subtitle: "Active product brands",
    },
  ];

  const quickLinks = [
    {
      title: "Manage Products",
      desc: "Add products, stock levels, pricing, and variants",
      to: "/products",
      icon: Package,
    },
    {
      title: "Customers & Addresses",
      desc: "View store customers, orders, and delivery addresses",
      to: "/customers",
      icon: Users,
    },
    {
      title: "Payment Methods",
      desc: "Configure store checkout payment options",
      to: "/payment-methods",
      icon: CreditCard,
    },
    {
      title: "Payment Gateways",
      desc: "Setup Geidea, Paymob, Kashier, and Fawry",
      to: "/payment-gateways",
      icon: Landmark,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Dark Gradient Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-zinc-900 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-white/10">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-3 max-w-2xl">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            {subdomain ? `Store: ${subdomain}` : "WegoStores Store Admin"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Store Control Center
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Manage your products, inventory stock, categories, customers,
            promotions, and payment gateways from one place.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.title} to={stat.to} className="group block">
              <Card className="h-full rounded-2xl border-border/70 bg-card/90 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-slate-400/50 dark:hover:border-slate-700">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 text-white shadow-sm transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-extrabold tracking-tight">
                    {stat.value}
                  </div>
                  <p className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{stat.subtitle}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0" />
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} to={item.to} className="group block">
                <Card className="rounded-2xl border-border/70 bg-card/90 shadow-sm transition-all duration-200 hover:border-slate-400/50 hover:shadow-md">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold flex items-center gap-1.5">
                        {item.title}
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {item.desc}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
