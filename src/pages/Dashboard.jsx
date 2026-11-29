import { Link } from "react-router-dom";
import {
  Package,
  Users,
  ShoppingBag,
  Wallet,
  ArrowUpRight,
  Sparkles,
  CreditCard,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGet } from "@/hooks/useGet";

export default function Dashboard() {
  const { data: packagesRes } = useGet({
    key: ["dashboard-packages"],
    url: "/super_admin/packages",
    params: { page: 1, limit: 1 },
  });
  const { data: usersRes } = useGet({
    key: ["dashboard-users"],
    url: "/super_admin/users",
    params: { page: 1, limit: 1 },
  });
  const { data: userOrdersRes } = useGet({
    key: ["dashboard-user-orders"],
    url: "/super_admin/user_orders",
    params: { page: 1, limit: 1 },
  });
  const { data: walletOrdersRes } = useGet({
    key: ["dashboard-wallet-orders"],
    url: "/super_admin/wallet_orders",
    params: { page: 1, limit: 1 },
  });

  const stats = [
    {
      title: "Total Packages",
      value: packagesRes?.data?.pagination?.total ?? 0,
      icon: Package,
      to: "/packages",
      subtitle: "Active subscription tiers",
    },
    {
      title: "Total Users (Tenants)",
      value: usersRes?.data?.pagination?.total ?? 0,
      icon: Users,
      to: "/users",
      subtitle: "Registered merchant stores",
    },
    {
      title: "Package Orders",
      value: userOrdersRes?.data?.pagination?.total ?? 0,
      icon: ShoppingBag,
      to: "/user-orders",
      subtitle: "Subscription requests",
    },
    {
      title: "Wallet Orders",
      value: walletOrdersRes?.data?.pagination?.total ?? 0,
      icon: Wallet,
      to: "/wallet-orders",
      subtitle: "Wallet top-up requests",
    },
  ];

  const quickLinks = [
    {
      title: "Manage Packages",
      desc: "Create, edit, and sort subscription plans",
      to: "/packages",
      icon: Package,
    },
    {
      title: "Merchant Tenants",
      desc: "View stores, subdomains, and wallet balances",
      to: "/users",
      icon: Users,
    },
    {
      title: "Orders Summary",
      desc: "Track merchant order totals by date range",
      to: "/orders",
      icon: BarChart3,
    },
    {
      title: "Payment Methods",
      desc: "Configure central payment gateways & Paymob",
      to: "/payment-methods",
      icon: CreditCard,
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
            WegoStores Super Admin
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Control Center Overview
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Monitor merchant tenants, subscription packages, wallet top-ups, and
            central payment settings in real time.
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
              <Link
                key={item.title}
                to={item.to}
                className="group flex items-center justify-between rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:bg-gradient-to-r hover:from-slate-950 hover:to-slate-900 hover:text-white hover:border-slate-800"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground transition-colors duration-300 group-hover:bg-white/15 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground group-hover:text-slate-300 transition-colors">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-all duration-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
