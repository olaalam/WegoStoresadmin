import {
  LayoutDashboard,
  ShieldCheck,
  Package,
  Users,
  ShoppingBag,
  Wallet,
  BarChart3,
  CreditCard,
  Landmark,
  Settings,
} from "lucide-react";

export const adminNavItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Admins",
    url: "/admins",
    icon: ShieldCheck,
  },
  {
    title: "Packages",
    url: "/packages",
    icon: Package,
  },
  {
    title: "Users (Tenants)",
    url: "/users",
    icon: Users,
  },
  {
    title: "User Orders",
    url: "/user-orders",
    icon: ShoppingBag,
  },
  {
    title: "Wallet Orders",
    url: "/wallet-orders",
    icon: Wallet,
  },
  {
    title: "Orders Summary",
    url: "/orders",
    icon: BarChart3,
  },
  {
    title: "Payment Methods",
    url: "/payment-methods",
    icon: CreditCard,
  },
  {
    title: "Paymob Settings",
    url: "/paymob",
    icon: Landmark,
  },
  {
    title: "Settings",
    url: "/settings",
    icon: Settings,
  },
];
